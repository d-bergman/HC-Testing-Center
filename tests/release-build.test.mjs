import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { build } from "esbuild";
import { APP_VERSION } from "../assets/js/update-check.mjs";

test("production HTML uses complete hashed module graphs and versioned styles", async () => {
  const manifest = JSON.parse(await readFile(new URL("../assets/release-manifest.json", import.meta.url), "utf8"));
  assert.equal(manifest.version, APP_VERSION);
  assert.equal(Object.keys(manifest.entries).length, 10);
  const html = await Promise.all(["index", "admin", "active-timers", "directory", "resources", "guides", "faq", "metrics", "history"].map(page => readFile(new URL(`../${page}.html`, import.meta.url), "utf8")));
  for (const output of Object.values(manifest.entries)) {
    assert.match(output, /^assets\/dist\/[a-z-]+-[A-Z0-9]{8}\.js$/);
    await access(new URL(`../${output}`, import.meta.url));
    assert.ok(html.some(page => page.includes(`src="${output}"`)));
  }
  for (const page of html) {
    assert.doesNotMatch(page, /type="module" src="(?:\.\/)?assets\/js\//);
    assert.ok(page.includes(`href="assets/css/main.css?v=${APP_VERSION}"`));
  }
  await build({ entryPoints: Object.values(manifest.entries), bundle: true, write: false, outdir: ".local/release-verification", format: "esm", target: "es2022", logLevel: "silent" });
  const sources = ["app", "admin", "active-timers", "global-alarm", "directory", "resources", "guides", "faq", "metrics", "history"].map(name => `assets/js/${name}.js`);
  const fresh = await build({ entryPoints: sources, bundle: true, splitting: true, write: false, metafile: true,
    outdir: "assets/dist", entryNames: "[name]-[hash]", chunkNames: "chunk-[hash]", format: "esm", platform: "browser", target: "es2022", minify: true, logLevel: "silent" });
  const expected = Object.fromEntries(Object.entries(fresh.metafile.outputs).filter(([, info]) => info.entryPoint && manifest.entries[info.entryPoint]).map(([file, info]) => [info.entryPoint, file]));
  assert.deepEqual(manifest.entries, expected, "Run npm run build:release after source changes.");
});

test("footer versions are not fetched independently from cached version.txt", async () => {
  for (const page of ["app", "directory", "resources", "guides", "faq", "metrics"]) {
    const source = await readFile(new URL(`../assets/js/${page}.js`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /fetch\([^\n]*version\.txt/);
  }
});
