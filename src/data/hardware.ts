/*
 * The boards that a maintainer tested on hardware, their stress test results
 * and the serial log excerpt of the WT32-SC01 Plus (decision records 0026 and
 * 0029). The home page and the page Supported hardware
 * (src/content/docs/reference/supported-hardware.mdx) read these values.
 *
 * The specifications repeat the tables of Supported hardware, which cite the
 * Platforms sources. A test (tests/home-page.test.mjs) checks that the two
 * agree. The stress tests and the serial log excerpt have no other copy.
 */

export interface TestedBoard {
  name: string;
  /** Short name for narrow places, such as the first screen. */
  shortName: string;
  processor: string;
  flash: string;
  /** Size of the LittleFS `storage` partition in the internal flash. */
  storage: string;
  /** How a person uses the board after boot. */
  interface: string;
  ram?: string;
}

export const NANO_33_BLE: TestedBoard = {
  name: "Arduino Nano 33 BLE",
  shortName: "Nano 33 BLE",
  processor: "nRF52840",
  flash: "1 MiB",
  storage: "512 KiB",
  interface: "USB console",
  ram: "256 KiB",
};

export const WT32_SC01: TestedBoard = {
  name: "WT32-SC01",
  shortName: "WT32-SC01",
  processor: "ESP32",
  flash: "4 MiB",
  storage: "832 KiB",
  interface: "480 × 320 touch",
};

export const WT32_SC01_PLUS: TestedBoard = {
  name: "WT32-SC01 Plus",
  shortName: "WT32-SC01 Plus",
  processor: "ESP32-S3",
  flash: "16 MiB",
  storage: "11.94 MiB",
  interface: "480 × 320 touch",
};

export const TESTED_BOARDS = [NANO_33_BLE, WT32_SC01, WT32_SC01_PLUS];

/** The firmware of the stress tests and of the serial log excerpt. */
export const TESTED_FIRMWARE = {
  /** Head commit of Platforms pull request 443, merged on 2026-12-13. */
  commit: "ef5aaf01ebb85ad485f8d5416bb0ce6649797dde",
  pullRequest: 443,
  /** The commit on Platforms `main` that merged pull request 443. */
  mergeCommit: "5aca6433d40722c835dcc76fa3d929bccb81a4b3",
  engine: "WAMR classic interpreter",
};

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

// WT32-SC01, Platforms 75cd32d. Mean of two local installs (package_manager#123).
export const TILE_MERGE_CHECK = "183.6 ms";
