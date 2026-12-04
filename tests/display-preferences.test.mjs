import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('edit duration inputs remain ordered together before calculator controls', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const positions = ['editHoursInput', 'editMinutesInput', 'editSecondsInput'].map(id => html.indexOf(`id="${id}"`));
  assert.ok(positions[0] > 0 && positions[0] < positions[1] && positions[1] < positions[2]);
  assert.ok(positions[2] < html.indexOf('name="editCalculatorBorrowed"'));
  assert.equal((html.match(/class="col-4 edit-duration-field"/g) || []).length, 3);
});

test('selection animation is decorative and respects system and profile reduced motion', () => {
  const css = fs.readFileSync('assets/css/session.css', 'utf8');
  const source = fs.readFileSync('assets/js/app.js', 'utf8');
  assert.match(css, /\.seat-selection-border\s*\{[^}]*pointer-events:\s*none/);
  assert.match(css, /@keyframes seat-selection-march\s*\{\s*to\s*\{\s*stroke-dashoffset:/);
  assert.match(css, /prefers-reduced-motion: reduce[^\n]*seat-selection-border rect[^\n]*animation: none/);
  assert.match(css, /html\[data-motion="reduced"\][^\n]*seat-selection-border rect[^\n]*animation: none/);
  assert.match(source, /: claim \? `<svg class="seat-selection-border" aria-hidden="true"/);
  const particles = fs.readFileSync('assets/js/seasonal-effects.js', 'utf8');
  assert.match(particles, /!reducedMotion.matches && document.documentElement.dataset.motion !== 'reduced'/);
});
