import { test } from "node:test";
import assert from "node:assert/strict";
import { isBehind } from "./isBehind.js";

const canopy = { x: 10, y: 12, z: 10, radius: 7 };

test("a player hidden by the canopy is behind it", () => {
  // The camera looks down at 45°, so 12 up covers the ground 12 further back
  assert.equal(isBehind({ x: -2, y: 0, z: -2 }, canopy), true);
});

test("a player under or in front of the tree is not", () => {
  assert.equal(isBehind({ x: 14, y: 0, z: 14 }, canopy), false);
  assert.equal(isBehind({ x: 30, y: 0, z: 30 }, canopy), false);
});

test("a player next to the canopy on screen is not", () => {
  assert.equal(isBehind({ x: 10, y: 0, z: -14 }, canopy), false);
  assert.equal(isBehind({ x: -30, y: 0, z: -30 }, canopy), false);
});

test("a player in line with the canopy, but closer to the camera, is not", () => {
  assert.equal(isBehind({ x: 30, y: 32, z: 30 }, canopy), false);
});
