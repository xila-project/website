import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import {
  BOARD_FEATURES,
  PART_COSTS,
  BOARD_PROFILES,
  INSTALLATION_RESULT,
  MEASURED_INSTALLATION,
  PROOF_BOARDS,
  TESTED_BOARDS,
  proofRows,
  applicationLimit,
  boardFeatureNames,
  receivesPackages,
} from "../src/data/hardware.ts";

import { BOARDS } from "../scripts/board-release.mjs";
import {
  CHIPS,
  architectureOfTarget,
  boardsOfDevice,
  defaultBoard,
  devicesOfManifest,
  findBoard,
  listBoards,
  targetTree,
  usbKey,
} from "../scripts/board-targets.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const RELEASED = [
  "esp32-c3-generic",
  "esp32-c6-generic",
  "esp32-generic",
  "esp32-s3-generic",
  "nano-33-ble",
  "wt32-sc01",
  "wt32-sc01-plus",
];
const GENERIC_BOARDS = [
  "esp32-generic",
  "esp32-s3-generic",
  "esp32-c3-generic",
  "esp32-c6-generic",
];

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
  assert.deepEqual(path("esp32-generic"), ["xtensa", "esp32"]);
  assert.deepEqual(path("esp32-s3-generic"), ["xtensa", "esp32-s3"]);
  assert.deepEqual(path("esp32-c3-generic"), ["riscv", "esp32-c3"]);
  assert.deepEqual(path("esp32-c6-generic"), ["riscv", "esp32-c6"]);
  assert.deepEqual(path("nano-33-ble"), ["arm", "nrf52840"]);
  assert.deepEqual(path("stm32f746g-discovery"), ["arm", "stm32f746"]);
  // Each chip appears once, under one architecture.
  const chips = tree.flatMap((architecture) =>
    architecture.chips.map((chip) => chip.identifier),
  );
  assert.equal(new Set(chips).size, CHIPS.length);
});

test("marks the boards without staged files as not available", () => {
  const tree = targetTree(["nano-33-ble", "wt32-sc01", "wt32-sc01-plus"]);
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
  assert.equal(defaultBoard(partial), "wt32-sc01");
  // Staged files of a board without release settings change nothing.
  assert.equal(
    targetTree(["raspberry-pi-pico-2-w"])[2].chips[1].boards[0].available,
    false,
  );
  assert.equal(defaultBoard(targetTree([])), undefined);
});

test("selects a tested board with Wi-Fi that can receive a package first", () => {
  const board = defaultBoard(targetTree(RELEASED));
  assert.equal(board, "wt32-sc01-plus");
  assert.equal(
    listBoards().filter((entry) => entry.recommended).length,
    1,
    "one recommended board",
  );
  assert.equal(BOARD_PROFILES[board].status, "Tested on hardware");
  assert.ok(BOARD_FEATURES[board].wifi);
  assert.ok(receivesPackages(board));
});

test("promises package installation only for an image that can receive a package", () => {
  for (const { identifier } of listBoards()) {
    const names = boardFeatureNames(identifier);
    const receives = receivesPackages(identifier);
    assert.equal(
      names.includes("Offline package install"),
      BOARD_FEATURES[identifier].packageInstaller && receives,
      identifier,
    );
    assert.equal(applicationLimit(identifier) === undefined, receives);
    // Each published image with an installer that no package can reach names
    // its tracking issue. A board without release files is built by its owner,
    // who can add a Cargo feature that receives a package.
    assert.equal(
      BOARD_PROFILES[identifier].comingSoon.some(
        (entry) => entry.name === "Package transfer",
      ),
      BOARD_FEATURES[identifier].packageInstaller &&
        !receives &&
        findBoard(identifier).release !== undefined,
      `${identifier}: Package transfer in comingSoon`,
    );
  }
  // A board with a screen is not a shell only.
  assert.match(
    applicationLimit("esp32-2432s028r"),
    /^This image has no WebAssembly application\./,
  );
  // The ESP32-C3 image has no package installer. The other generic images
  // receive a package over the console file transfer.
  for (const board of GENERIC_BOARDS)
    assert.equal(receivesPackages(board), board !== "esp32-c3-generic", board);
  assert.match(
    applicationLimit("esp32-c3-generic"),
    /^This image has a shell only\./,
  );
  assert.ok(
    !boardFeatureNames("esp32-c3-generic").includes("WebAssembly applications"),
  );
});

test("takes the boards with release files from the target list", () => {
  assert.deepEqual(Object.keys(BOARDS).sort(), [...RELEASED].sort());
  assert.equal(BOARDS["nano-33-ble"].bootloader, false);
  assert.equal(BOARDS["wt32-sc01-plus"].name, "WT32-SC01 Plus");
  // Platforms publishes the bootloader of each generic board.
  for (const board of GENERIC_BOARDS) {
    assert.deepEqual(findBoard(board).release, { bootloader: true }, board);
    assert.equal(findBoard(board).generic, true, board);
  }
  assert.equal(findBoard("wt32-sc01").generic, undefined);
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
      // The case arm of the board sets the chip and the target. A board
      // without an arm keeps these settings in its own image.sh.
      const arm = new RegExp(
        `^\\s*(?:[\\w-]+\\|)*${escape(board.identifier)}(?:\\|[\\w-]+)*\\)([\\s\\S]*?);;`,
        "m",
      ).exec(espressif);
      const own = path.join(
        platforms,
        BOARD_DIRECTORY,
        board.identifier,
        "image.sh",
      );
      const settings =
        arm?.[1] ??
        (fs.existsSync(own)
          ? read(`${BOARD_DIRECTORY}/${board.identifier}/image.sh`)
          : undefined);
      assert.ok(
        settings,
        `${where}: expected a case arm "${board.identifier})" or an image.sh`,
      );
      const chipLine = `chip=${chip.identifier.replace("-", "")}`;
      const targetLine = `target=${chip.rustTarget}`;
      assert.match(
        settings,
        new RegExp(`\\b${escape(chipLine)}\\b`),
        `${where}: expected the line "${chipLine}"`,
      );
      assert.match(
        settings,
        new RegExp(`\\b${escape(targetLine)}\\b`),
        `${where}: expected the line "${targetLine}"`,
      );
    } else {
      // The build task gives the directory of the board crate and the target.
      const directories = [
        ...mise.matchAll(/build_cortex_m\.sh (\S+) (\S+)/g),
      ].filter(([, , target]) => target === chip.rustTarget);
      assert.ok(
        directories.some(([, directory]) =>
          read(`${directory}/Cargo.toml`).includes(`name = "${board.package}"`),
        ),
        `${where}: expected "build_cortex_m.sh <directory of ${board.package}> ${chip.rustTarget}"`,
      );
    }
  }
});

test("gives a board either release settings or a wait for its release, not both", () => {
  for (const board of listBoards())
    assert.ok(
      !(board.release && board.awaitingRelease),
      `${board.identifier}: release and awaitingRelease`,
    );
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
  // A board with its own section links that section: the file exists, and
  // the fragment is the slug of a heading in it, as GitHub slugifies it.
  for (const board of listBoards().filter((entry) => entry.buildSteps)) {
    const [file, anchor] = board.buildSteps.split("#");
    const readme = path.join(platforms, ...file.split("/"));
    assert.ok(
      fs.existsSync(readme),
      `Platforms ${file}: the build steps of ${board.identifier} are missing`,
    );
    const slugs = (
      fs.readFileSync(readme, "utf8").match(/^#+ .*$/gm) ?? []
    ).map((heading) =>
      heading
        .replace(/^#+ /, "")
        .toLowerCase()
        .replace(/[^\p{L}\p{N} _-]/gu, "")
        .replace(/ /g, "-"),
    );
    assert.ok(
      slugs.includes(anchor),
      `Platforms ${board.buildSteps}: no heading with the slug ${anchor}`,
    );
  }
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
  // A board that the matrix releases has release settings, or waits for a
  // pinned tag that holds its files (`awaitingRelease`).
  for (const board of released)
    assert.ok(
      findBoard(board)?.release || findBoard(board)?.awaitingRelease,
      `Platforms ${RELEASE}: the matrix releases "${board}". Give it release settings or awaitingRelease in scripts/board-targets.mjs`,
    );
  for (const board of listBoards().filter(
    (entry) => entry.release || entry.awaitingRelease,
  ))
    assert.ok(
      released.includes(board.identifier),
      `Platforms ${RELEASE}: expected a matrix entry "board: ${board.identifier}", or remove its release settings`,
    );
});

test("describes each board on the hardware page, as the tested boards do", () => {
  const boards = listBoards();
  const identifiers = boards.map((board) => board.identifier).sort();
  assert.deepEqual(Object.keys(BOARD_FEATURES).sort(), identifiers);
  assert.deepEqual(Object.keys(BOARD_PROFILES).sort(), identifiers);
  for (const tested of TESTED_BOARDS) {
    const board = boards.find((entry) => entry.name === tested.name);
    assert.ok(board, tested.name);
    assert.equal(
      BOARD_PROFILES[board.identifier].status,
      "Tested on hardware",
      tested.name,
    );
  }
  const tested = boards.filter(
    (board) => BOARD_PROFILES[board.identifier].status === "Tested on hardware",
  );
  assert.equal(tested.length, TESTED_BOARDS.length);
});

test("shows the features of each default board build", (t) => {
  const platforms = platformsCheckout(t);
  if (!platforms) return;
  const manifest = (directory) =>
    fs
      .readFileSync(path.join(platforms, directory, "Cargo.toml"), "utf8")
      .replace(/#.*$/gm, "");
  const shared = manifest("firmware/espressif");
  assert.match(shared, /^graphics\s*=\s*\[[^\]]*"graphical-shell"/m);
  assert.match(shared, /^wifi-command\s*=\s*\[[^\]]*"wifi"/m);
  assert.match(shared, /^package-installer\s*=/m);
  assert.match(shared, /^neural-network\s*=/m);
  assert.match(
    shared,
    /^neural-network-language-model\s*=\s*\[[^\]]*"neural-network"/m,
  );
  assert.match(shared, /^speaker\s*=/m);

  for (const { identifier } of listBoards()) {
    const source = manifest(
      identifier === "nano-33-ble"
        ? "examples/nano_33_ble"
        : `${BOARD_DIRECTORY}/${identifier}`,
    );
    const defaults = /^default\s*=\s*\[([^\]]*)\]/m.exec(source);
    assert.ok(defaults, identifier);
    // Espressif boards also select features directly on the firmware dependency.
    const firmware = /^firmware\s*=\s*\{[^}]*features\s*=\s*\[([^\]]*)\]/m.exec(
      source,
    );
    assert.ok(firmware || /^command_line_shell\s*=/m.test(source), identifier);
    const enabled = [defaults[1], firmware?.[1]].join(",");
    assert.deepEqual(
      BOARD_FEATURES[identifier],
      {
        graphicalShell: /"(graphics|graphical-shell)"/.test(enabled),
        webAssembly: /"wasm-engine-[^"]+"/.test(enabled),
        packageInstaller: /"package-installer"/.test(enabled),
        wifi: /"wifi(-command)?"/.test(enabled),
        neuralNetwork: /"neural-network(-language-model)?"/.test(enabled),
        audio: /"speaker"/.test(enabled),
      },
      identifier,
    );
  }
});

test("gives the cost of a part as the board guide of Platforms states it", (t) => {
  const platforms = platformsCheckout(t);
  if (!platforms) return;
  const guide = fs
    .readFileSync(path.join(platforms, BOARD_DIRECTORY, "README.md"), "utf8")
    .replace(/\s+/g, " ");
  for (const { name, flash, ram } of PART_COSTS)
    for (const value of [flash, ram].filter(Boolean))
      assert.ok(
        guide.includes(`${value.toLocaleString("en-US")} bytes`),
        `${name}: ${value} bytes`,
      );
});

test("shows the memory and clock of the Pico 2 W and the STM32F746G-DISCO as their READMEs state them", (t) => {
  const platforms = platformsCheckout(t);
  if (!platforms) return;
  const read = (board) =>
    fs
      .readFileSync(
        path.join(platforms, BOARD_DIRECTORY, board, "README.md"),
        "utf8",
      )
      .replace(/\s+/g, " ");
  const pico = read("raspberry-pi-pico-2-w");
  assert.match(
    pico,
    /two Cortex-M33 cores at 150 MHz, 520 KiB of SRAM, 4 MiB of QSPI flash/,
  );
  const discovery = read("stm32f746g-discovery");
  assert.match(discovery, /Cortex-M7 at 216 MHz/);
  assert.match(discovery, /Internal flash, 1 MiB/);
  assert.match(discovery, /QSPI flash, 16 MiB/);
  assert.match(discovery, /Internal SRAM, 320 KiB/);
  assert.match(discovery, /SDRAM, 8 MiB/);
});

test("names the touch screen of each board whose crate drives a touch panel", (t) => {
  const platforms = platformsCheckout(t);
  if (!platforms) return;
  for (const { identifier } of listBoards()) {
    const screen = path.join(
      platforms,
      BOARD_DIRECTORY,
      identifier,
      "src/firmware/screen.rs",
    );
    const touch =
      fs.existsSync(screen) &&
      // The data line of an I2C controller, or of an SPI controller.
      /\btouch_data(_in)?\b/.test(fs.readFileSync(screen, "utf8"));
    assert.equal(
      /touch/.test(BOARD_PROFILES[identifier].console),
      touch,
      identifier,
    );
    // The graphical shell needs touch input.
    if (BOARD_FEATURES[identifier].graphicalShell) assert.ok(touch, identifier);
  }
});

// The hardware page names the build task of a board without browser flashing.
// Without a pinned release, that is every board.
test("names a Platforms build task for each board", (t) => {
  const platforms = platformsCheckout(t);
  if (!platforms) return;
  const tasks = fs.readFileSync(path.join(platforms, MISE), "utf8");
  for (const { identifier } of listBoards())
    assert.match(
      tasks,
      new RegExp(`^\\[tasks\\."build:${escape(identifier)}"\\]`, "m"),
      `Platforms ${MISE}: no build:${identifier} task`,
    );
});

/** The cells of the rows of a board in the hardware test record. */
function recordRows(board) {
  const reference = fs.readFileSync(
    path.join(ROOT, "src/content/docs/reference/supported-hardware.mdx"),
    "utf8",
  );
  return reference
    .split(/^## Hardware test record$/m)[1]
    .split(/^### /m)[0]
    .split("\n")
    .map((line) =>
      line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim()),
    )
    .filter((cells) => cells[0] === board.name)
    .map(([, feature, result, evidence]) => ({ feature, result, evidence }));
}

test("dates each tested board as the hardware test record does", () => {
  for (const board of TESTED_BOARDS) {
    const rows = recordRows(board);
    assert.ok(rows.length > 0, `${board.name}: no row in the test record`);
    const dates = rows.flatMap(
      (row) => row.result.match(/\d{4}-\d{2}-\d{2}/g) ?? [],
    );
    // The date is the newest result of the board.
    assert.equal(dates.sort().at(-1), board.testDate, board.name);
    // The newest result passed, and the card names a merge date as one.
    const newest = rows.find((row) => row.result.includes(board.testDate));
    assert.match(newest.result, /Passed/, board.name);
    assert.ok(
      newest.evidence.includes(
        `https://github.com/xila-project/platforms/pull/${board.testPullRequest})`,
      ),
      `${board.name}: tested firmware pull request`,
    );
    assert.equal(
      newest.result.includes(`Merged ${board.testDate}`),
      board.mergeDate === true,
      `${board.name}: merge date`,
    );
  }
});

test("names Wi-Fi for each image that can join a network", () => {
  for (const board of [
    "esp32-s3-generic",
    "esp32-c3-generic",
    "wt32-sc01-plus",
  ])
    assert.ok(boardFeatureNames(board).includes("Wi-Fi"), board);
});

test("marks only the capabilities with a passed result in the test record", () => {
  for (const board of TESTED_BOARDS) {
    const { identifier } = listBoards().find(
      (entry) => entry.name === board.name,
    );
    const names = boardFeatureNames(identifier);
    const rows = recordRows(board);
    for (const [capability, feature] of Object.entries(
      board.recordedFeatures,
    )) {
      assert.ok(names.includes(capability), `${board.name}: ${capability}`);
      const row = rows.find((entry) => entry.feature === feature);
      assert.ok(row, `${board.name}: no "${feature}" row`);
      assert.match(row.result, /Passed/, `${board.name}: ${feature}`);
    }
  }
});

test("the measured installation agrees with the test record", () => {
  const { board, date, archiveBytes, signatureMilliseconds, seconds, source } =
    MEASURED_INSTALLATION;
  const row = recordRows(board).find(
    ({ feature }) => feature === "Package installation",
  );
  for (const value of [
    `${date}: Passed with a test firmware`,
    `${archiveBytes.toLocaleString("en-US")} bytes`,
    `${seconds} seconds`,
    `${signatureMilliseconds} ms`,
  ])
    assert.ok(row.result.includes(value), value);
  assert.ok(row.evidence.includes(source));
  assert.match(INSTALLATION_RESULT, /9 December 2026.*7\.9 seconds.*test/);
});

test("the proof table says only what the test record and the images support", () => {
  for (const board of PROOF_BOARDS) {
    const rows = recordRows(board);
    const result = (feature) =>
      rows.find((row) => row.feature === feature)?.result ?? "";
    if (board.displayAndTouch)
      assert.match(result(board.displayAndTouch), /^Passed/, board.name);
    if (board.gpioListed)
      assert.match(result(board.gpioListed), /lists exactly/, board.name);
    if (board.radioStart)
      assert.match(result(board.radioStart), /radio started/, board.name);
  }
  const table = Object.fromEntries(
    proofRows().map((row) => [row.capability, row.cells.map((c) => c.text)]),
  );
  // Columns: WT32-SC01 Plus, WT32-SC01, Arduino Nano 33 BLE.
  assert.deepEqual(table["Package installation"], [
    "Earlier build only",
    "Test firmware only",
    "Not available",
  ]);
  assert.deepEqual(table["Wi-Fi"], [
    "Radio start only",
    "Not available",
    "Not available",
  ]);
  assert.deepEqual(table.GPIO, [
    "Devices listed",
    "Not tested",
    "Not available",
  ]);
});
