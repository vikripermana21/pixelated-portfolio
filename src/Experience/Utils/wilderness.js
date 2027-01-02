import { LEAD_HOMES, TREES } from "../World/ruinsLayout.js";
import { TRACES } from "../World/walkLayout.js";
import { distanceToRoad } from "./road.js";

export const CELL = 24;
const SLOTS = 3; // per side of a cell, each with room for one thing
const SLOT = CELL / SLOTS;
const JITTER = 2.1; // from the middle of a slot, so neighbors never touch

const NEAR = 15; // this close to the road it is thickest
const FAR = 90; // from here on it is thinnest
const THIN = 0.3; // what is left there
const GROVE = 46; // size of groves and clearings

const RUINS = -70;
const DOWN_SCREEN = 12; // a canopy hides the ground this far behind its tree

const clamp = (value) => Math.min(Math.max(value, 0), 1);
const smoothstep = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

// Always the same number between 0 and 1 for the same place, at any distance
const random = (x, z, salt) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(salt, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 1911520717);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

const noise = (x, z) => {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [smoothstep(0, 1, x - i), smoothstep(0, 1, z - j)];
  return mix(
    mix(random(i, j, 91), random(i + 1, j, 91), u),
    mix(random(i, j + 1, 91), random(i + 1, j + 1, 91), u),
    v,
  );
};

const isClearOf = (homes, x, z, room) =>
  homes.every(
    (home) => Math.hypot(x - RUINS - home[0], z - RUINS - home[1]) >= room(home),
  );
const isClearOfLights = (x, z, extra) =>
  isClearOf(LEAD_HOMES, x, z, ([, , , roam]) => roam + extra);

const isClearOfTraces = (x, z, extra) =>
  TRACES.every((trace) => Math.hypot(x - trace.x, z - trace.z) > trace.radius + extra);

const canHoldTree = (x, z, road) =>
  road >= 6 &&
  isClearOfLights(x, z, 5) &&
  isClearOfLights(x - DOWN_SCREEN, z - DOWN_SCREEN, 3) && // hides no pool
  isClearOf(TREES, x, z, () => 11) &&
  isClearOfTraces(x, z, 4) &&
  isClearOfTraces(x - DOWN_SCREEN, z - DOWN_SCREEN, 5);
const canHoldSmall = (x, z, road) =>
  road >= 2 &&
  isClearOfLights(x, z, 2) &&
  isClearOf(TREES, x, z, () => 4) &&
  isClearOfTraces(x, z, 2);

// Everything that grows in one cell of the endless world. Nothing is stored:
// the place itself decides, so it looks the same on every visit.
export const wildernessAt = (cellX, cellZ) => {
  const cell = { trees: [], bushes: [], rocks: [], flowers: [] };

  for (let i = 0; i < SLOTS * SLOTS; i++) {
    const slotX = cellX * SLOTS + (i % SLOTS);
    const slotZ = cellZ * SLOTS + Math.floor(i / SLOTS);
    const pick = (salt) => random(slotX, slotZ, salt);
    const x = (slotX + 0.5) * SLOT + (pick(1) * 2 - 1) * JITTER;
    const z = (slotZ + 0.5) * SLOT + (pick(2) * 2 - 1) * JITTER;

    const road = distanceToRoad(x, z);
    const density = mix(1, THIN, smoothstep(NEAR, FAR, road));
    const grove = smoothstep(0.42, 0.72, noise(x / GROVE, z / GROVE));
    const thing = { x, z, size: pick(3), shape: pick(4), tone: pick(5) };

    // Every other slot, like on a chessboard, so trunks have some room
    const chance = (0.04 + 0.56 * grove) * density;
    if ((slotX + slotZ) % 2 === 0 && pick(6) < chance && canHoldTree(x, z, road)) {
      cell.trees.push(thing);
      continue;
    }
    if (!canHoldSmall(x, z, road)) continue;

    const kind = pick(7);
    if (kind < 0.09 * density) cell.rocks.push(thing);
    else if (kind < (0.16 + 0.3 * grove) * density) cell.bushes.push(thing);
    // Flowers like the open spots
    else if (kind > 1 - 0.2 * (1 - grove) * density) cell.flowers.push(thing);
  }
  return cell;
};
