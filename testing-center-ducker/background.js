const EXPIRY_MS = 25_000;
let queue = Promise.resolve();
const ready = chrome.storage.session.get(["duckSources", "manualDuck"]).then(saved => ({ sources: saved.duckSources || {}, manual: saved.manualDuck === true }));
async function syncMedia(state) {
  const active = state.manual || Object.keys(state.sources).length > 0;
  const tabs = await chrome.tabs.query({ url: ["*://*.youtube.com/*", "*://youtube.com/*"] });
  let mediaTabs = 0;
  for (const tab of tabs) {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["media.js"] });
      await chrome.tabs.sendMessage(tab.id, { action: "setDucking", active, ratio: 0.2 });
      mediaTabs++;
    } catch (error) { console.warn("Audio tab could not be updated:", error.message); }
  }
  await chrome.action.setBadgeText({ text: active ? "!" : "" });
  await chrome.action.setBadgeBackgroundColor({ color: "#dc2626" });
  await chrome.storage.session.set({ duckSources: state.sources, manualDuck: state.manual });
  return { ok: true, active, mediaTabs };
}
async function applyMessage(message, sender) {
  const state = await ready;
  const now = Date.now();
  for (const [key, source] of Object.entries(state.sources)) if (source.seenAt + EXPIRY_MS < now) delete state.sources[key];
  if (sender.tab?.id && message.action === "duck") {
    const key = sender.tab.id + ":" + String(message.connectionId || "") + ":" + String(message.alarmId || "legacy");
    state.sources[key] = { tabId: sender.tab.id, connectionId: message.connectionId, seenAt: now };
  } else if (sender.tab?.id && message.action === "restore") {
    const key = sender.tab.id + ":" + String(message.connectionId || "") + ":" + String(message.alarmId || "legacy");
    delete state.sources[key];
  } else if (message.action === "duck" && !sender.tab) state.manual = true;
  else if (message.action === "restore" && !sender.tab) state.manual = false;
  else if (message.action === "releaseSource") {
    for (const [key, source] of Object.entries(state.sources)) if (source.tabId === sender.tab?.id && source.connectionId === message.connectionId) delete state.sources[key];
  }
  return syncMedia(state);
}
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!["duck", "restore", "releaseSource", "audioStatus"].includes(message.action)) return;
  queue = queue.then(() => applyMessage(message, sender)).then(respond).catch(error => respond({ ok: false, error: error.message }));
  return true;
});
chrome.tabs.onRemoved.addListener(tabId => {
  queue = queue.then(async () => { const state = await ready; for (const [key, source] of Object.entries(state.sources)) if (source.tabId === tabId) delete state.sources[key]; await syncMedia(state); }).catch(console.warn);
});
chrome.tabs.onUpdated.addListener((_, change) => {
  if (change.status === "complete") queue = queue.then(() => applyMessage({ action: "audioStatus" }, {})).catch(console.warn);
});
chrome.alarms.create("refreshDucking", { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener(alarm => { if (alarm.name === "refreshDucking") queue = queue.then(() => applyMessage({ action: "audioStatus" }, {})).catch(console.warn); });
chrome.commands.onCommand.addListener(command => {
  if (command === "open-quick-add") chrome.windows.create({ url: chrome.runtime.getURL("popup.html"), type: "popup", width: 540, height: 760 });
});
