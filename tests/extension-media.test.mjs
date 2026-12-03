import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";

test("media ducking preserves volume, follows replacement players and restores original audio", async () => {
  let listener, mutation;
  const player = volume => ({ volume, isConnected: true, addEventListener(name, callback) { this[name] = callback; } });
  let players = [player(.3)];
  const original = players[0];
  const context = vm.createContext({
    document: { hidden: true, documentElement: {}, querySelectorAll: () => players },
    chrome: { runtime: { onMessage: { addListener: callback => { listener = callback; } } } },
    MutationObserver: class { constructor(callback) { mutation = callback; } observe() {} },
    setTimeout: callback => { callback(); return 1; }, clearTimeout() {}, clearInterval() {}, setInterval,
    Math, Number, Map
  });
  vm.runInContext(await readFile(new URL("../testing-center-ducker/media.js", import.meta.url), "utf8"), context);
  const setDucking = active => listener({ action: "setDucking", active, ratio: .2 }, {}, () => {});
  setDucking(true);
  assert.equal(original.volume, .06);
  setDucking(true);
  assert.equal(original.volume, .06, "Repeated heartbeats must not compound ducking.");
  original.volume = .5; original.volumechange();
  assert.equal(original.volume, .1, "A user volume adjustment becomes the new original volume.");
  const replacement = player(.4); original.isConnected = false; players = [replacement]; mutation();
  assert.ok(Math.abs(replacement.volume - .08) < .00001);
  assert.equal(original.volume, .5);
  setDucking(false);
  assert.equal(replacement.volume, .4);
});
