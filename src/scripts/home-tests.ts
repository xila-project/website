/*
 * The replay of the serial log excerpt on the home page (decision record
 * 0029). The lines appear one at a time the first time the console comes
 * into view, and again after "Replay log". The hidden lines keep their
 * place, so the page does not move. Reduced motion and Datasheet mode show
 * every line at once.
 */
const LINE_INTERVAL = 460;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

export function startHomeTests() {
  const panel = document.querySelector<HTMLElement>(".home-console");
  const control = panel?.querySelector<HTMLButtonElement>(
    "[data-console-control]",
  );
  if (!panel || !control) return;
  const root = document.documentElement;
  const lines = [...panel.querySelectorAll<HTMLElement>("pre span")];
  const canMove = () =>
    !reducedMotion.matches && root.dataset.datasheet !== "on";
  let timer = 0;

  const showAll = () => {
    clearInterval(timer);
    timer = 0;
    for (const line of lines) line.style.removeProperty("opacity");
    control.textContent = "Replay log";
  };

  const play = () => {
    if (!canMove()) return showAll();
    lines.forEach((line, index) => {
      if (index > 0) line.style.opacity = "0";
    });
    let next = 1;
    control.textContent = "Show all";
    timer = window.setInterval(() => {
      if (!canMove()) return showAll();
      lines[next++]?.style.removeProperty("opacity");
      if (next >= lines.length) showAll();
    }, LINE_INTERVAL);
  };

  control.addEventListener("click", () => (timer ? showAll() : play()));
  reducedMotion.addEventListener("change", () => {
    if (!canMove()) showAll();
  });
  new MutationObserver(() => {
    if (!canMove()) showAll();
  }).observe(root, { attributeFilter: ["data-datasheet"] });

  const firstView = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      firstView.disconnect();
      play();
    },
    { threshold: 0.35 },
  );
  firstView.observe(panel);
}
