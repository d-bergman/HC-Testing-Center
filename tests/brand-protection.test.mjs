import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
test("logo context menus and dragging are blocked without disabling other page interactions", async () => {
  const handlers = {};
  const module = new vm.SourceTextModule(await readFile(new URL("../assets/js/brand-protection.js", import.meta.url), "utf8"), {
    context: vm.createContext({ document: { addEventListener(type, handler) { handlers[type] = handler; } } })
  });
  await module.link(() => {}); await module.evaluate();
  for (const type of ["contextmenu", "dragstart"]) {
    let blocked = false;
    handlers[type]({ target: { closest: () => ({}) }, preventDefault() { blocked = true; } });
    assert.equal(blocked, true);
    blocked = false;
    handlers[type]({ target: { closest: () => null }, preventDefault() { blocked = true; } });
    assert.equal(blocked, false);
  }
});
