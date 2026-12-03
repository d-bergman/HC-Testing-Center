import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { ref, set, get, update, remove, serverTimestamp } from "firebase/database";

test("feedback privacy, immutable reports, reviews and disabled access are enforced by Spark rules", async () => {
  const env = await initializeTestEnvironment({ projectId: "demo-hc-feedback-test", database: { host: "127.0.0.1", port: 9000, rules: await readFile(new URL("../../database.spark.rules.json", import.meta.url), "utf8") } });
  try {
    await env.clearDatabase();
    await env.withSecurityRulesDisabled(context => set(ref(context.database(), "users"), {
      staff: { name: "Staff", active: true, role: "Regular" }, other: { name: "Other", active: true, role: "Regular" },
      elevated: { name: "Elevated", active: true, role: "Elevated" }, manager: { name: "Manager", active: true, role: "Manager" },
      dev: { name: "Developer", active: true, role: "Developer" }, disabled: { name: "Disabled", active: false, role: "Manager" }
    }));
    const db = uid => env.authenticatedContext(uid).database();
    const report = { authorUid: "staff", authorName: "Staff", createdAtMs: serverTimestamp(), type: "Bug Report", subject: "Test report", description: "No student data.",
      version: "3.0.0", page: "index.html", browser: "Test browser", status: "New", response: "", responseBy: "", responseName: "", reviewedAtMs: 0 };
    const path = "feedback/staff/report";
    await assertSucceeds(set(ref(db("staff"), path), report));
    await assertSucceeds(get(ref(db("staff"), "feedback/staff")));
    await assertSucceeds(get(ref(db("manager"), "feedback")));
    await assertSucceeds(get(ref(db("dev"), "feedback")));
    await assertFails(get(ref(db("staff"), "feedback")));
    for (const uid of ["other", "elevated", "disabled"]) await assertFails(get(ref(db(uid), path)));
    await assertFails(get(ref(env.unauthenticatedContext().database(), path)));
    await assertFails(set(ref(db("other"), "feedback/staff/forged"), report));
    await assertFails(set(ref(db("staff"), "feedback/staff/forged"), { ...report, authorName: "Manager" }));
    await assertFails(set(ref(db("staff"), "feedback/staff/extra"), { ...report, student: "Not allowed" }));
    await assertFails(set(ref(db("staff"), "feedback/staff/long"), { ...report, description: "x".repeat(4001) }));
    await assertFails(set(ref(db("staff"), "feedback/staff/url"), { ...report, page: "index.html?student=secret" }));
    const review = { status: "Reviewing", response: "We are looking into this.", responseBy: "manager", responseName: "Manager", reviewedAtMs: serverTimestamp() };
    await assertFails(update(ref(db("staff"), path), review));
    await assertFails(update(ref(db("elevated"), path), { ...review, responseBy: "elevated", responseName: "Elevated" }));
    await assertSucceeds(update(ref(db("manager"), path), review));
    assert.equal((await get(ref(db("staff"), path))).val().response, review.response);
    await assertFails(update(ref(db("manager"), path), { ...review, description: "Changed original" }));
    await assertFails(update(ref(db("manager"), path), { ...review, responseBy: "dev", responseName: "Developer" }));
    await assertSucceeds(update(ref(db("dev"), path), { ...review, status: "Resolved", responseBy: "dev", responseName: "Developer" }));
    await assertFails(remove(ref(db("staff"), path)));
    await assertFails(remove(ref(db("manager"), path)));
  } finally { await env.cleanup(); }
});
