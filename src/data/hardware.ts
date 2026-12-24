/*
 * The boards that a maintainer tested on hardware, their stress test results
 * and the serial log excerpt of the WT32-SC01 Plus (decision record 0029).
 * The board profiles supply the overview and the reference table.
 */

import { findBoard, listBoards } from "../../scripts/board-targets.mjs";
import { BOARD_EXPOSURE, WIFI_SCAN_ONLY } from "./network-exposure.ts";

export interface TestedBoard {
  name: string;
  /** Short name for narrow places, such as the milestone line. */
  shortName: string;
  processor: string;
  flash: string;
  /** Size of the LittleFS `storage` partition in the internal flash. */
  storage: string;
  /** How a person uses the board after boot. */
  interface: string;
  ram?: string;
  /**
   * ISO 8601 date of the newest hardware result of the board in the hardware
   * test record of Supported hardware. The hardware page links the record with
   * this date. tests/board-targets.test.mjs checks that the record shows it.
   */
  testDate: string;
  /** Platforms pull request that records the newest hardware result. */
  testPullRequest: number;
  /**
   * True when the record gives the merge date of the pull request with the
   * result ("Merged <date>") instead of the date of the test.
   */
  mergeDate?: true;
  /**
   * The capabilities of the card (see boardFeatureNames) that have a passed
   * hardware result, each with the text of the Feature column of its row in
   * the test record. The card marks the other capabilities.
   */
  recordedFeatures: Record<string, string>;
  /**
   * Results for the proof table that are not a capability of the card. Each
   * value of `displayAndTouch` and `radioStart` is the Feature column of a row
   * of the test record. `testFirmwarePackages` is for a board that installed a
   * package with a test firmware only (MEASURED_INSTALLATION).
   */
  displayAndTouch?: string;
  radioStart?: string;
  testFirmwarePackages?: true;
  /** Short result of the newest row, for a board without a stress test. */
  result?: string;
}

/** The firmware of the stress tests and of the serial log excerpt. */
export const TESTED_FIRMWARE = {
  /** Head commit of Platforms pull request 443, merged on 2026-12-13. */
  commit: "ef5aaf01ebb85ad485f8d5416bb0ce6649797dde",
  pullRequest: 443,
  /** The commit on Platforms `main` that merged pull request 443. */
  mergeCommit: "5aca6433d40722c835dcc76fa3d929bccb81a4b3",
  engine: "WAMR classic interpreter",
};

export const NANO_33_BLE: TestedBoard = {
  name: "Arduino Nano 33 BLE",
  shortName: "Nano 33 BLE",
  processor: "nRF52840",
  flash: "1 MiB",
  storage: "512 KiB",
  interface: "USB console",
  ram: "256 KiB",
  testDate: "2026-11-11",
  testPullRequest: 71,
  mergeDate: true,
  recordedFeatures: {
    "Serial console and shell": "Boot, shell, GPIO, recovery",
    GPIO: "Boot, shell, GPIO, recovery",
  },
  result: "Passed: boot, login, file system, GPIO and recovery",
};

export const WT32_SC01: TestedBoard = {
  name: "WT32-SC01",
  shortName: "WT32-SC01",
  processor: "ESP32",
  flash: "4 MiB",
  storage: "832 KiB",
  interface: "480 × 320 touch",
  testDate: "2026-12-13",
  testPullRequest: TESTED_FIRMWARE.pullRequest,
  recordedFeatures: {
    "Serial console and shell": "Headless boot",
    "WebAssembly applications": "Wasm applications",
  },
  displayAndTouch: "Display and touch",
  testFirmwarePackages: true,
};

export const WT32_SC01_PLUS: TestedBoard = {
  name: "WT32-SC01 Plus",
  shortName: "WT32-SC01 Plus",
  processor: "ESP32-S3",
  flash: "16 MiB",
  storage: "3.88 MiB",
  interface: "480 × 320 touch",
  testDate: "2026-12-13",
  testPullRequest: TESTED_FIRMWARE.pullRequest,
  recordedFeatures: {
    "Serial console and shell": "Headless boot",
    "Graphical shell": "Display, touch, graphical login",
    "WebAssembly applications": "Wasm applications",
    "microSD card": "microSD card",
    GPIO: "GPIO devices",
  },
  displayAndTouch: "Display, touch, graphical login",
  radioStart: "Wi-Fi",
};

export const TESTED_BOARDS = [NANO_33_BLE, WT32_SC01, WT32_SC01_PLUS];

/**
 * The only installation of a package on a board with measurements: Dashboard
 * 0.4.0, signed with test keys, from a local file, with a test firmware. The
 * times are the mean of two runs. The upgrade of a package has no result.
 * tests/board-targets.test.mjs compares the values with the test record.
 */
export const MEASURED_INSTALLATION = {
  board: WT32_SC01,
  date: "2026-12-09",
  archiveBytes: 239_104,
  signatureMilliseconds: 183.7,
  seconds: 7.86,
  source: "https://github.com/xila-project/package_manager/issues/123",
};

/** The measured installation in one sentence, for the pages that claim it. */
export const INSTALLATION_RESULT = `On ${new Date(
  MEASURED_INSTALLATION.date,
).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})}, a ${MEASURED_INSTALLATION.board.name} verified and installed Dashboard in ${MEASURED_INSTALLATION.seconds.toFixed(1)} seconds, with a test firmware and test keys.`;

/**
 * A logged-in stress test with repeated reboots. Each cycle logs in, starts
 * the same number of guest applications one at a time, uses the shell and
 * reboots, which stops the guests. `keptRunning` counts the guests that ran
 * until that reboot.
 */
export interface StressTest {
  board: TestedBoard;
  /** ISO 8601 date of the test. */
  date: string;
  starts: number;
  keptRunning: number;
  reboots: number;
  seconds: number;
}

export const STRESS_TESTS: StressTest[] = [
  {
    board: WT32_SC01_PLUS,
    date: "2026-12-13",
    starts: 72,
    keptRunning: 72,
    reboots: 9,
    seconds: 657,
  },
  {
    board: WT32_SC01,
    date: "2026-12-13",
    starts: 56,
    keptRunning: 56,
    reboots: 14,
    seconds: 628,
  },
];

/** The newest hardware result of a tested board in a few words. */
export function hardwareResult(board: TestedBoard): string {
  const stress = STRESS_TESTS.find((test) => test.board === board);
  return stress
    ? `Passed: boot, login and ${stress.starts} guest starts over ${stress.reboots} reboots`
    : board.result!;
}

/**
 * Lines of the USB console of the WT32-SC01 Plus at the first boot of the
 * stress test firmware, without the log level, the module name and the
 * colour codes. `line` is the line number in the full log.
 *
 * The full log also holds the user name, the name of the memory card and
 * other personal data, so it is not published. None of these lines holds a
 * serial number, a MAC address, a network name or personal data.
 */
export const SERIAL_EXCERPT = {
  board: WT32_SC01_PLUS,
  date: "2026-12-13",
  lines: [
    { line: 9, text: "Xila: board WT32-SC01 Plus" },
    { line: 11, text: "Xila: PSRAM 2097152 bytes (registered: true)" },
    {
      line: 15,
      text: "Xila: PSRAM self-test passed (1048576 bytes at 0x3c2b0fc0)",
    },
    { line: 20, text: "Xila: LittleFS mounted" },
    {
      line: 28,
      text: "Wi-Fi: radio on; internal heap free before startup 213944, after startup 171656 bytes",
    },
    {
      line: 30,
      text: "Xila: ST7796 panel 480x320 on the 8080 bus at 20 MHz, backlight on",
    },
    {
      line: 31,
      text: "Xila: FT6336U touch controller (chip 0x64, vendor 0x11)",
    },
    {
      line: 36,
      text: "Xila: main stack high-water 33728 of 58032 bytes (estimate)",
    },
  ],
};

/**
 * The Rust files of the board crate of the WT32-SC01, with their number of
 * lines (`wc -l`, 23 December 2026). The hardware page shows them as the size
 * of a port on the shared Espressif firmware.
 */
export const BOARD_CRATE = {
  path: "examples/boards/wt32-sc01",
  commit: "65caa0961d36809fbcac2131c39623147f5d53a7",
  files: [
    {
      name: "src/firmware.rs",
      lines: 321,
      purpose: "Pins, memory and drivers",
    },
    {
      name: "src/firmware/screen.rs",
      lines: 106,
      purpose: "Display and touch",
    },
    { name: "src/firmware/gpio.rs", lines: 100, purpose: "Pins for the user" },
    { name: "build.rs", lines: 17, purpose: "Build settings" },
    { name: "src/main.rs", lines: 15, purpose: "Entry point" },
  ],
  /** All the Rust files of examples/boards/wt32-sc01-plus at the same commit. */
  linesOfPlus: 972,
};

/**
 * Features of the default firmware build, independent of the release in the
 * flasher. tests/board-targets.test.mjs reads them from the default Cargo
 * features of each board crate of Platforms:
 * - `graphicalShell`: `graphics` or `graphical-shell`;
 * - `webAssembly`: a `wasm-engine-*` feature;
 * - `packageInstaller`: `package-installer`, which installs a signed package
 *   file on the device without a network;
 * - `wifi`: `wifi` or `wifi-command`;
 * - `neuralNetwork`: `neural-network` or `neural-network-language-model`,
 *   which mount the neural network device `/devices/nn/cpu`;
 * - `audio`: `speaker`, PCM playback at `/devices/audio/playback`.
 */
export interface BoardFeatures {
  graphicalShell: boolean;
  webAssembly: boolean;
  packageInstaller: boolean;
  wifi: boolean;
  neuralNetwork: boolean;
  audio: boolean;
}

const BOARD_GUIDE_OF_PLATFORMS =
  "https://github.com/xila-project/platforms/blob/main/examples/boards/README.md";

/**
 * The measured cost of some optional parts, in bytes: the image with the part
 * less the same image without it. The values come from the board guide of
 * Platforms. tests/board-targets.test.mjs compares them with it.
 */
export const PART_COSTS: {
  name: string;
  flash: number;
  ram?: number;
  board: string;
  source: string;
}[] = [
  {
    name: "Crash reports",
    flash: 43_952,
    ram: 352,
    board: "WT32-SC01 Plus",
    source: `${BOARD_GUIDE_OF_PLATFORMS}#crash-reports`,
  },
  {
    name: "Answer to its .local name",
    flash: 22_016,
    ram: 24,
    board: "WT32-SC01 Plus",
    source:
      "https://github.com/xila-project/platforms/blob/main/documentation/decisions/0071-answer-multicast-dns-on-network-boards.md",
  },
  {
    name: "Recent log lines",
    flash: 14_520,
    ram: 2_088,
    board: "WT32-SC01",
    source: `${BOARD_GUIDE_OF_PLATFORMS}#log-ring`,
  },
  {
    name: "Names of all time zones",
    flash: 13_144,
    board: "WT32-SC01 Plus",
    source: `${BOARD_GUIDE_OF_PLATFORMS}#time-zone`,
  },
];

const NO_FEATURES: BoardFeatures = {
  graphicalShell: false,
  webAssembly: false,
  packageInstaller: false,
  wifi: false,
  neuralNetwork: false,
  audio: false,
};

export const BOARD_FEATURES: Record<string, BoardFeatures> = {
  "wt32-sc01": {
    ...NO_FEATURES,
    graphicalShell: true,
    webAssembly: true,
    packageInstaller: true,
    neuralNetwork: true,
  },
  "wt32-sc01-plus": {
    graphicalShell: true,
    webAssembly: true,
    packageInstaller: true,
    wifi: true,
    neuralNetwork: true,
    audio: true,
  },
  "nano-33-ble": NO_FEATURES,
  "esp32-generic": {
    ...NO_FEATURES,
    webAssembly: true,
    packageInstaller: true,
  },
  "esp32-s3-generic": {
    ...NO_FEATURES,
    webAssembly: true,
    packageInstaller: true,
    wifi: true,
  },
  "esp32-c3-generic": { ...NO_FEATURES, wifi: true },
  "esp32-c6-generic": {
    ...NO_FEATURES,
    webAssembly: true,
    packageInstaller: true,
  },
  "esp32-p4-function-ev-board": NO_FEATURES,
  "raspberry-pi-pico-2-w": NO_FEATURES,
  "stm32f746g-discovery": NO_FEATURES,
};

/**
 * What a card of the hardware page (decision record 0039) says about a board.
 * The values come from the Platforms board READMEs and Supported hardware.
 * BOARD_FEATURES holds the features of the default build. `status` distinguishes
 * hardware tests, emulator runs and builds. `comingSoon` lists capabilities that
 * are unavailable or wait for a hardware test, with the Platforms issue that
 * tracks each one. Only the development build of the WT32-SC01 Plus includes
 * verified HTTPS: without the trust store key, the default build has no TLS
 * code.
 */
export interface ComingSoon {
  name: string;
  /** The tracking issue in Platforms. */
  issue: number;
  /** Replaces "coming soon" when a published build includes the capability. */
  state?: string;
}

export interface BoardProfile {
  status: "Tested on hardware" | "Renode emulator" | "Build only";
  /** Processor cores and clock, when the sources state them. */
  core?: string;
  flash: string;
  memory?: string;
  /** How a person uses the board after boot. */
  console: string;
  extras: string[];
  comingSoon: ComingSoon[];
}

export const BOARD_PROFILES: Record<string, BoardProfile> = {
  "wt32-sc01": {
    status: "Tested on hardware",
    flash: "4 MiB",
    memory: "8 MiB PSRAM, 4 MiB usable",
    console: "3.5-inch, 480 × 320 touch screen",
    extras: ["Serial console and shell", "GPIO"],
    comingSoon: [{ name: "Package transfer", issue: 637 }],
  },
  "wt32-sc01-plus": {
    status: "Tested on hardware",
    flash: "16 MiB",
    memory: "2 MiB PSRAM",
    console: "3.5-inch, 480 × 320 touch screen",
    extras: ["microSD card", "Serial console and shell", "GPIO"],
    comingSoon: [
      {
        name: "Verified HTTPS",
        issue: 186,
        state: "in the development build, hardware test pending",
      },
    ],
  },
  "nano-33-ble": {
    status: "Tested on hardware",
    flash: "1 MiB",
    memory: `${NANO_33_BLE.ram} RAM`,
    console: "USB console",
    extras: ["Serial console and shell", "GPIO"],
    comingSoon: [],
  },
  "esp32-generic": {
    status: "Build only",
    flash: "4 MiB",
    memory: "Internal RAM only, PSRAM unused",
    console: "UART0 through the USB-to-UART bridge",
    extras: ["Serial console and shell"],
    comingSoon: [{ name: "Package transfer", issue: 617 }],
  },
  "esp32-s3-generic": {
    status: "Build only",
    flash: "4 MiB",
    memory: "Internal RAM only, PSRAM unused",
    console: "UART0 through the USB-to-UART bridge",
    extras: ["Serial console and shell"],
    comingSoon: [{ name: "Package transfer", issue: 617 }],
  },
  "esp32-c3-generic": {
    status: "Build only",
    flash: "4 MiB",
    memory: "No PSRAM interface",
    console: "UART0 through the USB-to-UART bridge",
    extras: ["Serial console and shell"],
    comingSoon: [],
  },
  "esp32-c6-generic": {
    status: "Build only",
    flash: "4 MiB",
    memory: "No PSRAM interface",
    console: "UART0 through the USB-to-UART bridge",
    extras: ["Serial console and shell"],
    comingSoon: [
      { name: "Wi-Fi", issue: 448 },
      { name: "Package transfer", issue: 617 },
    ],
  },
  "esp32-p4-function-ev-board": {
    status: "Build only",
    flash: "16 MiB",
    memory: "32 MiB PSRAM",
    console: "UART0",
    extras: ["Serial console and shell"],
    comingSoon: [],
  },
  "raspberry-pi-pico-2-w": {
    status: "Build only",
    core: "2 × Cortex-M33, 150 MHz",
    flash: "4 MiB",
    memory: "520 KiB SRAM",
    console: "USB console",
    extras: ["Serial console and shell"],
    comingSoon: [{ name: "Wi-Fi", issue: 460 }],
  },
  "stm32f746g-discovery": {
    status: "Renode emulator",
    core: "Cortex-M7, 216 MHz",
    flash: "1 MiB, 16 MiB QSPI",
    memory: "320 KiB SRAM, 8 MiB SDRAM",
    console: "ST-LINK virtual serial port",
    extras: ["Serial console and shell"],
    comingSoon: [{ name: "Display", issue: 464 }],
  },
};

/**
 * True when the flasher image of a board has a way to receive a package:
 * verified HTTPS, console file transfer or a microSD card. The values come
 * from the release data of the Network exposure page, so a release that adds
 * one of them changes every page that calls this function.
 */
export function receivesPackages(identifier: string): boolean {
  const image = BOARD_EXPOSURE[identifier]?.features;
  return Boolean(
    image?.packageInstaller &&
    (image.verifiedHttps ||
      image.consoleTransfer ||
      BOARD_PROFILES[identifier].extras.includes("microSD card")),
  );
}

/** True when the storage image of the flasher holds applications. */
export function shipsApplications(identifier: string): boolean {
  return (
    BOARD_FEATURES[identifier].webAssembly && !findBoard(identifier)?.generic
  );
}

/**
 * What a reader must know about the applications of a flasher image before
 * Install, or undefined when the image can receive a package.
 */
export function applicationLimit(identifier: string): string | undefined {
  if (receivesPackages(identifier)) return undefined;
  if (!BOARD_FEATURES[identifier].webAssembly)
    return "This image has a shell only. It has no WebAssembly engine, so you cannot add applications to it.";
  return shipsApplications(identifier)
    ? "This image includes applications. You cannot add other applications to it yet: it has no network, no console file transfer and no microSD card."
    : "This image has a shell only. You cannot add applications to it yet.";
}

/**
 * The features of the default build of a board, as the names of the hardware
 * page. An image that holds no application and cannot receive one has a
 * WebAssembly engine, not WebAssembly applications.
 */
export function boardFeatureNames(identifier: string): string[] {
  const features = BOARD_FEATURES[identifier];
  const extras = BOARD_PROFILES[identifier].extras;
  const packages = receivesPackages(identifier);
  // The console comes first: the other features build on it.
  const shell = "Serial console and shell";
  return [
    extras.includes(shell) && shell,
    features.graphicalShell && "Graphical shell",
    features.webAssembly &&
      (packages || shipsApplications(identifier)
        ? "WebAssembly applications"
        : "WebAssembly engine"),
    features.packageInstaller && packages && "Offline package install",
    features.wifi &&
      (WIFI_SCAN_ONLY.includes(identifier) ? "Wi-Fi scan" : "Wi-Fi"),
    features.neuralNetwork && "Neural network device",
    features.audio && "Audio playback",
    ...extras.filter((name) => name !== shell),
  ].filter((name): name is string => Boolean(name));
}

/** The boards of the proof table of the hardware page, in column order. */
export const PROOF_BOARDS = [WT32_SC01_PLUS, WT32_SC01, NANO_33_BLE];

export interface ProofCell {
  /**
   * `passed`: the test record has a passed result. `partial`: a test covers a
   * part only. `untested`: the default build has the capability, without a
   * result. `unavailable`: the default build does not have it.
   */
  state: "passed" | "partial" | "untested" | "unavailable";
  text: string;
}

const PASSED: ProofCell = { state: "passed", text: "Passed" };
const UNTESTED: ProofCell = { state: "untested", text: "Not tested" };
const UNAVAILABLE: ProofCell = { state: "unavailable", text: "Not available" };

/** What is proven on each board of PROOF_BOARDS, one row for each capability. */
export function proofRows(): { capability: string; cells: ProofCell[] }[] {
  const boards = PROOF_BOARDS.map((board) => {
    const identifier = listBoards().find(
      (entry) => entry.name === board.name,
    )!.identifier;
    return {
      board,
      identifier,
      features: BOARD_FEATURES[identifier],
      extras: BOARD_PROFILES[identifier].extras,
    };
  });
  type Board = (typeof boards)[number];
  const cell = (available: boolean, passed: unknown): ProofCell =>
    !available ? UNAVAILABLE : passed ? PASSED : UNTESTED;
  const recorded = (entry: Board, capability: string) =>
    cell(true, entry.board.recordedFeatures[capability]);
  const extra = (entry: Board, name: string) =>
    cell(entry.extras.includes(name), entry.board.recordedFeatures[name]);
  const rows: [string, (entry: Board) => ProofCell][] = [
    [
      "Boot, login and shell",
      (entry) => recorded(entry, "Serial console and shell"),
    ],
    [
      "Display and touch",
      (entry) =>
        cell(entry.features.graphicalShell, entry.board.displayAndTouch),
    ],
    [
      "Applications",
      (entry) =>
        cell(
          entry.features.webAssembly,
          entry.board.recordedFeatures["WebAssembly applications"],
        ),
    ],
    ["microSD card", (entry) => extra(entry, "microSD card")],
    ["GPIO", (entry) => extra(entry, "GPIO")],
    [
      "Wi-Fi",
      (entry) =>
        entry.features.wifi && entry.board.radioStart
          ? { state: "partial", text: "Radio start only" }
          : cell(entry.features.wifi, false),
    ],
    [
      "Package installation",
      (entry) => {
        if (!entry.features.packageInstaller) return UNAVAILABLE;
        if (receivesPackages(entry.identifier)) return UNTESTED;
        return entry.board.testFirmwarePackages
          ? { state: "partial", text: "Test firmware only" }
          : UNAVAILABLE;
      },
    ],
  ];
  return rows.map(([capability, of]) => ({
    capability,
    cells: boards.map(of),
  }));
}
