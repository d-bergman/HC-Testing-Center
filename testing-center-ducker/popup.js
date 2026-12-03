let latestSeatMapData = null, miniMapLab = "C", layouts = null, loading = false;
const $ = id => document.getElementById(id);
function showQuickStatus(message, type = "") { $("quickStatus").textContent = message; $("quickStatus").className = "quick-status " + type; }
async function getDashboardTab() {
  const tabs = await chrome.tabs.query({ url: ["http://127.0.0.1/*", "http://localhost/*", "https://d-bergman.github.io/HC-Testing-Center/*", "https://hc-testing-center.web.app/*"] });
  tabs.sort((a, b) => Number(b.active) - Number(a.active) || (b.lastAccessed || 0) - (a.lastAccessed || 0));
  for (const tab of tabs) {
    const url = new URL(tab.url);
    if (!(url.pathname.endsWith("/index.html") || url.pathname.endsWith("/HC-Testing-Center/") || url.pathname === "/")) continue;
    try { const result = await chrome.tabs.sendMessage(tab.id, { action: "isDashboard" }); if (result?.ok) return tab; } catch {}
  }
  return null;
}
function miniClass(seat) {
  if (!latestSeatMapData) return "unavailable";
  const timer = latestSeatMapData.timers.find(item => item.seat === seat);
  if (timer) {
    let remaining = timer.paused ? timer.pausedRemaining || 0 : Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
    if (Number.isFinite(timer.closingDeadlineMs)) remaining = Math.min(remaining, Math.max(0, Math.ceil((timer.closingDeadlineMs - Date.now()) / 1000)));
    return remaining <= 300 ? "danger" : remaining <= 900 ? "warning" : "timer";
  }
  const session = latestSeatMapData.seatStatuses.find(item => item.seat === seat);
  if (session) return session.status === "Reserved" ? "reserved" : "occupied";
  if (latestSeatMapData.seatClaims?.[seat]?.expiresAtMs > Date.now()) return "selecting";
  return "empty";
}
function renderMiniMap() {
  if (!layouts) return;
  const map = $("miniMap");
  map.className = "mini-map lab-" + miniMapLab.toLowerCase();
  map.replaceChildren(...layouts[miniMapLab].map(seat => {
    const button = document.createElement("button");
    button.type = "button";
    if (!seat) { button.className = "mini-seat blank"; button.disabled = true; return button; }
    const state = miniClass(seat);
    button.className = "mini-seat " + state;
    button.textContent = seat;
    button.disabled = state !== "empty";
    button.title = state === "unavailable" ? "Connect to a signed-in dashboard" : state === "empty" ? "Select " + seat : seat + " is unavailable";
    if (!button.disabled) button.addEventListener("click", () => { $("quickLab").value = seat[0]; $("quickSeat").value = seat; $("statusLab").value = seat[0]; $("statusSeat").value = seat; });
    return button;
  }));
}
function refreshInstructors() {
  $("quickInstructorLastNames").replaceChildren(...(latestSeatMapData?.instructorLastNames || []).map(name => { const option = document.createElement("option"); option.value = name; return option; }));
  const selected = $("statusInstructor").value;
  $("statusInstructor").replaceChildren(new Option("Select instructor", ""), ...(latestSeatMapData?.untimedInstructors || ["Thoele", "Shryock"]).map(name => new Option(name, name)));
  $("statusInstructor").value = selected;
}
async function loadMiniMap() {
  if (loading) return;
  loading = true;
  try {
    const tab = await getDashboardTab();
    if (!tab) { latestSeatMapData = null; renderMiniMap(); return; }
    const response = await chrome.tabs.sendMessage(tab.id, { action: "requestSeatMap" });
    latestSeatMapData = response?.ok ? response.data : null;
    renderMiniMap(); refreshInstructors();
  } catch { latestSeatMapData = null; renderMiniMap(); }
  finally { loading = false; }
}
async function send(action, data, button) {
  if (button.disabled) return;
  button.disabled = true;
  try {
    const tab = await getDashboardTab();
    if (!tab) throw new Error("Open and sign in to the main dashboard first.");
    const response = await chrome.tabs.sendMessage(tab.id, { action, data });
    if (!response?.ok) throw new Error(response?.error || "The change could not be confirmed.");
    showQuickStatus("Saved to dashboard.", "success");
    await loadMiniMap();
    await chrome.tabs.update(tab.id, { active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
  } catch (error) { showQuickStatus(error.message, "error"); }
  finally { button.disabled = false; }
}
$("quickAddBtn").addEventListener("click", event => {
  const data = { lab: $("quickLab").value, seat: $("quickSeat").value.trim(), student: $("quickStudent").value.trim(), test: $("quickTest").value.trim(), hours: $("quickHours").value, minutes: $("quickMinutes").value, calculatorBorrowed: $("quickCalculator").checked };
  if (!data.seat || !data.student || !data.test) { showQuickStatus("Seat, student, and instructor are required.", "error"); return; }
  send("quickAddTimer", data, event.currentTarget);
});
for (const [id, status] of [["quickOccupiedBtn", "Occupied"], ["quickReservedBtn", "Reserved"]]) $(id).addEventListener("click", event => {
  const data = { lab: $("statusLab").value, seat: $("statusSeat").value.trim(), student: $("statusStudent").value.trim(), testType: $("statusType").value, status, instructorLastName: $("statusInstructor").value, calculatorBorrowed: $("statusCalculator").checked };
  if (!data.seat || (data.testType === "Untimed" && !data.instructorLastName)) { showQuickStatus("Select a seat and any required instructor.", "error"); return; }
  send("quickAddSeatStatus", data, event.currentTarget);
});
$("statusType").addEventListener("change", () => { $("statusInstructorField").hidden = $("statusType").value !== "Untimed"; $("statusCalculatorField").hidden = !["Placement", "Untimed"].includes($("statusType").value); });
for (const [id, action] of [["duckBtn", "duck"], ["restoreBtn", "restore"]]) $(id).addEventListener("click", async () => {
  try { const result = await chrome.runtime.sendMessage({ action }); showQuickStatus(result?.ok ? result.active ? "Audio ducking active." : "Audio restored." : "Audio could not be updated.", result?.ok ? "success" : "error"); } catch (error) { showQuickStatus(error.message, "error"); }
});
document.querySelectorAll(".preset-btn").forEach(button => button.addEventListener("click", () => { $("quickHours").value = button.dataset.hours; $("quickMinutes").value = button.dataset.minutes; }));
document.querySelectorAll(".mini-map-tab").forEach(button => button.addEventListener("click", () => { miniMapLab = button.dataset.lab; document.querySelectorAll(".mini-map-tab").forEach(item => item.classList.toggle("active", item === button)); renderMiniMap(); }));
document.querySelectorAll(".popup-tab").forEach(button => button.addEventListener("click", () => { document.querySelectorAll(".popup-tab").forEach(item => item.classList.toggle("active", item === button)); document.querySelectorAll(".popup-section").forEach(item => item.classList.toggle("active-section", item.id === button.dataset.tab)); }));
fetch("seat-layout.json").then(response => response.json()).then(data => { layouts = data; loadMiniMap(); }).catch(() => showQuickStatus("The seat layout could not be loaded.", "error"));
setInterval(loadMiniMap, 2000);
