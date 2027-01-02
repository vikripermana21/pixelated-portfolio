import * as THREE from "three";
import Experience from "../Experience";
import { FlexibleToonMaterial } from "../Materials/FlexibleToonMaterial";
import { isBehind } from "../Utils/isBehind";
import Copies from "./Copies";
import { between, createLeafPlanes } from "./leafPlanes";

const SHAPES = 5;
const CAPACITY = 90; // copies per shape
const FADING = 8; // and how many of those can fade at once
const PLANES = 110; // per tree, each showing a cluster of leaves
// Round groups of planes that make up a canopy: x, y, z and radius
const CLUMPS = [
  [0, 13, 0, 5],
  [2.8, 11, 1.6, 3.6],
  [-2.6, 11.4, -1.8, 3.8],
  [-1.4, 10.6, 2.8, 3.4],
  [0.6, 16.4, -0.4, 3.4],
];
const TRUNK_RADIUS = 1.3;

const CANOPY_HEIGHT = 12; // its middle
const CANOPY_RADIUS = 7.5;
const PLAYER_MIDDLE = 3; // above the feet
const SEE_THROUGH = 0.45; // opacity of a canopy with the player behind it

// Trees made in code: a crooked trunk, and a canopy of planes with leaves on
// them. Call `set` with the trees that are around.
export default class Trees {
  constructor({ foliage, layer }) {
    this.experience = new Experience();
    this.time = this.experience.time;
    this.world = this.experience.world;
    this.trees = [];
    this.opacities = new Map(); // of the trees that are not solid right now

    const canopies = Array.from({ length: SHAPES }, () => this.createCanopy());
    const bark = new FlexibleToonMaterial({
      color: 0x74604f,
      isStone: true,
      step: foliage.step,
    });
    this.trunks = new Copies({
      geometries: canopies.map(() => this.createTrunk()),
      material: bark,
      capacity: CAPACITY,
      castShadow: true,
    });
    for (const mesh of this.trunks.meshes) mesh.receiveShadow = true;

    this.canopies = new Copies({
      geometries: canopies,
      material: new FlexibleToonMaterial(foliage),
      capacity: CAPACITY,
      layer,
      castShadow: true,
    });

    // Canopies in front of the player are drawn twice: first only to depth, then
    // with color. That blends just their front, instead of every leaf showing
    // through the others.
    const faded = canopies.map((canopy) => {
      const geometry = canopy.clone();
      const opacity = new THREE.InstancedBufferAttribute(new Float32Array(FADING), 1);
      return geometry.setAttribute("aOpacity", opacity);
    });
    const createFaded = (params, renderOrder, castShadow) => {
      const copies = new Copies({
        geometries: faded,
        material: new FlexibleToonMaterial({ ...foliage, transparent: true, ...params }),
        capacity: FADING,
        layer,
        castShadow,
      });
      for (const mesh of copies.meshes) mesh.renderOrder = renderOrder;
      return copies;
    };
    this.fadedDepths = createFaded({ colorWrite: false }, -2, false);
    this.fadedCanopies = createFaded({}, -1, true); // before the glows

    this.parts = [this.trunks, this.canopies, this.fadedDepths, this.fadedCanopies];
    this.leafMaterials = this.parts.slice(1).map(({ meshes }) => meshes[0].material);
    for (const { meshes } of this.parts) this.experience.scene.add(...meshes);
  }

  createCanopy() {
    const clumps = CLUMPS.map(([x, y, z, radius]) => [
      x * between(0.6, 1.4),
      y + between(-0.6, 0.6),
      z * between(0.6, 1.4),
      radius * between(0.9, 1.1),
    ]);
    // Some lean the other way
    if (Math.random() < 0.5) for (const clump of clumps) clump[0] *= -1;
    return createLeafPlanes({
      clumps,
      count: PLANES,
      size: [2.8, 3.8],
      middle: [0, CANOPY_HEIGHT, 0],
    });
  }

  createTrunk() {
    const trunk = new THREE.CylinderGeometry(0.15, 1.15, 13, 7, 6); // ends in a tip
    trunk.translate(0, 6, 0);
    trunk.rotateY(between(0, Math.PI * 2));
    const { position } = trunk.attributes;
    const lean = between(0.3, 0.7) * (Math.random() < 0.5 ? -1 : 1);
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      const flare = 1 + 0.7 * Math.max(0, 1 - y / 2.2) ** 2; // roots
      position.setX(i, position.getX(i) * flare + Math.sin(y * 0.45) * lean);
      position.setZ(i, position.getZ(i) * flare);
    }
    trunk.computeVertexNormals();
    return trunk;
  }

  // trees: { id, x, z, size, shape, tone }
  set(trees) {
    this.trees = trees.map((tree) => ({
      ...tree,
      scale: [tree.size, tree.size * (0.92 + 0.16 * tree.shape), tree.size],
      radius: TRUNK_RADIUS * tree.size,
    }));
    this.trunks.set(this.trees);
    this.setCanopies();
  }

  setCanopies() {
    const faded = [];
    const solid = [];
    for (const tree of this.trees) {
      const opacity = this.opacities.get(tree.id);
      if (opacity === undefined) solid.push(tree);
      else faded.push({ ...tree, opacity });
    }
    this.canopies.set(solid);
    this.fadedDepths.set(faded);
    this.fadedCanopies.set(faded);
  }

  fade() {
    // The middle of the body: the feet can be in view while the head is not
    const player = this.world.character.instance.position.clone();
    player.y += PLAYER_MIDDLE;
    const delta = Math.min(this.time.delta * 0.001, 0.1);

    const wasFading = this.opacities.size > 0;
    const next = new Map();
    for (const { id, x, z, size } of this.trees) {
      const canopy = { x, y: CANOPY_HEIGHT * size, z, radius: CANOPY_RADIUS * size };
      const target = isBehind(player, canopy) ? SEE_THROUGH : 1;
      const now = this.opacities.get(id) ?? 1;
      const opacity = THREE.MathUtils.damp(now, target, 6, delta);
      if (target < 1 || opacity < 0.99) next.set(id, opacity);
    }
    this.opacities = next;
    if (wasFading || next.size > 0) this.setCanopies();
  }

  update() {
    const time = this.time.elapsed * 0.001;
    for (const material of this.leafMaterials) material.time = time;
    this.fade();
  }
}
