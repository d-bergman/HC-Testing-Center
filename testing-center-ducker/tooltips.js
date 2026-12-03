let current = null, timer = null;
const tooltip = document.createElement("div");
tooltip.id = "dashboardTooltip";
tooltip.className = "dashboard-tooltip";
tooltip.role = "tooltip";
tooltip.hidden = true;
document.body.appendChild(tooltip);

function prepare(root) {
  const elements = [];
  if (root instanceof Element && root.matches('button[title], a[title], [role="button"][title], .calculator-indicator[title]')) elements.push(root);
  if (root.querySelectorAll) elements.push(...root.querySelectorAll('button[title], a[title], [role="button"][title], .calculator-indicator[title]'));
  for (const element of elements) {
    const title = element.getAttribute("title");
    if (title) element.dataset.tooltip = title;
    element.removeAttribute("title");
  }
}

function hide() {
  clearTimeout(timer);
  if (current) {
    const descriptions = (current.getAttribute("aria-describedby") || "").split(/\s+/).filter(id => id && id !== tooltip.id);
    if (descriptions.length) current.setAttribute("aria-describedby", descriptions.join(" "));
    else current.removeAttribute("aria-describedby");
  }
  current = null;
  tooltip.hidden = true;
}

function show(element) {
  if (current === element) return;
  hide();
  if (!element?.dataset.tooltip) return;
  current = element;
  timer = setTimeout(() => {
    if (!element.isConnected || current !== element) return;
    tooltip.textContent = element.dataset.tooltip;
    tooltip.hidden = false;
    const target = element.getBoundingClientRect(), box = tooltip.getBoundingClientRect();
    const above = target.top >= box.height + 12;
    tooltip.style.left = `${Math.max(8, Math.min(innerWidth - box.width - 8, target.left + target.width / 2 - box.width / 2))}px`;
    tooltip.style.top = `${above ? target.top - box.height - 8 : target.bottom + 8}px`;
    const descriptions = new Set((element.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean));
    descriptions.add(tooltip.id); element.setAttribute("aria-describedby", [...descriptions].join(" "));
  }, 300);
}

prepare(document);
new MutationObserver(changes => {
  for (const change of changes) {
    if (change.type === "attributes") prepare(change.target);
    else for (const node of change.addedNodes) prepare(node);
  }
  if (current && !current.isConnected) hide();
}).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["title"] });
document.addEventListener("pointerover", event => show(event.target.closest?.("[data-tooltip]")));
document.addEventListener("pointerout", event => { if (current && !current.contains(event.relatedTarget)) hide(); });
document.addEventListener("focusin", event => show(event.target.closest?.("[data-tooltip]")));
document.addEventListener("focusout", hide);
document.addEventListener("keydown", event => { if (event.key === "Escape") hide(); });
window.addEventListener("scroll", hide, true);
window.addEventListener("resize", hide);
