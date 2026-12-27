# 0039. Build the hardware overview from flasher targets

- Status: Accepted. 0059 changes the first screen, the legend and the board rows. 0064 changes the marks and adds the parts. 0069 supersedes the separate `/hardware/` page and moves the overview into `/reference/supported-hardware/`.
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/311)
- Crates: none
- Review trigger: Platforms publishes a machine-readable list of board features, a board gets a photograph that the project can publish, or a board with browser flashing changes its test status

## Context

A device maker needs to find a processor, compare boards and try the firmware. The reference page Supported hardware gives exact values and test results in tables. The board flasher groups the boards by architecture and chip, but it shows no board features.

## Decision

The page `/hardware/` presents the hardware as a showcase. It has four parts:

- a map of the architectures and chips, taken from the target list of [record 0033](0033-select-the-flasher-target-by-architecture-chip-and-board.md), with the Rust target of each chip;
- a card for each board with a drawing, the chip, the specifications and the features of the default firmware build;
- the steps from a board to a login prompt in the browser;
- the targets that need no board: the browser, native Linux and QEMU.

A card offers browser flashing only when the build staged the release files of the board, as the flasher does. Other cards show the tag "Browser flashing coming soon" and link to the build steps: the Platforms file of the board, or the command-line install guide of this site for a board whose release files are not staged. A board that no maintainer booted shows the tag "Board test coming soon". A feature that the board hardware has and the firmware does not drive yet shows the tag "coming soon". The tags state facts of the Platforms issues 455, 456, 464 and 545. Issue 147, the boot of the ESP32-P4X, is closed as completed without a check on the board, so the tag "Board test coming soon" follows the row "Not tested" of the [reference page](../../src/content/docs/reference/supported-hardware.mdx) and not the issue. No account can sign in on a fresh ESP32-P4X board, so its card shows "Login coming soon" and does not claim the command-line shell. Limits and test results stay on the reference page. The page names no single board in its claims.

The values of a card come from `src/data/hardware.ts`. The features of the default builds are checked against the board manifests of Platforms at `d4973f0e`. The memory and clock of the boards without a test are checked against their READMEs. The tested boards follow the hardware test record of [record 0029](0029-publish-the-hardware-test-record-from-one-data-file.md).

The repositories hold no photograph of a board that the project can publish. The only photograph, of the Arduino Nano 33 BLE, is a small product photograph under a share-alike licence. The page uses original top views drawn as inline SVG, one for each board, so that the cards share one style. A new board needs a drawing.

The four touch boards of Platforms issue 549 are proposals and do not appear on the page.

## Impact on the design priorities

The page changes no device code and no storage. The build renders HTML and SVG. The page loads no extra script and requests no device access. The cards move on hover only when the visitor allows motion. The page stays below the page weight budget of [record 0032](0032-limit-the-page-weight-to-256-kibibytes.md).

## Alternatives that were rejected

- Add illustrations to the reference tables. Illustrations make the comparison across rows harder.
- Maintain a second board list. It can disagree with the flasher about the chip, architecture or release files.
- Use generated photographs. They show a board that does not exist.
- Show every board as an equal card. A board that a maintainer tested would look the same as a board that only builds.

## Consequences

A new board needs a drawing and a check of its default firmware features. A new release changes the available actions when the site builds. The page shows no count of boards that are ready to flash, because that count depends on the staged release and says little about the hardware. The header menu, the mobile menu and the footer have the link "Hardware".

## Update on 21 December 2026

The home page also reads the chip list from the flasher targets.
The overview and Supported hardware read the boot status, flash and memory from the same board profiles.
This replaces the duplicated board specifications in record 0029.
Separate QEMU targets stay in the reference because they have no board to flash.
The default ESP32-P4 firmware now reserves ADC1 for entropy.
Only the optional analog input disables first-account creation ([Platforms decision 0067](https://github.com/xila-project/platforms/blob/main/documentation/decisions/0067-esp32-p4-entropy.md)).
The overview shows the command-line shell for this build.
See [issue 248](https://github.com/xila-project/website/issues/248).

## Update on 21 December 2026, second review

The first screen shows the range of configurations, from a serial console to a shared touch panel, instead of counts of chips, boards and tested boards.
Counts make the platform look small, and the test record stays on the reference page.
Every card without a boot on hardware shows "Board test coming soon", also when continuous integration boots the board in an emulator.
The reference page keeps the emulator result.
A development build keeps the action "Flash in the browser" and adds the tag "Development build".

## Update on 21 December 2026, board capabilities

A visitor who owns or considers a board must see what the board does today and check the evidence ([issue 347](https://github.com/xila-project/website/issues/347)).
This update replaces two choices of the second review: the status "Board test coming soon" and the tag "Development build".

- A card lists the capabilities that the default firmware build includes, with the serial console and shell first. `BOARD_FEATURES` in `src/data/hardware.ts` now also holds the offline package installer (`package-installer`), the neural network device (`neural-network`) and audio playback (`speaker`). `tests/board-targets.test.mjs` reads every value from the board crate manifest in Platforms, so a changed board fails the test instead of showing an old claim.
- A tested board shows its last hardware result: the date, a short result, a link to the hardware test record and a link to the Platforms pull request for the tested firmware. The record gives a pull request merge date for the Arduino Nano 33 BLE, so the card says "Merged" before that date. A test checks the date, the merge mark and the "Passed" result against the newest row of the board.
- A build includes more than a test covers. On a tested board, a ring marks each capability that has no passed row in the test record, for example Wi-Fi on the WT32-SC01 Plus. `TestedBoard.recordedFeatures` maps each other capability to its row, and a test checks each row. A build test checks the rendered rings, including the ring for the graphical shell on the WT32-SC01.
- A card without a hardware result shows the status of its board profile, "Build only" or "Renode emulator", instead of "Board test coming soon". The emulator boot is a result that a visitor can use.
- A board with browser flashing shows the build that the flasher writes, with the date of its development tag and a link to the release. The release of 22 December 2026 covers all four generic boards as well as the three tested boards. The tested boards come first and link the firmware size reference. See [record 0046](0046-offer-generic-boards-for-each-espressif-chip.md).
- A board without browser flashing names its build task (`mise run build:BOARD`), links the build steps of the how-to guide and links its README in Platforms. A board without its own README links the shared board guide. A test checks each build task in Platforms `mise.toml`.
- A "coming soon" capability links its tracking issue in Platforms: [186](https://github.com/xila-project/platforms/issues/186) for verified HTTPS on the WT32-SC01 Plus (the firmware contains the client only when the trust store publisher key is set at build time), [456](https://github.com/xila-project/platforms/issues/456) for Wi-Fi on the Raspberry Pi Pico 2 W and [464](https://github.com/xila-project/platforms/issues/464) for the display of the STM32F746G-DISCO. The generic ESP32-C6 card links [issue 448](https://github.com/xila-project/platforms/issues/448) for Wi-Fi. The generic ESP32, ESP32-S3 and ESP32-C6 builds include the offline package installer. The flasher images of these boards cannot receive a package, so their cards link [issue 617](https://github.com/xila-project/platforms/issues/617) for package transfer.
- "Graphical shell with touch" requires a touch panel. A test reads the touch pins from the screen module of the board crate in Platforms.
- The part "Add your board" describes the work by chip family, from the board guide of Platforms: an Espressif board is one crate on the shared firmware, a build task and a continuous integration entry; a board of another chip family brings its own firmware over the driver crate of its vendor. It names no time estimate, because no measurement exists.

Rejected: a separate capability table on the page. The reference page has the exact tables, and a second table would repeat them.

## Update on 23 December 2026, no chip map

The page has no map of the architectures and chips.
The map repeated the chip and the architecture that each card names, and it made the page longer.
The board list of the flasher, one link away, shows the Rust target of each chip.

## Update on 23 December 2026, from the first panel to another board

A device maker asks three questions: which board starts the evaluation, what is proven, and what its own board needs.
The page now answers them in this order.
This update replaces the range of configurations on the first screen, the part "From a board to a login prompt" and the rule that the page names no single board.

- The first screen names the WT32-SC01 Plus and shows eight lines of its boot log (`SERIAL_EXCERPT`). The board is a drawing, because no photograph exists.
- The card of a tested board shows a drawing, the chip, the memory, the screen, the date of the newest result and one action. Its disclosure "Build, features and test" holds the rest, because the proof table above already compares the boards. The other boards are closed rows that show the name, the chip and the status. A link to a board opens its row.
- "Your board is one crate" shows the files of the WT32-SC01 crate with their number of lines at a fixed Platforms commit (`BOARD_CRATE`), and the parts of a panel that have a driver. It gives no time estimate.
- The page says when to take another system. Zephyr lists more boards, and a port must live in the Platforms repository ([issue 659](https://github.com/xila-project/platforms/issues/659)).
- The flasher has its own steps and warnings, so the page links the flasher and does not repeat them.
- The page uses the styles of [record 0058](0058-argue-against-the-linked-image-on-why-xila.md).
