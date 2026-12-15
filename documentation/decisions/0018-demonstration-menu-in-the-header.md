# 0018. Offer the browser demonstration and the board flasher in one header menu

- Status: Accepted
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/232)
- Crates: none
- Review trigger: the header gets a third way to try Xila, the flasher moves to its own page, or the desktop header has no room for a menu

## Context

Record 0011 made the header entry "Demonstration" a link to `/demonstration/`. Since then the site has a second way to try Xila. The browser flasher writes a release to a board. It sits in the section "Flash from the browser" of the page "Install Xila on a board" (record 0015). The header did not lead to it.

## Decision

On desktop, the header entry "Demonstration" is a menu with two entries:

- "In the browser" links to `/demonstration/`, the page of record 0011.
- "On a board" links to `/how-to/install-on-a-board/#flash-from-the-browser`.

The menu uses the same component as the "Documentation" menu, `src/components/HeaderMenu.astro`. Both menus open and close in the same way. The trigger has `aria-current="true"` when the visitor is on one of the two pages. Each entry has `aria-current="page"` on its own page. The comparison uses the path, not the fragment, because a server cannot know the fragment of a visit. On the page "Install Xila on a board", the entry "On a board" is therefore marked for the whole page, also when the visitor reads the command-line method.

The mobile menu keeps its flat list. It has the two entries "Demonstration" and "Demonstration on a board". The script of `SiteTitle.astro` marks them from the path of each link. The second entry links to the page "Install Xila on a board" without the fragment. The theme passes each link of `navLinks` to `getRelativeLocaleUrl`, which appends a slash after the fragment and so breaks it. The first section of the page is "Flash from the browser", so the visitor sees it below the introduction.

## Impact on the design priorities

- RAM: no impact.
- Flash memory: no impact on the devices. The site gains no script: the menu script of the "Documentation" menu serves both menus.
- CPU time: no impact.
- Security and stability: no impact.
- Maintainability: one menu component for both menus. The entries of each menu are data in `src/data/`.

## Alternatives that were rejected

- A second header link "Flash a board": rejected. It adds a header item for one section of a how-to page.
- A link to the flasher on the page `/demonstration/` only: rejected. The visitor must open the demonstration first.
- A separate page for the flasher: rejected. The flasher stays next to the command-line method and the console steps of the same board (record 0015).

## Consequences

- A change of the heading "Flash from the browser" changes its anchor. The link check of `scripts/check-docs.mjs` finds the broken anchor in the menu, because the menu is part of every rendered page.
- The label of the mobile entry names the destination, because the flat list has no group.
- The mobile entry does not scroll to the flasher. It does if the theme keeps the fragment of a link.

## References

- `src/components/HeaderMenu.astro`, `src/components/HeaderNav.astro`, `src/data/demonstration-entries.ts`.
- https://github.com/xila-project/website/issues/232.
