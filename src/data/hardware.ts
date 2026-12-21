/*
 * The boards that a maintainer tested on hardware, their stress test results
 * and the serial log excerpt of the WT32-SC01 Plus (decision record 0029).
 * The board profiles supply the overview and the reference table.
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
  storage: "3.88 MiB",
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

/** Features of the default firmware, independent of the release in the flasher. */
export const BOARD_FEATURES: Record<
  string,
  { graphicalShell: boolean; webAssembly: boolean; wifi: boolean }
> = {
  "wt32-sc01": { graphicalShell: true, webAssembly: true, wifi: false },
  "wt32-sc01-plus": { graphicalShell: true, webAssembly: true, wifi: true },
  "nano-33-ble": { graphicalShell: false, webAssembly: false, wifi: false },
  "esp32-generic": { graphicalShell: false, webAssembly: true, wifi: false },
  "esp32-s3-generic": { graphicalShell: false, webAssembly: true, wifi: true },
  "esp32-c3-generic": {
    graphicalShell: false,
    webAssembly: false,
    wifi: true,
  },
  "esp32-c6-generic": { graphicalShell: false, webAssembly: true, wifi: false },
  "esp32-p4-function-ev-board": {
    graphicalShell: false,
    webAssembly: false,
    wifi: false,
  },
  "raspberry-pi-pico-2-w": {
    graphicalShell: false,
    webAssembly: false,
    wifi: false,
  },
  "stm32f746g-discovery": {
    graphicalShell: false,
    webAssembly: false,
    wifi: false,
  },
};

/**
 * What a card of the hardware page (decision record 0039) says about a board.
 * The values come from the board READMEs of Platforms at commit `d4973f0e`
 * (the generic boards: `d469cc39`) and from Supported hardware. BOARD_FEATURES holds the features of the default
 * build. `status` distinguishes hardware boots, emulator runs and builds.
 * `comingSoon` lists features that the firmware does not drive yet.
 * Platforms issue 456 tracks the network of the Pico 2 W.
 * Issue 464 tracks the display of the STM32F746G-DISCO.
 * The ESP32-C6 generic board has no Wi-Fi because `drivers/espressif` has no
 * ESP32-C6 radio support yet. The generic boards (Platforms decision 0080)
 * keep their PSRAM unused by default.
 */
export interface BoardProfile {
  status: "Tested on hardware" | "Renode emulator" | "Build only";
  /** Processor cores and clock, when the sources state them. */
  core?: string;
  flash: string;
  memory?: string;
  /** How a person uses the board after boot. */
  console: string;
  extras: string[];
  comingSoon: string[];
}

export const BOARD_PROFILES: Record<string, BoardProfile> = {
  "wt32-sc01": {
    status: "Tested on hardware",
    flash: "4 MiB",
    memory: "8 MiB PSRAM, 4 MiB available to the firmware",
    console: "480 × 320 touch screen",
    extras: ["Command-line shell", "GPIO"],
    comingSoon: [],
  },
  "wt32-sc01-plus": {
    status: "Tested on hardware",
    flash: "16 MiB",
    memory: "2 MiB PSRAM",
    console: "480 × 320 touch screen",
    extras: ["microSD card", "Command-line shell", "GPIO"],
    comingSoon: [],
  },
  "nano-33-ble": {
    status: "Tested on hardware",
    flash: "1 MiB",
    memory: `${NANO_33_BLE.ram} RAM`,
    console: "USB console",
    extras: ["Command-line shell", "GPIO"],
    comingSoon: [],
  },
  "esp32-generic": {
    status: "Build only",
    flash: "4 MiB",
    memory: "Internal RAM only, PSRAM unused",
    console: "UART0 through the USB-to-UART bridge",
    extras: ["Command-line shell", "Package installer"],
    comingSoon: [],
  },
  "esp32-s3-generic": {
    status: "Build only",
    flash: "4 MiB",
    memory: "Internal RAM only, PSRAM unused",
    console: "UART0 through the USB-to-UART bridge",
    extras: ["Command-line shell", "Package installer"],
    comingSoon: [],
  },
  "esp32-c3-generic": {
    status: "Build only",
    flash: "4 MiB",
    memory: "No PSRAM interface",
    console: "UART0 through the USB-to-UART bridge",
    extras: ["Command-line shell"],
    comingSoon: [],
  },
  "esp32-c6-generic": {
    status: "Build only",
    flash: "4 MiB",
    memory: "No PSRAM interface",
    console: "UART0 through the USB-to-UART bridge",
    extras: ["Command-line shell", "Package installer"],
    comingSoon: ["Wi-Fi"],
  },
  "esp32-p4-function-ev-board": {
    status: "Build only",
    flash: "16 MiB",
    memory: "32 MiB PSRAM",
    console: "UART0",
    extras: ["Command-line shell"],
    comingSoon: [],
  },
  "raspberry-pi-pico-2-w": {
    status: "Build only",
    core: "2 × Cortex-M33, 150 MHz",
    flash: "4 MiB",
    memory: "520 KiB SRAM",
    console: "USB console",
    extras: ["Command-line shell"],
    comingSoon: ["Wi-Fi"],
  },
  "stm32f746g-discovery": {
    status: "Renode emulator",
    core: "Cortex-M7, 216 MHz",
    flash: "1 MiB, 16 MiB QSPI",
    memory: "320 KiB SRAM, 8 MiB SDRAM",
    console: "ST-LINK virtual serial port",
    extras: ["Command-line shell"],
    comingSoon: ["Display"],
  },
};

/** The features of the default build of a board, as the names of the hardware page. */
export function boardFeatureNames(identifier: string): string[] {
  const features = BOARD_FEATURES[identifier];
  return [
    features.graphicalShell && "Graphical shell",
    features.webAssembly && "WebAssembly applications",
    features.wifi && "Wi-Fi",
    ...BOARD_PROFILES[identifier].extras,
  ].filter((name): name is string => Boolean(name));
}
