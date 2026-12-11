import { dashboardAction } from "./api.js";
import { currentProfile, refreshIcons, requireSession } from "./session.js";
import { escapeHtml as esc } from "./safe-ui.js";
await requireSession();
const board = document.getElementById("staffBoard"), period = document.getElementById("staffBoardPeriod");
let request = 0;
async function load() {
  const id = ++request;
  try {
    const { rows } = await dashboardAction("getStaffMetrics", { period: period.value });
    if (id !== request) return;
    document.getElementById("staffBoardError").textContent = "";
    const total = rows.reduce((sum, row) => sum + row.total, 0);
    document.getElementById("staffBoardTotal").textContent = `${total} ${total === 1 ? "creation" : "creations"} · ${rows.length} staff`;
    board.innerHTML = rows.length ? `<div class="staff-board-head"><span>Rank / Staff</span><span>Favorite Seat</span><span>Timers</span><span>Sessions</span><span>Total</span></div>` + rows.map(row => `<div class="staff-board-row ${row.rank <= 3 ? `staff-rank-${row.rank}` : ""} ${row.uid === currentProfile.uid ? "staff-is-you" : ""}"><div class="staff-board-person"><span class="staff-rank">${row.rank <= 3 ? '<i data-lucide="medal"></i>' : ""}${row.rank}</span><strong>${esc(row.name)}</strong>${row.uid === currentProfile.uid ? '<small class="text-secondary-custom">You</small>' : ""}</div><span class="staff-favorite">${row.favoriteSeats?.length ? `${row.favoriteSeats.map(esc).join(' / ')}<small>${row.favoriteSeatCount} check-in${row.favoriteSeatCount === 1 ? '' : 's'}${row.favoriteSeats.length > 1 ? ' each' : ''}</small>` : '<small>Not recorded</small>'}</span><span>${row.timers}</span><span>${row.sessions}</span><strong class="staff-total">${row.total}</strong><div class="staff-score-track"><span style="width:${Math.round(row.total / (rows[0].total || 1) * 100)}%"></span></div></div>`).join("") : '<div class="empty-state"><i data-lucide="flag"></i><p class="mt-2 mb-0">The board is open. Who will take the lead?</p></div>';
    refreshIcons(board);
  } catch (error) { if (id === request) document.getElementById("staffBoardError").textContent = error.message; }
}
document.getElementById("staffMetricsTab").addEventListener("shown.bs.tab", load);
period.addEventListener("change", load);
setInterval(() => { if (!document.hidden && document.getElementById("staffMetricsPane").classList.contains("active")) load(); }, 30_000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && document.getElementById("staffMetricsPane").classList.contains("active")) load(); });
