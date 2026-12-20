# Captures of the graphical shell

The `Screen` component (`src/components/Screen.astro`) shows these files at their real pixels. Decision record 0025 gives the rules.

## Source

- Build: a local build of the browser demonstration (`examples/wasm` of Platforms), in English. No deployment shows these revisions yet.
- Revisions: [Platforms d4973f0](https://github.com/xila-project/platforms/commit/d4973f0edb6c9f0423017eaa0c814b94d8d5083f), [Core 2e7f5e0](https://github.com/xila-project/core/commit/2e7f5e0b890486135650dcc31cb6bf34ee117ced) and [Applications d59f9d7](https://github.com/xila-project/applications/commit/d59f9d7b29e231436430e729b98ebf54fbad3c33), the head of the application layout pull requests (xila-project/applications#559 to #562). A Cargo patch replaced the Git dependencies of Platforms on Core and Applications with these commits.
- Time: from 22:44 to 23:02 UTC on 20 December 2026.
- Browser: headless Chromium, viewport 480 x 320 pixels, device scale factor 1. 480 x 320 pixels is the display size of the WT32-SC01 boards.
- Format: lossless WebP made from the PNG captures with Pillow (`lossless=True, method=6, exact=True`). The pixels are identical to the PNG captures.

| File                  | Content                                                                       |
| --------------------- | ----------------------------------------------------------------------------- |
| `desk.webp`           | First page of the desk, twelve application shortcuts                          |
| `desk-page-2.webp`    | Second page of the desk, Tile Merge and Weather                               |
| `login.webp`          | Login card when no account exists yet                                         |
| `calculator.webp`     | Calculator showing 262144                                                     |
| `story-writer.webp`   | Story Writer after a story from the prompt "Once upon a time"                 |
| `terminal.webp`       | Terminal listing the entries of `/devices`                                    |
| `activity.webp`       | Activity with the uptime, the tasks, the memory in use and the processor load |
| `clock.webp`          | Clock with the time and the date in UTC                                       |
| `serpent.webp`        | Serpent, a game in progress at score 0                                        |
| `digits.webp`         | Digits after a handwritten 3                                                  |
| `file-manager.webp`   | File manager in the root directory                                            |
| `hardware-lab.webp`   | Hardware Lab with the virtual pin, not configured                             |
| `dashboard.webp`      | Dashboard with sample data                                                    |
| `home-assistant.webp` | Home Assistant with sample data                                               |
| `pixel-painter.webp`  | Pixel Painter with a drawing made with the brush                              |
| `tile-merge.webp`     | Tile Merge, a game in progress at score 8                                     |
| `text-editor.webp`    | Text Editor with four typed lines in an unsaved document                      |

- The values on these screens (memory, time, token rate, scores) are values of the browser demonstration at capture time. They are not measurements on a board.
- `digits.webp`: the displayed score applies to that drawing only.
- `dashboard.webp` and `home-assistant.webp`: the browser has no network access to a Grafana or Home Assistant server. A test build of each guest replaced the configuration and the first responses with fixed sample values: three processor values and three chart series for Dashboard, and a light, a temperature sensor, a pump and a media player for Home Assistant. The released packages do not contain these values.
- `hardware-lab.webp`: the guest was loaded from a file in developer mode. It queried the virtual pin without changing it.

## Older captures

Two captures come from the [published browser example](https://platforms.xila.dev/demonstrations/wasm/en/) of [Platforms b2d4ef5](https://github.com/xila-project/platforms/commit/b2d4ef5da522ffd9bc73cee0806e580b9a2ff59e), from 15:03 to 15:10 UTC on 20 December 2026. The deployment record identifies the revision. The local build above cannot show their content: headless Chromium has no audio output, and the local build has no network access.

- `synth.webp` shows the keyboard after audio was enabled.
- `weather.webp` shows a search for Paris.

## Update

When the graphical shell changes its look, capture all the files again with the same viewport, from a deployment or a local build with known commits. Update the revisions and the time above.
