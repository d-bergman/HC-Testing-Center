import test from 'node:test';
import assert from 'node:assert/strict';
import { historyCategory, historyInstructor, historyTime, historyResults, historyPage, chicagoHistoryDay } from '../assets/js/history-model.mjs';
const records = [
  { id: 'timer', type: 'timer', seat: 'C8', lab: 'C', student: 'Alex', test: 'Rivera', createdAtMs: Date.parse('2026-12-04T15:00:00Z'), removedAtMs: Date.parse('2026-12-04T17:00:00Z') },
  { id: 'session', type: 'seatStatus', seat: 'B2', lab: 'B', student: 'Morgan', testType: 'Placement', removedAtMs: Date.parse('2026-12-05T01:00:00Z') },
  { id: 'legacy', seat: 'C10', lab: 'C', student: 'Taylor', test: 'Chen', removedAt: '2026-12-03T16:00:00Z' }
];
test('history classifies legacy records without inventing missing data', () => {
  assert.equal(historyCategory(records[0]), 'Make-Up');
  assert.equal(historyCategory(records[1]), 'Placement');
  assert.equal(historyInstructor(records[2]), 'Chen');
  assert.equal(historyInstructor(records[1]), '');
  assert.equal(historyTime(records[2], 'createdAt'), null);
  assert.equal(chicagoHistoryDay(Date.parse('2026-12-05T01:00:00Z')), '2026-12-04');
});
test('history combines first-name/zero-padded-seat, date, lab, category and instructor filters', () => {
  assert.equal(historyResults(records, { search: 'C08' })[0].id, 'timer');
  assert.equal(historyResults(records, { search: 'alex', lab: 'C', type: 'Make-Up', instructor: 'Rivera', from: '2026-12-04', to: '2026-12-04' }).length, 1);
  assert.equal(historyResults(records, { from: '2026-12-04', to: '2026-12-04' }).length, 2);
  assert.equal(historyResults(records, { lab: 'B', instructor: 'Rivera' }).length, 0);
});
test('history sorts by timestamps and natural seats without mutating source records', () => {
  assert.equal(historyResults(records)[0].id, 'session');
  assert.deepEqual(historyResults(records, { sort: 'seat-asc' }).map(item => item.seat), ['B2', 'C8', 'C10']);
  assert.equal(records[0].id, 'timer');
});
test('history pages clamp after deletion and handle empty results and supported sizes', () => {
  const rows = Array.from({length: 26}, (_, id) => ({ id }));
  assert.equal(historyPage(rows, 2, 10).rows.length, 6);
  assert.equal(historyPage(rows, 2, 25).page, 1);
  assert.equal(historyPage([], 8, 10).first, 0);
  assert.equal(historyPage(rows, 0, 100).rows.length, 26);
});
