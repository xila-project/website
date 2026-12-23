import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ACTS, caption } from "../src/scripts/system-acts.ts";
import {
  arrange,
  BLOCKS,
  LAYERS,
  route,
} from "../src/scripts/system-layout.ts";
import { locate, stepCount } from "../src/scripts/system-state.ts";

const model = JSON.parse(
  await readFile(new URL("../src/data/architecture.json", import.meta.url)),
);
const ids = Object.keys(BLOCKS);

for (const name of ["wide", "phone"]) {
  test(`the ${name} map contains each block one time, inside its layer`, () => {
    const drawing = arrange(name);
    const placed = LAYERS.flatMap((layer) => layer[name].flat())
      .map((item) => (Array.isArray(item) ? item[0] : item))
      .filter((item) => typeof item === "string");
    assert.deepEqual([...placed].sort(), [...ids].sort());
    for (const id of ids) {
      const { x, y, width, height } = drawing.blocks[id];
      assert.ok(
        x >= 0 && x + width <= drawing.width,
        `${id} is outside the width`,
      );
      assert.ok(
        drawing.layers.some(
          (layer) => y >= layer.y && y + height <= layer.y + layer.height,
        ),
        `${id} is outside its layer`,
      );
      // Montserrat 500 needs about 0.62 em for each character.
      const size = name === "wide" ? 13.5 : 12;
      const version = id === "guest" ? 44 : 0;
      assert.ok(
        BLOCKS[id].title.length * size * 0.62 + version <= width,
        `${id} is too small for its title`,
      );
    }
  });
}

test("each block with facts refers to the architecture model", () => {
  const nodes = new Map(model.nodes.map((node) => [node.id, node]));
  for (const [id, { node, soon }] of Object.entries(BLOCKS)) {
    if (!node) continue;
    assert.ok(nodes.has(node), `${id} refers to ${node}`);
    assert.equal(
      nodes.get(node).status === "coming soon",
      Boolean(soon),
      `${id} has the wrong status`,
    );
  }
});

test("a signal always leaves a block that the sequence reached before", () => {
  for (const act of ACTS) {
    const reached = new Set();
    act.steps.forEach(({ block, from, signal, starts = [] }, step) => {
      assert.ok(
        !from || reached.has(from),
        `${act.label}, step ${step}: ${from}`,
      );
      assert.equal(
        Boolean(from),
        Boolean(signal),
        `${act.label}, step ${step} needs a route and a label`,
      );
      if (from)
        assert.match(route(arrange("wide"), from, block), /^M[\d.]+ [\d.]+V/);
      [block, ...starts].forEach((id) => reached.add(id));
    });
    assert.ok(caption(act, 0), `${act.label} starts without a caption`);
  }
});

test("the boot starts each block one time", () => {
  const started = ACTS[0].steps.flatMap(({ block, starts = [] }) => [
    block,
    ...starts,
  ]);
  assert.deepEqual([...new Set(started)].sort(), [...ids].sort());
  assert.equal(started.length, ids.length);
});

test("a position gives the sequence, the step and the progress", () => {
  const boot = ACTS[0].steps.length;
  assert.deepEqual(locate(ACTS, 0), { act: 0, step: 0, progress: 0 });
  assert.deepEqual(locate(ACTS, boot + 1.5), {
    act: 1,
    step: 1,
    progress: 0.5,
  });
  assert.equal(locate(ACTS, stepCount(ACTS)).act, ACTS.length - 1);
});
