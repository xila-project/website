# 0046. Offer a generic board for each Espressif chip in the flasher

- Status: Accepted, with the flasher parts superseded by 0073
- Date: 2026-12-21
- Source: Recorded (https://github.com/xila-project/platforms/issues/448)
- Crates: none
- Review trigger: A generic board gets a USB identity or a display, the release files of the generic boards are pinned, or a chip needs more than one generic board

## Context

[Record 0033](0033-select-the-flasher-target-by-architecture-chip-and-board.md) lists only the boards that Platforms builds. It says that no chip family gets an invented "generic board". Most people who want to try Xila have a plain development board with an ESP32, ESP32-S3, ESP32-C3 or ESP32-C6 chip and a serial console. Such a person finds no entry for the board.

On 2026-12-21, Platforms merged pull request 601 (commit `d469cc39`). Platforms now builds one headless image for each of these chips: `esp32-generic`, `esp32-s3-generic`, `esp32-c3-generic` and `esp32-c6-generic` (Platforms decision 0080). The image needs no board wiring. It uses UART0 as console. The ESP32-C3 image replaces the board crate `esp32-c3-devkitm-1`, which had the same image.

## Decision

The target list shows each generic board under its chip.

- **Generic boards are boards.** The Platforms crate of a generic board is a physical board crate, so the list holds it. The rule "no chip family gets an invented generic board" of record 0033 no longer applies. The rule stays for any board that Platforms does not build.
- **Names.** The list names them "ESP32 generic board", "ESP32-S3 generic board", "ESP32-C3 generic board" and "ESP32-C6 generic board". The renamed ESP32-C3 entry replaces "ESP32-C3-DevKitM-1". The list adds the chip ESP32-C6 (`riscv32imac-unknown-none-elf`) under RISC-V.
- **Coming soon until a release holds the files.** A generic board has `awaitingRelease` and no `release` settings. The release matrix of Platforms names the board, but the pinned tag is older than the matrix entry. The build stages the files of every board with `release` settings and checks them against the pin, so release settings before the pin would fail the build. The picker shows the board with the tag "Coming soon", as record 0045 describes. The picker does not select it and it has no panel. The card on the hardware page and the installation guide link to the build and flash steps of Platforms.
- **Test against the matrix.** The test that compares the list with the release matrix of Platforms accepts a matrix board with release settings or with `awaitingRelease`. It still requires every board with either setting to be in the matrix. A board cannot have both.
- **Release step.** When a development release publishes the files, the pin of `src/data/board-release.json` moves to the new tag with the digests of the new manifests. In the same change each generic board replaces `awaitingRelease: true` by `release: { bootloader: true }`. Platforms publishes the bootloader of these boards. The manifests of the generic boards list no USB identity and use the `espressif-classic` reset, so the flasher takes no board from the port of the UART bridge.
- **One drawing.** The four boards share one plain drawing of a development module. The repositories hold no photograph of such a board.
- **Shared USB identity.** The ESP32-C6 has the built-in USB Serial/JTAG port, so `303a:1001` lists the ESP32-C6 among the chips that can show it.

## Impact on the design priorities

- RAM, flash memory and CPU time of the board: none. The website writes the images that Platforms builds.
- Page weight: the list has four more entries and one more chip. The page stays inside the budget of record 0032.
- Security and stability: the flasher offers no file before a pinned release holds its files. The digest check of record 0015 applies to the new boards after the pin moves.
- Maintainability: the list stays the one list of boards. The test against Platforms still fails when a board or a matrix entry is missing.

## Alternatives that were rejected

- **Give the generic boards release settings now.** The build would try to stage files that no pinned tag holds, and it would fail.
- **Wait for the release before the list names the boards.** The website check fails as soon as Platforms adds the boards to its release matrix, because the test requires each board of `examples/boards` and of the matrix in the list.
- **Keep the name of the ESP32-C3-DevKitM-1.** The image runs on every ESP32-C3 board with a serial console, so a board name would suggest that other boards are not supported.
- **One drawing for each chip.** The modules look the same from above, so four drawings would add weight and no information.

## Consequences

- Platforms pull request 601 is merged. The website check against Platforms `main` fails until the list holds the generic boards of `examples/boards` and of the release matrix.
- No generic image has run on a board. The hardware page says so.
- A person with a generic board follows the command-line steps until a release holds the files.

## References

- [0033. Select the flasher target by architecture, chip and board](0033-select-the-flasher-target-by-architecture-chip-and-board.md)
- [0045. Pick the flasher board with a searchable combobox](0045-pick-the-flasher-board-with-a-searchable-combobox.md)
- [Platforms issue 448](https://github.com/xila-project/platforms/issues/448)
- [Platforms pull request 601](https://github.com/xila-project/platforms/pull/601)

## Update on 22 December 2026

The development release `development-2026-12-22-55a8ca2d63` (Platforms commit `55a8ca2d`) holds the files of the four generic boards. The pin moved to it, and each generic board has `release` settings. The flasher offers them.

- `generic: true` in `scripts/board-targets.mjs` marks the four boards. Their panel says to connect the UART port, gives the 4 MiB minimum and keeps the "Board test coming soon" tag. No generic image has run on a board.
- Their panel links the generic section of the installation guide, which has one troubleshooting table for all four.
- `awaitingRelease` stays for the next board that the release matrix gets before the pin moves. No board has it now.
- The release files were checked without hardware. nanoflash 0.2.0 wrote each manifest to a simulated ROM loader of its chip. The bootloader landed at `0x1000` on the ESP32 and at `0x0` on the ESP32-S3, ESP32-C3 and ESP32-C6. The partition table landed at `0x8000` and the firmware at `0x10000`. A flash of 2 MiB and a chip of another family were refused before the first erase.
