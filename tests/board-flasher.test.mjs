import assert from "node:assert/strict";
import test from "node:test";

import {
  boardFileUrl,
  chipName,
  describePort,
  describeProgress,
  formatSize,
  hintForError,
  summarizeReport,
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

test("names the stage and the percentage of a progress event", () => {
  assert.deepEqual(
    describeProgress({ stage: "writing", done: 512, total: 1024 }),
    { label: "Writing 50%", percent: 50 },
  );
  assert.deepEqual(describeProgress({ stage: "connecting", total: 0 }), {
    label: "Connecting",
    percent: null,
  });
  assert.equal(
    describeProgress({ stage: "resetting", done: 9, total: 4 }).percent,
    100,
  );
  assert.equal(describeProgress({ stage: "other" }).label, "Working");
});

test("finds a chip mismatch from the USB identity of a port", () => {
  const devices = {
    "nano-33-ble": ["2341:805a", "2341:005a"],
    "wt32-sc01": [],
    "wt32-sc01-plus": ["303a:1001"],
  };
  // The device of the WT32-SC01 Plus while the WT32-SC01 is selected.
  assert.deepEqual(
    describePort(devices, "wt32-sc01", {
      usbVendorId: 0x303a,
      usbProductId: 0x1001,
    }),
    {
      identity: "303a:1001",
      boards: ["wt32-sc01-plus"],
      mismatch: "wt32-sc01-plus",
    },
  );
  // The device of the selected board.
  assert.equal(
    describePort(devices, "nano-33-ble", {
      usbVendorId: 0x2341,
      usbProductId: 0x5a,
    }).mismatch,
    undefined,
  );
  // A serial bridge that no manifest lists: the chip is known only later.
  assert.deepEqual(
    describePort(devices, "wt32-sc01", {
      usbVendorId: 0x10c4,
      usbProductId: 0xea60,
    }),
    { identity: "10c4:ea60", boards: [], mismatch: undefined },
  );
  assert.deepEqual(describePort(devices, "wt32-sc01", {}), {
    identity: null,
    boards: [],
    mismatch: undefined,
  });
});

test("summarizes a flash report with its warnings", () => {
  assert.deepEqual(
    summarizeReport({ board: "wt32-sc01", verified: true, warnings: [] }),
    ["Done: wt32-sc01 was written, verified and restarted."],
  );
  const lines = summarizeReport({
    board: "wt32-sc01-plus",
    verified: false,
    warnings: [
      { kind: "not-verified-in-secure-download-mode", message: "secure mode" },
      { kind: "partitions-grew", message: "storage grew" },
    ],
  });
  assert.match(lines[0], /not verified: secure mode\.$/);
  assert.deepEqual(lines.slice(1), ["Warning: storage grew."]);
});

test("formats the detected chip and its flash size", () => {
  assert.equal(chipName("esp32-s3"), "ESP32-S3");
  assert.equal(chipName("esp32-h2"), "esp32-h2");
  assert.equal(formatSize(16 * 1024 * 1024), "16 MiB");
  assert.equal(formatSize(512 * 1024), "512 KiB");
  assert.equal(formatSize(null), null);
});
