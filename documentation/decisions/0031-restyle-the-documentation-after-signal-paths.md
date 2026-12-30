# 0031. Restyle the documentation pages after the "Signal paths" concept

- Status: Superseded by 0072
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/263)
- Crates: none
- Review trigger: Starlight or starlight-theme-black changes the markup of the sidebar, the asides, the tabs or the code blocks, or a caution aside is mistaken for a note

## Context

Record 0023 makes concept B ("Signal paths") the visual base of the site. The home page and the header follow it (records 0024 and 0026). The documentation pages still used the look of the theme: rounded labels on code blocks, framed asides, sidebar links as rounded pills and uppercase labels in the table of contents. Concept B draws a guide page with a mono breadcrumb after a square of the signal colour, sidebar links on a hairline rule with the current page on paper and a rule in the signal colour, a note with a signal rule on paper, and a mono table of contents.

## Decision

- The breadcrumb (`src/components/Banner.astro`) uses Geist Mono at the small text size after an 8-pixel square of the signal colour, as the kickers of the home page. The square stays on the first line when the trail wraps.
- Each sidebar link (`src/components/SidebarSublist.astro`) sits on a 2-pixel hairline rule. The rules of one list touch, so they read as one line. The current page is on paper (`--muted`), its rule has the signal colour, and its label is SemiBold. The other links use the muted text colour.
- The table of contents heading, the language label of code blocks and the tab labels use Geist Mono at the label size, in sentence case. Since 23 December 2026, the `xila-label` rule uses the same style, so the section labels of the sidebar and the feedback label have no capitals.
- Code blocks of the page content have a 1-pixel hairline and the card radius. The language label has no box.
- Asides have a 3-pixel rule on the start side and no frame. Notes and tips put the rule in the signal colour on paper. Cautions and dangers keep the tinted background, the title colour and the icon of the theme, and the rule takes their colour. A caution must never look like a note, because the reader can lose data or damage a board.
- Unordered prose lists use square markers in the muted colour. Ordered lists show their numbers in Geist Mono in the muted colour. The lists of cards ("Related documentation", "Next steps") keep no marker.
- The prose width of record 0021 (72 characters) does not change.

## Consequences

- The documentation pages and the home page share one set of labels and markers.
- The signal colour appears only as a square or a rule, never as text. Record 0023 forbids it as a text colour in the light theme. On the paper of a note, the rule keeps a contrast of 3.54:1, above the 3:1 that WCAG requires for graphics.
- The page weight does not change: the change is CSS only. The measured transfer of `/how-to/install-on-a-board/` stayed at 158.2 KiB.
