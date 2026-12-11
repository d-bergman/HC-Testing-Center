import { state, readDemo, writeDemo, replaceDemo, demoProfile, REVIEWER_UID } from "./demo-store.mjs";
import { mutateWorkspace, THEMES } from "../../functions/domain.mjs";
import { staffLeaderboard } from "../js/staff-metrics.mjs";

export async function registerClaimDisconnect() {}
export async function cancelClaimDisconnect() {}
export async function flushPending() {}
export async function dashboardAction(action, input = {}) {
  if (["createUser", "setUserRole", "setUserActive", "deleteUser", "changeUserPassword", "resetUserPassword"].includes(action)) throw new Error("Employee account controls are disabled in the current Spark release and this demo.");
  if (action === "listUsers") return { users: Object.entries(state.users).map(([uid, profile]) => ({ ...profile, uid })) };
  if (action === "getStaffMetrics") return { rows: staffLeaderboard(state.staffCreations, input.period || "all") };
  if (action === "getActionLog") {
    const search = String(input.search || "").toLowerCase();
    const rows = Object.entries(state.actionLog).map(([id, item]) => ({ ...item, id })).filter(item => (!input.employee || item.actorUid === input.employee) && [item.actorName, item.action, item.detail].join(" ").toLowerCase().includes(search))
      .sort((a, b) => b.atMs - a.atMs || b.id.localeCompare(a.id)).filter(item => !input.cursor || item.atMs < input.cursor.atMs || (item.atMs === input.cursor.atMs && item.id < input.cursor.id));
    const page = rows.slice(0, 10), last = page.at(-1);
    return { rows: page, nextCursor: rows.length > 10 ? { atMs: last.atMs, id: last.id } : null };
  }
  if (action === "savePreferences") {
    if (!THEMES.includes(input.theme)) throw new Error("Choose a valid theme.");
    const profile = readDemo(`users/${REVIEWER_UID}`);
    const snowfall = input.snowfall ?? profile.snowfall ?? 'normal';
    if (!['low', 'normal', 'high', 'very-high'].includes(snowfall)) throw new Error('Choose a valid snowfall amount.');
    writeDemo(`users/${REVIEWER_UID}`, { ...profile, theme: input.theme, avatar: input.avatar || 'clipboard', motion: (input.motion ?? profile.motion) === 'reduced' ? 'reduced' : 'system', seatStyle: (input.seatStyle ?? profile.seatStyle) === 'tinted' ? 'tinted' : 'standard', snowfall }); return {};
  }
  if (action === "saveDisplaySettings") {
    const names = String(input.untimedInstructors || "").split(/[,\n]/).map(name => name.trim()).filter(Boolean);
    if (!THEMES.includes(input.theme) || !names.length || names.length > 100 || names.some(name => name.length > 64)) throw new Error("Choose a theme and valid instructor names.");
    writeDemo("settings", { displayTheme: input.theme, untimedInstructors: names }); return {};
  }
  const domain = { timers: {}, seatStatuses: {}, seatClaims: {}, history: structuredClone(state.history), actionLog: structuredClone(state.actionLog), settings: structuredClone(state.settings), announcements: structuredClone(state.announcements) };
  for (const [seat, item] of Object.entries(state.workspace.seats || {})) {
    if (item.timer) domain.timers[item.timer.id] = item.timer;
    if (item.session) domain.seatStatuses[item.session.id] = item.session;
    if (item.claim) domain.seatClaims[seat] = item.claim;
  }
  const id = crypto.randomUUID(), actualNow = Date.now();
  // Keep sample timer creation usable during an after-hours IT evaluation.
  const clock = action === "createTimer" ? Date.parse("2026-12-03T18:00:00Z") : actualNow;
  const next = mutateWorkspace(structuredClone(domain), action, { ...input, connectionId: "isolated-demo-window" }, { ...demoProfile }, clock, id);
  if (action === "createTimer") {
    const timer = next.timers[id]; timer.createdAtMs = actualNow; timer.createdAt = new Date(actualNow).toISOString(); timer.updatedAtMs = actualNow;
    timer.closingDeadlineMs += actualNow - clock;
    if (next.actionLog?.[id]) next.actionLog[id].atMs = actualNow;
  }
  const current = structuredClone(state), seats = {};
  for (const timer of Object.values(next.timers)) (seats[timer.seat] ||= {}).timer = timer;
  for (const session of Object.values(next.seatStatuses)) (seats[session.seat] ||= {}).session = session;
  for (const [seat, claim] of Object.entries(next.seatClaims)) (seats[seat] ||= {}).claim = claim;
  current.workspace.seats = seats; current.history = next.history; current.actionLog = next.actionLog; current.announcements = next.announcements;
  current.claimConnections["isolated-demo-window"] = { uid: REVIEWER_UID, atMs: actualNow };
  const log = next.actionLog[id];
  if (log && ["createTimer", "createSession", "checkInSession"].includes(log.actionType)) current.staffCreations[id] = { actorUid: log.actorUid, actorName: log.actorName, actionType: log.actionType, atMs: log.atMs, seat: log.seat, countsAsSeatCheckIn: log.countsAsSeatCheckIn === true };
  replaceDemo(current); return { ok: true, id: input.id || id };
}
export const sparkAction = dashboardAction;
