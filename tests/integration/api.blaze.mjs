// Archived Functions-path regression suite; use the preserved Blaze emulator config.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.FIREBASE_DATABASE_EMULATOR_HOST = "127.0.0.1:9000";
const require = createRequire(new URL("../../functions/package.json", import.meta.url));
const { initializeApp, deleteApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getDatabase } = require("firebase-admin/database");

test("local API checks roles and serializes competing seat and timer updates", async () => {
  const projectId = "demo-hc-testing-center";
  const app = initializeApp({ projectId, databaseURL: `https://${projectId}-default-rtdb.firebaseio.com` }, `test-${randomUUID()}`);
  const auth = getAuth(app), db = getDatabase(app);
  const uid = `integration-${randomUUID()}`, email = `${uid}@harpercollege.edu`, password = randomUUID();
  const ownIds = new Set(); let claimedSeat;
  try {
    await auth.createUser({ uid, email, password });
    await db.ref(`users/${uid}`).set({ name: "Integration Test", email, role: "Regular", active: true });
    const signedIn = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true })
    }).then(response => response.json());
    assert.ok(signedIn.idToken);
    const call = async (action, data = {}) => {
      const response = await fetch(`http://127.0.0.1:5001/${projectId}/us-central1/dashboardApi`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${signedIn.idToken}` },
        body: JSON.stringify({ action, data }), signal: AbortSignal.timeout(20_000)
      });
      return { status: response.status, body: await response.json() };
    };
    assert.equal((await call("listUsers")).status, 403);
    assert.equal((await call("getActionLog")).status, 403);
    assert.equal((await call("getStaffMetrics")).status, 200);
    await db.ref(`users/${uid}/role`).set("Manager");
    assert.equal((await call("listUsers")).status, 200);
    for (let i = 0; i < 23; i++) await db.ref(`actionLog/${uid}-${String(i).padStart(2, "0")}`).set({ actorUid: uid, actorName: "Pagination Test", action: "Test", detail: uid, atMs: Date.now() });
    const pageOne = await call("getActionLog", { employee: uid });
    assert.equal(pageOne.body.rows.length, 10);
    const pageTwo = await call("getActionLog", { employee: uid, cursor: pageOne.body.nextCursor });
    assert.equal(pageTwo.body.rows.length, 10);
    const pageThree = await call("getActionLog", { employee: uid, cursor: pageTwo.body.nextCursor });
    assert.equal(pageThree.body.rows.length, 3);
    assert.equal(pageThree.body.nextCursor, null);
    assert.equal(new Set([...pageOne.body.rows, ...pageTwo.body.rows, ...pageThree.body.rows].map(item => item.id)).size, 23);
    assert.equal((await call("getActionLog", { search: uid })).body.rows.length, 10);
    assert.equal((await call("createUser", { name: "Invalid", email: "invalid-test@harpercollege.edu" })).status, 400);
    assert.equal((await call("setUserRole", { uid: "developer-darren", role: "Regular" })).status, 403);
    await db.ref(`users/${uid}/role`).set("Regular");
    // Claim an available seat before creating test data; never overwrite review entries.
    for (let number = 48; number >= 1; number--) {
      const seat = `C${number}`;
      const result = await call("claimSeat", { lab: "C", seat, connectionId: uid });
      if (result.status === 200) { claimedSeat = seat; break; }
    }
    assert.ok(claimedSeat, "A free demo seat is needed for this test.");
    const conflict = await call("claimSeat", { lab: "C", seat: claimedSeat, connectionId: `${uid}-other` });
    assert.equal(conflict.status, 409);
    const created = await call("createTimer", { lab: "C", seat: claimedSeat, connectionId: uid, student: "Integration Test", test: "Test", requestedSeconds: 120 });
    assert.equal(created.status, 200, JSON.stringify(created.body));
    const id = created.body.id; ownIds.add(id);
    const before = (await db.ref(`timers/${id}`).get()).val();
    const updates = await Promise.all([call("addFive", { id }), call("addFive", { id })]);
    assert.deepEqual(updates.map(value => value.status), [200, 200]);
    const after = (await db.ref(`timers/${id}`).get()).val();
    assert.equal(after.pausedRemaining - before.pausedRemaining, 600);
    await db.ref(`users/${uid}/active`).set(false);
    assert.equal((await call("addFive", { id })).status, 403);
  } finally {
    const logs = (await db.ref("actionLog").get()).val() || {};
    for (const [id, item] of Object.entries(logs)) if (item.actorUid === uid) await db.ref(`actionLog/${id}`).remove();
    for (const id of ownIds) await db.ref(`timers/${id}`).remove();
    if (claimedSeat) {
      await db.ref(`seatClaims/${claimedSeat}`).transaction(claim => claim?.ownerUid === uid ? null : undefined);
    }
    await db.ref(`users/${uid}`).remove();
    await auth.deleteUser(uid).catch(() => {});
    await deleteApp(app);
  }
});
