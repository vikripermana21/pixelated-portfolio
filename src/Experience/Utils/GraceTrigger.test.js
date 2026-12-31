import { test } from "node:test";
import assert from "node:assert/strict";
import GraceTrigger from "./GraceTrigger.js";

const press = (trigger, distance, frames = 5) =>
  Array.from({ length: frames }, () => trigger.update(true, distance)).filter(
    Boolean,
  );
const release = (trigger, distance) => trigger.update(false, distance);

test("holding one press activates the Grace only once", () => {
  assert.deepEqual(press(new GraceTrigger(12), 5), ["discover"]);
});

test("pressing out of reach does nothing", () => {
  assert.deepEqual(press(new GraceTrigger(12), 12.1), []);
  assert.equal(new GraceTrigger(12).update(true, 12.1), null);
});

test("a press that starts out of reach does not activate on the way in", () => {
  const trigger = new GraceTrigger(12);
  press(trigger, 20);
  assert.deepEqual(press(trigger, 5), []);
  release(trigger, 5);
  assert.deepEqual(press(trigger, 5), ["discover"]);
});

test("later presses rest instead of discovering again", () => {
  const trigger = new GraceTrigger(12);
  press(trigger, 5);
  release(trigger, 5);
  assert.deepEqual(press(trigger, 5), ["rest"]);
});
