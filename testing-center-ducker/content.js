let sourceConnection = null;
window.addEventListener("message", event => {
  if (event.source !== window || event.origin !== location.origin || event.data?.source !== "testing-center-dashboard") return;
  if (!["duck", "restore"].includes(event.data.action)) return;
  sourceConnection = event.data.connectionId;
  chrome.runtime.sendMessage({ action: event.data.action, alarmId: event.data.alarmId, connectionId: sourceConnection }).catch(() => {});
});
window.addEventListener("pagehide", () => {
  if (sourceConnection) chrome.runtime.sendMessage({ action: "releaseSource", connectionId: sourceConnection }).catch(() => {});
});
chrome.runtime.onMessage.addListener((message, _, respond) => {
  if (message.action === "isDashboard") {
    respond({ ok: document.body.dataset.dashboardMain === "true" && document.body.dataset.authReady === "true" });
    return;
  }
  if (!["requestSeatMap", "quickAddTimer", "quickAddSeatStatus"].includes(message.action)) return;
  if (document.body.dataset.dashboardMain !== "true") { respond({ ok: false, error: "Open and sign in to the main dashboard." }); return; }
  const requestId = crypto.randomUUID();
  let timer;
  const listener = event => {
    if (event.source !== window || event.origin !== location.origin || event.data?.source !== "testing-center-dashboard" || event.data.action !== "extensionResponse" || event.data.requestId !== requestId) return;
    clearTimeout(timer); window.removeEventListener("message", listener);
    respond({ ok: event.data.ok, error: event.data.error, data: event.data.data });
  };
  window.addEventListener("message", listener);
  timer = setTimeout(() => { window.removeEventListener("message", listener); respond({ ok: false, error: "Dashboard did not respond. Check the connection and sign in again." }); }, 60_000);
  window.postMessage({ source: "testing-center-extension", action: message.action, data: message.data, requestId }, location.origin);
  return true;
});
