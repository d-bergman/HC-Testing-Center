import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBackup, previewBackup, timerIssue, backupCoversRecords } from '../functions/recovery.mjs';
import { mutateWorkspace } from '../functions/domain.mjs';
const now = 1796400000000;
const manager = { uid: 'manager', name: 'Manager', role: 'Manager', active: true };
const timer = { id: 'timer1', lab: 'C', seat: 'C1', student: 'Test', test: 'Thoele', createdAtMs: now - 10000, revision: 1, durationSeconds: 7200, paused: false, endAt: now + 500000, closingDeadlineMs: now + 1000000 };
const session = { id: 'session1', lab: 'B', seat: 'B1', student: 'Sample', testType: 'Placement', status: 'Occupied', createdAtMs: now, revision: 1 };
const mutate = (state, action, data, actor = manager) => mutateWorkspace(structuredClone(state), action, data, actor, now + 2000, 'recovery-operation');

test('recovery preserves check-in timestamps and prevents counting previously checked-in sessions again', () => {
  const record = { ...session, checkedInAtMs: now, seatCheckInRecorded: true };
  const backup = makeBackup({ B1: { session: record } }, now);
  const restored = mutate({}, 'restoreBackup', { backup }).seatStatuses.session1;
  assert.equal(restored.checkedInAtMs, now); assert.equal(restored.seatCheckInRecorded, true);
  const edited = mutate({ seatStatuses: { session1: restored } }, 'editSession', { ...restored, id: 'session1', status: 'Reserved', revision: restored.revision });
  const checked = mutate(edited, 'checkInSession', { id: 'session1' });
  assert.equal(checked.actionLog['recovery-operation'].countsAsSeatCheckIn, false);
});

test('clearing requires a backup covering every current record and rejects stale or new entries', () => {
  const backup = makeBackup({ C1: { timer } }, now);
  assert.equal(backupCoversRecords(backup, backup.entries), true);
  assert.equal(backupCoversRecords(backup, [{ ...backup.entries[0], record: { ...timer, revision: 2 } }]), false);
  assert.equal(backupCoversRecords(backup, [{ kind: 'session', sourceSeat: 'B1', record: session }]), false);
  assert.equal(backupCoversRecords(null, backup.entries), false);
});
test('restore rejects prototype property IDs and unsafe revisions', () => {
  for (const id of ['__proto__','constructor','prototype']) {
    const backup = makeBackup({ C1: { timer: { ...timer, id } } }, now);
    assert.match(previewBackup(backup)[0].issue, /ID/);
  }
  assert.match(previewBackup(makeBackup({ C1: { timer: { ...timer, revision: Number.MAX_SAFE_INTEGER } } }, now))[0].issue, /revision/);
});
test('backup preserves corrupt records for diagnosis but rejects them for restore', () => {
  const backup = makeBackup({ C1: { timer: { ...timer, endAt: 'bad' } }, B1: { session } }, now);
  assert.equal(backup.entries.length, 2);
  const rows = previewBackup(backup);
  assert.match(rows[0].issue, /endpoint/);
  assert.equal(rows[1].issue, '');
  assert.throws(() => previewBackup({ ...backup, schemaVersion: 9 }), /supported/);
});
test('restoration retains running deadlines, paused remaining time and attribution without creation metrics', () => {
  const paused = { ...timer, id: 'paused', seat: 'C2', paused: true, pausedRemaining: 1200, endAt: null };
  const backup = makeBackup({ C1: { timer }, C2: { timer: paused }, B1: { session } }, now);
  const result = mutate({}, 'restoreBackup', { backup });
  assert.equal(result.timers.timer1.endAt, timer.endAt);
  assert.equal(result.timers.paused.pausedRemaining, 1200);
  assert.equal(result.timers.paused.paused, true);
  assert.equal(result.timers.paused.closingDeadlineMs, timer.closingDeadlineMs);
  assert.equal(result.actionLog['recovery-operation'].countsAsStudentEntry, false);
  assert.equal(result.seatStatuses.session1.seat, 'B1');
});
test('restore refuses duplicate IDs, seats, occupied seats, claims and insufficient roles', () => {
  const backup = makeBackup({ C1: { timer } }, now);
  for (const state of [{ timers: { timer1: timer } }, { seatClaims: { C1: { expiresAtMs: now + 99999 } } }]) assert.throws(() => mutate(state, 'restoreBackup', { backup }), /occupied/);
  const duplicate = { ...backup, entries: [...backup.entries, ...backup.entries] };
  assert.ok(previewBackup(duplicate).every(row => row.issue));
  assert.throws(() => mutate({}, 'restoreBackup', { backup }, { ...manager, role: 'Regular' }), /role/);
});
test('expired timer restore never grants extra time and untrusted fields are dropped', () => {
  const backup = makeBackup({ C1: { timer: { ...timer, endAt: now - 5000, role: 'Developer' } } }, now);
  const result = mutate({}, 'restoreBackup', { backup });
  assert.equal(result.timers.timer1.endAt, now - 5000);
  assert.equal(result.timers.timer1.role, undefined);
});
test('a broken timer clears individually without touching healthy records', () => {
  const broken = { ...timer, endAt: 'NaN' }, healthy = { ...timer, id: 'healthy', seat: 'C2' };
  assert.ok(timerIssue(broken));
  const result = mutate({ timers: { timer1: broken, healthy } }, 'deleteTimer', { id: 'timer1', revision: 1 });
  assert.deepEqual(result.timers, { healthy });
  assert.equal(Object.values(result.history)[0].endAt, 'NaN');
});
test('session bulk clear preserves timers, archives sessions and checks revisions and roles', () => {
  const state = { timers: { timer1: timer }, seatStatuses: { session1: session } };
  const result = mutate(state, 'clearSessions', { entries: [{ id: 'session1', revision: 1 }] });
  assert.deepEqual(result.timers.timer1, timer);
  assert.deepEqual(result.seatStatuses, {});
  assert.equal(Object.values(result.history).length, 1);
  assert.throws(() => mutate(state, 'clearSessions', { entries: [{ id: 'session1', revision: 0 }] }), /changed/);
  assert.throws(() => mutate(state, 'clearSessions', { entries: [] }, { ...manager, role: 'Regular' }), /role/);
});
