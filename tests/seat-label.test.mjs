import test from 'node:test';
import assert from 'node:assert/strict';
import { seatBadgeLabel } from '../assets/js/seat-label.mjs';
test('seat badges pad single digits without changing canonical records', () => {
  const record = { seat: 'C1' };
  assert.equal(seatBadgeLabel(record.seat), 'C01');
  assert.equal(record.seat, 'C1');
  assert.equal(seatBadgeLabel('B7'), 'B07');
  assert.equal(seatBadgeLabel('C12'), 'C12');
  assert.equal(seatBadgeLabel('C01'), 'C01');
  assert.equal(seatBadgeLabel(null), '');
});
