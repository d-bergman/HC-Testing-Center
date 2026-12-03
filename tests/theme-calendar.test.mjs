import test from "node:test";
import assert from "node:assert/strict";
import { resolveTheme } from "../assets/js/theme-calendar.mjs";
test("Auto uses Harper term starts, December winter override, and Chicago dates", () => {
  for (const [date, expected] of [
    ["2026-08-23T17:00:00Z", "summer"], ["2026-08-24T17:00:00Z", "fall"],
    ["2026-12-01T05:59:00Z", "fall"], ["2026-12-01T06:00:00Z", "winter"],
    ["2027-01-18T17:00:00Z", "winter"], ["2027-01-19T17:00:00Z", "spring"],
    ["2027-05-23T17:00:00Z", "spring"], ["2027-05-24T17:00:00Z", "summer"]
  ]) assert.equal(resolveTheme("auto", new Date(date)), expected, date);
  assert.equal(resolveTheme("fall", new Date("2027-01-19T17:00:00Z")), "fall");
  assert.equal(resolveTheme("auto", new Date("2028-10-01T17:00:00Z")), "fall");
});
