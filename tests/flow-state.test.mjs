import assert from "node:assert/strict";
import test from "node:test";

import {
  advances,
  itemState,
  STEP_DELAY,
  togglePlaying,
  wrapStep,
} from "../src/scripts/flow-state.ts";

// Decision record 0036: one operation plays at a time and the player never
// moves on its own when it is out of view, hidden or paused.
test("the previous and next steps wrap at the ends of an operation", () => {
  assert.equal(wrapStep(-1, 9), 8);
  assert.equal(wrapStep(0, 9), 0);
  assert.equal(wrapStep(4, 9), 4);
  assert.equal(wrapStep(9, 9), 0);
});

test("a block is active when it is the target of the step", () => {
  assert.equal(itemState({ stop: "2" }, 2, "2"), "active");
  assert.equal(itemState({ stop: "1" }, 2, "2"), "done");
  assert.equal(itemState({ stop: "3" }, 2, "2"), "pending");
});

test("a return step lights the target block and keeps the blocks before it done", () => {
  // Step 6 returns to block 2: blocks 3 to 5 are done and block 2 is active.
  assert.equal(itemState({ stop: "2" }, 6, "2"), "active");
  for (const stop of ["0", "1", "3", "4", "5"])
    assert.equal(itemState({ stop }, 6, "2"), "done", stop);
});

test("an arrow is active only on its own step", () => {
  assert.equal(itemState({ edge: "3" }, 3, "3"), "active");
  assert.equal(itemState({ edge: "2" }, 3, "3"), "done");
  assert.equal(itemState({ edge: "4" }, 3, "3"), "pending");
  // The arrow of a return step stays active although its target is earlier.
  assert.equal(itemState({ edge: "6" }, 6, "2"), "active");
});

test("the playback advances only on screen, in a visible tab and while playing", () => {
  const all = { playing: true, visible: true, hidden: false };
  assert.equal(advances(all), true);
  assert.equal(advances({ ...all, playing: false }), false);
  assert.equal(advances({ ...all, visible: false }), false);
  assert.equal(advances({ ...all, hidden: true }), false);
  assert.equal(STEP_DELAY, 5000);
});

test("reduced motion never starts the playback", () => {
  assert.equal(togglePlaying(false, false), true);
  assert.equal(togglePlaying(true, false), false);
  assert.equal(togglePlaying(false, true), false);
});
