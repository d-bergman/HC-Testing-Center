import test from 'node:test';
import assert from 'node:assert/strict';
import { occupancyMetrics, occupancyStart } from '../assets/js/occupancy-metrics.mjs';
const now = Date.parse('2026-12-11T20:00:00Z');
const time = hour => Date.parse(`2026-12-11T${hour}:00:00-06:00`);
const row = (seat, start, end, extra = {}) => ({ seat, createdAtMs: time(start), removedAtMs: time(end), ...extra });
test('unusable check-in dates fall back to estimated creation timestamps', () => {
  for (const checkedInAtMs of [9e15, time('07')]) {
    const result = occupancyMetrics([row('C1','08','10',{checkedInAtMs})],[],{now});
    assert.equal(result.estimated,1); assert.equal(result.peakAt,time('08'));
  }
});
test('peak occupancy counts unique concurrent seats, not visits, and uses half-open intervals', () => {
  const result = occupancyMetrics([row('C1','08','10'), row('C01','09','11'), row('B1','09','10'), row('C2','10','11')], [], { now });
  assert.equal(result.peak, 2); assert.equal(result.peakAt, time('09'));
  assert.equal(result.hours[8], 1); assert.equal(result.hours[9], 2); assert.equal(result.hours[10], 2); assert.equal(result.hours[11], 0);
  assert.equal(occupancyMetrics([row('C1','08','09'), row('C2','09','10')], [], { now }).peak, 1);
});
test('reservations, broken and malformed intervals are excluded; checked-in start overrides reservation creation', () => {
  const result = occupancyMetrics([row('C1','08','12', { checkedInAtMs: time('10') }), row('C2','08','12', { status: 'Reserved' }), row('C3','08','12', { flag: 'Broken' }), row('C4','12','08'), { seat:'C5' }], [], { now });
  assert.equal(result.peak, 1); assert.equal(result.hours[8], 0); assert.equal(result.hours[10], 1); assert.equal(result.estimated, 0);
});
test('active records clip at now and lab filters retain correct capacity', () => {
  const result = occupancyMetrics([], [row('B1','08','09'), row('C1','08','09')], { now, lab:'B' });
  assert.equal(result.peak,1); assert.equal(result.capacity,31); assert.equal(result.hours[13],1); assert.equal(result.hours[14],0);
});
test('Chicago period boundaries handle daylight saving, previous month, and crossing midnight', () => {
  assert.equal(occupancyStart('today', Date.parse('2026-03-08T20:00:00Z')), Date.parse('2026-03-08T06:00:00Z'));
  assert.equal(occupancyStart('today', Date.parse('2026-11-01T20:00:00Z')), Date.parse('2026-11-01T05:00:00Z'));
  assert.equal(occupancyStart('week', now), Date.parse('2026-12-07T06:00:00Z'));
  assert.equal(occupancyStart('lastMonth', now), Date.parse('2026-11-01T05:00:00Z'));
  const result = occupancyMetrics([{seat:'C1',createdAtMs:Date.parse('2026-12-10T23:00:00-06:00'), removedAtMs:time('01')}],[],{now});
  assert.equal(result.hours[0],1); assert.equal(result.hours[23],0);
});

test('hourly peaks handle long legacy records without iterating across years', () => {
  const result = occupancyMetrics([{ seat:'C1', createdAtMs: Date.parse('2000-01-01T00:00:00Z'), removedAtMs: now }], [], { now, period:'all' });
  assert.equal(result.peak,1); assert.ok(result.hours.every(count => count === 1));
});
