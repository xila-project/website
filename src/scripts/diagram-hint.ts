// A diagram or a table that is wider than its column scrolls sideways. This
// script states that below it, only while it overflows.
//
// One observer serves every block. It reads all the widths before it changes a
// hint, so the browser computes the layout one time and not one time for each
// block.
const hints = new Map<Element, HTMLParagraphElement>();
const observer = new ResizeObserver((entries) => {
  const changes = entries.map(
    ({ target }) =>
      [hints.get(target)!, target.scrollWidth <= target.clientWidth] as const,
  );
  for (const [hint, hidden] of changes) hint.hidden = hidden;
});
for (const block of document.querySelectorAll<HTMLElement>(
  ".diagram, .summary, .table-scroll, .sl-markdown-content table:not(.summary table, .table-scroll table)",
)) {
  const name = block.matches(".diagram") ? "diagram" : "table";
  const hint = document.createElement("p");
  hint.className = "diagram-hint";
  hint.textContent = `Scroll sideways to see the full ${name}.`;
  hint.hidden = true;
  hints.set(block, hint);
  block.after(hint);
  observer.observe(block);
}
