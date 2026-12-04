import { seatBadgeLabel } from './seat-label.mjs';
export function historyTime(record, field) {
  const value = record[`${field}Ms`];
  if (Number.isFinite(value) && value > 0) return value;
  const parsed = Date.parse(record[field] || '');
  return Number.isFinite(parsed) ? parsed : null;
}
export function historyCategory(record) { return record.type === 'timer' || (!record.testType && record.test) ? 'Make-Up' : record.testType || 'Session'; }
export function historyInstructor(record) { return record.instructorLastName || (historyCategory(record) === 'Make-Up' ? record.test : '') || ''; }
export function chicagoHistoryDay(ms) {
  if (ms == null) return '';
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms)).map(item => [item.type, item.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export function historyResults(records, filters = {}) {
  const query = String(filters.search || '').trim().toLowerCase();
  const rows = records.filter(record => {
    const day = chicagoHistoryDay(historyTime(record, 'removedAt'));
    return (!filters.lab || record.lab === filters.lab) &&
      (!filters.type || historyCategory(record) === filters.type) &&
      (!filters.instructor || historyInstructor(record) === filters.instructor) &&
      (!filters.from || (day && day >= filters.from)) && (!filters.to || (day && day <= filters.to)) &&
      (!query || [record.student, record.seat, seatBadgeLabel(record.seat)].join(' ').toLowerCase().includes(query));
  });
  const [field, direction] = String(filters.sort || 'removedAt-desc').split('-');
  const value = record => field === 'seat' ? record.seat || '' : field === 'student' ? record.student || '' : field === 'test' ? `${historyCategory(record)} ${historyInstructor(record)}` : historyTime(record, field);
  return rows.sort((a, b) => {
    const left = value(a), right = value(b);
    if (left == null || right == null) return left == null && right == null ? String(a.id).localeCompare(String(b.id)) : left == null ? 1 : -1;
    const diff = typeof left === 'number' ? left - right : String(left).localeCompare(String(right), undefined, { numeric: true });
    return (direction === 'asc' ? diff : -diff) || String(a.id).localeCompare(String(b.id));
  });
}
export function historyPage(rows, requestedPage = 0, requestedSize = 10) {
  const size = [10, 25, 50, 100].includes(Number(requestedSize)) ? Number(requestedSize) : 10;
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.max(0, Math.min(pages - 1, Number.isInteger(requestedPage) ? requestedPage : 0));
  return { rows: rows.slice(page * size, (page + 1) * size), page, pages, total: rows.length, first: rows.length ? page * size + 1 : 0, last: Math.min(rows.length, (page + 1) * size) };
}
