import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ACTS, caption } from "../src/scripts/system-acts.ts";
import {
  arrange,
  BLOCKS,
  LAYERS,
  route,
  textWidth,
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
      const { x, y, width, height, shape } = drawing.blocks[id];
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
      // The name of a pad is smaller. A plate has an icon beside the name, and
      // the first application has an icon and a version.
      const pad = shape === "pad";
      const size = name === "wide" ? (pad ? 10.5 : 13) : pad ? 9.5 : 11.5;
      const beside = shape === "plate" ? 23 : id === "guest" ? 52 : 0;
      const needed = textWidth(BLOCKS[id].title, size) + beside;
      assert.ok(needed <= width, `${id} is too small for its title`);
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
        assert.match(route(arrange("wide"), from, block), /^M[\d.]+ [\d.]+L/);
      [block, ...starts].forEach((id) => reached.add(id));
    });
    assert.ok(caption(act, 0), `${act.label} starts without a caption`);
  }
});

test("a route goes between the blocks of the rows on its way", () => {
  for (const name of ["wide", "phone"]) {
    const drawing = arrange(name);
    const blocks = Object.entries(drawing.blocks);
    for (const { steps } of ACTS) {
      for (const { from, block } of steps) {
        if (!from) continue;
        const points = route(drawing, from, block)
          .slice(1)
          .split(/[LQ]/)
          .map((part) => part.split(" ").map(Number).slice(-2));
        points.slice(1).forEach(([x, y], index) => {
          const [before, start] = points[index];
          if (Math.abs(x - before) > 0.2) {
            const label = drawing.layers.find(
              (layer) => y > layer.y && y < layer.y + 17 && name === "phone",
            );
            assert.ok(
              !label || Math.abs(y - start) > 0.2,
              `${from} to ${block} crosses ${label?.label}`,
            );
            return;
          }
          const [top, bottom] = [Math.min(start, y), Math.max(start, y)];
          const hit = blocks.find(
            ([id, box]) =>
              id !== from &&
              id !== block &&
              top <= box.y + 1 &&
              bottom >= box.y + box.height - 1 &&
              x > box.x + 1 &&
              x < box.x + box.width - 1,
          );
          assert.equal(hit?.[0], undefined, `${name}: ${from} to ${block}`);
        });
      }
    }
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
