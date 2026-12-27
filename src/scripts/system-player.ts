import { ACTS, caption } from "./system-acts";
import type { BlockId } from "./system-layout";
import { ease, locate, stepCount, STEP_TIME, TRAVEL } from "./system-state";

const figure = document.querySelector<HTMLElement>("[data-system]");
if (figure) setup(figure);

function setup(figure: HTMLElement) {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const choices = [...figure.querySelectorAll<HTMLButtonElement>("[data-act]")];
  const lists = figure.querySelector<HTMLDetailsElement>("[data-sequences]")!;
  const narrow = matchMedia("(max-width: 1199px)");
  const pause = figure.querySelector<HTMLButtonElement>("[data-pause]")!;
  const text = figure.querySelector<HTMLElement>("[data-caption]")!;
  const note = figure.querySelector<HTMLAnchorElement>("[data-note]")!;
  const drawings = [...figure.querySelectorAll<SVGSVGElement>(":scope > svg")];
  const boot = ACTS[0].steps;
  const total = stepCount(ACTS);
  /** The position in steps, from the first step of the first sequence. */
  let position = 0;
  let shown = "";
  let booted = false;
  let switched = false;
  let playing = true;
  let visible = false;
  let explained = "";
  /** After a choice of the reader, the map plays one sequence and stops at this position. */
  let end = Infinity;
  let frame = 0;
  let previous = 0;

  function say(value: string) {
    if (text.textContent === value) return;
    text.textContent = value;
    if (reduced.matches) return;
    text.getAnimations().forEach((animation) => animation.cancel());
    text.animate(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 350, easing: "ease-out" },
    );
  }

  function draw() {
    const { act, step, progress } = locate(ACTS, position);
    const { steps } = ACTS[act];
    const current = steps[step];
    const travel =
      current.from && !reduced.matches ? Math.min(1, progress / TRAVEL) : 1;
    const arrived = travel === 1;
    if (act > 0) booted = true;

    const drawing = drawings.find(
      (element) => element.getBoundingClientRect().width,
    );
    if (drawing) {
      const signal = drawing.querySelector<SVGGElement>(".signal")!;
      const trace = drawing.querySelector<SVGPathElement>(
        `[data-trace="${act}.${step}"]`,
      );
      signal.toggleAttribute("data-moving", !arrived);
      if (trace) {
        const share = ease(travel);
        trace.style.strokeDashoffset = String(1 - share);
        const point = trace.getPointAtLength(trace.getTotalLength() * share);
        // The label stays inside the drawing.
        const half = signal.querySelector("rect")!.width.baseVal.value / 2 + 4;
        const x = Math.min(
          drawing.viewBox.baseVal.width - half,
          Math.max(half, point.x),
        );
        signal
          .querySelector("circle")!
          .setAttribute("transform", `translate(${point.x} ${point.y})`);
        signal
          .querySelector("g")!
          .setAttribute("transform", `translate(${x} ${point.y})`);
      }
    }

    // The rest changes only at the start of a step and when the signal arrives.
    const key = `${act}.${step}.${arrived}`;
    if (key === shown) return;
    shown = key;

    const done = steps.slice(0, step + (arrived ? 1 : 0));
    const active = arrived ? current.block : current.from;
    const used = new Set(done.map(({ block }) => block));
    const started = new Map<string, number>();
    for (const item of booted && act > 0 ? boot : done)
      [item.block, ...(item.starts ?? [])].forEach((id, order) =>
        started.set(id, order),
      );
    for (const element of figure.querySelectorAll<SVGGElement>(
      "[data-block]",
    )) {
      const id = element.dataset.block as BlockId;
      element.toggleAttribute("data-started", started.has(id));
      element.style.setProperty(
        "--order",
        String(act === 0 ? (started.get(id) ?? 0) : 0),
      );
      element.toggleAttribute("data-used", act > 0 && used.has(id));
      element.toggleAttribute("data-active", id === active);
    }
    for (const trace of figure.querySelectorAll<SVGPathElement>(
      "[data-trace]",
    )) {
      const [sequence, number] = trace.dataset.trace!.split(".").map(Number);
      const past = sequence === act && number < step;
      trace.toggleAttribute("data-past", past);
      if (sequence !== act || number !== step)
        trace.style.strokeDashoffset = past ? "0" : "1";
    }
    for (const signal of figure.querySelectorAll<SVGGElement>(".signal")) {
      const label = signal.querySelector("text")!;
      label.textContent = current.signal ?? "";
      const width = (current.signal?.length ?? 0) * 7.3 + 18;
      const back = signal.querySelector("rect")!;
      back.setAttribute("width", String(width));
      back.setAttribute("x", String(-width / 2));
    }

    const sets = new Set(done.map((item) => item.sets));
    // After their sequence, the pin and the switch keep their state until the
    // board starts again.
    if (act < 2) switched = sets.has("high");
    else if (switched) sets.add("high").add("shown");
    for (const state of ["high", "shown", "updated", "denied"] as const)
      figure.toggleAttribute(`data-${state}`, sets.has(state));
    figure.toggleAttribute("data-press", act === 1 && step === 0);
    choices.forEach((choice, index) => {
      choice.setAttribute("aria-pressed", String(index === act));
      choice.style.setProperty(
        "--progress",
        index === act ? String((step + 1) / steps.length) : "0",
      );
    });
    if (!explained) say(caption(ACTS[act], step));
    note.hidden = !ACTS[act].note;
    if (ACTS[act].note) {
      note.textContent = ACTS[act].note.text;
      note.href = ACTS[act].note.href;
    }
  }

  function running() {
    return (
      figure.hasAttribute("data-player") &&
      playing &&
      visible &&
      !explained &&
      !document.hidden &&
      !reduced.matches
    );
  }
  function tick(now: number) {
    frame = 0;
    if (!running()) return;
    // A tab that returns from the background must not skip steps.
    position += Math.min(now - previous, 100) / STEP_TIME;
    previous = now;
    if (position >= end) {
      position = end - 0.001;
      playing = false;
    } else position %= total;
    draw();
    update();
  }
  function update() {
    pause.setAttribute(
      "aria-label",
      reduced.matches ? "Next step" : playing ? "Pause" : "Play",
    );
    if (running() && !frame) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function start() {
    text.removeAttribute("aria-live");
    const active = root.dataset.datasheet !== "on";
    figure.toggleAttribute("data-player", active);
    // The lists are long, so the reader opens them. The player hides them from
    // sight only, so they stay open for it.
    lists.open = active;
    if (!active) return;
    // With reduced motion, nothing plays: the map starts after the boot.
    if (reduced.matches) position = boot.length - 1;
    shown = "";
    draw();
    update();
    // With reduced motion, the caption changes only after an action of the
    // reader, so a screen reader can say it. The first caption stays silent.
    if (reduced.matches) text.setAttribute("aria-live", "polite");
  }

  // The map plays by itself until the reader uses it. Then it plays only what
  // the reader asks for (decision record 0061). With reduced motion, a sequence
  // shows its first step and the button shows the next one (record 0067).
  choices.forEach((choice, index) =>
    choice.addEventListener("click", () => {
      forget();
      playing = true;
      position = stepCount(ACTS.slice(0, index));
      end = position + ACTS[index].steps.length;
      draw();
      update();
    }),
  );
  pause.addEventListener("click", () => {
    forget();
    if (reduced.matches) {
      // The next step of the same sequence that has a text, then its first step
      // again.
      const { act, step } = locate(ACTS, position);
      const { steps } = ACTS[act];
      let next = step;
      do next = (next + 1) % steps.length;
      while (!steps[next].text);
      position = stepCount(ACTS.slice(0, act)) + next;
      draw();
      return;
    }
    playing = !playing;
    end = Infinity;
    update();
  });
  // A mouse that moves to a block and stays there shows what the block does.
  // The scroll also moves blocks below a mouse that rests: that must not count.
  let hover = 0;
  function forget() {
    clearTimeout(hover);
    if (!explained) return;
    explained = "";
    const { act, step } = locate(ACTS, position);
    say(caption(ACTS[act], step));
    update();
  }
  for (const block of figure.querySelectorAll<SVGGElement>("[data-about]")) {
    block.addEventListener("pointermove", (event) => {
      const moved = event.movementX || event.movementY;
      if (event.pointerType !== "mouse" || !moved) return;
      if (explained || !figure.hasAttribute("data-player")) return;
      clearTimeout(hover);
      hover = window.setTimeout(() => {
        explained = block.dataset.about!;
        say(explained);
        playing = false;
        update();
      }, 250);
    });
    block.addEventListener("pointerleave", forget);
  }
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      update();
    },
    // The map can be higher than the screen, so a share of its height is not safe.
    { rootMargin: "-25% 0px" },
  ).observe(figure);
  addEventListener("scroll", forget, { passive: true });
  addEventListener("resize", () => {
    shown = "";
    if (figure.hasAttribute("data-player")) draw();
  });
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", start);
  narrow.addEventListener("change", start);
  new MutationObserver(start).observe(root, {
    attributeFilter: ["data-datasheet"],
  });
  start();
}
