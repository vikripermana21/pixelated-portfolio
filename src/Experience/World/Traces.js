import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import Experience from "../Experience";
import { FlexibleToonMaterial } from "../Materials/FlexibleToonMaterial";
import vertexShader from "../Shaders/Lantern/flame.vert";
import fragmentShader from "../Shaders/Lantern/flame.frag";
import { BLOOM_LAYER, createGlowMaterial } from "./Grace/createMaterial";
import { ARCH, FALLEN, LANTERNS } from "./walkLayout";

const LANTERN_REACH = 18; // the player lights a lantern from here
const LIGHT_REACH = 15;
const FLAME_HEIGHT = 4.75;
const PILLAR = 1.8; // size of the pillar pieces, those at the ruins are 2

// Turns "right on the screen" into the x of a group, and "towards the camera"
// into its z
const FACE_CAMERA = Math.PI / 4;

const box = (width, height, depth, x, y, z) =>
  new THREE.BoxGeometry(width, height, depth).translate(x, y, z);

// Traces of the old world along the walk: a broken arch, fallen pillars, and
// lanterns that light up when the player passes, and stay lit
export default class Traces {
  constructor() {
    this.experience = new Experience();
    this.scene = this.experience.scene;
    this.time = this.experience.time;
    this.debug = this.experience.debug;
    this.world = this.experience.world;
    this.params = { color: "#ffa14a", light: 60 };

    this.stone = new FlexibleToonMaterial({ color: 0x747474, isStone: true });
    this.setPieces();
    this.setArch();
    FALLEN.forEach((spot, i) => this.setFallen(spot, i));
    this.setLanterns();
    this.setTweaks();
  }

  // Shared with the ruins: parts of the pillar model
  setPieces() {
    const { scene } = this.experience.resources.items.pillarsModel;
    const piece = (name) => scene.getObjectByName(name).geometry;
    this.pieces = {
      pillar: piece("Cube"),
      brokenPillar: piece("Cube001"),
      stump: piece("Cube003"),
      rubble: [piece("Cube006"), piece("Cube007"), piece("Cube008")],
    };
  }

  createGroup({ x, z }) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = FACE_CAMERA;
    this.scene.add(group);
    return group;
  }

  // All stones of one place are drawn as a single mesh.
  // stones: [geometry, { at, turn, size }]
  addStones(spot, stones) {
    const parts = stones.map(([geometry, { at, turn = [0, 0, 0], size = 1 }]) => {
      const part = new THREE.BufferGeometry();
      part.setIndex(geometry.index);
      for (const name of ["position", "normal"]) {
        part.setAttribute(name, geometry.attributes[name].clone());
      }
      return part.applyMatrix4(
        new THREE.Matrix4().compose(
          new THREE.Vector3(...at),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
          new THREE.Vector3(size, size, size),
        ),
      );
    });

    const mesh = new THREE.Mesh(mergeGeometries(parts), this.stone);
    mesh.castShadow = true;
    mesh.receiveShadow = true; // only from the fireflies
    const group = this.createGroup(spot);
    group.add(mesh);
    group.updateMatrixWorld(true);
    this.world.physics.add(mesh, "fixed", "trimesh");
    return group;
  }

  setArch() {
    const { pillar, brokenPillar, rubble } = this.pieces;
    const upright = { at: [0, 2.8 * PILLAR, 0], size: PILLAR };
    // The start of the curve, block by block
    const top = 5.6 * PILLAR;
    const radius = 8;
    const curve = [0.16, 0.44, 0.72, 0.98].map((angle, i) => {
      const block = box(2.7 - i * 0.12, 2.15, 2.5 - i * 0.1, 0, 0, 0);
      return [
        block,
        {
          at: [radius - Math.cos(angle) * radius, top + Math.sin(angle) * radius, 0],
          turn: [0, 0, -angle + (i === 3 ? -0.09 : 0)], // about to fall
        },
      ];
    });
    this.addStones(ARCH[0], [[pillar, upright], ...curve]);

    // The other foot, with what fell off half sunk into the grass
    this.addStones(ARCH[1], [
      [brokenPillar, upright],
      [box(2.6, 2.1, 2.4, 0, 0, 0), { at: [4.6, 0.7, 1.6], turn: [0.2, 0.5, 0.35] }],
      [box(2.4, 2, 2.3, 0, 0, 0), { at: [3.2, 0.5, -3.4], turn: [-0.25, 1.1, 0.15] }],
      [rubble[0], { at: [6.8, 0.7, -1.4], turn: [0, 2, 0], size: 1.1 }],
    ]);
  }

  // A pillar in the grass, next to what it broke off from
  setFallen(spot, i) {
    const { pillar, stump, rubble } = this.pieces;
    const flip = i % 2 ? -1 : 1;
    const turn = [0.35, -0.5, 0.15][i];
    const size = PILLAR * 0.85;

    this.addStones(spot, [
      [pillar, { at: [1.2 * flip, 1.1, 0.8], turn: [0, turn, Math.PI / 2 + 0.06 * flip], size }],
      [stump, { at: [-4.4 * flip, 1.6, -3], turn: [0.06, turn, 0.09 * flip], size }],
      [rubble[i], { at: [3.6 * flip, 0.6, -3.2], turn: [0.2, i * 2, 0.1], size: 1.2 }],
      [rubble[(i + 1) % 3], { at: [-3.4 * flip, 0.4, 3.6], turn: [0, i * 1.3, 0.2], size: 0.9 }],
    ]);
  }

  createLantern() {
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) =>
      box(0.32, 1.5, 0.32, x * 0.72, 4.75, z * 0.72),
    );
    const roof = new THREE.ConeGeometry(1.95, 1.2, 4, 1)
      .rotateY(Math.PI / 4)
      .translate(0, 6.1, 0);
    return mergeGeometries([
      box(2.1, 0.7, 2.1, 0, 0.3, 0),
      box(0.95, 3.1, 0.95, 0, 2.2, 0),
      box(2, 0.35, 2, 0, 3.85, 0),
      ...corners,
      roof,
      box(0.5, 0.5, 0.5, 0, 6.85, 0),
    ]);
  }

  setLanterns() {
    this.color = new THREE.Color(this.params.color);
    const geometry = this.createLantern();
    const plane = new THREE.PlaneGeometry(1, 1);

    this.lanterns = LANTERNS.map((spot, i) => {
      const lean = 0.04 * spot.side * (i % 2 ? 1 : -1.4);
      const group = this.addStones(spot, [
        [geometry, { at: [0, 0, 0], turn: [lean, lean * 9, lean] }],
      ]);

      const material = createGlowMaterial(vertexShader, fragmentShader, {
        uTime: { value: i * 13 },
        uLit: { value: 0 },
        uColor: { value: this.color },
      });
      const flame = new THREE.Mesh(plane, material);
      flame.position.y = FLAME_HEIGHT;
      flame.layers.set(BLOOM_LAYER);

      // Always in the scene, or lighting one would rebuild every material
      const light = new THREE.PointLight(this.color, 0, LIGHT_REACH, 1);
      light.position.y = FLAME_HEIGHT - 0.6;
      group.add(flame, light);
      return { ...spot, isLit: false, lit: 0, light, material, seed: i * 13 };
    });
  }

  setTweaks() {
    if (!this.debug.active) return;

    const tweaks = this.debug.ui.addFolder({ title: "Lanterns", expanded: false });
    tweaks.addBinding(this.params, "color").on("change", (ev) => {
      this.color.set(ev.value);
      for (const { light } of this.lanterns) light.color.set(ev.value);
    });
    tweaks.addBinding(this.params, "light", { min: 0, max: 150 });
  }

  update() {
    const time = this.time.elapsed * 0.001;
    const delta = Math.min(this.time.delta * 0.001, 0.1);
    const player = this.world.character.instance.position;

    for (const lantern of this.lanterns) {
      const { x, z, light, material, seed } = lantern;
      if (Math.hypot(player.x - x, player.z - z) < LANTERN_REACH) {
        lantern.isLit = true;
      }
      const target = lantern.isLit ? 1 : 0;
      lantern.lit = THREE.MathUtils.damp(lantern.lit, target, 2.5, delta);

      const flicker = 0.94 + 0.06 * Math.sin(time * 5 + seed) * Math.sin(time * 3.1 + seed);
      light.intensity = this.params.light * lantern.lit * flicker;
      material.uniforms.uTime.value = time + seed;
      material.uniforms.uLit.value = lantern.lit;
    }
  }
}
