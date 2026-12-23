/*
 * The header of a page with a dark first screen takes the ground of the section below it
 * (decision records 0057 and 0058). Without this script, it stays dark.
 */
const header = document.querySelector<HTMLElement>("header.header");
const sections = [
  ...document.querySelectorAll<HTMLElement>(".home-section, .landing-section"),
];

if (header) {
  let frame = 0;
  const update = () => {
    frame = 0;
    // The section at the lower edge of the header decides.
    const line = header.offsetHeight;
    const below = sections.find((section) => {
      const { top, bottom } = section.getBoundingClientRect();
      return top <= line && bottom > line;
    });
    // The search and the menu are inside the header and use the page colours.
    const dialog = header.querySelector("dialog[open]");
    document.documentElement.dataset.headerGround =
      !dialog && (!below || below.matches(".home-ink, .landing-ink"))
        ? "ink"
        : "page";
  };
  const request = () => (frame ||= requestAnimationFrame(update));
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  // The catalog hides its first screen when a package opens.
  new ResizeObserver(request).observe(document.body);
  new MutationObserver(update).observe(header, {
    subtree: true,
    attributeFilter: ["open"],
  });
  update();
}
