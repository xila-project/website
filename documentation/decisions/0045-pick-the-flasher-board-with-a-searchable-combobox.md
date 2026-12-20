# 0045. Pick the flasher board with a searchable combobox

- Status: Accepted
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/321)
- Crates: none
- Review trigger: The list has more than about 20 boards, a board gets a photograph, or a test with a screen reader shows a problem with the combobox

## Context

[Record 0033](0033-select-the-flasher-target-by-architecture-chip-and-board.md) shows the targets as a tree in a side panel. The tree needs much height. It lists boards that have no firmware in the release as selectable. The maintainer asked for a select or a search field.

## Decision

Replace the tree with one search field and a list of boards, as an ARIA combobox with a listbox popup. The list has one group for each chip. A group name has the architecture, the chip and its Rust target. One filter button for each architecture narrows the list. The words of a query must all appear in the board name, the board identifier, the chip, the architecture or the Rust target, in any order.

The keyboard works as in the ARIA authoring practices: the arrow keys move through the boards, Home and End go to the first and the last board, Enter selects, and Escape closes the list and restores the selected board. A live region says how many boards match.

A board without release files stays in the list with the tag "Coming soon". It cannot be selected, and it has no panel. The build steps of such a board stay on the hardware page.

The selected board shows a compact card next to its actions: the drawing of [record 0039](0039-build-the-hardware-overview-from-flasher-targets.md), the chip, the Rust target and the features of the default build.

The radio buttons of the previous picker stay in the page, hidden, and hold the state. The connected board script and the selection by URL fragment keep their interface. Without JavaScript the list stays on the page as a plain list, and the page shows that the flasher needs JavaScript.

The target list of record 0033 stays the data source. This record replaces only its picker.

## Impact on the design priorities

The change adds no device code. The script is about 140 lines and the page loads no library. The page is smaller than the tree, because the card replaces the facts list.

## Alternatives that were rejected

- Two dependent selects, chip then board. A native select is robust. It needs the person to know the chip first, and it cannot search by board name.
- A native select with option groups. It cannot show the "Coming soon" tag as a separate element and it has no search.
- Keep the tree and fold it. It keeps the height and the radio list.

## Consequences

A new board needs no change in the picker. The picker reads the target tree. A board with a long name wraps in the list.
