/*
 * The boards that a maintainer tested on hardware and their stress test
 * results (decision record 0026). The home page reads these values. Each
 * value comes from the page Supported hardware
 * (src/content/docs/reference/supported-hardware.mdx), which cites the
 * Platforms sources. A test (tests/home-page.test.mjs) checks that the two
 * agree. Change both in the same pull request.
 */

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

/**
 * A logged-in stress test with repeated reboots: the guest applications that
 * started, and those that kept running until the next reboot.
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

/** Platforms pull request 443, merged on 13 December 2026. */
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
