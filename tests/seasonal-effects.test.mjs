import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import { seasonalParticleCount, normalizeSnowfall } from '../assets/js/seasonal-density.mjs';

test('snowfall density retains Normal, scales winter only, and stays bounded', () => {
  assert.equal(seasonalParticleCount(1400, 'winter'), 50);
  assert.equal(seasonalParticleCount(1400, 'winter', 'low'), 25);
  assert.equal(seasonalParticleCount(1400, 'winter', 'high'), 100);
  assert.equal(seasonalParticleCount(1400, 'winter', 'very-high'), 250);
  assert.equal(seasonalParticleCount(8000, 'winter', 'very-high'), 350);
  assert.equal(seasonalParticleCount(1400, 'fall', 'very-high'), 50);
  assert.equal(normalizeSnowfall('bad'), 'normal');
});

test('effects follow fullscreen, resize density and stop for reduced motion without duplicate loops', async () => {
  const events = {}, frames = new Map(), observers = [];
  let next = 0, strokes = 0;
  function host() { return { appendChild(child) { child.parentElement = this; child.isConnected = true; } }; }
  const body = Object.assign(host(), { dataset: { authReady: 'true' } });
  const root = { dataset: { theme: 'winter', motion: 'system', snowfall: 'normal' } };
  const ctx = { setTransform() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() { strokes++; } };
  const canvas = { parentElement: null, isConnected: false, setAttribute() {}, getContext: () => ctx, remove() { this.parentElement = null; this.isConnected = false; } };
  const document = { body, documentElement: root, fullscreenElement: null, hidden: false, createElement: () => canvas, addEventListener(name, fn) { events[name] = fn; } };
  const reduced = { matches: false, addEventListener(name, fn) { this.change = fn; } };
  const context = vm.createContext({ document, devicePixelRatio: 2, innerWidth: 1400, innerHeight: 900, matchMedia: () => reduced,
    MutationObserver: class { constructor(fn) { observers.push(fn); } observe() {} },
    requestAnimationFrame(fn) { frames.set(++next, fn); return next; }, cancelAnimationFrame(id) { frames.delete(id); },
    window: { addEventListener(name, fn) { events[name] = fn; } } });
  const module = new vm.SourceTextModule(fs.readFileSync('assets/js/seasonal-effects.js', 'utf8'), { context });
  await module.link(() => new vm.SyntheticModule(['seasonalParticleCount'], function () { this.setExport('seasonalParticleCount', seasonalParticleCount); }, { context }));
  await module.evaluate();
  assert.equal(canvas.parentElement, body); assert.equal(frames.size, 1);
  const fullscreen = host(); document.fullscreenElement = fullscreen; events.fullscreenchange();
  assert.equal(canvas.parentElement, fullscreen); assert.equal(frames.size, 1);
  root.dataset.snowfall = 'very-high'; observers[0]();
  const draw = [...frames.values()][0]; frames.clear(); draw(1000);
  assert.equal(strokes, 250); assert.equal(frames.size, 1);
  const existingWidth = canvas.width;
  canvas.width = -1; observers[0]();
  assert.equal(canvas.width, -1, 'unchanged profile attributes must not resize or reseed the canvas');
  canvas.width = existingWidth;
  context.innerWidth = 1920; events.resize(); assert.equal(canvas.width, 3840);
  document.fullscreenElement = null; events.fullscreenchange(); assert.equal(canvas.parentElement, body);
  root.dataset.motion = 'reduced'; observers[0](); assert.equal(canvas.isConnected, false); assert.equal(frames.size, 0);
  root.dataset.motion = 'system'; observers[0](); assert.equal(frames.size, 1);
  document.hidden = true; events.visibilitychange(); assert.equal(canvas.isConnected, false); assert.equal(frames.size, 0);
  document.hidden = false; events.visibilitychange(); assert.equal(frames.size, 1);
  reduced.matches = true; reduced.change(); assert.equal(frames.size, 0);
});
