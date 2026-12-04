import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { durationSeconds } from '../assets/js/duration-input.mjs';

test('timer inputs accept total minutes and combine hours/minutes/seconds', () => {
  assert.equal(durationSeconds('', '75'), 4500);
  assert.equal(durationSeconds('', '275'), 16500);
  assert.equal(durationSeconds('1', '75', '30'), 8130);
  assert.equal(durationSeconds(0, 1440), 86400);
  for (const args of [[0,1441],[24,1],[0,-1],[0,1.5],[0,0],[0,1,60],['bad',75]]) assert.throws(() => durationSeconds(...args));
});
test('all three timer forms allow total-minute entry while seconds remain bounded', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['minutesInput','editMinutesInput','quickSeatMinutesInput']) {
    const input = html.match(new RegExp(`<input id="${id}"[^>]+>`))[0];
    assert.ok(!input.includes('max="59"'));
  }
  assert.match(html, /id="editSecondsInput"[^>]+max="59"/);
});
