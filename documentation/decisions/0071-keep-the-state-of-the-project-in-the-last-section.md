# 0071. Keep the state of the project in the last section of the home page

- Status: Proposed. Changes the update figure and the place of the limits of 0057, items 1 and 9 of 0061, the place of the upgrade limits of 0065, and the home page of 0070. 0072 replaces the list of the limits with a link to the evaluation page.
- Date: 2026-12-27
- Source: Maintainer rule for the home page on 2026-12-21: no caveat about one board, no weak number and no self-deprecation
- Crates: none
- Review trigger: a recorded package upgrade on a board, a first stable release, or a service that updates many devices

## Context

The home page stated limits next to several claims. Some of them were about one board and one test. Two headings were small numbers: "Tested on 3 boards" and "14 applications in 1.8 MiB".

## Decision

1. **One place for the state of the project.** Only the last section of the home page says what Xila lacks. The other sections say what Xila does. Each sentence must stay true without a limit next to it.
2. **Update section.** It says that the installer verifies the signature and the hash of each file, that the firmware does not change and that the files of the user stay. The two sizes keep one label each, with a link to their source.
3. **Headings.** The boards section has the heading "From 256 KiB of RAM to a touch panel". The applications section has the heading "Start with 14 signed applications", with the number from the registry, and its text gives the size.
4. **No limit leaves the site.** Each removed sentence has a place:

| Removed from the home page                                                                                             | Place                                                                        |
| ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| "On 9 December 2026, a WT32-SC01 verified and installed Dashboard in 7.9 seconds, with a test firmware and test keys." | Supported hardware, hardware test record; Compare, comparison section        |
| "No upgrade on a board is recorded yet."                                                                               | Last section of the home page, hardware test record and Package management   |
| "without verified HTTPS and without its storage image"                                                                 | Firmware size, "Measured builds"                                             |
| "A user with sudo rights starts each upgrade on each device."                                                          | Last section of the home page                                                |
| "A device that shows only one application needs a cable for it: the upgrade runs on the serial console."               | Last section of the home page, and integration guide, "Updates in the field" |
| "Xila has no service that updates many devices."                                                                       | Last section of the home page                                                |
| "Board test pending", in the build section and on the Update sequence of the map                                       | First application tutorial, "Optional installation on a board"               |
| "The two WT32 panels have no UART, I2C or RS-485 device for your application."                                         | Supported hardware, "Limits"                                                 |
| "No RISC-V board test yet."                                                                                            | Supported hardware, "Limits"                                                 |
| "1 of them tested in an emulator"                                                                                      | Supported hardware, table of the boards                                      |

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: the update section loses one block and its styles.

## Alternatives that were rejected

- Keep each limit next to its claim: rejected, because the maintainer does not want caveats about one board on the home page.
- Remove the limits from the site: rejected, because a buyer must know them.

## Consequences

- A reader of the update section sees the upgrade limits at the end of the page.
- The Datasheet mode of the home page keeps "No upgrade on a board is recorded yet". This mode states limits first ([record 0028](0028-offer-a-datasheet-mode-on-the-home-page.md)).

## References

- [0057. Start the real system in the first screen](0057-start-the-real-system-in-the-first-screen.md)
- [0061. Keep one ground on the home page](0061-keep-one-ground-on-the-home-page-and-fit-the-map-in-one-screen.md)
- [0065. State the limits that an engineer finds on the first day](0065-state-the-limits-that-an-engineer-finds-on-the-first-day.md)
- [0070. Move two arguments to the home page and compare on one page](0070-move-two-arguments-to-the-home-page-and-compare-on-one-page.md)
