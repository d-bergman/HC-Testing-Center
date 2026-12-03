import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { ref, get, set, remove } from "firebase/database";

test("database rules enforce account, role, reference and presence boundaries", async () => {
  const env = await initializeTestEnvironment({ projectId: "demo-hc-rules-test", database: {
    host: "127.0.0.1", port: 9000,
    rules: await readFile(new URL("../../database.blaze.rules.json", import.meta.url), "utf8")
  } });
  try {
    await env.withSecurityRulesDisabled(async context => {
      await set(ref(context.database()), {
        users: { regular: { name: "Test", active: true, role: "Regular" }, manager: { active: true, role: "Manager" }, disabled: { active: false, role: "Regular" } },
        timers: { example: { seat: "C1" } }, actionLog: { example: { action: "Test" } }
      });
    });
    const regular = env.authenticatedContext("regular").database();
    const manager = env.authenticatedContext("manager").database();
    await assertFails(get(ref(env.unauthenticatedContext().database(), "timers")));
    await assertFails(get(ref(env.authenticatedContext("disabled").database(), "timers")));
    await assertSucceeds(get(ref(regular, "timers")));
    await assertFails(set(ref(regular, "timers/example"), { seat: "C2" }));
    await assertFails(set(ref(regular, "users/regular/role"), "Developer"));
    await assertFails(get(ref(regular, "users")));
    await assertSucceeds(get(ref(manager, "users")));
    await assertFails(get(ref(regular, "actionLog")));
    await assertSucceeds(get(ref(manager, "actionLog")));
    await assertSucceeds(set(ref(regular, "resources/example"), { id: "example", title: "Example", url: "https://example.com" }));
    await assertFails(set(ref(regular, "resources/unsafe"), { id: "unsafe", title: "Unsafe", url: "javascript:alert(1)" }));
    await assertSucceeds(remove(ref(regular, "presence/new-connection")));
    await assertSucceeds(set(ref(regular, "presence/connection"), { uid: "regular", name: "Test", connectedAt: 1 }));
    await assertFails(set(ref(manager, "presence/connection"), { uid: "manager", name: "Other", connectedAt: 1 }));
    await assertSucceeds(remove(ref(regular, "presence/connection")));
    assert.equal((await get(ref(regular, "timers/example/seat"))).val(), "C1");
  } finally { await env.cleanup(); }
});
