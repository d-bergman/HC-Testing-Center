export function organizeHeader() {
  const header = document.querySelector('.app-header');
  if (!header) return null;
  let toolbar = header.querySelector('.header-toolbar');
  if (!toolbar) toolbar = [...header.children].find(child => child.querySelector('#sidebarToggleBtn'));
  if (!toolbar) return null;
  toolbar.classList.add('header-toolbar');
  for (const controls of header.querySelectorAll(':scope > .account-controls')) toolbar.append(controls);
  return toolbar;
}

export function polishSidebar(refreshIcons) {
  organizeHeader();
  const menu = document.getElementById('appSidebar');
  if (!menu) return;
  menu.setAttribute('aria-label', 'Dashboard menu');
  const destinations = { 'dashboard.html': ['layout-dashboard', 'Dashboard'], 'index.html': ['layout-dashboard', 'Dashboard'], 'history.html': ['history', 'History'], 'resources.html': ['link', 'Resources'], 'guides.html': ['book-open', 'Guides'], 'faq.html': ['circle-help', 'FAQ'], 'metrics.html': ['chart-no-axes-combined', 'Metrics'], 'directory.html': ['contact-round', 'Instructor Directory'] };
  for (const link of menu.querySelectorAll(':scope > a')) {
    const page = link.getAttribute('href');
    const entry = destinations[page];
    if (!entry) continue;
    link.innerHTML = `<span class="menu-icon"><i data-lucide="${entry[0]}"></i></span><span>${entry[1]}</span><i class="menu-chevron" data-lucide="chevron-right"></i>`;
    if (location.pathname.split('/').pop() === page) link.setAttribute('aria-current', 'page');
  }
  const actions = [['sidebarHelpBtn', 'circle-help', 'Help'], ['enableSoundBtn', 'volume-2', 'Sound Backup']];
  for (const [id, icon, label] of actions) {
    const button = menu.querySelector(`#${id}`);
    if (button) button.innerHTML = `<span class="menu-icon"><i data-lucide="${icon}"></i></span><span>${label}</span>`;
  }
  const feedback = [...menu.querySelectorAll('.sidebar-action-btn')].find(button => button.textContent.trim() === 'Feedback');
  if (feedback) feedback.innerHTML = '<span class="menu-icon"><i data-lucide="message-square"></i></span><span>Feedback</span>';
  const close = menu.querySelector('#sidebarCloseBtn');
  if (close) { close.setAttribute('aria-label', 'Close menu'); close.innerHTML = '<i data-lucide="x"></i>'; }
  if (!menu.querySelector('.menu-section-label')) {
    const label = document.createElement('div'); label.className = 'menu-section-label'; label.textContent = 'Workspace';
    menu.querySelector('.sidebar-header')?.after(label);
    const support = document.createElement('div'); support.className = 'menu-section-label'; support.textContent = 'Support';
    const firstAction = menu.querySelector('.sidebar-action-btn');
    if (firstAction) firstAction.before(support);
  }
  refreshIcons(menu);
}
