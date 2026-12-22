import assert from "node:assert/strict";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { getViteConfig } from "astro/config";
import { fromHtml } from "hast-util-from-html";
import { selectAll } from "hast-util-select";
import { toString } from "hast-util-to-string";
import fs from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { build, createServer } from "vite";

import { drawing } from "../src/scripts/flow-layout.ts";
import { STEP_DELAY } from "../src/scripts/flow-state.ts";

// Decision record 0036: the stage renders every operation from the data, so a
// reader without JavaScript sees all operations, and the player finds the
// elements that it controls.
const model = JSON.parse(
  fs.readFileSync(
    new URL("../src/data/architecture.json", import.meta.url),
    "utf8",
  ),
);

async function render() {
  // Compile the component for the container without starting the Astro application.
  const configuration = await getViteConfig(
    {},
    { configFile: false },
  )({
    command: "build",
    mode: "test",
  });
  const server = await createServer({
    ...configuration,
    appType: "custom",
    logLevel: "silent",
    server: { middlewareMode: true, ws: false, watch: null },
  });
  try {
    const module = await server.ssrLoadModule(
      "/src/components/FlowStage.astro",
    );
    const container = await AstroContainer.create();
    return await container.renderToString(module.default);
  } finally {
    await server.close();
  }
}

const html = await render();
const count = (html, pattern) => [...html.matchAll(pattern)].length;
const sections = (html) =>
  html
    .split(/<section\b/)
    .slice(1)
    .map((part) => part.split("</section>")[0]);

test("the stage renders one named section and one step list for each operation", () => {
  assert.match(html, /<figure[^>]* data-flow-stage[^>]* aria-label="[^"]+"/);
  const found = sections(html);
  assert.equal(found.length, model.flows.length);
  for (const [index, flow] of model.flows.entries()) {
    const section = found[index];
    assert.match(
      section,
      new RegExp(`^[^>]* data-operation[^>]* aria-label="${flow.label}"`),
    );
    assert.match(
      section,
      new RegExp(`<ol[^>]* aria-label="${flow.label} steps"`),
    );
    assert.equal(count(section, /<li\b/g), flow.steps.length, flow.id);
  }
});

test("each step names its target and the stage offers one choice for each operation", () => {
  assert.equal(count(html, /<button[^>]* data-choice\b/g), model.flows.length);
  for (const [index, flow] of model.flows.entries()) {
    const targets = [
      ...sections(html)[index].matchAll(/<li data-target="(\d+)"/g),
    ];
    assert.deepEqual(
      targets.map((match) => Number(match[1])),
      flow.steps.map((step, position) => step.target ?? position),
      flow.id,
    );
  }
});

test("each operation draws a wide and a phone drawing with every block and arrow", () => {
  for (const [index, flow] of model.flows.entries()) {
    const section = sections(html)[index];
    const drawings = section.split(/<svg class="drawing/).slice(1);
    assert.equal(drawings.length, 2, flow.id);
    for (const [position, svg] of drawings.entries()) {
      const view = drawing(flow.id, position === 1);
      const inputs = Object.values(view.inputs ?? {}).flat().length;
      assert.equal(
        count(svg, /data-stop="\d+"/g),
        view.centers.length,
        flow.id,
      );
      assert.equal(
        count(svg, /data-edge="\d+"/g),
        view.routes.length + inputs,
        flow.id,
      );
      assert.equal(count(svg, /data-token/g), 1, flow.id);
    }
  }
});

test("the stage has the controls, the progress track and a polite status region", () => {
  for (const attribute of [
    "data-previous",
    "data-play",
    "data-next",
    "data-track",
  ])
    assert.equal(
      count(html, new RegExp(`<[a-z]+[^>]* ${attribute}\\b`, "g")),
      1,
      attribute,
    );
  assert.match(html, /role="status"/);
  assert.match(html, /aria-label="Previous step"/);
  assert.match(html, /aria-label="Next step"/);
});

// Use the same HTML as the rendering tests. Expose only the browser interfaces
// that the player needs to update the markup and schedule playback.
function playerDocument() {
  const elements = new WeakMap();

  class Element {
    constructor(node) {
      this.node = node;
      const { dataStop, dataEdge, dataTarget } = node.properties ?? {};
      this.dataset = {
        stop: dataStop?.toString(),
        edge: dataEdge?.toString(),
        target: dataTarget?.toString(),
      };
      this.attributes = new Map();
      this.textContent = toString(node);
    }

    querySelectorAll(selector) {
      return selectAll(selector, this.node).map(wrap);
    }

    querySelector(selector) {
      return this.querySelectorAll(selector)[0];
    }

    get children() {
      return this.node.children
        .filter((child) => child.type === "element")
        .map(wrap);
    }

    replaceChildren(...children) {
      this.node.children = children.map((child) => child.node);
    }

    setAttribute(name, value) {
      this.attributes.set(name, value);
    }

    removeAttribute(name) {
      this.attributes.delete(name);
    }

    toggleAttribute(name, present) {
      if (present) this.setAttribute(name, "");
      else this.removeAttribute(name);
    }

    addEventListener() {}
  }

  class Anchor extends Element {}

  function wrap(node) {
    if (!elements.has(node))
      elements.set(
        node,
        node.tagName === "a" ? new Anchor(node) : new Element(node),
      );
    return elements.get(node);
  }

  const document = wrap(fromHtml(html, { fragment: true }));
  document.createElement = (tagName) =>
    wrap({ type: "element", tagName, properties: {}, children: [] });
  return { document, Element, HTMLAnchorElement: Anchor };
}

test("the player marks and announces manual steps and pauses playback", async (context) => {
  const player = fileURLToPath(
    new URL("../src/scripts/flow-player.ts", import.meta.url),
  );
  const result = await build({
    configFile: false,
    logLevel: "silent",
    build: {
      write: false,
      lib: { entry: player, name: "FlowPlayer", formats: ["iife"] },
    },
  });
  const [
    {
      output: [script],
    },
  ] = result;
  const browser = playerDocument();
  const stage = browser.document.querySelector("[data-flow-stage]");
  const track = stage.querySelector("[data-track]");
  const status = stage.querySelector('[role="status"]');
  const play = stage.querySelector("[data-play]");
  const operation = stage.querySelector("[data-operation]");
  const steps = operation.querySelectorAll("li");
  const stops = operation.querySelectorAll("svg.wide [data-stop]");

  context.mock.timers.enable({ apis: ["setTimeout"] });
  let reportVisibility;
  vm.runInNewContext(script.code, {
    ...browser,
    window: { setTimeout },
    clearTimeout,
    cancelAnimationFrame() {},
    matchMedia: () => ({ matches: false }),
    IntersectionObserver: class {
      constructor(callback) {
        reportVisibility = callback;
      }
      observe() {}
    },
  });

  function assertCurrent(index) {
    for (const elements of [track.children, steps]) {
      assert.deepEqual(
        elements.map((element) => element.attributes.get("aria-current")),
        elements.map((_, position) =>
          position === index ? "step" : undefined,
        ),
      );
    }
    assert.equal(stops[steps[index].dataset.target].dataset.state, "active");
  }

  function press(key) {
    const event = { key, target: play, preventDefault: context.mock.fn() };
    stage.onkeydown(event);
    assert.equal(event.preventDefault.mock.callCount(), 1);
  }

  assertCurrent(0);
  assert.equal(status.textContent, "");
  reportVisibility([{ isIntersecting: true }]);
  assert.equal(play.textContent, "Pause");
  context.mock.timers.tick(STEP_DELAY);
  assertCurrent(1);
  assert.equal(status.textContent, "");

  play.onclick();
  assert.equal(play.textContent, "Play");
  context.mock.timers.tick(STEP_DELAY);
  assertCurrent(1);

  press("ArrowRight");
  assertCurrent(2);
  assert.equal(
    status.textContent,
    `Step 3 of ${steps.length}. ${model.flows[0].steps[2].title}. ${model.flows[0].steps[2].text}`,
  );
  press("ArrowLeft");
  assertCurrent(1);

  play.onclick();
  assert.equal(play.textContent, "Pause");
  track.children[0].onclick();
  assertCurrent(0);
  assert.equal(play.textContent, "Play");
  context.mock.timers.tick(STEP_DELAY);
  assertCurrent(0);
});
