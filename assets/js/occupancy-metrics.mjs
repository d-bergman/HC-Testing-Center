const formatter = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
function parts(ms) { return Object.fromEntries(formatter.formatToParts(new Date(ms)).map(part => [part.type, part.value])); }
function timestamp(value, iso) {
  const ms = Number.isFinite(value) ? value : Date.parse(iso);
  return Number.isFinite(ms) && Number.isFinite(new Date(ms).getTime()) ? ms : null;
}
function midnight(year, month, day) {
  const target = Date.UTC(year, month - 1, day);
  let ms = target;
  for (let i = 0; i < 3; i++) {
    const p = parts(ms); ms += target - Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour);
  }
  return ms;
}
export function occupancyStart(period, now) {
  if (period === 'all') return -Infinity;
  const p = parts(now), date = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
  if (period === 'week') date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  if (period === 'month' || period === 'lastMonth') date.setUTCDate(1);
  if (period === 'lastMonth') date.setUTCMonth(date.getUTCMonth() - 1);
  return midnight(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}
export function occupancyMetrics(history = [], active = [], { period = 'today', lab = 'all', now = Date.now() } = {}) {
  const from = occupancyStart(period, now), until = period === 'lastMonth' ? occupancyStart('month', now) : now;
  const bySeat = new Map();
  let estimated = 0, excluded = 0, included = 0;
  for (const [records, live] of [[history, false], [active, true]]) for (const record of records) {
    const match = String(record.seat || '').toUpperCase().match(/^([BC])(\d{1,2})$/);
    if (!match || +match[2] < 1 || +match[2] > (match[1] === 'C' ? 48 : 31)) { excluded++; continue; }
    if (lab !== 'all' && match[1] !== lab) continue;
    if (record.status === 'Reserved' || record.flag === 'Broken') { excluded++; continue; }
    const created = timestamp(record.createdAtMs, record.createdAt);
    const checkedIn = timestamp(record.checkedInAtMs, null);
    const usableCheckIn = checkedIn != null && (created == null || checkedIn >= created);
    const start = usableCheckIn ? checkedIn : created;
    const end = live ? now : timestamp(record.removedAtMs, record.removedAt);
    if (start == null || end == null || end <= start || start >= until || end <= from) { excluded++; continue; }
    const interval = [Math.max(start, from), Math.min(end, until)];
    if (interval[1] <= interval[0]) continue;
    const key = `${match[1]}${+match[2]}`;
    if (!bySeat.has(key)) bySeat.set(key, []);
    bySeat.get(key).push(interval); included++;
    if (!usableCheckIn) estimated++;
  }
  // Merge overlapping records for each physical seat to avoid double-counting it.
  const events = new Map();
  for (const intervals of bySeat.values()) {
    intervals.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const item of intervals) {
      const last = merged.at(-1);
      if (last && item[0] <= last[1]) last[1] = Math.max(last[1], item[1]); else merged.push([...item]);
    }
    for (const [start, end] of merged) { events.set(start, (events.get(start) || 0) + 1); events.set(end, (events.get(end) || 0) - 1); }
  }
  const hours = Array(24).fill(0), times = [...events.keys()].sort((a, b) => a - b);
  let count = 0, peak = 0, peakAt = null;
  for (let i = 0; i < times.length - 1; i++) {
    const start = times[i], end = times[i + 1]; count += events.get(start);
    if (count > peak) { peak = count; peakAt = start; }
    if (count <= 0) continue;
    // Two days cover every local hour even across DST; long records must not stall the page.
    const hourLimit = Math.min(end, start + 48 * 3600000);
    for (let time = start; time < hourLimit;) {
      const hour = +parts(time).hour; hours[hour] = Math.max(hours[hour], count);
      time = Math.min(hourLimit, (Math.floor(time / 3600000) + 1) * 3600000);
    }
  }
  return { peak, peakAt, hours, included, estimated, excluded, capacity: lab === 'B' ? 31 : lab === 'C' ? 48 : 79 };
}
