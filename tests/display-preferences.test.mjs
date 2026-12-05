import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('all standard page headers load the shared compact metallic controls', () => {
  const css = fs.readFileSync('assets/css/session.css', 'utf8');
  assert.match(css, /\.app-header \.btn\s*\{[^}]*height: 34px/);
  assert.match(css, /\.app-header \.btn\s*\{[^}]*linear-gradient/);
  assert.match(css, /\.app-header \.btn:focus-visible\s*\{[^}]*outline: 2px/);
  for (const name of ['index', 'admin', 'history', 'directory', 'resources', 'guides', 'faq', 'metrics']) {
    const html = fs.readFileSync(`${name}.html`, 'utf8');
    assert.match(html, /class="app-header/);
    assert.match(html, /assets\/css\/session\.css/);
  }
});

test('new timer duration starts empty and patch controls share metallic styling', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const app = fs.readFileSync('assets/js/app.js', 'utf8');
  for (const id of ['hoursInput','minutesInput']) assert.match(html, new RegExp(`<input id="${id}"[^>]*autocomplete="off"`));
  assert.match(app, /for \(const id of \['hoursInput', 'minutesInput'\]\) document.getElementById\(id\).value = ''/);
  const css = fs.readFileSync('assets/css/session.css', 'utf8');
  assert.match(css, /\.dashboard-update-notice \.btn\.btn-primary-custom[^\n]*min-height: 38px[^\n]*linear-gradient/);
  assert.match(css, /\.actions-menu \.dropdown-item:is\(:hover, :focus\)[^\n]*linear-gradient/);
});

test('dropdown interiors highlight focus without a second selected-row highlight', () => {
  const css = fs.readFileSync('assets/css/session.css', 'utf8');
  assert.match(css, /@supports \(appearance: base-select\)/);
  assert.match(css, /option:checked[^\n]*background: transparent/);
  assert.match(css, /option::checkmark[^\n]*display: none/);
  assert.match(css, /option:is\(:hover, :focus\)[^\n]*linear-gradient/);
  assert.match(css, /select\.form-select:not\(\[multiple\]\):not\(\[size\]\)\s*\{[^}]*display: inline-flex; align-items: center/);
});

test('shared actions and modals retain consistent dimensions and semantic colors', () => {
  const css = fs.readFileSync('assets/css/session.css', 'utf8');
  assert.match(css, /\.btn\.btn-sound, \.resource-edit-btn, \.resource-delete-btn[^\n]*min-height: 38px/);
  assert.match(css, /\.app-header \.btn\.btn-sound[^\n]*height: 34px/);
  assert.match(css, /\.modal \.modal-content[^\n]*border-radius: 8px/);
  assert.match(css, /\.modal \.modal-footer > \.btn[^\n]*min-height: 38px/);
  assert.match(css, /html\[data-motion="reduced"\] \*[^\n]*transition: none !important/);
  assert.match(css, /\.app-header > \.header-toolbar[^\n]*margin-left: auto/);
  const html = fs.readFileSync('index.html', 'utf8');
  assert.match(html, /option value="danger">Urgent/);
  assert.doesNotMatch(html, /option value="(?:critical|success)"/);
});

test('dashboard and timer pop-out share metallic badge palettes without resizing', () => {
  const css = fs.readFileSync('assets/css/session.css', 'utf8');
  assert.match(css, /\.seat-badge, \.monitor-seat\s*\{[^}]*linear-gradient/);
  assert.match(css, /\.seat-badge\.lab-b, \.monitor-seat\.lab-b\s*\{[^}]*linear-gradient/);
  const monitor = fs.readFileSync('assets/css/active-timers.css', 'utf8');
  assert.doesNotMatch(monitor.match(/\.monitor-seat\s*\{([^}]+)\}/)[1], /background:/);
});

test('seat test-type subtext uses 11.5px with unchanged spacing', () => {
  const css = fs.readFileSync('assets/css/session.css', 'utf8');
  assert.match(css, /#seatGrid \.seat \.seat-test-type\s*\{\s*font-size: 11\.5px; line-height: 15px;\s*\}/);
  assert.doesNotMatch(css, /container-type: inline-size/);
});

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
