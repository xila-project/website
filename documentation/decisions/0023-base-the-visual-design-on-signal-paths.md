# 0023. Base the visual design on the "Signal paths" concept with one set of tokens

- Status: Superseded by 0072
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/263)
- Crates: all
- Review trigger: the brand changes its colours or faces, an update of `starlight-theme-black` changes its colour variables, its `--radius` or its head override, or a supported language needs characters outside the Latin subset

## Context

Record 0016 made every component use one set of tokens on top of the black and white palette of `starlight-theme-black`. Issue #263 compared two design concepts for the site. Concept A, "Real pixels, real numbers", has the stronger proof: test numbers, applications, steps and the package trust chain. Concept B, "Signal paths", has the stronger identity: warm paper and near-black surfaces, one orange signal colour, a calm type scale and a clean header. The maintainer chose concept B as the visual base of the whole site. Concept A gives only what B lacks: the proof content and the rule for pixel-exact screens. Where the two concepts disagree on the look, B wins.

The site also loaded more font data than it used. The theme preloads Geist Sans (33,400 bytes), which no page shows, and Geist Mono in two styles (9,864 and 10,620 bytes). The Montserrat variable fonts were 215,968 bytes (normal) and 230,572 bytes (italic), with every script and the full weight axis.

## Decision

`src/styles/xila.css` defines the tokens of concept B and maps them to the theme and Starlight variables. Every component uses them.

- Colours, light theme: page `#FFFFFF`, text `#131415`, surfaces (`--gray-7`, `--muted`, `--code-background`) warm paper `#F5F4F0`, muted text `#545658`.
- Colours, dark theme: page `#101112`, surfaces `#1C1E20`, text `#F7F7F5`, muted text `#B8B9BB`.
- The other grays are mixes of the text and the page colour at the lightness of the theme's neutral scale, so they keep the warm tint. Hairlines (`--border`) are the text colour at 11%.
- Signal colour `--xila-signal`: `#E64B20` in the light theme, `#FF7044` in the dark theme. It marks a state or a quantity: the selected tab, the current section of the table of contents, and later a trace or a size bar. It is never the colour of text in the light theme, where its contrast is 3.89:1 on the page and 3.54:1 on the surfaces. WCAG requires 3:1 for graphics and 4.5:1 for text.
- Text contrast: 18.44:1 (text) and 7.37:1 (muted text) on the light page, 6.70:1 for muted text on the light surfaces; 17.62:1 and 9.63:1 on the dark page, 8.52:1 on the dark surfaces.
- Faces: Montserrat for words, Geist Mono for code and measured values. Both are local files in `public/fonts/`. Montserrat is the brand file, reduced to the Latin characters and the weight axis 400 to 700 (30,604 bytes normal, 32,052 bytes italic). Geist Mono is the Latin file of weight 400 of `@fontsource/geist-mono` 5.3.1 (9,864 bytes). The site preloads Montserrat normal and Geist Mono. `src/components/Head.astro` replaces the theme's head override, so the Geist Sans preload goes away.
- Type: concept B's scale for display text (`--xila-text-display` 38 to 72 pixels, `--xila-text-section` 30 to 48 pixels, `--xila-text-title` 24 to 28 pixels, `--xila-text-lead` 18 to 20 pixels, `--xila-text-small` 14 pixels, `--xila-text-label` 13 pixels) with a display tracking of -0.042em. Documentation pages keep Starlight's `--sl-text-*` scale until the documentation chrome changes. Weights: 400 text, 500 controls and labels, 600 headings, 700 emphasis.
- Radii: 4 pixels for chips, keys, badges, buttons and inputs, 6 pixels (`--radius`) for menus and frames, 8 pixels for cards, panels and code.
- Spacing: multiples of the theme's `--spacing` (4 pixels).
- Motion: `--xila-duration` 180 ms and `--xila-ease` `cubic-bezier(0.2, 0.8, 0.2, 1)`. Every motion stops under reduced motion.
- The rustdoc pages (`scripts/api-shell/shell.css`) use the same neutral colours.

## Impact on the design priorities

- RAM, flash memory, CPU time: no effect on the devices.
- Page weight: the preloaded fonts of every page go from 53,884 bytes (Geist Sans and two Geist Mono styles) to 40,468 bytes (Montserrat normal and Geist Mono). The first page that shows Montserrat downloads 30,604 bytes instead of 215,968 bytes. The shared stylesheet grows by 1,658 bytes before compression and 364 bytes after gzip.
- Security and stability: no effect. No page loads a font from a remote service.
- Maintainability: one place for the values, as in record 0016. The theme's font provider still downloads the Geist files during the build and Astro copies them to `dist/_astro/fonts/`, but no page references them.

## Alternatives that were rejected

- Concept A's palette (paper page, no accent colour): rejected by the maintainer. The orange signal gives the site an identity and marks state without a second text colour.
- Orange text in the light theme: rejected. Its contrast is below 4.5:1.
- Keeping the full Montserrat files: rejected. The site is in English, and the extra scripts and weights cost about 181 KiB on the first page view.
- Keeping the theme's Geist Mono from the font provider: rejected. The build fetches it from a remote service, and the theme preloads Geist Sans with it.

## Consequences

- New components take their colours, type, radii and motion from these tokens. Concept A's look does not come back where it differs from concept B.
- The theme checksum test still flags changes to `base.css`. A theme update that changes its head override needs a review of `src/components/Head.astro`.
- A page in another language than English needs a new font subset first.

## References

- `src/styles/xila.css`, `public/fonts/`, `src/components/Head.astro`, `scripts/api-shell/shell.css`.
- [0016. Style every component with one set of design tokens](0016-one-set-of-design-tokens.md), superseded by this record.
- https://github.com/xila-project/website/issues/263.
- https://github.com/xila-project/brand/blob/main/fonts/provenance.json.
