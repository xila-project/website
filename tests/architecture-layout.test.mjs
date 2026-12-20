import assert from "node:assert/strict";
import test from "node:test";

import { labelSize } from "../src/scripts/flow-layout.ts";
import { drawings, transfers } from "./helpers/architecture-drawings.mjs";

// Decision record 0036: fixed routes leave room for the labels. A block has a
// half height of 41 units. A route leaves a block at its edge and stops 3
// units short of the destination, where the arrowhead ends.
const HALF_HEIGHT = 41;
const ARROW_GAP = 3;
// Width of a character, as a part of the font size. A monospaced font is the
// widest case.
const CHARACTER_WIDTH = 0.6;
// Height of the glyphs above and below the baseline, and the shift of the
// baseline from the anchor of the label (the dy of the text, 0.32 em).
const ASCENT = 0.75;
const DESCENT = 0.2;
const BASELINE = 0.32;

// The layout uses absolute horizontal and vertical lines with rounded corners.
// The parser accepts only these commands and rejects any other text, so that
// a route that it reads partly cannot pass.
const ARGUMENTS = { M: 2, H: 1, V: 1, Q: 4 };

function parsePath(path) {
  const parts = path.match(/[A-Za-z][^A-Za-z]*/g) ?? [];
  assert.equal(parts.join(""), path, `${path}: unexpected text`);
  assert.equal(parts[0]?.[0], "M", `${path}: no start`);
  let x, y;
  const moves = [];
  for (const part of parts) {
    const command = part[0];
    assert.ok(Object.hasOwn(ARGUMENTS, command), `${path}: command ${command}`);
    const tokens = part.slice(1).split(" ");
    assert.equal(tokens.length, ARGUMENTS[command], `${path}: ${part}`);
    for (const token of tokens)
      assert.match(token, /^-?\d+(\.\d+)?$/, `${path}: number ${token}`);
    const numbers = tokens.map(Number);
    const nextX = command === "V" ? x : numbers.at(command === "H" ? -1 : -2);
    const nextY = command === "H" ? y : numbers.at(-1);
    if (command !== "M") moves.push([x, y, nextX, nextY]);
    x = nextX;
    y = nextY;
  }
  const [, first] = parts[0].match(/^M(\S+) (\S+)$/);
  return {
    start: [Number(first), Number(parts[0].split(" ")[1])],
    end: [x, y],
    moves,
  };
}

/** Whether a point lies `gap` units outside an edge of a block. */
function attached(view, [x, y], index, gap) {
  const [centerX, centerY] = view.centers[index];
  const horizontal = Math.abs(x - centerX);
  const vertical = Math.abs(y - centerY);
  return (
    (horizontal === view.halfWidth + gap && vertical <= HALF_HEIGHT) ||
    (vertical === HALF_HEIGHT + gap && horizontal <= view.halfWidth)
  );
}

/** The index of the block that a primary route leaves. */
function sourceOf(flow, index) {
  const step = flow.steps[index];
  return step.source ?? flow.steps[index - 1].target ?? index - 1;
}

/**
 * The rectangle that a label covers, estimated from its text. A vertical label
 * is turned by a quarter, so its baseline is a vertical line to the right of
 * the anchor.
 */
function labelBox({ x, y, vertical, text }) {
  const length = text.length * labelSize * CHARACTER_WIDTH;
  const before = (BASELINE - ASCENT) * labelSize;
  const after = (BASELINE + DESCENT) * labelSize;
  return vertical
    ? {
        left: x + before,
        right: x + after,
        top: y - length / 2,
        bottom: y + length / 2,
      }
    : {
        left: x - length / 2,
        right: x + length / 2,
        top: y + before,
        bottom: y + after,
      };
}

const overlaps = (a, b) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

for (const { flow, view, name } of drawings) {
  const routes = transfers({ flow, view });

  test(`${name}: blocks do not overlap`, () => {
    for (const [index, [x, y]] of view.centers.entries()) {
      for (const [otherX, otherY] of view.centers.slice(index + 1)) {
        assert.ok(
          Math.abs(x - otherX) >= 2 * view.halfWidth ||
            Math.abs(y - otherY) >= 2 * HALF_HEIGHT,
          `blocks at ${x}, ${y} and ${otherX}, ${otherY}`,
        );
      }
    }
  });

  test(`${name}: each route leaves its source, enters its destination and avoids the blocks`, () => {
    for (const { index, step, path, input } of routes) {
      const { start, end, moves } = parsePath(path);
      const destination = step.target ?? index;
      assert.ok(
        attached(view, end, destination, ARROW_GAP),
        `${path} misses the destination block ${destination}`,
      );
      if (input) {
        // The step text names the data, not the block that it comes from.
        assert.ok(
          view.centers.some((_, block) => attached(view, start, block, 0)),
          `${path} starts away from every block`,
        );
      } else {
        const source = sourceOf(flow, index);
        assert.ok(
          attached(view, start, source, 0),
          `${path} does not leave the source block ${source}`,
        );
      }
      for (const [fromX, fromY, toX, toY] of moves) {
        for (const [centerX, centerY] of view.centers) {
          assert.ok(
            Math.max(fromX, toX) <= centerX - view.halfWidth ||
              Math.min(fromX, toX) >= centerX + view.halfWidth ||
              Math.max(fromY, toY) <= centerY - HALF_HEIGHT ||
              Math.min(fromY, toY) >= centerY + HALF_HEIGHT,
            `${path} enters the block at ${centerX}, ${centerY}`,
          );
        }
      }
    }
  });

  test(`${name}: each label stays in the view and clear of the blocks and other labels`, () => {
    const boxes = routes.map(({ label }) => ({
      ...labelBox(label),
      text: label.text,
    }));
    for (const box of boxes) {
      assert.ok(
        box.left >= 0 &&
          box.top >= 0 &&
          box.right <= view.width &&
          box.bottom <= view.height,
        `${box.text} leaves the view`,
      );
      for (const [centerX, centerY] of view.centers) {
        const block = {
          left: centerX - view.halfWidth,
          right: centerX + view.halfWidth,
          top: centerY - HALF_HEIGHT,
          bottom: centerY + HALF_HEIGHT,
        };
        assert.ok(
          !overlaps(box, block),
          `${box.text} covers the block at ${centerX}, ${centerY}`,
        );
      }
    }
    for (const [index, box] of boxes.entries()) {
      for (const other of boxes.slice(index + 1))
        assert.ok(!overlaps(box, other), `${box.text} covers ${other.text}`);
    }
  });
}
