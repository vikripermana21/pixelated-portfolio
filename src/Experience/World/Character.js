import * as THREE from "three";
import Experience from "../Experience";
import FootstepBank from "../Utils/FootstepBank";
import { inputStore } from "../Utils/Store";
import { isOnRoad } from "../Utils/road";
import {
  damp,
  dampAngle,
  keysToVector,
  screenToWorld,
} from "../Utils/movement";

export default class Character {
  constructor() {
    this.experience = new Experience();
    this.scene = this.experience.scene;
    this.physics = this.experience.world.physics;
    this.time = this.experience.time;
    this.camera = this.experience.camera;
    this.resources = this.experience.resources;

    this.resource = this.resources.items.characterModel;

    // ---- State ----
    this.input = inputStore.getState();
    this.touchGrace = false;
    this.prevTouchGrace = false;

    // ---- Movement tuning ----
    this.walkSpeed = 10;
    this.runSpeed = 20;
    // Smoothing rates: about 2.3 / rate seconds to get 90% there
    this.accelerationRate = 23;
    this.stopRate = 30;
    this.turnRate = 15;
    this.maxDelta = 0.05; // avoids a jump after returning to the tab
    this.velocity = new THREE.Vector3();
    this.gravity = -9.81;

    // ---- Collider ----
    this.colliderHalfHeight = 0.5;
    this.skin = 0.01; // gap the character controller keeps to the ground

    // ---- Footstep state ----
    this.rightFootUp = false;
    this.leftFootUp = false;

    // ---- Area (Box3) ----
    this.area = new THREE.Box3();

    // ---- Init ----
    this.initInput();
    this.initSound();
    this.initModel();
    this.initPhysics();
    this.initAnimation();
  }

  /* -------------------------------------------------------------------------- */
  /*                                    INPUT                                   */
  /* -------------------------------------------------------------------------- */

  initInput() {
    inputStore.subscribe((state) => {
      this.input = state;
      this.touchGrace = state.touchGrace;

      const pressed = state.touchGrace && !this.prevTouchGrace;
      this.prevTouchGrace = state.touchGrace;

      if (pressed) {
        this.touchGrace = true;

        this.animation.playChain(["kneeling", "standing"], () => {
          inputStore.setState({ touchGrace: false });
        });
        return;
      }

      if (this.animation.isLocked) return;
    });
  }

  /* -------------------------------------------------------------------------- */
  /*                                    SOUND                                   */
  /* -------------------------------------------------------------------------- */

  async initSound() {
    this.listener = new THREE.AudioListener();
    this.camera.instance.add(this.listener);

    const createBank = (prefix) => {
      const buffers = Object.keys(this.resources.items)
        .filter((name) => name.startsWith(prefix))
        .map((name) => this.resources.items[name]);
      return new FootstepBank(this.listener, buffers, { pitchVariation: 0.08 });
    };
    this.footsteps = {
      grass: createBank("grassStep"),
      dirt: createBank("dirtStep"),
    };
  }

  /* -------------------------------------------------------------------------- */
  /*                                    MODEL                                   */
  /* -------------------------------------------------------------------------- */

  initModel() {
    this.instance = new THREE.Group();
    this.model = this.resource.scene;
    this.model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        // Until finishLoading: drawn into every shadow, see World.finishLoading
        child.frustumCulled = false;
      }
    });

    this.instance.position.set(0, 5, 30);
    this.model.scale.setScalar(5);
    // The body's origin is the middle of the collider, the model's is its feet
    this.model.position.y = -(this.colliderHalfHeight + this.skin);

    this.scene.add(this.instance);
    this.instance.add(this.model);

    this.rightFoot = this.model.getObjectByName("mixamorigRightFoot");
    this.leftFoot = this.model.getObjectByName("mixamorigLeftFoot");

    this.rightFootProbe = this.createFootProbe();
    this.leftFootProbe = this.createFootProbe();

    this.rightFoot.add(this.rightFootProbe);
    this.leftFoot.add(this.leftFootProbe);

    // this.pointLight = new THREE.PointLight(0xffce3c, 200);
    // this.pointLight.position.set(1, 5, -3);
    // this.instance.add(this.pointLight);
  }

  createFootProbe() {
    return new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
  }

  /* -------------------------------------------------------------------------- */
  /*                                   PHYSICS                                  */
  /* -------------------------------------------------------------------------- */

  initPhysics() {
    const rbDesc = this.physics.rapier.RigidBodyDesc.kinematicPositionBased();
    this.rigidBody = this.physics.world.createRigidBody(rbDesc);

    const colDesc = this.physics.rapier.ColliderDesc.cuboid(
      1.5,
      this.colliderHalfHeight,
      1.5,
    );
    this.collider = this.physics.world.createCollider(colDesc, this.rigidBody);

    const pos = this.instance.getWorldPosition(new THREE.Vector3());
    const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0));
    this.rigidBody.setTranslation(pos);
    this.rigidBody.setRotation(rot);

    this.characterController =
      this.physics.world.createCharacterController(this.skin);
    this.characterController.setApplyImpulsesToDynamicBodies(true);
  }

  /* -------------------------------------------------------------------------- */
  /*                                 ANIMATION                                  */
  /* -------------------------------------------------------------------------- */

  initAnimation() {
    this.animation = {
      mixer: new THREE.AnimationMixer(this.model),
      actions: {},
      current: null,
      isLocked: false,
    };

    const get = (name) => this.resource.animations.find((a) => a.name === name);

    const A = this.animation.actions;
    A.idle = this.animation.mixer.clipAction(get("IDLE"));
    A.walking = this.animation.mixer.clipAction(get("WALKING"));
    A.running = this.animation.mixer.clipAction(get("RUNNING"));
    A.kneeling = this.animation.mixer.clipAction(get("KNEELING"));
    A.standing = this.animation.mixer.clipAction(get("STANDING"));

    this.animation.current = A.idle;
    A.idle.play();

    this.animation.play = (name) => {
      if (this.animation.isLocked) return;

      const next = A[name];
      if (!next || next === this.animation.current) return;

      next.reset().play();
      next.crossFadeFrom(this.animation.current, 0.3, false);
      this.animation.current = next;
    };

    this.animation.playOnce = (name) =>
      new Promise((resolve) => {
        const action = A[name];
        if (!action) return resolve();

        action.reset();
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();

        action.crossFadeFrom(this.animation.current, 0.3, false);
        this.animation.current = action;

        const onFinished = (e) => {
          if (e.action === action) {
            this.animation.mixer.removeEventListener("finished", onFinished);
            resolve();
          }
        };

        this.animation.mixer.addEventListener("finished", onFinished);
      });

    this.animation.playChain = async (names, onFinished) => {
      if (this.animation.isLocked) return;

      this.animation.isLocked = true;

      for (const name of names) {
        await this.animation.playOnce(name);
      }

      this.animation.isLocked = false;
      this.animation.play("idle");
      onFinished?.();
    };
  }

  finishLoading() {
    this.model.traverse((child) => {
      if (child.isMesh) child.frustumCulled = true;
    });
  }

  /* -------------------------------------------------------------------------- */
  /*                                   UPDATE                                   */
  /* -------------------------------------------------------------------------- */

  update() {
    const dt = Math.min(this.time.delta * 0.001, this.maxDelta);
    if (dt <= 0) return;

    this.area.setFromObject(this.model);

    this.updateMovement(dt);
    this.syncVisuals();
    this.updateFootsteps();

    this.animation.mixer.update(dt);
  }

  // Where the player wants to go: ground velocity in units per second
  getTargetVelocity() {
    if (this.touchGrace) return { x: 0, z: 0 };

    const { stick, run } = this.input;
    const usingStick = stick.x !== 0 || stick.y !== 0;
    const direction = usingStick ? stick : keysToVector(this.input);
    const speed = usingStick || run ? this.runSpeed : this.walkSpeed;

    const world = screenToWorld(direction.x, direction.y);
    return { x: world.x * speed, z: world.z * speed };
  }

  updateMovement(dt) {
    const target = this.getTargetVelocity();
    const targetSpeed = Math.hypot(target.x, target.z);

    const rate = targetSpeed > 0 ? this.accelerationRate : this.stopRate;
    this.velocity.x = damp(this.velocity.x, target.x, rate, dt);
    this.velocity.z = damp(this.velocity.z, target.z, rate, dt);
    this.velocity.y = this.gravity;

    if (targetSpeed > 0) {
      this.instance.rotation.y = dampAngle(
        this.instance.rotation.y,
        Math.atan2(-this.velocity.x, -this.velocity.z),
        this.turnRate,
        dt,
      );
    }

    this.updateMoveAnimation(targetSpeed);

    this.characterController.computeColliderMovement(
      this.collider,
      this.velocity.clone().multiplyScalar(dt),
    );
    const move = this.characterController.computedMovement();
    const position = this.rigidBody.translation();
    this.rigidBody.setNextKinematicTranslation({
      x: position.x + move.x,
      y: position.y + move.y,
      z: position.z + move.z,
    });
  }

  updateMoveAnimation(targetSpeed) {
    if (targetSpeed === 0) {
      this.animation.play("idle");
      return;
    }

    // Different thresholds up and down, so a half tilted stick doesn't flicker
    const { walking, running } = this.animation.actions;
    const isRunning = this.animation.current === running;
    this.animation.play(
      targetSpeed > (isRunning ? 12 : 14) ? "running" : "walking",
    );

    // Match the steps to the speed so the feet slide less
    const { clamp } = THREE.MathUtils;
    walking.timeScale = clamp(targetSpeed / this.walkSpeed, 0.5, 1.4);
    running.timeScale = clamp(targetSpeed / this.runSpeed, 0.6, 1);
  }

  syncVisuals() {
    this.instance.position.copy(this.rigidBody.nextTranslation());
    this.camera.updateCamera(this.instance);
  }

  playFootstep(foot, position, volume) {
    const surface = isOnRoad(position.x, position.z) ? "dirt" : "grass";
    this.footsteps[surface].play(foot, volume);
  }

  updateFootsteps() {
    const isRunning =
      this.animation.current === this.animation.actions.running;
    const volume = isRunning ? 1.0 : 0.5;
    // Heights above the ground the character stands on
    const ground = this.instance.position.y + this.model.position.y;
    const right = this.rightFootProbe.getWorldPosition(new THREE.Vector3());
    const left = this.leftFootProbe.getWorldPosition(new THREE.Vector3());
    const rightY = right.y - ground;
    const leftY = left.y - ground;

    if (rightY >= 0.79) this.rightFootUp = true;
    if (leftY >= 0.79) this.leftFootUp = true;

    if (this.rightFootUp && rightY <= 0.59) {
      this.rightFootUp = false;
      this.playFootstep(this.rightFootProbe, right, volume);
    }

    if (this.leftFootUp && leftY <= 0.59) {
      this.leftFootUp = false;
      this.playFootstep(this.leftFootProbe, left, volume);
    }
  }
}
