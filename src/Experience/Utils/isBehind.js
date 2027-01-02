// Whether a ball hides a point from the camera, which looks along -x, -y and -z
export const isBehind = (point, { x, y, z, radius }) => {
  const [dx, dy, dz] = [point.x - x, point.y - y, point.z - z];
  const towardsCamera = (dx + dy + dz) / Math.sqrt(3);
  const besides = Math.sqrt(
    Math.max(dx ** 2 + dy ** 2 + dz ** 2 - towardsCamera ** 2, 0),
  );
  return towardsCamera < 0 && besides < radius;
};
