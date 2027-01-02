import { test } from "node:test";
import assert from "node:assert/strict";
import { distanceToRoad } from "./road.js";
import { CELL, wildernessAt } from "./wilderness.js";
import { LEAD_HOMES, TREES } from "../World/ruinsLayout.js";

const KINDS = ["trees", "bushes", "rocks", "flowers"];
const RUINS = -70;

// Everything in a square of cells
const collect = (cellX, cellZ, reach) => {
  const all = { trees: [], bushes: [], rocks: [], flowers: [] };
  for (let x = cellX - reach; x <= cellX + reach; x++) {
    for (let z = cellZ - reach; z <= cellZ + reach; z++) {
      const cell = wildernessAt(x, z);
      for (const kind of KINDS) all[kind].push(...cell[kind]);
    }
  }
  return all;
};
const around = collect(-1, -1, 9); // the walk, the ruins and well beyond

test("a place always grows the same things", () => {
  assert.deepEqual(wildernessAt(4, -7), wildernessAt(4, -7));
  assert.notDeepEqual(collect(4, -7, 1), collect(9, -7, 1));
});

test("things stay inside their own cell", () => {
  for (const kind of KINDS) {
    for (const { x, z } of collect(3, 5, 0)[kind]) {
      assert.equal(Math.floor(x / CELL), 3);
      assert.equal(Math.floor(z / CELL), 5);
    }
  }
});

test("nothing grows on the road, the Grace or the platform", () => {
  const room = { trees: 6, bushes: 2, rocks: 2, flowers: 0.5 };
  for (const kind of KINDS) {
    assert.ok(around[kind].length > 20, `only ${around[kind].length} ${kind}`);
    for (const { x, z } of around[kind]) {
      assert.ok(distanceToRoad(x, z) >= room[kind], `${kind} at ${x}, ${z}`);
    }
  }
});

test("fireflies with a light keep their space", () => {
  for (const [homeX, homeZ, , roam] of LEAD_HOMES) {
    for (const { x, z } of [...around.trees, ...around.rocks, ...around.bushes]) {
      const distance = Math.hypot(x - RUINS - homeX, z - RUINS - homeZ);
      assert.ok(distance >= roam + 2, `${x}, ${z} is in the way`);
    }
  }
});

test("trunks and rocks never overlap, also not with the trees at the ruins", () => {
  const solid = [
    ...around.trees,
    ...around.rocks,
    ...TREES.map(([x, z]) => ({ x: x + RUINS, z: z + RUINS })),
  ];
  solid.forEach((a, i) => {
    for (const b of solid.slice(i + 1)) {
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 3.5);
    }
  });
});

test("it is thicker along the road than far away, but never empty", () => {
  const big = ({ trees, bushes, rocks }) => trees.length + bushes.length + rocks.length;
  const road = collect(6, 6, 4); // along the endless road
  const far = collect(40, -40, 4);
  const veryFar = collect(5000 / CELL | 0, 0, 4);
  assert.ok(big(road) > big(far) * 1.5, `${big(road)} against ${big(far)}`);
  assert.ok(far.trees.length > 3 && veryFar.trees.length > 3);
});

test("trees stand in groves, with clearings between them", () => {
  const counts = [];
  for (let x = 4; x < 34; x += 2) {
    for (let z = -34; z < -4; z += 2) {
      const block = [[0, 0], [1, 0], [0, 1], [1, 1]].map(
        ([i, j]) => wildernessAt(x + i, z + j).trees.length,
      );
      counts.push(block.reduce((a, b) => a + b));
    }
  }
  const mean = counts.reduce((a, b) => a + b) / counts.length;
  const variance = counts.reduce((sum, n) => sum + (n - mean) ** 2, 0) / counts.length;
  // Evenly random trees would give about 1
  assert.ok(variance / mean > 1.5, `clustering ${variance / mean}`);
  assert.ok(counts.filter((n) => n === 0).length > counts.length * 0.15);
});
