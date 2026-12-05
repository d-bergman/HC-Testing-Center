import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { APP_VERSION } from '../assets/js/update-check.mjs';
const root = path.resolve(import.meta.dirname, '..');
const names = ['app', 'admin', 'active-timers', 'global-alarm', 'directory', 'resources', 'guides', 'faq', 'metrics', 'history'];
const aliases = new Map(Object.entries({
  'assets/js/firebase.js': 'demo-firebase.js', 'assets/vendor/firebase-database.js': 'demo-database.mjs',
  'assets/js/api.js': 'demo-api.mjs', 'assets/js/spark-api.js': 'demo-api.mjs',
  'assets/js/session.js': 'demo-session.js', 'assets/js/alarm-controller.js': 'demo-alarm.js', 'assets/js/update-notice.js': 'demo-noop.js'
}).map(([source, target]) => [path.resolve(root, source), path.resolve(root, 'assets/demo', target)]));
const result = await build({ absWorkingDir: root, entryPoints: names.map(name => `assets/js/${name}.js`), bundle: true, splitting: true,
  format: 'esm', platform: 'browser', target: 'es2022', minify: true, metafile: true, entryNames: '[name]-[hash]', chunkNames: 'chunk-[hash]', outdir: 'assets/demo-dist', write: false,
  plugins: [{ name: 'isolated-demo', setup(builder) {
    builder.onResolve({ filter: /^\./ }, args => { const replacement = aliases.get(path.resolve(args.resolveDir, args.path)); if (replacement) return { path: replacement }; });
    builder.onLoad({ filter: /assets[\\/]js[\\/](app|global-alarm)\.js$/ }, args => ({ contents: fs.readFileSync(args.path, 'utf8').replaceAll('dataset.dashboardMain', 'dataset.demoMain').replaceAll('assets/data/${file}', '../assets/data/${file}').replaceAll('location.href = "index.html"', 'location.href = "dashboard.html"').replaceAll('src="assets/audio/', 'src="../assets/audio/'), loader: 'js' }));
  } }]
});
if (Object.keys(result.metafile.inputs).some(file => /firebase-(auth|database)\.js$/.test(file) || file === 'assets/js/firebase.js')) throw new Error('Demo must not include Firebase SDKs.');
fs.mkdirSync(path.join(root, 'assets/demo-dist'), { recursive: true });
for (const output of result.outputFiles) {
  if (!fs.existsSync(output.path) || !fs.readFileSync(output.path).equals(Buffer.from(output.contents))) fs.writeFileSync(output.path, output.contents);
}
const entries = Object.fromEntries(Object.entries(result.metafile.outputs).filter(([, info]) => info.entryPoint).map(([file, info]) => [info.entryPoint, file]));
const release = JSON.parse(fs.readFileSync(path.join(root, 'assets/release-manifest.json'), 'utf8'));
fs.mkdirSync(path.join(root, 'demo'), { recursive: true });
for (const page of ['index', 'admin', 'active-timers', 'directory', 'resources', 'guides', 'faq', 'metrics', 'history']) {
  let html = fs.readFileSync(path.join(root, `${page}.html`), 'utf8');
  for (const [source, built] of Object.entries(release.entries)) html = html.replaceAll(`src="${built}"`, `src="${entries[source]}"`);
  html = html.replace(/(src|href)="(?:\.\/)?assets\//g, '$1="../assets/').replaceAll('href="index.html"', 'href="dashboard.html"');
  fs.writeFileSync(path.join(root, 'demo', `${page === 'index' ? 'dashboard' : page}.html`), html.replace(/[\t ]+$/gm, ''));
}
fs.writeFileSync(path.join(root, 'assets/demo-manifest.json'), JSON.stringify({ version: APP_VERSION, entries, inputs: Object.keys(result.metafile.inputs) }, null, 2) + '\n');
console.log('Built isolated IT demo (no Firebase SDK).');
