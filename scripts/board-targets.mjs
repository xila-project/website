// The boards of the site, in the order of a Rust target triple:
// architecture, chip, board. This is the one list of boards of the website.
//
// Platforms is the source of every value. `rustTarget` is the target that
// Platforms builds the board with: the `target=` line of the board in
// tools/dev/build_espressif_image.sh or in the `image.sh` of its board
// directory, or the `--target` option of the
// `cargo build -p <package>` command in mise.toml. `chip` is the chip name
// of the board manifests and of the board manager. A board has `release` when the
// development release workflow of Platforms
// (.github/workflows/development-release.yml) publishes its files. A board
// without release files has `instructions`: the Platforms file with the steps
// to build and flash it. A board that the command-line guide of this site does
// not cover also has `buildSteps`: the section of that file with its build and
// flash steps, as a path with a fragment. The hardware page links the section
// instead of the guide. A board with `awaitingRelease` is in the release
// matrix of Platforms, but the pinned tag was published before that matrix
// entry. It has no `release` settings until a pinned tag holds its files,
// because the board manager installs every board with `release`.
// A board with `manager: false` stays out of the board manager until a person
// has tested it (Platforms decision 0114). The hardware page still lists it.
// A board with `generic` is a headless image for any development board of its
// chip.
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
        release: true,
      },
      {
        identifier: "esp32-2432s028r",
        name: "ESP32-2432S028R",
        package: "xila-board-esp32-2432s028r",
        reference: true,
        manager: false,
        instructions: "examples/boards/esp32-2432s028r/README.md",
        buildSteps: "examples/boards/esp32-2432s028r/README.md#build-and-flash",
      },
      {
        identifier: "esp32-generic",
        name: "ESP32 generic board",
        package: "xila-board-esp32-generic",
        reference: true,
        generic: true,
        release: true,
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
        release: true,
      },
      {
        identifier: "esp32-s3-generic",
        name: "ESP32-S3 generic board",
        package: "xila-board-esp32-s3-generic",
        reference: true,
        generic: true,
        release: true,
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
        release: true,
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
        release: true,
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
        release: true,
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
