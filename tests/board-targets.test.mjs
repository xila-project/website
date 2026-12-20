import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

import { BOARDS } from "../scripts/board-release.mjs";
import {
  CHIPS,
  architectureOfTarget,
  boardsOfDevice,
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
function platformsCheckout(t) {
  const configured = process.env.XILA_PLATFORMS_PATH;
  const platforms = configured ?? path.join(ROOT, "..", "platforms");
  if (fs.existsSync(path.join(platforms, "tools", "dev"))) return platforms;
  const strict = process.env.XILA_STRICT_SOURCE_REFERENCES === "1";
  assert.ok(
    !strict && configured === undefined,
    `no Platforms checkout at ${platforms}`,
  );
  t.skip("no Platforms checkout: set XILA_PLATFORMS_PATH");
  return undefined;
}

const ESPRESSIF = "tools/dev/build_espressif_image.sh";
const MISE = "mise.toml";
const BOARD_DIRECTORY = "examples/boards";
const RELEASE = ".github/workflows/development-release.yml";
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test("agrees with the Rust targets of Platforms", (t) => {
  const platforms = platformsCheckout(t);
  if (!platforms) return;
  const read = (name) =>
    fs.readFileSync(path.join(platforms, ...name.split("/")), "utf8");
  const espressif = read(ESPRESSIF);
  const mise = read(MISE);
  for (const board of listBoards()) {
    const chip = CHIPS.find((entry) => entry.identifier === board.chip);
    const where = `Platforms ${chip.source}, board ${board.identifier}`;
    if (chip.source === ESPRESSIF) {
      // The case arm of the board sets the chip and the target.
      const arm = new RegExp(
        `^\\s*(?:[\\w-]+\\|)*${escape(board.identifier)}(?:\\|[\\w-]+)*\\)([\\s\\S]*?);;`,
        "m",
      ).exec(espressif);
      assert.ok(arm, `${where}: expected a case arm "${board.identifier})"`);
      const chipLine = `chip=${chip.identifier.replace("-", "")}`;
      const targetLine = `target=${chip.rustTarget}`;
      assert.match(
        arm[1],
        new RegExp(`\\b${escape(chipLine)}\\b`),
        `${where}: expected the line "${chipLine}"`,
      );
      assert.match(
        arm[1],
        new RegExp(`\\b${escape(targetLine)}\\b`),
        `${where}: expected the line "${targetLine}"`,
      );
    } else {
      const command = `cargo build ... -p ${board.package} --target ${chip.rustTarget}`;
      assert.match(
        mise,
        new RegExp(
          `cargo build[^\\n]*?-p ${escape(board.package)}(?:\\s|\\\\)+--target ${escape(chip.rustTarget)}\\b`,
        ),
        `${where}: expected the command "${command}"`,
      );
    }
  }
});

test("gives build steps to each board without release files", (t) => {
  for (const board of listBoards())
    assert.equal(
      board.instructions !== undefined,
      board.release === undefined,
      `${board.identifier}: instructions`,
    );
  const platforms = platformsCheckout(t);
  if (!platforms) return;
  for (const board of listBoards().filter((entry) => entry.instructions))
    assert.ok(
      fs.existsSync(path.join(platforms, ...board.instructions.split("/"))),
      `Platforms ${board.instructions}: the build steps of ${board.identifier} are missing`,
    );
});

test("lists every physical board of Platforms", (t) => {
  const platforms = platformsCheckout(t);
  if (!platforms) return;
  // Each directory of examples/boards is one board. The QEMU boards are
  // emulator targets and stay out of the list.
  const directories = fs
    .readdirSync(path.join(platforms, ...BOARD_DIRECTORY.split("/")), {
      withFileTypes: true,
    })
    .filter((entry) => entry.isDirectory() && !entry.name.endsWith("-qemu"))
    .map((entry) => entry.name);
  assert.ok(directories.length > 0, `Platforms ${BOARD_DIRECTORY}: no boards`);
  for (const directory of directories)
    assert.ok(
      findBoard(directory),
      `Platforms ${BOARD_DIRECTORY}/${directory}: add this board to scripts/board-targets.mjs`,
    );
  // The other direction. A board without release files is built from its
  // directory, and two boards can share the file of build steps, so that
  // file does not prove that the board is still in Platforms.
  for (const board of listBoards().filter((entry) => entry.instructions))
    assert.ok(
      directories.includes(board.identifier),
      `Platforms ${BOARD_DIRECTORY}/${board.identifier}: missing, remove this board from scripts/board-targets.mjs`,
    );
});

test("agrees with the release matrix of Platforms", (t) => {
  const platforms = platformsCheckout(t);
  if (!platforms) return;
  const workflow = parse(
    fs.readFileSync(path.join(platforms, ...RELEASE.split("/")), "utf8"),
  );
  // The `board` value of each `include` entry of each job matrix.
  const released = Object.values(workflow.jobs ?? {})
    .flatMap((job) => job?.strategy?.matrix?.include ?? [])
    .map((entry) => entry?.board)
    .filter((board) => typeof board === "string");
  assert.ok(released.length > 0, `Platforms ${RELEASE}: no matrix boards`);
  for (const board of released)
    assert.ok(
      findBoard(board)?.release,
      `Platforms ${RELEASE}: the matrix releases "${board}". Give it release settings in scripts/board-targets.mjs`,
    );
  for (const board of listBoards().filter((entry) => entry.release))
    assert.ok(
      released.includes(board.identifier),
      `Platforms ${RELEASE}: expected a matrix entry "board: ${board.identifier}", or remove its release settings`,
    );
});
