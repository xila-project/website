import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  END,
  INTRO,
  armState,
  squareOpacity,
} from "../src/scripts/bootsplash.ts";
import {
  NANO_33_BLE,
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

// Decision record 0026: the numbers of the home page repeat Supported
// hardware.
test("the hardware data matches Supported hardware", () => {
  const page = fs.readFileSync(
    new URL(
      "../src/content/docs/reference/supported-hardware.mdx",
      import.meta.url,
    ),
    "utf8",
  );
  assert.ok(page.includes(`None (${NANO_33_BLE.ram} RAM)`));
  for (const result of STRESS_TESTS) {
    const record = `${result.date}: Passed with the WAMR classic interpreter`;
    const numbers = `${result.seconds} s, ${result.reboots} reboot cycles, ${result.keptRunning} of ${result.starts} guest starts kept running`;
    const row = page
      .split("\n")
      .find(
        (line) =>
          line.split("|")[1]?.trim() === result.board.name &&
          line.includes("Wasm applications"),
      );
    assert.ok(row?.includes(record), `${result.board.name}: ${record}`);
    assert.ok(row?.includes(numbers), `${result.board.name}: ${numbers}`);
  }
});

test("the board specifications match Supported hardware", () => {
  const rows = fs
    .readFileSync(
      new URL(
        "../src/content/docs/reference/supported-hardware.mdx",
        import.meta.url,
      ),
      "utf8",
    )
    .split("\n")
    .map((line) => line.split("|").map((cell) => cell.trim()));
  for (const board of TESTED_BOARDS) {
    const boardRows = rows.filter((row) => row[1] === board.name);
    const target = boardRows.find((row) => row.includes("Tested on hardware"));
    assert.ok(target?.[2].startsWith(board.processor), board.processor);
    assert.equal(target?.[3], board.flash, `${board.name}: flash`);
    assert.ok(
      boardRows.some((row) => row[3] === board.storage),
      `${board.name}: ${board.storage}`,
    );
  }
});
