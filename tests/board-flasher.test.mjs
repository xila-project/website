import assert from "node:assert/strict";
import test from "node:test";

import {
  boardFileUrl,
  hintForError,
  UNSUPPORTED_MESSAGE,
} from "../scripts/board-flasher.mjs";

test("gives a next step for the errors that a visitor can fix", () => {
  for (const kind of [
    "io",
    "wrong-chip",
    "no-sync",
    "no-bootloader",
    "disconnected",
    "checksum-mismatch",
    "image-source",
    "port-request-refused",
    "module-broken",
  ])
    assert.match(hintForError({ kind }), /\.$/, kind);
  assert.match(hintForError({ kind: "io" }), /Another program/);
  assert.match(hintForError({ kind: "wrong-chip" }), /port of the board/);
});

test("gives no hint for an unknown or malformed error", () => {
  assert.equal(hintForError({ kind: "constructor" }), null);
  assert.equal(hintForError({ kind: "unknown-kind" }), null);
  assert.equal(hintForError(new Error("plain")), null);
  assert.equal(hintForError(undefined), null);
});

test("builds the URL of a staged file under the site base", () => {
  assert.equal(
    boardFileUrl("nano-33-ble-install.json"),
    "/boards/nano-33-ble-install.json",
  );
  assert.equal(boardFileUrl("a.bin", "/site"), "/site/boards/a.bin");
  assert.equal(boardFileUrl("a.bin", "/site/"), "/site/boards/a.bin");
});

test("names the supported browsers when Web Serial is missing", () => {
  assert.match(UNSUPPORTED_MESSAGE, /Chrome, Edge or Opera/);
});
