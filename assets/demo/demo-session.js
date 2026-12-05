import { demoProfile, state } from './demo-store.mjs';
import { ref, db, onValue } from './demo-database.mjs';
import { requireReviewAccess } from '../js/it-review-access.js';
import { createIcons, icons } from '../vendor/lucide.js';
import { resolveTheme } from '../js/theme-calendar.mjs';
import { setupFeedback } from '../js/feedback.js';
import { polishSidebar } from '../js/sidebar.js';
import '../js/tooltips.js';
import '../js/seasonal-effects.js';
import '../js/brand-protection.js';

export let currentProfile = { ...demoProfile };
export let displaySettings = state.settings;
export function hasRole() { return true; }
export function refreshIcons(root = document) { createIcons({ icons, root, attrs: { 'aria-hidden': 'true' } }); }
let ready;
export function requireSession() {
  return ready ||= (async () => {
    if (!await requireReviewAccess()) { location.replace('../index.html'); return new Promise(() => {}); }
    document.body.dataset.authReady = 'true';
    document.getElementById('passwordScreen')?.remove();
    document.getElementById('appLoader')?.remove();
    const syncStatus = document.getElementById('syncStatus');
    if (syncStatus) syncStatus.textContent = 'Local demo';
    sessionStorage.setItem('startupSoundReminderDismissed', 'true');
    const ribbon = document.createElement('aside'); ribbon.className = 'demo-ribbon';
    ribbon.innerHTML = '<strong>IT Demo</strong> Sample data only · Resets on reload <label>Theme <select aria-label="Demo theme"><option value="default">Default</option><option value="auto">Auto</option><option value="winter">Winter</option><option value="spring">Spring</option><option value="summer">Summer</option><option value="fall">Fall</option></select></label><a href="admin.html">Administration</a><button type="button" class="btn btn-sound">Reset Demo</button><a href="../index.html">Exit Demo</a>';
    ribbon.querySelector('select').addEventListener('change', event => { document.documentElement.dataset.theme = resolveTheme(event.target.value); });
    ribbon.querySelector('button').addEventListener('click', () => location.reload()); document.body.prepend(ribbon);
    onValue(ref(db, `users/${demoProfile.uid}`), snapshot => { currentProfile = { ...demoProfile, ...snapshot.val() }; document.documentElement.dataset.theme = resolveTheme(currentProfile.theme); document.documentElement.dataset.motion = currentProfile.motion === 'reduced' ? 'reduced' : 'system'; document.documentElement.dataset.seatStyle = currentProfile.seatStyle === 'tinted' ? 'tinted' : 'standard'; });
    onValue(ref(db, 'settings'), snapshot => { displaySettings = snapshot.val(); });
    const menu = document.getElementById('appSidebar');
    if (menu && !menu.querySelector('a[href="history.html"]')) {
      const link = document.createElement('a'); link.href = 'history.html'; link.innerHTML = '<i data-lucide="history" aria-hidden="true"></i> History';
      menu.querySelector('.sidebar-header')?.after(link);
      if (!link.isConnected) menu.appendChild(link);
    }
    setupFeedback(currentProfile); polishSidebar(refreshIcons); refreshIcons(); return currentProfile;
  })();
}
