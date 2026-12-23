// The theme closes its page menu on Escape, but leaves the focus on a link
// that is then hidden. Give the focus back to the button of the menu.
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  document.activeElement
    ?.closest(".markdown-actions-dropdown")
    ?.querySelector<HTMLElement>(".markdown-actions-trigger")
    ?.focus();
});
