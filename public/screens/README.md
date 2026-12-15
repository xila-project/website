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
| `calculator.webp`   | Calculator with the result of 256 x 1024, 262144                              |
| `story-writer.webp` | Story Writer after a story from the prompt "Once upon a time"                 |
| `terminal.webp`     | Terminal after `ls /devices`                                                  |
| `activity.webp`     | Activity with the uptime, the tasks, the memory in use and the processor load |
| `clock.webp`        | Clock with the time and the date in UTC                                       |
| `serpent.webp`      | Serpent before the start of a game                                            |

The values on these screens (memory, time, token rate) are values of the browser demonstration at capture time. They are not measurements on a board.

## Update

When the graphical shell changes its look, capture all the files again with the same viewport, from a deployment with a known Platforms commit. Update the revision and the time above.
