export const levelThresholds = [0, 10, 30, 70, 150, 300, 500];

const statusHalfPoints = new Map([["watchlist", 1], ["watching", 2], ["watched", 4]]);

export function cinemaProgress(items) {
  const halfPoints = items.reduce((sum, { status }) => sum + (statusHalfPoints.get(status) ?? 0), 0);
  const points = halfPoints / 2;
  const nextLevel = levelThresholds.findIndex((threshold) => points < threshold);
  const level = nextLevel === -1 ? levelThresholds.length - 1 : nextLevel - 1;
  const next = levelThresholds[nextLevel] ?? null;
  return { points, level, next };
}
