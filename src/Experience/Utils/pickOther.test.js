import { test } from "node:test";
import assert from "node:assert/strict";
import { pickOther } from "./pickOther.js";

test("never picks the same item twice in a row, and uses them all", () => {
  const seen = new Set();
  let last = -1;
  for (let i = 0; i < 500; i++) {
    const next = pickOther(4, last);
    assert.ok(Number.isInteger(next) && next >= 0 && next < 4, `got ${next}`);
    assert.notEqual(next, last);
    seen.add(next);
    last = next;
  }
  assert.equal(seen.size, 4);
});

test("a single item can repeat", () => {
  assert.equal(pickOther(1, 0), 0);
});
