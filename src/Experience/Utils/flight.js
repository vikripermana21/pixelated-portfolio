const DART = 0.62; // share of the time spent flying, the rest is hovering
const SPOTS = 0.74; // how far out it lands; the curves and bobbing need the rest
const CURVE = 0.2;
const BOB = 0.05;

const fract = (value) => value - Math.floor(value);
const random = (n, seed) =>
  fract(Math.sin(n * 127.1 + seed * 311.7) * 43758.5453);

// Where the firefly rests after its nth flight
const spot = (n, seed) => {
  const angle = random(n, seed) * Math.PI * 2;
  const reach = Math.sqrt(random(n + 0.3, seed)) * SPOTS;
  return [
    Math.cos(angle) * reach,
    (random(n + 0.6, seed) * 2 - 1) * SPOTS,
    Math.sin(angle) * reach,
  ];
};

// A firefly hovers, darts to a new spot in a curve, and hovers again.
// Returns its offset, inside a circle of radius 1 and between -1 and 1 high,
// and its glow. `seed` is between 0 and 1.
export const flight = (time, seed) => {
  const legs = time / (2.4 + 1.6 * random(0.5, seed)) + seed * 97;
  const n = Math.floor(legs);
  const progress = Math.min((legs - n) / DART, 1);
  const eased = progress * progress * (3 - 2 * progress);

  const from = spot(n, seed);
  const to = spot(n + 1, seed);
  const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
  const length = Math.hypot(dx, dz) || 1;
  const swing = random(n + 0.9, seed) < 0.5 ? -1 : 1;
  const curve =
    Math.sin(eased * Math.PI) * CURVE * swing * Math.min(length, 1);

  return {
    offset: [
      from[0] + dx * eased - (dz / length) * curve + Math.sin(time * 2.3 + seed * 40) * BOB * 0.7,
      from[1] + (to[1] - from[1]) * eased + Math.sin(time * 3.1 + seed * 70) * BOB,
      from[2] + dz * eased + (dx / length) * curve + Math.cos(time * 1.9 + seed * 55) * BOB * 0.7,
    ],
    glow: 0.68 + 0.4 * Math.sin(progress * Math.PI) ** 2,
  };
};
