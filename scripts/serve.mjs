import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".wav": "audio/wav", ".mp4": "video/mp4", ".zip": "application/zip", ".md": "text/plain", ".txt": "text/plain" };
const clients = new Set();
const reload = `<script>const localUpdates=new EventSource('/__events');localUpdates.onmessage=()=>{if(!document.querySelector('.modal.show')&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))location.reload()};</script>`;
export function isPublicPath(pathname) {
  return /^\/(?:version\.json$|[a-z-]+\.html$|demo\/[a-z-]+\.html$|assets\/|testing-center-ducker\/|functions\/(?:domain|timer-policy|staff-metrics|recovery)\.mjs$)/.test(pathname);
}
export function startServer(port = 8765) {
  const server = http.createServer((request, response) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname); } catch { response.writeHead(400).end(); return; }
    if (pathname === "/__events") {
      response.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
      response.write(": connected\n\n"); clients.add(response); request.on("close", () => clients.delete(response)); return;
    }
    if (pathname === "/") pathname = "/index.html";
    const allowed = isPublicPath(pathname);
    const file = path.resolve(root, `.${pathname}`);
    if (!allowed || !file.startsWith(root + path.sep) || pathname.includes("/.") || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404).end("Not found"); return; }
    response.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
    response.setHeader("Cache-Control", "no-store"); response.setHeader("X-Content-Type-Options", "nosniff");
    if (path.extname(file) === ".html") {
      let html = fs.readFileSync(file, "utf8");
      const manifestFile = path.join(root, "assets/release-manifest.json");
      if (fs.existsSync(manifestFile)) {
        const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
        for (const [source, built] of Object.entries(manifest.entries)) html = html.replaceAll(`src="${built}"`, `src="${source}"`);
      }
      response.end(html.replace("</body>", reload + "</body>"));
    }
    else fs.createReadStream(file).pipe(response);
  });
  let timer;
  fs.watch(root, { recursive: true }, (_, filename) => {
    if (!filename || !/^(assets[\\/](?:js|css|img)[\\/]|[a-z-]+\.html$)/.test(filename)) return;
    clearTimeout(timer); timer = setTimeout(() => clients.forEach(response => response.write("data: refresh\n\n")), 700);
  });
  server.listen(port, "127.0.0.1", () => console.log(`Local dashboard: http://localhost:${port}/`));
  return server;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) startServer(Number(process.env.PORT || 8765));
