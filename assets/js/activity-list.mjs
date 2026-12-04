import { getProjectedEndMs } from './timer-closing.mjs';
export function activityRows(timers, sessions, view = 'timers', lab = 'all', sort = 'ending', now = Date.now()) {
  const rows = [
    ...timers.map(item => ({ ...item, kind: 'timer' })),
    ...sessions.map(item => ({ ...item, kind: 'seatStatus' }))
  ].filter(item => (lab === 'all' || item.lab === lab) && (
    view === 'all' || (view === 'timers' && item.kind === 'timer') ||
    (view === 'sessions' && item.kind === 'seatStatus' && item.status !== 'Reserved') ||
    (view === 'reserved' && item.kind === 'seatStatus' && item.status === 'Reserved')));
  return rows.sort((a, b) => {
    if (sort === 'ending') {
      const end = item => item.kind === 'timer' ? getProjectedEndMs(item, now) : Infinity;
      const delta = end(a) - end(b);
      if (Number.isFinite(delta) && delta !== 0) return delta;
      if (a.kind !== b.kind) return a.kind === 'timer' ? -1 : 1;
    }
    if (sort === 'newest') return (b.createdAtMs || 0) - (a.createdAtMs || 0) || String(a.id).localeCompare(String(b.id));
    return String(a.seat).localeCompare(String(b.seat), undefined, { numeric: true }) || String(a.id).localeCompare(String(b.id));
  });
}
