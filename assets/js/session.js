import { auth, db, isLocal } from "./firebase.js";
import { browserSessionPersistence, onAuthStateChanged, setPersistence, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from "../vendor/firebase-auth.js";
import { ref, onValue } from "../vendor/firebase-database.js";
import { dashboardAction } from "./api.js";
import { escapeHtml, notify, pending } from "./safe-ui.js";
import { createIcons, icons } from "../vendor/lucide.js";
import { startPresence, stopPresence } from "./presence.js";
import "./tooltips.js";
import "./seasonal-effects.js";
import "./update-notice.js";
import "./brand-protection.js";
import "./it-review-access.js";
import { setupFeedback } from "./feedback.js";
import { polishSidebar, organizeHeader } from "./sidebar.js";
import { resolveTheme } from "./theme-calendar.mjs";
import { APP_VERSION } from "./update-check.mjs";
import { PROFILE_ICONS, normalizeProfileIcon } from "./profile-icons.mjs";
import { normalizeSnowfall } from './seasonal-density.mjs';

export let currentProfile = null;
export let displaySettings = { displayTheme: "winter", untimedInstructors: ["Thoele", "Shryock"] };
const roles = ["Regular", "Elevated", "Manager", "Developer"];
window.addEventListener("unhandledrejection", event => { event.preventDefault(); notify(event.reason?.message || "The change could not be saved. Please try again.", true); });
let resolveSession;
const sessionReady = new Promise(resolve => { resolveSession = resolve; });
let profileSubscription;
let settingsSubscription;
let cornerMounted = false;

export function hasRole(minimum) {
  return currentProfile?.active === true && roles.indexOf(currentProfile.role) >= roles.indexOf(minimum);
}

export function refreshIcons(root = document) { createIcons({ icons, root, attrs: { "aria-hidden": "true" } }); }

function applyTheme() {
  document.documentElement.dataset.snowfall = normalizeSnowfall(currentProfile?.snowfall);
  document.documentElement.dataset.motion = currentProfile?.motion === 'reduced' ? 'reduced' : 'system';
  document.documentElement.dataset.seatStyle = currentProfile?.seatStyle === 'tinted' ? 'tinted' : 'standard';
  const popout = document.body.classList.contains("timer-window-body");
  const selection = popout ? displaySettings.displayTheme || "default" : currentProfile?.theme || "default";
  document.documentElement.dataset.theme = resolveTheme(selection);
  updateSnowfallField();
}
function updateSnowfallField() {
  const field = document.getElementById('accountSnowfallField');
  if (field) field.hidden = resolveTheme(document.getElementById('accountTheme').value) !== 'winter';
}
setInterval(applyTheme, 60_000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) applyTheme(); });

function applyPermissions() {
  document.querySelectorAll("[data-min-role]").forEach(element => { element.hidden = !hasRole(element.dataset.minRole); });
  if (document.getElementById("addAnnouncementBtn")) document.getElementById("addAnnouncementBtn").hidden = !hasRole("Elevated");
}

function loginGate() {
  let gate = document.getElementById("accountLoginGate");
  if (gate) return gate;
  gate = document.createElement("div");
  gate.id = "accountLoginGate";
  gate.className = "account-login-gate";
  gate.innerHTML = `<form class="account-login-panel" id="accountLoginForm">
    <img class="login-brand-logo" src="assets/img/harper-logo-vector.svg" alt="Harper College" width="270" height="38" draggable="false" /><h1>Testing Center Dashboard</h1>
    <p class="text-secondary-custom">Staff sign in</p>
    ${isLocal ? '<span class="local-preview-label">Local preview</span>' : ""}
    <label for="accountUsername" class="form-label">Email or shortform</label>
    <input id="accountUsername" class="form-control" autocomplete="username" required placeholder="ab12345 or email@harpercollege.edu" />
    <label for="accountPassword" class="form-label mt-3">Password</label>
    <input id="accountPassword" class="form-control" type="password" autocomplete="current-password" required />
    <p id="accountLoginError" role="alert" class="password-error mt-2"></p>
    <button class="btn btn-primary-custom w-100" type="submit">Sign in</button>
    <button class="account-reset-link mt-3" id="forgotAccountPassword" type="button">Forgot password?</button>
    <p id="accountResetStatus" role="status" class="small text-secondary-custom"></p></form>`;
  document.body.appendChild(gate);
  const noticeUntil = Date.parse("2026-12-18T00:00:00-06:00");
  if (Date.now() < noticeUntil) {
    const notice = document.createElement("aside");
    notice.className = "login-update-notice";
    notice.setAttribute("role", "status");
    notice.innerHTML = '<strong>Dashboard 3.0 Update</strong>Sign in with the shortform of your Harper email (the part before @harpercollege.edu) and the same password as before. Your full email also works.';
    gate.prepend(notice);
    const delay = Math.min(noticeUntil - Date.now(), 2_147_483_647);
    setTimeout(() => notice.remove(), delay);
  }
  document.getElementById("passwordScreen")?.remove();
  document.getElementById("appLoader")?.remove();
  const email = () => {
    const value = document.getElementById("accountUsername").value.trim().toLowerCase();
    return value.includes("@") ? value : `${value}@harpercollege.edu`;
  };
  gate.querySelector("form").addEventListener("submit", async event => {
    event.preventDefault();
    await pending(gate.querySelector('button[type="submit"]'), async () => {
      try { await signInWithEmailAndPassword(auth, email(), document.getElementById("accountPassword").value); }
      catch { throw new Error("Could not sign in. Check your email or shortform and password."); }
    }, document.getElementById("accountLoginError"));
  });
  document.getElementById("forgotAccountPassword").addEventListener("click", event => pending(event.currentTarget, async () => {
    if (!document.getElementById("accountUsername").value.trim()) throw new Error("Enter your email or shortform first.");
    await sendPasswordResetEmail(auth, email());
    document.getElementById("accountResetStatus").textContent = isLocal ? "A local reset link was generated in the Auth emulator." : "If that account exists, a password reset email has been requested.";
  }, document.getElementById("accountLoginError")));
  refreshIcons(gate);
  return gate;
}

function mountAccountCorner() {
  if (cornerMounted || document.body.classList.contains("timer-window-body")) return;
  cornerMounted = true;
  const controls = document.createElement("div");
  controls.className = "account-controls";
  controls.innerHTML = `<button id="accountPreferencesBtn" class="btn btn-sound account-name-btn" title="Profile and appearance"><i data-lucide="user-round"></i><span id="signedInName"></span></button>
    <a href="admin.html" class="btn btn-sound account-icon-btn" data-min-role="Manager" aria-label="Administration" title="Administration"><i data-lucide="shield-check"></i></a>
    <button id="accountSignOutBtn" class="btn btn-sound account-icon-btn" aria-label="Sign out" title="Sign out"><i data-lucide="log-out"></i></button>`;
  const headerToolbar = organizeHeader();
  (headerToolbar || document.querySelector(".app-header"))?.appendChild(controls);
  const modal = document.createElement("div");
  modal.className = "modal fade";
  modal.id = "accountPreferencesModal";
  modal.tabIndex = -1;
  modal.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content alarm-modal">
    <div class="modal-header"><h2 class="modal-title">My Profile</h2><button class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button></div>
    <form id="accountPreferencesForm"><div class="modal-body"><p id="accountProfileDetail" class="text-secondary-custom"></p>
      <label for="accountTheme" class="form-label">Theme</label><select id="accountTheme" class="form-select"><option value="auto">Auto</option><option value="default">Default</option><option value="winter">Winter</option><option value="spring">Spring</option><option value="summer">Summer</option><option value="fall">Fall</option></select>
      <label for="accountMotion" class="form-label mt-3">Motion</label><select id="accountMotion" class="form-select"><option value="system">System Default</option><option value="reduced">Reduced Motion</option></select>
      <div id="accountSnowfallField" hidden><label for="accountSnowfall" class="form-label mt-3">Snowfall amount</label><select id="accountSnowfall" class="form-select"><option value="low">Low</option><option value="normal">Normal</option><option value="high">High (2x)</option><option value="very-high">Very High (5x)</option></select></div>
      <label for="accountSeatStyle" class="form-label mt-3">Lab seat colors</label><select id="accountSeatStyle" class="form-select"><option value="standard">Standard</option><option value="tinted">Tinted</option></select>
      <label for="accountAvatarPicker" class="form-label mt-3">Profile icon</label>
      <input id="accountAvatar" type="hidden" />
      <div class="dropdown profile-icon-picker"><button id="accountAvatarPicker" type="button" class="form-select profile-icon-selected" data-bs-toggle="dropdown" aria-expanded="false" aria-haspopup="menu"></button>
        <ul class="dropdown-menu profile-icon-menu" role="menu" aria-label="Profile icons">${Object.entries(PROFILE_ICONS).map(([value, item]) => `<li role="none"><button type="button" class="dropdown-item" role="menuitemradio" aria-checked="false" data-profile-icon="${value}"><i data-lucide="${item.icon}" aria-hidden="true"></i><span>${item.label}</span></button></li>`).join("")}</ul>
      </div>
      <p id="accountPreferencesError" role="alert" class="password-error mt-2"></p></div>
      <div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary-custom" type="submit">Save</button></div></form></div></div>`;
  document.body.appendChild(modal);
  const instance = new bootstrap.Modal(modal);
  function showIconSelection(value) {
    const selected = normalizeProfileIcon(value), item = PROFILE_ICONS[selected];
    document.getElementById("accountAvatar").value = selected;
    const button = document.getElementById("accountAvatarPicker");
    button.innerHTML = `<i data-lucide="${item.icon}" aria-hidden="true"></i><span>${item.label}</span>`;
    modal.querySelectorAll("[data-profile-icon]").forEach(option => {
      const active = option.dataset.profileIcon === selected;
      option.classList.toggle("active", active); option.setAttribute("aria-checked", String(active));
    });
    refreshIcons(button);
  }
  modal.querySelector(".profile-icon-menu").addEventListener("click", event => {
    const option = event.target.closest("[data-profile-icon]");
    if (option) showIconSelection(option.dataset.profileIcon);
  });
  refreshIcons(modal);
  document.getElementById('accountTheme').addEventListener('change', updateSnowfallField);
  document.getElementById("accountPreferencesBtn").addEventListener("click", () => {
    document.getElementById("accountProfileDetail").textContent = `${currentProfile.name} - ${currentProfile.role}`;
    document.getElementById("accountTheme").value = currentProfile.theme || "default";
    document.getElementById("accountMotion").value = currentProfile.motion === 'reduced' ? 'reduced' : 'system';
    document.getElementById("accountSeatStyle").value = currentProfile.seatStyle === 'tinted' ? 'tinted' : 'standard';
    document.getElementById('accountSnowfall').value = normalizeSnowfall(currentProfile.snowfall);
    updateSnowfallField();
    showIconSelection(currentProfile.avatar);
    document.getElementById("accountPreferencesError").textContent = "";
    instance.show();
  });
  document.getElementById("accountPreferencesForm").addEventListener("submit", event => {
    event.preventDefault();
    pending(event.currentTarget.querySelector('[type="submit"]'), async () => {
      await dashboardAction("savePreferences", { theme: document.getElementById("accountTheme").value, avatar: document.getElementById("accountAvatar").value, motion: document.getElementById("accountMotion").value, seatStyle: document.getElementById("accountSeatStyle").value, snowfall: document.getElementById('accountSnowfall').value });
      instance.hide();
    }, document.getElementById("accountPreferencesError"));
  });
  document.getElementById("accountSignOutBtn").addEventListener("click", async () => {
    await stopPresence();
    await signOut(auth);
    location.reload();
  });
  refreshIcons(controls);
}

function addHistoryLink() {
  const menu = document.getElementById("appSidebar");
  if (!menu || menu.querySelector('a[href="history.html"]')) return;
  const link = document.createElement("a"); link.href = "history.html"; link.innerHTML = '<i data-lucide="history" aria-hidden="true"></i> History';
  menu.querySelector(".sidebar-header")?.after(link);
  if (!link.isConnected) menu.appendChild(link);
  refreshIcons(link);
}


await setPersistence(auth, browserSessionPersistence);
onAuthStateChanged(auth, user => {
  profileSubscription?.();
  settingsSubscription?.();
  if (!user) {
    if (currentProfile) { currentProfile = null; location.reload(); return; }
    delete document.body.dataset.authReady;
    loginGate();
    return;
  }
  profileSubscription = onValue(ref(db, `users/${user.uid}`), snapshot => {
    const profile = snapshot.val();
    if (!profile?.active || !roles.includes(profile.role)) {
      currentProfile = null;
      delete document.body.dataset.authReady;
      loginGate();
      document.getElementById("accountLoginError").textContent = "This account does not have active dashboard access. Contact a manager.";
      signOut(auth);
      return;
    }
    currentProfile = { ...profile, name: user.email?.toLowerCase() === "testing@harpercollege.edu" ? "TC" : profile.name, uid: user.uid };
    startPresence(currentProfile);
    document.getElementById("accountLoginGate")?.remove();
    document.getElementById("passwordScreen")?.remove();
    document.getElementById("appLoader")?.remove();
    document.body.dataset.authReady = "true";
    document.querySelectorAll(".app-version").forEach(element => { element.textContent = APP_VERSION; });
    document.getElementById("appShell")?.classList.remove("startup-hidden");
    mountAccountCorner();
    addHistoryLink();
    setupFeedback(currentProfile);
    polishSidebar(refreshIcons);
    if (document.getElementById("signedInName")) {
      document.getElementById("signedInName").textContent = currentProfile.name;
      const button = document.getElementById("accountPreferencesBtn");
      button.querySelector("svg, .profile-initials")?.remove();
      const avatar = document.createElement("span");
      avatar.className = "profile-initials";
      const icon = PROFILE_ICONS[normalizeProfileIcon(currentProfile.avatar)].icon;
      avatar.innerHTML = `<i data-lucide="${icon}"></i>`;
      avatar.setAttribute("aria-hidden", "true");
      button.prepend(avatar);
      refreshIcons(button);
    }
    applyPermissions();
    applyTheme();
    document.dispatchEvent(new CustomEvent("dashboard-profile", { detail: currentProfile }));
    resolveSession(currentProfile);
  }, error => {
    loginGate();
    document.getElementById("accountLoginError").textContent = "Could not load account access. Check the local service or connection.";
    console.error(error);
  });
  settingsSubscription = onValue(ref(db, "settings"), snapshot => {
    displaySettings = snapshot.val() || { displayTheme: "default", untimedInstructors: ["Thoele", "Shryock"] };
    applyTheme();
    document.dispatchEvent(new CustomEvent("dashboard-settings", { detail: displaySettings }));
  }, () => {});
});

export async function requireSession(minimum = "Regular") {
  await sessionReady;
  if (!hasRole(minimum)) {
    document.body.innerHTML = `<main class="access-denied"><h1>Access unavailable</h1><p>Your role does not have access to this page.</p><a href="index.html">Return to Dashboard</a></main>`;
    throw new Error("This page requires a different role.");
  }
  return currentProfile;
}
