import gsap from "gsap";
import Experience from "../Experience";
import * as THREE from "three";
import { wind } from "../Materials/FlexibleToonMaterial";

export default class Environment {
  constructor() {
    this.params = {
      // Dusk: dim blue sky and cool moonlight, so the Grace stands out
      ambientLightColor: "#6377a8",
      ambientLightIntensity: 1.0,
      directionalLightColor: "#a6bcf2",
      directionalLightIntensity: 7.0,
      pointLightIntensity: 0,
      pointLightColor: "#f8f3c7",
      pointLightDecay: 1,
    };
    this.experience = new Experience();
    this.debug = this.experience.debug;
    this.scene = this.experience.scene;
    this.camera = this.experience.camera;
    this.time = this.experience.time;

    this.setTweaks();
    this.setWindTweaks();
    this.setAmbientLight();
    this.setDirectionalLight();
    // this.setPointLight();
  }

  setTweaks() {
    if (this.debug.active) {
      this.tweaks = this.debug.ui.addFolder({
        title: "Lighting",
        expanded: false,
      });

      this.ambientTweaks = this.tweaks.addFolder({
        title: "Ambient Light",
      });

      this.directionalTweaks = this.tweaks.addFolder({
        title: "Directional Light",
      });

      this.pointTweaks = this.tweaks.addFolder({
        title: "Point Light",
      });
      this.ambientTweaks.addBinding(this.params, "ambientLightIntensity", {
        label: "intensity",
        min: 0,
        max: 10,
        step: 0.1,
      });

      this.directionalTweaks.addBinding(
        this.params,
        "directionalLightIntensity",
        {
          label: "intensity",
          min: 0,
          max: 20,
          step: 0.1,
        },
      );
      this.ambientTweaks.addBinding(this.params, "ambientLightColor", {
        label: "color",
      });
      this.directionalTweaks.addBinding(this.params, "directionalLightColor", {
        label: "color",
      });
      this.pointTweaks.addBinding(this.params, "pointLightIntensity", {
        label: "intensity",
        min: 0,
        max: 1000,
        step: 1,
      });

      this.pointTweaks.addBinding(this.params, "pointLightDecay", {
        label: "decay",
        min: 0,
        max: 10,
        step: 0.1,
      });
      this.pointTweaks
        .addBinding(this.params, "pointLightColor", { label: "color" })
        .on("change", (ev) => {
          this.pointLight.color.set(new THREE.Color(ev.value));
        });
    }
  }

  setWindTweaks() {
    if (!this.debug.active) return;

    const tweaks = this.debug.ui.addFolder({ title: "Wind", expanded: false });
    for (const [name, label, options] of [
      ["poses", "poses per second", { min: 1, max: 60, step: 1 }],
      ["speed", "speed", { min: 0, max: 4 }],
      ["strength", "strength", { min: 0, max: 3 }],
    ]) {
      tweaks.addBinding(wind[name], "value", { label, ...options });
    }
  }

  setAmbientLight() {
    this.ambientLight = new THREE.AmbientLight();
    this.ambientLight.intensity = this.params.ambientLightIntensity;
    this.scene.add(this.ambientLight);

    // gsap.to(this.ambientLight, {
    //   intensity: 1.0,
    //   ease: "sine.inOut",
    //   duration: 5,
    // });

    // gsap.to(this.ambientLight, {
    //   intensity: 0.2,
    //   ease: "sine.inOut",
    //   duration: 10,
    //   delay: 10,
    // });
  }

  setDirectionalLight() {
    this.directionalLight = new THREE.DirectionalLight();
    this.lightOffset = new THREE.Vector3(100, 100, -100);
    this.directionalLight.position.copy(this.lightOffset);
    this.directionalLight.castShadow = true;
    this.directionalLight.shadow.mapSize.width = 2048;
    this.directionalLight.shadow.mapSize.height = 2048;
    // Cover only the visible ground: the light follows the camera
    this.setShadowView();
    this.directionalLight.shadow.camera.near = -1;
    this.directionalLight.shadow.camera.far = 1000;
    // No bias: it detaches shadows from the feet, and nothing here both casts and
    // receives shadows, so there is no self-shadowing to prevent
    this.directionalLight.shadow.bias = 0;
    this.directionalLight.shadow.normalBias = 0;

    this.scene.add(this.directionalLight, this.directionalLight.target);

    // Shadow map axes in world space, used to move it in whole texels
    const forward = this.lightOffset.clone().normalize();
    this.shadowRight = new THREE.Vector3(0, 1, 0).cross(forward).normalize();
    this.shadowUp = forward.clone().cross(this.shadowRight);
    // this.directionalLightHelper = new THREE.DirectionalLightHelper(
    //   this.directionalLight,
    // );
    // this.scene.add(this.directionalLightHelper);
  }

  setShadowView() {
    const { shadow } = this.directionalLight;
    const radius = this.camera.groundRadius;
    shadow.camera.left = -radius;
    shadow.camera.right = radius;
    shadow.camera.top = radius;
    shadow.camera.bottom = -radius;
    shadow.camera.updateProjectionMatrix();
    this.shadowTexel = (radius * 2) / shadow.mapSize.width;
  }

  // Follow the camera, snapped to shadow texels so the edges don't shimmer
  followFocus() {
    const target = this.directionalLight.target.position;
    target.copy(this.camera.focus);
    for (const axis of [this.shadowRight, this.shadowUp]) {
      const along = this.camera.focus.dot(axis);
      const snapped = Math.round(along / this.shadowTexel) * this.shadowTexel;
      target.addScaledVector(axis, snapped - along);
    }
    this.directionalLight.position.copy(target).add(this.lightOffset);
  }

  setPointLight() {
    this.pointLight = new THREE.PointLight(
      new THREE.Color(this.params.pointLightColor),
      this.params.pointLightIntensity,
    );
    this.pointLight.decay = 1;
    this.pointLight.distance = 40;
    this.scene.add(this.pointLight);

    gsap.to(this.pointLight, {
      intensity: 100,
      ease: "sine.inOut",
      duration: 3,
    });

    // this.pointLightHelper = new THREE.PointLightHelper(this.pointLight);
    // this.scene.add(this.pointLightHelper);
  }

  update() {
    this.ambientLight.color.set(this.params.ambientLightColor);
    this.ambientLight.intensity = this.params.ambientLightIntensity;
    this.directionalLight.color.set(this.params.directionalLightColor);
    this.directionalLight.intensity = this.params.directionalLightIntensity;
    // this.pointLight.intensity = this.params.pointLightIntensity;
    // this.pointLight.decay = this.params.pointLightDecay;
    this.followFocus();
    // this.pointLight.position.y = 10 + Math.sin(this.time.elapsed * 0.001);
    // this.pointLight.rotation.x = Math.sin(this.time.elapsed * 0.001);
    // this.pointLight.rotation.z = Math.cos(this.time.elapsed * 0.001);
  }
}
