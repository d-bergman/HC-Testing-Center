export function setupAlarmPriority(modal) {
  if (!modal?.addEventListener) return;
  modal.classList.add("priority-alarm");
  let previousFocus, backdropObserver, alarmBackdrop;
  const controls = () => [...modal.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex="0"]')].filter(element => element.getClientRects().length);
  modal.addEventListener("show.bs.modal", () => {
    previousFocus = document.activeElement;
    const existing = new Set(document.querySelectorAll(".modal-backdrop"));
    backdropObserver?.disconnect();
    backdropObserver = new MutationObserver(() => {
      const added = [...document.querySelectorAll(".modal-backdrop")].find(element => !existing.has(element));
      if (!added) return;
      alarmBackdrop = added;
      added.classList.add("priority-alarm-backdrop");
      backdropObserver.disconnect();
    });
    backdropObserver.observe(document.body, { childList: true });
  });
  modal.addEventListener("shown.bs.modal", () => {
    (controls()[0] || modal).focus();
  });
  // Preserve the underlying settings dialog without letting its focus trap steal the alarm.
  document.addEventListener("focusin", event => {
    if (!modal.classList.contains("show")) return;
    event.stopImmediatePropagation();
    if (!modal.contains(event.target)) (controls()[0] || modal).focus();
  }, true);
  modal.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    const items = controls(), first = items[0], last = items.at(-1);
    if (!first) { event.preventDefault(); modal.focus(); return; }
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  modal.addEventListener("hidden.bs.modal", () => {
    backdropObserver?.disconnect();
    alarmBackdrop?.classList.remove("priority-alarm-backdrop");
    alarmBackdrop = null;
    const remaining = document.querySelector(".modal.show");
    if (remaining) document.body.classList.add("modal-open");
    if (previousFocus?.isConnected && previousFocus.closest(".modal.show")) previousFocus.focus();
    else if (remaining) remaining.focus();
  });
}
