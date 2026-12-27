# 0064. Lead Packages, Hardware and the documentation to the evaluation

- Status: Proposed. Changes the card action, the package page and the last tile of 0037, the marks of 0039 and the cards of 0048. 0069 supersedes the separate `/hardware/` page, removes the evaluation section from Hardware in item 1, and moves item 4 to `/reference/supported-hardware/#parts`.
- Date: 2026-12-24
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: installation over USB works from the package page, a package can request a permission, or Platforms measures the cost of each part

## Context

Two reviews of the live site found these problems:

- A buyer who enters on Packages or Hardware found no link to the evaluation. The documentation start page had it at the end of its last list.
- Orange marked a passed test on Hardware, and an error or a changed part on the other pages. Fourteen cards of the catalog had an orange line.
- The page of a package started on white in the light theme. An almost empty panel, "Install on a connected board", was next to the installation steps.
- The page of a package said "Capabilities: None requested". It suggested a permission system that does not exist.
- On a phone, the test table had four narrow columns with text on up to three lines.
- No page said that a device can leave out the parts that it does not need.

## Decision

1. **Next step.** Packages and Hardware end with "Evaluate Xila for your device": the evaluation steps, the five tests in one line each, and the address, as on Why Xila. `src/data/evaluation.ts` holds the lines for the three pages. The text says that the tests need no board until the third one. On the documentation start page, a link to the evaluation is above the three paths.
2. **Marks.** `--xila-passed` is green. It marks a passed hardware test only, and the word is always next to it. Orange stays for actions, the current item and a changed part.
3. **Test table on a phone.** The capability is above its three cells. No column is hidden and nothing scrolls sideways.
4. **Take only what your device needs.** Hardware shows the parts of the default build of the three tested boards, the size of each firmware image and four measured costs. The rows come from `BOARD_FEATURES` and `firmware-measurements.json`. `PART_COSTS` holds the costs, and a test compares them with the board guide of Platforms. The page says that large optional parts are behind Cargo features. It does not say that each optional part is. The rule of decision record 0015 of the workspace is that a part that is off adds no code and no static data, but some parts do not follow it yet. The open exceptions are in xila-project/platforms#510, xila-project/platforms#589, xila-project/platforms#298, xila-project/core#1006 and xila-project/applications#281.
5. **Package card.** The action is a text link with an arrow. The drawing of Shortcuts has a frame around its label.
6. **Package page.** The name and the capture are on the dark ground of the other first screens. "Try it in your browser" is the first panel, because it is the only way that needs no board and no tool. The next panel holds both ways to install. Installation over USB is one line until it works.
7. **Permissions.** The page of a package says that the application has the rights of the user who runs it. The installer requires an empty capability list.
8. **Your application.** The last tile shows the answer of an installation as text, not as a cut capture.
9. **Documentation cards.** Each card has one short line of prerequisites. The linked pages give the complete lists.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: `NextStep.astro` serves two pages. Four measured costs need an update when Platforms measures them again.

## Alternatives that were rejected

- A test table that scrolls sideways on a phone: rejected, because it hides the third board.
- A row for each Cargo feature: rejected. The list has more than 15 rows, and most features have no measured cost.
- Subtract two firmware images to give the cost of the parts: rejected, because the chips and the drivers also differ.

## Consequences

- When `CONNECTED_INSTALL_READY` is true, the page shows the panel for a connected board below the installation steps.
- The hardware page is longer. Its end repeats the action of Why Xila.

## References

- [Correct the website after the reviews by role](https://github.com/xila-project/website/issues/374).
- [Non-essential features behind Cargo features](https://github.com/xila-project/workspace/blob/main/documentation/decisions/0015-non-essential-features-behind-cargo-features.md).
