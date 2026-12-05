export function onlineStaff(records, ownUid) {
  const people = new Map();
  for (const record of Object.values(records || {})) {
    if (typeof record?.uid !== "string" || typeof record.name !== "string" || !record.name.trim()) continue;
    people.set(record.uid, { uid: record.uid, name: record.name.trim(), own: record.uid === ownUid });
  }
  return [...people.values()].sort((a, b) => a.name.localeCompare(b.name) || a.uid.localeCompare(b.uid));
}

export function setupOnlineStaff(root) {
  const button = root.querySelector("button"), popover = root.querySelector(".online-staff-popover"), list = root.querySelector("ul");
  let hovered = false, focused = false, pinned = false, dismissed = false, leaveTimer;
  const sync = () => {
    const open = !dismissed && (hovered || focused || pinned);
    popover.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };
  root.addEventListener("pointerenter", () => { clearTimeout(leaveTimer); hovered = true; dismissed = false; sync(); });
  button.addEventListener('mouseenter', () => { clearTimeout(leaveTimer); hovered = true; dismissed = false; sync(); });
  root.addEventListener("pointerleave", () => { leaveTimer = setTimeout(() => { hovered = false; sync(); }, 140); });
  root.addEventListener("focusin", () => { focused = true; dismissed = false; sync(); });
  root.addEventListener("focusout", event => { if (!root.contains(event.relatedTarget)) { focused = false; sync(); } });
  button.addEventListener("click", () => { if (pinned) { pinned = false; dismissed = true; } else { pinned = true; dismissed = false; } sync(); });
  root.addEventListener("keydown", event => { if (event.key === "Escape") { event.stopPropagation(); pinned = false; dismissed = true; sync(); } });
  document.addEventListener("pointerdown", event => { if (!root.contains(event.target)) { pinned = false; dismissed = true; sync(); } });
  return (records, ownUid) => {
    const people = onlineStaff(records, ownUid);
    root.querySelector(".online-staff-count").textContent = `${people.length} Online`;
    button.setAttribute("aria-label", `${people.length} staff online. Show connected staff`);
    list.replaceChildren(...people.map(person => {
      const item = document.createElement("li");
      const dot = document.createElement("span"); dot.className = "online-staff-dot"; dot.setAttribute("aria-hidden", "true");
      const name = document.createElement(person.own ? "strong" : "span"); name.textContent = person.name;
      item.append(dot, name); return item;
    }));
    if (!people.length) { const item = document.createElement("li"); item.textContent = "No staff connected"; list.appendChild(item); }
  };
}
