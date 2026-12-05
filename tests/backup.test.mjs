import test from "node:test";
import assert from "node:assert/strict";
import { parseBackupText } from "../src/backup.mjs";

test("imports a valid Seansownik backup", () => {
  const result = parseBackupText(JSON.stringify({
    version: 1,
    items: [{ id: "1", title: "Diuna", status: "watched", platform: "Max", rating: 8 }]
  }));

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].title, "Diuna");
});

test("preserves the contents of a 0.2.3 backup when moving to the Play app", () => {
  const item = {
    id: "manual-example",
    title: "Wieczorny seans",
    type: "Film",
    year: "2024",
    status: "watched",
    platform: "Max",
    rating: 8.5,
    note: "Wrócić do niego w weekend.",
    createdAt: 1761150000000,
    updatedAt: 1761153600000,
    watchedAt: 1761153600000
  };
  const backup = { version: 1, appVersion: "0.2.3", appVersionCode: 13, items: [item] };

  const restoredItems = parseBackupText(JSON.stringify(backup)).items;

  assert.deepEqual(JSON.parse(JSON.stringify(restoredItems)), [item]);
});

test("rejects malformed JSON and unsupported formats", () => {
  assert.throws(() => parseBackupText("not json"), /prawidłową kopią/);
  assert.throws(() => parseBackupText(JSON.stringify({ version: 2, items: [] })), /Nieobsługiwany format/);
});

test("rejects corrupted entries without touching current data", () => {
  const broken = JSON.stringify({ version: 1, items: [{ id: "1", title: "", status: "watched", platform: "Max" }] });
  assert.throws(() => parseBackupText(broken), /nie ma tytułu/);
});
