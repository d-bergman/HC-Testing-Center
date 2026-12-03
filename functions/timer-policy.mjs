const FIVE_MINUTES_MS = 300_000;
const zone = "America/Chicago";

export function getClosingDeadlineMs(nowMs = Date.now()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, year: "numeric", month: "numeric", day: "numeric", weekday: "short"
  }).formatToParts(nowMs);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const friday = values.weekday === "Fri";
  const wallTime = Date.UTC(+values.year, +values.month - 1, +values.day, friday ? 16 : 19, friday ? 30 : 0);
  let result = wallTime;
  // Resolve the Chicago wall clock independently of the browser/server time zone and DST.
  for (let pass = 0; pass < 2; pass++) {
    const localParts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone, year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23"
    }).formatToParts(result);
    const local = Object.fromEntries(localParts.map(part => [part.type, part.value]));
    const represented = Date.UTC(+local.year, +local.month - 1, +local.day, +local.hour, +local.minute, +local.second);
    result += wallTime - represented;
  }
  return result;
}

export function secondsUntilDeadline(deadlineMs, nowMs = Date.now()) {
  return Math.max(0, Math.floor((deadlineMs - nowMs) / 1000));
}

export function getNewTimerTiming(requestedSeconds, nowMs = Date.now()) {
  const closingDeadlineMs = getClosingDeadlineMs(nowMs);
  return { remainingSeconds: Math.min(requestedSeconds, secondsUntilDeadline(closingDeadlineMs, nowMs)), closingDeadlineMs };
}

export function getRemainingSeconds(timer, nowMs = Date.now()) {
  const remaining = timer.paused ? timer.pausedRemaining || 0 : Math.ceil((timer.endAt - nowMs) / 1000);
  const seconds = Number.isFinite(remaining) ? Math.max(0, remaining) : 0;
  return Number.isFinite(timer.closingDeadlineMs)
    ? Math.min(seconds, Math.max(0, Math.ceil((timer.closingDeadlineMs - nowMs) / 1000))) : seconds;
}

export function getProjectedEndMs(timer, nowMs = Date.now()) {
  const projected = timer.paused ? nowMs + (timer.pausedRemaining || 0) * 1000 : timer.endAt;
  return Number.isFinite(timer.closingDeadlineMs) ? Math.min(projected, timer.closingDeadlineMs) : projected;
}

export function getResumeEndMs(timer, nowMs = Date.now()) {
  const remaining = getRemainingSeconds(timer, nowMs);
  if (remaining <= 0) return null;
  const projected = nowMs + remaining * 1000;
  return Number.isFinite(timer.closingDeadlineMs) ? Math.min(projected, timer.closingDeadlineMs) : projected;
}

export function getFiveMinuteUpdate(timer, nowMs = Date.now()) {
  const hasDeadline = Number.isFinite(timer.closingDeadlineMs);
  if (timer.paused) {
    const pausedRemaining = getRemainingSeconds(timer, nowMs) + 300;
    return { pausedRemaining, alarmDismissed: false,
      ...(hasDeadline && { closingDeadlineMs: Math.max(timer.closingDeadlineMs + FIVE_MINUTES_MS, nowMs + pausedRemaining * 1000) }) };
  }
  const endAt = Math.max(timer.endAt, nowMs) + FIVE_MINUTES_MS;
  return { endAt, alarmDismissed: false,
    ...(hasDeadline && { closingDeadlineMs: Math.max(timer.closingDeadlineMs + FIVE_MINUTES_MS, endAt) }) };
}

export function getEditDeadlineMs(timer, durationSeconds, nowMs = Date.now()) {
  const deadline = Number.isFinite(timer.closingDeadlineMs) ? timer.closingDeadlineMs : getClosingDeadlineMs(nowMs);
  return Math.max(deadline, nowMs + durationSeconds * 1000);
}
