export function renderSyncStatus(connected, { status, warning, dot, demo = false }) {
  status.textContent = demo ? 'Local demo' : connected ? 'Synced' : 'Reconnecting…';
  if (status.parentElement) status.parentElement.dataset.tooltip = demo ? 'Isolated sample data. No connection to live records.' : connected ? 'Connected to live timer and session updates.' : 'Connection lost. Live updates will resume when reconnected.';
  const description = status.ownerDocument?.getElementById('syncDescription');
  if (description) description.textContent = demo ? 'Sample data only — no live connection' : connected ? 'All timers are synced in real-time' : 'Live updates paused while reconnecting';
  warning.hidden = connected || demo;
  dot.classList.toggle('disconnected', !connected && !demo);
}
