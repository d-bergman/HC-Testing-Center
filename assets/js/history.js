import { db } from './firebase.js';
import { ref, onValue } from '../vendor/firebase-database.js';
import { requireSession, hasRole, refreshIcons } from './session.js';
import { dashboardAction } from './api.js';
import { escapeHtml as esc, snapshotRecords, pending } from './safe-ui.js';
import { historyResults, historyPage, historyCategory, historyInstructor, historyTime } from './history-model.mjs';
import { seatBadgeLabel } from './seat-label.mjs';
import { APP_VERSION } from './update-check.mjs';
await requireSession();
const $ = id => document.getElementById(id);
let records = [], filtered = [], page = 0, selectedId = null, deleteId = null;
const date = (record, field) => {
  const value = historyTime(record, field);
  return value == null ? 'Not recorded' : new Date(value).toLocaleString('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
};
function filters() {
  return { search: $('historySearch').value, from: $('historyFrom').value, to: $('historyTo').value,
    lab: $('historyLab').value, type: $('historyType').value, instructor: $('historyInstructor').value, sort: $('historySort').value };
}
function options(id, values, label) {
  const select = $(id), selected = select.value;
  select.replaceChildren(new Option(label, ''), ...[...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b)).map(value => new Option(value, value)));
  select.value = [...select.options].some(option => option.value === selected) ? selected : '';
}
function render() {
  const query = filters();
  const invalidDates = query.from && query.to && query.from > query.to;
  $('historyError').textContent = invalidDates ? 'Cleared From must be on or before Cleared To.' : '';
  filtered = invalidDates ? [] : historyResults(records, query);
  const result = historyPage(filtered, page, $('historyPageSize').value); page = result.page;
  $('historyCount').textContent = `${result.total} ${result.total === 1 ? 'record' : 'records'}`;
  if (selectedId && !filtered.some(item => item.id === selectedId)) selectedId = null;
  $('historyRows').innerHTML = result.rows.map(record => `<tr tabindex="0" data-record="${esc(record.id)}" class="${record.id === selectedId ? 'selected' : ''}" aria-label="View ${esc(seatBadgeLabel(record.seat))}, ${esc(record.student || 'unnamed record')}"><td><span class="seat-badge ${record.lab === 'B' ? 'lab-b' : ''}">${esc(seatBadgeLabel(record.seat))}</span></td><td>${esc(record.student || '-')}</td><td>${esc(historyCategory(record))}${historyInstructor(record) ? ` / ${esc(historyInstructor(record))}` : ''}</td><td><time>${esc(date(record, 'createdAt'))}</time></td><td><time>${esc(date(record, 'removedAt'))}</time></td></tr>`).join('') || '<tr><td colspan="5">No matching history records.</td></tr>';
  $('historyRange').textContent = `${result.first}-${result.last} of ${result.total}`;
  $('historyPageLabel').textContent = `Page ${result.page + 1} of ${result.pages}`;
  $('historyPrevious').disabled = page === 0; $('historyNext').disabled = page + 1 === result.pages;
  const [sortField, direction] = query.sort.split('-');
  document.querySelectorAll('[data-history-column]').forEach(th => th.setAttribute('aria-sort', th.dataset.historyColumn === sortField ? direction === 'asc' ? 'ascending' : 'descending' : 'none'));
  renderDetails();
}
function renderDetails() {
  const record = records.find(item => item.id === selectedId);
  $('historyDetails').hidden = !record; $('historyLayout').classList.toggle('has-details', Boolean(record));
  if (!record) return;
  const details = [['Lab', record.lab ? `Lab ${record.lab}` : 'Not recorded'], ['Instructor', historyInstructor(record) || 'Not recorded'], ['Created', date(record, 'createdAt')], ['Cleared', date(record, 'removedAt')], ['Calculator', typeof record.calculatorBorrowed === 'boolean' ? record.calculatorBorrowed ? 'Yes' : 'No' : 'Not recorded'], ['Accommodations', typeof record.flag === 'string' ? record.flag === 'ADS' ? 'Yes' : 'No' : 'Not recorded']];
  $('historyDetails').innerHTML = `<div class="history-detail-heading"><h2 id="historyDetailsTitle">Record Details</h2><button type="button" id="closeHistoryDetails" class="btn btn-sound" aria-label="Close record details"><i data-lucide="x"></i></button></div><div class="history-detail-person"><span class="seat-badge ${record.lab === 'B' ? 'lab-b' : ''}">${esc(seatBadgeLabel(record.seat))}</span><div><strong>${esc(record.student || 'Unnamed record')}</strong><p>${esc(historyCategory(record))}${historyCategory(record) === 'Make-Up' ? ' Timer' : ' Session'}</p></div></div><dl>${details.map(([label, value]) => `<dt>${esc(label)}</dt><dd>${esc(value)}</dd>`).join('')}</dl><h3>Recorded Staff</h3><dl><dt>Created by</dt><dd>${esc(record.createdByName || 'Not recorded')}</dd><dt>Cleared by</dt><dd>${esc(record.removedByName || 'Not recorded')}</dd></dl>${hasRole('Elevated') ? '<button id="deleteHistoryRecord" type="button" class="btn btn-danger-outline history-delete"><i data-lucide="trash-2"></i>Delete Record</button>' : ''}`;
  $('closeHistoryDetails').addEventListener('click', () => { const previousId = selectedId; selectedId = null; render(); [...$('historyRows').querySelectorAll('[data-record]')].find(item => item.dataset.record === previousId)?.focus(); });
  $('deleteHistoryRecord')?.addEventListener('click', () => {
    deleteId = record.id;
    $('deleteHistoryMessage').textContent = `Permanently delete the history record for ${seatBadgeLabel(record.seat)} - ${record.student || historyCategory(record)}? This cannot be undone.`;
    $('deleteHistoryError').textContent = '';
    bootstrap.Modal.getOrCreateInstance($('deleteHistoryModal')).show();
  });
  refreshIcons($('historyDetails'));
}
function selectRecord(event) {
  const row = event.target.closest('[data-record]'); if (!row) return;
  if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
  if (event.type === 'keydown') event.preventDefault();
  selectedId = row.dataset.record; render();
  $('closeHistoryDetails').focus();
}
$('historyRows').addEventListener('click', selectRecord); $('historyRows').addEventListener('keydown', selectRecord);
$('historyFilters').addEventListener('submit', event => event.preventDefault());
$('historyFilters').addEventListener('input', () => { page = 0; render(); });
$('historyFilters').addEventListener('change', () => { page = 0; render(); });
$('resetHistoryFilters').addEventListener('click', () => { $('historyFilters').reset(); page = 0; render(); });
$('historySort').addEventListener('change', () => { page = 0; render(); });
$('historyPageSize').addEventListener('change', () => { page = 0; render(); });
$('historyPrevious').addEventListener('click', () => { page--; render(); });
$('historyNext').addEventListener('click', () => { page++; render(); });
document.querySelectorAll('[data-sort-field]').forEach(button => button.addEventListener('click', () => {
  const field = button.dataset.sortField, [previous, direction] = $('historySort').value.split('-');
  $('historySort').value = `${field}-${previous === field && direction === 'asc' ? 'desc' : 'asc'}`; page = 0; render();
}));
$('confirmDeleteHistoryBtn').addEventListener('click', event => pending(event.currentTarget, async () => {
  if (!hasRole('Elevated') || !deleteId) throw new Error('History deletion requires Elevated access or above.');
  await dashboardAction('deleteHistory', { id: deleteId });
  bootstrap.Modal.getOrCreateInstance($('deleteHistoryModal')).hide(); deleteId = null;
}, $('deleteHistoryError')));
document.addEventListener('dashboard-profile', renderDetails);
onValue(ref(db, 'history'), snapshot => {
  records = snapshotRecords(snapshot); options('historyType', records.map(historyCategory), 'All Test Types'); options('historyInstructor', records.map(historyInstructor), 'All Instructors'); render();
}, error => { records = []; selectedId = null; render(); $('historyError').textContent = `History could not be loaded: ${error.message}`; });
function closeMenu() { $('appSidebar').classList.remove('open'); $('sidebarOverlay').classList.remove('show'); }
$('sidebarToggleBtn').addEventListener('click', () => { $('appSidebar').classList.add('open'); $('sidebarOverlay').classList.add('show'); });
$('sidebarCloseBtn').addEventListener('click', closeMenu); $('sidebarOverlay').addEventListener('click', closeMenu);
document.querySelectorAll('.app-version').forEach(element => { element.textContent = APP_VERSION; });
refreshIcons();
