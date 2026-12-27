# 0065. State the limits that an engineer finds on the first day

- Status: Proposed. Changes the first screen of 0055 and the parts section of 0064. 0070 moves the crash section to the home page and its note about the board test to the security page. This is an exception to item 1. 0071 moves the upgrade limits from the update section to the last section.
- Date: 2026-12-24
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: Platforms repairs an interrupted upgrade at boot, a device that shows one application can receive an upgrade without a cable, the guest interface gets an image call, or a board test measures the frame rate

## Context

An embedded engineer read the live site after decision records 0058 to 0064. The review compared each claim with the sources. The claims were true, but some limits were absent or far from the claim that they limit:

- The site shows a device that boots into one product screen, and an upgrade that a user starts. Together they need the serial console, because the startup application replaces the graphical session.
- The text about a power cut did not say that nothing repairs the package at boot. A device whose startup application is missing shows the login screen.
- No page said that the firmware is Rust on `esp-hal`. A team with ESP-IDF components needs to know this first.
- The interface for applications has no image widget, no custom font and no style object. A product with a brand design needs all three.
- The first screen of the home page named the smallest tested board, which has no screen. The page sells touch panels.
- The drawing of the system shows the drivers of all boards. The two WT32 panels mount no UART or I2C device.
- Hardware did not show how much flash memory and internal RAM remain on the evaluation board. The bar of its firmware image was full, although the image uses 18% of the flash memory.
- The restart of a startup application was on no page. It is the best answer to "What happens after a crash?".

## Decision

1. Each limit is next to the claim that it limits, in one or two sentences.
2. "When not to choose Xila" has two more cases: drivers that a team already has in C, and pictures, a brand font or a visual editor.
3. The first screen of the home page names the tested touch panel and its PSRAM.
4. Hardware gives the flash memory, the internal RAM and the PSRAM of the WT32-SC01 Plus. The values come from `firmware-measurements.json`. The page says that the frame rate is not measured on this board. The bar of each firmware image shows its share of the flash memory.
5. The crash section of Why Xila describes the restart of a startup application, and says that no board test records it.
6. The section about the Cyber Resilience Act lists automatic security updates with the duties that stay with the maker.
7. The integration guide has a part about debugging. The third test installs a package on the board.
8. The boot log on Hardware wraps its lines. A cut line hid the end of each message.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: the review trigger names the changes that make a limit wrong.

## Alternatives that were rejected

- One page with all limits: rejected. The [security limits](https://xila.dev/explanation/security/#limits) and the integration guide already hold lists, and a reader who believes a claim does not look for its limit.
- The frame rate of the WT32-SC01 from Core decision record 0059: rejected. It is from another chip and another display bus, before the light mode.

## Consequences

- Why Xila and Hardware are a little longer.
- The first screen of the home page no longer shows the 256 KiB board. Hardware and the firmware size page still do.

## References

- [Correct the website after the reviews by role](https://github.com/xila-project/website/issues/374).
- [Startup application](https://github.com/xila-project/platforms/blob/main/firmware/startup_application/README.md).
