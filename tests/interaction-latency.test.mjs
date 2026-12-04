import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';
import { mutateWorkspace, requireRole, THEMES, text } from '../functions/domain.mjs';
import { staffLeaderboard } from '../assets/js/staff-metrics.mjs';
import { normalizeProfileIcon } from '../functions/profile-icons.mjs';

async function fixture() {
  const user = { uid: 'staff', name: 'Staff', role: 'Regular', active: true };
  const seeded = mutateWorkspace({}, 'createTimer', { lab: 'C', seat: 'C1', student: 'Test', test: 'Example', requestedSeconds: 120 }, user, Date.parse('2026-12-03T18:00:00Z'), 'timer');
  const state = { users: { staff: user }, settings: {}, claimConnections: {}, workspace: { schemaVersion: 1, seats: { C1: { timer: seeded.timers.timer } } } };
  const reads = [];
  let releaseOutbox, held = true;
  const barrier = new Promise(resolve => { releaseOutbox = resolve; });
  const snap = value => ({ val: () => structuredClone(value ?? null), exists: () => value != null });
  const value = path => path.split('/').reduce((node, part) => node?.[part], state);
  const sdk = {
    ref: (_, path) => path,
    get: async path => { reads.push(path); if (path === 'workspace/outbox' && held) await barrier; return snap(value(path)); },
    runTransaction: async (path, callback) => { assert.equal(path, 'workspace'); const next = callback(structuredClone(state.workspace)); if (next === undefined) return { committed: false, snapshot: snap(state.workspace) }; state.workspace = next; return { committed: true, snapshot: snap(next) }; },
    update: async (_, writes) => { for (const [path, data] of Object.entries(writes)) { const parts = path.split('/'); const key = parts.pop(); let parent = state; for (const part of parts) parent = parent[part] ||= {}; parent[key] = data; } },
    set() {}, remove() {}, onDisconnect: () => ({ remove: async () => {}, cancel: async () => {} }), serverTimestamp: () => Date.now(), query() {}, orderByChild() {}, limitToLast() {}, endAt() {}
  };
  const context = vm.createContext({ crypto: webcrypto, console, Date, Set, Map, Object, structuredClone, setInterval() {} });
  const imports = { './firebase.js': { auth: { currentUser: { uid: 'staff' } }, db: {}, connectionId: 'desk' }, '../vendor/firebase-database.js': sdk,
    '../../functions/domain.mjs': { mutateWorkspace, requireRole, THEMES, text }, './staff-metrics.mjs': { staffLeaderboard }, './profile-icons.mjs': { normalizeProfileIcon } };
  const module = new vm.SourceTextModule(await readFile(new URL('../assets/js/spark-api.js', import.meta.url), 'utf8'), { context });
  await module.link(name => { const exports = imports[name]; return new vm.SyntheticModule(Object.keys(exports), function () { for (const [key, item] of Object.entries(exports)) this.setExport(key, item); }, { context }); });
  await module.evaluate();
  return { api: module.namespace, state, reads, release() { held = false; releaseOutbox(); } };
}

test('confirmed removal resolves without waiting for archival delivery, retaining a durable outbox', async () => {
  const f = await fixture(); let done = false;
  const deletion = f.api.sparkAction('deleteTimer', { id: 'timer', revision: f.state.workspace.seats.C1.timer.revision }).then(() => { done = true; });
  for (let i = 0; i < 40; i++) await Promise.resolve();
  assert.equal(done, true, 'A delayed secondary read must not block the committed action');
  assert.equal(f.state.workspace.seats.C1, undefined);
  assert.ok(Object.values(f.state.workspace.outbox).some(item => item.history));
  assert.ok(f.reads.includes('settings') && f.reads.includes('claimConnections'));
  await f.api.sparkAction('createSession', { lab: 'C', seat: 'C2', student: 'Sample', testType: 'Placement', status: 'Occupied' });
  f.release(); await deletion; await f.api.flushPending();
  assert.equal(Object.keys(f.state.history).length, 1);
  assert.equal(Object.keys(f.state.workspace.outbox).length, 0);
  assert.equal(Object.keys(f.state.actionLog).length, 2, 'New work arriving during delivery must drain too');
});

test('inactive profiles still fail before an operational write', async () => {
  const f = await fixture(); f.state.users.staff.active = false;
  await assert.rejects(f.api.sparkAction('deleteTimer', { id: 'timer', revision: 0 }));
  assert.ok(f.state.workspace.seats.C1.timer); f.release();
});

test('guide content opens before secondary usage delivery starts', async () => {
  const source = await readFile(new URL('../assets/js/guides.js', import.meta.url), 'utf8');
  const handler = source.slice(source.indexOf('window.openGuideModal'), source.indexOf('window.openEditGuideModal'));
  assert.ok(handler.indexOf('viewGuideModal.show()') < handler.indexOf('void trackOpen'));
  assert.ok(!handler.includes('await trackOpen'));
});

test('unchanged operational collections do not trigger redundant redraws', async () => {
  const subscriptions = new Map(), calls = [];
  const context = vm.createContext({ Object, JSON });
  const source = new vm.SourceTextModule(await readFile(new URL('../assets/js/operational-data.js', import.meta.url), 'utf8'), { context });
  const imports = { './firebase.js': { db: {} }, '../vendor/firebase-database.js': { ref: (_, path) => path, onValue(path, callback) { subscriptions.set(path, callback); return () => {}; } } };
  await source.link(name => { const values = imports[name]; return new vm.SyntheticModule(Object.keys(values), function () { for (const [key, value] of Object.entries(values)) this.setExport(key, value); }, { context }); });
  await source.evaluate();
  source.namespace.onOperationalValue('timers', snapshot => calls.push(snapshot.val()));
  const publish = seats => subscriptions.get('workspace/seats')({ val: () => seats });
  publish({ C1: { timer: { id: 'timer', seat: 'C1', createdAtMs: 1 } } });
  publish({ C1: { timer: { id: 'timer', seat: 'C1', createdAtMs: 1 } }, C2: { session: { id: 'session' } } });
  assert.equal(calls.length, 1);
  publish({ C1: { timer: { id: 'timer', seat: 'C1', createdAtMs: 1, paused: true } } });
  assert.equal(calls.length, 2);
});
