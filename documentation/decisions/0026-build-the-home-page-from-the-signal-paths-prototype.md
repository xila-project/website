# 0026. Build the home page from the approved "Signal paths" prototype

- Status: Accepted
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/263)
- Crates: none
- Review trigger: a board changes its test status in Supported hardware, the registry stops publishing `catalog.json`, the graphical shell changes its look, or a section of the home page is added or removed

## Context

Record 0020 put a screenshot of the shell and four cards of facts on the home page. Issue #263 replaces the look of the site with concept B ("Signal paths", record 0023) and the proof sections of concept A. A version 2 prototype of the home page combined both. The maintainer approved it on 15 December 2026 with these choices: the headline "Give your ESP32 a desk job.", the boot animation of Xila once per browser session, a redacted serial log excerpt on the hardware test record as the source of the boot log on the home page, the comparison of code loading paths, and registry numbers that refresh at each website build.

## Decision

The home page has these sections, in this order:

1. First screen: the label "Open-source operating system in Rust", the headline, one sentence about the WT32-SC01 boards, three actions (the browser demonstration, the board flasher and the Core source), the captures of the shell in four tabs (Desk, Calculator, Terminal, Story Writer) on paper with copper traces, and a line of milestones with a pause button (added in the motion pull request).
2. Tested hardware: one cell for each KiB of the 256 KiB of RAM of the Arduino Nano 33 BLE, and a table of the three tested boards.
3. Hardware tests: the guest starts of the stress test of each WT32-SC01 board, and a replay of the boot log of the WT32-SC01 Plus.
4. Applications: a gallery of captures and four numbered reasons to build for Xila (P01 to P04).
5. Package verification: the size of a package signature and the trust chain from the root key to the file hashes.
6. Runtime comparison: one documented code loading path for Xila, Zephyr and Linux without a memory management unit, each with its primary source.
7. Get started: tabs for the browser, a board, the three templates and the package installer, with the real commands.
8. Footer: a closing call to the browser version and a directory of links, on every page.

The sections land one pull request at a time. Until a section lands, the earlier Markdown content of the page stays below the sections that exist.

Rules for the first screen:

- `src/components/Hero.astro` renders `src/components/home/HomeHero.astro` on the home page. The page keeps the splash template and an empty `hero` entry, so Starlight draws no page title. The headline has the id of Starlight's page title (`_top`), so the skip link reaches it.
- The home page sections use the full width of the page, with a content width of at most 80rem (1280 pixels) and a side margin from 16 to 80 pixels. Each section root has the class `not-content`. The shared rules are in `src/styles/home.css`.
- The captures are the files of `public/screens/` in the `Screen` component (record 0025), at scale 1. The alternative text describes these captures. The prototype used other captures without a known revision; their text was not kept.
- "Try it in your browser" opens the demonstration page of the site (record 0011), not the hosted runtime directly. "Flash a board" opens the board flasher (record 0019).
- Without a script, the tabs are hidden and the desk shows. An inline script in the head of every page (`astro.config.mjs`) marks the root element with `data-xila-script` before the page is drawn, so controls that need a script cause no layout shift.
- Text, arrows and focus rings in the signal colour use `--xila-signal-text`, a darker copper: `#AC3010` on light grounds (6.59:1 on the page, 5.99:1 on `--muted`) and `#FF8059` on dark grounds (7.64:1 and 6.76:1). `--xila-signal` stays for marks and traces, as record 0023 requires.
- The headline is larger than `--xila-text-display`: 40 to 88 pixels, as in the prototype. It is the only text of that size.

## Impact on the design priorities

- RAM, flash memory, CPU time: no impact on the devices.
- Page weight: the first screen loads one capture of 5,862 bytes. The other three captures load when their tab opens. The home page transferred 134.3 KiB with gzip at 1440 pixels on 15 December 2026, under the budget of 256 KiB of issue #263.
- Security and stability: no impact.
- Maintainability: the home page sections share one style sheet and one tab script.

## Alternatives that were rejected

- The cards of record 0020: rejected. They gave numbers without the product and no reason to try it.
- The hosted runtime as the target of "Try it in your browser": rejected. The header menu already leads to the demonstration page of the site.

## Consequences

- When the shell changes its look, capture `public/screens/` again (record 0025) and check the alternative texts of `HomeHero.astro`.

## References

- `src/components/home/HomeHero.astro`, `src/styles/home.css`, `src/scripts/home-hero.ts`, `src/scripts/tabs.ts`.
- [0020. Show the product and tested facts on the home page](0020-show-the-product-and-tested-facts-on-the-home-page.md), superseded by this record.
- https://github.com/xila-project/website/issues/263.
