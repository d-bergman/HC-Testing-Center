import { getRemainingSeconds } from '../js/timer-closing.mjs';
import { dashboardAction } from './demo-api.mjs';
import { setupAlarmPriority } from '../js/alarm-modal-priority.js';
export const alarmKey = timer => `${timer.id}:${timer.alarmGeneration || 0}`;
export const shouldAlarm = timer => !timer.paused && !timer.alarmDismissed && typeof timer.endAt === 'number' && Number.isFinite(timer.endAt) && timer.endAt > 0 && (timer.closingDeadlineMs == null || (typeof timer.closingDeadlineMs === 'number' && Number.isFinite(timer.closingDeadlineMs))) && getRemainingSeconds(timer) === 0;
export class AlarmController {
  constructor({ modal, message, dismiss, enable }) {
    setupAlarmPriority(modal); this.modal = bootstrap.Modal.getOrCreateInstance(modal); this.message = message; this.timers = [];
    dismiss?.addEventListener('click', async () => { if (!this.active) return; const timer = this.active; this.stop(); await dashboardAction('dismissAlarm', { id: timer.id, alarmGeneration: timer.alarmGeneration || 0 }); this.reconcile(); });
    if (enable) { enable.textContent = 'Demo: Sound Off'; enable.disabled = true; }
    this.tick = setInterval(() => this.reconcile(), 1000);
  }
  async enableSound() { return true; }
  setTimers(timers) { this.timers = timers; this.reconcile(); }
  reconcile() {
    if (this.active && !this.timers.some(timer => alarmKey(timer) === alarmKey(this.active) && shouldAlarm(timer))) this.stop();
    if (this.active) return;
    this.active = this.timers.find(shouldAlarm);
    if (this.active) { this.message.textContent = `${this.active.seat} - ${this.active.student} sample timer is complete. Demo audio is disabled.`; this.modal.show(); }
  }
  stop() { this.active = null; this.modal.hide(); }
}
