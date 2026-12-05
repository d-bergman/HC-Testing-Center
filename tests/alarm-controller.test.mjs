import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";

test("alarm loops stop on deletion/extension and rearm with a new generation", async () => {
  const intervals = new Map(), messages = [];
  let nextInterval = 0, plays = 0, pauses = 0, dismissHandler;
  let performAction = async () => ({});
  const audio = { currentTime: 0, play: async () => { plays++; }, pause() { pauses++; } };
  const context = vm.createContext({
    bootstrap: { Modal: { getOrCreateInstance: () => ({ show() {}, hide() {} }) } },
    localStorage: { getItem: () => "true" }, navigator: {}, location: { origin: "http://localhost" },
    window: { addEventListener() {}, postMessage: message => messages.push(message) },
    setInterval: (callback, delay) => { intervals.set(++nextInterval, { callback, delay }); return nextInterval; },
    clearInterval: id => intervals.delete(id), Date, Set, Promise
  });
  const source = new vm.SourceTextModule(await readFile(new URL("../assets/js/alarm-controller.js", import.meta.url), "utf8"), { context });
  const exports = {
    "./alarm-modal-priority.js": { setupAlarmPriority() {} },
    "./firebase.js": { connectionId: "test-connection" }, "./api.js": { dashboardAction: (...args) => performAction(...args) },
    "./timer-closing.mjs": { getRemainingSeconds: timer => timer.remaining },
    "./safe-ui.js": { notify() {}, pending: (_, callback) => callback() }
  };
  await source.link(specifier => {
    const values = exports[specifier];
    return new vm.SyntheticModule(Object.keys(values), function () {
      for (const [name, value] of Object.entries(values)) this.setExport(name, value);
    }, { context });
  });
  await source.evaluate();
  const controller = new source.namespace.AlarmController({ audio, modal: {}, message: {}, dismiss: { addEventListener(_, handler) { dismissHandler = handler; } }, enable: { addEventListener() {} } });
  const timer = { id: "test", seat: "C1", student: "Test", paused: false, endAt: Date.now() - 1000, remaining: 0, alarmGeneration: 1 };
  const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
  controller.setTimers([{ ...timer, endAt: 'NaN' }]); await settle();
  assert.equal(plays, 0, 'An invalid endpoint must not trigger completion audio.');
  controller.setTimers([timer]); await settle();
  assert.equal(plays, 1);
  assert.equal([...intervals.values()].filter(value => value.delay === 5000).length, 1);
  controller.setTimers([]); await settle();
  assert.equal([...intervals.values()].filter(value => value.delay === 5000).length, 0);
  assert.equal(messages.at(-1).action, "restore");
  controller.setTimers([{ ...timer, alarmGeneration: 2 }]); await settle();
  assert.equal(plays, 2);
  controller.setTimers([{ ...timer, alarmGeneration: 3, remaining: 300 }]); await settle();
  assert.equal(controller.active, null);
  assert.equal([...intervals.values()].filter(value => value.delay === 5000).length, 0);
  const second = { ...timer, id: "second", seat: "C2" };
  controller.setTimers([timer, second]); await settle();
  performAction = async () => {
    // The realtime acknowledgement can arrive before the request promise resolves.
    controller.setTimers([{ ...timer, alarmDismissed: true }, second]);
    return {};
  };
  await dismissHandler(); await settle();
  assert.equal(controller.active?.id, "second", "Dismissing the first alarm must not stop the next one.");
  assert.equal([...intervals.values()].filter(value => value.delay === 5000).length, 1);
  controller.stop();
  await settle();
  let resolvePlay;
  audio.play = () => new Promise(resolve => { resolvePlay = resolve; });
  controller.setTimers([{ ...timer, alarmGeneration: 10 }]); await settle();
  controller.setTimers([]);
  const stoppedPauses = pauses;
  resolvePlay(); await settle();
  assert.ok(pauses > stoppedPauses, "A late play completion must pause again after deletion/dismissal.");
  assert.equal([...intervals.values()].filter(value => value.delay === 5000).length, 0);

  let held = false, secondPlays = 0;
  audio.play = async () => { plays++; };
  context.navigator.locks = { request: async (_name, _options, callback) => {
    if (held) return callback(null);
    held = true;
    try { return await callback({}); } finally { held = false; }
  } };
  const other = new source.namespace.AlarmController({ audio: { currentTime: 0, play: async () => { secondPlays++; }, pause() {} }, modal: {}, message: {}, enable: { addEventListener() {} } });
  controller.setTimers([timer]); await settle(); other.setTimers([timer]); await settle();
  assert.equal(secondPlays, 0, "Only one same-origin tab may own alarm audio.");
  controller.stop(); await settle(); other.reconcile(); await settle();
  assert.equal(secondPlays, 1, "The other tab can acquire audio after the owner releases it.");
  other.stop();
});
