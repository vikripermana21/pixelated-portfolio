import * as THREE from "three";

const matrix = new THREE.Matrix4();
const color = new THREE.Color();

// Many copies of a few shapes, one draw call per shape. `set` replaces all of
// them, so the endless world only has to exist around the player.
export default class Copies {
  constructor({ geometries, material, capacity, layer = 0, castShadow = false }) {
    this.meshes = geometries.map((geometry) => {
      const mesh = new THREE.InstancedMesh(geometry, material, capacity);
      mesh.count = 0;
      mesh.frustumCulled = false; // the copies are already picked by the view
      mesh.castShadow = castShadow;
      mesh.layers.set(layer);
      // Only the moon casts these shadows. The fireflies' cubes would draw every
      // copy six times each, for plants that are out of their reach.
      mesh.onBeforeShadow = (renderer, object, camera, shadowCamera) => {
        mesh.userData.count = mesh.count;
        if (shadowCamera.isPerspectiveCamera) mesh.count = 0;
      };
      mesh.onAfterShadow = () => {
        mesh.count = mesh.userData.count;
      };
      return mesh;
    });
  }

  // things: { x, z, shape, scale: [x, y, z], tone, opacity }
  set(things) {
    for (const mesh of this.meshes) mesh.count = 0;
    for (const { x, z, shape, scale, tone, opacity } of things) {
      const mesh = this.meshes[Math.floor(shape * this.meshes.length)];
      if (mesh.count >= mesh.instanceMatrix.count) continue;

      const index = mesh.count++;
      mesh.setMatrixAt(index, matrix.makeScale(...scale).setPosition(x, 0, z));
      mesh.setColorAt(index, color.setScalar(tone));
      mesh.geometry.attributes.aOpacity?.setX(index, opacity);
    }
    for (const mesh of this.meshes) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      const { aOpacity } = mesh.geometry.attributes;
      if (aOpacity) aOpacity.needsUpdate = true;
    }
  }
}
