// A diagram or a table that is wider than its column scrolls sideways. This
// script states that below it, only while it overflows.
for (const block of document.querySelectorAll<HTMLElement>(
  ".diagram, .sl-markdown-content table",
)) {
  const name = block.matches("table") ? "table" : "diagram";
  const hint = document.createElement("p");
  hint.className = "diagram-hint";
  hint.textContent = `Scroll sideways to see the full ${name}.`;
  block.after(hint);
  new ResizeObserver(() => {
    hint.hidden = block.scrollWidth <= block.clientWidth;
  }).observe(block);
}
