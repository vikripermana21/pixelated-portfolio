const STICK_DEAD_ZONE = 0.15;

// Screen direction (x right, y up) -> ground direction, for a camera that looks
// along -x and -z at 45°
export const screenToWorld = (x, y) => ({
  x: (x - y) * Math.SQRT1_2,
  z: (-x - y) * Math.SQRT1_2,
});

// Held direction keys -> screen direction, never longer than 1
export const keysToVector = ({ forward, backward, left, right }) => {
  const x = (right ? 1 : 0) - (left ? 1 : 0);
  const y = (forward ? 1 : 0) - (backward ? 1 : 0);
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
};

// Joystick angle (radians) and distance -> screen direction with length 0 to 1
export const stickToVector = (angle, distance, radius) => {
  const tilt = Math.min(distance / radius, 1);
  if (tilt <= STICK_DEAD_ZONE) return { x: 0, y: 0 };

  const strength = (tilt - STICK_DEAD_ZONE) / (1 - STICK_DEAD_ZONE);
  return { x: Math.cos(angle) * strength, y: Math.sin(angle) * strength };
};

// Smoothing that behaves the same at any frame rate. Higher rate = faster.
export const damp = (current, target, rate, dt) =>
  target + (current - target) * Math.exp(-rate * dt);

// Same as damp, but turns the short way around
export const dampAngle = (current, target, rate, dt) => {
  const difference = Math.atan2(
    Math.sin(target - current),
    Math.cos(target - current),
  );
  return damp(current, current + difference, rate, dt);
};
