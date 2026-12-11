import test from "node:test";
import assert from "node:assert/strict";
import { staffLeaderboard } from "../functions/staff-metrics.mjs";
const now = Date.parse("2026-12-03T18:00:00Z");
const event = (actorUid, actionType, atMs = now - 1000, actorName = actorUid) => ({ actorUid, actorName, actionType, atMs });

test('favorite seats count explicit check-ins, retain ties, and leave creation totals unchanged', () => {
  const logs = {
    a: { ...event('staff', 'createTimer'), seat: 'C1', countsAsSeatCheckIn: true },
    b: { ...event('staff', 'createSession'), seat: 'C2', countsAsSeatCheckIn: false },
    c: { ...event('staff', 'checkInSession'), seat: 'C2', countsAsSeatCheckIn: true },
    d: { ...event('staff', 'editSession'), seat: 'C3', countsAsSeatCheckIn: true },
    e: event('staff', 'createTimer'),
    f: { ...event('staff', 'restoreBackup'), seat: 'C3', countsAsSeatCheckIn: true }
  };
  const [row] = staffLeaderboard(logs, 'all', now);
  assert.deepEqual(row.favoriteSeats, ['C1', 'C2']); assert.equal(row.favoriteSeatCount, 1);
  assert.equal(row.total, 3);
  const [legacy] = staffLeaderboard({ a: event('staff', 'createTimer') }, 'all', now);
  assert.deepEqual(legacy.favoriteSeats, []); assert.equal(legacy.favoriteSeatCount, 0);
  logs.g = { ...event('staff', 'createTimer'), seat: 'C2', countsAsSeatCheckIn: true };
  assert.deepEqual(staffLeaderboard(logs, 'today', now)[0].favoriteSeats, ['C2']);
  logs.g.atMs = Date.parse('2026-11-20T18:00:00Z');
  assert.deepEqual(staffLeaderboard(logs, 'month', now)[0].favoriteSeats, ['C1', 'C2']);
  assert.deepEqual(staffLeaderboard(logs, 'all', now)[0].favoriteSeats, ['C2']);
});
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

test('malformed dates are ignored and browser/backend metrics implementations stay identical', async () => {
  const rows = staffLeaderboard({ bad: event('bad', 'createTimer', 9e15), good: event('staff', 'createTimer') }, 'all', now);
  assert.equal(rows.length, 1);
  const fs = await import('node:fs/promises');
  assert.equal(await fs.readFile('functions/staff-metrics.mjs', 'utf8'), await fs.readFile('assets/js/staff-metrics.mjs', 'utf8'));
});
