// The targets of the board flasher, in the order of a Rust target triple:
// architecture, chip, board. This is the one list of boards of the website.
// scripts/board-release.mjs takes the boards with release files from it, and
// the board flasher page shows the whole tree.
//
// Platforms is the source of every value. `rustTarget` is the target that
// Platforms builds the board with: the `target=` line of the board in
// tools/dev/build_espressif_image.sh or in the `image.sh` of its board
// directory, or the `--target` option of the
// `cargo build -p <package>` command in mise.toml. `chip` is the chip name
// of the board manifests and of nanoflash. A board has `release` when the
// development release workflow of Platforms
// (.github/workflows/development-release.yml) publishes its files. A board
// without release files has `instructions`: the Platforms file with the steps
// to build and flash it. A board that the command-line guide of this site does
// not cover also has `buildSteps`: the section of that file with its build and
// flash steps, as a path with a fragment. The hardware page links the section
// instead of the guide. A board with `awaitingRelease` is in the release
// matrix of Platforms, but the pinned tag was published before that matrix
// entry. It has no `release` settings until a pinned tag holds its files,
// because the build stages the files of every board with `release`.
// A board with `flasher: false` stays out of the board flasher until a person
// has tested it (Platforms decision 0114). The hardware page still lists it.
// A board with `generic` is a headless image for any development board of its
// chip. The flasher gives its own connection and first boot text to it.
// The flasher selects the board with `recommended` first (decision record
// 0053).
// tests/board-targets.test.mjs compares this list with a Platforms checkout
// in both directions: each value here must be in Platforms, and each board
// directory of examples/boards and each board of the release matrix must be
// here. CI provides the checkout, so the check blocks.
//
// The QEMU boards of Platforms are emulator targets, not boards to flash, so
// the list leaves them out.

export const ARCHITECTURES = [
  { identifier: "xtensa", name: "Xtensa" },
  { identifier: "riscv", name: "RISC-V" },
  { identifier: "arm", name: "Arm" },
];

export const CHIPS = [
  {
    identifier: "esp32",
    name: "ESP32",
    rustTarget: "xtensa-esp32-none-elf",
    source: "tools/dev/build_espressif_image.sh",
    boards: [
      {
        identifier: "wt32-sc01",
        name: "WT32-SC01",
        package: "xila-board-wt32-sc01",
        release: { bootloader: true },
      },
      {
        identifier: "esp32-2432s028r",
        name: "ESP32-2432S028R",
        package: "xila-board-esp32-2432s028r",
        reference: true,
        flasher: false,
        instructions: "examples/boards/esp32-2432s028r/README.md",
        buildSteps: "examples/boards/esp32-2432s028r/README.md#build-and-flash",
      },
      {
        identifier: "esp32-generic",
        name: "ESP32 generic board",
        package: "xila-board-esp32-generic",
        reference: true,
        generic: true,
        release: { bootloader: true },
      },
    ],
  },
  {
    identifier: "esp32-s3",
    name: "ESP32-S3",
    rustTarget: "xtensa-esp32s3-none-elf",
    source: "tools/dev/build_espressif_image.sh",
    boards: [
      {
        identifier: "wt32-sc01-plus",
        name: "WT32-SC01 Plus",
        package: "xila-board-wt32-sc01-plus",
        recommended: true,
        release: { bootloader: true },
      },
      {
        identifier: "esp32-s3-generic",
        name: "ESP32-S3 generic board",
        package: "xila-board-esp32-s3-generic",
        reference: true,
        generic: true,
        release: { bootloader: true },
      },
    ],
  },
  {
    identifier: "esp32-c3",
    name: "ESP32-C3",
    rustTarget: "riscv32imc-unknown-none-elf",
    source: "tools/dev/build_espressif_image.sh",
    boards: [
      {
        identifier: "esp32-c3-generic",
        name: "ESP32-C3 generic board",
        package: "xila-board-esp32-c3-generic",
        reference: true,
        generic: true,
        release: { bootloader: true },
      },
    ],
  },
  {
    identifier: "esp32-c6",
    name: "ESP32-C6",
    rustTarget: "riscv32imac-unknown-none-elf",
    source: "tools/dev/build_espressif_image.sh",
    boards: [
      {
        identifier: "esp32-c6-generic",
        name: "ESP32-C6 generic board",
        package: "xila-board-esp32-c6-generic",
        reference: true,
        generic: true,
        release: { bootloader: true },
      },
    ],
  },
  {
    identifier: "esp32-p4",
    name: "ESP32-P4",
    rustTarget: "riscv32imafc-unknown-none-elf",
    source: "tools/dev/build_espressif_image.sh",
    boards: [
      {
        identifier: "esp32-p4-function-ev-board",
        name: "ESP32-P4X-Function-EV-Board",
        package: "xila-board-esp32-p4-function-ev-board",
        reference: true,
        instructions: "examples/boards/README.md",
        buildSteps:
          "examples/boards/README.md#build-and-flash-the-esp32-p4-firmware",
      },
    ],
  },
  {
    identifier: "nrf52840",
    name: "nRF52840",
    rustTarget: "thumbv7em-none-eabihf",
    source: "mise.toml",
    boards: [
      {
        identifier: "nano-33-ble",
        name: "Arduino Nano 33 BLE",
        package: "xila-nano-33-ble-example",
        release: { bootloader: false },
      },
    ],
  },
  {
    identifier: "rp2350",
    name: "RP2350",
    rustTarget: "thumbv8m.main-none-eabihf",
    source: "mise.toml",
    boards: [
      {
        identifier: "raspberry-pi-pico-2-w",
        name: "Raspberry Pi Pico 2 W",
        package: "xila-board-raspberry-pi-pico-2-w",
        reference: true,
        instructions: "examples/boards/raspberry-pi-pico-2-w/README.md",
      },
    ],
  },
  {
    identifier: "stm32f746",
    name: "STM32F746",
    rustTarget: "thumbv7em-none-eabihf",
    source: "mise.toml",
    boards: [
      {
        identifier: "stm32f746g-discovery",
        name: "STM32F746G-DISCO",
        package: "xila-board-stm32f746g-discovery",
        reference: true,
        instructions: "examples/boards/stm32f746g-discovery/README.md",
      },
    ],
  },
];

// USB identities that several chips share. Such an identity does not name a
// board, so the flasher does not take the board or the chip from it.
// - 303a:1001 is the built-in USB Serial/JTAG port of Espressif chips, among
//   them the ESP32-S3, the ESP32-C3, the ESP32-C6 and the ESP32-P4. The
//   WT32-SC01 Plus uses this port.
// - 1209:0001 is the pid.codes test identity. The USB console of the Xila
//   firmware uses it (drivers/shared/src/serial_console/usb.rs in Platforms)
//   on the Arduino Nano 33 BLE, the Raspberry Pi Pico 2 W and the WT32-SC01
//   Plus builds with the usb-serial feature.
export const SHARED_USB_DEVICES = {
  "303a:1001": ["esp32-s3", "esp32-c3", "esp32-c6", "esp32-p4"],
  "1209:0001": ["nrf52840", "rp2350", "esp32-s3"],
};

/** The architecture of a Rust target triple, from its first component. */
export function architectureOfTarget(rustTarget) {
  const [first = ""] = rustTarget.split("-");
  if (first === "xtensa") return "xtensa";
  if (first.startsWith("riscv")) return "riscv";
  if (first.startsWith("thumb") || first.startsWith("arm")) return "arm";
  throw new Error(`no architecture for the Rust target "${rustTarget}"`);
}

/** Every board, with its chip and architecture. */
export function listBoards() {
  return CHIPS.flatMap((chip) =>
    chip.boards.map((board) => ({
      ...board,
      chip: chip.identifier,
      architecture: architectureOfTarget(chip.rustTarget),
    })),
  );
}

/** The board with this identifier, or undefined. */
export function findBoard(identifier) {
  return listBoards().find((board) => board.identifier === identifier);
}

/** The chip with this identifier, or undefined. */
export function findChip(identifier) {
  return CHIPS.find((chip) => chip.identifier === identifier);
}

/**
 * The tree of the flasher: architectures, then chips, then boards. A board
 * is available when the build staged its files. A chip or an architecture is
 * available when one of its boards is.
 */
export function targetTree(stagedBoards = []) {
  return ARCHITECTURES.map((architecture) => {
    const chips = CHIPS.filter(
      (chip) =>
        architectureOfTarget(chip.rustTarget) === architecture.identifier,
    ).map((chip) => {
      const boards = chip.boards.map((board) => ({
        identifier: board.identifier,
        name: board.name,
        reference: board.reference === true,
        available:
          board.release !== undefined &&
          stagedBoards.includes(board.identifier),
      }));
      return {
        identifier: chip.identifier,
        name: chip.name,
        rustTarget: chip.rustTarget,
        available: boards.some((board) => board.available),
        boards,
      };
    });
    return {
      ...architecture,
      available: chips.some((chip) => chip.available),
      chips,
    };
  });
}

/**
 * The board that the flasher selects first: the recommended board, else the
 * first available board of the tree, or undefined.
 */
export function defaultBoard(tree) {
  const available = tree
    .flatMap((architecture) =>
      architecture.chips.flatMap((chip) => chip.boards),
    )
    .filter((board) => board.available);
  const board =
    available.find(({ identifier }) => findBoard(identifier).recommended) ??
    available[0];
  return board?.identifier;
}

/** The `vendor:product` key of a USB identity, in hexadecimal. */
export function usbKey(vendor, product) {
  const hex = (value) => Number(value).toString(16).padStart(4, "0");
  return `${hex(vendor)}:${hex(product)}`;
}

/**
 * The USB devices of each board, from its manifests: the identities of the
 * application and of the bootloader, as `vendor:product` keys.
 */
export function devicesOfManifest(manifest) {
  const keys = new Set();
  for (const board of manifest?.board ?? [])
    for (const field of ["application-devices", "bootloader-devices"])
      for (const device of board[field] ?? [])
        if (device.vendor !== undefined && device.product !== undefined)
          keys.add(usbKey(device.vendor, device.product));
  return [...keys];
}

/**
 * The boards whose manifests list the USB device of a port. A port without
 * a USB identity, or a device that no manifest lists, gives an empty list:
 * the chip is then known only after nanoflash connects.
 */
export function boardsOfDevice(devicesByBoard, vendor, product) {
  if (vendor === undefined || product === undefined) return [];
  const key = usbKey(vendor, product);
  return Object.entries(devicesByBoard)
    .filter(([, keys]) => keys.includes(key))
    .map(([board]) => board);
}
