import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rgb = hex => hex.match(/[a-f\d]{2}/gi).map(value => parseInt(value, 16));
const luminance = color => color.map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
test('metallic seat gradient stops keep normal text contrast despite brushed highlights', () => {
  const css = fs.readFileSync('assets/css/session.css', 'utf8');
  const palettes = [...css.matchAll(/^([^\n{]*#seatGrid \.seat(?:\.[\w-]+)*) \{[^}]*--seat-top: (#[a-f\d]{6}); --seat-bottom: (#[a-f\d]{6});/gmi)];
  assert.equal(palettes.length, 14);
  for (const [, selector, top, bottom] of palettes) {
    const state = selector.match(/\.(active-[\w-]+|seat-occupied|seat-reserved)/)?.[1];
    const white = !selector.includes('tinted') && ['seat-occupied', 'seat-reserved', 'active-misconduct', 'active-broken'].includes(state);
    const foreground = luminance(rgb(white ? '#ffffff' : '#0c1420'));
    for (const stop of [top, bottom]) {
      const color = rgb(stop).map(value => white ? value * .96 + 255 * .04 : value * .96 + 82 * .04);
      const background = luminance(color);
      const contrast = (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
      assert.ok(contrast >= 4.5, `${state || 'empty'} ${stop}: ${contrast.toFixed(2)}:1`);
    }
  }
});

test('tinted seat rules apply only to timers or ADS-flagged cards', () => {
  const css = fs.readFileSync('assets/css/session.css', 'utf8');
  const rules = [...css.matchAll(/html\[data-seat-style="tinted"\][^{]+/g)].map(match => match[0]);
  assert.equal(rules.length, 4);
  for (const rule of rules) assert.ok(rule.includes('.seat-timed.') || rule.includes('.seat.active-ads'), rule);
  assert.ok(rules.some(rule => rule.includes('active-ads')));
});

test('satin timer finish is static, scoped to colored timers, and keeps text contrast', () => {
  const css = fs.readFileSync('assets/css/session.css', 'utf8');
  const rule = css.match(/#seatGrid \.seat\.seat-timed:is\(\.active-green, \.active-orange, \.active-red, \.active-ads\)\s*\{([^}]+)\}/)?.[1];
  assert.ok(rule);
  assert.doesNotMatch(rule, /animation|transition|height|width|padding|border|color:/);
  assert.match(rule, /linear-gradient\(180deg, var\(--seat-top\), var\(--seat-bottom\)\)/);
  const colors = [...css.matchAll(/\.active-(green|orange|red|ads) \{[^}]*--seat-top: (#[a-f\d]{6}); --seat-bottom: (#[a-f\d]{6});/gi)];
  for (const match of colors) for (const stop of match.slice(2)) {
    const darkened = luminance(rgb(stop).map(channel => channel * .96));
    assert.ok((darkened + .05) / (luminance(rgb(match[1] === 'ads' ? '#111827' : '#0c1420')) + .05) >= 4.5, stop);
  }
});
