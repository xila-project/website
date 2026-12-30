# 0061. Keep one ground on the home page and fit the map in one screen

- Status: Proposed. Supersedes the pinned scroll of 0056, and the ground of the sections, the first picture and the update figure of 0057. 0070 gives three sections of the home page the paper colour. 0071 moves the limits of item 9 and changes the labels of the update figure. 0072 supersedes the ground and the figures.
- Date: 2026-12-24
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a recorded package update on a board, or a new size of the panel in the first screen

## Context

Two reviews of the live site, one of the design and one by a technical buyer, gave these findings for the home page:

- In the light theme, the ground of the page changed eight times between black, white and paper. The header followed each change and was late at the edges.
- The scroll played the boot of the map while the section stayed in place. The section was 467 pixels higher than the map, so a static view had a large black area. At 1440 by 900 pixels, the tabs and the hardware layer were never visible together.
- On a phone, the text of the current step stayed over the map and hid the names of a layer.
- The last line of the first screen was 70 pixels below a window of 1440 by 900 pixels.
- The captures of Dashboard and Home Assistant had empty and cut tiles.
- The figure of the update had an empty corner. On a phone, its squares were 5 pixels wide.
- The page did not say who starts an update, and that the screens of an application are LVGL.

## Decision

1. **One ground.** The first screen and the last section are dark. All sections between them have the ground of the page, and two of them have the paper colour. The map of the system is a dark card on this ground.
2. **One change of the header.** The header is dark over the first screen, then it takes the ground of the page and keeps it. This rule applies to all landing pages.
3. **The map in one screen.** The heading and the tabs share one line. The text of the step and the legend share the next line. The map is below them. The complete card is less than 770 pixels high in a window of 1440 by 900 pixels. The scroll has no effect on the map.
4. **Motion.** A step takes 3.6 seconds. The map plays when it is in view. After the first use of a tab, of a block or of the pause button, it plays only what the reader asks for. A tab plays its sequence one time. With reduced motion, nothing moves and the sequences are lists.
5. **The map on a phone.** The text of the step is above the map and moves with the page.
6. **First screen.** It has the geometry of record 0060: the headline, the words and the facts on the left, the panel on the right. The panel has 720, 600 or 480 by 496 pixels. The two rows of the simulated board of Dashboard end at this height, so the picture and the live start show the same.
7. **Captures.** The first screen shows Dashboard with the simulated packaging line of the browser version. The applications section shows two product screens at their own pixels. It keeps the greenhouse and says that it is the same package as the packaging line, with another configuration.
8. **Update figure.** The firmware and the package are one block of flash sectors, with the package at its end. A narrow screen shows two bars with the same proportion.
9. **Limits next to the claims.** The update section says that a user with `sudo` rights starts each upgrade on each device, and that no service updates many devices. The code section says that the screens are LVGL, and that only the supported calls exist.
10. **Start as a product.** `PRODUCT_START` in `src/data/demonstration-entries.ts` selects the texts and the address of the first screen. It is on since 24 December 2026, because the published browser version opens Dashboard with simulated data. If a later version loses this start, set the constant to false. The page then says that Dashboard opens empty.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: the player loses the code that follows the scroll.

## Alternatives that were rejected

- Keep the pinned scroll and remove the height that it adds: rejected. The effect needs this height.
- A headline of 76 pixels over the full width: rejected. The first screen then does not fit in 900 pixels with a panel of 720 by 480 pixels, and it differs from the other landing pages.
- Show Dashboard at 600 by 400 pixels: rejected. A tile is 208 pixels high, so this size always cuts the second row.
- Scale a capture of 480 by 320 pixels to a larger size: rejected. The text gets blurred.
