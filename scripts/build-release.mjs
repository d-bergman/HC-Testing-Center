import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { APP_VERSION } from "../assets/js/update-check.mjs";

const root = path.resolve(import.meta.dirname, "..");
process.chdir(root);
// Keep the browser-served catalog identical to the privileged backend catalog.
fs.copyFileSync("functions/profile-icons.mjs", "assets/js/profile-icons.mjs");
const manifestPath = "assets/release-manifest.json";
const previous = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : { entries: {}, styles: {} };
const names = ["app", "admin", "active-timers", "global-alarm", "directory", "resources", "guides", "faq", "metrics", "history"];
const result = await build({ entryPoints: names.map(name => `assets/js/${name}.js`), bundle: true, splitting: true,
  format: "esm", platform: "browser", target: "es2022", minify: true, metafile: true,
  entryNames: "[name]-[hash]", chunkNames: "chunk-[hash]", outdir: "assets/dist", write: false });
// Immutable outputs need no rewrite, which also avoids locks held by open readers.
fs.mkdirSync('assets/dist', { recursive: true });
for (const output of result.outputFiles) {
  if (!fs.existsSync(output.path) || !fs.readFileSync(output.path).equals(Buffer.from(output.contents))) fs.writeFileSync(output.path, output.contents);
}
const entries = Object.fromEntries(Object.entries(result.metafile.outputs).filter(([, info]) => info.entryPoint && names.some(name => info.entryPoint === `assets/js/${name}.js`))
  .map(([file, info]) => [info.entryPoint, file]));
if (Object.keys(entries).length !== names.length) throw new Error("Release entry points are incomplete.");
const styles = Object.fromEntries(["main", "session", "admin", "active-timers", "history"].map(name => [`assets/css/${name}.css`, `assets/css/${name}.css?v=${APP_VERSION}`]));
for (const page of ["index", "admin", "active-timers", "directory", "resources", "guides", "faq", "metrics", "history"]) {
  const file = `${page}.html`;
  let html = fs.readFileSync(file, "utf8");
  for (const [source, output] of Object.entries(entries)) {
    for (const candidate of new Set([source, `./${source}`, previous.entries[source], previous.entries[source] && `./${previous.entries[source]}`].filter(Boolean))) html = html.replaceAll(`src="${candidate}"`, `src="${output}"`);
  }
  for (const [source, output] of Object.entries(styles)) {
    for (const candidate of new Set([source, previous.styles[source]].filter(Boolean))) html = html.replaceAll(`href="${candidate}"`, `href="${output}"`);
  }
  fs.writeFileSync(file, html);
}
// Keep older hashed files: open tabs may still refer to their original module graph.
fs.writeFileSync(manifestPath, JSON.stringify({ version: APP_VERSION, entries, styles }, null, 2) + "\n");
console.log(`Built cache-safe release ${APP_VERSION}: ${Object.keys(entries).length} hashed entry points.`);
await import('./build-demo.mjs');
