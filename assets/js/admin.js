import { db } from "./firebase.js";
import { ref, query, orderByChild, limitToLast, onValue } from "../vendor/firebase-database.js";
import { currentProfile, displaySettings, hasRole, refreshIcons, requireSession } from "./session.js";
import { dashboardAction } from "./api.js";
import { escapeHtml as esc, notify, pending, snapshotRecords } from "./safe-ui.js";
import "./global-alarm.js";
import { setupAdminFeedback } from "./feedback.js";
import { setupRecovery } from './recovery.js';
await requireSession("Manager");
setupAdminFeedback(currentProfile);
setupRecovery();
const ACCOUNT_ADMIN_ENABLED = false;
const $ = id => document.getElementById(id);
const modal = id => bootstrap.Modal.getOrCreateInstance($(id));
$("addEmployeeBtn").disabled = !ACCOUNT_ADMIN_ENABLED;
$("addEmployeeBtn").title = "Employee accounts are managed in Firebase Console for now";
function setMenuOpen(open) {
  $("appSidebar").classList.toggle("open", open);
  $("sidebarOverlay").classList.toggle("show", open);
  $("sidebarToggleBtn").setAttribute("aria-expanded", String(open));
}
$("sidebarToggleBtn").addEventListener("click", () => setMenuOpen(true));
$("sidebarCloseBtn").addEventListener("click", () => setMenuOpen(false));
$("sidebarOverlay").addEventListener("click", () => setMenuOpen(false));
document.addEventListener("keydown", event => { if (event.key === "Escape") setMenuOpen(false); });
let users = [], logEntries = [], stopLog, passwordTarget = null, deleteTarget = null;
let logPage = 0, logCursors = [null], logNextCursor = null, logRequest = 0, logSearchTimer;
const roleOptions = () => ["Regular", "Elevated", "Manager", ...(hasRole("Developer") ? ["Developer"] : [])];

function control(action, user, icon, label, disabled = false, danger = false) {
  return `<button type="button" data-account-action="${action}" data-uid="${esc(user.uid)}" title="${label}" aria-label="${label} for ${esc(user.name)}"${disabled ? " disabled" : ""} class="${danger ? "danger" : ""}"><i data-lucide="${icon}"></i></button>`;
}
function renderUsers() {
  const search = $("employeeSearch").value.trim().toLowerCase(), filter = $("employeeStatusFilter").value;
  const filtered = users.filter(user => [user.name, user.email, user.role].join(" ").toLowerCase().includes(search) && (filter === "all" || user.active === (filter === "active")));
  $("employeeCount").textContent = `${filtered.length} employees`;
  $("employeeRows").innerHTML = filtered.map(user => {
    const restricted = !ACCOUNT_ADMIN_ENABLED || user.protected || (user.role === "Developer" && !hasRole("Developer"));
    const self = user.uid === currentProfile.uid;
    const options = [...new Set([...roleOptions(), user.role])];
    return `<tr><td><strong>${esc(user.name)}</strong>${user.protected ? '<span class="employee-subtext">Protected Developer</span>' : ""}</td><td>${esc(user.email)}<span class="employee-subtext">${esc(user.email.split("@")[0])}</span></td><td><select class="form-select" data-role-uid="${esc(user.uid)}" aria-label="Role for ${esc(user.name)}"${restricted || self ? " disabled" : ""}>${options.map(role => `<option value="${role}"${role === user.role ? " selected" : ""}>${role}</option>`).join("")}</select></td><td><span class="access-state ${user.active ? "" : "disabled"}">${user.active ? "Active" : "Disabled"}</span></td><td><div class="employee-controls">${control("reset", user, "mail", "Send password reset", restricted)}${control("password", user, "key-round", "Replace password", restricted)}${control("active", user, user.active ? "user-round-x" : "user-round-check", user.active ? "Disable access" : "Reactivate access", restricted || self)}${control("delete", user, "trash-2", "Delete employee", restricted || self, true)}</div></td></tr>`;
  }).join("") || '<tr><td colspan="5" class="text-secondary-custom py-4">No employees found.</td></tr>';
  refreshIcons();
}
async function loadUsers() { const result = await dashboardAction("listUsers"); users = result.users.sort((a, b) => a.name.localeCompare(b.name)); renderUsers(); }
$("employeeSearch").addEventListener("input", renderUsers); $("employeeStatusFilter").addEventListener("change", renderUsers);
$("refreshEmployeesBtn").addEventListener("click", event => pending(event.currentTarget, loadUsers, $("adminError")));
$("addEmployeeBtn").addEventListener("click", () => { $("employeeForm").reset(); $("employeeRole").replaceChildren(...roleOptions().map(role => new Option(role, role))); $("employeeFormError").textContent = ""; modal("employeeModal").show(); });

async function sendReset(uid) {
  const result = await dashboardAction("resetUserPassword", { uid });
  $("resetLinkMessage").textContent = result.message;
  $("localResetLink").hidden = !result.resetLink;
  if (result.resetLink) $("localResetLink").href = result.resetLink;
  modal("resetLinkModal").show();
}
$("employeeForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = event.currentTarget;
  pending(form.querySelector('[type="submit"]'), async () => {
    const send = $("employeeSendReset").checked;
    const result = await dashboardAction("createUser", { name: $("employeeName").value.trim(), email: $("employeeEmail").value.trim(), role: $("employeeRole").value, password: $("employeePassword").value });
    $("employeePassword").value = ""; modal("employeeModal").hide(); await loadUsers();
    if (send) { try { await sendReset(result.uid); } catch (error) { notify(`Employee created. ${error.message}`, true); } }
  }, $("employeeFormError"));
});
document.addEventListener("change", event => {
  const select = event.target.closest("[data-role-uid]"); if (!select) return;
  pending(select, async () => { await dashboardAction("setUserRole", { uid: select.dataset.roleUid, role: select.value }); await loadUsers(); }, $("adminError"));
});
document.addEventListener("click", event => {
  const button = event.target.closest("[data-account-action]"); if (!button || button.disabled) return;
  const user = users.find(item => item.uid === button.dataset.uid); if (!user) return;
  const action = button.dataset.accountAction;
  if (action === "reset") pending(button, () => sendReset(user.uid), $("adminError"));
  if (action === "active") pending(button, async () => { await dashboardAction("setUserActive", { uid: user.uid, active: !user.active }); await loadUsers(); }, $("adminError"));
  if (action === "password") { passwordTarget = user.uid; $("replacePasswordName").textContent = user.name; $("replacementPassword").value = ""; $("replacementPasswordError").textContent = ""; modal("replacePasswordModal").show(); }
  if (action === "delete") { deleteTarget = user.uid; $("deleteEmployeeMessage").textContent = `Permanently delete ${user.name}? Type ${user.email} to confirm. History and action records will be kept.`; $("deleteEmployeeEmail").value = ""; $("deleteEmployeeError").textContent = ""; modal("deleteEmployeeModal").show(); }
});
$("replacePasswordForm").addEventListener("submit", event => {
  event.preventDefault(); pending(event.currentTarget.querySelector('[type="submit"]'), async () => { await dashboardAction("changeUserPassword", { uid: passwordTarget, password: $("replacementPassword").value }); $("replacementPassword").value = ""; modal("replacePasswordModal").hide(); notify("Password replaced."); }, $("replacementPasswordError"));
});
$("deleteEmployeeForm").addEventListener("submit", event => {
  event.preventDefault(); pending(event.currentTarget.querySelector('[type="submit"]'), async () => { await dashboardAction("deleteUser", { uid: deleteTarget, confirmEmail: $("deleteEmployeeEmail").value.trim() }); modal("deleteEmployeeModal").hide(); await loadUsers(); }, $("deleteEmployeeError"));
});

function renderLog() {
  const selectedEmployee = $("actionLogEmployee").value;
  const employees = new Map([...users.map(user => [user.uid, user.name]), ...logEntries.map(item => [item.actorUid, item.actorName])]);
  if (selectedEmployee && !employees.has(selectedEmployee)) employees.set(selectedEmployee, $("actionLogEmployee").selectedOptions[0]?.textContent || "Former employee");
  $("actionLogEmployee").innerHTML = '<option value="">All employees</option>' + [...employees].sort((a, b) => String(a[1]).localeCompare(String(b[1]))).map(([uid, name]) => `<option value="${esc(uid)}">${esc(name)}</option>`).join("");
  $("actionLogEmployee").value = employees.has(selectedEmployee) ? selectedEmployee : "";
  const search = $("actionLogSearch").value.trim().toLowerCase();
  const employee = $("actionLogEmployee").value;
  const entries = logEntries.filter(item => (!employee || item.actorUid === employee) && [item.actorName, item.action, item.detail, item.target].join(" ").toLowerCase().includes(search));
  $("actionLogCount").textContent = `Page ${logPage + 1} · ${entries.length} ${entries.length === 1 ? "action" : "actions"}`;
  $("actionLogRows").innerHTML = entries.map(item => `<tr><td>${esc(new Date(item.atMs).toLocaleString())}</td><td>${esc(item.actorName)}</td><td>${esc(item.action)}</td><td>${esc(item.detail || item.target)}</td></tr>`).join("") || '<tr><td colspan="4" class="text-secondary-custom py-4">No matching actions.</td></tr>';
}
async function loadLogPage(reset = false) {
  if (reset) { logPage = 0; logCursors = [null]; }
  const request = ++logRequest;
  $("previousLogPageBtn").disabled = true; $("nextLogPageBtn").disabled = true;
  try {
    const result = await dashboardAction("getActionLog", { cursor: logCursors[logPage], search: $("actionLogSearch").value, employee: $("actionLogEmployee").value });
    if (request !== logRequest) return;
    logEntries = result.rows; logNextCursor = result.nextCursor;
    renderLog();
  } catch (error) { if (request === logRequest) notify(error.message, true); }
  finally { if (request === logRequest) { $("previousLogPageBtn").disabled = logPage === 0; $("nextLogPageBtn").disabled = !logNextCursor; } }
}
function subscribeLog() {
  stopLog?.();
  stopLog = onValue(query(ref(db, "actionLog"), orderByChild("atMs"), limitToLast(1)), () => { if (logPage === 0) loadLogPage(); }, error => notify(error.message, true));
}
$("actionLogSearch").addEventListener("input", () => { clearTimeout(logSearchTimer); logSearchTimer = setTimeout(() => loadLogPage(true), 250); });
$("actionLogEmployee").addEventListener("change", () => loadLogPage(true));
$("previousLogPageBtn").addEventListener("click", () => { if (logPage > 0) { logPage--; loadLogPage(); } });
$("nextLogPageBtn").addEventListener("click", () => { if (logNextCursor) { logCursors[++logPage] = logNextCursor; loadLogPage(); } });
document.querySelectorAll("[data-admin-tab]").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll("[data-admin-tab]").forEach(item => item.classList.toggle("active", item === button));
  document.querySelectorAll(".admin-view").forEach(view => { view.hidden = view.id !== `admin-${button.dataset.adminTab}`; });
  if (button.dataset.adminTab === "display") { $("sharedDisplayTheme").value = displaySettings.displayTheme || "default"; $("untimedInstructorNames").value = (displaySettings.untimedInstructors || []).join("\n"); }
}));
$("displaySettingsForm").addEventListener("submit", event => { event.preventDefault(); pending(event.currentTarget.querySelector('[type="submit"]'), async () => { await dashboardAction("saveDisplaySettings", { theme: $("sharedDisplayTheme").value, untimedInstructors: $("untimedInstructorNames").value }); notify("Display settings saved."); }, $("displaySettingsError")); });
await pending($("refreshEmployeesBtn"), loadUsers, $("adminError")); subscribeLog(); refreshIcons();
