/*
 * The state of the architecture schematic (decision record 0033). The
 * component draws every block at build time. This script enables the
 * controls, draws connections and moves a dot along the current trace.
 *
 * - A flow has steps. The current step marks its block "active", the blocks
 *   of earlier steps "visited", later ones "pending", and the other blocks
 *   "off". A trace joins each step to the step before it.
 * - The steps play on their own while the figure is on screen and the page is
 *   visible. A step button, Previous or Next pauses them.
 * - Under reduced motion, nothing plays and no dot moves.
 * - A click, Enter or Space on a block opens its details and, in the layer
 *   view, draws a trace to each related block. Escape closes them.
 */
import { route, type Box } from "./architecture-layout";

const STEP_MILLISECONDS = 2600;
const PULSE_MILLISECONDS = 700;
const SVG = "http://www.w3.org/2000/svg";

export function start() {
  for (const root of document.querySelectorAll<HTMLElement>(
    "[data-architecture-schematic]:not([data-ready])",
  )) {
    setup(root);
    root.dataset.ready = "";
  }
}

function setup(root: HTMLElement) {
  const svgs = [...root.querySelectorAll<SVGSVGElement>("svg[data-layout]")];
  const flowButtons = [
    ...root.querySelectorAll<HTMLButtonElement>("[data-flow]"),
  ];
  const stepLists = [...root.querySelectorAll<HTMLElement>("[data-steps]")];
  const player = root.querySelector<HTMLElement>("[data-player]")!;
  const play = root.querySelector<HTMLButtonElement>("[data-play]")!;
  const counter = root.querySelector<HTMLElement>("[data-counter]")!;
  const caption = root.querySelector<HTMLElement>("[data-caption]")!;
  const details = root.querySelector<HTMLElement>("[data-details]")!;
  const introduction = caption.textContent ?? "";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Hidden copies of every step text share the cell of the caption. In a flow
  // view, the caption keeps the height of the longest one, so the drawing does
  // not move during playback.
  const reserve = caption.parentElement!;

  let flow = "";
  let step = 0;
  let selected = "";
  let paused = false;
  const announcement = root.querySelector<HTMLElement>("[data-announcement]")!;
  let timer = 0;
  let frame = 0;

  for (const item of root.querySelectorAll<HTMLElement>("[data-step]")) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.textContent;
    button.dataset.node = item.dataset.node;
    button.addEventListener("click", () => go(Number(item.dataset.step), true));
    item.replaceChildren(button);
    const copy = document.createElement("p");
    copy.dataset.reserved = "";
    copy.textContent = button.textContent;
    reserve.append(copy);
  }

  const stepButtons = () => [
    ...root.querySelectorAll<HTMLButtonElement>(
      `[data-steps="${flow}"] button`,
    ),
  ];
  const steps = () =>
    stepButtons().map((button) => ({
      node: button.dataset.node ?? "",
      text: button.textContent?.trim() ?? "",
    }));
  // The controls and the drawing can be on different screens on a phone.
  // Read their current positions even if Play precedes the observer callback.
  const surfaces = [player, ...svgs];
  function canPlay() {
    if (!flow || paused || document.hidden || reducedMotion.matches)
      return false;
    return surfaces.some((surface) => {
      const { top, bottom, left, right } = surface.getBoundingClientRect();
      return top < innerHeight && bottom > 0 && left < innerWidth && right > 0;
    });
  }

  function announceStep(prefix = "") {
    announcement.textContent = [
      prefix,
      counter.textContent,
      caption.textContent,
    ]
      .filter(Boolean)
      .join(" ");
  }

  function boxOf(element: SVGGElement): Box {
    const [x, y, width, height] = (element.dataset.box ?? "")
      .split(" ")
      .map(Number);
    return { x, y, width, height };
  }

  function trace(
    svg: SVGSVGElement,
    from: string,
    to: string,
    current: boolean,
  ) {
    const elements = [...svg.querySelectorAll<SVGGElement>("[data-node]")];
    const boxes = elements.map(boxOf);
    const boxFor = (node: string) =>
      boxes[elements.findIndex((element) => element.dataset.node === node)];
    const a = boxFor(from);
    const b = boxFor(to);
    if (!a || !b || from === to) return;
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", route(a, b, Number(svg.dataset.gap), boxes));
    if (current) path.setAttribute("data-current", "");
    svg.querySelector("[data-traces]")?.append(path);
  }

  // The name and description of a block, from its details.
  function summary(node: string) {
    const section = details.querySelector(`[data-details-of="${node}"]`);
    const name = section?.querySelector(":is(h2, h3, h4)")?.textContent;
    const text = section?.querySelector("p:not([class])")?.textContent;
    const status = section?.querySelector("[data-status]")?.textContent?.trim();
    const title = status ? `${name} (${status})` : name;
    return name && text ? `${title}: ${text}` : "";
  }

  function render() {
    const list = steps();
    const order = list.map((item) => item.node);
    const neighbours = new Set<string>();

    for (const svg of svgs) {
      svg.querySelector("[data-traces]")?.replaceChildren();
      for (const node of svg.querySelectorAll<SVGGElement>("[data-node]")) {
        const id = node.dataset.node ?? "";
        let state = "on";
        if (flow) {
          const first = order.indexOf(id);
          if (first < 0) state = "off";
          else if (order[step] === id) state = "active";
          else if (order.slice(0, step).includes(id)) state = "visited";
          else state = "pending";
        }
        node.dataset.state = state;
        node.toggleAttribute("data-selected", id === selected);
        node.setAttribute("aria-pressed", String(id === selected));
        if (!flow && id === selected) {
          for (const other of (node.dataset.neighbours ?? "").split(" ")) {
            if (other) neighbours.add(other);
          }
        }
      }
      for (const node of svg.querySelectorAll<SVGGElement>("[data-node]")) {
        node.toggleAttribute(
          "data-related",
          neighbours.has(node.dataset.node ?? ""),
        );
      }
      if (flow) {
        for (let index = 1; index <= step; index += 1) {
          trace(svg, order[index - 1], order[index], index === step);
        }
      } else if (selected) {
        for (const other of neighbours) trace(svg, selected, other, false);
      }
    }

    for (const button of flowButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.flow === flow));
    }
    for (const section of stepLists) {
      section.toggleAttribute("data-current", section.dataset.steps === flow);
    }
    stepButtons().forEach((button, index) => {
      if (index === step) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    for (const section of details.querySelectorAll<HTMLElement>(
      "[data-details-of]",
    )) {
      section.hidden = section.dataset.detailsOf !== selected;
    }
    details.toggleAttribute("data-open", selected !== "");

    player.hidden = flow === "";
    reserve.toggleAttribute("data-flow-view", flow !== "");
    play.hidden = reducedMotion.matches;
    play.textContent = canPlay() ? "Pause" : "Play";
    counter.textContent = flow ? `Step ${step + 1} of ${list.length}` : "";
    caption.textContent = flow
      ? (list[step]?.text ?? "")
      : summary(selected) || introduction;
  }

  // Moves the dot along the current trace of the visible layout.
  function pulse() {
    cancelAnimationFrame(frame);
    for (const svg of svgs)
      svg
        .querySelector<SVGCircleElement>("[data-pulse]")
        ?.setAttribute("cx", "-10");
    if (reducedMotion.matches) return;
    const svg = svgs.find((item) => item.getBoundingClientRect().width > 0);
    const path = svg?.querySelector<SVGPathElement>(
      "[data-traces] [data-current]",
    );
    const dot = svg?.querySelector<SVGCircleElement>("[data-pulse]");
    if (!path || !dot) return;
    const length = path.getTotalLength();
    const begin = performance.now();
    const move = (now: number) => {
      const progress = Math.min(1, (now - begin) / PULSE_MILLISECONDS);
      const point = path.getPointAtLength(length * progress);
      dot.setAttribute("cx", String(point.x));
      dot.setAttribute("cy", String(point.y));
      if (progress < 1) frame = requestAnimationFrame(move);
      else dot.setAttribute("cx", "-10");
    };
    frame = requestAnimationFrame(move);
  }

  function schedule() {
    clearTimeout(timer);
    if (!canPlay()) return;
    timer = window.setTimeout(() => {
      // After the last step, the flow starts again.
      go((step + 1) % steps().length, false);
      schedule();
    }, STEP_MILLISECONDS);
  }

  function go(index: number, byUser: boolean) {
    const count = steps().length;
    if (!count) return;
    step = Math.max(0, Math.min(count - 1, index));
    selected = steps()[step].node;
    if (byUser) paused = true;
    render();
    pulse();
    if (byUser) {
      announceStep();
      schedule();
    }
  }

  function choose(id: string) {
    flow = id;
    step = 0;
    paused = false;
    selected = id ? (steps()[0]?.node ?? "") : "";
    render();
    // A flow that is not ready says so first.
    const status = root
      .querySelector(`[data-flow="${id}"] .schematic-tag`)
      ?.textContent?.trim();
    announceStep(status && `${status}.`);
    pulse();
    schedule();
  }

  function select(id: string) {
    selected = selected === id && !flow ? "" : id;
    if (flow) {
      const order = steps().map((item) => item.node);
      const next = order.indexOf(id, step);
      const index = next < 0 ? order.indexOf(id) : next;
      if (index >= 0) return go(index, true);
      paused = true;
      clearTimeout(timer);
    }
    render();
    // A screen reader in browse mode sends a click and no key, so the focus
    // stays on the block: the status region gives the result.
    announcement.textContent = summary(selected);
  }

  for (const button of flowButtons) {
    button.addEventListener("click", () => choose(button.dataset.flow ?? ""));
  }
  root
    .querySelector("[data-previous]")
    ?.addEventListener("click", () => go(step - 1, true));
  root
    .querySelector("[data-next]")
    ?.addEventListener("click", () => go(step + 1, true));
  play.addEventListener("click", () => {
    paused = canPlay();
    render();
    schedule();
  });
  for (const svg of svgs) {
    for (const node of svg.querySelectorAll<SVGGElement>("[data-node]")) {
      node.setAttribute("role", "button");
      node.setAttribute("tabindex", "0");
      node.setAttribute("aria-controls", details.id);
    }
    svg.addEventListener("click", (event) => {
      const node = (event.target as Element).closest<SVGGElement>(
        "[data-node]",
      );
      if (node) select(node.dataset.node ?? "");
    });
    svg.addEventListener("keydown", (event) => {
      const node = (event.target as Element).closest<SVGGElement>(
        "[data-node]",
      );
      if (!node || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      select(node.dataset.node ?? "");
      details
        .querySelector<HTMLElement>(
          "[data-details-of]:not([hidden]) [tabindex]",
        )
        ?.focus();
    });
  }
  details.addEventListener("focusin", () => {
    if (!flow || paused) return;
    paused = true;
    render();
    schedule();
  });
  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !selected) return;
    if (details.contains(document.activeElement)) {
      const visible = svgs.find((svg) => svg.getClientRects().length);
      visible?.querySelector<SVGGElement>(`[data-node="${selected}"]`)?.focus();
    }
    selected = "";
    render();
  });

  // Any visible part counts, even when the figure spans several screens.
  function refreshPlayback() {
    play.textContent = canPlay() ? "Pause" : "Play";
    schedule();
  }
  const visibility = new IntersectionObserver(refreshPlayback);
  for (const surface of surfaces) visibility.observe(surface);
  document.addEventListener("visibilitychange", refreshPlayback);
  reducedMotion.addEventListener("change", () => {
    render();
    pulse();
    schedule();
  });

  render();
}
