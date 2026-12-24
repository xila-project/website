import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ACTS, caption } from "../src/scripts/system-acts.ts";
import {
  arrange,
  BLOCKS,
  LAYERS,
  least,
  route,
  textSize,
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
      .flatMap((part) => part.blocks ?? [part])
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
      assert.ok(
        width >= least(name, id, shape) + 3,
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

// The advance of each letter of Montserrat 500 in 1/100 em, measured in Chromium.
const ADVANCES = {
  a: 60,
  b: 68,
  c: 57,
  d: 69,
  e: 61,
  f: 35,
  g: 69,
  h: 68,
  i: 28,
  k: 62,
  l: 28,
  m: 106,
  n: 68,
  o: 63,
  p: 68,
  r: 41,
  s: 50,
  t: 41,
  u: 68,
  v: 56,
  w: 90,
  x: 55,
  y: 56,
  z: 52,
  A: 73,
  B: 75,
  C: 71,
  D: 82,
  E: 67,
  F: 63,
  G: 78,
  H: 81,
  I: 30,
  L: 59,
  M: 95,
  N: 81,
  O: 84,
  P: 72,
  R: 72,
  S: 62,
  T: 60,
  U: 79,
  V: 71,
  W: 113,
  Y: 64,
  1: 37,
  2: 57,
  "-": 39,
  " ": 27,
};

test("the names have their measured width and fit in their blocks", () => {
  for (const [id, { title }] of Object.entries(BLOCKS)) {
    const measured = [...title].reduce((sum, x) => sum + ADVANCES[x], 0) / 100;
    const ratio = textWidth(title, 1) / measured;
    assert.ok(ratio > 0.93 && ratio < 1.15, `${id}: ${ratio.toFixed(2)}`);
    for (const name of ["wide", "phone"]) {
      const { width, shape } = arrange(name).blocks[id];
      assert.ok(measured * textSize(name, shape) < width, `${id} in ${name}`);
    }
  }
});

test("the name of a group is above its pads, and no route crosses it", async () => {
  const component = await readFile(
    new URL("../src/components/home/SystemFigure.astro", import.meta.url),
    "utf8",
  );
  assert.match(component, /\.group-name \{[^}]*text-anchor: end;/);
  assert.match(
    component,
    /end: \[x, y\] \}\) => <text class="group-name" x=\{x\} y=\{y\}>/,
  );
  for (const name of ["wide", "phone"]) {
    const drawing = arrange(name);
    const routes = ACTS.flatMap(({ steps }) => steps)
      .filter(({ from }) => from)
      .map(({ from, block }) => corners(route(drawing, from, block)));
    for (const group of drawing.groups) {
      const [right, base] = group.end;
      const left = right - group.name.length * (name === "wide" ? 6.6 : 6);
      assert.ok(
        left > group.x && right < group.x + group.width,
        `${group.name} is outside its group`,
      );
      const pads = Object.values(drawing.blocks).filter(
        ({ x, y }) =>
          x >= group.x &&
          x < group.x + group.width &&
          y >= group.y &&
          y < group.y + group.height,
      );
      assert.ok(pads.length > 1, `${group.name} has no pads`);
      for (const { x, y, width } of pads) {
        assert.ok(y > base, `a pad covers ${group.name}`);
        assert.ok(
          x >= group.x + 3 && x + width <= group.x + group.width - 3,
          `a pad touches the edge of ${group.name}`,
        );
      }
      for (const points of routes)
        points.slice(1).forEach(([x, y], index) => {
          const [before, start] = points[index];
          const crosses =
            Math.max(x, before) > left &&
            Math.min(x, before) < right &&
            Math.max(y, start) > group.y + 4 &&
            Math.min(y, start) < group.y + 14;
          assert.ok(!crosses, `${name}: a route crosses ${group.name}`);
        });
    }
  }
});

test("a route ends in the circle of a pad, not below its name", () => {
  for (const name of ["wide", "phone"]) {
    const drawing = arrange(name);
    for (const { from, block } of ACTS.flatMap(({ steps }) => steps)) {
      if (!from) continue;
      const points = corners(route(drawing, from, block));
      for (const [id, point] of [
        [from, points[0]],
        [block, points.at(-1)],
      ]) {
        const { shape, y } = drawing.blocks[id];
        if (shape === "pad") assert.equal(point[1], y + 12, `${name}: ${id}`);
      }
    }
  }
});

/** The corners of a route. */
function corners(path) {
  return path
    .slice(1)
    .split(/[LQ]/)
    .map((part) => part.split(" ").map(Number).slice(-2));
}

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

// Decision record 0067: with reduced motion, each press of "Next" shows a change.
test("each step changes the block, the state or the text", () => {
  for (const { label, steps } of ACTS)
    steps.slice(1).forEach(({ block, sets, text }, index) => {
      assert.ok(
        block !== steps[index].block || sets || text,
        `${label}, step ${index + 1} changes nothing`,
      );
    });
});

test("a route goes between the blocks of the rows on its way", () => {
  for (const name of ["wide", "phone"]) {
    const drawing = arrange(name);
    const blocks = Object.entries(drawing.blocks);
    for (const { steps } of ACTS) {
      for (const { from, block } of steps) {
        if (!from) continue;
        const points = corners(route(drawing, from, block));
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
