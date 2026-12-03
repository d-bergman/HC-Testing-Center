import { createUpdateCheck, getUpdateUrl } from "./update-check.mjs";

const releaseUrl = new URL("../../version.json", import.meta.url);
let notice;
let availableVersion;

function showUpdate(version) {
  availableVersion = version;
  if (!notice) {
    notice = document.createElement("aside");
    notice.className = "dashboard-update-notice";
    notice.setAttribute("role", "status");
    notice.setAttribute("aria-live", "polite");
    const title = document.createElement("strong");
    title.textContent = "Dashboard Update Available";
    const message = document.createElement("p");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-primary-custom";
    button.textContent = "Refresh Dashboard";
    button.addEventListener("click", () => {
      button.disabled = true;
      button.textContent = "Refreshing...";
      window.location.assign(getUpdateUrl(window.location.href, availableVersion));
    });
    notice.append(title, message, button);
    document.body.appendChild(notice);
  }
  notice.querySelector("p").textContent = `Version ${version} is ready. Finish any open entry before refreshing.`;
}

const check = createUpdateCheck({
  fetchRelease: async () => {
    const url = new URL(releaseUrl);
    url.searchParams.set("check", Date.now());
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error("Update check unavailable");
    return response.json();
  },
  onUpdate: showUpdate
});

void check();
setInterval(() => { if (!document.hidden) void check(); }, 60_000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) void check(); });
window.addEventListener("online", () => void check());
