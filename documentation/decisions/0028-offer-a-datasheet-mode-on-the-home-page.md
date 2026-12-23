# 0028. Offer a Datasheet mode on the home page

- Status: Home page examples superseded by 0034. Record 0044 changes the header width for the switch. Record 0057 moves the switch below the first screen.
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/263)
- Crates: none
- Review trigger: another page gets jokes or artwork that the mode must hide, the header gets a new item, or a visitor reports that the mode hides a fact

## Context

The home page has a voice with dry jokes and artwork (records 0023 and 0026, and the voice rules of `AGENTS.md`). Some readers want only the numbers. Issue #263 asks for a "Datasheet mode" that strips the page to the specifications, the commands and the sources.

## Decision

- A switch "Datasheet mode" (`src/components/DatasheetSwitch.astro`, a button with the `switch` role) sets `data-datasheet="on"` on the root element and stores `on` under the `xila-datasheet` key of `localStorage`. Off removes both.
- A script in the head of every page (`astro.config.mjs`) applies the stored mode before the page is drawn, so the mode causes no layout shift. The same script marks the root element with `data-xila-script`. Every storage access is in a `try` block: without storage, the mode lasts until the page is left, with no error.
- Each section marks its jokes and artwork with the class `home-pitch` and their replacement with `home-technical` (`src/styles/home.css`). In Datasheet mode the first screen shows the title "Xila for microcontrollers", the boards, the display and the Wasm engine, and the three actions. It hides the label, the captures, the traces, the boot animation and the milestones. Each later section adds its own variant in the pull request that adds the section.
- The switch is in the header from 1100 pixels. Below, the header has no room, so the switch is in the first screen, at the end of the text column, below the release status. It shows on the home page only, the only page with jokes to hide. The closing call of the footer, which shows on the home page only (record 0026), follows the mode.
- The switch needs a script, so it is hidden without one. The page then shows the normal mode.
- When the mode changes, the page keeps the first visible section at the same place on the screen.

## Impact on the design priorities

- RAM, flash memory, CPU time: no impact on the devices.
- Page weight: about 1 KiB of CSS and script, and 155 bytes of head script on every page.
- Security and stability: the stored value is compared with one string. It is never inserted in the page.
- Maintainability: two classes carry the mode. A new section needs its own variant.

## Alternatives that were rejected

- A switch on every page: rejected. The documentation has no jokes or artwork to hide, and the header of a documentation page has no room below 1100 pixels.
- The mode in a query parameter: rejected. It is lost on the next link.
- Apply the mode from the page script: rejected. The page would draw in the normal mode first and then move.

## References

- `src/components/DatasheetSwitch.astro`, `src/styles/home.css`, `astro.config.mjs`, `src/components/Header.astro`, `src/components/home/HomeHero.astro`.
- https://github.com/xila-project/website/issues/263.
