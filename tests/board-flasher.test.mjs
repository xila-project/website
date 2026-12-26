import assert from "node:assert/strict";
import test from "node:test";

import {
  boardFileUrl,
  chipName,
  describeMismatch,
  describePort,
  describeProgress,
  formatSize,
  hintForError,
  summarizeReport,
  UNSUPPORTED_MESSAGE,
} from "../scripts/board-flasher.mjs";
import { SHARED_USB_DEVICES, findChip } from "../scripts/board-targets.mjs";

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
  assert.match(UNSUPPORTED_MESSAGE, /Chrome, Edge, Opera or Zen/);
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
  const port = (vendor, product) => ({
    usbVendorId: vendor,
    usbProductId: product,
  });
  // The device of the Nano while the WT32-SC01 is selected.
  assert.deepEqual(describePort(devices, "wt32-sc01", port(0x2341, 0x805a)), {
    identity: "2341:805a",
    boards: ["nano-33-ble"],
    sharedChips: [],
    mismatch: { board: "nano-33-ble" },
  });
  // The device of the selected board.
  assert.equal(
    describePort(devices, "nano-33-ble", port(0x2341, 0x5a)).mismatch,
    undefined,
  );
  // A serial bridge that no manifest lists: the chip is known only later.
  assert.deepEqual(describePort(devices, "wt32-sc01", port(0x10c4, 0xea60)), {
    identity: "10c4:ea60",
    boards: [],
    sharedChips: [],
    mismatch: undefined,
  });
  assert.deepEqual(describePort(devices, "wt32-sc01", {}), {
    identity: null,
    boards: [],
    sharedChips: [],
    mismatch: undefined,
  });
});

test("does not take a board from the USB Serial/JTAG identity of Espressif chips", () => {
  const devices = { "wt32-sc01-plus": ["303a:1001"], "wt32-sc01": [] };
  const jtag = { usbVendorId: 0x303a, usbProductId: 0x1001 };
  // An ESP32-C3 board with its own target selected: no board, no mismatch.
  assert.deepEqual(describePort(devices, "esp32-c3-generic", jtag), {
    identity: "303a:1001",
    boards: [],
    sharedChips: ["esp32-s3", "esp32-c3", "esp32-c6", "esp32-p4"],
    mismatch: undefined,
  });
  assert.equal(
    describePort(devices, "wt32-sc01-plus", jtag).mismatch,
    undefined,
  );
  // The ESP32 has no such port, so the identity proves a mismatch, but
  // names no board.
  const { mismatch } = describePort(devices, "wt32-sc01", jtag);
  assert.deepEqual(mismatch, {
    identity: "303a:1001",
    chips: ["esp32-s3", "esp32-c3", "esp32-c6", "esp32-p4"],
  });
  assert.equal(
    describeMismatch(mismatch, "wt32-sc01"),
    "The USB identity of this port, 303a:1001, belongs to boards with an ESP32-S3, ESP32-C3, ESP32-C6 or ESP32-P4. The selected target is the WT32-SC01 (ESP32).",
  );
  assert.equal(
    describeMismatch({ board: "nano-33-ble" }, "wt32-sc01"),
    "The USB identity of this port matches the Arduino Nano 33 BLE (nRF52840). The selected target is the WT32-SC01 (ESP32).",
  );
  for (const chips of Object.values(SHARED_USB_DEVICES))
    for (const chip of chips) assert.ok(findChip(chip), chip);
});

test("does not take a board from the USB console identity of the Xila firmware", () => {
  // The Nano manifest lists 1209:0001, but the Pico 2 W and the USB builds
  // of the WT32-SC01 Plus show it too.
  const devices = {
    "nano-33-ble": ["2341:805a", "1209:0001"],
    "wt32-sc01": [],
  };
  const console = { usbVendorId: 0x1209, usbProductId: 0x0001 };
  for (const board of [
    "nano-33-ble",
    "raspberry-pi-pico-2-w",
    "wt32-sc01-plus",
  ])
    assert.deepEqual(describePort(devices, board, console), {
      identity: "1209:0001",
      boards: [],
      sharedChips: ["nrf52840", "rp2350", "esp32-s3"],
      mismatch: undefined,
    });
  const { mismatch } = describePort(devices, "wt32-sc01", console);
  assert.equal(
    describeMismatch(mismatch, "wt32-sc01"),
    "The USB identity of this port, 1209:0001, belongs to boards with an nRF52840, RP2350 or ESP32-S3. The selected target is the WT32-SC01 (ESP32).",
  );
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
  const stalled = summarizeReport({
    board: "arduino-nano-33-ble",
    verified: true,
    warnings: [{ kind: "reset-failed", message: "stayed in bootloader" }],
  });
  assert.deepEqual(stalled, [
    "Done: arduino-nano-33-ble was written and verified, but did not restart: stayed in bootloader.",
  ]);
  const unverifiedStalled = summarizeReport({
    board: "wt32-sc01-plus",
    verified: false,
    warnings: [
      { kind: "not-verified-in-secure-download-mode", message: "secure mode" },
      { kind: "reset-failed", message: "reset it by hand" },
    ],
  });
  assert.deepEqual(unverifiedStalled, [
    "Done: wt32-sc01-plus was written, not verified (secure mode), and did not restart: reset it by hand.",
  ]);
});

test("formats the detected chip and its flash size", () => {
  assert.equal(chipName("esp32-s3"), "ESP32-S3");
  assert.equal(chipName("esp32-h2"), "esp32-h2");
  assert.equal(formatSize(16 * 1024 * 1024), "16 MiB");
  assert.equal(formatSize(512 * 1024), "512 KiB");
  assert.equal(formatSize(null), null);
});
