# Captures of the graphical shell

The `Screen` component (`src/components/Screen.astro`) shows these files at their real pixels. Decision record 0025 gives the rules.

## Source

- Build: a local build of the browser demonstration (`examples/wasm` of Platforms), in English. No deployment shows these revisions yet.
- Revisions:
  - [Applications e5c30e7](https://github.com/xila-project/applications/commit/e5c30e79ee08cf93bed07d2f29a0b4ea303569a1), the merge of xila-project/applications#559 on `main`. It contains the application layout changes of #560, #561 and #562. The build used `b5df271`, the last commit of that pull request, which has the same source tree.
  - [Core 2e7f5e0](https://github.com/xila-project/core/commit/2e7f5e0b890486135650dcc31cb6bf34ee117ced) and [Platforms 66e096d](https://github.com/xila-project/platforms/commit/66e096d0d2bbda77bd3a100150ca7d3bf8ba67a9), commits of the `main` branches on 21 December 2026.
  - A Cargo patch replaced the Git dependencies of Platforms on Core and Applications with these commits. The WebAssembly guests are built in Applications with its lock file, which selects [Core 8b6ffb3](https://github.com/xila-project/core/commit/8b6ffb338cd4f1502dba66487fd409c600a7f0e6).
- Time: from 20:32 to 21:04 UTC on 21 December 2026. All captures come from this one build.
- Browser: headless Chromium, viewport 480 x 320 pixels, device scale factor 1. 480 x 320 pixels is the display size of the WT32-SC01 boards. Chromium starts with `--autoplay-policy=no-user-gesture-required`, so that Synth can start the browser audio.
- Format: lossless WebP made from the PNG captures with Pillow (`lossless=True, method=6, exact=True`). The pixels are identical to the PNG captures.

| File                  | Content                                                                         |
| --------------------- | ------------------------------------------------------------------------------- |
| `desk.webp`           | First page of the desk, twelve application shortcuts                            |
| `desk-720x480.webp`   | Desk at 720 x 480 pixels, fourteen application shortcuts, for the home page     |
| `desk-600x400.webp`   | Desk at 600 x 400 pixels, for the home page                                     |
| `login.webp`          | Login card when no account exists yet                                           |
| `calculator.webp`     | Calculator showing 262144                                                       |
| `story-writer.webp`   | Story Writer after a story from the prompt "Once upon a time"                   |
| `terminal.webp`       | Terminal listing the entries of the root directory                              |
| `activity.webp`       | Activity at a 250 ms interval while Story Writer is open                        |
| `clock.webp`          | Clock with the time and the date in UTC                                         |
| `serpent.webp`        | Serpent, a game in progress at score 9                                          |
| `digits.webp`         | Digits after a handwritten 3                                                    |
| `file-manager.webp`   | File manager in the root directory                                              |
| `hardware-lab.webp`   | Hardware Lab with the virtual pin, not configured                               |
| `dashboard.webp`      | Dashboard with sample data                                                      |
| `home-assistant.webp` | Home Assistant with sample data                                                 |
| `pixel-painter.webp`  | Pixel Painter with a colour drawing of mountains and a sun, made with the brush |
| `tile-merge.webp`     | Tile Merge, a game in progress at score 20                                      |
| `text-editor.webp`    | Text Editor with four typed lines in an unsaved document                        |
| `synth.webp`          | Synth with the keyboard after the browser audio was enabled                     |
| `weather.webp`        | Weather with sample data for Paris                                              |

- `desk-720x480.webp` and `desk-600x400.webp` have another source:
  - Build: the [public demonstration](https://platforms.xila.dev/demonstrations/wasm/en/), deployed from [Platforms 7340a4b](https://github.com/xila-project/platforms/commit/7340a4ba35563f53d5634b376c6d12839c6df2f3). Its lock file selects [Core 8a19f85](https://github.com/xila-project/core/commit/8a19f8570bc37640c490409794ae1a9a77f41438) and [Applications 8f63995](https://github.com/xila-project/applications/commit/8f6399569645e81ad93fffd53dfb36a8da085185).
  - Time: 22:02 UTC on 23 December 2026.
  - Viewport: the size in the file name, with the side bar of the demonstration page hidden. The home page shows the system at these sizes, so the picture and the system have the same pixels.
- The values on these screens (memory, time, token rate, scores) are values of the browser demonstration at capture time. They are not measurements on a board.
- `activity.webp`: the browser heap grows when an allocation needs more memory and does not shrink. The memory share is the share of the heap that the page has taken from the browser, not of a fixed heap as on a board. The processor load showed 0 % in all captures of Activity, also with Story Writer or Serpent open. The chart shows this value as a flat line.
- `story-writer.webp`: the model chooses each token at random. The capture was selected from 200 generations, because it is a complete and grammatical story. Most stories stop in the middle of a sentence, when the context of the model is full.
- `clock.webp`: the status bar updates every 30 seconds. The capture was taken in the second half of a minute, so that the status bar and the application show the same minute.
- `weather.webp`: the page is scrolled by 6 pixels. The first card and the humidity bar are then complete. The visible area is too low for the bottom border of the second row.
- `digits.webp`: the displayed score applies to that drawing only.
- `dashboard.webp`, `home-assistant.webp` and `weather.webp`: the local build has no network access to a Grafana, Home Assistant or Open-Meteo server. A test build of each guest replaced the configuration and the first responses with fixed sample values:
  - Dashboard: a "Greenhouse" dashboard with three tank levels and three temperature series.
  - Home Assistant: a light, a temperature sensor, a pump and a media player.
  - Weather: a fixed geocoding response for Paris and a fixed forecast.

  The released packages do not contain these values.

- `hardware-lab.webp`: the guest was loaded from a file in developer mode. It queried the virtual pin without changing it.

## Update

When the graphical shell changes its look, capture all the files again with the same viewport, from a deployment or a local build with known commits. Update the revisions and the time above.
