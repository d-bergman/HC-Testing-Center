import test from 'node:test';
import assert from 'node:assert/strict';
import { renderSyncStatus } from '../assets/js/sync-status.mjs';
test('footer sync status promotes disconnects to the header and clears them on recovery', () => {
  const elements = { status: {}, warning: {}, dot: { classList: { toggle(name, value) { this[name] = value; } } } };
  renderSyncStatus(true, elements);
  assert.equal(elements.status.textContent, 'Synced'); assert.equal(elements.warning.hidden, true);
  renderSyncStatus(false, elements);
  assert.equal(elements.status.textContent, 'Reconnecting…'); assert.equal(elements.warning.hidden, false);
  assert.equal(elements.dot.classList.disconnected, true);
  renderSyncStatus(true, elements);
  assert.equal(elements.warning.hidden, true); assert.equal(elements.dot.classList.disconnected, false);
  renderSyncStatus(false, { ...elements, demo: true });
  assert.equal(elements.status.textContent, 'Local demo'); assert.equal(elements.warning.hidden, true);
});
