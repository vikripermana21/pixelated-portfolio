// The same road as Shaders/Road/road.glsl, for game logic. It skips the uneven
// border, which only matters visually. road.test.js checks the numbers match.
export const ROAD = {
  halfWidth: 10,
  length: 98.995,
  startClearing: 14,
  ruinsClearing: 19,
};

const bend = (along) =>
  Math.sin((along * Math.PI) / ROAD.length) *
  (13 + 9 * Math.sin(along * 0.037 + 0.8));

// A place next to the walk: how far along it, from the Grace (0) to the ruins
// (99), and how far to the right of its middle, seen on the screen
export const besideRoad = (along, right) => {
  const slope = bend(along + 0.5) - bend(along - 0.5);
  const across = bend(along) + right * Math.hypot(1, slope);
  return {
    x: (across - along) * Math.SQRT1_2,
    z: (-across - along) * Math.SQRT1_2,
  };
};

// Distance to the edge of the road or a clearing: negative on it
export const distanceToRoad = (x, z) => {
  const along = -(x + z) * Math.SQRT1_2;
  const across = (x - z) * Math.SQRT1_2;
  const slope = bend(along + 0.5) - bend(along - 0.5);
  const side = Math.abs(across - bend(along)) / Math.hypot(1, slope);
  const past = Math.max(along - ROAD.length, 0);
  return Math.min(
    Math.hypot(x, z) - ROAD.startClearing,
    Math.hypot(x + 70, z + 70) - ROAD.ruinsClearing,
    Math.hypot(side, past) - ROAD.halfWidth,
  );
};

export const isOnRoad = (x, z) => distanceToRoad(x, z) < 0;
