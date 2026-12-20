import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { examples } from "../src/data/application-gallery.ts";
import {
  END,
  INTRO,
  armState,
  squareOpacity,
} from "../src/scripts/bootsplash.ts";
import {
  NANO_33_BLE,
  SERIAL_EXCERPT,
  STRESS_TESTS,
  TESTED_BOARDS,
} from "../src/data/hardware.ts";

// Decision record 0027: the web port follows the timeline module of Core.
test("the boot animation keeps the timing of Core", () => {
  assert.equal(INTRO, 900);
  assert.equal(END, 2900);
  assert.equal(squareOpacity(0), 0);
  assert.equal(squareOpacity(120), 127);
  assert.equal(squareOpacity(240), 255);
  // Before its start, the first arm is out by one fifth of the size and
  // invisible. At the end of the intro, every arm is at rest.
  assert.deepEqual(armState(0, 150, 100), { offset: 20, opacity: 0 });
  assert.deepEqual(armState(3, 899, 100), { offset: 0, opacity: 255 });
  // Each arm makes one pulse of 800 ms, one twentieth of the size out at its
  // top, with an opacity of 180/255.
  assert.deepEqual(armState(0, 1300, 100), { offset: 5, opacity: 180 });
  assert.deepEqual(armState(1, 1300, 100), { offset: 0, opacity: 255 });
  assert.deepEqual(armState(3, 2500, 100), { offset: 5, opacity: 180 });
  assert.deepEqual(armState(0, 2500, 100), { offset: 0, opacity: 255 });
});

// The board specifications must agree with Supported hardware.
test("the board specifications match Supported hardware", () => {
  const page = fs.readFileSync(
    new URL(
      "../src/content/docs/reference/supported-hardware.mdx",
      import.meta.url,
    ),
    "utf8",
  );
  const cells = (board, column) =>
    page
      .split("\n")
      .map((line) => line.split("|").map((cell) => cell.trim()))
      .filter((row) => row[1] === board.name && row.includes(column))
      .flat();
  assert.ok(page.includes(`None (${NANO_33_BLE.ram} RAM)`));
  for (const board of TESTED_BOARDS) {
    const target = cells(board, "Tested on hardware");
    assert.ok(target.includes(board.flash), `${board.name}: ${board.flash}`);
    assert.ok(
      target.some((cell) => cell.startsWith(board.processor)),
      `${board.name}: ${board.processor}`,
    );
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

// The screen frame assumes lossless 480 by 320 captures (decision 0025).
test("each application has a distinct lossless capture at display size", () => {
  const seen = new Set();
  for (const [file] of examples) {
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
