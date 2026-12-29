import assert from "node:assert/strict";
import test from "node:test";

import {
  BOARD_MANAGER_ORIGIN,
  boardOfFragment,
  heightOfMessage,
  installationOfMessage,
  managerAddress,
  themeMessage,
} from "../scripts/board-manager.mjs";

const BOARDS = ["wt32-sc01", "wt32-sc01-plus"];

test("passes the board of an old address to the board manager", () => {
  assert.equal(
    managerAddress(boardOfFragment("#wt32-sc01-plus", BOARDS)),
    "https://board.xila.dev/#firmware/wt32-sc01-plus",
  );
});

test("opens the firmware view for another fragment", () => {
  for (const fragment of ["", "#start-xila", "#wt32", "#firmware/wt32-sc01"])
    assert.equal(
      managerAddress(boardOfFragment(fragment, BOARDS)),
      "https://board.xila.dev/#firmware",
      fragment,
    );
});

const FRAME = {};
const message = (height, change) => ({
  origin: BOARD_MANAGER_ORIGIN,
  source: FRAME,
  data: { type: "xila-board-manager-height", height },
  ...change,
});

test("accepts a height from the board manager in the frame", () => {
  assert.equal(heightOfMessage(message(1240), FRAME), 1240);
  assert.equal(heightOfMessage(message(10), FRAME), 640);
  assert.equal(heightOfMessage(message(1e9), FRAME), 20_000);
});

test("ignores every other message", () => {
  for (const [event, frameWindow] of [
    [message(1240, { origin: "https://www.xila.dev" }), FRAME],
    [message(1240, { source: {} }), FRAME],
    [message(1240, { source: null }), null],
    [message(1240, { data: { type: "other", height: 1240 } }), FRAME],
    [message(1240, { data: null }), FRAME],
    [message("1240"), FRAME],
    [message(1240.5), FRAME],
    [message(Infinity), FRAME],
  ])
    assert.equal(heightOfMessage(event, frameWindow), undefined, event.data);
});

test("sends only a light or a dark theme", () => {
  assert.deepEqual(themeMessage("dark"), {
    type: "xila-board-manager-theme",
    theme: "dark",
  });
  assert.equal(themeMessage(undefined).theme, "light");
});

const result = (data, change) => ({
  origin: BOARD_MANAGER_ORIGIN,
  source: FRAME,
  data: {
    type: "xila-board-manager-result",
    action: "install",
    board: "wt32-sc01-plus",
    result: "success",
    ...data,
  },
  ...change,
});

test("counts the result of an installation with only the three values", () => {
  assert.deepEqual(
    installationOfMessage(result({ port: "secret" }), FRAME, BOARDS),
    { action: "install", board: "wt32-sc01-plus", result: "success" },
  );
  for (const [action, outcome] of [
    ["update", "failure"],
    ["install", "cancelled"],
  ])
    assert.ok(
      installationOfMessage(result({ action, result: outcome }), FRAME, BOARDS),
    );
});

test("counts no other message", () => {
  for (const event of [
    result({}, { origin: "https://www.xila.dev" }),
    result({}, { source: {} }),
    result({ type: "xila-board-manager-height" }),
    result({ action: "erase" }),
    result({ board: "raspberry-pi-pico-2-w" }),
    result({ board: undefined }),
    result({ result: "other" }),
    { origin: BOARD_MANAGER_ORIGIN, source: FRAME, data: null },
  ])
    assert.equal(installationOfMessage(event, FRAME, BOARDS), undefined);
});
