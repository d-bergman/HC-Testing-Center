import { REVIEW_ACCESS_KEY, reviewUnlocked, verifyReviewPassword } from "./it-review-auth.mjs";
let gate;

function openGate(openInNewTab) {
  if (gate) return Promise.resolve(false);
  const previousFocus = document.activeElement;
  return new Promise(resolve => {
    gate = document.createElement("section"); gate.id = "itReviewGateModal";
    gate.className = "account-login-gate it-review-gate"; gate.setAttribute("role", "dialog"); gate.setAttribute("aria-modal", "true"); gate.setAttribute("aria-labelledby", "itReviewHeading");
    gate.innerHTML = `<form class="account-login-panel"><img class="login-brand-logo" alt="Harper College" width="270" height="38" draggable="false" /><h1 id="itReviewHeading">IT Evaluation Demo</h1><p class="text-secondary-custom">Fictional sample data only. No connection to live records.</p><label class="form-label" for="itReviewPassword">Review password</label><input id="itReviewPassword" type="password" class="form-control" autocomplete="off" required /><p class="password-error mt-2" role="alert"></p><div class="d-flex gap-2 mt-3"><button type="button" class="btn btn-secondary" data-review-cancel>Cancel</button><button type="submit" class="btn btn-primary-custom">Unlock Demo</button></div></form>`;
    gate.querySelector("img").src = new URL("../img/harper-logo-vector.svg", import.meta.url).href;
    document.body.appendChild(gate);
    const element = gate, input = element.querySelector("input"), error = element.querySelector('[role="alert"]');
    function close(value) { element.remove(); gate = null; previousFocus?.focus(); resolve(value); }
    element.querySelector("[data-review-cancel]").addEventListener("click", () => close(false));
    element.addEventListener("keydown", event => {
      if (event.key === "Escape") { event.preventDefault(); close(false); }
      if (event.key === "Tab") {
        const items = [...element.querySelectorAll('input:not(:disabled),button:not(:disabled),a[href]')], first = items[0], last = items.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
    element.querySelector("form").addEventListener("submit", async event => {
      event.preventDefault();
      const submit = element.querySelector('[type="submit"]'); if (submit.disabled) return;
      submit.disabled = true; error.textContent = "";
      try {
        const valid = await verifyReviewPassword(input.value); input.value = "";
        if (!valid) throw new Error("The review password is incorrect.");
        localStorage.setItem(REVIEW_ACCESS_KEY, String(Date.now() + 3_600_000));
        if (!openInNewTab) { close(true); return; }
        element.querySelector('label[for="itReviewPassword"]').remove();
        input.remove(); submit.remove();
        const link = document.createElement("a"); link.className = "btn btn-primary-custom";
        link.href = new URL("../../demo/dashboard.html", import.meta.url).href;
        link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = "Open Isolated Demo";
        link.addEventListener("click", () => close(true)); element.querySelector('.d-flex').append(link); link.focus();
      } catch (failure) { error.textContent = failure.message; input.focus(); }
      finally { submit.disabled = false; }
    });
    input.focus();
  });
}

export async function requireReviewAccess() {
  if (reviewUnlocked()) return true;
  return openGate(false);
}

document.addEventListener("keydown", event => {
  if (event.code === "KeyI" && event.ctrlKey && event.altKey && event.shiftKey && !event.metaKey && !event.repeat && !location.pathname.includes("/demo/")) {
    event.preventDefault(); void openGate(true);
  }
});
