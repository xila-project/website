/*
 * Behaviour of the first screen of the home page (decision records 0026 and
 * 0027): the tabs of the captures, the boot animation and the milestones.
 */
import {
  CLOCKWISE_RANK,
  DIRECTION,
  END,
  armState,
  squareOpacity,
} from "./bootsplash";
import { connectTabs } from "./tabs";

const MILESTONE_INTERVAL = 4600;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

export function startHomeHero() {
  const hero = document.querySelector<HTMLElement>(".home-hero");
  if (!hero) return;
  const root = document.documentElement;
  const canMove = () =>
    !reducedMotion.matches && root.dataset.datasheet !== "on";

  // The boot animation over the desk.
  const control = hero.querySelector<HTMLButtonElement>(
    "[data-bootsplash-control]",
  );
  const symbol = hero.querySelector<SVGSVGElement>(".home-bootsplash svg");
  const group = symbol?.querySelector("g");
  const parts = group ? ([...group.children] as SVGGraphicsElement[]) : [];
  let frame = 0;

  const stopBootsplash = () => {
    cancelAnimationFrame(frame);
    for (const part of parts) {
      part.removeAttribute("transform");
      part.style.removeProperty("opacity");
    }
    delete root.dataset.bootsplash;
    if (control) control.textContent = "Replay boot animation";
  };

  const playBootsplash = () => {
    if (!symbol || !group || !canMove()) return stopBootsplash();
    const [square, ...arms] = parts;
    // Core measures the arm travel in pixels of the symbol. The arms move in
    // the units of the scaled group of the brand drawing.
    const size = Math.round(symbol.getBoundingClientRect().width);
    const scale = group.transform.baseVal[0]?.matrix.a ?? 1;
    const unitsPerPixel = size > 0 ? 64 / size / scale : 0;
    const start = performance.now();
    root.dataset.bootsplash = "running";
    if (control) control.textContent = "Skip boot animation";
    const draw = (now: number) => {
      const time = Math.max(0, Math.trunc(now - start));
      if (time >= END || !canMove()) return stopBootsplash();
      square.style.opacity = String(squareOpacity(time) / 255);
      arms.forEach((arm, index) => {
        const { offset, opacity } = armState(CLOCKWISE_RANK[index], time, size);
        const [x, y] = DIRECTION[index];
        const travel = offset * unitsPerPixel;
        arm.setAttribute("transform", `translate(${x * travel} ${y * travel})`);
        arm.style.opacity = String(opacity / 255);
      });
      frame = requestAnimationFrame(draw);
    };
    draw(start);
  };

  control?.addEventListener("click", () =>
    root.dataset.bootsplash === "running" ? stopBootsplash() : playBootsplash(),
  );

  // A visitor who uses the captures wants the desk, not the animation.
  const tablist = hero.querySelector<HTMLElement>('[role="tablist"]');
  if (tablist) connectTabs(tablist, stopBootsplash);
  for (const element of hero.querySelectorAll(
    '[role="tablist"], [role="tabpanel"]',
  ))
    element.addEventListener("focusin", stopBootsplash);

  if (root.dataset.bootsplash === "waiting") playBootsplash();

  // The milestones: every 4.6 seconds the first item moves to the end.
  const ticker = hero.querySelector<HTMLElement>(".home-ticker");
  const list = ticker?.querySelector("ul");
  const pause = ticker?.querySelector<HTMLButtonElement>(".home-ticker-pause");
  if (ticker && list && pause) {
    pause.addEventListener("click", () =>
      pause.setAttribute(
        "aria-pressed",
        String(pause.getAttribute("aria-pressed") !== "true"),
      ),
    );
    setInterval(() => {
      if (
        !canMove() ||
        document.hidden ||
        pause.getAttribute("aria-pressed") === "true" ||
        ticker.matches(":hover, :focus-within") ||
        ticker.getBoundingClientRect().bottom <= 0 ||
        !list.firstElementChild
      )
        return;
      list.append(list.firstElementChild);
      list.animate(
        [
          { opacity: 0.55, transform: "translateY(3px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 280 },
      );
    }, MILESTONE_INTERVAL);
  }

  // Datasheet mode and reduced motion stop the animation at once.
  new MutationObserver(() => {
    if (!canMove()) stopBootsplash();
  }).observe(root, { attributeFilter: ["data-datasheet"] });
  reducedMotion.addEventListener("change", () => {
    if (!canMove()) stopBootsplash();
  });
}
