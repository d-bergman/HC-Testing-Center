import { connectionId } from "./firebase.js";
import { dashboardAction } from "./api.js";
import { getRemainingSeconds } from "./timer-closing.mjs";
import { notify, pending } from "./safe-ui.js";
import { setupAlarmPriority } from "./alarm-modal-priority.js";

export function alarmKey(timer) { return `${timer.id}:${timer.alarmGeneration || 0}`; }
export function shouldAlarm(timer, now = Date.now()) { return !timer.paused && !timer.alarmDismissed && typeof timer.endAt === 'number' && Number.isFinite(timer.endAt) && timer.endAt > 0 && (timer.closingDeadlineMs == null || (typeof timer.closingDeadlineMs === 'number' && Number.isFinite(timer.closingDeadlineMs))) && getRemainingSeconds(timer, now) === 0; }

export class AlarmController {
  constructor({ audio, modal, message, dismiss, enable }) {
    setupAlarmPriority(modal);
    this.audio = audio; this.modal = bootstrap.Modal.getOrCreateInstance(modal, { backdrop: "static", keyboard: false, focus: false });
    this.message = message; this.active = null; this.timers = []; this.acknowledged = new Set(); this.audioInterval = null;
    this.releaseAudio = null; this.acquiringAudio = false; this.audioStarted = false;
    this.dismiss = dismiss;
    modal?.addEventListener?.("hidden.bs.modal", () => {
      // Bootstrap ignores show() during a hide transition; display the queued alarm afterward.
      if (this.active) this.modal.show();
    });
    dismiss?.addEventListener("click", () => pending(dismiss, async () => {
      if (!this.active) return;
      const timer = this.active;
      await dashboardAction("dismissAlarm", { id: timer.id, alarmGeneration: timer.alarmGeneration || 0 });
      this.acknowledged.add(alarmKey(timer));
      if (this.active && alarmKey(this.active) === alarmKey(timer)) this.stop();
      this.reconcile();
    }));
    if (!enable) {
      enable = document.createElement("button");
      enable.className = "btn btn-sound"; enable.textContent = "Enable Sound"; enable.title = "Enable alarm audio for this page";
      document.querySelector(".account-controls")?.prepend(enable);
    }
    this.enable = enable;
    enable?.addEventListener("click", () => this.enableSound());
    this.tick = setInterval(() => this.reconcile(), 1000);
    window.addEventListener("pagehide", () => this.stop(false));
  }

  async enableSound() {
    try {
      this.audio.volume = 1;
      await this.audio.play(); this.audio.pause(); this.audio.currentTime = 0;
      localStorage.setItem("dashboardSoundEnabled", "true");
      if (this.enable) this.enable.textContent = "Sound Enabled";
      if (this.active) this.acquireAudio();
      return true;
    } catch { notify("Sound could not be enabled. Click Enable Sound again.", true); return false; }
  }

  setTimers(timers) {
    this.timers = timers;
    const keys = new Set(timers.map(alarmKey));
    for (const key of this.acknowledged) if (!keys.has(key)) this.acknowledged.delete(key);
    this.reconcile();
  }

  reconcile() {
    if (this.active) {
      const current = this.timers.find(timer => alarmKey(timer) === alarmKey(this.active));
      if (!current || !shouldAlarm(current)) this.stop();
    }
    if (!this.active) {
      const next = this.timers.find(timer => shouldAlarm(timer) && !this.acknowledged.has(alarmKey(timer)));
      if (!next) return;
      this.active = next;
      this.message.textContent = `${next.seat} - ${next.student || "Student"} timer is complete.`;
      this.modal.show();
    }
    if (!this.audioStarted) this.acquireAudio();
  }

  acquireAudio() {
    if (this.acquiringAudio || this.audioStarted || !this.active || localStorage.getItem("dashboardSoundEnabled") !== "true") return;
    this.acquiringAudio = true;
    const key = alarmKey(this.active);
    const run = async () => {
      if (!this.active || alarmKey(this.active) !== key) return;
      this.audioStarted = true;
      await this.play(key);
      if (!this.active || alarmKey(this.active) !== key) { this.audioStarted = false; return; }
      this.audioInterval = setInterval(() => this.play(key), 5000);
      await new Promise(resolve => { this.releaseAudio = resolve; });
    };
    const task = navigator.locks ? navigator.locks.request("hc-timer-alarm-audio", { ifAvailable: true }, lock => lock ? run() : undefined) : run();
    Promise.resolve(task).catch(() => {}).finally(() => {
      this.acquiringAudio = false;
      if (this.active && alarmKey(this.active) !== key && !this.audioStarted) this.acquireAudio();
    });
  }

  async play(key) {
    if (!this.active || alarmKey(this.active) !== key) return;
    try {
      this.audio.currentTime = 0; await this.audio.play();
      if (this.active && alarmKey(this.active) === key) {
        window.postMessage({ source: "testing-center-dashboard", action: "duck", alarmId: key, connectionId }, location.origin);
      } else if (!this.active) {
        // A browser may resolve play() after dismissal or deletion has stopped the alarm.
        this.audio.pause(); this.audio.currentTime = 0;
      }
    } catch {
      if (!this.warnedAudio) { notify("Alarm audio was blocked. Click Enable Sound on this page.", true); this.warnedAudio = true; }
    }
  }

  stop(hide = true) {
    const old = this.active;
    this.active = null;
    clearInterval(this.audioInterval); this.audioInterval = null;
    this.audio.pause(); this.audio.currentTime = 0; this.audioStarted = false;
    this.releaseAudio?.(); this.releaseAudio = null;
    if (hide) this.modal.hide();
    if (old) window.postMessage({ source: "testing-center-dashboard", action: "restore", alarmId: alarmKey(old), connectionId }, location.origin);
  }
}
