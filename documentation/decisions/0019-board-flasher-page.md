# 0019. Give the board flasher its own page

- Status: Accepted
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/234)
- Crates: none
- Review trigger: the site changes the ways to try Xila from the header

## Context

The header sends visitors who want to try Xila on a board to a section of a guide that also covers building firmware and using a serial terminal. Record 0018 kept the flasher in that guide. This record supersedes the destination and current item rules for the flasher in 0018. Record 0015 stays in force. Its flasher now lives on this page.

## Decision

Move the browser flasher to `/board-flasher/`. The page has three sections: board selection with the flash actions, first boot, and a link to the package catalog. The guide keeps the command-line method and console steps. Its `#flash-from-the-browser` section links to the tool.

The desktop and mobile menus link directly to the new page. The path is separate from `/demonstration/`, so the header marks one current entry on each page. The mobile menu uses the same path check for the flasher as for its other entries.

## Impact on the design priorities

- RAM, flash memory and CPU time of the board: the flasher writes the same images.
- Page weight: the guide no longer loads the flasher script. The tool still loads the protocol module when a board slot becomes visible, as in record 0015.
- Security and stability: the flasher uses the same pinned files and checks their digests before writing.
- Maintainability: one copy of the flasher. The header uses the same path for the desktop and mobile links.

## Alternatives that were rejected

- Keep the flasher in the guide. The header would still open a guide section when the visitor wants to flash a board.
- Put the tool under `/demonstration/`. The header would need an exception to its path check to mark only one entry.

## Consequences

The tool links back to the guide for command-line flashing and serial console login. The mobile link needs no script to add a fragment.

## References

- [0015. Flash boards from release files that the build copies](0015-flash-boards-from-copied-release-files.md)
- [0018. Offer the browser demonstration and the board flasher in one header menu](0018-demonstration-menu-in-the-header.md)
