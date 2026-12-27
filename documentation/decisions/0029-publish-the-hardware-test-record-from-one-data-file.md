# 0029. Publish the hardware test record from one data file

- Status: Home page examples superseded by 0034. 0069 moves the hardware overview into Supported hardware; the comparison table is generated from `BOARD_FEATURES` and `BOARD_DETAILS` and the full test record stays in Markdown.
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/263)
- Crates: none
- Review trigger: a new hardware test replaces the stress tests of 13 December 2026, a board changes its specifications, or the home page shows a measurement from another source

## Context

The home page shows the stress tests of the two WT32-SC01 boards and replays a boot log of the WT32-SC01 Plus (record 0026). The page Supported hardware is the public record of the hardware tests. Two copies of the same numbers can disagree. The boot log comes from a console log that also holds a user name, the name of a memory card and other personal data, so the full log cannot be published. A measurement without its board, its firmware and its method cannot be checked or repeated.

## Decision

- `src/data/hardware.ts` holds the specifications of the three tested boards, the stress tests, the tested firmware and the serial log excerpt. The home page and Supported hardware read these values.
- Supported hardware renders the stress test table and the serial log excerpt from the data file. They have no other copy. The specifications stay in the Markdown tables of Supported hardware, which cite the Platforms sources, and a test (`tests/home-page.test.mjs`) checks that the data file repeats them.
- Every measurement on the home page names its board, its firmware commit and its method, or links to the place that does. The note under the stress tests gives the method and the Platforms commit (`ef5aaf0`, pull request 443). The console names the board, the date and the commit.
- The serial log excerpt is lines 9, 11, 15, 20, 28, 30, 31 and 36 of the USB console log of the WT32-SC01 Plus at the first boot of that firmware, without the log level, the module name and the colour codes. The maintainer chose these lines on 15 December 2026. None holds a serial number, a MAC address, a network name or personal data. A test checks the excerpt for MAC addresses, network and user names, and quoted names.
- The home page replays the excerpt one line every 460 milliseconds the first time the console is in view, and again after "Replay log". The hidden lines keep their place, so the page does not move. Reduced motion and Datasheet mode show every line and hide the control.
- The launch grids draw one column for each reboot cycle and one cell for each guest that ran until that reboot. The numbers next to them give the same data in text, and the grids are hidden from assistive technology and in Datasheet mode.

## Impact on the design priorities

- RAM, flash memory, CPU time: no impact on the devices.
- Page weight: the section adds no image. The RAM grid is an inline SVG of 256 rectangles, which compresses well.
- Security and stability: only the reviewed lines of the log are published.
- Maintainability: one file to change after the next hardware test.

## Alternatives that were rejected

- The full console log: rejected. It holds personal data.
- Numbers typed into the home page and Supported hardware: rejected. The copies can disagree.
- Tables of Supported hardware generated from the data file: not done. The Markdown tables list eight targets with their sources, and the data file holds only the three tested boards.

## Consequences

- After a new hardware test, change `STRESS_TESTS`, `TESTED_FIRMWARE` and `SERIAL_EXCERPT` together, and choose the new excerpt lines with the same rules.
- When Supported hardware changes a specification of a tested board, change `TESTED_BOARDS` in the same pull request.

## References

- `src/data/hardware.ts`, `src/components/home/HomeHardware.astro`, `src/components/home/HomeTests.astro`, `src/scripts/home-tests.ts`, `src/content/docs/reference/supported-hardware.mdx`.
- [Platforms pull request 443](https://github.com/xila-project/platforms/pull/443), which records the board test of 13 December 2026.
- [0026. Build the home page from the approved "Signal paths" prototype](0026-build-the-home-page-from-the-signal-paths-prototype.md).
