import { getEditDeadlineMs, getFiveMinuteUpdate, getNewTimerTiming, getRemainingSeconds, getResumeEndMs } from "./timer-policy.mjs";
import { previewBackup, restoredRecord, timerIssue } from './recovery.mjs';

export const ROLES = ["Regular", "Elevated", "Manager", "Developer"];
export const TEST_TYPES = ["CNA", "GED", "TEAS", "CLEP", "Placement", "HonorLock", "Blackboard", "Untimed", "Other"];
export const THEMES = ["auto", "default", "winter", "spring", "summer", "fall"];
export const CLAIM_TTL_MS = 90_000;

export function sessionSupportsAds(testType) {
  return TEST_TYPES.includes(testType) && !["CLEP", "TEAS", "CNA", "GED"].includes(testType);
}

export class DomainError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export function requireRole(actor, minimum = "Regular") {
  if (!actor?.active || !ROLES.includes(actor.role)) throw new DomainError("Your dashboard access is unavailable.", 403);
  if (ROLES.indexOf(actor.role) < ROLES.indexOf(minimum)) throw new DomainError("Your role does not allow this action.", 403);
}

export function text(value, name, max = 64, required = true) {
  const result = String(value ?? "").trim();
  if ((required && !result) || result.length > max) throw new DomainError(`${name} is required and must be ${max} characters or fewer.`);
  return result;
}

export function normalizeSeat(lab, value) {
  if (!["B", "C"].includes(lab)) throw new DomainError("Select a valid lab.");
  const match = String(value ?? "").trim().toUpperCase().replace(/\s+/g, "").match(/^([BC])?(\d{1,2})$/);
  if (!match || (match[1] && match[1] !== lab)) throw new DomainError("The seat must belong to the selected lab.");
  const number = Number(match[2]);
  if (number < 1 || number > (lab === "C" ? 48 : 31)) throw new DomainError("That seat does not exist in this lab.");
  return `${lab}${number}`;
}

export function assertAccountPermission(actor, target, protectedUid, requestedRole) {
  requireRole(actor, "Manager");
  if (target?.uid === protectedUid) throw new DomainError("The protected Developer account cannot be changed here.", 403);
  if ((target?.role === "Developer" || requestedRole === "Developer") && actor.role !== "Developer") {
    throw new DomainError("Only a Developer can manage Developer accounts.", 403);
  }
  if (requestedRole && !ROLES.includes(requestedRole)) throw new DomainError("Choose a valid role.");
}

function entry(state, kind, id) {
  const collection = kind === "timer" ? "timers" : kind === "seatStatus" ? "seatStatuses" : null;
  if (!collection || !state[collection]?.[id]) throw new DomainError("This entry is no longer available. Refresh and try again.", 409);
  return { record: state[collection][id], collection };
}

function verifyRevision(record, revision) {
  if (revision != null && Number(revision) !== (record.revision || 0)) {
    throw new DomainError("This entry changed on another workstation. Reopen it before continuing.", 409);
  }
}

function occupant(state, seat, excludeId) {
  for (const collection of ["timers", "seatStatuses"]) {
    for (const item of Object.values(state[collection] || {})) {
      if (item.id !== excludeId && item.seat === seat) return { ...item, kind: collection === "timers" ? "timer" : "seatStatus" };
    }
  }
  return null;
}

function verifyClaim(state, seat, actor, data, now) {
  const claim = state.seatClaims?.[seat];
  if (claim && claim.expiresAtMs > now && (claim.ownerUid !== actor.uid || claim.connectionId !== data.connectionId)) {
    throw new DomainError(`${seat} is being assigned by ${claim.name}. Choose another seat or wait for them to finish.`, 409);
  }
}

function archive(state, record, kind, actor, now, key) {
  if (kind === "timer" || record.status === "Occupied" || record.student) {
    state.history ||= {};
    state.history[key] = { ...record, type: kind, removedAtMs: now, removedAt: new Date(now).toISOString(), removedBy: actor.uid, removedByName: actor.name };
  }
}

function touch(record, actor, now) {
  record.revision = (record.revision || 0) + 1;
  record.updatedAtMs = now;
  record.updatedBy = actor.uid;
}

function sessionFields(state, data) {
  if (!TEST_TYPES.includes(data.testType)) throw new DomainError("Choose a valid test type.");
  if (!["Occupied", "Reserved"].includes(data.status)) throw new DomainError("Choose Occupied or Reserved.");
  let instructorLastName = "";
  if (data.testType === "Untimed") {
    const allowed = state.settings?.untimedInstructors || ["Thoele", "Shryock"];
    instructorLastName = allowed.find(name => name.toLowerCase() === String(data.instructorLastName || "").toLowerCase());
    if (!instructorLastName) throw new DomainError("Select an instructor for this untimed session.");
  }
  return { testType: data.testType, status: data.status, instructorLastName,
    calculatorBorrowed: ["Placement", "Untimed"].includes(data.testType) && Boolean(data.calculatorBorrowed) };
}

// All related seat, timer, claim and history changes commit in the same database transaction.
export function mutateWorkspace(state, action, data, actor, now, operationId) {
  requireRole(actor);
  state ||= {};
  const previousSeat = state.timers?.[data.id]?.seat || state.seatStatuses?.[data.id]?.seat;
  let countsAsSeatCheckIn = false;
  state.timers ||= {};
  state.seatStatuses ||= {};
  state.seatClaims ||= {};
  const historyKey = id => `${operationId}-${id}`;

  if (action === "claimSeat") {
    const seat = normalizeSeat(data.lab, data.seat);
    text(data.connectionId, "Workstation connection", 128);
    if (occupant(state, seat)) throw new DomainError(`${seat} is already in use.`, 409);
    verifyClaim(state, seat, actor, data, now);
    state.seatClaims[seat] = { seat, ownerUid: actor.uid, name: actor.name, connectionId: data.connectionId, expiresAtMs: now + CLAIM_TTL_MS };
  } else if (action === "releaseSeat") {
    const seat = normalizeSeat(data.lab, data.seat);
    const claim = state.seatClaims[seat];
    if (claim?.ownerUid === actor.uid && claim.connectionId === data.connectionId) delete state.seatClaims[seat];
  } else if (["createTimer", "createSession", "editTimer", "editSession"].includes(action)) {
    const kind = action.endsWith("Timer") ? "timer" : "seatStatus";
    const collection = kind === "timer" ? "timers" : "seatStatuses";
    const editing = action.startsWith("edit");
    const previous = editing ? entry(state, kind, data.id).record : null;
    if (previous) verifyRevision(previous, data.revision);
    const lab = data.lab;
    const seat = normalizeSeat(lab, data.seat);
    const student = text(data.student, "Student first name", 64, kind === "timer");
    verifyClaim(state, seat, actor, data, now);
    const occupied = occupant(state, seat, previous?.id);
    if (occupied) {
      const replace = data.replace;
      if (editing || !replace || occupied.id !== replace.id || occupied.kind !== replace.kind) {
        throw new DomainError(`${seat} is already assigned to ${occupied.student || occupied.testType}.`, 409);
      }
      verifyRevision(occupied, replace.revision);
      archive(state, occupied, occupied.kind, actor, now, historyKey(occupied.id));
      delete state[occupied.kind === "timer" ? "timers" : "seatStatuses"][occupied.id];
    } else if (data.replace) {
      throw new DomainError("The entry you wanted to replace changed. Check the seat again.", 409);
    }
    const id = previous?.id || operationId;
    const record = previous ? { ...previous } : { id, flag: "none", createdAtMs: now, createdAt: new Date(now).toISOString(), createdBy: actor.uid, createdByName: actor.name };
    Object.assign(record, { lab, seat, student });
    if (data.ads != null) {
      if (typeof data.ads !== "boolean") throw new DomainError("ADS must be Yes or No.");
      if (data.ads) record.flag = "ADS";
      else if (record.flag === "ADS") record.flag = "none";
    }
    if (kind === "timer") {
      record.test = text(data.test, "Instructor", 64);
      record.calculatorBorrowed = Boolean(data.calculatorBorrowed);
      if (previous && !previous.paused) throw new DomainError("Pause this timer before editing it.", 409);
      const timeChanged = !previous || data.changeDuration === true;
      if (timeChanged) {
        const seconds = Number(data.requestedSeconds);
        if (!Number.isSafeInteger(seconds) || seconds <= 0 || seconds > 86_400) throw new DomainError("Enter a duration between one second and 24 hours.");
        const timing = previous ? { remainingSeconds: seconds, closingDeadlineMs: getEditDeadlineMs(previous, seconds, now) } : getNewTimerTiming(seconds, now);
        if (timing.remainingSeconds <= 0) throw new DomainError("Closing time has passed. A new timer cannot be started today.");
        Object.assign(record, { durationSeconds: timing.remainingSeconds, pausedRemaining: timing.remainingSeconds, closingDeadlineMs: timing.closingDeadlineMs,
          paused: true, endAt: null, alarmDismissed: false, alarmGeneration: (record.alarmGeneration || 0) + 1 });
      }
    } else Object.assign(record, sessionFields(state, data));
    countsAsSeatCheckIn = !editing && (kind === 'timer' || record.status === 'Occupied');
    if (countsAsSeatCheckIn) record.checkedInAtMs = now;
    if (kind === 'seatStatus') record.seatCheckInRecorded = previous?.seatCheckInRecorded === true || previous?.status === 'Occupied' || countsAsSeatCheckIn;
    touch(record, actor, now);
    state[collection][id] = record;
    delete state.seatClaims[seat];
  } else if (["deleteTimer", "deleteSession"].includes(action)) {
    const kind = action === "deleteTimer" ? "timer" : "seatStatus";
    const { record, collection } = entry(state, kind, data.id);
    verifyRevision(record, data.revision);
    archive(state, record, kind, actor, now, historyKey(record.id));
    delete state[collection][data.id];
  } else if (action === 'restoreBackup') {
    requireRole(actor, 'Manager');
    const seats = {};
    for (const item of Object.values(state.timers)) (seats[item.seat] ||= {}).timer = item;
    for (const item of Object.values(state.seatStatuses)) (seats[item.seat] ||= {}).session = item;
    for (const [seat, claim] of Object.entries(state.seatClaims)) if (claim.expiresAtMs > now) (seats[seat] ||= {}).claim = claim;
    const rows = previewBackup(data.backup, seats);
    if (!rows.length || rows.some(row => row.issue || row.conflict)) throw new DomainError('Backup changed or a seat is now occupied. Validate again before restoring.', 409);
    for (const row of rows) state[row.kind === 'timer' ? 'timers' : 'seatStatuses'][row.record.id] = restoredRecord(row.record, actor, now);
  } else if (action === "clearTimers" || action === 'clearSessions') {
    if (action === 'clearSessions') requireRole(actor, 'Manager');
    const collection = action === 'clearTimers' ? 'timers' : 'seatStatuses';
    if (!Array.isArray(data.entries)) throw new DomainError("Choose the timers to clear.");
    for (const item of data.entries) {
      const record = state[collection][item.id];
      if (!record) continue;
      verifyRevision(record, item.revision);
      archive(state, record, collection === 'timers' ? 'timer' : 'seatStatus', actor, now, historyKey(record.id));
      delete state[collection][item.id];
    }
  } else if (["toggleTimer", "addFive", "dismissAlarm"].includes(action)) {
    const record = entry(state, "timer", data.id).record;
    if (action === 'dismissAlarm' && data.alarmGeneration != null && data.alarmGeneration !== (record.alarmGeneration || 0)) return state;
    if (timerIssue(record)) throw new DomainError('This timer is invalid. Clear it individually or use Recovery.');
    if (action === "toggleTimer") {
      if (record.paused) {
        const endAt = getResumeEndMs(record, now);
        if (endAt == null) throw new DomainError("This timer has reached closing time. Use +5 or Edit to extend it.");
        Object.assign(record, { paused: false, endAt, pausedRemaining: null, alarmDismissed: false, alarmGeneration: (record.alarmGeneration || 0) + 1 });
      } else Object.assign(record, { paused: true, pausedRemaining: getRemainingSeconds(record, now) });
    } else if (action === "addFive") {
      Object.assign(record, getFiveMinuteUpdate(record, now), { alarmGeneration: (record.alarmGeneration || 0) + 1 });
    } else {
      if (data.alarmGeneration != null && data.alarmGeneration !== (record.alarmGeneration || 0)) return state;
      if (record.paused || getRemainingSeconds(record, now) > 0) return state;
      record.alarmDismissed = true;
    }
    touch(record, actor, now);
  } else if (action === "checkInSession") {
    const record = entry(state, "seatStatus", data.id).record;
    if (record.status !== "Reserved") throw new DomainError("This session is already checked in.", 409);
    countsAsSeatCheckIn = record.seatCheckInRecorded !== true;
    if (countsAsSeatCheckIn) record.checkedInAtMs = now;
    record.seatCheckInRecorded = true;
    record.status = "Occupied";
    touch(record, actor, now);
  } else if (action === "setFlag") {
    if (!["none", "ADS", "Misconduct", "Broken"].includes(data.flag)) throw new DomainError("Choose a valid flag.");
    const record = entry(state, data.kind, data.id).record;
    record.flag = data.flag;
    touch(record, actor, now);
  } else if (action === "deleteHistory") {
    requireRole(actor, "Elevated");
    if (state.history) delete state.history[data.id];
  } else if (action === "saveAnnouncement") {
    requireRole(actor, "Elevated");
    state.announcements ||= {};
    const expiresAtMs = data.expiresAtMs == null ? null : Number(data.expiresAtMs);
    if (expiresAtMs != null && (!Number.isFinite(expiresAtMs) || expiresAtMs <= now)) throw new DomainError("Choose a future expiration or leave it blank.");
    for (const [id, item] of Object.entries(state.announcements)) if (item.expiresAtMs && item.expiresAtMs <= now) delete state.announcements[id];
    if (data.id && !state.announcements[data.id]) throw new DomainError("This announcement is no longer available.", 409);
    if (!data.id && Object.keys(state.announcements).length >= 2) throw new DomainError("Only two active announcements are allowed.");
    const id = data.id || operationId;
    state.announcements[id] = { ...(state.announcements[id] || {}), id, text: text(data.text, "Announcement", 4000),
      priority: ["info", "warning", "danger"].includes(data.priority) ? data.priority : "info", expiresAtMs, updatedAtMs: now };
  } else if (action === "deleteAnnouncement") {
    requireRole(actor, "Elevated");
    if (state.announcements) delete state.announcements[data.id];
  } else throw new DomainError("Unknown dashboard action.");
  if (!["claimSeat", "releaseSeat", "saveAnnouncement", "deleteAnnouncement"].includes(action)) {
    const labels = {
      createTimer: "Timer added", createSession: "Session added", editTimer: "Timer edited", editSession: "Session edited",
      toggleTimer: "Timer start/pause", addFive: "Five minutes added", dismissAlarm: "Alarm dismissed",
      deleteTimer: "Timer cleared", deleteSession: "Session cleared", clearTimers: "Timers cleared",
      clearSessions: 'Sessions cleared', restoreBackup: 'Backup restored',
      checkInSession: "Reserved session checked in", setFlag: "Seat flag changed", deleteHistory: "History removed",
      saveAnnouncement: "Announcement saved", deleteAnnouncement: "Announcement removed"
    };
    const id = data.id || operationId;
    const record = state.timers[id] || state.seatStatuses[id];
    state.actionLog ||= {};
    state.actionLog[operationId] = {
      actorUid: actor.uid, actorName: actor.name, action: action === "toggleTimer" ? (record.paused ? "Timer paused" : "Timer started") : labels[action] || action,
      actionType: action, target: id, atMs: now,
      ...(['createTimer', 'createSession', 'checkInSession'].includes(action) ? {
        seat: record.seat,
        countsAsSeatCheckIn
      } : {}),
      detail: record?.seat || previousSeat || data.seat || (action === "clearTimers" ? `${data.entries.length} timers` : ""),
      countsAsStudentEntry: action === "createTimer" || action === "createSession"
    };
  }
  return state;
}
