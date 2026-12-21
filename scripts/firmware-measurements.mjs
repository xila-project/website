import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { findBoard } from "./board-targets.mjs";

const repository = "xila-project/platforms";
const prefix = "size-report-";
const kibibyte = 1024;

// These jobs select the measured builds. The reports carry the sizes, while
// the board source defines the primary heap and build features.
const builds = {
  "esp32-generic": {
    ciJob: "Build / ESP32 development board firmware",
    features: "Default UART console, log ring, watchdog and WebAssembly",
    heap: 96,
  },
  "esp32-s3-generic": {
    ciJob: "Build / ESP32-S3 development board firmware",
    features: "Default UART console, log ring, watchdog, WebAssembly and Wi-Fi",
    heap: 188,
  },
  "esp32-c3-generic": {
    ciJob: "Build / ESP32-C3 development board firmware",
    features: "Default UART console, log ring, watchdog and Wi-Fi",
    heap: 188,
  },
  "esp32-c6-generic": {
    ciJob: "Build / ESP32-C6 development board firmware",
    features: "Default UART console, log ring, watchdog and WebAssembly",
    heap: 256,
  },
  "esp32-c3-qemu": {
    name: "ESP32-C3 QEMU",
    ciJob: "Test / ESP32-C3 emulator",
    features: "Default UART console, log ring and watchdog",
    heap: 256,
  },
  "esp32-p4-function-ev-board": {
    ciJob: "Build / ESP32-P4-Function-EV-Board firmware",
    features: "Default UART console and log ring",
    heap: 256,
  },
  "nano-33-ble": {
    directory: "examples/nano_33_ble",
    ciJob: "Build / Arduino Nano 33 BLE",
    features: "Default USB console and log ring",
  },
  "raspberry-pi-pico-2-w": {
    ciJob: "Build / Raspberry Pi Pico 2 W firmware",
    features: "Default USB console and log ring",
  },
  "stm32f746g-discovery": {
    ciJob: "Test / STM32F746G-DISCO in Renode",
    features: "Default serial console, SDRAM and log ring",
  },
  "wt32-sc01": {
    ciJob: "Build / WT32-SC01 firmware",
    features: "Default graphical build with WAMR, without Wi-Fi",
    heap: 96,
  },
  "wt32-sc01-plus": {
    ciJob: "Build / WT32-SC01 Plus firmware",
    features:
      "Default graphical build with WAMR and Wi-Fi, plus console file transfer",
    heap: 188,
  },
};

function github(...argumentsList) {
  return execFileSync("gh", [...argumentsList, "--repo", repository], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}

function readMeasurement(directory, board, jobs) {
  const build = Object.hasOwn(builds, board) && builds[board];
  const name = build?.name ?? findBoard(board)?.name;
  if (!build || !name) throw new Error(`Unknown size report target: ${board}`);

  const matches = jobs.filter(
    ({ name, steps }) =>
      (typeof build.ciJob === "string"
        ? build.ciJob === name
        : build.ciJob.test(name)) &&
      steps.some(
        (step) =>
          step.name === "Report | Upload size report" &&
          step.conclusion === "success",
      ),
  );
  if (matches.length !== 1)
    throw new Error(`Expected one size report job for ${board}`);
  const [{ databaseId: job, name: ciJob }] = matches;

  const report = JSON.parse(
    readFileSync(join(directory, `${prefix}${board}`, `${board}.json`), "utf8"),
  );
  const { partition, ram, image, static_ram: staticRam, bss } = report;
  if (
    report.version !== 1 ||
    report.board !== board ||
    ![partition, ram, image, staticRam, bss].every(
      (value) => Number.isSafeInteger(value) && value > 0,
    ) ||
    image > partition ||
    staticRam >= ram
  ) {
    throw new Error(`Invalid size report for ${board}`);
  }

  const heapReservation = (build.heap ?? 0) * kibibyte;
  // On Cortex-M boards, the heap fills the RAM that static data and the
  // 32 KiB main stack leave free. The main stack is at the top of RAM on the
  // Nano 33 BLE and the Pico 2 W, and at the bottom of SRAM on the
  // STM32F746G-DISCO. The report does not account for linker alignment.
  const primaryHeap = heapReservation || ram - staticRam - 32 * kibibyte;
  if (heapReservation > bss || primaryHeap <= 0) {
    throw new Error(`Invalid primary heap for ${board}`);
  }

  return {
    board,
    name,
    manifest: `${build.directory ?? `examples/boards/${board}`}/Cargo.toml`,
    features: build.features,
    ciJob,
    job,
    image,
    partition,
    staticRam,
    ram,
    primaryHeap,
    heapReservation,
  };
}

const [runIdentifier] = process.argv.slice(2);
if (!/^[1-9]\d*$/.test(runIdentifier ?? "") || process.argv.length !== 3) {
  throw new Error("Usage: node scripts/firmware-measurements.mjs <run id>");
}
const {
  createdAt,
  headSha: revision,
  databaseId: run,
  conclusion,
  headBranch,
  event,
  jobs,
} = JSON.parse(
  github(
    "run",
    "view",
    runIdentifier,
    "--json",
    "createdAt,headSha,databaseId,conclusion,headBranch,event,jobs",
  ),
);
if (conclusion !== "success" || headBranch !== "main" || event !== "push") {
  throw new Error("Select a successful Platforms CI run for a push to main.");
}

const temporaryRoot = process.env.TMPDIR;
if (!temporaryRoot) {
  throw new Error("Set TMPDIR to a directory for the downloaded size reports.");
}
const directory = mkdtempSync(
  join(temporaryRoot, "xila-firmware-measurements-"),
);
try {
  github(
    "run",
    "download",
    runIdentifier,
    "--pattern",
    `${prefix}*`,
    "--dir",
    directory,
  );
  const boards = readdirSync(directory)
    .filter((entry) => entry.startsWith(prefix))
    .map((entry) => entry.slice(prefix.length))
    .sort();
  const expected = Object.keys(builds);
  if (
    boards.length !== expected.length ||
    !expected.every((board) => boards.includes(board))
  ) {
    throw new Error(
      "The set of Platforms size reports has changed. Check the build list before updating the snapshot.",
    );
  }

  const snapshot = {
    date: createdAt.slice(0, 10),
    revision,
    run,
    measurements: boards.map((board) =>
      readMeasurement(directory, board, jobs),
    ),
  };
  writeFileSync(
    new URL("../src/data/firmware-measurements.json", import.meta.url),
    `${JSON.stringify(snapshot, null, 2)}\n`,
  );
} finally {
  rmSync(directory, { recursive: true, force: true });
}
