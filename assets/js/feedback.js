import { db } from "./firebase.js";
import { ref, push, set, update, onValue, serverTimestamp } from "../vendor/firebase-database.js";
import { escapeHtml as esc, pending, notify } from "./safe-ui.js";
import { APP_VERSION } from "./update-check.mjs";
import { FEEDBACK_TYPES, FEEDBACK_STATUSES, feedbackInput, feedbackReview, feedbackPage } from "./feedback-model.mjs";

const options = values => values.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join("");
const date = value => new Date(value).toLocaleString();
const records = snapshot => Object.entries(snapshot.val() || {}).map(([id, item]) => ({ ...item, id }));
const statusLabel = item => `<span class="feedback-status" data-status="${esc(item.status)}">${esc(item.status)}</span>`;
let mounted = false;

function submissionDetail(item) {
  return `<div class="feedback-meta">${esc(item.type)} · ${esc(date(item.createdAtMs))} ${statusLabel(item)}</div>
    <p class="feedback-copy">${esc(item.description)}</p>
    ${item.response ? `<div class="feedback-reply"><strong>${esc(item.responseName)} replied</strong><p class="feedback-copy">${esc(item.response)}</p><small>${esc(date(item.reviewedAtMs))}</small></div>` : '<p class="text-secondary-custom small">No response yet.</p>'}`;
}

function pager(host, render) {
  host.innerHTML = '<button type="button" class="btn btn-sound" aria-label="Previous feedback page">Previous</button><span aria-live="polite"></span><button type="button" class="btn btn-sound" aria-label="Next feedback page">Next</button>';
  const [previous, next] = host.querySelectorAll("button");
  previous.addEventListener("click", () => render(-1));
  next.addEventListener("click", () => render(1));
  return result => {
    previous.disabled = result.page === 0;
    next.disabled = result.page + 1 === result.pages;
    host.querySelector("span").textContent = `Page ${result.page + 1} of ${result.pages} · ${result.total} submissions`;
  };
}

export function setupFeedback(profile) {
  if (mounted || document.body.classList.contains("timer-window-body")) return;
  const menu = document.getElementById("appSidebar");
  if (!menu) return;
  mounted = true;
  const button = document.createElement("button");
  button.type = "button"; button.className = "sidebar-action-btn"; button.textContent = "Feedback";
  menu.appendChild(button);
  const element = document.createElement("div");
  element.className = "modal fade"; element.id = "feedbackModal"; element.tabIndex = -1;
  element.setAttribute("aria-labelledby", "feedbackTitle");
  element.innerHTML = `<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg"><div class="modal-content alarm-modal">
    <div class="modal-header"><h2 class="modal-title" id="feedbackTitle">Feedback</h2><button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button></div>
    <div class="modal-body"><div class="feedback-tabs" role="group" aria-label="Feedback views"><button type="button" class="btn btn-sound active" data-feedback-view="new">New Feedback</button><button type="button" class="btn btn-sound" data-feedback-view="mine">My Submissions</button></div>
    <form id="feedbackForm"><p class="text-secondary-custom small">Please do not include student information, passwords, or other sensitive details.</p>
    <label class="form-label" for="feedbackType">Type</label><select class="form-select" id="feedbackType">${options(FEEDBACK_TYPES)}</select>
    <label class="form-label mt-3" for="feedbackSubject">Subject</label><input class="form-control" id="feedbackSubject" required maxlength="120" />
    <label class="form-label mt-3" for="feedbackDescription">Description</label><textarea class="form-control" id="feedbackDescription" rows="5" required maxlength="4000"></textarea>
    <p class="text-secondary-custom small mt-2">Your name, dashboard version, page, and browser are included with your submission.</p>
    <p id="feedbackError" class="password-error" role="alert"></p><button type="submit" class="btn btn-primary-custom">Submit Feedback</button></form>
    <section id="myFeedback" hidden><div id="myFeedbackRows"></div><div class="feedback-pagination" id="myFeedbackPager"></div></section></div></div></div>`;
  document.body.appendChild(element);
  const modal = new bootstrap.Modal(element);
  const $ = id => element.querySelector(`#${id}`);
  let entries = [], page = 0, stop;
  const updatePager = pager($("myFeedbackPager"), delta => { page += delta; render(); });
  function render() {
    const result = feedbackPage(entries, { page }); page = result.page;
    $("myFeedbackRows").innerHTML = result.rows.map(item => `<details class="feedback-entry"><summary><strong>${esc(item.subject)}</strong> ${statusLabel(item)}</summary>${submissionDetail(item)}</details>`).join("") || '<p class="text-secondary-custom py-3">No submissions yet.</p>';
    updatePager(result);
  }
  function select(view) {
    $("feedbackForm").hidden = view !== "new"; $("myFeedback").hidden = view !== "mine";
    element.querySelectorAll("[data-feedback-view]").forEach(item => item.classList.toggle("active", item.dataset.feedbackView === view));
  }
  element.querySelectorAll("[data-feedback-view]").forEach(item => item.addEventListener("click", () => select(item.dataset.feedbackView)));
  button.addEventListener("click", () => {
    menu.classList.remove("open"); document.getElementById("sidebarOverlay")?.classList.remove("show");
    document.getElementById("sidebarToggleBtn")?.setAttribute("aria-expanded", "false"); modal.show();
  });
  element.addEventListener("show.bs.modal", () => {
    stop?.();
    stop = onValue(ref(db, `feedback/${profile.uid}`), snapshot => { entries = records(snapshot); render(); }, error => { $("myFeedbackRows").textContent = "Could not load submissions."; notify(error.message, true); });
  });
  element.addEventListener("hidden.bs.modal", () => { stop?.(); stop = null; });
  $("feedbackForm").addEventListener("submit", event => {
    event.preventDefault();
    pending(event.currentTarget.querySelector('[type="submit"]'), async () => {
      const input = feedbackInput({ type: $("feedbackType").value, subject: $("feedbackSubject").value, description: $("feedbackDescription").value });
      await set(push(ref(db, `feedback/${profile.uid}`)), { ...input, authorUid: profile.uid, authorName: profile.name, createdAtMs: serverTimestamp(),
        version: APP_VERSION, page: location.pathname.split("/").pop() || "index.html", browser: navigator.userAgent.slice(0, 512),
        status: "New", response: "", responseBy: "", responseName: "", reviewedAtMs: 0 });
      $("feedbackForm").reset(); page = 0; select("mine"); notify("Feedback submitted. Thank you!");
    }, $("feedbackError"));
  });
}

export function setupAdminFeedback(profile) {
  const tabs = document.querySelector(".admin-tabs"), workspace = document.querySelector(".admin-workspace");
  if (!tabs || !workspace) return;
  const tab = document.createElement("button"); tab.type = "button"; tab.dataset.adminTab = "feedback";
  tab.innerHTML = '<i data-lucide="message-square"></i>Feedback'; tabs.appendChild(tab);
  const section = document.createElement("section"); section.id = "admin-feedback"; section.className = "admin-view"; section.hidden = true;
  section.innerHTML = `<div class="admin-toolbar"><input type="search" class="form-control" id="adminFeedbackSearch" placeholder="Search feedback or employee" aria-label="Search feedback" />
    <select id="adminFeedbackType" class="form-select" aria-label="Feedback type"><option value="">All types</option>${options(FEEDBACK_TYPES)}</select>
    <select id="adminFeedbackStatus" class="form-select" aria-label="Feedback status"><option value="">All statuses</option>${options(FEEDBACK_STATUSES)}</select></div>
    <p id="adminFeedbackError" class="password-error" role="alert"></p><div id="adminFeedbackRows"></div><div class="feedback-pagination" id="adminFeedbackPager"></div>`;
  workspace.appendChild(section);
  const $ = id => section.querySelector(`#${id}`);
  let entries = [], page = 0, subscribed = false;
  const updatePager = pager($("adminFeedbackPager"), delta => { page += delta; render(); });
  function render() {
    // Preserve replies being drafted when a live submission arrives.
    const drafts = new Map([...section.querySelectorAll("[data-feedback-review]")].map(form => [form.dataset.feedbackReview, { status: form.elements.status.value, response: form.elements.response.value, open: form.closest("details").open }]));
    const result = feedbackPage(entries, { page, type: $("adminFeedbackType").value, status: $("adminFeedbackStatus").value, search: $("adminFeedbackSearch").value }); page = result.page;
    $("adminFeedbackRows").innerHTML = result.rows.map(item => `<details class="feedback-entry"><summary><strong>${esc(item.subject)}</strong><span>${esc(item.authorName)} ${statusLabel(item)}</span></summary>
      ${submissionDetail(item)}<p class="feedback-meta">Version ${esc(item.version)} · ${esc(item.page)}<br>${esc(item.browser)}</p>
      <form data-feedback-review="${esc(item.id)}" data-owner="${esc(item.authorUid)}"><label class="form-label" for="status-${esc(item.id)}">Status</label><select name="status" id="status-${esc(item.id)}" class="form-select">${options(FEEDBACK_STATUSES)}</select>
      <label class="form-label mt-3" for="response-${esc(item.id)}">Response to employee</label><textarea name="response" id="response-${esc(item.id)}" class="form-control" rows="3" maxlength="4000"></textarea>
      <p class="password-error mt-2" role="alert"></p><button type="submit" class="btn btn-primary-custom">Save Review</button></form></details>`).join("") || '<p class="text-secondary-custom py-3">No matching feedback.</p>';
    section.querySelectorAll("[data-feedback-review]").forEach(form => {
      const item = entries.find(entry => entry.id === form.dataset.feedbackReview), draft = drafts.get(item.id);
      form.elements.status.value = draft?.status ?? item.status; form.elements.response.value = draft?.response ?? item.response;
      form.closest("details").open = draft?.open || false;
      form.addEventListener("submit", event => {
        event.preventDefault();
        pending(form.querySelector('[type="submit"]'), async () => {
          const review = feedbackReview({ status: form.elements.status.value, response: form.elements.response.value });
          await update(ref(db, `feedback/${form.dataset.owner}/${form.dataset.feedbackReview}`), { ...review, responseBy: profile.uid, responseName: profile.name, reviewedAtMs: serverTimestamp() });
          notify("Feedback review saved.");
        }, form.querySelector('[role="alert"]'));
      });
    });
    updatePager(result);
  }
  for (const id of ["adminFeedbackSearch", "adminFeedbackType", "adminFeedbackStatus"]) $(id).addEventListener(id.endsWith("Search") ? "input" : "change", () => { page = 0; render(); });
  tab.addEventListener("click", () => {
    if (subscribed) return;
    subscribed = true;
    onValue(ref(db, "feedback"), snapshot => {
      entries = Object.entries(snapshot.val() || {}).flatMap(([uid, items]) => Object.entries(items).map(([id, item]) => ({ ...item, id, authorUid: uid }))); render();
    }, error => { $("adminFeedbackError").textContent = error.message; });
  });
}
