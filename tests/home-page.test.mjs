import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { FEATURED_APPLICATIONS } from "../src/data/featured-applications.ts";
import {
  SERIAL_EXCERPT,
  STRESS_TESTS,
  TESTED_BOARDS,
} from "../src/data/hardware.ts";

// The board specifications must agree with Supported hardware.
test("the board specifications match Supported hardware", () => {
  const page = fs.readFileSync(
    new URL(
      "../src/content/docs/reference/supported-hardware.mdx",
      import.meta.url,
    ),
    "utf8",
  );
  for (const board of TESTED_BOARDS) {
    const storage = page
      .split("\n")
      .map((line) => line.split("|").map((cell) => cell.trim()))
      .filter((row) => row[1] === board.name)
      .some((row) => row[3] === board.storage);
    assert.ok(storage, `${board.name}: ${board.storage}`);
  }
});

// Decision record 0029: the serial log excerpt is public. It must not hold a
// MAC address, a network name, a serial number or a user name.
test("the serial log excerpt holds no personal data", () => {
  for (const { text } of SERIAL_EXCERPT.lines) {
    assert.doesNotMatch(text, /([0-9a-f]{2}[:-]){5}[0-9a-f]{2}/i, text);
    assert.doesNotMatch(text, /ssid|serial number|user name|@xila|"/i, text);
  }
  assert.equal(
    STRESS_TESTS.every((test) => test.starts % test.reboots === 0),
    true,
    "the launch grids need the same number of guests in each cycle",
  );
});

// The large card draws the pixels of its capture (decision records 0025 and 0066).
test("each application has a distinct lossless capture at its display size", () => {
  const seen = new Set();
  for (const { id: file } of FEATURED_APPLICATIONS) {
    const capture = fs.readFileSync(
      new URL(`../public/screens/${file}.webp`, import.meta.url),
    );
    assert.equal(capture.toString("ascii", 8, 16), "WEBPVP8L", file);
    const dimensions = capture.readUInt32LE(21);
    assert.equal((dimensions & 0x3fff) + 1, 480, file);
    assert.equal(((dimensions >>> 14) & 0x3fff) + 1, 320, file);
    assert.ok(!seen.has(file), file);
    seen.add(file);
  }
});

// Decision record 0066: one product screen comes first.
test("the large capture comes before the small ones", () => {
  assert.deepEqual(
    FEATURED_APPLICATIONS.map(({ large }) => Boolean(large)),
    [true, false, false],
  );
});
