import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { closePanel, inputStore, openPanel, setInput } from "./Store.js";

const initial = inputStore.getState();
beforeEach(() => inputStore.setState(initial, true));

test("keys, joystick and E do nothing while the panel is open", () => {
  openPanel();
  setInput({ forward: true, run: true });
  setInput({ stick: { x: 1, y: 0 } });
  setInput({ touchGrace: true });

  const { forward, run, stick, touchGrace } = inputStore.getState();
  assert.deepEqual(
    { forward, run, stick, touchGrace },
    { forward: false, run: false, stick: { x: 0, y: 0 }, touchGrace: false },
  );
});

test("input works again after the panel closes", () => {
  openPanel();
  closePanel();
  setInput({ forward: true });
  assert.equal(inputStore.getState().forward, true);
});

test("opening the panel releases what was held", () => {
  setInput({ forward: true, run: true, stick: { x: 0.5, y: 0.5 } });
  openPanel();
  closePanel();

  const { forward, run, stick } = inputStore.getState();
  assert.deepEqual(
    { forward, run, stick },
    { forward: false, run: false, stick: { x: 0, y: 0 } },
  );
});

test("opening the panel does not cut the kneeling short", () => {
  setInput({ touchGrace: true });
  openPanel();
  assert.equal(inputStore.getState().touchGrace, true);
});
