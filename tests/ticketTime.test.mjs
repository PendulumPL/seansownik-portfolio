import test from "node:test";
import assert from "node:assert/strict";
import { formatTicketTime, isTicketTimeValid } from "../src/ticketTime.mjs";

test("ticket time supports typing or pasting and can be omitted", () => {
  assert.equal(formatTicketTime("2"), "2");
  assert.equal(formatTicketTime("201"), "20:1");
  assert.equal(formatTicketTime("20:15"), "20:15");
  assert.equal(formatTicketTime(" 082570 "), "08:25");
  for (const time of ["", "00:00", "20:15", "23:59"]) assert.ok(isTicketTimeValid(time));
  for (const time of ["2", "20:1", "14:60", "24:00"]) assert.equal(isTicketTimeValid(time), false);
});
