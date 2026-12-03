import { onOperationalValue } from "./operational-data.js";
import { db } from "./firebase.js";
import { ref, onValue } from "../vendor/firebase-database.js";
import { requireSession } from "./session.js";
import { snapshotRecords } from "./safe-ui.js";
import { AlarmController } from "./alarm-controller.js";
await requireSession();
if (!document.getElementById("globalAlarmModal")) {
  const container = document.createElement("div");
  container.innerHTML = `<div class="modal fade" id="globalAlarmModal" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content alarm-modal"><div class="modal-header"><h2 class="modal-title">Time Up</h2></div><div class="modal-body"><p id="globalAlarmMessage"></p></div><div class="modal-footer"><button type="button" id="globalOpenDashboardBtn" class="btn btn-sound">Back to Dashboard</button><button type="button" id="globalDismissAlarmBtn" class="btn btn-primary-custom">Dismiss</button></div></div></div></div><audio id="globalTimerSound" src="assets/audio/Alarm09.wav" preload="auto"></audio>`;
  document.body.appendChild(container);
}
const alarm = new AlarmController({
  audio: document.getElementById("globalTimerSound"),
  modal: document.getElementById("globalAlarmModal"),
  message: document.getElementById("globalAlarmMessage"),
  dismiss: document.getElementById("globalDismissAlarmBtn")
});
onOperationalValue("timers", snapshot => alarm.setTimers(snapshotRecords(snapshot)), () => alarm.setTimers([]));
document.getElementById("globalOpenDashboardBtn")?.addEventListener("click", () => { alarm.stop(); location.href = "index.html"; });
