import test from "node:test";
import assert from "node:assert/strict";
import { cinemaProgress, levelThresholds } from "../src/cinemaProgress.mjs";

const itemsWithStatus = (count, status) => Array.from({ length: count }, () => ({ status }));

test("uses each title’s current status and adds half points without rounding", () => {
  const base = [{ status: "watchlist" }, { status: "watched" }, { status: "legacy" }];
  assert.deepEqual(cinemaProgress([...base, { status: "watching" }]), { points: 3.5, level: 0, next: 10 });
  assert.deepEqual(cinemaProgress([...base, { status: "watched" }]), { points: 4.5, level: 0, next: 10 });
});

test("unlocks all ranks at the exact point thresholds, including the highest rank", () => {
  levelThresholds.forEach((points, level) => {
    const watched = itemsWithStatus(points / 2, "watched");
    assert.deepEqual(cinemaProgress(watched), { points, level, next: levelThresholds[level + 1] ?? null });
    if (level > 0) {
      const justBelow = [...watched.slice(1), ...itemsWithStatus(3, "watchlist")];
      assert.equal(cinemaProgress(justBelow).level, level - 1);
    }
  });
});
