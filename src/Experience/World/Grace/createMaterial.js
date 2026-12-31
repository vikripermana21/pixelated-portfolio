import * as THREE from "three";

export const BLOOM_LAYER = 2;

// Shared setup for everything that glows: added on top of the scene and never
// written to depth
export const createGlowMaterial = (vertexShader, fragmentShader, uniforms) =>
  new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
