import * as THREE from "three";
import vertexShader from "../../Shaders/Grace/petals.vert";
import fragmentShader from "../../Shaders/Grace/petals.frag";
import { BLOOM_LAYER } from "./createMaterial";

const COUNT = 120;
export const PETALS_LIFE = 7; // seconds

export default class Petals {
  constructor(color) {
    const plane = new THREE.PlaneGeometry(0.9, 0.5);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = plane.index;
    geometry.setAttribute("position", plane.attributes.position);
    geometry.setAttribute("uv", plane.attributes.uv);
    geometry.setAttribute(
      "aSeed",
      new THREE.InstancedBufferAttribute(
        Float32Array.from({ length: COUNT * 4 }, Math.random),
        4,
      ),
    );
    geometry.instanceCount = COUNT;

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uAge: { value: 0 },
        uLife: { value: PETALS_LIFE },
        uColor: { value: color },
      },
      depthWrite: false,
      transparent: true,
      side: THREE.DoubleSide,
    });
    this.instance = new THREE.Mesh(geometry, this.material);
    this.instance.frustumCulled = false; // moved in the shader
    this.warmedUp = false;
    this.instance.layers.set(BLOOM_LAYER);
  }

  update(age) {
    // Drawn once while still empty, so the shader compiles before the first touch
    this.instance.visible = !this.warmedUp || (age > 0 && age < PETALS_LIFE);
    this.warmedUp = true;
    this.material.uniforms.uAge.value = age;
  }
}
