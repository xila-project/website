import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

import {
  layout,
  NARROW,
  route,
  WIDE,
} from "../src/scripts/architecture-layout.ts";

// Decision record 0033: both layouts of the schematic come from the model.
const model = JSON.parse(
  fs.readFileSync(new URL("../src/data/architecture.json", import.meta.url)),
);

const inside = (inner, outer) =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width + 0.1 &&
  inner.y + inner.height <= outer.y + outer.height + 0.1;

const overlap = (a, b) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

for (const [name, options] of Object.entries({ WIDE, NARROW })) {
  test(`the ${name} layout places every block once, inside its band`, () => {
    const view = layout(model, options);
    assert.equal(view.nodes.length, model.nodes.length);
    assert.equal(view.bands.length, model.layers.length);
    for (const box of view.nodes) {
      const band = view.bands.find((item) => item.layer.id === box.node.layer);
      assert.ok(inside(box, band), `${box.node.id} leaves its band`);
      assert.ok(box.x >= 0 && box.x + box.width <= view.width);
      for (const other of view.nodes) {
        if (other !== box) {
          assert.ok(
            !overlap(box, other),
            `${box.node.id} overlaps ${other.node.id}`,
          );
        }
      }
    }
    assert.ok(view.bands.every((band) => band.y + band.height <= view.height));
  });
}

test("a trace starts and ends on the edges of its blocks", () => {
  const above = { x: 0, y: 0, width: 100, height: 40 };
  const below = { x: 200, y: 100, width: 100, height: 40 };
  const beside = { x: 120, y: 0, width: 100, height: 40 };
  assert.match(route(above, below, 10), /^M50 40V.*V100$/);
  assert.match(route(below, above, 10), /^M250 100V.*V40$/);
  assert.equal(route(above, beside, 10), "M100 20H120");
  assert.equal(route(beside, above, 10), "M120 20H100");
});
