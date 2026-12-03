import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { APP_VERSION } from "../assets/js/update-check.mjs";

const root = path.resolve(import.meta.dirname, "..");
const old = "3.0.2", assets = new Map(), entries = {};
for (const version of [old, APP_VERSION]) {
  const result = await build({ absWorkingDir: root, entryPoints: ["assets/js/update-notice.js"], bundle: true, format: "esm", minify: true, write: false,
    outdir: "assets/dist", entryNames: "[name]-[hash]", metafile: true, plugins: [{ name: "test-release-version", setup(builder) {
      builder.onLoad({ filter: /update-check\.mjs$/ }, args => ({ contents: fs.readFileSync(args.path, "utf8").replace(`APP_VERSION = "${APP_VERSION}"`, `APP_VERSION = "${version}"`), loader: "js" }));
    } }] });
  for (const file of result.outputFiles) assets.set("/" + path.relative(root, file.path).replaceAll("\\", "/"), file.contents);
  entries[version] = "/" + Object.keys(result.metafile.outputs).find(file => file.endsWith(".js"));
}
const server = http.createServer((request, response) => {
  const url = new URL(request.url, "http://127.0.0.1:8766");
  if (url.pathname === "/version.json") { response.setHeader("Cache-Control", "no-store"); response.setHeader("Content-Type", "application/json"); response.end(JSON.stringify({ version: APP_VERSION })); return; }
  if (assets.has(url.pathname)) { response.setHeader("Content-Type", "text/javascript"); response.setHeader("Cache-Control", "public,max-age=31536000,immutable"); response.end(assets.get(url.pathname)); return; }
  if (["/assets/css/main.css", "/assets/css/session.css", "/assets/css/tooltips.css"].includes(url.pathname)) { response.setHeader("Content-Type", "text/css"); response.end(fs.readFileSync(path.join(root, url.pathname.slice(1)))); return; }
  if (url.pathname !== "/index.html" && url.pathname !== "/") { response.writeHead(404).end(); return; }
  const version = url.searchParams.get("_dashboard_release") === APP_VERSION ? APP_VERSION : old;
  response.setHeader("Content-Type", "text/html"); response.setHeader("Cache-Control", "public,max-age=3600");
  response.end(`<!doctype html><html><head><title>Update Refresh Verification</title><link rel="stylesheet" href="/assets/css/main.css"><link rel="stylesheet" href="/assets/css/session.css"></head><body data-auth-ready="true"><main style="padding:32px"><h1>Update Refresh Verification</h1><p>Loaded version <strong id="loadedVersion">${version}</strong></p></main><script type="module" src="${entries[version]}"></script></body></html>`);
});
server.listen(8766, "127.0.0.1", () => console.log(`Cache verification: http://127.0.0.1:8766/index.html (${old} -> ${APP_VERSION})`));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.close(() => process.exit(0)));
