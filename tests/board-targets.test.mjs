import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { BOARDS } from "../scripts/board-release.mjs";
import {
  CHIPS,
  architectureOfTarget,
  boardsOfDevice,
  compareChip,
  devicesOfManifest,
  findBoard,
  firstAvailableBoard,
  listBoards,
  targetTree,
  usbKey,
} from "../scripts/board-targets.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const RELEASED = ["nano-33-ble", "wt32-sc01", "wt32-sc01-plus"];

test("takes the architecture from the first part of the Rust target", () => {
  assert.equal(architectureOfTarget("xtensa-esp32-none-elf"), "xtensa");
  assert.equal(architectureOfTarget("riscv32imc-unknown-none-elf"), "riscv");
  assert.equal(architectureOfTarget("thumbv7em-none-eabihf"), "arm");
  assert.equal(architectureOfTarget("thumbv8m.main-none-eabihf"), "arm");
  assert.throws(() => architectureOfTarget("wasm32-unknown-unknown"));
});

test("puts every board under its chip and architecture", () => {
  const tree = targetTree(RELEASED);
  const path = (board) => {
    for (const architecture of tree)
      for (const chip of architecture.chips)
        if (chip.boards.some((entry) => entry.identifier === board))
          return [architecture.identifier, chip.identifier];
    return undefined;
  };
  assert.deepEqual(path("wt32-sc01"), ["xtensa", "esp32"]);
  assert.deepEqual(path("wt32-sc01-plus"), ["xtensa", "esp32-s3"]);
  assert.deepEqual(path("esp32-c3-devkitm-1"), ["riscv", "esp32-c3"]);
  assert.deepEqual(path("nano-33-ble"), ["arm", "nrf52840"]);
  assert.deepEqual(path("stm32f746g-discovery"), ["arm", "stm32f746"]);
  // Each chip appears once, under one architecture.
  const chips = tree.flatMap((architecture) =>
    architecture.chips.map((chip) => chip.identifier),
  );
  assert.equal(new Set(chips).size, CHIPS.length);
});

test("marks the boards without staged files as not available", () => {
  const tree = targetTree(RELEASED);
  const [xtensa, riscv, arm] = tree;
  assert.equal(xtensa.available, true);
  assert.equal(riscv.available, false);
  assert.equal(arm.available, true);
  const rp2350 = arm.chips.find((chip) => chip.identifier === "rp2350");
  assert.equal(rp2350.available, false);
  assert.equal(rp2350.boards[0].available, false);
  assert.equal(rp2350.rustTarget, "thumbv8m.main-none-eabihf");
  // A release that holds one board makes only that board available.
  const partial = targetTree(["wt32-sc01"]);
  assert.equal(partial[2].available, false);
  assert.equal(firstAvailableBoard(partial), "wt32-sc01");
  // Staged files of a board without release settings change nothing.
  assert.equal(
    targetTree(["raspberry-pi-pico-2-w"])[2].chips[1].boards[0].available,
    false,
  );
  assert.equal(firstAvailableBoard(targetTree([])), undefined);
});

test("takes the boards with release files from the target list", () => {
  assert.deepEqual(Object.keys(BOARDS).sort(), [...RELEASED].sort());
  assert.equal(BOARDS["nano-33-ble"].bootloader, false);
  assert.equal(BOARDS["wt32-sc01-plus"].name, "WT32-SC01 Plus");
  assert.equal(findBoard("esp32-c3-devkitm-1").release, undefined);
});

test("compares the detected chip with the chip of the board", () => {
  assert.deepEqual(compareChip("wt32-sc01-plus", "esp32-s3"), {
    match: true,
    expected: "esp32-s3",
    detected: "esp32-s3",
  });
  assert.deepEqual(compareChip("wt32-sc01", "esp32-s3"), {
    match: false,
    expected: "esp32",
    detected: "esp32-s3",
  });
  assert.equal(compareChip("nano-33-ble", "nRF52840").match, true);
  assert.deepEqual(compareChip("wt32-sc01", "esp32-h2"), {
    match: false,
    expected: "esp32",
    detected: undefined,
  });
  assert.throws(() => compareChip("unknown-board", "esp32"));
});

test("finds the boards of a USB device in the manifests", () => {
  const manifest = {
    board: [
      {
        "application-devices": [{ vendor: 9025, product: 32858 }],
        "bootloader-devices": [{ vendor: 9025, product: 90 }],
      },
    ],
  };
  assert.deepEqual(devicesOfManifest(manifest), ["2341:805a", "2341:005a"]);
  assert.deepEqual(devicesOfManifest({ board: [{}] }), []);
  const devices = {
    "nano-33-ble": ["2341:805a"],
    "wt32-sc01-plus": [usbKey(0x303a, 0x1001)],
    "wt32-sc01": [],
  };
  assert.deepEqual(boardsOfDevice(devices, 0x303a, 0x1001), ["wt32-sc01-plus"]);
  assert.deepEqual(boardsOfDevice(devices, 0x10c4, 0xea60), []);
  assert.deepEqual(boardsOfDevice(devices, undefined, undefined), []);
});

// The Platforms checkout, found as scripts/source-checkouts.mjs finds it:
// XILA_PLATFORMS_PATH, or a sibling `platforms` directory. Without one, the
// comparison is skipped, unless XILA_PLATFORMS_PATH or
// XILA_STRICT_SOURCE_REFERENCES (set in CI) asks for it.
test("agrees with the Rust targets and releases of Platforms", (t) => {
  const configured = process.env.XILA_PLATFORMS_PATH;
  const platforms = configured ?? path.join(ROOT, "..", "platforms");
  if (!fs.existsSync(path.join(platforms, "tools", "dev"))) {
    const strict = process.env.XILA_STRICT_SOURCE_REFERENCES === "1";
    assert.ok(
      !strict && configured === undefined,
      `no Platforms checkout at ${platforms}`,
    );
    t.skip("no Platforms checkout: set XILA_PLATFORMS_PATH");
    return;
  }
  const read = (name) =>
    fs.readFileSync(path.join(platforms, ...name.split("/")), "utf8");
  const espressif = read("tools/dev/build_espressif_image.sh");
  const mise = read("mise.toml");
  const release = read(".github/workflows/development-release.yml");
  for (const board of listBoards()) {
    const chip = CHIPS.find((entry) => entry.identifier === board.chip);
    if (chip.source === "tools/dev/build_espressif_image.sh") {
      // The case arm of the board sets the chip and the target.
      const arm = new RegExp(
        `^\\s*(?:[\\w-]+\\|)*${board.identifier}(?:\\|[\\w-]+)*\\)([\\s\\S]*?);;`,
        "m",
      ).exec(espressif);
      assert.ok(arm, `${board.identifier}: no case arm in ${chip.source}`);
      assert.match(
        arm[1],
        new RegExp(`\\bchip=${chip.identifier.replace("-", "")}\\b`),
        board.identifier,
      );
      assert.match(
        arm[1],
        new RegExp(`\\btarget=${chip.rustTarget.replaceAll(".", "\\.")}\\b`),
        board.identifier,
      );
    } else {
      const build = new RegExp(
        `cargo build[^\\n]*?-p ${board.package}(?:\\s|\\\\)+--target ${chip.rustTarget.replaceAll(".", "\\.")}\\b`,
      );
      assert.match(mise, build, `${board.identifier}: ${chip.source}`);
    }
    const released = new RegExp(`- board: ${board.identifier}\\n`).test(
      release,
    );
    assert.equal(
      released,
      board.release !== undefined,
      `${board.identifier}: release in development-release.yml`,
    );
  }
});
