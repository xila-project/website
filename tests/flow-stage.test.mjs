import assert from "node:assert/strict";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { getViteConfig } from "astro/config";
import fs from "node:fs";
import test from "node:test";
import { createServer } from "vite";

import { drawing } from "../src/scripts/flow-layout.ts";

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
  const configuration = await getViteConfig({})({
    command: "serve",
    mode: "test",
  });
  const server = await createServer({
    ...configuration,
    appType: "custom",
    logLevel: "silent",
    server: { middlewareMode: true, hmr: false, watch: null },
  });
  try {
    const module = await server.ssrLoadModule(
      "/src/components/FlowStage.astro",
    );
    const container = await AstroContainer.create();
    return await container.renderToString(module.default);
  } finally {
    // Astro logs "Failed to create the dev server app" when the server closes.
    // The message does not change the result.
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
