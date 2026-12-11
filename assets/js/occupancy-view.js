import { db } from './firebase.js';
import { ref, onValue } from '../vendor/firebase-database.js';
import { onOperationalValue } from './operational-data.js';
import { requireSession } from './session.js';
import { snapshotRecords } from './safe-ui.js';
import { occupancyMetrics } from './occupancy-metrics.mjs';
await requireSession();
const pane = document.getElementById('occupancyMetricsPane');
const period = document.getElementById('occupancyPeriod'), lab = document.getElementById('occupancyLab');
let history = [], timers = [], sessions = [];
const timeFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
function render() {
  const result = occupancyMetrics(history, [...timers, ...sessions], { period: period.value, lab: lab.value });
  document.getElementById('occupancyPeak').textContent = `${result.peak} / ${result.capacity}`;
  document.getElementById('occupancyPeakTime').textContent = result.peakAt == null ? 'No usable occupancy intervals' : timeFormat.format(result.peakAt);
  document.getElementById('occupancyCoverage').textContent = `${result.included} usable records · ${result.estimated} estimated start times. Based on retained records and current seats; creation-to-clear estimates can include setup time. Older reservation check-ins and seat moves are not fully reconstructable. Uncleared seats remain occupied until cleared. Deleted history is not included.`;
  document.getElementById('occupancyHours').innerHTML = result.hours.map((count, hour) => `<div class="occupancy-hour"><span>${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}</span><meter min="0" max="${result.capacity}" value="${count}" aria-label="${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'} peak occupied seats">${count}</meter><strong>${count}</strong></div>`).join('');
}
function failure() { document.getElementById('occupancyError').textContent = 'Some occupancy data is unavailable. Figures may be incomplete.'; }
onValue(ref(db, 'history'), snapshot => { history = snapshotRecords(snapshot); render(); }, failure);
onOperationalValue('timers', snapshot => { timers = snapshotRecords(snapshot); render(); }, failure);
onOperationalValue('seatStatuses', snapshot => { sessions = snapshotRecords(snapshot); render(); }, failure);
period.addEventListener('change', render); lab.addEventListener('change', render);
document.getElementById('occupancyMetricsTab').addEventListener('shown.bs.tab', render);
setInterval(() => { if (!document.hidden && pane.classList.contains('active')) render(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
