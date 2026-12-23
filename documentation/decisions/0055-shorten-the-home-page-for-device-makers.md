# 0055. Shorten the home page and state what stops an evaluation

- Status: Proposed, with the home page items superseded by 0057
- Date: 2026-12-23
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a recorded package update on a board, or a photograph of a tested panel

## Context

A reader who decides if a team tests Xila stopped at a shell command and at a paragraph about neural networks on the home page. The list of missing parts was near the end of the integration page. The test status of package updates was below the claim that it limits.

## Decision

On the home page:

- Remove the paragraph that installs Dashboard in the browser demonstration. The package page has the same steps.
- Remove the neural network paragraph below the gallery. This supersedes that item of record 0050.
- Put the test status of package updates directly below the headline of the updates section.
- Say in one sentence, without Rust terms, what the watchdog does.

On the integration page, put "What does not exist" directly after the introduction. Give the tests of the team as an ordered list with a result that stops the evaluation.

On the Why Xila page, put the two browser applications after the argument for device makers.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: less text to keep correct.

## Alternatives that were rejected

- Remove the two browser applications from the Why Xila page: rejected. Teachers use them.
- Remove the Rust excerpt from the home page: rejected. It shows that the template is short.
