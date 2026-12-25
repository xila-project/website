/**
 * The guest memory limits and the watchdog settings of each target. The
 * reference pages and the datasheet of the home page read these values, so
 * that no value has two copies (decision record 0028).
 *
 * The values come from the code of Platforms and Applications. No board
 * measurement confirms them. Each link pins the revision of the line that it
 * shows. The values agree with the revision in LIMITS_CHECKED.
 */

export const LIMITS_CHECKED = {
  date: "2026-12-25",
  platforms: "f95c2dd",
};

/** Text, or a link as [text, address]. */
export type Segment = string | [string, string];

export interface GuestLimit {
  identifier: string;
  target: Segment[];
  linearMemoryKiB: number;
  moduleFileKiB: number;
  growthKiB: number;
  tableElements: number;
}

export interface Watchdog {
  /** Board identifiers of scripts/board-targets.mjs. */
  boards: string[];
  target: Segment[];
  enabledByDefault: boolean;
  timeout: string;
  /** With the default features. */
  afterPanic: string;
}

export const GUEST_LIMITS: GuestLimit[] = [
  {
    identifier: "wt32-sc01-plus",
    target: [
      [
        "WT32-SC01 Plus",
        "https://github.com/xila-project/platforms/blob/03902a5c870814968a6e3374603da3439f8dd8f7/examples/boards/wt32-sc01-plus/src/firmware.rs#L319-L328",
      ],
    ],
    linearMemoryKiB: 1280,
    moduleFileKiB: 512,
    growthKiB: 128,
    tableElements: 4096,
  },
  {
    identifier: "wt32-sc01",
    target: [
      [
        "WT32-SC01",
        "https://github.com/xila-project/platforms/blob/03902a5c870814968a6e3374603da3439f8dd8f7/examples/boards/wt32-sc01/src/firmware.rs#L199-L203",
      ],
    ],
    linearMemoryKiB: 512,
    moduleFileKiB: 512,
    growthKiB: 16,
    tableElements: 4096,
  },
  {
    identifier: "esp32-s3-generic",
    target: [
      [
        "ESP32-S3 generic board",
        "https://github.com/xila-project/platforms/blob/03902a5c870814968a6e3374603da3439f8dd8f7/examples/boards/esp32-s3-generic/src/firmware.rs#L114-L123",
      ],
      " with `psram`",
    ],
    linearMemoryKiB: 1280,
    moduleFileKiB: 512,
    growthKiB: 128,
    tableElements: 4096,
  },
  {
    identifier: "esp32-p4-function-ev-board",
    target: [
      [
        "ESP32-P4X-Function-EV-Board",
        "https://github.com/xila-project/platforms/blob/03902a5c870814968a6e3374603da3439f8dd8f7/examples/boards/esp32-p4-function-ev-board/src/firmware.rs#L88-L97",
      ],
      " with an engine feature",
    ],
    linearMemoryKiB: 4096,
    moduleFileKiB: 2048,
    growthKiB: 256,
    tableElements: 16384,
  },
  {
    identifier: "without-psram",
    target: [
      [
        "Espressif boards without registered PSRAM",
        "https://github.com/xila-project/platforms/blob/03902a5c870814968a6e3374603da3439f8dd8f7/firmware/espressif/src/board.rs#L110-L112",
      ],
      ": the default images of the ESP32, ESP32-S3 and ESP32-C6 generic boards, and ESP32-C6 in QEMU with an engine feature",
    ],
    linearMemoryKiB: 96,
    moduleFileKiB: 64,
    growthKiB: 16,
    tableElements: 1024,
  },
  {
    identifier: "esp32-s3-qemu",
    target: [
      [
        "ESP32-S3 in QEMU",
        "https://github.com/xila-project/platforms/blob/03902a5c870814968a6e3374603da3439f8dd8f7/examples/boards/esp32-s3-qemu/src/firmware.rs#L95-L100",
      ],
    ],
    linearMemoryKiB: 128,
    moduleFileKiB: 64,
    growthKiB: 64,
    tableElements: 1024,
  },
  {
    identifier: "native",
    target: [
      [
        "Native Linux and browser",
        "https://github.com/xila-project/applications/blob/de37b837e02e553e89d04c08cac70c7ee7114a08/executables/wasm/src/host/limits.rs#L12-L19",
      ],
    ],
    linearMemoryKiB: 16384,
    moduleFileKiB: 4096,
    growthKiB: 64,
    tableElements: 65536,
  },
];

export const WATCHDOGS: Watchdog[] = [
  {
    boards: ["wt32-sc01"],
    target: [
      [
        "WT32-SC01",
        "https://github.com/xila-project/platforms/blob/fa8f2d96ef066452b5d7e6250696b742e7485550/examples/boards/wt32-sc01/src/firmware.rs#L224-L231",
      ],
    ],
    enabledByDefault: true,
    timeout: "30 s, or 60 s with `wifi`",
    afterPanic:
      "Prints the message, freezes the screen for 5 s, then restarts by software",
  },
  {
    boards: ["wt32-sc01-plus"],
    target: [
      [
        "WT32-SC01 Plus",
        "https://github.com/xila-project/platforms/blob/fa8f2d96ef066452b5d7e6250696b742e7485550/examples/boards/wt32-sc01-plus/src/firmware.rs#L359-L364",
      ],
    ],
    enabledByDefault: true,
    timeout: "60 s",
    afterPanic:
      "Prints the message, freezes the screen for 5 s, then restarts by software",
  },
  {
    boards: ["esp32-generic"],
    target: [
      [
        "ESP32 generic board",
        "https://github.com/xila-project/platforms/blob/fa8f2d96ef066452b5d7e6250696b742e7485550/examples/boards/esp32-generic/src/firmware.rs#L114-L121",
      ],
    ],
    enabledByDefault: true,
    timeout: "30 s, or 60 s with `wifi`",
    afterPanic: "Prints the message, waits 5 s, then restarts by software",
  },
  {
    boards: ["esp32-s3-generic", "esp32-c3-generic", "esp32-c6-generic"],
    target: [
      [
        "ESP32-S3",
        "https://github.com/xila-project/platforms/blob/fa8f2d96ef066452b5d7e6250696b742e7485550/examples/boards/esp32-s3-generic/src/firmware.rs#L134-L139",
      ],
      ", ",
      [
        "ESP32-C3",
        "https://github.com/xila-project/platforms/blob/fa8f2d96ef066452b5d7e6250696b742e7485550/examples/boards/esp32-c3-generic/src/firmware.rs#L73-L78",
      ],
      " and ",
      [
        "ESP32-C6",
        "https://github.com/xila-project/platforms/blob/fa8f2d96ef066452b5d7e6250696b742e7485550/examples/boards/esp32-c6-generic/src/firmware.rs#L78-L83",
      ],
      " generic boards",
    ],
    enabledByDefault: true,
    timeout: "60 s",
    afterPanic: "Prints the message, waits 5 s, then restarts by software",
  },
  {
    boards: ["esp32-p4-function-ev-board"],
    target: [
      [
        "ESP32-P4X-Function-EV-Board",
        "https://github.com/xila-project/platforms/blob/fa8f2d96ef066452b5d7e6250696b742e7485550/examples/boards/esp32-p4-function-ev-board/src/firmware.rs#L119-L132",
      ],
    ],
    enabledByDefault: false,
    timeout: "30 s",
    afterPanic: "Prints the message, waits 5 s, then restarts by software",
  },
  {
    boards: ["nano-33-ble"],
    target: [
      [
        "Arduino Nano 33 BLE",
        "https://github.com/xila-project/platforms/blob/fa8f2d96ef066452b5d7e6250696b742e7485550/examples/nano_33_ble/src/board.rs#L215-L226",
      ],
    ],
    enabledByDefault: false,
    timeout: "30 s",
    afterPanic:
      "Immediate reset. After three crashes in a row, the board enters its bootloader.",
  },
  {
    boards: ["raspberry-pi-pico-2-w"],
    target: [
      [
        "Raspberry Pi Pico 2 W",
        "https://github.com/xila-project/platforms/blob/fa8f2d96ef066452b5d7e6250696b742e7485550/examples/boards/raspberry-pi-pico-2-w/src/board.rs#L117-L128",
      ],
    ],
    enabledByDefault: false,
    timeout: "8 s",
    afterPanic:
      "Immediate reset. After three crashes in a row, the board enters its USB boot mode.",
  },
  {
    boards: ["stm32f746g-discovery"],
    target: [
      [
        "STM32F746G-DISCO",
        "https://github.com/xila-project/platforms/blob/fa8f2d96ef066452b5d7e6250696b742e7485550/examples/boards/stm32f746g-discovery/src/board.rs#L334-L361",
      ],
    ],
    enabledByDefault: false,
    timeout: "30 s",
    afterPanic: "Prints the message, then resets",
  },
];

export const formatKiB = (value: number) =>
  value >= 2048 && value % 1024 === 0
    ? `${(value / 1024).toLocaleString("en-US")} MiB`
    : `${value.toLocaleString("en-US")} KiB`;
