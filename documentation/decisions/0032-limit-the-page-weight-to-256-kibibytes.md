# 0032. Limit the page weight to 256 KiB

- Status: Accepted
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/263)
- Crates: none
- Review trigger: a page needs more than the budget for a reason that the site cannot remove, the host stops compressing a file type, or the measure and a browser disagree by more than 10%

## Context

Xila runs on devices with as little as 256 KiB of RAM. A site that sends several megabytes to describe it contradicts its own pitch. The "Signal paths" redesign (record 0023) adds fonts, captures and scripts to the pages. Without a limit, each pull request can add a little weight and no review notices the sum.

## Decision

A pull request check fails when a page of the built site transfers more than 256 KiB (262,144 bytes). `npm run check` runs `scripts/page-weight.mjs` after the build and the link validation (`npm run docs:weight`).

### Measurement

The check reads the build output (`dist`). It runs no browser and needs no network access, so the result is the same on every run.

- **Pages:** every `.html` file of the build, except the excluded pages below.
- **Files of a page:** the HTML file and every file that it loads without a user action:
  - stylesheets (`<link rel="stylesheet">`), except print stylesheets (`media="print"`);
  - preloaded files and the icon (`<link rel="preload">`, `modulepreload`, `icon`);
  - scripts (`<script src>`), and the modules that they import with a static `import` or `export ... from`, recursively;
  - images (`<img src>`), lazy images included. For a `srcset`, the candidate with the largest descriptor. The `src` fallback counts as well;
  - files that a counted stylesheet references with `url()` or `@import`. Every `@font-face` of a counted stylesheet counts, used or not.
- **Each file counts once per page,** even when several tags reference it.
- **Size:** the gzip size (Node.js `zlib`, default level) of `.html`, `.css`, `.js`, `.mjs`, `.json`, `.svg` and `.wasm` files. On 15 December 2026 GitHub Pages sent HTML, CSS, JavaScript, SVG and WebAssembly files of the site with `Content-Encoding: gzip`, and fonts without compression. The check assumes the same for `.mjs` and `.json`. Other files (fonts, raster images) count at their size on disk.
- **Not counted:**
  - inline scripts, styles and `data:` URLs, which are part of the HTML;
  - frames (`<iframe>`), which are separate documents;
  - media elements (`<source>`, `<video poster>`, `<audio>`). No page uses them today. The check reads tags with regular expressions, not with an HTML parser, so it can count a tag that is inside an inline script or a malformed comment. These cases can only add to the measure;
  - files on other origins, which the build does not contain. The check lists them. Pages load no script from another origin: the build serves a copy of the analytics script, and the documentation check enforces this;
  - files that a script loads only after a user action or when an element scrolls into view: dynamic `import()`, `fetch()` and `new URL()`. This excludes the search interface and its index (loaded when the visitor opens the search), the browser demonstration runtime (loaded in a frame from `platforms.xila.dev`), and the nanoflash modules of the board flasher (loaded when the install panel is on screen).

The measure is an upper bound for the first load of a page, with an empty cache, before any user action. It counts every font and every image of the page, even if the browser does not need them on the first screen.

### Excluded pages

- **API reference pages (`api/host/` and `api/guest/`):** rustdoc generates these pages, their scripts and their search index. The site does not control them. The entry page of the APIs (`api/index.html`) is a page of the site and is measured.

The board flasher and the demonstration page are measured: their first load is under the budget. Their large files are excluded by the rules above, not by a page exclusion.

## Measured on 15 December 2026

Build of website `main` at `10f5422`, without the API reference:

| Page                                        | Transferred |
| ------------------------------------------- | ----------- |
| `how-to/install-on-a-board/index.html`      | 163.2 KiB   |
| `index.html` (home page)                    | 157.7 KiB   |
| `reference/supported-hardware/index.html`   | 151.4 KiB   |
| `reference/development-commands/index.html` | 149.5 KiB   |
| `tutorials/first-application/index.html`    | 149.1 KiB   |
| `packages/index.html`                       | 139.9 KiB   |
| `board-flasher/index.html`                  | 135.3 KiB   |
| `demonstration/index.html`                  | 127.3 KiB   |

Every page shares about 107 KiB: the main stylesheet (33.2 KiB), Montserrat normal and italic (29.9 and 31.3 KiB), Geist Mono (9.6 KiB) and the two logos (1.7 KiB each).

Some files that the rules exclude are large. The board flasher loads one nanoflash WebAssembly module when its install panel is on screen: 231 to 250 KiB with gzip (648 to 692 KiB on disk for the Espressif and SAM-BA modules of nanoflash 0.3.3). The page then transfers about 390 KiB, more than the budget. This is accepted: writing the firmware is the function of the page, and a visitor who does not reach the install panel does not load the module. The search interface adds 95 KiB of script on disk before its index.

## Consequences

- A page that grows past 256 KiB fails the pull request check. The output lists the five largest files of the page.
- The 107 KiB shared by every page is the first place to save weight. Montserrat italic, for example, counts on every page because `fonts/fonts.css` declares it.
- The check does not see weight that a script adds after the first load. A change that adds such a file must state its size in the pull request.
