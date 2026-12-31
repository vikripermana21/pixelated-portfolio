import * as THREE from "three";
import vertexShader from "../../Shaders/Grace/streaks.vert";
import fragmentShader from "../../Shaders/Grace/streaks.frag";
import { BLOOM_LAYER, createGlowMaterial } from "./createMaterial";

const COUNT = 14;
const SEGMENTS = 40;
const SCREEN_RIGHT = -Math.PI / 4; // heading on the ground for the 45° camera

export default class Streaks {
  constructor(color) {
    this.material = createGlowMaterial(vertexShader, fragmentShader, {
      uProgress: { value: 0 },
      uColor: { value: color },
    });
    this.instance = new THREE.Mesh(this.createGeometry(), this.material);
    this.instance.frustumCulled = false; // shaped in the shader
    this.warmedUp = false;
    this.instance.layers.set(BLOOM_LAYER);
  }

  createGeometry() {
    const ribbon = [];
    const arc = [];
    const index = [];

    for (let i = 0; i < COUNT; i++) {
      const heading = SCREEN_RIGHT + (Math.random() - 0.5) * 1.5;
      const radius = 14 + Math.random() * 22;
      const height = 12 + Math.random() * 18;
      const delay = Math.random() * 0.4;

      for (let j = 0; j <= SEGMENTS; j++) {
        for (const side of [-1, 1]) {
          ribbon.push(j / SEGMENTS, side);
          arc.push(heading, radius, height, delay);
        }
        if (j === SEGMENTS) continue;
        const a = (i * (SEGMENTS + 1) + j) * 2;
        index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    }

    const geometry = new THREE.BufferGeometry();
    const count = ribbon.length / 2;
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3),
    );
    geometry.setAttribute(
      "aRibbon",
      new THREE.Float32BufferAttribute(ribbon, 2),
    );
    geometry.setAttribute("aArc", new THREE.Float32BufferAttribute(arc, 4));
    geometry.setIndex(index);
    return geometry;
  }

  update(progress) {
    // Drawn once while still empty, so the shader compiles before the first touch
    this.instance.visible = !this.warmedUp || (progress > 0 && progress < 1);
    this.warmedUp = true;
    this.material.uniforms.uProgress.value = progress;
  }
}
