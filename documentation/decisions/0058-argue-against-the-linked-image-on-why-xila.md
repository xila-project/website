# 0058. Argue against the linked image on Why Xila and prove it with a crash

- Status: Proposed. Changes the page parts of 0044 and the header rule of 0057. 0059 supersedes the form of the regulation and comparison sections. 0060 supersedes the separate button styles of item 9. 0070 supersedes the name and the address of the page and the file of item 10, moves the crash proof of item 3 to the home page and moves the engine limit of item 4 to the security page.
- Date: 2026-12-23
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a recorded package update or crash test on a board, a stable release, or a change of the Cyber Resilience Act

## Context

A device maker compares Xila with "LVGL on ESP-IDF or Zephyr". Why Xila described Xila first and put this comparison in a paragraph below a table. The strongest argument was a claim without a proof: an application cannot damage the system.

The page also used the style classes of the home page. A change of the home page moved the first screen of Why Xila by 144 pixels and removed the style of a button.

## Decision

1. **Start from the present method.** The first screen shows the parts that one change rebuilds, with a linked image and with Xila. The reader can select a change where Xila has no advantage: a new display driver.
2. **One argument and one figure for each section.** Each fact about another system links its official documentation or a source file at a fixed commit.
3. **Prove the isolation.** The page shows an application of 59 bytes that writes outside its memory, and the real answer of the browser version. The reader can download this application and do the test again.
4. **State the limit next to its claim, one time.** The captures and the crash come from the browser version, not from a board. The browser version uses another WebAssembly engine than the WT32 boards.
5. **Regulation.** The page quotes four duties of the Cyber Resilience Act with their articles. Next to each duty, it says what Xila has or does not have. It states no conformity, gives no legal advice and does not say which duties apply to Xila.
6. **When not to choose Xila.** The page lists the cases where another system is better. The first screen links to this list.
7. **Answer "I can add an engine myself".** The page agrees: a team can add a WebAssembly engine to ESP-IDF and get the same isolation. Then it names the parts that this team must still write, and only parts that exist in Xila. This section replaces the steps of an installation, which repeated the comparison.
8. **One next step.** The last section gives the five tests of the evaluation and tells the reader to stop at the first failure.
9. **Own styles.** `src/styles/landing.css` holds the frame, the grounds and the actions of the landing pages other than the home page. It has the look of `home.css` and does not use its classes.
10. **Own sections.** `why-xila.mdx` imports the sections, as `index.mdx` does. Documentation pages do not load their styles.
11. **Header.** The header is a part of the dark first screen, as on the home page. The same script selects its ground.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: two style files have similar rules. A change of the look needs both. In return, a change of one page cannot break the other one.

## Alternatives that were rejected

- Say that a signature is the advantage: rejected. ESP-IDF and FreeRTOS verify signatures too.
- Say that only Xila isolates applications: rejected. Zephyr, Tock and Toit have their own methods.
- Show an estimated cost or saving for a team: rejected. The project has no measured value.
- Keep the module of the crash as a file in `public/`: rejected. A short data address keeps the text and the file in one place.
