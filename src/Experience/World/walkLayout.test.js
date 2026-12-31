import { test } from "node:test";
import assert from "node:assert/strict";
import { distanceToRoad } from "../Utils/road.js";
import { CELL, wildernessAt } from "../Utils/wilderness.js";
import { LEAD_HOMES, TREES } from "./ruinsLayout.js";
import { ARCH, FALLEN, LANTERNS, TRACES } from "./walkLayout.js";

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const atRuins = ([x, z]) => ({ x: x - 70, z: z - 70 });

test("lanterns line the walk, evenly and on both sides", () => {
  assert.equal(LANTERNS.length, 5);
  for (const lantern of LANTERNS) {
    const edge = distanceToRoad(lantern.x, lantern.z);
    assert.ok(edge > 0.5 && edge < 3, `${edge} from the road`);
  }
  const along = LANTERNS.map(({ x, z }) => -(x + z) * Math.SQRT1_2);
  const gaps = along.slice(1).map((a, i) => a - along[i]);
  assert.ok(Math.max(...gaps) - Math.min(...gaps) < 2, `gaps ${gaps}`);
  assert.ok(along[0] > 16 && along.at(-1) < 84, "between the Grace and the ruins");
  assert.equal(new Set(LANTERNS.map(({ side }) => side)).size, 2);
});

test("the stones of the arch and the pillars leave the road free", () => {
  assert.equal(ARCH.length, 2);
  assert.equal(FALLEN.length, 3);
  for (const { x, z, radius } of [...ARCH, ...FALLEN]) {
    assert.ok(distanceToRoad(x, z) >= radius - 1);
  }
});

test("traces do not touch each other, the firefly lights or the trees at the ruins", () => {
  TRACES.forEach((trace, i) => {
    for (const other of TRACES.slice(i + 1)) {
      assert.ok(distance(trace, other) > trace.radius + other.radius);
    }
    for (const home of LEAD_HOMES) {
      assert.ok(distance(trace, atRuins(home)) > trace.radius + home[3] + 1);
    }
    for (const tree of TREES) {
      assert.ok(distance(trace, atRuins(tree)) > trace.radius + 3);
    }
  });
});

test("nothing wild grows into a trace, and no canopy hides one", () => {
  assert.ok(TRACES.length > 0);
  for (const trace of TRACES) {
    const [cellX, cellZ] = [Math.floor(trace.x / CELL), Math.floor(trace.z / CELL)];
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const { trees, bushes, rocks } = wildernessAt(cellX + i, cellZ + j);
        for (const thing of [...trees, ...bushes, ...rocks]) {
          assert.ok(distance(trace, thing) > trace.radius + 1, "grows into it");
        }
        for (const { x, z } of trees) {
          // Seen from the camera, a canopy covers the ground 12 further back
          assert.ok(distance(trace, { x: x - 12, z: z - 12 }) > trace.radius + 3, "hides it");
        }
      }
    }
  }
});
