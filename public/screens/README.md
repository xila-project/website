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

| File                                | Content                                                                            |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| `desk.webp`                         | First page of the desk, twelve application shortcuts                               |
| `login.webp`                        | Login card when no account exists yet                                              |
| `calculator.webp`                   | Calculator showing 262144                                                          |
| `story-writer.webp`                 | Story Writer after a story from the prompt "Once upon a time"                      |
| `terminal.webp`                     | Terminal listing the entries of the root directory                                 |
| `clock.webp`                        | Clock with the time and the date in UTC                                            |
| `serpent.webp`                      | Serpent, a game in progress at score 9                                             |
| `digits.webp`                       | Digits after a handwritten 3                                                       |
| `file-manager.webp`                 | File manager in the root directory                                                 |
| `home-assistant.webp`               | Home Assistant with sample data                                                    |
| `package-install-600x400.webp`      | Terminal after the installation of Home Assistant 0.4.2 from the registry          |
| `dashboard.webp`                    | Dashboard with the simulated packaging line, for the catalog                       |
| `dashboard-greenhouse.webp`         | Dashboard with sample data of a greenhouse, for Why Xila                           |
| `dashboard-line-720x496.webp`       | Dashboard with the simulated packaging line, for the first screen of the home page |
| `dashboard-line-600x496.webp`       | The same dashboard at 600 x 496 pixels                                             |
| `dashboard-line-480x496.webp`       | The same dashboard at 480 x 496 pixels                                             |
| `dashboard-greenhouse-720x480.webp` | Dashboard with sample data of a greenhouse, for the home page                      |
| `pixel-painter.webp`                | Pixel Painter with a colour drawing of mountains and a sun, made with the brush    |
| `tile-merge.webp`                   | Tile Merge, a game in progress at score 20                                         |
| `text-editor.webp`                  | Text Editor with four typed lines in an unsaved document                           |
| `synth.webp`                        | Synth with the keyboard after the browser audio was enabled                        |
| `weather.webp`                      | Weather with sample data for Paris                                                 |
| `hardware-lab.webp`                 | Hardware Lab with the virtual line `pin0` set as a low output                      |

- `dashboard.webp` and the captures `dashboard-line-*.webp` have another source:
  - Build: the [published browser demonstration](https://platforms.xila.dev/demonstrations/wasm/en/), deployed from [Platforms f8f44aa](https://github.com/xila-project/platforms/commit/f8f44aad). The page of this version answers the requests of Dashboard with simulated data.
  - Application: Dashboard 0.4.2, which this version contains.
  - Time: 12:17 UTC on 24 December 2026.
  - `dashboard-line-*.webp`: the start with `?start=dashboard`, in a viewport of the size in the file name. The two rows of the board end at 496 pixels, so the page has no scroll.
  - `dashboard.webp`: Dashboard, opened from the desktop, in a viewport of 480 x 320 pixels. The first row is complete, and the second row starts below it.
  - The captures hide the button of the page for its help panel, because it is not a part of Xila.
- `dashboard-greenhouse-720x480.webp` and `package-install-600x400.webp` have another source:
  - Build: the [published browser demonstration](https://platforms.xila.dev/demonstrations/wasm/en/), deployed from [Platforms addbff5](https://github.com/xila-project/platforms/commit/addbff53b5f5d40be65d0a2d69513bb6ba1cff6d).
  - Applications: Dashboard 0.4.2 and Home Assistant 0.4.2, installed from the registry with `package install`.
  - Time: from 23:32 to 23:38 UTC on 23 December 2026.
  - Viewport: the size in the file name. The capture hides the button of the page for its help panel, because it is not a part of Xila.
  - Sample data: the test browser answered the requests of Dashboard to `https://grafana.example` with fixed sample values. The application has no change. The released packages do not contain these values.
- `hardware-lab.webp` has another source. The capture shows version 0.1.1, installed from the registry with `package install` in the [published browser demonstration](https://platforms.xila.dev/demonstrations/wasm/en/) on 23 December 2026 at 22:39 UTC. The page draws a button for its help panel over the screen. The capture hides this button, because it is not a part of Xila.
- The values on these screens (time, token rate, scores) are values of the browser demonstration at capture time. They are not measurements on a board.
- `story-writer.webp`: the model chooses each token at random. The capture was selected from 200 generations, because it is a complete and grammatical story. Most stories stop in the middle of a sentence, when the context of the model is full.
- `clock.webp`: the status bar updates every 30 seconds. The capture was taken in the second half of a minute, so that the status bar and the application show the same minute.
- `weather.webp`: the page is scrolled by 6 pixels. The first card and the humidity bar are then complete. The visible area is too low for the bottom border of the second row.
- `digits.webp`: the displayed score applies to that drawing only.
- `dashboard.webp`, `home-assistant.webp` and `weather.webp`: the local build has no network access to a Grafana, Home Assistant or Open-Meteo server. A test build of each guest replaced the configuration and the first responses with fixed sample values:
  - Dashboard: a "Greenhouse" dashboard with three tank levels and three temperature series.
  - Home Assistant: a light, a temperature sensor, a pump and a media player.
  - Weather: a fixed geocoding response for Paris and a fixed forecast.

  The released packages do not contain these values.

## Update

When the graphical shell changes its look, capture all the files again with the same viewport, from a deployment or a local build with known commits. Update the revisions and the time above.
