import { onOperationalValue } from "./operational-data.js";
import { db } from "./firebase.js";
import { getDatabase, onValue, ref } from "../vendor/firebase-database.js";
import { requireSession } from "./session.js";
import { seatBadgeLabel } from "./seat-label.mjs";
import { snapshotRecords } from "./safe-ui.js";
import { getProjectedEndMs, getRemainingSeconds } from "./timer-closing.mjs";
import { timerIssue } from '../../functions/recovery.mjs';
import { getCompletionTransitions, getPageRotationMs, getTimerPage, MAX_TIMERS_PER_PAGE, sortTimersByCompletion } from "./timer-monitor.mjs";
await requireSession();
document.getElementById("accessMessage").hidden = true;
const timerWindow = document.getElementById("timerWindow");
timerWindow.hidden = false;
const list = document.getElementById("timerWindowList");
const count = document.getElementById("timerWindowCount");
const sync = document.getElementById("timerWindowSync");
const scaleOutput = document.getElementById("timerFontScale");
const fullScreenButton = document.getElementById("timerFullscreenBtn");
let timers = [];
let rows = new Map();
let currentPage = 0;
let pageCount = 1;
let lastPageTurn = Date.now();
let previousRemaining = new Map();
let completionHoldUntil = 0;

let fontScale = 200;

function setFontScale(value) {
  fontScale = Math.max(80, Math.min(200, value));
  document.documentElement.style.setProperty("--timer-scale", fontScale / 100);
  scaleOutput.textContent = `${fontScale}%`;
  if (timers.length) renderPage();
}

setFontScale(fontScale);

document.getElementById("decreaseTimerFont").addEventListener("click", () => {
  setFontScale(fontScale - 10);
});
document.getElementById("increaseTimerFont").addEventListener("click", () => {
  setFontScale(fontScale + 10);
});

fullScreenButton.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await timerWindow.requestFullscreen();
    }
  } catch {
    sync.textContent = "Full screen is unavailable in this browser.";
  }
});

document.addEventListener("fullscreenchange", () => {
  const isFullscreen = Boolean(document.fullscreenElement);
  fullScreenButton.setAttribute("aria-label", isFullscreen ? "Exit full screen" : "Enter full screen");
  fullScreenButton.setAttribute("aria-pressed", String(isFullscreen));
  fullScreenButton.title = isFullscreen ? "Exit full screen" : "Enter full screen";
});

function formatTime(seconds) {
  seconds = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;
  return [hours, minutes, remaining]
    .map(value => String(value).padStart(2, "0"))
    .join(":");
}

function cell(className, value) {
  const element = document.createElement("div");
  element.className = className;
  element.textContent = value || "-";
  return element;
}

function createRow(timer) {
  const row = document.createElement("div");
  row.className = "monitor-row";
  row.dataset.timerId = timer.id;

  const seat = cell("monitor-seat", seatBadgeLabel(timer.seat));
  if (timer.lab === "B") seat.classList.add("lab-b");
  row.appendChild(seat);
  row.appendChild(cell("monitor-name", timer.student));
  row.appendChild(cell("monitor-instructor", timer.test));

  const clock = document.createElement("div");
  clock.className = "monitor-clock";
  clock.appendChild(cell("monitor-time", "00:00:00"));
  row.appendChild(clock);
  row.appendChild(cell("monitor-end", "--"));
  return row;
}

function getPageSize() {
  if (!timers.length) return MAX_TIMERS_PER_PAGE;

  const longestName = timers.reduce((a, b) =>
    String(a.student || "").length >= String(b.student || "").length ? a : b
  ).student;
  const longestInstructor = timers.reduce((a, b) =>
    String(a.test || "").length >= String(b.test || "").length ? a : b
  ).test;
  const probe = createRow({ ...timers[0], student: longestName, test: longestInstructor });
  list.replaceChildren(probe);
  const rowHeight = probe.getBoundingClientRect().height;
  const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
  const available = list.clientHeight;
  list.replaceChildren();

  return Math.max(1, Math.min(
    MAX_TIMERS_PER_PAGE,
    Math.floor((available + gap - 2) / (rowHeight + gap))
  ));
}

function renderPage() {
  rows = new Map();
  count.textContent = `${timers.length} active`;

  if (!timers.length) {
    list.replaceChildren(cell("empty-state", "No active timers."));
    pageCount = 1;
    currentPage = 0;
    completionHoldUntil = 0;
    return;
  }

  const pageSize = getPageSize();
  const nextPageCount = Math.ceil(timers.length / pageSize);
  if (nextPageCount !== pageCount) lastPageTurn = Date.now();
  pageCount = nextPageCount;
  if (pageCount === 1) completionHoldUntil = 0;
  currentPage = Math.min(currentPage, pageCount - 1);

  const fragment = document.createDocumentFragment();
  for (const timer of getTimerPage(timers, currentPage, pageSize)) {
    const row = createRow(timer);
    rows.set(timer.id, row);
    fragment.appendChild(row);
  }
  list.replaceChildren(fragment);
  refreshTimers();
}

function refreshTimers() {
  for (const timer of timers) {
    const row = rows.get(timer.id);
    if (!row) continue;

    const remaining = getRemainingSeconds(timer);
    const time = row.querySelector(".monitor-time");
    const color = remaining <= 300 ? "red" : remaining <= 900 ? "orange" : "green";
    time.textContent = timerIssue(timer) ? 'Invalid timer' : formatTime(remaining);
    time.className = `monitor-time ${timer.paused ? "paused-timer" : color}`;
    row.querySelector(".monitor-end").textContent = timerIssue(timer) ? '-' : new Date(getProjectedEndMs(timer)).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit", timeZone: "America/Chicago"
    });
  }
}

function holdFirstPageOnCompletion(completed, nowMs) {
  if (!completed || pageCount <= 1) return false;
  currentPage = 0;
  completionHoldUntil = nowMs + 5000;
  lastPageTurn = nowMs;
  renderPage();
  return true;
}

onOperationalValue("timers", snapshot => {
  const nowMs = Date.now();
  const nextTimers = sortTimersByCompletion(snapshotRecords(snapshot), nowMs);
  const { completed, remainingById } = getCompletionTransitions(
    nextTimers, previousRemaining, nowMs, timers
  );
  timers = nextTimers;
  previousRemaining = remainingById;
  if (completionHoldUntil) currentPage = 0;
  renderPage();
  holdFirstPageOnCompletion(completed, nowMs);
}, () => {
  sync.textContent = "Timer data is unavailable.";
  sync.className = "timer-window-sync disconnected";
});

onValue(ref(db, ".info/connected"), snapshot => {
  const connected = snapshot.val() === true;
  sync.textContent = connected ? "Live · Synced" : "Disconnected";
  sync.className = `timer-window-sync ${connected ? "connected" : "disconnected"}`;
});

new ResizeObserver(() => {
  if (timers.length) renderPage();
}).observe(list);

setInterval(() => {
  const nowMs = Date.now();
  const { completed, remainingById } = getCompletionTransitions(timers, previousRemaining, nowMs);
  previousRemaining = remainingById;
  const sorted = sortTimersByCompletion(timers, nowMs);
  const orderChanged = sorted.some((timer, index) => timer.id !== timers[index]?.id);
  timers = sorted;

  if (holdFirstPageOnCompletion(completed, nowMs)) return;

  if (completionHoldUntil) {
    if (nowMs < completionHoldUntil) {
      if (orderChanged) renderPage();
      refreshTimers();
      return;
    }
    completionHoldUntil = 0;
    currentPage = pageCount > 1 ? 1 : 0;
    lastPageTurn = nowMs;
    renderPage();
    return;
  }

  if (orderChanged) renderPage();

  const rotationMs = getPageRotationMs(pageCount);
  if (rotationMs && nowMs - lastPageTurn >= rotationMs) {
    const elapsedPages = Math.floor((nowMs - lastPageTurn) / rotationMs);
    currentPage = (currentPage + elapsedPages) % pageCount;
    lastPageTurn += elapsedPages * rotationMs;
    renderPage();
  } else if (pageCount === 1) {
    lastPageTurn = nowMs;
  }

  refreshTimers();
}, 1000);
