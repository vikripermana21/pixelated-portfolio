import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ROAD, isOnRoad } from "./road.js";

test("the Grace and the ruins are on the road", () => {
  assert.equal(isOnRoad(0, 0), true);
  assert.equal(isOnRoad(-70, -70), true);
});

test("the road bends away from the straight line between the Grace and the ruins", () => {
  assert.equal(isOnRoad(-35, -35), false);
});

test("the road continues past the start but not past the ruins", () => {
  const hasRoad = (along) => {
    for (let across = -40; across <= 40; across++) {
      const x = (across - along) * Math.SQRT1_2;
      const z = (-across - along) * Math.SQRT1_2;
      if (isOnRoad(x, z)) return true;
    }
    return false;
  };
  assert.equal(hasRoad(-1000), true);
  assert.equal(hasRoad(50), true);
  assert.equal(hasRoad(200), false);
});

test("the numbers match the shader that draws the road", () => {
  const glsl = readFileSync(
    new URL("../Shaders/Road/road.glsl", import.meta.url),
    "utf8",
  );
  for (const [name, value] of [
    ["ROAD_HALF_WIDTH", ROAD.halfWidth],
    ["ROAD_LENGTH", ROAD.length],
    ["START_CLEARING", ROAD.startClearing],
    ["RUINS_CLEARING", ROAD.ruinsClearing],
  ]) {
    const [, inShader] = glsl.match(new RegExp(`${name} = ([\\d.]+)`));
    assert.equal(value, Number(inShader), name);
  }
  assert.match(glsl, /anchor \* \(13\.0 \+ 9\.0 \* sin\(along \* 0\.037 \+ 0\.8\)\)/);
});
