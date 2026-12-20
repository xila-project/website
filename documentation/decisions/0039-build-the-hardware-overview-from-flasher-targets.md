# 0039. Build the hardware overview from flasher targets

- Status: Accepted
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

A card offers browser flashing only when the build staged the release files of the board, as the flasher does. Other cards show the tag "Browser flashing coming soon" and link to the build steps in Platforms. A board that no maintainer booted shows the tag "Board test coming soon". A feature that the board hardware has and the firmware does not drive yet shows the tag "coming soon". The tags state facts of the Platforms issues 455, 456, 464 and 147. Limits and test results stay on the reference page. The page names no single board in its claims.

The values of a card come from `src/data/hardware.ts`. The features of the default builds are checked against the board manifests of Platforms at `d4973f0e`. The memory and clock of the boards without a test are checked against their READMEs. The tested boards follow the hardware test record of [record 0029](0029-publish-the-hardware-test-record-from-one-data-file.md).

The repositories hold no photograph of a board that the project can publish. The only photograph, of the Arduino Nano 33 BLE, is a small product photograph under a share-alike licence. The page uses original top views drawn as inline SVG, one for each board, so that the cards share one style. A new board needs a drawing.

The four touch boards of Platforms issue 549 are proposals and do not appear on the page.

## Impact on the design priorities

The page changes no device code and no storage. The build renders HTML and SVG. The page loads no extra script and requests no device access. The page stays below the page weight budget of [record 0032](0032-limit-the-page-weight-to-256-kibibytes.md).

## Alternatives that were rejected

- Add illustrations to the reference tables. Illustrations make the comparison across rows harder.
- Maintain a second board list. It can disagree with the flasher about the chip, architecture or release files.
- Use generated photographs. They show a board that does not exist.
- Show every board as an equal card. A board that a maintainer tested would look the same as a board that only builds.

## Consequences

A new board needs a drawing and a check of its default firmware features. A new release changes the available actions when the site builds. The header menu has the link "Hardware".
