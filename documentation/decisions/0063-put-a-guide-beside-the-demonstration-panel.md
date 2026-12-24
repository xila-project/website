# 0063. Put a guide beside the demonstration panel

- Status: Proposed. Supersedes the default panel size of 0054 and the place of the crash test steps of 0058.
- Date: 2026-12-24
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: the browser version draws sharp pixels at a larger scale, or the simulated board changes its height

## Context

Two reviews of the live site found the same problem on `/demonstration/`. In a window of 1440 by 900 pixels, the panel of 480 by 320 pixels used 13% of the page. The other part was empty. The page did not say what to do after the login, and it had no next step for a company that evaluates Xila.

## Decision

1. **Stage and guide.** From a width of 1024 pixels, the panel is on a stage and a guide is beside it. The guide has a quick tour and the crash test. The line below it links to the evaluation. The tour ends with a package from the registry, because the signed package is the first argument of the site.
2. **Panel size.** The default view is a large panel: 720 by 480 pixels, or 960 by 640 pixels in a window of at least 1500 by 900 pixels. "Board size" shows 480 by 320 pixels. "Fill window" stays. The page gives the current size in pixels and the size of the boards. A window that is narrower than 1180 pixels or lower than 700 pixels does not offer the large panel.
3. **No scale.** Each pixel of Xila is one CSS pixel. A frame of 480 by 320 pixels with a scale of 2 was tested in Chromium on 24 December 2026: the browser smooths the edges of the pixels. The page cannot change this, because the canvas is in a document of another origin. A larger panel shows more content, not larger content.
4. **Views.** A view changes the style of the frame only, as in 0054. It does not move or reload the frame.
5. **Phone.** The frame fills the window. A button opens the guide above the frame, with one step and its title at a time, and moves the focus to it. The guide is before the frame in the document, so the Tab key reaches the steps first. The warning that a reload or a new start deletes the temporary account stays visible. The link to the evaluation is below the frame. The address `#crash-test` opens the crash test.
6. **Start as a product.** With `PRODUCT_START` of 0061, the guide has a third part. Its button loads the frame with `?start=dashboard`. The address `/demonstration/?start=dashboard` does the same, and the home page links to it. The large panel is then 496 pixels high, because the two rows of the simulated board end there. A higher panel has an empty lower part. This start has no login and no file upload, so the tour and the crash test then ask the reader to go back to the desktop first. "Back to the desktop" removes `start` from the address. While the constant is off, the page does not show this part.
7. **Without JavaScript.** The page shows only the notice and its link. The panel and the guide cannot work.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: one list of steps for each part serves the wide and the narrow layout.

## Alternatives that were rejected

- Scale the frame by 2: rejected, see item 3. The Platforms repository can allow it with `image-rendering: pixelated` on its canvas.
- Keep the steps in a strip above the panel: rejected on a wide window. The strip takes height, and the space beside the panel is free.
