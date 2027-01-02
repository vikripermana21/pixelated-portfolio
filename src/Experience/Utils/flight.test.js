import { test } from "node:test";
import assert from "node:assert/strict";
import { flight } from "./flight.js";

const STEP = 1 / 60;
const SEEDS = [0, 0.13, 0.5, 0.77, 0.99];
const path = (seed, seconds = 60) =>
  Array.from({ length: seconds / STEP }, (_, i) => flight(i * STEP, seed));
const speeds = (points) =>
  points
    .slice(1)
    .map((p, i) => Math.hypot(...p.offset.map((v, k) => v - points[i].offset[k])) / STEP);

test("a firefly never leaves its area", () => {
  for (const seed of SEEDS) {
    for (const { offset: [x, y, z] } of path(seed)) {
      assert.ok(Math.hypot(x, z) <= 1);
      assert.ok(Math.abs(y) <= 1);
    }
  }
});

test("it uses most of its area", () => {
  for (const seed of SEEDS) {
    const xs = path(seed).map(({ offset }) => offset[0]);
    assert.ok(Math.max(...xs) - Math.min(...xs) > 0.9);
  }
});

test("it both darts and rests, without ever jumping", () => {
  for (const seed of SEEDS) {
    const all = speeds(path(seed));
    assert.ok(Math.max(...all) > 0.6, "darts");
    assert.ok(Math.max(...all) < 3, "no jumps");
    const resting = all.filter((speed) => speed < 0.15).length / all.length;
    assert.ok(resting > 0.2 && resting < 0.7, `rests ${resting}`);
  }
});

test("it glows brightest on the way, and dims without going dark at rest", () => {
  const points = path(0.13);
  const all = speeds(points);
  const average = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  const glowWhen = (check) =>
    average(points.slice(1).filter((_, i) => check(all[i])).map(({ glow }) => glow));
  assert.ok(glowWhen((s) => s > 0.4) > glowWhen((s) => s < 0.1) + 0.15);
  assert.ok(points.every(({ glow }) => glow >= 0.6 && glow <= 1.1));
});

test("fireflies do not move in step", () => {
  const [a, b] = [path(0.13), path(0.5)];
  const apart = a.filter(
    (p, i) => Math.hypot(...p.offset.map((v, k) => v - b[i].offset[k])) > 0.2,
  );
  assert.ok(apart.length > a.length * 0.8);
});
