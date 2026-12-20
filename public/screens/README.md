# Captures of the graphical shell

The `Screen` component (`src/components/Screen.astro`) shows these files at their real pixels. Decision record 0025 gives the rules.

## Source

- Deployment: the browser demonstration at `https://platforms.xila.dev/`, in English.
- Revision: Platforms commit `0accdb4d06adb0177edc1125d4781ff7f8bc3487`. The GitHub Pages deployment of this commit ended at 11:26 UTC on 15 December 2026. The captures were taken from 14:15 to 14:38 UTC on the same day, before the next deployment. The deployment itself does not show its revision.
- Browser: headless Chromium, viewport 480 x 320 pixels, device scale factor 1. 480 x 320 pixels is the display size of the WT32-SC01 boards.
- Format: lossless WebP made from the PNG captures with Pillow (`lossless=True, method=6, exact=True`). The pixels are identical to the PNG captures.

| File                | Content                                                                       |
| ------------------- | ----------------------------------------------------------------------------- |
| `desk.webp`         | First page of the desk, twelve application shortcuts                          |
| `desk-page-2.webp`  | Second page of the desk, Tile Merge and Weather                               |
| `login.webp`        | Login card when no account exists yet                                         |
| `calculator.webp`   | Calculator showing 262144                                                     |
| `story-writer.webp` | Story Writer after a story from the prompt "Once upon a time"                 |
| `terminal.webp`     | Terminal listing the entries of `/devices`                                    |
| `activity.webp`     | Activity with the uptime, the tasks, the memory in use and the processor load |
| `clock.webp`        | Clock with the time and the date in UTC                                       |

The values on these screens (memory, time, token rate) are values of the browser demonstration at capture time. They are not measurements on a board.

## Update

When the graphical shell changes its look, capture all the files again with the same viewport, from a deployment with a known Platforms commit. Update the revision and the time above.

## Application captures, 20 December 2026

These captures use the 480 by 320 pixel browser canvas at scale 1 in English.
The browser ran without a window. The lossless WebP files match the canvas
captures pixel for pixel. The times below use UTC.

From 15:03 to 15:10 the [published browser example](https://platforms.xila.dev/demonstrations/wasm/en/)
ran [Platforms b2d4ef5](https://github.com/xila-project/platforms/commit/b2d4ef5da522ffd9bc73cee0806e580b9a2ff59e).
The deployment record identifies the revision.

- `dashboard.webp` and `home-assistant.webp` show version 0.4.1 of each application. The browser loaded signed packages from the registry. The network responses used the [Dashboard](https://github.com/xila-project/applications/tree/ef5fa66e479bbb6e1f1b7e8f66d6a9966671f9e9/executables/dashboard/tests/fixtures) and [Home Assistant](https://github.com/xila-project/applications/tree/ef5fa66e479bbb6e1f1b7e8f66d6a9966671f9e9/executables/home_assistant/tests/fixtures) test data. Dashboard used the two processor panels. The range samples were divided by 200 to supply fractions.
- `digits.webp` shows a handwritten 3. The displayed score applies to that drawing only.
- `synth.webp` shows the keyboard after audio was enabled.
- `pixel-painter.webp` shows a drawing made with the brush.
- `file-manager.webp` shows the root directory.
- `tile-merge.webp` shows a game in progress. `weather.webp` shows a search for Paris.

At 15:10 a local browser build of [Platforms 0189913](https://github.com/xila-project/platforms/commit/01899139961e99171d22346d46dde0ec25435c32) used the same browser disk image.
`hardware-lab.webp` shows the [Hardware Lab guest](https://github.com/xila-project/applications/tree/ef5fa66e479bbb6e1f1b7e8f66d6a9966671f9e9/executables/hardware_lab) in developer mode. It queried the virtual pin without changing it.

From 16:04 to 16:08 the published browser example ran [Platforms 6493f88](https://github.com/xila-project/platforms/commit/6493f883447ba1373727df62f077bfacdf575d1a). The deployment record identifies the revision.
`serpent.webp` shows a game in progress at score 4. `text-editor.webp` shows four typed lines in an unsaved document.
