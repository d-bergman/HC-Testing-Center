import test from "node:test";
import assert from "node:assert/strict";
import { staffLeaderboard } from "../functions/staff-metrics.mjs";
const now = Date.parse("2026-12-03T18:00:00Z");
const event = (actorUid, actionType, atMs = now - 1000, actorName = actorUid) => ({ actorUid, actorName, actionType, atMs });
test("leaderboard counts creations only, groups stable IDs, and shares tied ranks", () => {
  const rows = staffLeaderboard({
    a: event("darren", "createTimer"), b: event("darren", "addFive"),
    c: event("jae", "createSession"), d: event("jae", "editSession"),
    e: event("joe", "saveAnnouncement"), f: event("future", "createTimer", now + 1)
  }, "all", now);
  assert.deepEqual(rows.map(row => [row.uid, row.total, row.rank]), [["darren", 1, 1], ["jae", 1, 1]]);
  assert.equal(rows[0].timers, 1); assert.equal(rows[1].sessions, 1);
});
test("leaderboard periods use Chicago calendar dates, not UTC dates", () => {
  const logs = { a: event("same", "createTimer", Date.parse("2026-12-03T05:59:00Z")), b: event("same", "createSession", Date.parse("2026-12-03T06:00:00Z")), c: event("old", "createTimer", Date.parse("2026-11-20T18:00:00Z")) };
  assert.equal(staffLeaderboard(logs, "today", now)[0].total, 1);
  assert.equal(staffLeaderboard(logs, "month", now)[0].total, 2);
  assert.equal(staffLeaderboard(logs, "all", now).length, 2);
});
