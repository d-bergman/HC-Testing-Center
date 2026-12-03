import test from "node:test";
import { readFile } from "node:fs/promises";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { ref, get, set, update, remove } from "firebase/database";

test("all four roles match the Spark access matrix and cannot grant themselves privileges", async () => {
  const env = await initializeTestEnvironment({ projectId: "demo-hc-roles-final", database: { host: "127.0.0.1", port: 9000, rules: await readFile(new URL("../../database.spark.rules.json", import.meta.url), "utf8") } });
  try {
    await env.clearDatabase();
    const roles = ["Regular", "Elevated", "Manager", "Developer"];
    await env.withSecurityRulesDisabled(context => set(ref(context.database()), {
      users: Object.fromEntries([...roles.map(role => [role, { name: role, email: `${role}@example.test`, role, active: true, theme: "auto", avatar: "initials" }]), ["disabled", { active: false, role: "Developer" }]]),
      workspace: { schemaVersion: 1 }, settings: { displayTheme: "auto", untimedInstructors: ["Thoele"] },
      history: Object.fromEntries(roles.map(role => [role, { id: role, student: "Test" }]))
    }));
    for (let index = 0; index < roles.length; index++) {
      const role = roles[index], db = env.authenticatedContext(role).database();
      const manager = index >= 2 ? assertSucceeds : assertFails, elevated = index >= 1 ? assertSucceeds : assertFails;
      await assertSucceeds(get(ref(db, "workspace")));
      await assertSucceeds(get(ref(db, "history")));
      await assertSucceeds(get(ref(db, "staffCreations")));
      await manager(get(ref(db, "users")));
      await manager(get(ref(db, "actionLog")));
      await manager(get(ref(db, "feedback")));
      await manager(set(ref(db, "settings/displayTheme"), "winter"));
      await elevated(set(ref(db, `announcements/${role}`), { id: role, text: "Test", priority: "info", updatedAtMs: Date.now() }));
      await elevated(remove(ref(db, `history/${role}`)));
      await assertSucceeds(update(ref(db, `users/${role}`), { theme: "fall", avatar: "cat" }));
      await assertFails(update(ref(db, `users/${role}`), { role: role === "Developer" ? "Regular" : "Developer" }));
      await assertFails(update(ref(db, `users/${role}`), { active: false }));
      await assertFails(set(ref(db, "users/new-employee"), { name: "New", active: true, role: "Regular" }));
      await assertFails(get(ref(db, "timers")));
      await assertFails(set(ref(db, "timers/old-client"), { seat: "C1" }));
      for (const [collection, data] of Object.entries({
        instructors: { firstName: "Test", lastName: "Instructor", department: "Test" },
        resources: { title: "Test", url: "https://example.test" }, guides: { title: "Test", content: "Test" }, faqs: { question: "Test?", answer: "Test" }
      })) {
        await assertSucceeds(set(ref(db, `${collection}/${role}`), { id: role, ...data }));
        await assertSucceeds(get(ref(db, collection)));
        await assertSucceeds(remove(ref(db, `${collection}/${role}`)));
      }
    }
    for (const db of [env.authenticatedContext("disabled").database(), env.authenticatedContext("unapproved").database(), env.unauthenticatedContext().database()]) {
      for (const branch of ["workspace", "history", "settings", "instructors", "resources", "guides", "faqs", "announcements", "feedback", "actionLog"]) await assertFails(get(ref(db, branch)));
    }
  } finally { await env.cleanup(); }
});
