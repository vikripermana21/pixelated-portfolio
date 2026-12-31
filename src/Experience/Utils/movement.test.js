import { test } from "node:test";
import assert from "node:assert/strict";
import {
  damp,
  dampAngle,
  keysToVector,
  screenToWorld,
  stickToVector,
} from "./movement.js";

const near = (actual, expected, tolerance = 1e-9) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${expected}, got ${actual}`,
  );
const length = ({ x, y, z }) => Math.hypot(x, y ?? z);
const deg = (degrees) => (degrees * Math.PI) / 180;

test("screen up moves away from the camera, equally along -x and -z", () => {
  const move = screenToWorld(0, 1);
  near(move.x, -Math.SQRT1_2);
  near(move.z, -Math.SQRT1_2);
});

test("screen right moves along +x and -z", () => {
  const move = screenToWorld(1, 0);
  near(move.x, Math.SQRT1_2);
  near(move.z, -Math.SQRT1_2);
});

test("a single key gives a full-length direction", () => {
  assert.deepEqual(keysToVector({ forward: true }), { x: 0, y: 1 });
  assert.deepEqual(keysToVector({ left: true }), { x: -1, y: 0 });
});

test("diagonal keys are not faster than straight ones", () => {
  const move = keysToVector({ forward: true, right: true });
  near(length(move), 1);
  near(move.x, move.y);
});

test("opposite keys cancel out", () => {
  assert.deepEqual(keysToVector({ forward: true, backward: true }), {
    x: 0,
    y: 0,
  });
});

test("the stick ignores tiny movements", () => {
  assert.deepEqual(stickToVector(deg(90), 5, 50), { x: 0, y: 0 });
});

test("the stick keeps its direction at full tilt", () => {
  const move = stickToVector(deg(30), 50, 50);
  near(move.x, Math.cos(deg(30)));
  near(move.y, Math.sin(deg(30)));
});

test("a half tilted stick gives partial strength", () => {
  const strength = length(stickToVector(deg(90), 25, 50));
  assert.ok(strength > 0.3 && strength < 0.5, `got ${strength}`);
});

test("damping does not depend on the frame rate", () => {
  const run = (fps) => {
    let value = 0;
    for (let i = 0; i < fps; i++) value = damp(value, 10, 3, 1 / fps);
    return value;
  };
  near(run(30), 10 * (1 - Math.exp(-3)), 1e-6);
  near(run(60), run(30), 1e-6);
  near(run(120), run(30), 1e-6);
});

test("turning takes the short way around", () => {
  const next = dampAngle(deg(170), deg(-170), 5, 0.01);
  assert.ok(next > deg(170) && next < deg(190), `got ${next}`);
});
