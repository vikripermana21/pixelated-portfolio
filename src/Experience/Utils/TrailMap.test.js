import { test } from "node:test";
import assert from "node:assert/strict";
import TrailMap from "./TrailMap.js";

const PATCH = 180;
const create = () => new TrailMap(PATCH);
const wait = (map, seconds, focus = { x: 0, z: 0 }) => {
  for (let t = 0; t < seconds; t += 0.05) map.update(0.05, focus);
};

test("walking presses the grass underfoot and nothing further away", () => {
  const map = create();
  map.press(10, 20);
  wait(map, 0.3);
  assert.ok(map.strengthAt(10, 20) > 0.8, `got ${map.strengthAt(10, 20)}`);
  assert.equal(map.strengthAt(16, 20), 0);
});

test("pressed grass stays down for a while, then recovers completely", () => {
  const map = create();
  map.press(0, 0);
  wait(map, 3);
  assert.ok(map.strengthAt(0, 0) > 0.8);
  wait(map, 4);
  const halfway = map.strengthAt(0, 0);
  assert.ok(halfway > 0.05 && halfway < 0.8, `got ${halfway}`);
  wait(map, 5);
  assert.equal(map.strengthAt(0, 0), 0);
});

test("grass is pushed away from the walker", () => {
  const map = create();
  map.press(0, 0);
  wait(map, 0.3);
  assert.ok(map.pushAt(1.5, 0).x > 0.1);
  assert.ok(map.pushAt(-1.5, 0).x < -0.1);
});

test("works far from the start and at negative positions", () => {
  const map = create();
  const focus = { x: -5000, z: 7000 };
  map.press(-5000, 7000);
  wait(map, 0.3, focus);
  assert.ok(map.strengthAt(-5000, 7000) > 0.8);
});

test("an old trail does not show up again one patch further", () => {
  const map = create();
  map.press(0, 0);
  wait(map, 0.3);
  map.update(0.05, { x: PATCH, z: 0 });
  assert.equal(map.strengthAt(PATCH, 0), 0);
});

test("reports changes only while something is moving", () => {
  const map = create();
  assert.equal(map.update(0.05, { x: 0, z: 0 }), false);
  map.press(0, 0);
  assert.equal(map.update(0.05, { x: 0, z: 0 }), true);
  wait(map, 12);
  assert.equal(map.update(0.05, { x: 0, z: 0 }), false);
});
