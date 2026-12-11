const idPattern = /^[-_a-zA-Z0-9]{1,128}$/;
const seatPattern = /^(C([1-9]|[1-3][0-9]|4[0-8])|B([1-9]|[12][0-9]|3[01]))$/;
const finite = value => typeof value === 'number' && Number.isFinite(value);
export function timerIssue(timer) {
  if (!timer || typeof timer.paused !== 'boolean') return 'Invalid pause state';
  if (!finite(timer.durationSeconds) || timer.durationSeconds <= 0 || timer.durationSeconds > 86400) return 'Invalid duration';
  if (timer.paused ? !finite(timer.pausedRemaining) || timer.pausedRemaining < 0 : !finite(timer.endAt) || timer.endAt <= 0) return 'Invalid timer endpoint';
  if (timer.closingDeadlineMs != null && (!finite(timer.closingDeadlineMs) || timer.closingDeadlineMs <= 0)) return 'Invalid closing deadline';
  return '';
}
export function recordIssue(kind, record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return 'Invalid record';
  if (typeof record.id !== 'string' || !idPattern.test(record.id) || ['__proto__', 'constructor', 'prototype'].includes(record.id) || typeof record.seat !== 'string' || !seatPattern.test(record.seat) || record.lab !== record.seat[0]) return 'Invalid ID or seat';
  if (typeof record.student !== 'string' || record.student.length > 64) return 'Invalid student name';
  if (!finite(record.createdAtMs) || record.createdAtMs <= 0 || !Number.isSafeInteger(record.revision) || record.revision < 0 || record.revision >= Number.MAX_SAFE_INTEGER) return 'Invalid creation time or revision';
  if (kind === 'timer') return !record.student.trim() || typeof record.test !== 'string' || !record.test.trim() || record.test.length > 64 ? 'Missing student or instructor' : timerIssue(record);
  if (!['Occupied', 'Reserved'].includes(record.status) || !['CNA','GED','TEAS','CLEP','Placement','HonorLock','Blackboard','Untimed','Other'].includes(record.testType)) return 'Invalid session type or status';
  return '';
}
export function makeBackup(seats, now = Date.now()) {
  const entries = [];
  for (const [seat, value] of Object.entries(seats || {})) {
    for (const [field, kind] of [['timer', 'timer'], ['session', 'session']]) if (value?.[field] != null) entries.push({ kind, sourceSeat: seat, record: structuredClone(value[field]) });
  }
  return { format: 'harper-dashboard-recovery', schemaVersion: 1, exportedAtMs: now, entries };
}
export function backupCoversRecords(backup, entries) {
  const fingerprint = record => JSON.stringify(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)));
  return entries.every(entry => backup?.entries?.some(saved => saved.kind === entry.kind && saved.sourceSeat === entry.sourceSeat && fingerprint(saved.record) === fingerprint(entry.record)));
}
export function previewBackup(backup, seats = {}) {
  if (backup?.format !== 'harper-dashboard-recovery' || backup.schemaVersion !== 1 || !finite(backup.exportedAtMs) || !Array.isArray(backup.entries) || backup.entries.length > 158) throw new Error('Not a supported dashboard recovery backup.');
  const ids = new Map(), positions = new Map();
  for (const entry of backup.entries) {
    const record = entry?.record;
    if (record?.id) ids.set(record.id, (ids.get(record.id) || 0) + 1);
    if (record?.seat) positions.set(record.seat, (positions.get(record.seat) || 0) + 1);
  }
  const liveIds = new Set(Object.values(seats).flatMap(value => [value?.timer?.id, value?.session?.id]).filter(Boolean));
  return backup.entries.map(entry => {
    const { kind, record, sourceSeat } = entry || {};
    let issue = !['timer','session'].includes(kind) ? 'Invalid record type' : recordIssue(kind, record);
    if (!issue && sourceSeat !== record.seat) issue = 'Seat does not match original location';
    if (!issue && (ids.get(record.id) > 1 || positions.get(record.seat) > 1)) issue = 'Duplicate ID or seat in backup';
    const conflict = !issue && (liveIds.has(record.id) || seats[record.seat]?.timer || seats[record.seat]?.session || seats[record.seat]?.claim) ? 'Seat, ID or selection already in use' : '';
    return { kind, sourceSeat, record, issue, conflict };
  });
}

// Only known record fields are restored; backup metadata never grants account access.
export function restoredRecord(record, actor, now) {
  const allowed = ['id','lab','seat','student','test','testType','status','instructorLastName','calculatorBorrowed','flag','checkedInAtMs','createdAtMs','createdAt','createdBy','createdByName','durationSeconds','paused','pausedRemaining','closingDeadlineMs','endAt','alarmDismissed','alarmGeneration'];
  const result = Object.fromEntries(allowed.filter(key => record[key] != null).map(key => [key, record[key]]));
  for (const key of ['createdAt','createdBy','createdByName','instructorLastName']) if (result[key] != null && (typeof result[key] !== 'string' || result[key].length > 128)) delete result[key];
  result.calculatorBorrowed = record.calculatorBorrowed === true;
  if (!Number.isFinite(result.checkedInAtMs) || !Number.isFinite(new Date(result.checkedInAtMs).getTime())) delete result.checkedInAtMs;
  if (record.status) result.seatCheckInRecorded = record.seatCheckInRecorded === true || record.status === 'Occupied';
  result.flag = ['ADS','Misconduct','Broken'].includes(record.flag) ? record.flag : 'none';
  result.alarmDismissed = record.alarmDismissed === true;
  result.alarmGeneration = Number.isSafeInteger(record.alarmGeneration) && record.alarmGeneration >= 0 ? record.alarmGeneration : 0;
  return { ...result, revision: record.revision + 1, updatedBy: actor.uid, updatedAtMs: now };
}
