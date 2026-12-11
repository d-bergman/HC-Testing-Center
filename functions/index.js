import { randomBytes, randomUUID } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase } from "firebase-admin/database";
import { onRequest } from "firebase-functions/v2/https";
import { assertAccountPermission, DomainError, mutateWorkspace, requireRole, ROLES, text, THEMES } from "./domain.mjs";
import { staffLeaderboard } from "./staff-metrics.mjs";
import { DEFAULT_PROFILE_ICON, normalizeProfileIcon } from "./profile-icons.mjs";

const emulator = process.env.FUNCTIONS_EMULATOR === "true";
const projectId = process.env.GCLOUD_PROJECT || "hc-testing-center";
initializeApp({ projectId, databaseURL: `https://${projectId}-default-rtdb.firebaseio.com` });
const db = getDatabase();
const auth = getAuth();
const protectedUid = process.env.PROTECTED_DEVELOPER_UID || (emulator ? "developer-darren" : "");

async function logAction(actor, action, target, detail = "") {
  await db.ref("actionLog").push({ actorUid: actor.uid, actorName: actor.name, action, target, detail, atMs: Date.now() });
}

async function actorFor(request) {
  const match = request.headers.authorization?.match(/^Bearer (.+)$/);
  if (!match) throw new DomainError("Please sign in to continue.", 401);
  let decoded;
  try { decoded = await auth.verifyIdToken(match[1], true); }
  catch { throw new DomainError("Your login has expired. Sign in again.", 401); }
  const snapshot = await db.ref(`users/${decoded.uid}`).get();
  const profile = snapshot.val();
  const actor = { ...profile, uid: decoded.uid, role: decoded.uid === protectedUid ? "Developer" : profile?.role };
  requireRole(actor);
  return actor;
}

async function targetFor(actor, uid, requestedRole) {
  if (!protectedUid) throw new DomainError("Configure the protected Developer UID before managing accounts.", 503);
  const target = (await db.ref(`users/${uid}`).get()).val();
  if (!target) throw new DomainError("This employee account is no longer available.", 404);
  assertAccountPermission(actor, { ...target, uid }, protectedUid, requestedRole);
  return { ...target, uid };
}

async function administrativeAction(action, data, actor) {
  requireRole(actor, "Manager");
  if (action === "listUsers") {
    const users = (await db.ref("users").get()).val() || {};
    return { users: Object.entries(users).map(([uid, value]) => ({ ...value, uid, protected: uid === protectedUid })) };
  }
  if (action === "createUser") {
    if (!ROLES.includes(data.role)) throw new DomainError("Choose a valid role.");
    const name = text(data.name, "Name", 64);
    const email = text(data.email, "Email", 254).toLowerCase();
    if (!/^[^\s@]+@harpercollege\.edu$/.test(email)) throw new DomainError("Enter a Harper College email address.");
    assertAccountPermission(actor, null, protectedUid, data.role);
    const password = data.password ? text(data.password, "Temporary password", 128) : randomBytes(24).toString("base64url");
    if (password.length < 12) throw new DomainError("Use a temporary password of at least 12 characters.");
    const user = await auth.createUser({ email, password, displayName: name });
    try {
      await db.ref(`users/${user.uid}`).set({ uid: user.uid, name, email, role: data.role, active: true, theme: "default", avatar: DEFAULT_PROFILE_ICON, createdAtMs: Date.now() });
    } catch (error) {
      await auth.deleteUser(user.uid);
      throw error;
    }
    await logAction(actor, "Employee added", user.uid, `${name} (${data.role})`);
    return { uid: user.uid };
  }
  if (action === "saveDisplaySettings") {
    if (!THEMES.includes(data.theme)) throw new DomainError("Choose a valid theme.");
    const instructors = String(data.untimedInstructors || "").split(/[,\n]/).map(value => value.trim()).filter(Boolean);
    if (!instructors.length || instructors.length > 100 || instructors.some(value => value.length > 64)) throw new DomainError("Enter one to 100 instructor last names.");
    await db.ref("settings").update({ displayTheme: data.theme, untimedInstructors: [...new Set(instructors)] });
    await logAction(actor, "Display settings changed", "settings", data.theme);
    return {};
  }
  const target = await targetFor(actor, text(data.uid, "Employee", 128), data.role);
  if (action === "setUserRole") {
    if (!ROLES.includes(data.role)) throw new DomainError("Choose a valid role.");
    if (target.uid === actor.uid) throw new DomainError("You cannot change your own role here.");
    await db.ref(`users/${target.uid}/role`).set(data.role);
    await logAction(actor, "Role changed", target.uid, `${target.name}: ${target.role} to ${data.role}`);
  } else if (action === "setUserActive") {
    if (target.uid === actor.uid) throw new DomainError("You cannot disable your own account.");
    const active = data.active === true;
    // Rules consult this flag immediately, including on already signed-in clients.
    await db.ref(`users/${target.uid}/active`).set(active);
    try { await auth.updateUser(target.uid, { disabled: !active }); }
    catch (error) { await db.ref(`users/${target.uid}/active`).set(target.active); throw error; }
    if (!active) await auth.revokeRefreshTokens(target.uid);
    await logAction(actor, active ? "Access reactivated" : "Access disabled", target.uid, target.name);
  } else if (action === "deleteUser") {
    if (target.uid === actor.uid) throw new DomainError("You cannot delete your own account.");
    if (data.confirmEmail !== target.email) throw new DomainError("Type the employee's email to confirm permanent deletion.");
    await db.ref(`users/${target.uid}/active`).set(false);
    await auth.deleteUser(target.uid);
    await db.ref(`users/${target.uid}`).remove();
    await logAction(actor, "Employee permanently deleted", target.uid, target.name);
  } else if (action === "changeUserPassword") {
    const password = text(data.password, "New password", 128);
    if (password.length < 12) throw new DomainError("Use a password of at least 12 characters.");
    await auth.updateUser(target.uid, { password });
    await auth.revokeRefreshTokens(target.uid);
    await logAction(actor, "Password replaced", target.uid, target.name);
  } else if (action === "resetUserPassword") {
    const host = process.env.FIREBASE_AUTH_EMULATOR_HOST;
    const endpoint = host ? `http://${host}/identitytoolkit.googleapis.com/v1/accounts:sendOobCode` : "https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode";
    const apiKey = process.env.FIREBASE_WEB_API_KEY || (emulator ? "demo-api-key" : "");
    if (!apiKey) throw new DomainError("Configure the Firebase web API key for reset emails.", 503);
    const response = await fetch(`${endpoint}?key=${encodeURIComponent(apiKey)}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestType: "PASSWORD_RESET", email: target.email }), signal: AbortSignal.timeout(15_000)
    });
    if (!response.ok) throw new DomainError("The password reset email could not be sent. Try again.", 502);
    await logAction(actor, "Password reset email requested", target.uid, target.name);
    let resetLink;
    if (emulator && host) {
      const codes = await fetch(`http://${host}/emulator/v1/projects/${projectId}/oobCodes`).then(result => result.json());
      resetLink = codes.oobCodes?.filter(code => code.email === target.email).at(-1)?.oobLink;
    }
    return { message: emulator ? "Local reset link generated. No email was sent." : "Password reset email sent.", ...(resetLink && { resetLink }) };
  } else throw new DomainError("Unknown account action.");
  return {};
}

const adminActions = new Set(["listUsers", "createUser", "setUserRole", "setUserActive", "deleteUser", "changeUserPassword", "resetUserPassword", "saveDisplaySettings"]);

export const dashboardApi = onRequest({
  region: "us-central1", maxInstances: 2, minInstances: 0, timeoutSeconds: 60,
  cors: emulator ? [/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/] : ["https://d-bergman.github.io", "https://hc-testing-center.web.app"]
}, async (request, response) => {
  response.set("Cache-Control", "no-store");
  if (request.method !== "POST") { response.status(405).json({ error: "Use POST." }); return; }
  try {
    const actor = await actorFor(request);
    const { action, data = {} } = request.body || {};
    if (action === "getActionLog") {
      requireRole(actor, "Manager");
      const search = String(data.search || "").trim().toLowerCase().slice(0, 256);
      const employee = String(data.employee || "").slice(0, 128);
      let cursor = data.cursor;
      if (cursor && (!Number.isFinite(cursor.atMs) || typeof cursor.id !== "string" || !/^[-_a-zA-Z0-9]{1,128}$/.test(cursor.id))) throw new DomainError("Invalid page cursor.");
      const matches = [];
      while (matches.length < 11) {
        let query = db.ref("actionLog").orderByChild("atMs");
        if (cursor) query = query.endAt(cursor.atMs, cursor.id);
        const snapshot = await query.limitToLast(101).get();
        const batch = [];
        snapshot.forEach(child => { batch.push({ ...child.val(), id: child.key }); });
        batch.reverse();
        const entries = batch.filter(item => !cursor || item.id !== cursor.id);
        for (const item of entries) {
          if ((!employee || item.actorUid === employee) && [item.actorName, item.action, item.detail, item.target].join(" ").toLowerCase().includes(search)) matches.push(item);
          if (matches.length === 11) break;
        }
        if (matches.length === 11 || batch.length < 101 || !entries.length) break;
        const last = entries.at(-1); cursor = { atMs: last.atMs, id: last.id };
      }
      const rows = matches.slice(0, 10), last = rows.at(-1);
      response.json({ rows, nextCursor: matches.length > 10 ? { atMs: last.atMs, id: last.id } : null }); return;
    }
    if (action === "getStaffMetrics") {
      const period = ["all", "today", "month"].includes(data.period) ? data.period : "all";
      const logs = (await db.ref("actionLog").get()).val();
      response.json({ rows: staffLeaderboard(logs, period), period }); return;
    }
    if (adminActions.has(action)) { response.json(await administrativeAction(action, data, actor)); return; }
    if (action === "savePreferences") {
      if (!THEMES.includes(data.theme)) throw new DomainError("Choose a valid theme.");
      const avatar = normalizeProfileIcon(data.avatar);
      const motion = (data.motion ?? actor.motion) === 'reduced' ? 'reduced' : 'system';
      const seatStyle = (data.seatStyle ?? actor.seatStyle) === 'tinted' ? 'tinted' : 'standard';
      const snowfall = data.snowfall ?? actor.snowfall ?? 'normal';
      if (!['low', 'normal', 'high', 'very-high'].includes(snowfall)) throw new DomainError('Choose a valid snowfall amount.');
      await db.ref(`users/${actor.uid}`).update({ theme: data.theme, avatar, motion, seatStyle, snowfall });
      response.json({}); return;
    }
    const operationId = randomUUID();
    const now = Date.now();
    let transactionError;
    const result = await db.ref().transaction(current => {
      transactionError = undefined;
      if (!current) return current;
      try {
        const profile = current.users?.[actor.uid];
        if (!profile?.active || !ROLES.includes(profile.role)) throw new DomainError("Your dashboard access is no longer active.", 403);
        const currentActor = { ...profile, uid: actor.uid };
        if (actor.uid === protectedUid) currentActor.role = "Developer";
        return mutateWorkspace(structuredClone(current), action, data, currentActor, now, operationId);
      } catch (error) {
        // Abort without throwing through the SDK's asynchronous transaction callback.
        transactionError = error;
        return undefined;
      }
    }, undefined, false);
    if (transactionError) throw transactionError;
    if (!result.committed || !result.snapshot.exists()) throw new DomainError("The change could not be saved. Try again.", 409);
    response.json({ ok: true, id: data.id || operationId });
  } catch (error) {
    const known = error instanceof DomainError;
    if (!known) console.error("Dashboard request failed", { code: error.code, message: error.message });
    const message = known ? error.message : error.code === "auth/email-already-exists" ? "An account with that email already exists." : "The change could not be saved. Try again.";
    response.status(known ? error.status : 500).json({ error: message });
  }
});
