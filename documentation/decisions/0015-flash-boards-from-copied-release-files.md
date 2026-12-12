# 0015. Flash boards from release files that the build copies

- Status: Accepted
- Date: 2026-12-06
- Source: Recorded (https://github.com/xila-project/website/issues/196)
- Crates: none
- Review trigger: GitHub release downloads send CORS headers, the nanoflash package stops receiving maintenance, or a supported board needs a protocol that nanoflash does not provide

## Context

The page "Install Xila on a board" asked the visitor to build the firmware. Platforms publishes the firmware, the storage image, the layout, the bootloader of the WT32 boards and two nanoflash manifests (install and update) for each board in its releases (platforms#310). The npm package nanoflash flashes these manifests over Web Serial with the `<nanoflash-button>` element. It checks the SHA-256 digest of every image before the first erase.

On 6 December 2026, a request for a release asset of GitHub answered with a redirect to `release-assets.githubusercontent.com`. Neither response had an `Access-Control-Allow-Origin` header, so a page cannot read a release asset.

## Decision

The build copies the board files of one pinned Platforms tag into `public/boards/` (`scripts/board-release.mjs`, run by `npm run docs:build`). The pin is `src/data/board-release.json`: the repository and the tag. Before the first Xila release, the tag is a development pre-release of Platforms, `development-<YYYY-MM-DD>-<short commit>`, published by the `Development board release` workflow of Platforms; from the 0.1 release on, the tag is the release tag (`v0.1.0`). The script downloads the two manifests of every board first, then every file they reference, compares each image with the SHA-256 digest of the manifests, and checks that each manifest names only files of its board and that the two manifests of a board name the same board. Any failure stops the build. Without a pinned tag, the script removes the staged files, and the page shows a note and the command-line steps.

The page loads `nanoflash` 0.1.3 (exact version) from npm. It creates one `<nanoflash-button>` for each action (Install and Update firmware) when its slot becomes visible, so the manifest and the WebAssembly module of a protocol are not fetched for a visitor who never selects the board. A staged development tag gets a visible label that names the tag and the commit. The page adds a next step for the errors that the library reports (port in use, wrong chip, no answer, disconnection, digest mismatch).

The environment variable `XILA_BOARD_RELEASE_DIRECTORY` stages the complete boards of a local directory, for example a Platforms CI artifact, with the tag `local`. This lets a maintainer test the flasher before a pre-release is published.

## Impact on the design priorities

- RAM, flash memory and CPU time of the device: none. The browser flashes the same images as the command line.
- Page weight: 15.6 KB of JavaScript (6.1 KB gzip) on this page only. A visible flasher then loads the module of its protocol: 11.5 KB of JavaScript and 0.65 to 0.70 MB of WebAssembly (0.23 to 0.25 MB gzip). The site grows by about 21 MB of board files, which a browser downloads only when it flashes.
- Security and stability: the pin fixes the files, the build verifies them, and the library verifies the digests again before it erases. The hash of the pin changes with each release, so a change of the released files shows in a pull request. The site never receives the data of the visitor.
- Maintainability: one data file and one script. No server, no proxy, no external service.

## Alternatives that were rejected

- Fetching the release assets from the browser: rejected. They send no CORS headers.
- A proxy: rejected. The site stays static, and a proxy adds a service to run.
- `esptool-js` for the Espressif boards: rejected. It does not flash the Arduino Nano 33 BLE, which needs SAM-BA, and it does not read the manifests of Platforms. nanoflash covers all three boards with one manifest format.
- Loading the flasher on page load: rejected. It downloads 0.23 MB or more for visitors who only read.

## Consequences

Until the first Platforms pre-release is published, the pin keeps `tag: null`, the build stages nothing, and the page shows the command-line steps only. Each development pre-release then needs one pull request that sets the tag; at the 0.1 release, one pull request switches the pin to the release tag. The flasher needs a Chromium-based browser (Web Serial). Other browsers see a message and the command-line steps. The bundle contains the WebAssembly modules of the AVR protocol and of the layout checker, which no page loads, so they only add to the published size.

## References

- `scripts/board-release.mjs`, `scripts/board-flasher.mjs`, `src/components/BoardFlasher.astro`.
- https://github.com/xila-project/website/issues/196.
- https://github.com/xila-project/platforms/issues/304.
- https://github.com/xila-project/platforms/pull/310.
