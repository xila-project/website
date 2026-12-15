# 0020. Show the product and tested facts on the home page

- Status: Superseded by [0026](0026-build-the-home-page-from-the-signal-paths-prototype.md)
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/239)
- Crates: none
- Review trigger: the graphical shell changes its look, a board changes its test status in Supported hardware, or the shell gets a light theme

## Context

The hero of the home page showed the Xila logo inside animated orbit rings. The title, the tagline and the four cards "Lightweight", "Safe", "Portable" and "Modular" gave no number and showed no part of the product. The card "Portable" named "bare-metal ARM microcontrollers", but two of the three boards tested on hardware use Xtensa cores. At a width of 390 pixels, the orbit rings covered the announcement link above the title.

## Decision

- The hero shows a screenshot of the graphical shell instead of the logo and the orbit rings. The header already shows the logo.
- The screenshot is `public/screenshots/graphical-shell-desk.webp`. It is a capture of the browser demonstration (`https://platforms.xila.dev/`, English) in headless Chromium, with a viewport of 480 x 320 pixels and a device scale factor of 1, after the creation of a first account. 480 x 320 pixels is the display size of the WT32-SC01 boards, so the image holds the pixels that the shell draws on those boards. The file is lossless WebP.
- The shell has one dark theme, so one image serves the light and the dark theme of the site. A border with the `--border` token separates it from the page.
- The title, the tagline and the cards state facts with numbers. Each fact comes from the page Supported hardware or from the documentation that it links. The page links to Supported hardware above the cards.
- The calls to action are the browser demonstration (`/demonstration/`, record 0011) and the board flasher (`/board-flasher/`, record 0019).

## Impact on the design priorities

- RAM, flash memory, CPU time: no impact on the devices. The home page loads one image of 6,158 bytes and no longer runs the CSS animations of the logo and the rings.
- Security and stability: no impact.
- Maintainability: the hero has less CSS. A change of the shell or of a test status needs a new screenshot or a change of the text.

## Alternatives that were rejected

- A screenshot next to the logo and the rings: rejected. Two pictures compete for the first screen, and the rings caused the overlap at 390 pixels.
- A larger capture of the browser demonstration, for example 960 x 640 pixels: rejected. It shows a layout that no supported board has.
- A capture with a device scale factor of 2: rejected. The browser demonstration draws its canvas at 480 x 320 pixels and only scales it up, so the file is larger with no more detail.

## Consequences

- When the graphical shell changes its look, capture the screenshot again with the same viewport and replace the file.
- When Supported hardware changes a test status or a number that the home page uses, update the home page in the same pull request.

## References

- `src/components/Hero.astro`, `src/content/docs/index.mdx`, `public/screenshots/graphical-shell-desk.webp`.
- `src/content/docs/reference/supported-hardware.mdx`.
