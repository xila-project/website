// A diagram that is wider than its column scrolls sideways. This script states
// that below it, only while it overflows.
for (const diagram of document.querySelectorAll<HTMLElement>(".diagram")) {
  const hint = document.createElement("p");
  hint.className = "diagram-hint";
  hint.textContent = "Scroll sideways to see the full diagram.";
  diagram.after(hint);
  new ResizeObserver(() => {
    hint.hidden = diagram.scrollWidth <= diagram.clientWidth;
  }).observe(diagram);
}
