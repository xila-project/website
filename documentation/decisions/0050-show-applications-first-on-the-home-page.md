# 0050. Show applications first on the home page

- Status: Accepted, with the neural network item superseded by 0055, and the gallery, the trial note and the photograph by 0057. Changes the section order and the detail of 0049.
- Date: 2026-12-22
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a photograph of a tested panel, a change to the default disk of the browser demonstration, or a page of its own for the schematic

## Context

Two reviewers read the home page on 22 December 2026.
They passed file paths, tasks and the sandbox before they saw an application in use.
The page had 9.8 screen heights at 1440 by 900 pixels and 13.9 at 390 by 844 pixels.
They did not know that the demonstration needs no board.
The first login looked like an account on a website.

## Decision

Put the application gallery directly after the first section.
Then show, in this order: updates, the build of an application, the sandbox, the hardware and the browser exercise.

Keep one statement and one link for each subject that another page owns:

- The file paths and the tasks join the sandbox section.
- The neural network section becomes one paragraph below the gallery.
- The crash report section becomes one sentence that links to the Debugging page.
- Key rotation stays on the Package management page.

Keep the interactive schematic under `#how-it-works`, in a closed `details` element.
Two architecture pages link to this anchor. A short script opens the element when the address has the anchor.
Without the script, the reader opens the element.

Write below **Try in browser** that no board is necessary, and that the account is temporary and stays in the browser.
The demonstration starts on a memory disk, so a reload removes the account.
State the exception, a saved disk, in the last section and link to its guide.
Use Calculator for the browser exercise, as in the browser tutorial.

Put the photograph of a tested panel in the `platforms` section, above the list of chips.
It replaces the large text "Xtensa, Arm and RISC-V". The link to the hardware test record is in the same column.
The caption must name the board and the application.
Until the maintainer supplies the photograph, show no stock or generated picture.

The other parts of 0049 stay in force.

## Alternatives

- Move the schematic to its guide. The guide is the better owner, but the links and the text of two architecture pages must change with it.
- Remove the sandbox section. The home page then makes a claim of isolation without an explanation.
- Put the photograph in the first section. The first section shows four screens that the visitor can open in the browser. A photograph would replace that selector.

## Impact on the design priorities

Device RAM, flash memory and processor time do not change.
The home page uses the existing capture files. The page weight limit of record 0032 still applies.

## Consequences

The schematic does not play until the reader opens it.
When the default disk of the demonstration changes, correct the two statements about the account.
`tests/build/home-page.test.mjs` checks the order, the statement below the button and the anchor.
