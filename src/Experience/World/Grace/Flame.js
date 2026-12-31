import * as THREE from "three";
import vertexShader from "../../Shaders/Grace/plane.vert";
import fragmentShader from "../../Shaders/Grace/flame.frag";
import { BLOOM_LAYER, createGlowMaterial } from "./createMaterial";

const SIZE = 9;

export default class Flame {
  constructor(color) {
    this.material = createGlowMaterial(vertexShader, fragmentShader, {
      uTime: { value: 0 },
      uPower: { value: 1 },
      uColor: { value: color },
    });
    this.instance = new THREE.Mesh(
      new THREE.PlaneGeometry(SIZE, SIZE),
      this.material,
    );
    this.instance.position.y = SIZE / 2;
    this.instance.layers.set(BLOOM_LAYER);
  }

  update(time, power, camera) {
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uPower.value = power;
    this.instance.quaternion.copy(camera.quaternion);
  }
}
