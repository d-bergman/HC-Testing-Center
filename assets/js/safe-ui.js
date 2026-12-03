import DOMPurify from "../vendor/dompurify.js";
import { marked } from "../vendor/marked.js";

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

export function safeMarkdown(value, inline = false) {
  const html = inline ? marked.parseInline(String(value || "")) : marked.parse(String(value || ""));
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true }, FORBID_TAGS: ["style", "iframe", "form"], FORBID_ATTR: ["style"] });
}

export function safeUrl(value) {
  try {
    const url = new URL(String(value));
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
}

export function snapshotRecords(snapshot) {
  return Object.entries(snapshot.val() || {}).filter(([id, record]) => /^[-_a-zA-Z0-9]{1,128}$/.test(id) && record && typeof record === "object")
    .map(([id, record]) => ({ ...record, id }));
}

export function notify(message, danger = false) {
  let region = document.getElementById("appNotifications");
  if (!region) {
    region = document.createElement("div");
    region.id = "appNotifications";
    region.setAttribute("aria-live", "polite");
    document.body.appendChild(region);
  }
  const notice = document.createElement("div");
  notice.className = `app-notice${danger ? " danger" : ""}`;
  notice.textContent = message;
  region.appendChild(notice);
  setTimeout(() => notice.remove(), danger ? 12_000 : 5000);
}

export async function pending(button, action, errorElement) {
  if (button?.disabled) return false;
  if (button) { button.disabled = true; button.setAttribute("aria-busy", "true"); }
  if (errorElement) errorElement.textContent = "";
  try { await action(); return true; }
  catch (error) {
    if (errorElement) errorElement.textContent = error.message;
    else notify(error.message || "Could not save. Try again.", true);
    return false;
  } finally {
    if (button) { button.disabled = false; button.removeAttribute("aria-busy"); }
  }
}
