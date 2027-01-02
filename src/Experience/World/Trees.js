import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import Experience from "../Experience";
import { FlexibleToonMaterial } from "../Materials/FlexibleToonMaterial";
import { isBehind } from "../Utils/isBehind";
import { TREES } from "./ruinsLayout";

// No outlines, like grass, but it does hide the glow of what is behind it
const CANOPY_LAYER = 3;
const PLANES = 110; // per tree, each showing a cluster of leaves
const PLANE_TILT = 0.95; // radians away from the camera, at most
const LEAF_TEXTURE_SIZE = 48;
const LIGHT_STEPS = 15; // finer than the ground, or moonlight would not show
// Round groups of planes that make up a canopy: x, y, z and radius
const CLUMPS = [
  [0, 13, 0, 5],
  [2.8, 11, 1.6, 3.6],
  [-2.6, 11.4, -1.8, 3.8],
  [-1.4, 10.6, 2.8, 3.4],
  [0.6, 16.4, -0.4, 3.4],
];

const CANOPY_HEIGHT = 12; // its middle
const CANOPY_RADIUS = 7.5;
const PLAYER_MIDDLE = 3; // above the feet
const SEE_THROUGH = 0.45; // opacity of a canopy with the player behind it

const UP = new THREE.Vector3(0, 1, 0);
const TO_CAMERA = new THREE.Vector3(1, 1, 1).normalize(); // it never turns

const between = (min, max) => min + Math.random() * (max - min);

// Trees made in code: a crooked trunk, and a canopy of planes with
// leaves on them. All trees share a few meshes, so more trees cost few draw calls.
export default class Trees {
  constructor({ position }) {
    this.experience = new Experience();
    this.scene = this.experience.scene;
    this.time = this.experience.time;
    this.world = this.experience.world;

    this.opacities = TREES.map(() => 1);
    const parts = TREES.map((tree, i) => this.createTree(tree, i));
    const merge = (name) => mergeGeometries(parts.map((part) => part[name]));

    this.bark = new FlexibleToonMaterial({
      color: 0x74604f,
      isStone: true,
      step: LIGHT_STEPS,
    });
    const leafShape = { alphaMap: this.createLeafTexture(), alphaTest: 0.1 };
    this.foliage = new FlexibleToonMaterial({
      ...leafShape,
      color: 0x62865a,
      step: LIGHT_STEPS,
      isStone: true,
      isFoliage: true,
      opacities: this.opacities,
      transparent: true,
      side: THREE.DoubleSide,
    });
    // Drawn first and only to depth. The leaves that follow then blend just
    // their front, instead of every leaf showing through the others.
    this.foliageDepth = new FlexibleToonMaterial({
      ...leafShape,
      isStone: true,
      isFoliage: true,
      opacities: this.opacities,
      transparent: true,
      colorWrite: false,
      side: THREE.DoubleSide,
    });

    this.trunks = new THREE.Mesh(merge("trunk"), this.bark);
    this.canopies = new THREE.Mesh(merge("canopy"), this.foliage);
    this.canopyDepths = new THREE.Mesh(this.canopies.geometry, this.foliageDepth);
    this.canopyDepths.renderOrder = -2;
    this.canopies.renderOrder = -1; // before the fireflies and other glows
    this.canopies.layers.set(CANOPY_LAYER);
    this.canopyDepths.layers.set(CANOPY_LAYER);

    this.instance = new THREE.Group();
    this.instance.position.set(...position);
    this.instance.add(this.trunks, this.canopyDepths, this.canopies);
    this.trunks.castShadow = true;
    this.canopies.castShadow = true;
    this.trunks.receiveShadow = true;
    this.scene.add(this.instance);

    this.instance.updateMatrixWorld();
    this.world.physics.add(this.trunks, "fixed", "trimesh");
  }

  createTree([x, z, size], index) {
    const angle = between(0, Math.PI * 2);
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(x, 0, z),
      new THREE.Quaternion().setFromAxisAngle(UP, angle),
      new THREE.Vector3(size, size * between(0.92, 1.08), size),
    );
    const tree = {
      trunk: this.createTrunk(),
      canopy: this.createLeaves(angle),
    };
    const { count } = tree.canopy.attributes.position;
    tree.canopy.setAttribute(
      "aTree",
      new THREE.Float32BufferAttribute(new Array(count).fill(index), 1),
    );
    for (const part of Object.values(tree)) part.applyMatrix4(matrix);
    return tree;
  }

  createTrunk() {
    const trunk = new THREE.CylinderGeometry(0.15, 1.15, 13, 7, 6); // ends in a tip
    trunk.translate(0, 6, 0);
    const { position } = trunk.attributes;
    const lean = between(0.3, 0.7);
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      const flare = 1 + 0.7 * Math.max(0, 1 - y / 2.2) ** 2; // roots
      position.setX(i, position.getX(i) * flare + Math.sin(y * 0.45) * lean);
      position.setZ(i, position.getZ(i) * flare);
    }
    trunk.computeVertexNormals();
    return trunk;
  }

  // A cluster of pointed leaves around the middle, with hard pixel edges
  createLeafTexture() {
    const size = LEAF_TEXTURE_SIZE;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.fillStyle = "#fff";
    const leaves = 10;
    for (let i = 0; i < leaves; i++) {
      const length = size * (i % 2 ? 0.34 : 0.48);
      const width = size * 0.13;
      context.setTransform(1, 0, 0, 1, size / 2, size / 2);
      context.rotate(((i + between(-0.25, 0.25)) / leaves) * Math.PI * 2);
      context.beginPath();
      context.moveTo(0, 0);
      context.quadraticCurveTo(length * 0.45, -width, length, 0);
      context.quadraticCurveTo(length * 0.45, width, 0, 0);
      context.fill();
    }

    // The canvas smooths its edges, which would leave half transparent rims
    const image = context.getImageData(0, 0, size, size);
    for (let i = 0; i < image.data.length; i += 4) {
      const value = image.data[i + 3] > 127 ? 255 : 0;
      image.data.set([value, value, value, 255], i);
    }
    context.putImageData(image, 0, 0);

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.NearestFilter;
    texture.magFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    return texture;
  }

  // `angle` is how far the tree gets turned afterwards
  createLeaves(angle) {
    const area = CLUMPS.reduce((sum, clump) => sum + clump[3] ** 2, 0);
    const toCamera = TO_CAMERA.clone().applyAxisAngle(UP, -angle);
    const middle = new THREE.Vector3(0, CANOPY_HEIGHT, 0);
    const facing = new THREE.Quaternion();
    const tilt = new THREE.Quaternion();
    const spin = new THREE.Quaternion();
    const front = new THREE.Vector3(0, 0, 1);
    const planes = [];

    for (const [x, y, z, radius] of CLUMPS) {
      const count = Math.round((PLANES * radius ** 2) / area);
      for (let i = 0; i < count; i++) {
        const out = new THREE.Vector3().randomDirection();
        const position = new THREE.Vector3(x, y, z).addScaledVector(
          out,
          radius * between(0.6, 1),
        );

        const axis = new THREE.Vector3().randomDirection().cross(toCamera);
        tilt.setFromAxisAngle(axis.normalize(), between(0, PLANE_TILT));
        facing.setFromUnitVectors(front, toCamera).premultiply(tilt);
        spin.setFromAxisAngle(front, between(0, Math.PI * 2));

        const size = between(2.8, 3.8);
        const plane = new THREE.PlaneGeometry(size, size)
          .applyQuaternion(facing.multiply(spin))
          .translate(...position);

        // Shaded as a piece of its round group and of the whole round canopy,
        // not by how the plane is turned
        const normal = position.sub(middle).normalize().add(out).normalize();
        for (let v = 0; v < 4; v++) {
          plane.attributes.normal.setXYZ(v, ...normal);
        }
        planes.push(plane);
      }
    }
    return mergeGeometries(planes);
  }

  update() {
    // Both the same, or they would sway apart
    this.foliage.time = this.time.elapsed * 0.001;
    this.foliageDepth.time = this.foliage.time;

    // The middle of the body: the feet can be in view while the head is not
    const player = this.world.character.instance.position.clone();
    player.y += PLAYER_MIDDLE;
    const delta = Math.min(this.time.delta * 0.001, 0.1);
    TREES.forEach(([x, z, size], i) => {
      const canopy = {
        x: this.instance.position.x + x,
        y: CANOPY_HEIGHT * size,
        z: this.instance.position.z + z,
        radius: CANOPY_RADIUS * size,
      };
      const target = isBehind(player, canopy) ? SEE_THROUGH : 1;
      this.opacities[i] = THREE.MathUtils.damp(this.opacities[i], target, 6, delta);
    });
  }
}
