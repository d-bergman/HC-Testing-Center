function chicagoDay(ms) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(ms)).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export function staffLeaderboard(logs, period = "all", now = Date.now()) {
  const today = chicagoDay(now), rows = new Map();
  for (const item of Object.values(logs || {})) {
    if (!["createTimer", "createSession", "checkInSession"].includes(item.actionType) || !item.actorUid || !Number.isFinite(item.atMs)) continue;
    if (item.atMs > now || !Number.isFinite(new Date(item.atMs).getTime())) continue;
    const day = chicagoDay(item.atMs);
    if (period === "today" && day !== today) continue;
    if (period === "month" && day.slice(0, 7) !== today.slice(0, 7)) continue;
    if (item.atMs > now) continue;
    const row = rows.get(item.actorUid) || { uid: item.actorUid, name: item.actorName || "Former employee", timers: 0, sessions: 0, total: 0, latest: 0 };
    if (item.actionType !== 'checkInSession') {
      row[item.actionType === "createTimer" ? "timers" : "sessions"]++;
      row.total++;
    }
    row.seats ||= {};
    if (item.countsAsSeatCheckIn === true && /^[BC][1-9][0-9]*$/.test(item.seat || '')) row.seats[item.seat] = (row.seats[item.seat] || 0) + 1;
    if (item.atMs >= row.latest) { row.name = item.actorName || row.name; row.latest = item.atMs; }
    rows.set(row.uid, row);
  }
  let rank = 0, lastTotal = -1;
  return [...rows.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name) || a.uid.localeCompare(b.uid)).map(row => {
    if (row.total !== lastTotal) { rank++; lastTotal = row.total; }
    const { latest, seats, ...result } = row;
    const favoriteSeatCount = Math.max(0, ...Object.values(seats));
    const favoriteSeats = Object.keys(seats).filter(seat => seats[seat] === favoriteSeatCount).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    return { ...result, rank, favoriteSeats, favoriteSeatCount };
  });
}
