const logos = "img.header-brand-logo, img.login-brand-logo";
for (const type of ["contextmenu", "dragstart"]) {
  document.addEventListener(type, event => {
    if (event.target.closest?.(logos)) event.preventDefault();
  });
}
