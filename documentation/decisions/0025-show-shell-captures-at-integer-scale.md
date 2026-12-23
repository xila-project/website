# 0025. Show captures of the shell at an integer scale

- Status: Accepted, with an exception for the home page in 0057
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/263)
- Crates: none
- Review trigger: a supported board has a display that is not 480 x 320 pixels, the graphical shell gets a light theme, or the browsers that the site supports lose the CSS `round()` function

## Context

The site shows captures of the graphical shell, for example the desk on the home page (record 0020). A capture has 480 x 320 pixels, the display size of the WT32-SC01 boards. The shell draws text and icons with single pixels. When a browser scales a capture by a factor that is not an integer, for example 1.4, it blends neighbour pixels. Text becomes blurred, and the capture no longer shows what the board shows.

Record 0023 makes concept B ("Signal paths") the visual base of the site and takes the rule for pixel-exact screens from concept A ("Datasheet"). Concept A shows each capture at its size or at an exact integer scale, with nearest-neighbour scaling, on a dark ground. Concept B shows each capture in a dark bezel. Where the two concepts differ in look, the site uses concept B.

## Decision

- The `Screen` component (`src/components/Screen.astro`) shows every capture of a Xila display. Pages do not put a capture in a plain `img` element.
- From a viewport width of 1024 pixels (64rem), the capture is shown at the largest integer scale that fits the column, up to the `maximumScale` property (default 2). The browser uses nearest-neighbour scaling (`image-rendering: pixelated`). The CSS `round()` function calculates the scale from the width of the component (`100cqi`), so the rule needs no script.
- Below 1024 pixels, the capture is shown at its size. When the column is narrower than the capture, the capture shrinks with smooth scaling. A phone of 390 pixels cannot show 480 pixels, and nearest-neighbour scaling by a factor below 1 drops whole rows and columns of pixels.
- The capture stands in the dark bezel of concept B: a `#0a0a0c` frame, a 2 pixel `#2e3031` border, a 16 pixel radius (10 pixels below 640 pixels) and the same shadow. The frame is the same in both themes, because the shell has one dark theme. The capture keeps square corners.
- The captures are in `public/screens/` as lossless WebP. `public/screens/README.md` names the deployment, the Platforms commit, the time and the browser of the capture. A capture without a known revision is not added.
- The first captures come from concept A. They are captures of the browser demonstration of Platforms commit `0accdb4`, taken on 15 December 2026. Their pixels were compared with the PNG captures and are identical.

## Impact on the design priorities

- RAM, flash memory, CPU time: no impact on the devices.
- Page weight: the nine captures are 1,950 to 5,862 bytes each. A page loads only the captures that it shows, and the component loads them lazily unless `priority` is set.
- Security and stability: no impact.
- Maintainability: one component holds the scaling rule. A page gives only the path, the alternative text and an optional caption.

## Alternatives that were rejected

- Scale the capture to the width of the column: rejected. A factor that is not an integer blurs the text of the shell.
- Export captures at 2x and 3x: rejected. The browser demonstration draws at 480 x 320 pixels (record 0020), so a larger export only repeats pixels and makes the files larger.
- The light stage with an 8 pixel grid of concept A: rejected. Concept B has a dark bezel, and the site follows concept B where the two concepts differ in look (record 0023).
- Calculate the scale in a script: rejected. CSS can do it, and the capture must have its final size before a script runs, to prevent a layout shift.

## Limits

- With a display scale that is not an integer, for example 125% on a laptop, one CSS pixel is not a whole number of device pixels. The browser then scales the capture by 1.25 or 2.5 device pixels for each capture pixel. Nearest-neighbour scaling keeps the edges sharp, but some rows of pixels are one device pixel thicker than others.
- A browser without the CSS `round()` function (before Chrome 125, Firefox 118 or Safari 15.4) shows the capture at scale 1.

## Consequences

- When the graphical shell changes its look, capture all files in `public/screens/` again and update their README.
- The home page hero still shows `public/screenshots/graphical-shell-desk.webp` with the border of record 0020. The redesign of the home page (issue 263) replaces it with this component.

## References

- `src/components/Screen.astro`, `public/screens/README.md`.
- `src/content/docs/explanation/architecture/executables/graphical_shell.mdx`, the first page that uses the component.
- Records 0020 and 0023.
