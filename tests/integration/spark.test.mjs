import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import * as sdk from "firebase/database";
import { mutateWorkspace, requireRole, THEMES, ROLES, text } from "../../functions/domain.mjs";
import { staffLeaderboard } from "../../functions/staff-metrics.mjs";
import { normalizeProfileIcon } from "../../functions/profile-icons.mjs";

// Exercise persistence after office hours; deadline behavior has dedicated policy tests.
function duringOfficeHours(state, action, data, user, now, id) {
  if (action !== "createTimer") return mutateWorkspace(state, action, data, user, now, id);
  const next = mutateWorkspace(state, action, data, user, Date.parse("2026-12-03T18:00:00Z"), id);
  Object.assign(next.timers[id], { createdAtMs: now, updatedAtMs: now, createdAt: new Date(now).toISOString(), closingDeadlineMs: now + 8 * 3600_000 });
  if (next.actionLog?.[id]) next.actionLog[id].atMs = now;
  return next;
}

test("Spark operations work without HTTP Functions and enforce roles", async () => {
  const env = await initializeTestEnvironment({ projectId: "demo-hc-spark-test", database: { host: "127.0.0.1", port: 9000, rules: await readFile(new URL("../../database.spark.rules.json", import.meta.url), "utf8") } });
  try {
    await env.withSecurityRulesDisabled(async context => sdk.set(sdk.ref(context.database()), {
      users: { staff: { name: "Staff", email: "staff@harpercollege.edu", active: true, role: "Regular", theme: "winter", avatar: "initials" }, manager: { name: "Manager", email: "manager@harpercollege.edu", active: true, role: "Manager" }, elevated: { name: "Elevated", active: true, role: "Elevated" }, disabled: { name: "Disabled", active: false, role: "Regular" } },
      workspace: { schemaVersion: 1, lastOperation: { id: "initial", actorUid: "bootstrap", kind: "migration", atMs: Date.now() } },
      settings: { displayTheme: "winter", untimedInstructors: ["Thoele", "Shryock"] }
    }));
    const db = env.authenticatedContext("staff").database();
    const context = vm.createContext({ crypto: webcrypto, console, Date, Set, Map, Object, structuredClone, setInterval() {} });
    const source = new vm.SourceTextModule(await readFile(new URL("../../assets/js/spark-api.js", import.meta.url), "utf8"), { context });
    const localAuth = { currentUser: { uid: "staff" } };
    let firebaseModule;
    const imports = {
      "./firebase.js": { auth: localAuth, db, connectionId: "spark-desk" },
      "../vendor/firebase-database.js": sdk,
      "../../functions/domain.mjs": { mutateWorkspace: duringOfficeHours, requireRole, THEMES, ROLES, text },
      "./staff-metrics.mjs": { staffLeaderboard },
      "./profile-icons.mjs": { normalizeProfileIcon }
    };
    await source.link(name => { const values = imports[name]; const module = new vm.SyntheticModule(Object.keys(values), function () { for (const [key, value] of Object.entries(values)) this.setExport(key, value); }, { context }); if (name === "./firebase.js") firebaseModule = module; return module; });
    await source.evaluate();
    const action = source.namespace.sparkAction;
    await action("claimSeat", { lab: "C", seat: "C1" });
    const created = await action("createTimer", { lab: "C", seat: "C1", student: "Test", test: "Thoele", requestedSeconds: 120, ads: true });
    assert.ok(created.id);
    await source.namespace.flushPending();
    await Promise.all([action("addFive", { id: created.id }), action("addFive", { id: created.id })]);
    const timer = (await sdk.get(sdk.ref(db, "workspace/seats/C1/timer"))).val();
    assert.equal(timer.pausedRemaining, 720);
    assert.equal(timer.flag, "ADS");
    assert.equal((await action("getStaffMetrics")).rows[0].total, 1);
    await action("claimSeat", { lab: "C", seat: "C2" });
    const managerDb = env.authenticatedContext("manager").database();
    const stolen = structuredClone((await sdk.get(sdk.ref(db, "workspace"))).val());
    stolen.lastOperation = { id: webcrypto.randomUUID(), actorUid: "manager", kind: "claimSeat", atMs: Date.now() };
    stolen.seats.C2.claim.ownerUid = "manager";
    stolen.seats.C2.claim.connectionId = "other-desk";
    stolen.seats.C2.claim.name = "Manager";
    await assertFails(sdk.set(sdk.ref(managerDb, "workspace"), stolen));
    await action("releaseSeat", { lab: "C", seat: "C2" });
    const session = await action("createSession", { lab: "C", seat: "C3", student: "Session", testType: "Untimed", instructorLastName: "Thoele", status: "Reserved", ads: true });
    let record = (await sdk.get(sdk.ref(db, "workspace/seats/C3/session"))).val();
    assert.equal(record.flag, "ADS");
    await action("editSession", { id: session.id, revision: record.revision, lab: "C", seat: "C4", student: "Session", testType: "Untimed", instructorLastName: "Thoele", status: "Reserved", ads: false });
    assert.equal((await sdk.get(sdk.ref(db, "workspace/seats/C3"))).exists(), false);
    record = (await sdk.get(sdk.ref(db, "workspace/seats/C4/session"))).val();
    assert.equal(record.id, session.id);
    assert.equal(record.flag, "none");
    await action("checkInSession", { id: session.id });
    assert.equal((await sdk.get(sdk.ref(db, "workspace/seats/C4/session/status"))).val(), "Occupied");
    await action("deleteTimer", { id: created.id, revision: timer.revision });
    await source.namespace.flushPending();
    const history = (await sdk.get(sdk.ref(db, "history"))).val();
    assert.equal(Object.values(history)[0].id, created.id);
    const historyId = Object.keys(history)[0];
    await assertFails(sdk.remove(sdk.ref(db, `history/${historyId}`)));
    assert.equal((await action("getStaffMetrics")).rows[0].total, 2);
    const favorite = (await action('getStaffMetrics')).rows[0];
    assert.deepEqual(Array.from(favorite.favoriteSeats), ['C1', 'C4']);
    assert.equal(favorite.favoriteSeatCount, 1);
    const metrics = (await sdk.get(sdk.ref(db, 'staffCreations'))).val();
    assert.equal(Object.values(metrics).filter(item => item.countsAsSeatCheckIn).length, 2);
    await assertFails(sdk.set(sdk.ref(db, 'staffCreations/fake'), { actorUid: 'staff', actorName: 'Staff', actionType: 'createTimer', atMs: Date.now(), seat: 'C48', countsAsSeatCheckIn: true }));
    await action("savePreferences", { theme: "auto", avatar: "cat" });
    assert.equal((await sdk.get(sdk.ref(db, 'users/staff/snowfall'))).val(), 'normal');
    for (const snowfall of ['low', 'normal', 'very-high', 'high']) {
      await action('savePreferences', { theme: 'winter', avatar: 'cat', snowfall });
      assert.equal((await sdk.get(sdk.ref(db, 'users/staff/snowfall'))).val(), snowfall);
    }
    await action('savePreferences', { theme: 'winter', avatar: 'cat' });
    assert.equal((await sdk.get(sdk.ref(db, 'users/staff/snowfall'))).val(), 'high');
    await assert.rejects(action('savePreferences', { theme: 'winter', avatar: 'cat', snowfall: 'bad' }), /snowfall/);
    await assertFails(sdk.set(sdk.ref(db, 'users/staff/snowfall'), 'bad'));
    await assertFails(sdk.set(sdk.ref(db, 'users/manager/snowfall'), 'high'));
    assert.equal((await sdk.get(sdk.ref(db, "users/staff/motion"))).val(), 'system');
    await action('savePreferences', { theme: 'auto', avatar: 'cat', motion: 'reduced' });
    assert.equal((await sdk.get(sdk.ref(db, 'users/staff/motion'))).val(), 'reduced');
    await action('savePreferences', { theme: 'winter', avatar: 'cat' });
    assert.equal((await sdk.get(sdk.ref(db, 'users/staff/motion'))).val(), 'reduced');
    await assertFails(sdk.set(sdk.ref(db, 'users/staff/motion'), 'invalid'));
    await assertFails(sdk.set(sdk.ref(db, 'users/manager/motion'), 'reduced'));
    assert.equal((await sdk.get(sdk.ref(db, 'users/staff/seatStyle'))).val(), 'standard');
    await action('savePreferences', { theme: 'auto', avatar: 'cat', seatStyle: 'tinted' });
    await action('savePreferences', { theme: 'winter', avatar: 'cat' });
    assert.equal((await sdk.get(sdk.ref(db, 'users/staff/seatStyle'))).val(), 'tinted');
    await assertFails(sdk.set(sdk.ref(db, 'users/staff/seatStyle'), 'invalid'));
    await assertFails(sdk.set(sdk.ref(db, 'users/manager/seatStyle'), 'tinted'));
    assert.equal((await sdk.get(sdk.ref(db, "users/staff/avatar"))).val(), "cat");
    for (const avatar of ["clipboard", "checklist", "calculator", "graduation", "timer", "alarm", "workstation", "notebook", "study", "pencil", "security", "team"]) {
      await action("savePreferences", { theme: "auto", avatar });
      assert.equal((await sdk.get(sdk.ref(db, "users/staff/avatar"))).val(), avatar);
    }
    await assertFails(sdk.update(sdk.ref(db, "users/staff"), { role: "Developer" }));
    await assertFails(sdk.get(sdk.ref(db, "actionLog")));
    await assert.rejects(action("createUser", { name: "No" }), /Firebase Console/);
    await assert.rejects(action("saveAnnouncement", { text: "No" }), /role does not allow/);
    await assert.rejects(action('restoreBackup', { backup: {} }), /role does not allow/);
    await assert.rejects(action('clearSessions', { entries: [] }), /role does not allow/);
    await assertFails(sdk.get(sdk.ref(env.authenticatedContext("disabled").database(), "workspace")));
    await assertFails(sdk.get(sdk.ref(env.unauthenticatedContext().database(), "workspace")));
    await source.namespace.flushPending();
    localAuth.currentUser.uid = "manager"; firebaseModule.setExport("db", managerDb);
    await action("saveDisplaySettings", { theme: "auto", untimedInstructors: "Thoele\nShryock" });
    await source.namespace.flushPending();
    assert.equal((await sdk.get(sdk.ref(managerDb, "settings/displayTheme"))).val(), "auto");
    const recoverable = await action('createTimer', { lab: 'C', seat: 'C47', student: 'Recovery', test: 'Thoele', requestedSeconds: 300 });
    const original = (await sdk.get(sdk.ref(managerDb, 'workspace/seats/C47/timer'))).val();
    const backup = { format: 'harper-dashboard-recovery', schemaVersion: 1, exportedAtMs: Date.now(), entries: [{ kind: 'timer', sourceSeat: 'C47', record: original }] };
    await action('clearTimers', { entries: [{ id: recoverable.id, revision: original.revision }] });
    await action('restoreBackup', { backup });
    const restored = (await sdk.get(sdk.ref(managerDb, 'workspace/seats/C47/timer'))).val();
    assert.equal(restored.pausedRemaining, original.pausedRemaining);
    assert.equal(restored.closingDeadlineMs, original.closingDeadlineMs);
    await assert.rejects(action('restoreBackup', { backup }), /occupied/);
    await env.withSecurityRulesDisabled(async context => sdk.update(sdk.ref(context.database(), 'workspace/seats/C47/timer'), { endAt: 'bad', paused: false }));
    await action('deleteTimer', { id: restored.id, revision: restored.revision });
    assert.equal((await sdk.get(sdk.ref(managerDb, 'workspace/seats/C47/timer'))).exists(), false);
    await source.namespace.flushPending();
    const elevatedDb = env.authenticatedContext("elevated").database();
    localAuth.currentUser.uid = "elevated"; firebaseModule.setExport("db", elevatedDb);
    await action("deleteHistory", { id: historyId });
    await source.namespace.flushPending();
    assert.equal((await sdk.get(sdk.ref(elevatedDb, `history/${historyId}`))).exists(), false);
    const audit = Object.values((await sdk.get(sdk.ref(managerDb, "actionLog"))).val());
    assert.ok(audit.some(item => item.actionType === "deleteHistory" && item.actorUid === "elevated"));
    assert.ok(audit.some(item => item.actionType === "saveDisplaySettings" && item.actorUid === "manager"));
  } finally { await env.cleanup(); }
});
