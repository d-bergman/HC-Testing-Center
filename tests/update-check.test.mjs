import test from "node:test";
import assert from "node:assert/strict";
import { APP_VERSION, isNewerVersion, createUpdateCheck } from "../assets/js/update-check.mjs";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

test("release manifest and frontend match package version", async () => {
  for (const file of ["../version.json", "../package.json"]) {
    assert.equal(JSON.parse(await readFile(new URL(file, import.meta.url), "utf8")).version, APP_VERSION);
  }
});

test("only newer valid semantic releases trigger updates", () => {
  for (const version of ["3.0.1", "3.1.0", "4.0.0", "3.0.10"]) assert.equal(isNewerVersion(version, "3.0.0"), true);
  for (const version of ["3.0.0", "2.7.3", "invalid", "3.0", null, "<script>"]) assert.equal(isNewerVersion(version, "3.0.0"), false);
});

test("notice persists without repeated announcements or automatic refresh", async () => {
  const updates = [];
  const check = createUpdateCheck({ currentVersion: "3.0.0", fetchRelease: async () => ({ version: "3.0.1" }), onUpdate: version => updates.push(version) });
  await check();
  await check();
  assert.deepEqual(updates, ["3.0.1"]);
});

test("failed checks recover and overlapping requests are skipped", async () => {
  let calls = 0, finish;
  const updates = [];
  const check = createUpdateCheck({ currentVersion: "3.0.0", fetchRelease: async () => {
    calls++;
    if (calls === 1) throw new Error("offline");
    return new Promise(resolve => { finish = resolve; });
  }, onUpdate: version => updates.push(version) });
  await check();
  const pending = check();
  await check();
  assert.equal(calls, 2);
  finish({ version: "3.0.1" });
  await pending;
  assert.deepEqual(updates, ["3.0.1"]);
});

test("notice has only a refresh action and never reloads until clicked", async () => {
  const elements = [];
  const element = tag => ({ tag, children: [], events: {}, setAttribute() {},
    append(...items) { this.children.push(...items); },
    addEventListener(name, callback) { this.events[name] = callback; },
    querySelector(name) { return this.children.find(child => child.tag === name); }
  });
  let reloads = 0;
  const context = vm.createContext({ URL, Date, AbortSignal,
    document: { hidden: false, createElement: element, body: { appendChild(node) { elements.push(node); } }, addEventListener() {} },
    window: { location: { reload() { reloads++; } }, addEventListener() {} },
    fetch: async (_url, options) => {
      assert.equal(options.cache, "no-store");
      return { ok: true, json: async () => ({ version: "3.0.1" }) };
    }, setInterval() {}
  });
  const dependency = new vm.SyntheticModule(["createUpdateCheck"], function () { this.setExport("createUpdateCheck", options => createUpdateCheck({ ...options, currentVersion: "3.0.0" })); }, { context });
  const module = new vm.SourceTextModule(await readFile(new URL("../assets/js/update-notice.js", import.meta.url), "utf8"), {
    context, initializeImportMeta(meta) { meta.url = "http://localhost:8765/assets/js/update-notice.js"; }
  });
  await module.link(() => dependency);
  await module.evaluate();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements.length, 1);
  const buttons = elements[0].children.filter(child => child.tag === "button");
  assert.equal(buttons.length, 1);
  assert.equal(buttons[0].textContent, "Refresh Dashboard");
  assert.equal(reloads, 0);
  buttons[0].events.click();
  assert.equal(reloads, 1);
});
