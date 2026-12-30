# 0045. Pick the flasher board with a searchable combobox

- Status: Superseded by 0073
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/321)
- Crates: none
- Review trigger: The list has more than about 20 boards, a board gets a photograph, or a test with a screen reader shows a problem with the combobox

## Context

[Record 0033](0033-select-the-flasher-target-by-architecture-chip-and-board.md) shows the targets as a tree in a side panel. The tree needs much height. It lists boards that have no firmware in the release as selectable. The maintainer asked for a select or a search field.

## Decision

Replace the tree with one search field and a list of boards, as an ARIA combobox with a listbox popup. The list has one group for each chip. A group name has the architecture, the chip and its Rust target. One filter button for each architecture narrows the list. Below 48 rem the open list sits below the buttons and moves the rest of the page down. This keeps the filters visible when they wrap. The words of a query must all appear in the board name, the board identifier, the chip, the architecture or the Rust target, in any order.

The keyboard works as in the ARIA authoring practices for an editable combobox: the arrow keys move through the boards, Enter selects, and Escape closes the list and restores the selected board. Home and End stay with the text field and move the text cursor, so a person can edit a query. This is a choice: the practices allow both uses of the two keys, and an editable field needs them more. A live region says how many boards match. The page writes the count only after the person types or uses a filter, so it announces nothing when it loads.

A board without release files stays in the list with the tag "Coming soon". The arrow keys reach it, and the script marks it with `aria-disabled`, so that a screen reader announces it as unavailable. Enter and a click do not select it, and it has no panel. The note under the list says that boards tagged "Coming soon" have no browser image. It names the Rust toolchain requirements and asks the reader to check the pins, screen and flash size. It links to the command-line installation guide and to the hardware page, which links to the build steps for each board. The link to the guide stays when the build has no release.

A query without a match shows the nearest board with its tag, under "No exact match. Nearest board:". The nearest board is the board whose text holds the longest start, of three characters or more, of the most query words. For example, "Pico 1" finds the Raspberry Pi Pico 2 W. A reader who types a board name close to a known one then sees its status instead of an empty list.

The selected board shows a compact card next to its actions: the drawing of [record 0039](0039-build-the-hardware-overview-from-flasher-targets.md), the chip, the Rust target and the features of the default build.

The radio buttons of the previous picker stay in the page, hidden, and hold the state. The connected board script and the selection by URL fragment keep their interface. Without JavaScript the page shows a plain list of the boards. The server markup has no combobox, listbox, group or option role, and the search field and the actions of the selected board stay hidden, because nothing in them could operate. The script shows the field and sets the roles. A notice at the top of the tool says that the flasher needs JavaScript and links the command-line method.

The target list of record 0033 stays the data source. This record replaces only its picker.

## Impact on the design priorities

The change adds no device code. The script adds no library. The page is smaller than the tree, because the card replaces the facts list.

## Alternatives that were rejected

- Two dependent selects, chip then board. A native select is robust. It needs the person to know the chip first, and it cannot search by board name.
- A native select with option groups. It cannot show the "Coming soon" tag as a separate element and it has no search.
- Keep the tree and fold it. It keeps the height and the radio list.

## Consequences

A new board needs no change in the picker. The picker reads the target tree. A board with a long name wraps in the list.

## Update on 28 December 2026

A board with `flasher: false` in `scripts/board-targets.mjs` is not in the list. Platforms decision 0114 keeps the ESP32-2432S028R out of the flasher until a person has tested it. The hardware page still lists such a board.
