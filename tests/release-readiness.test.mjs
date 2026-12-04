import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { APP_VERSION } from '../assets/js/update-check.mjs';

const pages = ['index', 'admin', 'active-timers', 'directory', 'resources', 'guides', 'faq', 'metrics', 'history'];
test('production and isolated demo pages resolve every local asset and navigation link', () => {
  for (const file of [...pages.map(name => `${name}.html`), ...pages.map(name => `demo/${name === 'index' ? 'dashboard' : name}.html`)]) {
    const html = fs.readFileSync(file, 'utf8');
    for (const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
      const url = match[1].split(/[?#]/)[0];
      if (/^(?:https?:|data:|mailto:)/.test(url)) continue;
      assert.ok(fs.existsSync(path.resolve(path.dirname(file), url)), `${file}: ${url}`);
    }
  }
});

test('History menu keeps the same reference icons and the dashboard no longer loads history', () => {
  const main = fs.readFileSync('index.html', 'utf8');
  const history = fs.readFileSync('history.html', 'utf8');
  for (const name of ['resources', 'guides', 'faq', 'metrics', 'directory']) {
    const link = main.match(new RegExp(`<a href="${name}\\.html">[^<]+</a>`))[0];
    assert.ok(history.includes(link), name);
  }
  assert.ok(!main.includes('id="mainTabs"'));
  assert.doesNotMatch(fs.readFileSync('assets/js/app.js', 'utf8'), /onValue\(ref\(db,\s*["']history["']/);
});

test('both release manifests and all version sources agree', () => {
  for (const file of ['package.json', 'package-lock.json', 'version.json', 'assets/release-manifest.json', 'assets/demo-manifest.json']) {
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).version, APP_VERSION, file);
  }
  assert.equal(fs.readFileSync('assets/data/version.txt', 'utf8').trim(), APP_VERSION);
  assert.equal(fs.readFileSync('database.rules.json', 'utf8'), fs.readFileSync('database.spark.rules.json', 'utf8'));
});
