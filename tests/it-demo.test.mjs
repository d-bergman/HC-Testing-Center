import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { initialDemoData, replaceDemo, state } from '../assets/demo/demo-store.mjs';
import { dashboardAction } from '../assets/demo/demo-api.mjs';
import { verifyReviewPassword, reviewUnlocked } from '../assets/js/it-review-auth.mjs';
import { makeBackup } from '../functions/recovery.mjs';

test('demo build excludes Firebase SDKs and uses its own page graph', () => {
  const manifest = JSON.parse(fs.readFileSync('assets/demo-manifest.json', 'utf8'));
  assert.equal(Object.keys(manifest.entries).length, 10);
  assert.ok(!manifest.inputs.some(file => file.includes('firebase-auth') || file.includes('vendor/firebase-database') || file === 'assets/js/firebase.js'));
  const html = fs.readFileSync('demo/dashboard.html', 'utf8');
  assert.ok(html.includes('../assets/demo-dist/app-'));
  assert.ok(!html.includes('src="assets/dist/'));
});
test('demo creates, extends and resets fictional timers without network services', async () => {
  replaceDemo(initialDemoData());
  const created = await dashboardAction('createTimer', { lab: 'C', seat: 'C2', student: 'Sample', test: 'Rivera', requestedSeconds: 7200 });
  assert.equal(state.workspace.seats.C2.timer.id, created.id);
  assert.equal(state.workspace.seats.C2.timer.paused, true);
  const before = state.workspace.seats.C2.timer.pausedRemaining;
  await dashboardAction('addFive', { id: created.id });
  assert.equal(state.workspace.seats.C2.timer.pausedRemaining, before + 300);
  replaceDemo(initialDemoData());
  assert.equal(state.workspace.seats.C2, undefined);
});
test('review gate rejects invalid passwords and expired unlocks', async () => {
  assert.equal(await verifyReviewPassword('not-the-review-password'), false);
  assert.equal(reviewUnlocked({ getItem: () => '0' }), false);
  assert.equal(reviewUnlocked({ getItem: () => String(Date.now() + 10000) }), true);
});

test('isolated demo restores timer and session backups without network services', async () => {
  replaceDemo(initialDemoData());
  const backup = makeBackup(state.workspace.seats);
  for (const [kind, action, field] of [['timer','clearTimers','timer'], ['session','clearSessions','session']]) {
    const entries = backup.entries.filter(entry => entry.kind === kind);
    await dashboardAction(action, { entries: entries.map(entry => ({ id: entry.record.id, revision: entry.record.revision })) });
    assert.equal(Object.values(state.workspace.seats).filter(seat => seat[field]).length, 0);
    await dashboardAction('restoreBackup', { backup: { ...backup, entries } });
    for (const entry of entries) {
      const restored = state.workspace.seats[entry.sourceSeat][field];
      for (const key of ['id','student','seat','paused','endAt','pausedRemaining','closingDeadlineMs','createdAtMs']) assert.equal(restored[key] ?? null, entry.record[key] ?? null);
    }
  }
  replaceDemo(initialDemoData());
});
