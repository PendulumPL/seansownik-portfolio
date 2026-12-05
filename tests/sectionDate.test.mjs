import test from "node:test";
import assert from "node:assert/strict";
import { parseBackupText } from "../src/backup.mjs";
import { galleryDate, nextSectionTimestamp } from "../src/sectionDate.mjs";

test("uses the date the item entered its current section and keeps it on edits", () => {
  const item = { status: "watching", createdAt: 10, statusChangedAt: 20 };
  assert.equal(nextSectionTimestamp(undefined, "watchlist", 10), 10);
  assert.equal(nextSectionTimestamp(item, "watching", 30), 20);
  assert.equal(nextSectionTimestamp(item, "watched", 40), 40);
});

test("legacy entries show only dates that were recorded", () => {
  const old = { status: "watching", createdAt: 10, updatedAt: 30 };
  assert.deepEqual(galleryDate(old), { timestamp: 10, label: "addedToListOn" });
  assert.equal(nextSectionTimestamp(old, "watching", 50), undefined);
  assert.deepEqual(galleryDate({ ...old, status: "watched", watchedAt: 20 }), { timestamp: 20, label: "inSectionSince" });
  assert.equal(galleryDate({ updatedAt: 30 }), null);
});

test("JSON import preserves the current section date", () => {
  const items = [{ id: "a", title: "A", status: "watching", platform: "Max", createdAt: 10, statusChangedAt: 20 }];
  const restored = parseBackupText(JSON.stringify({ version: 1, items })).items[0];
  assert.deepEqual(galleryDate(restored), { timestamp: 20, label: "inSectionSince" });
});
