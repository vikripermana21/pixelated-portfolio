import Experience from "../Experience";
import * as THREE from "three";
import { FlexibleToonMaterial } from "../Materials/FlexibleToonMaterial";
import { label } from "three/tsl";

export default class Floor {
  constructor() {
    this.params = {
      color: "#56704a",
      step: 5.0, // few steps, so light falls in flat bands
      dirtColor: "#8a735c",
      stoneColor: "#94806b",
    };
    this.experience = new Experience();
    this.world = this.experience.world;
    this.time = this.experience.time;
    this.resources = this.experience.resources;
    this.debug = this.experience.debug;
    this.scene = this.experience.scene;
    this.camera = this.experience.camera;
    this.grassUniforms =
      this.experience?.world?.grass?.instance?.material?.uniforms?.uColor;

    this.gradientMap = this.resources.items.gradientMap;

    this.setInstance();
    this.setParams();
  }

  setParams() {
    if (this.debug.active) {
      this.tweaks = this.debug.ui.addFolder({ title: "Environment" });
      this.tweaks
        .addBinding(this.params, "color", {
          label: "Grass Floor Color",
        })
        .on("change", (ev) => {
          this.instance.material.color.set(new THREE.Color(ev.value));
          this.experience.world.grass.instance.material.color = new THREE.Color(
            ev.value,
          );
        });

      for (const [key, uniform, label] of [
        ["dirtColor", "uDirtColor", "Road Dirt Color"],
        ["stoneColor", "uStoneColor", "Road Stone Color"],
      ]) {
        this.tweaks.addBinding(this.params, key, { label }).on("change", (ev) => {
          this.mat.userData[uniform].set(ev.value);
        });
      }

      this.tweaks.addBinding(this.params, "step", {
        label: "Step Lighting",
        min: 1,
        max: 10,
        step: 1,
      });
    }
  }

  setInstance() {
    // Only as big as the view: the floor follows the camera
    this.geo = this.createGeometry();
    this.mat = new FlexibleToonMaterial({
      color: new THREE.Color(this.params.color),
      isGrass: false,
      isGround: true,
      dirtColor: this.params.dirtColor,
      stoneColor: this.params.stoneColor,
      step: this.params.step,
    });
    this.setGround();
    this.instance = new THREE.Mesh(this.geo, this.mat);
    this.instance.position.y = -1;
    this.instance.rotation.x = -Math.PI / 2;
    this.instance.receiveShadow = true;
    this.scene.add(this.instance);

    this.world.physics.addGround();
  }

  createGeometry() {
    const size = this.camera.groundSize;
    return new THREE.BoxGeometry(size, size, 2);
  }

  setGround() {
    this.mat.setPatch(this.camera.groundSize);
    this.mat.setTrail(this.world.grassTrail.texture);
  }

  resize() {
    this.geo.dispose();
    this.geo = this.createGeometry();
    this.instance.geometry = this.geo;
    this.setGround();
  }

  update() {
    this.instance.position.x = this.camera.focus.x;
    this.instance.position.z = this.camera.focus.z;
    this.mat.step = this.params.step;
    if (this.world) {
      this.world.grass.instance.material.step = this.params.step;
      this.world.pillars.model.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.material.step = this.params.step;
        }
      });
    }
  }
}
