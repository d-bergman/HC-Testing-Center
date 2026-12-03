import { normalizeSeat, TEST_TYPES, THEMES } from "../functions/domain.mjs";

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  return value;
}
export function migrationSourceUnchanged(before, current) {
  return ["timers", "seatStatuses", "actionLog", "staffCreations", "settings", "announcements", "users"].every(key =>
    JSON.stringify(canonical(before[key] || {})) === JSON.stringify(canonical(current[key] || {})));
}

export function planSparkMigration(before, now = Date.now()) {
  if (before.workspace != null) throw new Error("A workspace already exists. Verify it rather than overwriting it.");
  const seats = {}, staffCreations = { ...(before.staffCreations || {}) };
  for (const [collection, field] of [["timers", "timer"], ["seatStatuses", "session"]]) {
    for (const [id, value] of Object.entries(before[collection] || {})) {
      if (!value || typeof value !== "object" || !/^[-_a-zA-Z0-9]{1,128}$/.test(id)) throw new Error(`Invalid ${collection} record ${id}.`);
      const seat = normalizeSeat(value.lab, value.seat);
      if (seat !== value.seat || seats[seat]) throw new Error(`Resolve noncanonical or duplicate seat ${value.seat} before migration.`);
      const student = value.student ?? "";
      if (typeof student !== "string" || student.length > 64 || !Number.isFinite(value.createdAtMs) || value.createdAtMs <= 0 ||
          (value.revision != null && (!Number.isInteger(value.revision) || value.revision < 0))) throw new Error(`Invalid identity/timestamp on ${id}; migration stopped.`);
      if (field === "timer" && (typeof value.test !== "string" || !value.test.trim() || value.test.length > 64 ||
          typeof value.paused !== "boolean" || !Number.isFinite(value.durationSeconds) || value.durationSeconds <= 0 || value.durationSeconds > 86400 ||
          (value.paused ? !Number.isFinite(value.pausedRemaining) || value.pausedRemaining < 0 : !Number.isFinite(value.endAt)))) {
        throw new Error(`Invalid timer timing/instructor on ${id}; repair it before migration.`);
      }
      if (field === "session" && (!TEST_TYPES.includes(value.testType) || !["Occupied", "Reserved"].includes(value.status))) throw new Error(`Invalid session type/status on ${id}.`);
      seats[seat] = { [field]: { ...value, id, student, revision: value.revision ?? 0 } };
    }
  }
  for (const [id, item] of Object.entries(before.actionLog || {})) {
    if (!["createTimer", "createSession"].includes(item.actionType)) continue;
    if (typeof item.actorUid !== "string" || typeof item.actorName !== "string" || !Number.isFinite(item.atMs)) throw new Error(`Invalid creation activity ${id}.`);
    const event = { actorUid: item.actorUid, actorName: item.actorName, actionType: item.actionType, atMs: item.atMs };
    if (staffCreations[id] && JSON.stringify(canonical(staffCreations[id])) !== JSON.stringify(canonical(event))) throw new Error(`Conflicting creation event ${id}.`);
    staffCreations[id] = event;
  }
  if (before.settings?.displayTheme && !THEMES.includes(before.settings.displayTheme)) throw new Error("Invalid shared display theme.");
  const instructors = before.settings?.untimedInstructors || ["Thoele", "Shryock"];
  if (!Array.isArray(instructors) || !instructors.length || instructors.length > 100 || instructors.some(name => typeof name !== "string" || !name.trim() || name.length > 64)) throw new Error("Invalid Untimed instructor settings.");
  return { seats, staffCreations, workspace: { schemaVersion: 1, seats, lastOperation: { id: "spark-migration", actorUid: "migration", kind: "migration", atMs: now } }, displayTheme: before.settings?.displayTheme || "auto", instructors };
}
