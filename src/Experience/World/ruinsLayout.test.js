import { test } from "node:test";
import assert from "node:assert/strict";
import { isOnRoad } from "../Utils/road.js";
import { LEAD_HOMES, TREES } from "./ruinsLayout.js";

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test("trees grow on the grass, with room beside the road", () => {
  assert.ok(TREES.length > 0);
  for (const [x, z] of TREES) {
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
      const nearX = x - 70 + Math.cos(angle) * 4;
      const nearZ = z - 70 + Math.sin(angle) * 4;
      assert.ok(!isOnRoad(nearX, nearZ), `road near ${x}, ${z}`);
    }
  }
});

test("no firefly light floats into a tree, or a tree into another", () => {
  TREES.forEach((tree, i) => {
    for (const home of LEAD_HOMES) {
      assert.ok(distance(tree, home) >= 7, `${tree} is too close to ${home}`);
    }
    for (const other of TREES.slice(i + 1)) {
      assert.ok(distance(tree, other) >= 14, `${tree} is too close to ${other}`);
    }
  });
});
