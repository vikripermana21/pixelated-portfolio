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

test("fireflies with a light roam without crossing the road or a trunk", () => {
  // The first one lights the broken wall, right at the edge of the dirt
  LEAD_HOMES.forEach(([x, z, , roam], i) => {
    assert.ok(roam > 0, `${x}, ${z} does not move`);
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 16) {
      const spot = [x + Math.cos(angle) * roam, z + Math.sin(angle) * roam];
      if (i > 0) {
        assert.ok(!isOnRoad(spot[0] - 70, spot[1] - 70), `${x}, ${z} reaches the road`);
      }
      for (const tree of TREES) {
        assert.ok(distance(tree, spot) >= 2.5, `${x}, ${z} reaches a trunk`);
      }
    }
  });
});
