import test from 'node:test';
import assert from 'node:assert/strict';
import { activityRows } from '../assets/js/activity-list.mjs';
const timers = [
  { id: 'late', lab: 'C', seat: 'C10', endAt: 10000, createdAtMs: 2 },
  { id: 'early', lab: 'B', seat: 'B2', endAt: 5000, createdAtMs: 1 }
];
const sessions = [
  { id: 'occupied', lab: 'C', seat: 'C2', status: 'Occupied', createdAtMs: 3 },
  { id: 'reserved', lab: 'B', seat: 'B10', status: 'Reserved', createdAtMs: 4 }
];
test('activity defaults to timers; sessions and reserved are separate; All includes each record once', () => {
  assert.equal(activityRows(timers, sessions).length, 2);
  assert.deepEqual(activityRows(timers, sessions, 'sessions').map(item => item.id), ['occupied']);
  assert.deepEqual(activityRows(timers, sessions, 'reserved').map(item => item.id), ['reserved']);
  assert.equal(new Set(activityRows(timers, sessions, 'all').map(item => item.id)).size, 4);
  assert.equal(activityRows(timers, sessions, 'all', 'C').length, 2);
});
test('activity sorting respects end time, natural seat numbers and creation date without changing inputs', () => {
  assert.deepEqual(activityRows(timers, sessions, 'timers', 'all', 'ending', 0).map(item => item.id), ['early', 'late']);
  assert.deepEqual(activityRows(timers, sessions, 'all', 'C', 'seat', 0).map(item => item.id), ['occupied', 'late']);
  assert.equal(activityRows(timers, sessions, 'all', 'all', 'newest')[0].id, 'reserved');
  assert.equal(timers[0].id, 'late');
  assert.equal(timers[0].kind, undefined);
});
