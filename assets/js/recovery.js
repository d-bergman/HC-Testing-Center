import { db } from './firebase.js';
import { ref, get } from '../vendor/firebase-database.js';
import { dashboardAction } from './api.js';
import { currentProfile, refreshIcons } from './session.js';
import { escapeHtml as esc, pending } from './safe-ui.js';
import { makeBackup, previewBackup, backupCoversRecords } from '../../functions/recovery.mjs';

export function setupRecovery() {
  const tabs = document.querySelector('.admin-tabs');
  const button = document.createElement('button'); button.type = 'button'; button.dataset.adminTab = 'recovery';
  button.innerHTML = '<i data-lucide="archive-restore"></i>Recovery'; tabs.append(button);
  const section = document.createElement('section'); section.id = 'admin-recovery'; section.className = 'admin-view'; section.hidden = true;
  section.innerHTML = `<h2>Workspace Recovery</h2>
    <p class="text-secondary-custom">Backups contain student first names and test details. Store securely and delete when no longer needed. Accounts, passwords and history are not exported.</p>
    <div class="d-flex flex-wrap gap-2 my-3"><button id="exportRecovery" class="btn btn-sound" type="button"><i data-lucide="download"></i>Export Backup</button><label class="btn btn-sound mb-0" for="importRecovery"><i data-lucide="upload"></i>Validate Backup</label><input id="importRecovery" type="file" accept=".json,application/json" class="visually-hidden" /></div>
    <p id="recoverySummary" role="status">No backup selected.</p><p id="recoveryError" class="password-error" role="alert"></p>
    <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Seat</th><th>Student</th><th>Type</th><th>Validation</th></tr></thead><tbody id="recoveryRows"></tbody></table></div>
    <button id="restoreRecovery" class="btn btn-primary-custom my-3" type="button" disabled><i data-lucide="archive-restore"></i>Restore Valid Records Only</button>
    <hr /><h2>Clear Workspace</h2><p class="text-secondary-custom">A backup must be downloaded before clearing. Only records present at confirmation are cleared; changed records stop the operation.</p>
    <div class="d-flex flex-wrap gap-2 mt-3"><button id="clearRecoveryTimers" type="button" class="btn btn-danger-outline"><i data-lucide="trash-2"></i>Clear All Timers</button><button id="clearRecoverySessions" type="button" class="btn btn-danger-outline"><i data-lucide="trash-2"></i>Clear All Sessions</button></div>`;
  document.querySelector('.admin-workspace').append(section);
  const dialog = document.createElement('div'); dialog.className = 'modal fade'; dialog.tabIndex = -1;
  dialog.setAttribute('aria-labelledby', 'recoveryConfirmTitle');
  dialog.innerHTML = `<div class="modal-dialog modal-dialog-centered"><form class="modal-content alarm-modal"><div class="modal-header"><h2 id="recoveryConfirmTitle">Confirm Recovery Action</h2><button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body"><p id="recoveryConfirmMessage"></p><label for="recoveryConfirmText" class="form-label">Type CONFIRM to continue</label><input id="recoveryConfirmText" class="form-control" autocomplete="off" required pattern="CONFIRM" /><p id="recoveryConfirmError" role="alert" class="password-error"></p></div><div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button><button type="submit" class="btn btn-primary-custom">Confirm</button></div></form></div>`;
  document.body.append(dialog);
  const modal = bootstrap.Modal.getOrCreateInstance(dialog), $ = id => document.getElementById(id);
  let backup, readyBackup, exportedBackup = null, operation;
  const seats = async () => (await get(ref(db, 'workspace/seats'))).val() || {};
  function download(value) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `dashboard-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function validate() {
    const rows = previewBackup(backup, await seats());
    const valid = rows.filter(row => !row.issue && !row.conflict);
    readyBackup = { ...backup, entries: valid.map(({ kind, sourceSeat, record }) => ({ kind, sourceSeat, record })) };
    $('recoverySummary').textContent = `${valid.length} ready to restore · ${rows.filter(row => row.issue).length} invalid · ${rows.filter(row => row.conflict).length} conflicts. Running timers retain their end times; paused timers stay paused and retain closing deadlines.`;
    $('recoveryRows').innerHTML = rows.map(row => `<tr><td>${esc(row.record?.seat || row.sourceSeat || '-')}</td><td>${esc(row.record?.student || '-')}</td><td>${esc(row.kind)}</td><td>${esc(row.issue || row.conflict || 'Ready')}</td></tr>`).join('');
    $('restoreRecovery').disabled = !valid.length;
  }
  function confirm(message, action) {
    operation = action; $('recoveryConfirmText').value = ''; $('recoveryConfirmError').textContent = ''; $('recoveryConfirmMessage').textContent = message; modal.show();
  }
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault(); if ($('recoveryConfirmText').value !== 'CONFIRM') return;
    pending(event.submitter, async () => { await operation(); modal.hide(); }, $('recoveryConfirmError'));
  });
  $('exportRecovery').addEventListener('click', event => pending(event.currentTarget, async () => {
    exportedBackup = makeBackup(await seats()); download(exportedBackup); $('recoverySummary').textContent = 'Backup download requested. Verify the file is saved before clearing records.';
  }, $('recoveryError')));
  $('importRecovery').addEventListener('change', async event => {
    backup = null; readyBackup = null; $('restoreRecovery').disabled = true; $('recoveryRows').replaceChildren();
    const file = event.target.files[0]; if (!file) return;
    try { if (file.size > 2_000_000) throw new Error('Backup exceeds the 2 MB limit.'); backup = JSON.parse(await file.text()); await validate(); $('recoveryError').textContent = ''; }
    catch (error) { $('recoveryError').textContent = error.message; $('recoverySummary').textContent = 'Backup could not be validated.'; }
  });
  $('restoreRecovery').addEventListener('click', event => pending(event.currentTarget, async () => {
    await validate(); if (!readyBackup.entries.length) throw new Error('No valid records are available to restore.');
    const selected = structuredClone(readyBackup);
    confirm(`Restore ${selected.entries.length} records? Occupied seats will never be overwritten. Original deadlines are preserved, including timers that have already ended.`, async () => {
      await dashboardAction('restoreBackup', { backup: selected }); await validate();
    });
  }, $('recoveryError')).then(() => { $('restoreRecovery').disabled = !readyBackup?.entries.length; }));
  for (const [id, kind, action] of [['clearRecoveryTimers','timer','clearTimers'], ['clearRecoverySessions','session','clearSessions']]) {
    $(id).addEventListener('click', event => pending(event.currentTarget, async () => {
      if (!exportedBackup) throw new Error('Export a backup and verify the downloaded file before clearing.');
      const live = await seats(), rows = makeBackup(live).entries.filter(row => row.kind === kind);
      if (!rows.length) throw new Error(`No ${kind}s to clear.`);
      if (!backupCoversRecords(exportedBackup, rows)) throw new Error('Records changed since the last export. Download a fresh backup before clearing.');
      const entries = rows.map(row => ({ id: row.record.id, revision: row.record.revision || 0 }));
      confirm(`Clear ${rows.length} ${kind}s? Confirm your backup was saved and borrowed calculators have been returned. History will be retained.`, async () => {
        const currentRows = makeBackup(await seats()).entries.filter(row => row.kind === kind);
        if (!backupCoversRecords(exportedBackup, currentRows)) throw new Error('Records changed. Cancel and export a fresh backup before clearing.');
        await dashboardAction(action, { entries }); exportedBackup = null; $('recoverySummary').textContent = `${rows.length} ${kind}s cleared by ${currentProfile.name}.`;
      });
    }, $('recoveryError')));
  }
  refreshIcons(section); refreshIcons(button);
}
