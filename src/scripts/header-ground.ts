/*
 * The header of a page with a dark first screen is dark over this screen. Then it
 * takes the ground of the page, one time (decision record 0061). Without this
 * script, it stays dark.
 */
const header = document.querySelector<HTMLElement>("header.header");
const sections = [
  ...document.querySelectorAll<HTMLElement>(".home-section, .landing-section"),
];
const isDark = (section: HTMLElement) =>
  section.matches(".home-ink, .landing-ink");

if (header) {
  let frame = 0;
  const update = () => {
    frame = 0;
    // A hidden section has no box. The catalog hides its first screen.
    const shown = sections.filter((section) => section.offsetHeight);
    const next = shown.find((section) => !isDark(section));
    const first =
      shown.length > 0 &&
      isDark(shown[0]) &&
      (!next || next.getBoundingClientRect().top > header.offsetHeight + 1);
    // The search and the menu are inside the header and use the page colours.
    const dialog = header.querySelector("dialog[open]");
    document.documentElement.dataset.headerGround =
      !dialog && first ? "ink" : "page";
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
