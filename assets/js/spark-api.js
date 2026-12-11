import { auth, db, connectionId } from "./firebase.js";
import { ref, get, set, remove, update, runTransaction, onDisconnect, serverTimestamp, query, orderByChild, limitToLast, endAt } from "../vendor/firebase-database.js";
import { mutateWorkspace, requireRole, THEMES, text } from "../../functions/domain.mjs";
import { staffLeaderboard } from "./staff-metrics.mjs";
import { normalizeProfileIcon } from "./profile-icons.mjs";
const disabledActions = new Set(["createUser", "setUserRole", "setUserActive", "deleteUser", "changeUserPassword", "resetUserPassword"]);
let flushTask = null;
let flushRequested = false;
async function actor() {
  if (!auth.currentUser) throw new Error("Please sign in to continue.");
  const profile = (await get(ref(db, `users/${auth.currentUser.uid}`))).val();
  const result = { ...profile, uid: auth.currentUser.uid };
  requireRole(result);
  return result;
}
export async function registerClaimDisconnect(seat) {
  return registerDisconnectFor(await actor());
}
async function registerDisconnectFor(user) {
  const connection = ref(db, `claimConnections/${connectionId}`);
  await onDisconnect(connection).remove();
  await set(connection, { uid: user.uid, atMs: serverTimestamp() });
}
export async function cancelClaimDisconnect() {
  const connection = ref(db, `claimConnections/${connectionId}`);
  await onDisconnect(connection).cancel(); await remove(connection);
}

async function saveWithAudit(writes, actionType, action, target, detail, user) {
  const id = crypto.randomUUID(), atMs = Date.now();
  await update(ref(db), {
    ...writes,
    [`workspace/outbox/${id}`]: { actorUid: user.uid, atMs, log: { actorUid: user.uid, actorName: user.name, actionType, action, target, detail, atMs, countsAsStudentEntry: false } },
    "workspace/lastOperation": { id, actorUid: user.uid, kind: actionType, atMs }
  });
  requestDelivery();
}

function requestDelivery() {
  // The committed outbox is durable; secondary delivery must not hold the UI open.
  void flushPending().catch(error => console.warn("History/activity delivery pending", error.message));
}

// The seat transaction retains history/audit deliveries until their atomic write succeeds.
export function flushPending() {
  flushRequested = true;
  if (!flushTask) flushTask = (async () => {
    do { flushRequested = false; await deliverPending(); }
    while (flushRequested && auth.currentUser);
  })().finally(() => { flushTask = null; });
  return flushTask;
}
async function deliverPending() {
  if (!auth.currentUser) return;
  {
    const user = await actor();
    const pending = (await get(ref(db, "workspace/outbox"))).val() || {};
    for (const [id, item] of Object.entries(pending)) {
      if (item.actorUid !== user.uid) continue;
      const writes = {};
      for (const [key, value] of Object.entries(item.history || {})) {
        if (!(await get(ref(db, `history/${key}`))).exists()) writes[`history/${key}`] = value;
      }
      if (item.log) {
        // Users cannot read the private Action Log; a public receipt makes retries idempotent.
        if (!(await get(ref(db, `activityReceipts/${id}`))).exists()) {
          writes[`actionLog/${id}`] = item.log;
          writes[`activityReceipts/${id}`] = { actorUid: user.uid, atMs: item.log.atMs };
          if (["createTimer", "createSession", "checkInSession"].includes(item.log.actionType)) writes[`staffCreations/${id}`] = {
            actorUid: user.uid, actorName: item.log.actorName, actionType: item.log.actionType, atMs: item.log.atMs,
            ...(item.log.seat ? { seat: item.log.seat, countsAsSeatCheckIn: item.log.countsAsSeatCheckIn === true } : {})
          };
        }
      }
      if (Object.keys(writes).length) await update(ref(db), writes);
      await runTransaction(ref(db, "workspace"), current => {
        if (!current?.outbox?.[id] || current.outbox[id].actorUid !== user.uid) return undefined;
        const next = structuredClone(current);
        delete next.outbox[id];
        next.lastOperation = { id: crypto.randomUUID(), actorUid: user.uid, kind: "flush", pendingId: id, atMs: Date.now() };
        return next;
      }, { applyLocally: false });
    }
  }
}

export async function sparkAction(action, input = {}) {
  const user = await actor(), data = { ...input, connectionId };
  if (disabledActions.has(action)) throw new Error("Employee account changes are temporarily managed in Firebase Console. No account was changed.");
  if (action === "listUsers") {
    requireRole(user, "Manager");
    const profiles = (await get(ref(db, "users"))).val() || {};
    return { users: Object.entries(profiles).map(([uid, profile]) => ({ ...profile, uid, protected: profile.email?.toLowerCase() === "bd13311@harpercollege.edu" })) };
  }
  if (action === "savePreferences") {
    if (!THEMES.includes(data.theme)) throw new Error("Choose a valid theme.");
    const avatar = normalizeProfileIcon(data.avatar);
    const motion = (data.motion ?? user.motion) === 'reduced' ? 'reduced' : 'system';
    const seatStyle = (data.seatStyle ?? user.seatStyle) === 'tinted' ? 'tinted' : 'standard';
    const snowfall = data.snowfall ?? user.snowfall ?? 'normal';
    if (!['low', 'normal', 'high', 'very-high'].includes(snowfall)) throw new Error('Choose a valid snowfall amount.');
    await update(ref(db, `users/${user.uid}`), { theme: data.theme, avatar, motion, seatStyle, snowfall }); return {};
  }
  if (action === "saveDisplaySettings") {
    requireRole(user, "Manager");
    if (!THEMES.includes(data.theme)) throw new Error("Choose a valid theme.");
    const names = [...new Set(String(data.untimedInstructors || "").split(/[,\n]/).map(value => value.trim()).filter(Boolean))];
    if (!names.length || names.length > 100 || names.some(value => value.length > 64)) throw new Error("Enter one to 100 instructor last names.");
    await saveWithAudit({ "settings/displayTheme": data.theme, "settings/untimedInstructors": names }, "saveDisplaySettings", "Display settings changed", "settings", data.theme, user); return {};
  }
  if (action === "getStaffMetrics") {
    const period = ["all", "today", "month"].includes(data.period) ? data.period : "all";
    return { rows: staffLeaderboard((await get(ref(db, "staffCreations"))).val(), period), period };
  }
  if (action === "getActionLog") {
    requireRole(user, "Manager");
    const search = String(data.search || "").trim().toLowerCase(), employee = data.employee || "";
    let cursor = data.cursor; const matches = [];
    while (matches.length < 11) {
      const constraints = [orderByChild("atMs")];
      if (cursor) constraints.push(endAt(cursor.atMs, cursor.id));
      constraints.push(limitToLast(101));
      const snapshot = await get(query(ref(db, "actionLog"), ...constraints)), batch = [];
      snapshot.forEach(child => { batch.push({ ...child.val(), id: child.key }); }); batch.reverse();
      const entries = batch.filter(item => !cursor || item.id !== cursor.id);
      for (const item of entries) {
        if ((!employee || item.actorUid === employee) && [item.actorName, item.action, item.detail, item.target].join(" ").toLowerCase().includes(search)) matches.push(item);
        if (matches.length === 11) break;
      }
      if (matches.length === 11 || batch.length < 101 || !entries.length) break;
      const last = entries.at(-1); cursor = { atMs: last.atMs, id: last.id };
    }
    const rows = matches.slice(0, 10), last = rows.at(-1);
    return { rows, nextCursor: matches.length > 10 ? { atMs: last.atMs, id: last.id } : null };
  }
  if (action === "deleteHistory") {
    requireRole(user, "Elevated");
    const id = text(data.id, "History record", 128);
    await saveWithAudit({ [`history/${id}`]: null }, "deleteHistory", "History removed", id, "", user); return {};
  }
  if (["saveAnnouncement", "deleteAnnouncement"].includes(action)) {
    requireRole(user, "Elevated");
    let failure;
    const id = data.id || crypto.randomUUID();
    const result = await runTransaction(ref(db, "announcements"), current => {
      try { return mutateWorkspace({ announcements: current || {} }, action, data, user, Date.now(), id).announcements || {}; }
      catch (error) { failure = error; return undefined; }
    }, { applyLocally: false });
    if (failure) throw failure;
    if (!result.committed) throw new Error("Announcement changed. Please retry.");
    return { id };
  }
  if (action === "claimSeat") await registerDisconnectFor(user);
  const id = crypto.randomUUID();
  const [settingsSnapshot, connectionsSnapshot] = await Promise.all([
    get(ref(db, "settings")), get(ref(db, "claimConnections"))
  ]);
  const settings = settingsSnapshot.val() || {}, connections = connectionsSnapshot.val() || {};
  let failure;
  const result = await runTransaction(ref(db, "workspace"), current => {
    if (!current) return current;
    failure = undefined;
    try {
      const state = { timers: {}, seatStatuses: {}, seatClaims: {}, settings };
      for (const [seat, value] of Object.entries(current.seats || {})) {
        if (value.timer) state.timers[value.timer.id] = value.timer;
        if (value.session) state.seatStatuses[value.session.id] = value.session;
        if (value.claim && connections[value.claim.connectionId]?.uid === value.claim.ownerUid) state.seatClaims[seat] = value.claim;
      }
      const atMs = Date.now(), next = mutateWorkspace(state, action, data, user, atMs, id);
      const seats = {};
      for (const timer of Object.values(next.timers)) (seats[timer.seat] ||= {}).timer = timer;
      for (const session of Object.values(next.seatStatuses)) (seats[session.seat] ||= {}).session = session;
      for (const [seat, claim] of Object.entries(next.seatClaims)) (seats[seat] ||= {}).claim = claim;
      const outbox = structuredClone(current.outbox || {});
      const log = next.actionLog?.[id];
      if (log || Object.keys(next.history || {}).length) {
        const history = Object.fromEntries(Object.entries(next.history || {}).map(([key, value]) => [key, { ...value, archiveOperationId: id }]));
        outbox[id] = { actorUid: user.uid, atMs, ...(log && { log }), ...(Object.keys(history).length && { history }) };
      }
      return { schemaVersion: 1, seats, outbox, lastOperation: { id, actorUid: user.uid, kind: action, atMs } };
    } catch (error) { failure = error; return undefined; }
  }, { applyLocally: false });
  if (failure) throw failure;
  if (!result.committed || !result.snapshot.val()?.schemaVersion) throw new Error("The seat change was not saved. Check the connection and retry.");
  // A committed seat action is not repeated if its audit/history delivery is delayed.
  if (!["claimSeat", "releaseSeat"].includes(action)) requestDelivery();
  return { ok: true, id: data.id || id };
}
setInterval(() => { if (auth.currentUser) flushPending().catch(() => {}); }, 15_000);
