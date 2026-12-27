# 0057. Start the real system in the first screen and give each argument a figure

- Status: Proposed. Changes the home page parts of 0025, 0028, 0049, 0050 and 0055. 0059 supersedes the first picture, the order of the page and the place of the schematic. 0061 supersedes the grounds, the geometry of the first screen, the captures and the update figure. 0070 moves the map into the build section, removes the figure of the reach of an application and records a page height above the length rule. 0071 moves the limits of the update figure to the last section.
- Date: 2026-12-23
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a recorded package update on a board, a stable release, or a photograph of a tested board

## Context

The strongest arguments of Xila were in long paragraphs. The first screen had six links next to small captures. Each section repeated its limits, so a reader saw more limits than functions. A white header was above a dark first screen.

A review also found that the first phone screen did not name the licence or the language, and that the Datasheet switch used room there.

## Decision

The home page has one argument in each section, and each argument has a figure.

1. **First screen.** The heading names the category. The first action starts the browser version in the drawn panel, and a line joins the action to the panel. The second action opens the integration page.
2. **Applications.** Six captures with the archive size of each package. Two captures have their real size. One sentence under the grid says that the pictures come from the browser version and links to the applications that ran on a board.
3. **System map.** The map of record 0056.
4. **Update.** The firmware image and one package as squares of 4 KiB, at true proportion. The text says which firmware image it is and what the image does not contain.
5. **One file.** The code of the template and the three hosts of the same `.wasm` file. The board has the mark "Board test pending", because no run of a user file on a board is recorded.
6. **Trust.** One figure: the chain of keys ends in the application, and the application reaches what a guest can open. The schematic stays under `#how-it-works`.
7. **Comparison.** Three columns of the table of record 0044. One sentence says when LVGL with ESP-IDF is enough, and one names Tock and Toit. Both pages read `src/data/update-methods.ts`.
8. **Boards.** The tested boards with their last result, then the number of other targets. The hardware page names them. The drawings of the two touch panels show the capture of the desk, here and on the hardware pages.
9. **Next step.** One main action, three links, the release status and what does not exist yet.

These rules apply:

- **Start on demand.** The page loads no part of the demonstration before the click. The note gives the size of the download and says that it includes the disk image. The build measures this size on the server, because it changes with each deployment.
- **Length.** The page is not higher than about 8,500 pixels at 1440 by 900 pixels, and about 9,500 pixels at 390 by 844 pixels. At the first size, no section is higher than the window, except the applications and the system map. On a phone, the applications are two rows that scroll to the side, and the footer has lower rows.
- **Composition.** Only the boards have a heading on the left and a paragraph on the right. In the other sections, the heading is above the figure or is a part of it. Figures use the left and right edges of the text.
- **Captures.** The four small captures of the applications use the width that they have. This is an exception to the whole-number scale of record 0025, for this page only.
- **System map.** The stage is pinned only from 1100 pixels of width and between 890 and 1100 pixels of height. The map uses the full width of the page, and a taller window shows an empty area below a pinned stage. From 700 to 1099 pixels, the controls and the caption are next to the narrow map.
- **Size of the panel.** The browser version draws one pixel for each CSS pixel, so each scale makes it blurred. The panel has 720 by 480, 600 by 400 or 480 by 320 pixels, and nothing scales it. There is one capture for each size, so the picture and the running system have the same pixels. When the panel is narrower than 480 pixels, in Datasheet mode and without the script, the action opens the demonstration page.
- **State.** The page cannot see what the system in the frame does. The text below the panel is true before, during and after the start. The system does not continue to run when Datasheet mode hides the panel.
- **Keyboard.** The system takes the focus after it starts, but only when the reader did not go to another part of the page. A link after the frame leads out of it, because Xila uses the Escape key.
- **Numbers.** Sizes, counts and test results come from the registry, the measured build and the hardware data. When the build cannot read the registry, the page shows no number.
- **Limits.** The page says each limit one time, beside the claim that needs it. The table of the comparison does not repeat the limit of the update section. The other limits are in the last section and on the linked pages.
- **Header.** On this page, the header takes the ground of the section below it. Its "Try Xila" menu has an outline, because the first screen has the main action.
- **Datasheet switch.** It is below the first screen at all widths, not in the header. Datasheet mode hides the jokes, the captures and the drawings.
- **Page weight.** `index.mdx` imports the sections, not `Hero.astro`. All documentation pages load the styles of `Hero.astro`, so the home page made each of them heavier. `MarkdownContent.astro` puts the sections outside the documentation styles.
- **Movement.** The panel turns on one time, and the map plays its sequences. No other part moves without the reader. With reduced motion, all parts are still.

The page shows drawings of the boards. No photograph of a tested board exists that the project can publish.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: the page has one component for each section. The build makes requests to `platforms.xila.dev` for the download size. A failure gives a warning and removes the number.

## Alternatives that were rejected

- Start the system when the page opens: rejected. It downloads more than 2 MiB before the reader asks for it.
- Type the download size in the text: rejected. The first estimate did not include the disk image and was too small.
- Show the full comparison on the home page: rejected. The Why Xila page owns it.
- Put the home page in the Markdown content: rejected. The documentation styles change the text sizes there.
- Say that no other system does this: rejected. Tock isolates applications, and Toit updates them separately. The page names both.
- Keep the limits in each section: rejected. The reader then sees the same limits several times.
