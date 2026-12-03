import test from "node:test";
import assert from "node:assert/strict";
import { isPublicPath } from "../scripts/serve.mjs";
test("preview exposes update manifests but not private cutover files", () => {
  for (const url of ["/version.json", "/index.html", "/admin.html", "/assets/js/session.js", "/functions/domain.mjs"]) assert.equal(isPublicPath(url), true);
  for (const url of ["/firebase-users.production.json", "/.local/production-cutover.json", "/scripts/production-staff.json", "/functions/index.js", "/index.html.backup"]) assert.equal(isPublicPath(url), false);
});
