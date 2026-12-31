import { test } from "node:test";
import assert from "node:assert/strict";
import LoadProgress from "./LoadProgress.js";

const create = () => new LoadProgress(["files", "physics", "world"]);

test("starts empty and grows with every file", () => {
  const progress = create();
  assert.equal(progress.ratio, 0);
  progress.setFiles(5, 10);
  const half = progress.ratio;
  assert.ok(half > 0.3 && half < 0.6, `got ${half}`);
  progress.setFiles(6, 10);
  assert.ok(progress.ratio > half);
});

test("never goes back when more files turn up", () => {
  const progress = create();
  progress.setFiles(9, 10);
  const before = progress.ratio;
  progress.setFiles(9, 20);
  assert.equal(progress.ratio, before);
});

test("is full only when every step is finished, in any order", () => {
  for (const order of [
    ["files", "physics", "world"],
    ["physics", "files", "world"],
  ]) {
    const progress = create();
    progress.setFiles(10, 10);
    for (const step of order) {
      assert.equal(progress.isDone, false);
      assert.ok(progress.ratio < 1);
      progress.finish(step);
    }
    assert.equal(progress.isDone, true);
    assert.equal(progress.ratio, 1);
  }
});

test("finishing the same step twice counts once", () => {
  const progress = create();
  progress.finish("files");
  const once = progress.ratio;
  progress.finish("files");
  assert.equal(progress.ratio, once);
  assert.equal(progress.isDone, false);
});

test("a failure is final, even if everything else finishes", () => {
  const progress = create();
  assert.equal(progress.hasFailed, false);
  progress.fail();
  for (const step of ["files", "physics", "world"]) progress.finish(step);
  assert.equal(progress.hasFailed, true);
  assert.equal(progress.isDone, false);
});
