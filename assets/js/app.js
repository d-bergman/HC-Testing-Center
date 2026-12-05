import { cancelClaimDisconnect } from "./spark-api.js";
import { onOperationalValue } from "./operational-data.js";
import { db } from "./firebase.js";
import { ref, onValue, onDisconnect } from "../vendor/firebase-database.js";
import { currentProfile, displaySettings, hasRole, refreshIcons, requireSession } from "./session.js";
import { dashboardAction } from "./api.js";
import { escapeHtml as esc, notify, pending, safeMarkdown, snapshotRecords } from "./safe-ui.js";
import { normalizeSeat, sessionSupportsAds } from "../../functions/domain.mjs";
import { getProjectedEndMs, getRemainingSeconds } from "./timer-closing.mjs";
import { LAB_SEATS, cameraColor, hasAisle } from "./seat-layout.mjs";
import { setupInstructorAutocomplete } from "./instructor-autocomplete.js";
import { setupDashboardActions } from "./dashboard-actions.js";
import { AlarmController } from "./alarm-controller.js";
import { createQuickSeatClaim } from "./quick-seat-claim.mjs";
import { APP_VERSION } from "./update-check.mjs";
import { setupOnlineStaff } from "./online-staff.mjs";
import { durationSeconds } from "./duration-input.mjs";
import { activityRows } from "./activity-list.mjs";
import { seatBadgeLabel } from "./seat-label.mjs";
import { timerIssue } from '../../functions/recovery.mjs';
import { renderSyncStatus } from './sync-status.mjs';

await requireSession();
// Creation duration starts empty even when the browser restores prior field values.
for (const id of ['hoursInput', 'minutesInput']) document.getElementById(id).value = '';
document.body.dataset.dashboardMain = "true";
const $ = id => document.getElementById(id);
const renderOnlineStaff = setupOnlineStaff($("onlineStaff"));
const modal = id => bootstrap.Modal.getOrCreateInstance($(id));
const keyRoot = $("mapKey"), keyButton = $("mapKeyButton"), keyPopover = $("mapKeyPopover");
let keyHovered = false, keyFocused = false, keyPinned = false, keyDismissed = false;
function syncMapKey() {
  const open = !keyDismissed && (keyHovered || keyFocused || keyPinned);
  keyPopover.hidden = !open; keyButton.setAttribute("aria-expanded", String(open));
}
keyRoot.addEventListener("pointerenter", () => { keyHovered = true; keyDismissed = false; syncMapKey(); });
keyRoot.addEventListener("pointerleave", () => { keyHovered = false; syncMapKey(); });
keyRoot.addEventListener("focusin", () => { keyFocused = true; keyDismissed = false; syncMapKey(); });
keyRoot.addEventListener("focusout", event => { if (!keyRoot.contains(event.relatedTarget)) { keyFocused = false; syncMapKey(); } });
keyButton.addEventListener("click", () => { keyPinned = !keyPinned; keyDismissed = !keyPinned; syncMapKey(); });
keyRoot.addEventListener("keydown", event => { if (event.key === "Escape") { keyPinned = false; keyDismissed = true; event.stopPropagation(); syncMapKey(); } });
document.addEventListener("pointerdown", event => { if (!keyRoot.contains(event.target)) { keyPinned = false; keyDismissed = true; syncMapKey(); } });
function addAdsSwitch(field, name, placement) {
  const choice = document.createElement("div");
  choice.className = "ads-choice-field";
  choice.innerHTML = `<label class="form-label d-block" data-tooltip="Accommodations" tabindex="0">ADS</label><label class="form-switch-control calculator-switch"><input type="checkbox" name="${name}" role="switch" aria-label="ADS" /><span class="form-switch-track"><span class="form-switch-thumb"></span><span class="form-switch-off">No</span><span class="form-switch-on">Yes</span></span></label>`;
  if (placement === "sibling") field.after(choice);
  else if (placement === "row") {
    const row = document.createElement("div"); row.className = "col-12 switch-choice-row";
    field.before(row); field.classList.remove("col-12"); row.append(field, choice);
  } else {
    const calculator = document.createElement("div"); calculator.append(...field.childNodes);
    field.classList.add("switch-choice-row"); field.append(calculator, choice);
  }
}
addAdsSwitch($("calculatorBorrowedField"), "mainTimerAds");
addAdsSwitch($("seatStatusCalculatorBorrowedField"), "mainSessionAds", "sibling");
addAdsSwitch($("quickCalculatorBorrowedField"), "quickTimerAds");
addAdsSwitch($("quickSeatStatusCalculatorBorrowedField"), "quickSessionAds", "row");
addAdsSwitch(document.querySelector('input[name="editCalculatorBorrowed"]').closest(".col-12"), "editTimerAds");
addAdsSwitch($("editSessionCalculatorField"), "editSessionAds", "row");
let timers = [], sessions = [], announcements = [], claims = {}, instructors = [];
let activeLab = "C", mainMode = "timer", quickMode = "timer";
let activityView = "timers";
let selectedClaim = null, claimBusy = false, editingTimer = null, editingSession = null, flagTarget = null, editingAnnouncement = null, editDuration = 0;
const clockOptions = { hour: "numeric", minute: "2-digit", timeZone: "America/Chicago" };
const alarm = new AlarmController({ audio: $("timerSound"), modal: $("alarmModal"), message: $("alarmMessage"), dismiss: $("dismissAlarmBtn"), enable: $("enableSoundBtn") });

function formatTime(seconds) {
  const value = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return [Math.floor(value / 3600), Math.floor(value / 60) % 60, value % 60].map(part => String(part).padStart(2, "0")).join(":");
}
function timeColor(timer) { const remaining = getRemainingSeconds(timer); return remaining <= 300 ? "red" : remaining <= 900 ? "orange" : "green"; }
function timerText(timer) { return timerIssue(timer) ? 'Invalid timer' : formatTime(getRemainingSeconds(timer)); }
function endTime(timer) { return timerIssue(timer) ? 'Invalid timer' : new Date(getProjectedEndMs(timer)).toLocaleTimeString([], clockOptions); }
function dateTime(value) { const date = new Date(value); return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString([], { month: "numeric", day: "numeric", year: "2-digit", ...clockOptions }); }
function borrowed(name) { return Boolean(document.querySelector(`input[name="${name}"]`)?.checked); }
function setBorrowed(name, value = false) { const input = document.querySelector(`input[name="${name}"]`); if (input) input.checked = value; }
function findEntry(kind, id) { return (kind === "timer" ? timers : sessions).find(item => item.id === id); }
function occupant(seat) { const timer = timers.find(item => item.seat === seat); const session = sessions.find(item => item.seat === seat); return timer ? { ...timer, kind: "timer" } : session ? { ...session, kind: "seatStatus" } : null; }
function iconButton(action, id, icon, title, className = "", kind = "timer") {
  return `<button type="button" class="${className}" data-action="${action}" data-id="${esc(id)}" data-kind="${kind}" aria-label="${esc(title)}" title="${esc(title)}"><i data-lucide="${icon}"></i></button>`;
}
function flagClass(item) { return ({ ADS: "active-ads", Misconduct: "active-misconduct", Broken: "active-broken" })[item.flag] || ""; }
function command(button, action, data, after) { return pending(button, async () => { const result = await dashboardAction(action, data); after?.(result); }); }

function renderTimers() {
  const occupied = sessions.filter(item => item.status !== "Reserved");
  const types = {};
  if (timers.length) types["Make-Up"] = timers.length;
  occupied.forEach(item => { types[item.testType || "Other"] = (types[item.testType || "Other"] || 0) + 1; });
  $("timerCount").textContent = `${timers.length + occupied.length} active`;
  $("timerCount").dataset.tooltip = Object.entries(types).map(([type, count]) => `${count} ${type}`).join(" • ");
  const lab = $("activityLab").value, sort = $("activitySort").value;
  document.querySelectorAll("[data-activity-view]").forEach(button => {
    button.querySelector("span").textContent = `(${activityRows(timers, sessions, button.dataset.activityView, lab, sort).length})`;
  });
  const rows = activityRows(timers, sessions, activityView, lab, sort);
  const scroll = $("activityListPane").scrollTop;
  $("timerList").innerHTML = rows.length ? rows.map(item => item.kind === "timer" ? timerRow(item) : sessionRow(item)).join("") : '<div class="empty-state">No matching entries.</div>';
  $("activityListPane").scrollTop = scroll;
  refreshIcons($("timerList"));
}
function timerRow(timer) { return `<div class="timer-item" data-timer-id="${esc(timer.id)}">
    <div><div class="seat-badge ${timer.lab === "B" ? "lab-b" : ""}">${esc(seatBadgeLabel(timer.seat))}</div></div>
    <div><strong>${esc(timer.student)}</strong><div class="timer-link-row"><button type="button" class="timer-edit-link-btn" data-action="edit-timer" data-id="${esc(timer.id)}">Edit</button><span class="timer-link-divider">•</span><button type="button" class="timer-edit-link-btn" data-action="flag" data-kind="timer" data-id="${esc(timer.id)}">Flag</button></div></div>
    <div>${esc(timer.test || "-")}</div><div><div class="remaining ${timeColor(timer)} ${timer.paused ? "paused-timer" : ""}">${timerText(timer)}</div><div class="projected-end">Ends ${endTime(timer)}${timer.paused ? " • Paused" : ""}</div></div>
    <div class="action-buttons">${iconButton("toggle", timer.id, timer.paused ? "play" : "pause", timer.paused ? "Start timer" : "Pause timer", "pause-btn")}<button type="button" class="plus-btn" data-action="add-five" data-id="${esc(timer.id)}" title="Add five minutes">+5</button>${iconButton("delete", timer.id, "trash-2", "Remove timer", "delete-btn")}</div></div>`;
}

function renderSessions() { renderTimers(); }
function sessionRow(item) { return `<div class="timer-item">
    <div><div class="seat-badge ${item.lab === "B" ? "lab-b" : ""}">${esc(seatBadgeLabel(item.seat))}</div></div>
    <div><strong>${esc(item.student || item.instructorLastName || item.testType)}</strong><div class="timer-link-row"><button type="button" class="timer-edit-link-btn" data-action="edit-session" data-id="${esc(item.id)}">Edit</button><span class="timer-link-divider">•</span><button type="button" class="timer-edit-link-btn" data-action="flag" data-kind="seatStatus" data-id="${esc(item.id)}">Flag</button></div></div>
    <div>${esc(item.instructorLastName || item.testType)}</div><div>${esc(item.status)}</div><div class="action-buttons">${iconButton("delete", item.id, "trash-2", "Clear session", "delete-btn", "seatStatus")}</div></div>`;
}

function renderSeats() {
  $("seatGrid").className = `seat-grid lab-${activeLab.toLowerCase()}`;
  $("seatGrid").innerHTML = LAB_SEATS[activeLab].map(seat => {
    if (!seat) return '<div class="isle" aria-hidden="true"></div>';
    const timer = timers.find(item => item.seat === seat), session = sessions.find(item => item.seat === seat);
    const claim = claims[seat]?.expiresAtMs > Date.now() ? claims[seat] : null;
    const item = timer || session;
    const stateClass = timer ? `seat-timed ${flagClass(timer) || `active-${timeColor(timer)}`}` : session ? flagClass(session) || (session.status === "Reserved" ? "seat-reserved" : "seat-occupied") : claim ? "seat-selecting" : "";
    const content = timer ? `<div class="seat-name">${esc(timer.student)}</div><div class="seat-time">${timerText(timer)}</div><button type="button" class="seat-clear-btn" data-action="delete" data-kind="timer" data-id="${esc(timer.id)}">Clear</button>`
      : session ? `<div class="seat-name ${session.student ? "" : "seat-test-type"}">${esc(session.student || session.instructorLastName || session.testType)}</div><div class="seat-time seat-test-type">${esc(session.student ? session.instructorLastName || session.testType : session.status)}</div><div class="seat-session-actions"><button type="button" class="seat-edit-btn" data-action="edit-session" data-id="${esc(session.id)}" title="Edit or move session" aria-label="Edit or move ${seat}"><i data-lucide="pencil"></i></button><button type="button" class="seat-clear-btn" data-action="delete" data-kind="seatStatus" data-id="${esc(session.id)}">Clear</button></div>`
      : claim ? `<svg class="seat-selection-border" aria-hidden="true" focusable="false"><rect x="1" y="1" rx="5" /></svg><div class="seat-name">Selecting</div><div class="seat-claim-name">${esc(claim.name)}</div>`
      : `<div class="seat-name">Empty</div><button type="button" class="seat-add-btn" data-action="add-seat" data-seat="${seat}" aria-label="Add to ${seat}">+</button>`;
    const markers = `${item?.calculatorBorrowed ? '<span class="calculator-indicator" title="Calculator borrowed" aria-label="Calculator borrowed"><i data-lucide="calculator" aria-hidden="true"></i></span>' : ''}${item?.flag === 'ADS' ? '<span class="seat-ads-label" title="Accommodations">ADS</span>' : ''}`;
    return `<div class="seat ${stateClass}${hasAisle(seat) ? " isle" : ""}" data-seat-id="${seat}">${session?.status === "Reserved" ? `<button type="button" class="seat-checkin-btn" data-action="check-in" data-id="${esc(session.id)}" title="Check in ${seat}" aria-label="Check in ${seat}"><i data-lucide="check"></i></button>` : ""}<div class="camera-indicator ${cameraColor(seat)}"></div>${markers ? `<div class="seat-markers">${markers}</div>` : ''}<div><div class="seat-id">${seat}</div>${content}</div></div>`;
  }).join("");
  refreshIcons($("seatGrid"));
}

function refreshTimers() {
  for (const timer of timers) {
    const row = $("timerList").querySelector(`[data-timer-id="${timer.id}"]`);
    if (row) {
      row.querySelector(".remaining").textContent = timerText(timer);
      row.querySelector(".remaining").className = `remaining ${timeColor(timer)} ${timer.paused ? "paused-timer" : ""}`;
      row.querySelector(".projected-end").textContent = `Ends ${endTime(timer)}${timer.paused ? " • Paused" : ""}`;
    }
    const tile = $("seatGrid").querySelector(`[data-seat-id="${timer.seat}"]`);
    if (tile) {
      tile.querySelector(".seat-time").textContent = timerText(timer);
      tile.classList.remove("active-green", "active-orange", "active-red", "active-ads", "active-misconduct", "active-broken");
      tile.classList.add(flagClass(timer) || `active-${timeColor(timer)}`);
    }
  }
  const now = new Date();
  const clockText = `${now.toLocaleTimeString([], { timeZone: "America/Chicago" })} • ${now.toLocaleDateString([], { timeZone: "America/Chicago" })}`;
  $("headerClock").dataset.tooltip = clockText;
  $("headerClock").setAttribute("aria-label", clockText);
  if (Object.values(claims).some(claim => claim.expiresAtMs <= Date.now())) { claims = Object.fromEntries(Object.entries(claims).filter(([, claim]) => claim.expiresAtMs > Date.now())); renderSeats(); }
}

function requestedSeconds(hoursId, minutesId, secondsId) {
  return durationSeconds($(hoursId).value, $(minutesId).value, secondsId ? $(secondsId).value : 0);
}

async function confirmReplacement(item) {
  $("seatConflictMessage").textContent = `${item.seat} is assigned to ${item.student || item.testType}. Replace this ${item.kind === "timer" ? "timer" : "session"}?${item.calculatorBorrowed ? " Confirm the borrowed calculator has been returned or reassigned before continuing." : ""}`;
  return new Promise(resolve => {
    let accepted = false;
    $("confirmSeatConflictBtn").onclick = () => { accepted = true; modal("seatConflictModal").hide(); };
    $("seatConflictModal").addEventListener("hidden.bs.modal", () => resolve(accepted ? { id: item.id, kind: item.kind, revision: item.revision || 0 } : null), { once: true });
    modal("seatConflictModal").show();
  });
}

async function createMain(button) {
  await pending(button, async () => {
    const lab = $("labInput").value, seat = normalizeSeat(lab, $("seatInput").value);
    const data = { lab, seat, student: $("studentInput").value.trim(), ads: mainMode === "timer" ? borrowed("mainTimerAds") : sessionAds("main") };
    if (mainMode === "timer") Object.assign(data, { test: $("testInput").value.trim(), requestedSeconds: requestedSeconds("hoursInput", "minutesInput"), calculatorBorrowed: borrowed("calculatorBorrowed") });
    else Object.assign(data, { testType: $("testTypeInput").value, status: $("seatStatusInput").checked ? "Reserved" : "Occupied", instructorLastName: $("sessionInstructorInput").value, calculatorBorrowed: borrowed("seatStatusCalculatorBorrowed") });
    const occupied = occupant(seat);
    if (occupied) { data.replace = await confirmReplacement(occupied); if (!data.replace) return; }
    await dashboardAction(mainMode === "timer" ? "createTimer" : "createSession", data);
    ["seatInput", "studentInput", "testInput", "hoursInput", "minutesInput"].forEach(id => { $(id).value = ""; });
    $("seatStatusInput").checked = false; setBorrowed("calculatorBorrowed"); setBorrowed("seatStatusCalculatorBorrowed");
    setBorrowed("mainTimerAds"); setBorrowed("mainSessionAds");
  });
}

async function releaseClaim() {
  if (!selectedClaim) return;
  const old = selectedClaim; selectedClaim = null;
  try { await dashboardAction("releaseSeat", old); await cancelClaimDisconnect(); }
  catch { /* Expiry and onDisconnect also release abandoned selections. */ }
}
let quickReleaseTask = Promise.resolve();
const quickClaim = createQuickSeatClaim({
  pending({ lab, seat }) {
    $("quickSeatLabInput").value = lab; $("quickSeatSeatInput").value = seat;
    $('quickSeatTitle').textContent = `Add to Seat ${seatBadgeLabel(seat)}`;
    ["quickSeatStudentInput", "quickSeatTestInput", "quickSeatHoursInput", "quickSeatMinutesInput"].forEach(id => { $(id).value = ""; });
    $("quickSeatStatusInput").checked = false; setBorrowed("quickCalculatorBorrowed"); setBorrowed("quickSeatStatusCalculatorBorrowed");
    setBorrowed("quickTimerAds"); setBorrowed("quickSessionAds");
    $("quickSeatTestTypeInput").value = "CNA"; setQuickMode("timer"); updateSessionFields("quick");
    $("quickSeatError").textContent = ""; $("quickSeatClaimStatus").textContent = "Confirming seat availability...";
    $("saveQuickSeatTimerBtn").disabled = true;
    modal("seatQuickAddModal").show();
  },
  async acquire(selection) {
    await quickReleaseTask;
    if (selectedClaim) await releaseClaim();
    await dashboardAction("claimSeat", selection);
  },
  async release(selection) {
    await dashboardAction("releaseSeat", selection);
    await cancelClaimDisconnect();
  },
  ready(selection) {
    selectedClaim = selection;
    $("quickSeatClaimStatus").textContent = "";
    $("saveQuickSeatTimerBtn").disabled = false;
  },
  failed(error) {
    $("quickSeatClaimStatus").textContent = "";
    $("quickSeatError").textContent = error.message;
  }
});
async function openQuickSeat(seat, button) {
  if ($("seatQuickAddModal").classList.contains("show") || $("seatQuickAddModal").getAttribute("aria-modal") === "true") return;
  await pending(button, () => quickClaim.open({ lab: seat[0], seat }));
}
$("seatQuickAddModal").addEventListener("hide.bs.modal", () => { quickClaim.cancel(); $("saveQuickSeatTimerBtn").disabled = true; });
$("seatQuickAddModal").addEventListener("hidden.bs.modal", () => { quickReleaseTask = releaseClaim(); setBorrowed("quickCalculatorBorrowed"); setBorrowed("quickSeatStatusCalculatorBorrowed"); setBorrowed("quickTimerAds"); setBorrowed("quickSessionAds"); });
setInterval(async () => {
  if (!selectedClaim || claimBusy || $("saveQuickSeatTimerBtn").disabled) return;
  claimBusy = true;
  try { await dashboardAction("claimSeat", selectedClaim); }
  catch (error) { modal("seatQuickAddModal").hide(); notify(error.message, true); }
  finally { claimBusy = false; }
}, 25_000);
$("saveQuickSeatTimerBtn").addEventListener("click", event => pending(event.currentTarget, async () => {
  if (!selectedClaim) throw new Error("This selection expired. Choose the seat again.");
  const data = { ...selectedClaim, student: $("quickSeatStudentInput").value.trim(), ads: quickMode === "timer" ? borrowed("quickTimerAds") : sessionAds("quick") };
  if (quickMode === "timer") Object.assign(data, { test: $("quickSeatTestInput").value.trim(), requestedSeconds: requestedSeconds("quickSeatHoursInput", "quickSeatMinutesInput"), calculatorBorrowed: borrowed("quickCalculatorBorrowed") });
  else Object.assign(data, { testType: $("quickSeatTestTypeInput").value, status: $("quickSeatStatusInput").checked ? "Reserved" : "Occupied", instructorLastName: $("quickSessionInstructorInput").value, calculatorBorrowed: borrowed("quickSeatStatusCalculatorBorrowed") });
  await dashboardAction(quickMode === "timer" ? "createTimer" : "createSession", data); modal("seatQuickAddModal").hide();
}, $("quickSeatError")));

function setMainMode(mode) {
  mainMode = mode;
  $("timerModeBtn").classList.toggle("active", mode === "timer"); $("seatStatusModeBtn").classList.toggle("active", mode === "session");
  $("formTitle").textContent = mode === "timer" ? "Add New Timer" : "Add Session";
  ["timerFields", "testOptionalField", "timerTimeFields", "calculatorBorrowedField"].forEach(id => $(id).classList.toggle("d-none", mode !== "timer"));
  $("seatStatusFields").classList.toggle("d-none", mode === "timer");
}
function setQuickMode(mode) {
  quickMode = mode;
  $("quickSeatTimerModeBtn").classList.toggle("active", mode === "timer"); $("quickSeatStatusModeBtn").classList.toggle("active", mode === "session");
  $("quickSeatTimerFields").classList.toggle("d-none", mode !== "timer"); $("quickSeatStatusFields").classList.toggle("d-none", mode === "timer");
  $("saveQuickSeatTimerBtn").textContent = mode === "timer" ? "Add Timer" : "Add Session";
}
function updateInstructorOptions() {
  ["sessionInstructorInput", "quickSessionInstructorInput", "editSessionInstructorInput"].forEach(id => {
    const selected = $(id).value;
    $(id).replaceChildren(new Option("Select instructor", ""), ...(displaySettings.untimedInstructors || ["Thoele", "Shryock"]).map(name => new Option(name, name)));
    $(id).value = selected;
  });
}
function sessionAds(prefix) {
  const type = $(prefix === "quick" ? "quickSeatTestTypeInput" : prefix === "edit" ? "editSessionTypeInput" : "testTypeInput").value;
  return sessionSupportsAds(type) ? borrowed(prefix === "quick" ? "quickSessionAds" : prefix === "edit" ? "editSessionAds" : "mainSessionAds") : undefined;
}
function updateSessionFields(prefix) {
  const type = $(prefix === "quick" ? "quickSeatTestTypeInput" : prefix === "edit" ? "editSessionTypeInput" : "testTypeInput").value;
  $(prefix === "quick" ? "quickSessionInstructorField" : prefix === "edit" ? "editSessionInstructorField" : "sessionInstructorField").classList.toggle("d-none", type !== "Untimed");
  $(prefix === "quick" ? "quickSeatStatusCalculatorBorrowedField" : prefix === "edit" ? "editSessionCalculatorField" : "seatStatusCalculatorBorrowedField").classList.toggle("d-none", !["Placement", "Untimed"].includes(type));
  const ads = document.querySelector(`input[name="${prefix === "quick" ? "quickSessionAds" : prefix === "edit" ? "editSessionAds" : "mainSessionAds"}"]`);
  const available = sessionSupportsAds(type);
  ads.closest(".ads-choice-field").hidden = !available;
  ads.disabled = !available;
  if (!available) ads.checked = false;
}

function openEditTimer(id) {
  const timer = timers.find(item => item.id === id); if (!timer) return;
  if (!timer.paused) { notify("Pause this timer before editing.", true); return; }
  editingTimer = { id, revision: timer.revision || 0 };
  $("editLabInput").value = timer.lab; $("editSeatInput").value = timer.seat; $("editStudentInput").value = timer.student; $("editTestInput").value = timer.test;
  editDuration = getRemainingSeconds(timer);
  $("editHoursInput").value = Math.floor(editDuration / 3600); $("editMinutesInput").value = Math.floor(editDuration / 60) % 60; $("editSecondsInput").value = editDuration % 60;
  setBorrowed("editTimerAds", timer.flag === "ADS");
  setBorrowed("editCalculatorBorrowed", timer.calculatorBorrowed); $("editTimerError").textContent = ""; modal("editTimerModal").show();
}
$("saveEditTimerBtn").addEventListener("click", event => pending(event.currentTarget, async () => {
  if (!editingTimer) return;
  const duration = requestedSeconds("editHoursInput", "editMinutesInput", "editSecondsInput");
  await dashboardAction("editTimer", { ...editingTimer, lab: $("editLabInput").value, seat: $("editSeatInput").value, student: $("editStudentInput").value.trim(), test: $("editTestInput").value.trim(), requestedSeconds: duration, changeDuration: duration !== editDuration, calculatorBorrowed: borrowed("editCalculatorBorrowed"), ads: borrowed("editTimerAds") });
  modal("editTimerModal").hide();
}, $("editTimerError")));
function openEditSession(id) {
  const item = sessions.find(session => session.id === id); if (!item) return;
  editingSession = { id, revision: item.revision || 0 };
  $("editSessionLabInput").value = item.lab; $("editSessionSeatInput").value = item.seat; $("editSessionStudentInput").value = item.student || "";
  $("editSessionTypeInput").value = item.testType; $("editSessionStatusInput").checked = item.status === "Reserved";
  $("editSessionInstructorInput").value = item.instructorLastName || ""; setBorrowed("editSessionCalculatorBorrowed", item.calculatorBorrowed);
  setBorrowed("editSessionAds", item.flag === "ADS");
  $("editSessionError").textContent = ""; updateSessionFields("edit"); modal("editSessionModal").show();
}
$("saveEditSessionBtn").addEventListener("click", event => pending(event.currentTarget, async () => {
  if (!editingSession) return;
  await dashboardAction("editSession", { ...editingSession, lab: $("editSessionLabInput").value, seat: $("editSessionSeatInput").value, student: $("editSessionStudentInput").value.trim(), testType: $("editSessionTypeInput").value, status: $("editSessionStatusInput").checked ? "Reserved" : "Occupied", instructorLastName: $("editSessionInstructorInput").value, calculatorBorrowed: borrowed("editSessionCalculatorBorrowed"), ads: sessionAds("edit") });
  modal("editSessionModal").hide();
}, $("editSessionError")));

function deleteEntry(kind, id, button) {
  const item = findEntry(kind, id); if (!item) return;
  const remove = () => dashboardAction(kind === "timer" ? "deleteTimer" : "deleteSession", { id, revision: item.revision || 0 });
  if (kind === "seatStatus" && !item.calculatorBorrowed) return pending(button, remove);
  $("deleteTimerMessage").textContent = `Remove ${kind === "timer" ? "timer" : "session"} for ${item.seat} - ${item.student || item.testType}?${item.calculatorBorrowed ? "\nConfirm the borrowed calculator has been returned." : ""}`;
  $("confirmDeleteTimerBtn").onclick = event => pending(event.currentTarget, async () => { await remove(); modal("deleteTimerModal").hide(); }); modal("deleteTimerModal").show();
}
document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]"); if (!button || button.disabled) return;
  const { action, id, kind = "timer", seat } = button.dataset;
  if (action === "toggle") command(button, "toggleTimer", { id });
  else if (action === "add-five") command(button, "addFive", { id });
  else if (action === "add-seat") openQuickSeat(seat, button);
  else if (action === "edit-timer") openEditTimer(id);
  else if (action === "edit-session") openEditSession(id);
  else if (action === "delete") deleteEntry(kind, id, button);
  else if (action === "check-in") command(button, "checkInSession", { id });
  else if (action === "flag") { const item = findEntry(kind, id); if (!item) return; flagTarget = { kind, id }; $("flagSelectInput").value = item.flag || "none"; $("flagModalMessage").textContent = `Set flag for ${item.seat} - ${item.student || item.testType}`; modal("flagModal").show(); }
  else if (action === "edit-announcement") openAnnouncement(id);
  else if (action === "delete-announcement") command(button, "deleteAnnouncement", { id });
});
$("saveFlagBtn").addEventListener("click", event => pending(event.currentTarget, async () => { if (flagTarget) await dashboardAction("setFlag", { ...flagTarget, flag: $("flagSelectInput").value }); modal("flagModal").hide(); }));

function renderAnnouncements() {
  $("announcementBannerContainer").innerHTML = announcements.filter(item => !item.expiresAtMs || item.expiresAtMs > Date.now()).map(item => {
    const priority = item.priority === 'critical' ? 'danger' : ["info", "warning", "danger"].includes(item.priority) ? item.priority : "info";
    const [icon, label] = priority === "danger" ? ["circle-alert", "Urgent"] : priority === "warning" ? ["triangle-alert", "Important"] : ["megaphone", "Announcement"];
    return `<div class="announcement-banner announcement-${priority}"><i class="announcement-symbol" data-lucide="${icon}" aria-hidden="true"></i><div class="announcement-copy"><span class="announcement-label">${label}</span><div>${safeMarkdown(item.text, true)}</div>${item.expiresAtMs ? `<div class="announcement-expiration">Expires ${esc(dateTime(item.expiresAtMs))}</div>` : ""}</div>${hasRole("Elevated") ? `<div class="announcement-controls">${iconButton("edit-announcement", item.id, "pencil", "Edit announcement", "resource-edit-btn")}${iconButton("delete-announcement", item.id, "trash-2", "Delete announcement", "resource-delete-btn")}</div>` : ""}</div>`;
  }).join(""); refreshIcons($("announcementBannerContainer"));
}
function openAnnouncement(id) {
  if (!hasRole("Elevated")) return;
  const item = id ? announcements.find(entry => entry.id === id) : null; editingAnnouncement = item?.id || null;
    $("announcementTextInput").value = item?.text || ""; $("announcementPriorityInput").value = item?.priority === 'critical' ? 'danger' : ['info', 'warning', 'danger'].includes(item?.priority) ? item.priority : 'info';
  $("announcementExpirationInput").value = item?.expiresAtMs ? new Date(item.expiresAtMs - new Date(item.expiresAtMs).getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : ""; modal("announcementModal").show();
}
$("addAnnouncementBtn").addEventListener("click", () => openAnnouncement());
$("saveAnnouncementBtn").addEventListener("click", event => pending(event.currentTarget, async () => { await dashboardAction("saveAnnouncement", { id: editingAnnouncement, text: $("announcementTextInput").value.trim(), priority: $("announcementPriorityInput").value, expiresAtMs: $("announcementExpirationInput").value ? new Date($("announcementExpirationInput").value).getTime() : null }); modal("announcementModal").hide(); }));

$("timerModeBtn").addEventListener("click", () => setMainMode("timer")); $("seatStatusModeBtn").addEventListener("click", () => setMainMode("session"));
const activityTabs = [...document.querySelectorAll("[data-activity-view]")];
function selectActivity(button) {
  activityView = button.dataset.activityView;
  activityTabs.forEach(tab => { const selected = tab === button; tab.classList.toggle("active", selected); tab.setAttribute("aria-selected", String(selected)); tab.tabIndex = selected ? 0 : -1; });
  $("activityListPane").setAttribute("aria-labelledby", button.id);
  $("activityListPane").scrollTop = 0; renderTimers();
}
activityTabs.forEach((button, index) => {
  button.addEventListener("click", () => selectActivity(button));
  button.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? activityTabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + activityTabs.length) % activityTabs.length;
    activityTabs[next].focus(); selectActivity(activityTabs[next]);
  });
});
for (const id of ["activityLab", "activitySort"]) $(id).addEventListener("change", () => { $("activityListPane").scrollTop = 0; renderTimers(); });
try { $("manualEntry").open = localStorage.getItem("dashboardManualEntryOpen") === "true"; } catch {}
$("manualEntry").addEventListener("toggle", () => { try { localStorage.setItem("dashboardManualEntryOpen", String($("manualEntry").open)); } catch {} sizeWorkspace(); });
let workspaceFrame;
function sizeWorkspace() {
  cancelAnimationFrame(workspaceFrame);
  workspaceFrame = requestAnimationFrame(() => {
    const mapPanel = document.querySelector("#dashboardWorkspace > section:last-child > .panel");
    document.documentElement.style.setProperty("--workspace-height", `${mapPanel.getBoundingClientRect().height}px`);
    const list = $("activityListPane");
    document.documentElement.style.setProperty("--activity-scrollbar-width", `${list.offsetWidth - list.clientWidth}px`);
  });
}
const workspaceObserver = new ResizeObserver(sizeWorkspace);
workspaceObserver.observe(document.querySelector(".app-header"));
workspaceObserver.observe(document.querySelector(".footer"));
workspaceObserver.observe($("announcementBannerContainer"));
workspaceObserver.observe($("manualEntry"));
workspaceObserver.observe(document.querySelector("#dashboardWorkspace > section:last-child > .panel"));
workspaceObserver.observe($("activityListPane"));
window.addEventListener("resize", sizeWorkspace); sizeWorkspace();
$("quickSeatTimerModeBtn").addEventListener("click", () => setQuickMode("timer")); $("quickSeatStatusModeBtn").addEventListener("click", () => setQuickMode("session"));
$("startTimerBtn").addEventListener("click", event => createMain(event.currentTarget)); $("addSeatStatusBtn").addEventListener("click", event => createMain(event.currentTarget));
$("testTypeInput").addEventListener("change", () => updateSessionFields("main")); $("quickSeatTestTypeInput").addEventListener("change", () => updateSessionFields("quick")); $("editSessionTypeInput").addEventListener("change", () => updateSessionFields("edit"));
document.querySelectorAll(".map-btn").forEach(button => button.addEventListener("click", () => { document.querySelectorAll(".map-btn").forEach(item => { item.classList.toggle("active", item === button); item.setAttribute('aria-pressed', String(item === button)); }); activeLab = button.dataset.lab; $("mapTitle").textContent = `Lab ${activeLab}`; renderSeats(); }));
$("openTimerWindowBtn").addEventListener("click", () => { const opened = window.open(new URL("active-timers.html", document.baseURI).href, "hcActiveTimers", "popup,width=1100,height=760"); if (opened) opened.focus(); else notify("Allow pop-ups for this site to open the timer display.", true); });

const autocomplete = ["testInput", "editTestInput", "quickSeatTestInput"].map(id => setupInstructorAutocomplete($(id), () => instructors));
const onReadError = error => notify(`Live data is unavailable: ${error.message}`, true);
onOperationalValue("timers", snapshot => { timers = snapshotRecords(snapshot).filter(item => typeof item.seat === "string"); renderTimers(); renderSeats(); alarm.setTimers(timers); }, onReadError);
onOperationalValue("seatStatuses", snapshot => { sessions = snapshotRecords(snapshot).filter(item => typeof item.seat === "string"); renderSessions(); renderSeats(); }, onReadError);
onOperationalValue("seatClaims", snapshot => { claims = snapshot.val() || {}; renderSeats(); }, onReadError);
onValue(ref(db, "announcements"), snapshot => { announcements = snapshotRecords(snapshot); renderAnnouncements(); }, onReadError);
onValue(ref(db, "instructors"), snapshot => { instructors = [...new Set(snapshotRecords(snapshot).map(item => String(item.lastName || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)); autocomplete.forEach(render => render()); }, onReadError);
onValue(ref(db, "presence"), snapshot => renderOnlineStaff(snapshot.val(), currentProfile.uid), onReadError);
onValue(ref(db, ".info/connected"), snapshot => {
  const connected = snapshot.val() === true;
  renderSyncStatus(connected, { status: $('syncStatus'), warning: $('syncWarning'), dot: document.querySelector('.footer .sync-dot'), demo: db.demoOnly === true });
  if (connected && selectedClaim) { const claim = selectedClaim; dashboardAction("claimSeat", claim).catch(error => { modal("seatQuickAddModal").hide(); notify(error.message, true); }); }
});
document.addEventListener("dashboard-settings", updateInstructorOptions); document.addEventListener("dashboard-profile", renderAnnouncements);
updateInstructorOptions(); updateSessionFields("main"); updateSessionFields("quick"); setInterval(refreshTimers, 1000); setInterval(renderAnnouncements, 30_000); refreshTimers();

window.addEventListener("message", async event => {
  if (event.source !== window || event.origin !== location.origin || event.data?.source !== "testing-center-extension") return;
  const { action, requestId, data = {} } = event.data;
  const reply = payload => window.postMessage({ source: "testing-center-dashboard", action: "extensionResponse", requestId, ...payload }, location.origin);
  if (action === "requestSeatMap") { reply({ ok: true, data: { activeLab, timers, seatStatuses: sessions, seatClaims: claims, instructorLastNames: instructors, untimedInstructors: displaySettings.untimedInstructors || ["Thoele", "Shryock"] } }); return; }
  if (!["quickAddTimer", "quickAddSeatStatus"].includes(action)) return;
  try {
    const payload = { ...data, seat: normalizeSeat(data.lab, data.seat) };
    if (action === "quickAddTimer") payload.requestedSeconds = durationSeconds(data.hours, data.minutes);
    await dashboardAction(action === "quickAddTimer" ? "createTimer" : "createSession", payload); reply({ ok: true });
  } catch (error) { reply({ ok: false, error: error.message }); }
});
$("sidebarToggleBtn")?.addEventListener("click", () => { $("appSidebar").classList.add("open"); $("sidebarOverlay").classList.add("show"); });
function closeSidebar() { $("appSidebar").classList.remove("open"); $("sidebarOverlay").classList.remove("show"); }
$("sidebarCloseBtn")?.addEventListener("click", closeSidebar); $("sidebarOverlay")?.addEventListener("click", closeSidebar); $("sidebarHelpBtn")?.addEventListener("click", () => { closeSidebar(); modal("helpModal").show(); });
for (const [file, id] of [["help.md", "helpContent"], ["changelog.md", "changeLogContent"]]) fetch(`assets/data/${file}`).then(response => { if (!response.ok) throw new Error("Could not load content."); return response.text(); }).then(content => { $(id).innerHTML = safeMarkdown(content); }).catch(() => { $(id).textContent = "Content is unavailable."; });
document.addEventListener("click", event => { if (event.target.closest('a[href="#changelog"]')) { event.preventDefault(); modal("helpModal").show(); bootstrap.Tab.getOrCreateInstance(document.querySelector('[data-bs-target="#changelogMarkdownPane"]')).show(); } });
const helpBody = document.querySelector("#helpModal .modal-body"); helpBody?.addEventListener("scroll", () => { $("helpBackToTopBtn").style.display = helpBody.scrollTop > 150 ? "block" : "none"; }); $("helpBackToTopBtn")?.addEventListener("click", () => helpBody.scrollTo({ top: 0, behavior: "smooth" }));
$("dismissStartupSoundBtn").addEventListener("click", async () => { if (await alarm.enableSound()) { sessionStorage.setItem("startupSoundReminderDismissed", "true"); modal("startupSoundModal").hide(); } });
if (sessionStorage.getItem("startupSoundReminderDismissed") !== "true") setTimeout(() => modal("startupSoundModal").show(), 400);
document.querySelectorAll(".app-version").forEach(element => { element.textContent = APP_VERSION; });
setupDashboardActions(db); renderTimers(); renderSessions(); renderSeats();
