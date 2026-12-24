# 0067. Correct the visual faults of the landing pages and of the demonstration

- Status: Proposed. Changes the tagline of a phone of item 5 of 0060, the reduced motion of item 4 of 0061, the guide on a phone of item 5 and the actions of item 6 of 0063, and the drawings of the boards and the place of the legend of 0039.
- Date: 2026-12-24
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a photograph of a board, or another first capture in the catalog

## Context

A design review of the live site found these faults:

- The preview of Dashboard in the catalog cut its second row of tiles.
- At 1440 by 900 pixels, the quick tour of the demonstration cut its last note. "Start Dashboard" stayed the first action while Dashboard was running.
- In the light theme, Why Xila and Hardware had a black band in the middle of the page. The summary of the integration guide was black too.
- The drawings of the two WT32 panels and of the Arduino Nano 33 BLE did not look like one set, and a grey part had no name.
- On a phone, each documentation page had a line about Xila above its actions. The guide of the demonstration had an empty strip beside its text, and a tap drew a focus ring.
- Hardware and Packages had a hidden title and a headline with the same text. An open package had the title of the catalog.
- The legend of the marks on Hardware was far from the marks.
- With reduced motion, the map of the system lost its six sequences, and its lamp was on without a reason.

## Decision

1. **Preview of Dashboard.** The catalog and the page of the package show the capture of 720 by 496 pixels, which ends after the second row. A preview shows a capture of another shape completely.
2. **Demonstration.** The tour fits in a window of 1440 by 900 pixels. While Dashboard runs, "Back to the desktop" is the first action and the other button says "Restart Dashboard". The page knows which start it loaded. It does not know what the reader does in the frame.
3. **Guide on a phone.** The two buttons of the steps are on the line of the title, so the text has the full width. Each button is 44 by 44 pixels. A tap on "Guide" moves the focus without a ring. A keyboard still shows the ring.
4. **Grounds.** Only the first screen and the last section of a landing page are dark in the light theme. Two sections with the same ground have a line between them. A drawing for a dark ground is a card with round corners, as the map of the system. The summary of the integration guide has the muted ground of each theme.
5. **Boards.** All drawings have the same graphite body, grey parts and an orange light. The three tested boards have their USB connector on the right, with its name. The name is hidden where the drawing is too small to read it.
6. **Tagline.** Only the footer of a documentation page says what Xila is.
7. **One title.** The headline of Hardware and of Packages is the `h1` of the page. An open package has its own `h1`, and its sections start at `h2`. The demonstration keeps its hidden `h1`, because the panel needs the height.
8. **Legend.** The meaning of a filled mark, of a ring and of a dashed ring is in the disclosure of each tested board, above the marks.
9. **Reduced motion.** The six sequences stay. The map starts after the boot and never plays. A tab shows the first step of its sequence, and the button "Next" shows the next step. Each step changes the map or its text. No signal moves.
10. **Lamp and switch.** They are off until the sequence that uses them, also without a script.
11. **Sizes on Packages.** The bar has the signal colour for the package of the example only. The other packages are grey.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: one capture and one component parameter are gone.

## Alternatives that were rejected

- Capture Dashboard again at 480 by 320 pixels: rejected. A row is 208 pixels high, so two rows do not fit.
- Detect from the page that Dashboard stopped in the frame: rejected. The frame has another origin and sends no message.
- Name the display, the chip and the size on each drawing: rejected. The card already gives them as text.
- A visible title above the demonstration: rejected. It takes height from the panel.
