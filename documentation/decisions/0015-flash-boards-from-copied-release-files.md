# 0015. Flash boards from release files that the build copies

- Status: Accepted, with the button and loading superseded by 0033
- Date: 2026-12-06
- Source: Recorded (https://github.com/xila-project/website/issues/196)
- Crates: none
- Review trigger: GitHub release downloads send CORS headers, the nanoflash package stops receiving maintenance, or a supported board needs a protocol that nanoflash does not provide

## Context

The page "Install Xila on a board" asked the visitor to build the firmware. Platforms publishes the firmware, the storage image, the layout, the bootloader of the WT32 boards and two nanoflash manifests (install and update) for each board in its releases (platforms#310). The npm package nanoflash flashes these manifests over Web Serial with the `<nanoflash-button>` element. It checks the SHA-256 digest of every image before the first erase.

On 6 December 2026, a request for a release asset of GitHub answered with a redirect to `release-assets.githubusercontent.com`. Neither response had an `Access-Control-Allow-Origin` header, so a page cannot read a release asset.

## Decision

The build copies the board files of one pinned Platforms tag into `public/boards/` (`scripts/board-release.mjs`, run by `npm run docs:build`). The pin is `src/data/board-release.json`: the repository, the tag, and the SHA-256 digests of the manifest and layout files of that tag. Before the first Xila release, the tag is a development pre-release of Platforms, `development-<YYYY-MM-DD>-<short commit>`, published by the `Development board release` workflow of Platforms; from the 0.1 release on, the tag is the release tag (`v0.1.0`). The script downloads the two manifests of every board first, then every file they reference, compares each image with the SHA-256 digest of the manifests, and compares each downloaded manifest and layout file with the digest of the pin, so a replaced release asset fails the build. It also checks that each manifest names only files of its board and that the two manifests of a board name the same board. Any failure stops the build. Without a pinned tag, no digests are needed: the script removes the staged files, and the page shows a note and the command-line steps.

The page loads `nanoflash` 0.3.3 (exact version) from npm. It creates one `<nanoflash-button>` for each action (Install and Update firmware) when its slot becomes visible, so the manifest and the WebAssembly module of a protocol are not fetched for a visitor who never selects the board. The page imports `nanoflash` only when board files are staged, so a build without a pinned tag emits no `nanoflash` script. A staged development tag gets a visible label that names the tag and the commit. The page adds a next step for the errors that the library reports (port in use, wrong chip, no answer, disconnection, digest mismatch).

The environment variable `XILA_BOARD_RELEASE_DIRECTORY` stages the complete boards of a local directory, for example a Platforms CI artifact, with the tag `local`. This lets a maintainer test the flasher before a pre-release is published.

## Impact on the design priorities

- RAM, flash memory and CPU time of the device: none. The browser flashes the same images as the command line.
- Page weight: 15.6 KB of JavaScript (6.1 KB gzip) on this page only. A visible flasher then loads the module of its protocol: 11.5 KB of JavaScript and 0.65 to 0.70 MB of WebAssembly (0.23 to 0.25 MB gzip). The site grows by about 21 MB of board files, which a browser downloads only when it flashes.
- Security and stability: the pin fixes the files, the build verifies them, and the library verifies the digests again before it erases. The pin stores the SHA-256 digest of every manifest and layout file of the tag, and the build rejects any downloaded manifest or layout file whose digest differs, so replaced release assets fail the build and show in a pull request. The site never receives the data of the visitor. The site sets no Content Security Policy today; a future policy needs at least `script-src 'self' 'wasm-unsafe-eval'`, because `nanoflash` compiles its WebAssembly with `WebAssembly.instantiateStreaming`, and the flasher files are self-hosted on purpose, with no third-party CDN.
- Maintainability: one data file and one script. No server, no proxy, no external service.

## Alternatives that were rejected

- Fetching the release assets from the browser: rejected. They send no CORS headers.
- A proxy: rejected. The site stays static, and a proxy adds a service to run.
- `esptool-js` for the Espressif boards: rejected. It does not flash the Arduino Nano 33 BLE, which needs SAM-BA, and it does not read the manifests of Platforms. nanoflash covers all three boards with one manifest format.
- Loading the flasher on page load: rejected. It downloads 0.23 MB or more for visitors who only read.

## Consequences

Until the first Platforms pre-release is published, the pin keeps `tag: null`, the build stages nothing, and the page shows the command-line steps only. Each development pre-release then needs one pull request that sets the tag and the digests of its manifest and layout files; at the 0.1 release, one pull request switches the pin to the release tag. To write the pin of a tag, run the following command with the tag and its full source commit as arguments and save its output as `src/data/board-release.json`:

```sh
node --input-type=module -e "
import crypto from 'node:crypto';
const repository = 'xila-project/platforms';
const tag = process.argv[1];
const commit = process.argv[2];
const boards = [
  'nano-33-ble', 'wt32-sc01', 'wt32-sc01-plus', 'esp32-generic',
  'esp32-s3-generic', 'esp32-c3-generic', 'esp32-c6-generic',
];
const names = boards.flatMap((board) => [
  board + '-install.json',
  board + '-update.json',
  board + '-layout.toml',
]);
const sha256 = {};
for (const name of names) {
  const response = await fetch(
    'https://github.com/' + repository + '/releases/download/' + tag + '/' + name,
  );
  if (!response.ok) throw new Error(name + ': HTTP ' + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  sha256[name] = crypto.createHash('sha256').update(bytes).digest('hex');
}
console.log(JSON.stringify({ repository, tag, commit, sha256 }, null, 2));
" "development-YYYY-MM-DD-<short commit>" "<full commit>"
```

The flasher needs a Chromium-based browser (Web Serial). Other browsers see a message and the command-line steps. The bundle contains the WebAssembly modules of the AVR protocol and of the layout checker, which no page loads, so they only add to the published size.

## References

- `scripts/board-release.mjs`, `scripts/board-flasher.mjs`, `src/components/BoardFlasher.astro`.
- https://github.com/xila-project/website/issues/196.
- https://github.com/xila-project/platforms/issues/304.
- https://github.com/xila-project/platforms/pull/310.

## Update on 21 December 2026

[Issue 336](https://github.com/xila-project/website/issues/336) moves the build identity above Install and Update firmware. Record 0045 still controls selection. The picker marks boards with staged files as **Flash now**. The other boards keep **Coming soon**.

The pin includes the full Platforms commit. Check the commit against the release tag when updating the pin. The build checks the format and the prefix of a development tag. A version tag has no commit prefix. A local build has no source link.

Show the staged partition file verbatim. The current Platforms layout can differ from the one in the release. A second layout parser could omit fields. Link each board to its build and recovery instructions. A full install restores the displayed build and replaces storage.

## Update on 22 December 2026

The release files of the seven boards are 23 MiB. A browser downloads only the files of the board that it flashes.

When the pin moves, compare the layout files of the old tag and the new tag. A board with a changed layout needs a text on its panel, before the buttons, that says to use Install and that Install deletes the accounts and files. The WT32-SC01 Plus moved from layout revision 1 to revision 2 with the tag `development-2026-12-22-55a8ca2d63`.

## Update on 28 December 2026

The pin moved to `development-2026-12-28-1fca2bf7b8`. Two changes make **Update firmware** unsafe on a board with an older build:

- The partition layout changed on the Arduino Nano 33 BLE and on the generic ESP32, ESP32-S3, ESP32-C3 and ESP32-C6 boards. The layouts of the two WT32 boards did not change.
- The storage format changed on every board ([Core decision 0438](https://github.com/xila-project/core/blob/e57837d1edd31b0a1460ba92ec219312336a1bdb/documentation/decisions/0438-version-the-stored-records.md)). The new build does not mount storage that the older build wrote. The Arduino Nano 33 BLE is different: its storage moved, so the new firmware finds no file system at the new offset. It formats that region and the files are lost.

A change of the storage format needs the same text on the panel as a changed layout. Every panel now has this text, and a caution under **Update firmware**. When the pin moves, compare the storage format of the old Core revision and the new one too. Read the text of the warning and the list of boards with a changed layout in `src/components/BoardFlasher.astro` again.

The installation guide also names the first build that an update can keep. Read this date again when the pin of the website or of the board manager moves.
