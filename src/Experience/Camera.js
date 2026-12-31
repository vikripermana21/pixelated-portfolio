import { OrthographicCamera } from "three";
import Experience from "./Experience";
import { OrbitControls } from "three/examples/jsm/Addons.js";
import * as THREE from "three";

export default class Camera {
  constructor() {
    this.params = {
      autoRotate: false,
    };
    this.experience = new Experience();
    this.debug = this.experience.debug;
    this.sizes = this.experience.sizes;
    this.scene = this.experience.scene;
    this.canvas = this.experience.canvas;
    this.time = this.experience.time;

    this.cameraOffset = new THREE.Vector3(50, 50, 50); // height, distance
    this.cameraLerpFactor = 0.08; // smoothing (0–1)
    this.focus = new THREE.Vector3(); // ground point the camera looks at

    this.setInstance();
    this.setGroundView();
    this.setControls();
    this.setDebug();
  }

  setInstance() {
    this.instance = new OrthographicCamera();
    this.instance.near = -20;
    this.instance.far = 1000;
    this.setFrame();
    this.instance.position.x = 50;
    this.instance.position.y = 50;
    this.instance.position.z = 50;
    this.instance.lookAt(0, 0, 0);
    this.instance.layers.enableAll();
    this.scene.add(this.instance);
  }

  setFrame() {
    this.instance.left = this.sizes.width / -25;
    this.instance.right = this.sizes.width / 25;
    this.instance.top = this.sizes.height / 25;
    this.instance.bottom = this.sizes.height / -25;
    this.instance.updateProjectionMatrix();
  }

  // How much ground is visible, so the world only has to exist around the focus
  setGroundView() {
    const margin = 8; // blade size + wind sway
    const halfWidth = this.instance.right;
    // The tilted camera stretches the view along the ground
    const halfDepth =
      (this.instance.top * this.cameraOffset.length()) / this.cameraOffset.y;

    this.halfWidth = halfWidth;
    this.halfDepth = halfDepth;
    // Radius of the visible ground along its longest axis
    this.groundRadius = Math.max(halfWidth, halfDepth) + margin;
    // Side of the world-aligned square covering the view, which is turned 45°
    this.groundSize =
      2 * ((halfWidth + halfDepth) * Math.SQRT1_2 + margin);
  }

  setControls() {
    this.controls = new OrbitControls(this.instance, this.canvas);
    this.controls.autoRotate = this.params.autoRotate;
    this.controls.enableDamping = true;
    // The camera follows the character, and drags belong to the joystick
    this.controls.enableRotate = false;
    this.controls.enablePan = false;
    this.controls.minZoom = 1; // zooming out would reveal the edge of the ground
    this.controls.maxZoom = 6; // closer, the character's textures look soft
  }

  setDebug() {
    if (this.debug.active) this.debug.ui.addBinding(this.params, "autoRotate");
  }

  resize() {
    this.setFrame();
    this.setGroundView();
  }

  updateCamera(character) {
    this.focus.set(character.position.x, 0, character.position.z);
    this.instance.position.copy(this.focus).add(this.cameraOffset);
    this.instance.lookAt(this.focus);
  }

  update() {
    this.controls.update();
    this.controls.autoRotate = this.params.autoRotate;
  }
}
