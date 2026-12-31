import { test } from "node:test";
import assert from "node:assert/strict";
import { isOnRoad } from "./road.js";
import { scatterOnGrass } from "./scatterOnGrass.js";

const area = { x: -70, z: -70, inner: 23, outer: 48, gap: 6, margin: 4 };

test("places every spot on the grass, clear of the road", () => {
  const spots = scatterOnGrass(60, area);
  assert.equal(spots.length, 60);
  for (const { x, z } of spots) {
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
      const nearX = x + Math.cos(angle) * 3.5;
      const nearZ = z + Math.sin(angle) * 3.5;
      assert.ok(!isOnRoad(nearX, nearZ), `road near ${x}, ${z}`);
    }
  }
});

test("keeps the spots apart and inside the area", () => {
  const spots = scatterOnGrass(60, area);
  spots.forEach((a, i) => {
    const distance = Math.hypot(a.x + 70, a.z + 70);
    assert.ok(distance >= 23 && distance <= 48);
    for (const b of spots.slice(i + 1)) {
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 6);
    }
  });
});

test("gives up instead of hanging when the area is too small", () => {
  assert.ok(scatterOnGrass(60, { ...area, gap: 40 }).length < 60);
});
