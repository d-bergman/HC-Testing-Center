import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('activity list allows page scroll chaining while retaining internal scrolling', () => {
  const css = readFileSync('assets/css/session.css', 'utf8');
  const rule = css.match(/\.activity-scroll\s*\{([^}]+)\}/)?.[1];
  assert.ok(rule);
  assert.match(rule, /overflow-y:\s*auto/);
  assert.match(rule, /overscroll-behavior:\s*auto/);
  assert.doesNotMatch(css, /overscroll-behavior(?:-y)?:\s*(?:contain|none)/);
});
