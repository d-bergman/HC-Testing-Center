import test from "node:test";
import assert from "node:assert/strict";
import { planSparkMigration, migrationSourceUnchanged } from "../scripts/spark-migration-plan.mjs";

export const legacyData = () => ({
  timers: {
    running: { id: "running", seat: "C1", lab: "C", student: "Test", test: "Thoele", createdAtMs: 1796292000000, durationSeconds: 7200, paused: false, endAt: 1796324400000, closingDeadlineMs: 1796346000000, alarmDismissed: false },
    paused: { id: "paused", seat: "B1", lab: "B", student: "Test", test: "Shryock", createdAtMs: 1796292000001, durationSeconds: 3600, paused: true, pausedRemaining: 3400, calculatorBorrowed: true }
  },
  seatStatuses: { reserved: { id: "reserved", lab: "C", seat: "C2", student: "", status: "Reserved", testType: "Placement", calculatorBorrowed: true, createdAtMs: 1796292000002 } },
  history: { retained: { student: "Test" } }, presence: { legacy: { name: "TC" } },
  settings: { displayTheme: "winter", untimedInstructors: ["Thoele", "Shryock"] },
  staffCreations: { existing: { actorUid: "staff", actorName: "Staff", actionType: "createSession", atMs: 1796292000000 } }
});

test("migration preserves running and paused timing, reservations, metrics and original source", () => {
  const source = legacyData(), copy = structuredClone(source), plan = planSparkMigration(source, 123);
  assert.deepEqual(source, copy);
  assert.equal(plan.seats.C1.timer.endAt, source.timers.running.endAt);
  assert.equal(plan.seats.C1.timer.closingDeadlineMs, source.timers.running.closingDeadlineMs);
  assert.equal(plan.seats.B1.timer.pausedRemaining, 3400);
  assert.equal(plan.seats.C2.session.status, "Reserved");
  assert.equal(plan.seats.C2.session.student, "");
  assert.deepEqual(plan.staffCreations.existing, source.staffCreations.existing);
});

test("migration refuses duplicate/invalid seats, incomplete timers and existing workspaces", () => {
  const duplicate = legacyData(); duplicate.seatStatuses.reserved.seat = "C1";
  assert.throws(() => planSparkMigration(duplicate), /duplicate/);
  for (const mutate of [source => { source.timers.running.seat = "C99"; }, source => { source.timers.running.test = ""; }, source => { delete source.timers.running.endAt; }, source => { source.timers.paused.durationSeconds = 0; }, source => { source.workspace = {}; }]) {
    const source = legacyData(); mutate(source); assert.throws(() => planSparkMigration(source));
  }
});

test("migration detects relevant changes since backup but permits presence heartbeats", () => {
  const source = legacyData(), current = structuredClone(source);
  current.presence = { changed: { name: "Other" } };
  assert.equal(migrationSourceUnchanged(source, current), true);
  current.timers.paused.pausedRemaining--;
  assert.equal(migrationSourceUnchanged(source, current), false);
});
