import { isOnRoad } from "./road.js";

const TRIES = 200; // per spot, before the area counts as full

const isGrassAround = (x, z, margin) => {
  if (isOnRoad(x, z)) return false;
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    if (isOnRoad(x + Math.cos(angle) * margin, z + Math.sin(angle) * margin)) {
      return false;
    }
  }
  return true;
};

// Random spots in a ring around a point: at least `gap` apart, and `margin`
// away from the road. Returns fewer when there is no room left.
export const scatterOnGrass = (count, { x, z, inner, outer, gap, margin }) => {
  const spots = [];
  for (let tries = count * TRIES; tries > 0 && spots.length < count; tries--) {
    const angle = Math.random() * Math.PI * 2;
    // The square root spreads them evenly instead of crowding the middle
    const reach = Math.sqrt(
      inner ** 2 + Math.random() * (outer ** 2 - inner ** 2),
    );
    const spot = { x: x + Math.cos(angle) * reach, z: z + Math.sin(angle) * reach };

    const hasRoom = spots.every(
      (other) => Math.hypot(other.x - spot.x, other.z - spot.z) >= gap,
    );
    if (hasRoom && isGrassAround(spot.x, spot.z, margin)) spots.push(spot);
  }
  return spots;
};
