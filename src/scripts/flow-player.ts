for (const stage of document.querySelectorAll<HTMLElement>("[data-flow-stage]"))
  setup(stage);

function setup(stage: HTMLElement) {
  const operations = [
    ...stage.querySelectorAll<HTMLElement>("[data-operation]"),
  ];
  const choices = [
    ...stage.querySelectorAll<HTMLButtonElement>("[data-choice]"),
  ];
  const play = stage.querySelector<HTMLButtonElement>("[data-play]")!;
  const track = stage.querySelector<HTMLElement>("[data-track]")!;
  const status = stage.querySelector<HTMLElement>('[role="status"]')!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let operation = operations[0];
  let steps: HTMLElement[] = [];
  let current = 0;
  let playing = !reduced.matches;
  let visible = false;
  let timer = 0;
  let frame = 0;

  function schedule() {
    clearTimeout(timer);
    play.hidden = reduced.matches;
    play.textContent = playing ? "Pause" : "Play";
    if (playing && visible && !document.hidden)
      timer = window.setTimeout(() => show(current + 1, false), 5000);
  }

  function pulse() {
    cancelAnimationFrame(frame);
    for (const token of stage.querySelectorAll("circle[data-token]"))
      token.setAttribute("cx", "-20");
    if (reduced.matches || document.hidden || !visible) return;
    const diagram = [...operation.querySelectorAll<SVGSVGElement>("svg")].find(
      (element) => element.clientWidth,
    );
    const path = diagram?.querySelector<SVGPathElement>(
      `[data-edge="${current}"] path`,
    );
    if (!diagram || !path) return;
    const token = diagram.querySelector<SVGCircleElement>("[data-token]")!;
    const start = performance.now();
    const length = path.getTotalLength();
    function move(now: number) {
      const progress = Math.max(0, (now - start) / 900);
      if (progress >= 1) {
        token.setAttribute("cx", "-20");
        return;
      }
      const point = path!.getPointAtLength(length * progress);
      token.setAttribute("cx", String(point.x));
      token.setAttribute("cy", String(point.y));
      frame = requestAnimationFrame(move);
    }
    frame = requestAnimationFrame(move);
  }

  function show(index: number, manual = true) {
    if (manual) playing = false;
    current = (index + steps.length) % steps.length;
    const active = steps[current];
    steps.forEach((step, position) => {
      const button = track.children[position];
      for (const element of [button, step]) {
        if (position === current) element.setAttribute("aria-current", "step");
        else element.removeAttribute("aria-current");
      }
      button.toggleAttribute("data-done", position < current);
    });
    for (const item of operation.querySelectorAll<SVGElement>(
      "[data-stop],[data-edge]",
    )) {
      const { stop, edge } = item.dataset;
      const selected =
        stop === active.dataset.target || Number(edge) === current;
      item.dataset.state = selected
        ? "active"
        : Number(stop ?? edge) < current
          ? "done"
          : "pending";
    }
    // Read the text independently of visibility changes in this frame.
    status.textContent = manual
      ? [...active.querySelectorAll("span, strong, p")]
          .map((part) => part.textContent?.trim())
          .join(". ")
      : "";
    pulse();
    schedule();
  }

  function choose(index: number, manual = true) {
    operations.forEach((section, position) => {
      section.hidden = position !== index;
      choices[position].setAttribute(
        "aria-pressed",
        String(position === index),
      );
    });
    operation = operations[index];
    steps = [...operation.querySelectorAll("li")];
    track.replaceChildren(
      ...steps.map((step, position) => {
        const button = document.createElement("button");
        button.type = "button";
        button.title = `${position + 1}. ${step.querySelector("strong")!.textContent}`;
        button.setAttribute("aria-label", button.title);
        button.onclick = () => show(position);
        return button;
      }),
    );
    show(0, manual);
  }
  choices.forEach((button, index) => (button.onclick = () => choose(index)));
  stage.querySelector<HTMLButtonElement>("[data-previous]")!.onclick = () =>
    show(current - 1);
  stage.querySelector<HTMLButtonElement>("[data-next]")!.onclick = () =>
    show(current + 1);
  play.onclick = () => {
    playing = !playing && !reduced.matches;
    schedule();
  };
  stage.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const stop = event.target.closest<SVGElement>("[data-stop]");
    if (stop) show(Number(stop.dataset.stop));
  });
  stage.onkeydown = (event) => {
    if (event.target instanceof HTMLAnchorElement) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    show(current + (event.key === "ArrowLeft" ? -1 : 1));
  };
  stage.addEventListener("focusin", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      playing = false;
      schedule();
    }
  });
  reduced.onchange = () => {
    playing = false;
    pulse();
    schedule();
  };
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(stage);
  stage.dataset.ready = "";
  choose(0, false);
}
