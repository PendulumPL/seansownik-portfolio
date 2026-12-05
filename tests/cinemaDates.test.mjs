import test from "node:test";
import assert from "node:assert/strict";
import { datedRepertoireUrl, premiereWindow, repertoireDays, timeUntilWarsawMidnight, warsawDay } from "../src/cinemaDates.mjs";

test("selects seven local calendar days in Łódź across month and DST boundaries", () => {
  const winter = repertoireDays(new Date("2026-11-30T23:30:00Z"));
  assert.equal(winter[0], "2026-12-01");
  assert.equal(winter[6], "2026-12-07");
  const summer = repertoireDays(new Date("2026-10-24T22:30:00Z"));
  assert.deepEqual(summer.slice(0, 3), ["2026-10-25", "2026-10-26", "2026-10-27"]);
  assert.equal(new URL(datedRepertoireUrl(winter[0])).searchParams.get("date"), winter[0]);
});

test("a change of day in Poland slides both the premiere window and repertoire dates", () => {
  const today = warsawDay(new Date("2026-12-31T23:00:00Z"));
  assert.equal(today, "2027-01-01");
  assert.deepEqual(premiereWindow(today), { first: "2026-12-19", last: "2027-01-01" });
  assert.equal(repertoireDays(today)[0], today);
});

test("the next Warsaw midnight uses the local date in winter, summer and across clock changes", () => {
  for (const [current, next] of [
    ["2026-12-02T22:59:59.999Z", "2026-12-02T23:00:00.000Z"],
    ["2026-07-01T21:59:00Z", "2026-07-01T22:00:00.000Z"],
    ["2026-03-28T23:00:00Z", "2026-03-29T22:00:00.000Z"],
    ["2026-10-24T22:00:00Z", "2026-10-25T23:00:00.000Z"]
  ]) {
    const now = new Date(current);
    assert.equal(now.getTime() + timeUntilWarsawMidnight(now), Date.parse(next));
  }
});
