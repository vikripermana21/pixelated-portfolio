import * as THREE from "three";
import vertexShader from "../../Shaders/Grace/plane.vert";
import fragmentShader from "../../Shaders/Grace/rings.frag";
import { BLOOM_LAYER, createGlowMaterial } from "./createMaterial";

export default class Rings {
  constructor(color) {
    this.material = createGlowMaterial(vertexShader, fragmentShader, {
      uTime: { value: 0 },
      uPower: { value: 1 },
      uBurst: { value: 0 },
      uColor: { value: color },
    });
    this.instance = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 44),
      this.material,
    );
    this.instance.rotation.x = -Math.PI / 2;
    this.instance.position.y = 1.9; // just above the blades
    this.instance.layers.set(BLOOM_LAYER);
  }

  update(time, power, burst) {
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uPower.value = power;
    this.material.uniforms.uBurst.value = burst;
  }
}
