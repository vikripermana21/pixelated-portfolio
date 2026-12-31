// Random index below count that differs from the last one
export const pickOther = (count, last) => {
  if (count < 2) return 0;
  if (last < 0) return Math.floor(Math.random() * count);

  const step = 1 + Math.floor(Math.random() * (count - 1));
  return (last + step) % count;
};
