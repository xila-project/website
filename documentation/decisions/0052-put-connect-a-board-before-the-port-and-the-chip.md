# 0052. Put Connect a board before the port and the chip in the flasher

- Status: Superseded by 0073
- Date: 2026-12-22
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: the connected board gets a control or a fact that the reader needs before a click on Connect a board

## Context

[Record 0033](0033-select-the-flasher-target-by-architecture-chip-and-board.md) puts the port, the chip and then the "Connect a board" button under the status line. Before a connection, the port and the chip hold no information. In a window of 390 or 320 pixels, the board picker and these two empty fields fill the first screen. The button comes after them. A browser without Web Serial shows its text in the panel, below the picker.

## Decision

The connected board panel has one order at every width: the status line, the USB requirement, the buttons, the port and the chip.

Without Web Serial, the text that says what to do instead is above the board picker, and the panel does not show the USB requirement. In a window of 320 pixels, the picker fills the first screen, so a text in the panel is below it. Phone browsers are the usual case: their first screen must say what to do.

The page shows the port only when it has a port, or a message about the port after a restart. It shows the chip only when the flasher has reported it. The controller gives no value for an unknown port or chip.

The status line stays first. The flasher gives it the focus after an action, so the next focus stop is still "Connect a board" or the bootloader button.

The panel no longer puts the button in a second column beside the status line at 48 rem and more. The order on the screen is then the order in the document.

This record replaces the order of the connected board in record 0033. The other parts of record 0033 stay in force.

## Impact on the design priorities

- RAM, flash memory and CPU time of the board: no change.
- Page weight: one media query leaves the style sheet.
- Security and stability: the cautions, the confirmation and the actions do not change.
- Maintainability: one layout for all widths.

## Alternatives that were rejected

- Reorder the panel with CSS at narrow widths only. The focus order and the reading order then differ from the order on the screen.
- Put the status line after the button. A keyboard user on the status line after an action must then move backwards to reach the button.
- Keep the empty port and chip. They use height and give no information.

## Consequences

On a wide screen, the button is under the USB requirement instead of beside the status line.
