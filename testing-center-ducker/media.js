(() => {
  if (globalThis.hcDuckerInstalled) return;
  globalThis.hcDuckerInstalled = true;
  let active = false, ratio = 0.2, scanTimer;
  const players = new Map();
  function fade(video, state, target) {
    clearInterval(state.interval);
    const start = video.volume;
    const assign = value => { state.lastSet = value; video.volume = value; };
    if (document.hidden) { assign(target); return; }
    let step = 0;
    state.interval = setInterval(() => {
      step++;
      assign(Math.max(0, Math.min(1, start + (target - start) * step / 15)));
      if (step >= 15) clearInterval(state.interval);
    }, 40);
  }
  function scan() {
    for (const video of document.querySelectorAll("video, audio")) {
      let state = players.get(video);
      if (!state) {
        state = { original: video.volume, lastSet: video.volume, interval: null };
        players.set(video, state);
        video.addEventListener("volumechange", () => {
          if (Math.abs(video.volume - state.lastSet) < 0.00001) return;
          state.original = video.volume;
          if (active) fade(video, state, state.original * ratio);
        });
        if (active) fade(video, state, state.original * ratio);
      }
    }
    for (const [video, state] of players) if (!video.isConnected) { clearInterval(state.interval); video.volume = state.original; players.delete(video); }
  }
  chrome.runtime.onMessage.addListener((message, _, respond) => {
    if (message.action !== "setDucking") return;
    const next = message.active === true;
    ratio = Math.max(0, Math.min(1, Number(message.ratio) || 0.2));
    scan();
    if (next !== active) {
      active = next;
      for (const [video, state] of players) {
        if (active) state.original = video.volume;
        fade(video, state, active ? state.original * ratio : state.original);
      }
    }
    respond({ ok: true, active });
  });
  new MutationObserver(() => { clearTimeout(scanTimer); scanTimer = setTimeout(scan, 100); }).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
