export function setupInstructorAutocomplete(input, getNames) {
  const list = document.getElementById(`${input.id}Suggestions`);
  let activeIndex = -1;
  const hide = () => { list.hidden = true; activeIndex = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); };
  const choose = name => { input.value = name; input.focus(); hide(); };
  function setActive(index) {
    activeIndex = index;
    [...list.children].forEach((item, itemIndex) => {
      item.setAttribute("aria-selected", String(itemIndex === index));
      item.querySelector("button").classList.toggle("active", itemIndex === index);
    });
    if (index >= 0) { input.setAttribute("aria-activedescendant", list.children[index].id); list.children[index].scrollIntoView({ block: "nearest" }); }
  }
  function render() {
    const query = input.value.trim().toLowerCase();
    const matches = query ? getNames().filter(name => name.toLowerCase().includes(query)).sort((a, b) =>
      Number(!a.toLowerCase().startsWith(query)) - Number(!b.toLowerCase().startsWith(query)) || a.localeCompare(b)).slice(0, 8) : [];
    list.replaceChildren();
    activeIndex = -1;
    matches.forEach((name, index) => {
      const item = document.createElement("li");
      item.id = `${input.id}Suggestion${index}`;
      item.setAttribute("role", "option");
      const button = document.createElement("button");
      button.type = "button"; button.tabIndex = -1; button.textContent = name;
      button.addEventListener("mousedown", event => event.preventDefault());
      button.addEventListener("click", () => choose(name));
      item.appendChild(button); list.appendChild(item);
    });
    list.hidden = !matches.length || document.activeElement !== input;
    input.setAttribute("aria-expanded", String(!list.hidden));
    if (!list.hidden) setActive(0);
  }
  input.addEventListener("input", render);
  input.addEventListener("focus", render);
  input.addEventListener("blur", () => setTimeout(hide, 150));
  input.addEventListener("keydown", event => {
    if (event.key === "Escape" && !list.hidden) { event.preventDefault(); event.stopPropagation(); hide(); }
    if (!list.hidden && list.children.length) {
      if (["ArrowDown", "ArrowUp"].includes(event.key)) { event.preventDefault(); setActive((activeIndex + (event.key === "ArrowDown" ? 1 : -1) + list.children.length) % list.children.length); }
      else if (event.key === "Enter") { event.preventDefault(); choose(list.children[activeIndex].textContent); }
      else if (event.key === "Tab" && !event.shiftKey) { input.value = list.children[activeIndex].textContent; hide(); }
    }
  });
  return render;
}
