# 0024. Restyle the header after the "Signal paths" concept

- Status: Superseded by 0072
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/263)
- Crates: none
- Review trigger: the header gets a new item, the theme changes its mobile menu, or a supported phone width no longer fits the header buttons

## Context

Record 0023 makes concept B ("Signal paths") the visual base of the site. Concept B has a clean header: the brand lockup on the left, direct links in the centre, and a theme switch on the right. It has no search, no social links and no menus. The site keeps the "Documentation" and "Demonstration" menus of records 0018 and 0019, the search and the GitHub and Matrix links.

## Decision

- The brand lockup (`xila-horizontal-ink.svg` in the light theme, `xila-horizontal-white.svg` in the dark theme) replaces the symbol and the text title. It is 26 pixels high on small screens and 32 pixels from 1024 pixels. The link keeps the accessible name "Xila".
- The header is 56 pixels high on small screens and 72 pixels from 1024 pixels, with a hairline under it.
- The navigation items have no background. A bar of 2 pixels under the text shows the hover state (hairline colour) and the current item (text colour). The current item also has `aria-current`, so the state does not rely on colour.
- The menu panels open at the hairline under the header. The current entry has a background and a square of the signal colour.
- The search, the social links, the theme switch and the menu button are square icon buttons without separators. Their side is `--xila-header-button`: 44 pixels for touch, 40 pixels below 400 pixels, 36 pixels below 352 pixels, and 40 pixels from 1024 pixels. All buttons fit down to a width of 320 pixels. On phones 360 to 399 pixels wide, each button is 40 pixels. This exceeds the 24 pixel minimum target size in WCAG 2.2 AA.
- The menu button stays beside the logo, where the theme renders it. Concept B puts it on the right. Moving it would make the focus order differ from the visual order, or would need a copy of the theme's menu script.
- The mobile menu sheet has section labels in Geist Mono, links of 44 pixels separated by hairlines, and the current item underlined with a square of the signal colour.
- Every motion of the header lasts `--xila-duration` and stops under reduced motion.

## Impact on the design priorities

- RAM, flash memory, CPU time: no effect on the devices. The page loads one SVG lockup per theme (4,888 bytes each before compression) in place of the symbol SVG.
- Security and stability: no effect.
- Maintainability: the header keeps the components and the menu script of records 0018 and 0019. One variable sets the size of every header button.

## Alternatives that were rejected

- Concept B's header without search and social links: rejected. The search is the main way into the documentation, and the header is the only place of the GitHub and Matrix links on small screens.
- The menu button on the right, moved with CSS `order`: rejected. The focus order would jump from the logo to the right edge and back.

## Consequences

- The focus ring of the mobile menu button (website#249) stays in `src/styles/xila.css`. A test in `tests/theme-overrides.test.mjs` checks the rule.
- A new header item needs a check of the header at 320 and 390 pixels.

## References

- `src/components/Header.astro`, `src/components/HeaderNav.astro`, `src/components/HeaderMenu.astro`, `src/components/SiteTitle.astro`, `src/components/Search.astro`, `src/components/ThemeSelect.astro`.
- [0018. Offer the browser demonstration and the board flasher in one header menu](0018-demonstration-menu-in-the-header.md)
- [0019. Give the board flasher its own page](0019-board-flasher-page.md)
- [0023. Base the visual design on the "Signal paths" concept with one set of tokens](0023-base-the-visual-design-on-signal-paths.md)
