import assert from "node:assert/strict";
import test from "node:test";
import { assertAccountPermission, CLAIM_TTL_MS, mutateWorkspace, normalizeSeat, sessionSupportsAds } from "../functions/domain.mjs";
import { getClosingDeadlineMs } from "../functions/timer-policy.mjs";
const now = Date.parse("2026-12-03T18:00:00Z");
const staff = { uid: "staff", name: "Staff", role: "Regular", active: true };
const manager = { uid: "manager", name: "Manager", role: "Manager", active: true };
const developer = { uid: "developer", name: "Developer", role: "Developer", active: true };
const timerData = { lab: "C", seat: "C1", student: "Example", test: "Shryock", requestedSeconds: 3600, connectionId: "desk-1" };
const sessionData = { lab: "C", seat: "C1", student: "Example", testType: "CNA", status: "Occupied", connectionId: "desk-1" };
const mutate = (state, action, data, id = "record", actor = staff, at = now) => mutateWorkspace(structuredClone(state), action, data, actor, at, id);

test('favorite-seat check-ins attribute the actual employee and cannot double count a reopened session', () => {
  let state = mutate({}, 'createSession', { ...sessionData, status: 'Reserved' });
  assert.equal(state.actionLog.record.countsAsSeatCheckIn, false);
  state = mutate(state, 'checkInSession', { id: 'record' }, 'check-in', manager);
  assert.equal(state.actionLog['check-in'].actorUid, manager.uid);
  assert.equal(state.actionLog['check-in'].countsAsSeatCheckIn, true);
  assert.equal(state.seatStatuses.record.checkedInAtMs, now);
  assert.throws(() => mutate(state, 'checkInSession', { id: 'record' }, 'duplicate'), /already checked in/);
  state = mutate(state, 'editSession', { ...sessionData, id: 'record', status: 'Reserved', revision: state.seatStatuses.record.revision }, 'reserve');
  state = mutate(state, 'checkInSession', { id: 'record' }, 'second-check-in');
  assert.equal(state.actionLog['second-check-in'].countsAsSeatCheckIn, false);
  const occupied = mutate({}, 'createSession', sessionData);
  assert.equal(occupied.actionLog.record.countsAsSeatCheckIn, true);
});

test("session ADS availability excludes CLEP, TEAS, CNA and GED only", () => {
  for (const type of ["CLEP", "TEAS", "CNA", "GED", "Unknown"]) assert.equal(sessionSupportsAds(type), false);
  for (const type of ["Placement", "Untimed", "HonorLock", "Blackboard", "Other"]) assert.equal(sessionSupportsAds(type), true);
});

test("omitting a hidden ADS control preserves an existing session flag", () => {
  const state = mutate({}, "createSession", { ...sessionData, ads: true });
  const edited = mutate(state, "editSession", { ...sessionData, id: "record", ads: undefined }, "edit");
  assert.equal(edited.seatStatuses.record.flag, "ADS");
});

test("ADS switches apply to both timers and sessions, defaulting to No", () => {
  for (const [action, data, collection] of [["createTimer", timerData, "timers"], ["createSession", sessionData, "seatStatuses"]]) {
    assert.equal(mutate({}, action, { ...data, ads: true })[collection].record.flag, "ADS");
    assert.equal(mutate({}, action, { ...data, ads: false })[collection].record.flag, "none");
    assert.equal(mutate({}, action, data)[collection].record.flag, "none");
    assert.throws(() => mutate({}, action, { ...data, ads: "yes" }), /ADS must be/);
  }
});

test("editing ADS clears only ADS and older callers preserve existing flags and timer timing", () => {
  for (const [create, edit, data, collection] of [["createTimer", "editTimer", timerData, "timers"], ["createSession", "editSession", sessionData, "seatStatuses"]]) {
    let state = mutate({}, create, { ...data, ads: true });
    const original = structuredClone(state[collection].record);
    state = mutate(state, edit, { ...data, id: "record", ads: false, changeDuration: false }, "edited");
    assert.equal(state[collection].record.flag, "none");
    if (collection === "timers") assert.equal(state.timers.record.pausedRemaining, original.pausedRemaining);
    state[collection].record.flag = "Misconduct";
    state = mutate(state, edit, { ...data, id: "record", ads: false, changeDuration: false }, "edited2");
    assert.equal(state[collection].record.flag, "Misconduct");
    state = mutate(state, edit, { ...data, id: "record", changeDuration: false }, "legacy");
    assert.equal(state[collection].record.flag, "Misconduct");
  }
});

test("history deletion requires Elevated, Manager or Developer", () => {
  const state = { history: { example: { seat: "C1" } } };
  assert.throws(() => mutate(state, "deleteHistory", { id: "example" }), /role does not allow/);
  for (const actor of [{ ...staff, role: "Elevated" }, manager, developer]) {
    const result = mutate(state, "deleteHistory", { id: "example" }, "deletion", actor);
    assert.equal(result.history.example, undefined);
    assert.equal(result.actionLog.deletion.actorUid, actor.uid);
  }
});

test("activity log attributes creation and controls without inflating student entries", () => {
  let state = mutate({}, "createTimer", timerData, "created");
  assert.equal(state.actionLog.created.actorUid, staff.uid);
  assert.equal(state.actionLog.created.countsAsStudentEntry, true);
  state = mutate(state, "addFive", { id: "created" }, "extension", manager);
  assert.equal(state.actionLog.extension.actorUid, manager.uid);
  assert.equal(state.actionLog.extension.countsAsStudentEntry, false);
  assert.equal(state.actionLog.extension.detail, "C1");
  assert.equal(Object.values(state.actionLog).filter(item => item.countsAsStudentEntry).length, 1);
});

test("announcement saves and deletes do not create action-log entries", () => {
  const elevated = { ...staff, role: "Elevated" };
  const state = mutate({}, "saveAnnouncement", { text: "Hello", priority: "info" }, "announcement", elevated);
  assert.equal(state.actionLog, undefined);
  const deleted = mutate(state, "deleteAnnouncement", { id: "announcement" }, "deleted", elevated);
  assert.equal(deleted.actionLog, undefined);
});

test("seat normalization accepts real zero-padded seats and rejects mismatched/nonexistent seats", () => {
  assert.equal(normalizeSeat("C", "01"), "C1"); assert.equal(normalizeSeat("B", " b31 "), "B31");
  for (const [lab, seat] of [["C", "B1"], ["C", "99"], ["B", "32"], ["C", "0"], ["D", "1"]]) assert.throws(() => normalizeSeat(lab, seat));
});
test("two different workstations cannot claim the same seat, even for the same employee", () => {
  const state = mutate({}, "claimSeat", timerData);
  assert.throws(() => mutate(state, "claimSeat", { ...timerData, connectionId: "desk-2" }), /being assigned/);
});
test("claim owner can renew, and other staff can reclaim after expiry", () => {
  const state = mutate({}, "claimSeat", timerData);
  const renewed = mutate(state, "claimSeat", timerData, "unused", staff, now + 20_000);
  assert.equal(renewed.seatClaims.C1.expiresAtMs, now + 20_000 + CLAIM_TTL_MS);
  const reclaimed = mutate(state, "claimSeat", { ...timerData, connectionId: "desk-2" }, "unused", manager, now + CLAIM_TTL_MS + 1);
  assert.equal(reclaimed.seatClaims.C1.ownerUid, manager.uid);
});
test("another workstation cannot create an entry through a live modal claim", () => {
  const state = mutate({}, "claimSeat", timerData);
  assert.throws(() => mutate(state, "createTimer", { ...timerData, connectionId: "desk-2" }), /being assigned/);
});
test("committing an assignment consumes its claim and rejects later competing creation", () => {
  let state = mutate({}, "claimSeat", timerData);
  state = mutate(state, "createTimer", timerData, "first");
  assert.equal(state.seatClaims.C1, undefined);
  assert.throws(() => mutate(state, "createSession", sessionData, "second"), /already assigned/);
});
test("replacement archives and removes the old timer before committing one session", () => {
  const state = mutate({}, "createTimer", timerData, "old");
  const result = mutate(state, "createSession", { ...sessionData, replace: { id: "old", kind: "timer", revision: 1 } }, "new");
  assert.equal(Object.keys(result.timers).length, 0); assert.equal(Object.keys(result.seatStatuses).length, 1);
  assert.equal(result.history["new-old"].id, "old"); assert.equal(result.seatStatuses.new.id, "new");
});
test("stale replacement confirmations are rejected", () => {
  const state = mutate({}, "createTimer", timerData, "old");
  assert.throws(() => mutate(state, "createSession", { ...sessionData, replace: { id: "old", kind: "timer", revision: 0 } }), /changed on another/);
});
test("moving a session preserves its identity, flags, creation date and calculator", () => {
  const state = mutate({}, "createSession", { ...sessionData, testType: "Placement", calculatorBorrowed: true }, "session");
  state.seatStatuses.session.flag = "ADS";
  const result = mutate(state, "editSession", { ...sessionData, id: "session", revision: 1, seat: "C2", testType: "Placement", calculatorBorrowed: true });
  const item = result.seatStatuses.session;
  assert.equal(item.seat, "C2"); assert.equal(item.flag, "ADS"); assert.equal(item.createdAtMs, now); assert.equal(item.calculatorBorrowed, true);
  assert.equal(Object.keys(result.history || {}).length, 0);
});
test("moving a session onto an occupied seat fails", () => {
  let state = mutate({}, "createSession", sessionData, "session");
  state = mutate(state, "createTimer", { ...timerData, seat: "C2" }, "timer");
  assert.throws(() => mutate(state, "editSession", { ...sessionData, id: "session", revision: 1, seat: "C2" }), /already assigned/);
});
test("untimed sessions require a configured instructor and retain test classification", () => {
  assert.throws(() => mutate({}, "createSession", { ...sessionData, testType: "Untimed" }), /Select an instructor/);
  const result = mutate({}, "createSession", { ...sessionData, testType: "Untimed", instructorLastName: "shryock" });
  assert.equal(result.seatStatuses.record.instructorLastName, "Shryock"); assert.equal(result.seatStatuses.record.testType, "Untimed");
});
test("editing only timer details preserves all 61 seconds instead of rounding up", () => {
  const state = mutate({}, "createTimer", { ...timerData, requestedSeconds: 61 }, "timer");
  const result = mutate(state, "editTimer", { ...timerData, id: "timer", revision: 1, changeDuration: false, requestedSeconds: 120, student: "Changed" });
  assert.equal(result.timers.timer.pausedRemaining, 61); assert.equal(result.timers.timer.durationSeconds, 61);
});
test("concurrent-style serialized +5 mutations accumulate and rearm alarms", () => {
  let state = mutate({}, "createTimer", timerData, "timer");
  const generation = state.timers.timer.alarmGeneration;
  state = mutate(state, "addFive", { id: "timer" }); state = mutate(state, "addFive", { id: "timer" });
  assert.equal(state.timers.timer.pausedRemaining, 4200); assert.equal(state.timers.timer.alarmGeneration, generation + 2);
});
test("stale alarm acknowledgements cannot dismiss a newly extended timer", () => {
  const timer = { id: "timer", seat: "C1", paused: false, endAt: now - 1000, alarmGeneration: 2, alarmDismissed: false };
  const result = mutate({ timers: { timer } }, "dismissAlarm", { id: "timer", alarmGeneration: 1 });
  assert.equal(result.timers.timer.alarmDismissed, false);
});
test("dismiss/flag operations cannot recreate deleted timers", () => {
  assert.throws(() => mutate({}, "dismissAlarm", { id: "missing" }), /no longer available/);
  assert.throws(() => mutate({}, "setFlag", { id: "missing", kind: "timer", flag: "ADS" }), /no longer available/);
});
test("clear-all preserves timers created after the confirmed selection", () => {
  let state = mutate({}, "createTimer", timerData, "first");
  state = mutate(state, "createTimer", { ...timerData, seat: "C2" }, "later");
  const result = mutate(state, "clearTimers", { entries: [{ id: "first", revision: 1 }] });
  assert.equal(result.timers.first, undefined); assert.ok(result.timers.later); assert.equal(Object.keys(result.history).length, 1);
});
test("regular staff cannot manage announcements, elevated staff can", () => {
  const data = { text: "Example", priority: "info", expiresAtMs: null };
  assert.throws(() => mutate({}, "saveAnnouncement", data), /role does not allow/);
  assert.ok(mutate({}, "saveAnnouncement", data, "announcement", { ...staff, role: "Elevated" }).announcements.announcement);
});
test("editing an announcement can explicitly remove its expiration", () => {
  const state = { announcements: { item: { id: "item", text: "Before", priority: "info", expiresAtMs: now + 60_000 } } };
  const result = mutate(state, "saveAnnouncement", { id: "item", text: "After", priority: "info", expiresAtMs: null }, "unused", manager);
  assert.equal(result.announcements.item.expiresAtMs, null);
});
test("the protected Developer cannot be changed through account administration", () => {
  for (const actor of [manager, developer]) assert.throws(() => assertAccountPermission(actor, { uid: "protected", role: "Developer" }, "protected", "Regular"), /protected Developer/);
  assert.throws(() => assertAccountPermission(manager, { uid: "other", role: "Regular" }, "protected", "Developer"), /Only a Developer/);
});
test("inactive and unapproved users cannot mutate operational data", () => {
  assert.throws(() => mutate({}, "createTimer", timerData, "timer", { ...staff, active: false }), /access is unavailable/);
  assert.throws(() => mutate({}, "createTimer", timerData, "timer", { ...staff, role: "Unknown" }), /access is unavailable/);
});
test("Chicago closing time is resolved correctly in winter and summer", () => {
  assert.equal(getClosingDeadlineMs(Date.parse("2026-12-03T18:00:00Z")), Date.parse("2026-12-04T01:00:00Z"));
  assert.equal(getClosingDeadlineMs(Date.parse("2026-09-24T18:00:00Z")), Date.parse("2026-09-25T00:00:00Z"));
  assert.equal(getClosingDeadlineMs(Date.parse("2026-12-04T18:00:00Z")), Date.parse("2026-12-04T22:30:00Z"));
});
