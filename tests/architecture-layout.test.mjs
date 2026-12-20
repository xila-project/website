import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

import { drawing } from "../src/scripts/flow-layout.ts";

const model = JSON.parse(
  fs.readFileSync(new URL("../src/data/architecture.json", import.meta.url)),
);

// The layout uses absolute horizontal and vertical lines. The bounding
// rectangle of each rounded corner must also stay clear of all the blocks.
function checkPath(path, view, destination) {
  let x, y;
  for (const [, command, values] of path.matchAll(/([MHVQ])([\d ]+)/g)) {
    const coordinates = values.trim().split(" ").map(Number);
    const nextX =
      command === "V" ? x : coordinates.at(command === "H" ? -1 : -2);
    const nextY = command === "H" ? y : coordinates.at(-1);
    if (command !== "M") {
      for (const [centerX, centerY] of view.centers) {
        assert.ok(
          Math.max(x, nextX) <= centerX - view.halfWidth ||
            Math.min(x, nextX) >= centerX + view.halfWidth ||
            Math.max(y, nextY) <= centerY - 41 ||
            Math.min(y, nextY) >= centerY + 41,
          `${path} enters the block at ${centerX}, ${centerY}`,
        );
      }
    }
    x = nextX;
    y = nextY;
  }
  const [targetX, targetY] = view.centers[destination];
  const horizontalDistance = Math.abs(x - targetX);
  const verticalDistance = Math.abs(y - targetY);
  assert.ok(
    (horizontalDistance === view.halfWidth + 3 && verticalDistance <= 41) ||
      (verticalDistance === 44 && horizontalDistance <= view.halfWidth),
    `${path} misses the block at ${targetX}, ${targetY}`,
  );
}

for (const flow of model.flows) {
  for (const phone of [false, true]) {
    const view = drawing(flow.id, phone);
    test(`${flow.id} blocks and routes stay clear at width ${view.width}`, () => {
      for (const [index, [x, y]] of view.centers.entries()) {
        for (const [otherX, otherY] of view.centers.slice(index + 1)) {
          assert.ok(
            Math.abs(x - otherX) >= 2 * view.halfWidth ||
              Math.abs(y - otherY) >= 82,
          );
        }
      }
      view.routes.forEach(([path], index) => {
        const destination = flow.steps[index + 1].target ?? index + 1;
        checkPath(path, view, destination);
        for (const [input] of view.inputs?.[index + 1] ?? [])
          checkPath(input, view, destination);
      });
    });
  }
}
