import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import Experience from "../Experience";
import { FlexibleToonMaterial } from "../Materials/FlexibleToonMaterial";
import { CELL, wildernessAt } from "../Utils/wilderness";
import Copies from "./Copies";
import Trees from "./Trees";
import { between, createCutout, createLeafPlanes, createLeafTexture } from "./leafPlanes";
import { TREES } from "./ruinsLayout";

// No outlines, like grass, but it does hide the glow of what is behind it
const CANOPY_LAYER = 3;
const LIGHT_STEPS = 15; // finer than the ground, or moonlight would not show
const RUINS = -70;

const STEP = 8; // how far the player walks before the plants are picked again
const TALLEST = 40; // ground that the tallest tree covers on the screen
const SOLID_REACH = 26; // trunks and rocks this close can be bumped into

const BUSH_SHAPES = 4;
const ROCK_SHAPES = 4;

const mix = (a, b, t) => a + (b - a) * t;

// Trees, bushes, rocks and flowers that go on forever. Only those around the
// camera exist, see Utils/wilderness.js for what grows where.
export default class Wilderness {
  constructor() {
    this.experience = new Experience();
    this.scene = this.experience.scene;
    this.camera = this.experience.camera;
    this.time = this.experience.time;
    this.world = this.experience.world;

    this.center = new THREE.Vector2(Infinity, Infinity);
    this.cells = new Map();
    this.posts = new Map(); // physics bodies by id
    this.ruinsTrees = TREES.map(([x, z, size], i) => ({
      id: `ruins ${i}`,
      x: RUINS + x,
      z: RUINS + z,
      size,
      shape: (i * 0.38) % 1,
      tone: 1,
    }));

    const foliage = {
      color: 0x62865a,
      step: LIGHT_STEPS,
      alphaMap: createLeafTexture(),
      alphaTest: 0.1,
      isStone: true,
      isFoliage: true,
      side: THREE.DoubleSide,
    };
    this.trees = new Trees({ foliage, layer: CANOPY_LAYER });
    this.bushes = this.createBushes(foliage);
    this.rocks = this.createRocks();
    this.flowers = this.createFlowers(foliage);
    for (const { meshes } of [this.bushes, this.rocks, this.flowers]) {
      this.scene.add(...meshes);
    }
  }

  createBushes(foliage) {
    return new Copies({
      geometries: Array.from({ length: BUSH_SHAPES }, () =>
        createLeafPlanes({
          clumps: [
            [0, 1.7, 0, 1.7],
            [between(1, 1.8), 1.1, between(-1.6, -0.8), 1.3],
            [between(-1.8, -1), 1.2, between(0.6, 1.6), 1.4],
          ],
          count: 30,
          size: [1.7, 2.5],
          middle: [0, 0.6, 0],
        }),
      ),
      material: new FlexibleToonMaterial({ ...foliage, color: 0x587d58 }),
      capacity: 90,
      layer: CANOPY_LAYER,
      castShadow: true,
    });
  }

  createRocks() {
    const stone = new THREE.Color(0x747474);
    const moss = new THREE.Color(0x4f7040);
    const geometries = Array.from({ length: ROCK_SHAPES }, () => {
      const rock = new THREE.IcosahedronGeometry(1.7, 1);
      const { position } = rock.attributes;
      // The corners of the faces are separate points: move equal ones equally
      const moved = new Map();
      for (let i = 0; i < position.count; i++) {
        const p = new THREE.Vector3().fromBufferAttribute(position, i);
        const key = p.toArray().map((v) => v.toFixed(2)).join();
        if (!moved.has(key)) moved.set(key, between(0.78, 1.15));
        p.multiplyScalar(moved.get(key));
        position.setXYZ(i, p.x, Math.max(p.y * 0.85 + 0.7, -0.2), p.z);
      }
      rock.computeVertexNormals(); // flat faces

      const colors = [];
      for (let i = 0; i < position.count; i++) {
        const isMossy = rock.attributes.normal.getY(i) > 0.72;
        colors.push(...(isMossy ? moss : stone));
      }
      rock.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      return rock;
    });
    return new Copies({
      geometries,
      material: new FlexibleToonMaterial({ vertexColors: true, isStone: true }),
      capacity: 40,
      castShadow: true,
    });
  }

  createFlowers(foliage) {
    const blossoms = createCutout((context, size) => {
      for (const [x, y, radius] of [[0.24, 0.42, 0.1], [0.52, 0.2, 0.12], [0.78, 0.46, 0.1]]) {
        context.lineWidth = size * 0.035;
        context.beginPath();
        context.moveTo(x * size, y * size);
        context.quadraticCurveTo(x * size, size * 0.8, size / 2, size);
        context.stroke();
        for (let petal = 0; petal < 5; petal++) {
          const angle = (petal / 5) * Math.PI * 2;
          context.beginPath();
          context.arc(
            (x + Math.cos(angle) * radius * 0.6) * size,
            (y + Math.sin(angle) * radius * 0.6) * size,
            radius * 0.5 * size,
            0,
            Math.PI * 2,
          );
          context.fill();
        }
      }
    });
    // Three bunches next to each other, standing up and facing the camera
    const geometries = [0, 1, 2].map(() => {
      const bunches = [0, 1, 2].map((i) => {
        const height = between(1.7, 2.4);
        const across = (i - 1) * 1.5 + between(-0.4, 0.4);
        const along = between(-1.4, 1.4);
        return new THREE.PlaneGeometry(height, height)
          .translate(across, height / 2, along)
          .rotateY(Math.PI / 4);
      });
      const flowers = mergeGeometries(bunches);
      const { normal } = flowers.attributes;
      for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0);
      return flowers;
    });
    return new Copies({
      geometries,
      material: new FlexibleToonMaterial({
        ...foliage,
        color: 0x8d9ac4,
        alphaMap: blossoms,
      }),
      capacity: 60,
      layer: CANOPY_LAYER,
    });
  }

  cellAt(x, z) {
    const key = `${x},${z}`;
    if (!this.cells.has(key)) {
      const cell = wildernessAt(x, z);
      for (const kind of ["trees", "bushes", "rocks", "flowers"]) {
        cell[kind].forEach((thing, i) => {
          thing.id = `${kind} ${key} ${i}`;
        });
      }
      this.cells.set(key, cell);
    }
    return this.cells.get(key);
  }

  // Everything that can be on the screen until the next pick
  pick() {
    const { focus, halfWidth, halfDepth } = this.camera;
    const width = halfWidth + STEP + 10; // with a canopy hanging in
    const above = halfDepth + STEP + 10;
    const below = halfDepth + STEP + TALLEST;
    const isAround = ({ x, z }) => {
      const across = (x - focus.x - (z - focus.z)) * Math.SQRT1_2;
      const down = (x - focus.x + (z - focus.z)) * Math.SQRT1_2;
      return Math.abs(across) < width && down > -above && down < below;
    };

    const reach = Math.hypot(width, below);
    const [fromX, toX, fromZ, toZ] = [
      focus.x - reach,
      focus.x + reach,
      focus.z - reach,
      focus.z + reach,
    ].map((v) => Math.floor(v / CELL));
    const around = { trees: this.ruinsTrees.filter(isAround), bushes: [], rocks: [], flowers: [] };
    const seen = this.cells;
    this.cells = new Map();
    for (let x = fromX; x <= toX; x++) {
      for (let z = fromZ; z <= toZ; z++) {
        const key = `${x},${z}`;
        if (seen.has(key)) this.cells.set(key, seen.get(key));
        const cell = this.cellAt(x, z);
        for (const kind in around) {
          for (const thing of cell[kind]) if (isAround(thing)) around[kind].push(thing);
        }
      }
    }
    return around;
  }

  plant() {
    const { trees, bushes, rocks, flowers } = this.pick();
    // The trees at the ruins already have a size
    const sized = trees.map((tree) =>
      tree.id.startsWith("ruins")
        ? tree
        : { ...tree, size: mix(0.7, 1.25, tree.size), tone: mix(0.6, 1.05, tree.tone) },
    );
    const scaled = (things, min, max) =>
      things.map((thing) => {
        const size = mix(min, max, thing.size);
        const tone = mix(0.8, 1.15, thing.tone);
        return { ...thing, size, tone, scale: [size, size, size] };
      });

    this.trees.set(sized);
    this.bushes.set(scaled(bushes, 0.7, 1.25));
    const solidRocks = scaled(rocks, 0.8, 1.3);
    this.rocks.set(solidRocks);
    this.flowers.set(scaled(flowers, 0.8, 1.2));
    this.setPosts([
      ...this.trees.trees,
      ...solidRocks.map((rock) => ({ ...rock, radius: 1.6 * rock.size })),
    ]);
  }

  setPosts(solids) {
    const { focus } = this.camera;
    const { physics } = this.world;
    const near = new Map(
      solids
        .filter(({ x, z }) => Math.hypot(x - focus.x, z - focus.z) < SOLID_REACH)
        .map((solid) => [solid.id, solid]),
    );
    for (const [id, body] of this.posts) {
      if (near.has(id)) continue;
      physics.remove(body);
      this.posts.delete(id);
    }
    for (const [id, { x, z, radius }] of near) {
      if (!this.posts.has(id)) this.posts.set(id, physics.addPost(x, z, radius));
    }
  }

  // The view grew: pick again
  resize() {
    this.center.set(Infinity, Infinity);
  }

  update() {
    const { x, z } = this.camera.focus;
    if (Math.hypot(x - this.center.x, z - this.center.y) > STEP) {
      this.center.set(x, z);
      this.plant();
    }
    const time = this.time.elapsed * 0.001;
    this.bushes.meshes[0].material.time = time;
    this.flowers.meshes[0].material.time = time;
    this.trees.update();
  }
}
