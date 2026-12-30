# 0033. Select the flasher target by architecture, chip and board

- Status: Accepted, with the picker superseded by 0045, the rule about generic boards superseded by 0046 the order of the connected board superseded by 0052 and the flasher page superseded by 0073
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/289)
- Crates: none
- Review trigger: Platforms publishes release files for a board without a physical board crate, a chip gets more than about five boards, or the tree no longer fits the side panel at 960 pixels

## Context

The board flasher of record 0019 shows one tab for each board with release files: Arduino Nano 33 BLE, WT32-SC01 and WT32-SC01 Plus. The maintainer asked for a page that reads as a device management tool, with a selection in levels: first the processor, then the board.

A flat list of three tabs hides the structure of the targets. Platforms builds seven physical boards on three architectures of Rust targets, but publishes release files for three of them. A visitor with an ESP32-C3 board does not see that Platforms supports it, or that the release has no files for it.

On 20 December 2026, Platforms `main` (`6493f88`) has these physical boards. The Rust target of each comes from `tools/dev/build_espressif_image.sh` for the Espressif boards and from the `cargo build --target` commands of `mise.toml` for the Arm boards. The release column comes from `.github/workflows/development-release.yml`.

| Architecture | Chip      | Rust target                     | Board                       | Release files |
| ------------ | --------- | ------------------------------- | --------------------------- | ------------- |
| Xtensa       | ESP32     | `xtensa-esp32-none-elf`         | WT32-SC01                   | Yes           |
| Xtensa       | ESP32-S3  | `xtensa-esp32s3-none-elf`       | WT32-SC01 Plus              | Yes           |
| RISC-V       | ESP32-C3  | `riscv32imc-unknown-none-elf`   | ESP32-C3-DevKitM-1          | No            |
| RISC-V       | ESP32-P4  | `riscv32imafc-unknown-none-elf` | ESP32-P4X-Function-EV-Board | No            |
| Arm          | nRF52840  | `thumbv7em-none-eabihf`         | Arduino Nano 33 BLE         | Yes           |
| Arm          | RP2350    | `thumbv8m.main-none-eabihf`     | Raspberry Pi Pico 2 W       | No            |
| Arm          | STM32F746 | `thumbv7em-none-eabihf`         | STM32F746G-DISCO            | No            |

## Decision

Select the target in the order of a Rust target triple: architecture, then chip, then board.

- **One list.** `scripts/board-targets.mjs` holds the architectures, the chips with their Rust target and their chip name, and the boards with their release settings. `scripts/board-release.mjs` takes the boards with release files from it, so the website has one list of boards. The architecture of a chip comes from the first part of its Rust target, not from a second field.
- **Checked against Platforms.** A test compares the list with a Platforms checkout in both directions. Each Rust target, chip and release setting of the list must be in Platforms. Each board directory of `examples/boards`, except the QEMU boards, must be in the list, and each board of the release matrix must have release settings. CI provides the checkout, so a new board, a new release or a changed Rust target in Platforms fails the website check until the list follows it.
- **Tool layout.** The flasher is one frame. A side panel holds the tree: each architecture, its chips with their Rust target, and the boards of each chip. The main area holds, from top to bottom, the connected board, the panel of the selected target and the log. The panel shows the board name, its architecture, chip, Rust target and, for the tested boards, the facts of record 0029, then the Install and Update firmware options. The release tag and the digest check are at the bottom of the frame.
- **Connected board.** A status line with a state light shows the state: not connected, connected, the stage of the flash, waiting for the bootloader port, done or error. The status line changes only with the stage, so a screen reader does not announce each percentage. The progress bar shows the percentage. Under the status line are the port, the chip that the flasher reported after its last action, and the "Connect a board" button. The tree and the actions are disabled while the flasher writes, and the page asks for a confirmation before it closes. An unplugged board is no longer shown as connected.
- **Explicit actions.** "Connect a board" only selects a port. Only a click on Install or Update firmware starts an action. Install then asks for a confirmation in the page, under its button: "Erase and install" or "Cancel". Update firmware starts on its click, because it keeps the accounts and files. Without a held port, the action opens the port chooser after the confirmation. A new port, a disconnect or a change of target closes the confirmation, so "Erase and install" runs only on the port and the target that the visitor saw when it opened.
- **Log.** A dark list under the panel keeps every step, message, error and next step of the session, so the visitor can read what happened after a failure.
- **Chip check by USB identity.** The manifests list the USB vendor and product numbers of each board. When a port is connected, the chips of the boards with that identity get the label "USB match": the identity matches, but the chip is known only after the flasher connects. If the identity belongs to a board of another chip, a warning names both boards and chips, a button selects the other target, and the actions stay disabled until the selection matches. Some identities belong to several chips. `303a:1001` is the built-in USB Serial/JTAG port of Espressif chips, among them the ESP32-S3, ESP32-C3 and ESP32-P4. `1209:0001` is the pid.codes test identity that the USB console of the Xila firmware uses on the Arduino Nano 33 BLE (nRF52840), the Raspberry Pi Pico 2 W (RP2350) and the WT32-SC01 Plus builds with the `usb-serial` feature (ESP32-S3). Such an identity names no board and gets no label. It blocks the actions only when the chip of the selected target cannot show it, and the warning then offers no other target. A port without a known identity, such as a USB to serial bridge of another vendor, gets no warning: nanoflash checks the chip during the flash and reports `wrong-chip`.
- **Own buttons.** The page uses its own Install and Update firmware buttons and calls `prepare()` and `flash()` of nanoflash, instead of `<nanoflash-button>`. The port chooser opens in the click of the button, as Web Serial requires. If the board restarts in its bootloader as another USB device (the Arduino Nano 33 BLE), the button "Select the board in bootloader mode" asks for that port and runs the action again. This step belongs to the board and the action that started it. A change of target cancels it. A chip mismatch disables it. A target without files never shows it.
- **Decisions without the page.** `scripts/board-flasher-controller.mjs` takes these decisions without the page. Tests drive it with a mocked serial port and a mocked nanoflash. `FlasherDevice.astro` binds it to the page.
- **Targets without release files stay in the tree.** They have the label "Not in this release". Their panel shows the facts and links to the build and flash steps of the board in Platforms, which the list names for each such board. They have no actions.
- **Radio buttons.** The tree is one group of radio buttons, so the keyboard moves through the targets with the arrow keys and the choice works as a form control. The square mark of record 0019 stays and is filled for the selected target.
- **Narrow screens.** Below 960 pixels, the tree folds into a disclosure element above the panel. Its summary names the selected target as `Architecture / Chip / Board`. A choice with the pointer folds the tree again. A choice with the arrow keys keeps it open, so the focus stays visible.
- **Links and the guide.** A fragment such as `#wt32-sc01-plus` selects its target. The choice is stored under the key of the board tabs of the installation guide, so a board chosen in the guide is preselected on the flasher when it has release files.
- **The QEMU boards are not targets.** Platforms builds ESP32-S3, ESP32-C3 and ESP32-C6 boards for QEMU. They are emulator targets, not boards to flash, so the tree leaves them out. No chip family gets an invented "generic board": a chip shows only the boards that Platforms builds. [Record 0046](0046-offer-generic-boards-for-each-espressif-chip.md) supersedes this rule: Platforms now builds a generic board for each Espressif chip.

Record 0015 stays in force for the release files: the build copies the pinned files, and the flasher checks their digests before it writes. This record replaces two details of 0015: the `<nanoflash-button>` element and the moment when nanoflash loads. In 0015, each `<nanoflash-button>` held its own port and loaded its manifest and protocol module when its slot became visible. Now the page uses its own buttons, imports nanoflash and reads the manifest at the first Install or Update firmware action, so a visitor who only reads or only connects a board downloads no nanoflash code. The page names no nanoflash or WebAssembly file in a script tag.

## Impact on the design priorities

- RAM, flash memory and CPU time of the board: the flasher writes the same images.
- Page weight: the tree and the panels are HTML and CSS. The selection script is inline and smaller than 2 KiB. The flasher script is 13.2 KB of JavaScript (5.0 KB gzip) and a shared helper of 1.8 KB (0.9 KB gzip), measured on 20 December 2026. Record 0015 loaded 15.6 KB (6.1 KB gzip) of nanoflash on page load. The first action then loads nanoflash (9.4 KB, 3.9 KB gzip) and the protocol module of the selected board, as before. The page stays inside the budget of record 0032.
- Security and stability: the Install caution stays next to the Install button, and Install needs a confirmation. A pending bootloader step cannot run on another board. The flasher uses the same manifests and digest checks.
- Maintainability: one list of boards for the release staging and the page. The test against Platforms replaces a manual review of the Rust targets.

## Alternatives that were rejected

- **Restyle the tabs.** The smallest change, but the page keeps a flat list and does not show the chips or the targets without release files.
- **Two levels, chip then board.** The maintainer asked first for processor then board. The Rust target triple already names the architecture, and the architecture groups the chips that share a toolchain, so the tree shows three levels.
- **Separate select elements for each level.** Three dependent select elements hide the targets of the other chips. A tree shows the whole structure at once.
- **A wizard of separate screens.** More clicks, and the visitor loses the overview of the targets.
- **Hide the targets without release files.** The visitor then cannot see that Platforms supports a board and has steps to build and flash it.
- **Type the Rust targets in the page.** A list without a check against Platforms becomes wrong without notice.
- **Keep `<nanoflash-button>`.** Each button holds its own port and state, so the page cannot show one connected board, one log or a chip check before the action.
- **Confirm with the browser dialog.** `confirm()` blocks the page and cannot be styled or placed next to the button. A confirmation in the page keeps the focus and the text next to the Install option, and its button is a new user action for the port chooser.
- **Take the board from any USB identity.** A shared identity, such as the USB Serial/JTAG port of Espressif chips or the USB console identity of the Xila firmware, would name a board that is not connected and block a correct target.
- **Detect the chip with `detect()` of nanoflash before the flash.** `detect()` resets the board when it finishes. A board with a USB-Serial-JTAG interface or a SAM-BA bootloader then gets another port, so a detection followed by a flash on the same port is not reliable. The USB identity of the manifests gives the check without a connection, and nanoflash still checks the chip during the flash.

## Consequences

- When Platforms adds a board, a release or a Rust target, the website check fails until `scripts/board-targets.mjs` follows it.
- The installation guide keeps its board tabs. The flasher reads their stored choice but has no tabs of its own.
- The page follows the result and error types of nanoflash 0.3 itself (`FlashReport`, the error kinds and the progress stages). A new major version of nanoflash needs a check of `scripts/board-flasher.mjs` and `scripts/board-flasher-controller.mjs`.
- The bootloader path of the Arduino Nano 33 BLE and the flash itself were not tested on hardware for this change. A mocked port tested the confirmation, the bootloader step, the chip check, the lazy loading and the error path.

## References

- [0015. Flash boards from release files that the build copies](0015-flash-boards-from-copied-release-files.md)
- [0019. Give the board flasher its own page](0019-board-flasher-page.md)
- [0029. Publish the hardware test record from one data file](0029-publish-the-hardware-test-record-from-one-data-file.md)
