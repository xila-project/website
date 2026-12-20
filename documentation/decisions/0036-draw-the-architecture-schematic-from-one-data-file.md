# 0036. Draw the interactive architecture schematic from one data file

- Status: Accepted
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/297)
- Crates: none
- Review trigger: D2 or `astro-d2` can keep per-block state and run steps, a second interactive figure needs the same mechanism, or the schematic makes a page exceed the budget of record 0032

## Context

Record 0008 renders every diagram with D2 at build time. A D2 diagram is static: it cannot show the details of a block on a click, light one step of a flow, or play the steps in order. Issue #297 asks for a schematic of the architecture where the reader opens a block and follows the boot, a package install and a guest system call step by step. The home page embeds the figure.

## Decision

- `src/data/architecture.json` holds the model: the layers, the blocks (nodes), the flows and the list of sources. A flow step draws every transfer between blocks, so the model keeps no other list of connections. Each block has a description, its repository and source path or a page of the site, and its Cargo feature when it is optional. Each flow step names a block, describes its action and identifies the incoming data. A return step points to an earlier block. A block or a flow that is not ready has a `status`, and a flow also names the part in `statusSubject`. The `checked` field gives the date and the revisions that the facts come from.
- `tests/architecture-model.test.mjs` checks the references inside the file, the pages of the site and, with the repository checkouts, every source path and every Cargo feature. CI checks out the five repositories and sets `XILA_STRICT_SOURCE_REFERENCES`, so a path or a feature that a repository removes fails the pull request.
- The layer view made the reader search every subsystem for the next step. Draw only the blocks in the selected operation. Keep all layers and source links in a disclosure below the drawing.
- Astro draws two inline SVG layouts per operation. Fixed routes leave room for labels and separate the return path from the request. The phone layout folds the path into two columns. Tests check the route count and destinations.
- The player highlights the transfer and shows the current check beside the drawing. Without the script, readers can read every step and block description. This is an exception to record 0008 for interactive figures only. Static diagrams stay D2.
- The interaction ideas come from the "PPO policy improvement in imagination" figure of tariolle.com/dash-vmc: blocks with off, on and active states, a dot that travels along the active connection, a step counter, a pause button, play only while the figure is on screen, and a full static figure under reduced motion. That repository has no license, so the site reuses no code or text from it.
- A statement on the schematic must be true for the `main` branches. A planned part is left out. A part that the `main` branches hold, but that is not ready on a board, has the `status` "coming soon". The figure shows it as a tag, not as a working part and not as a limitation.

## Impact on the design priorities

- RAM, flash memory, CPU time: no effect on the devices.
- Page weight: the SVG and the details of the blocks are part of the HTML. The script is a few kilobytes. Record 0032 measures the page.
- Security and stability: no external code. The script reads no data at run time.
- Maintainability: one file holds the facts. A change to the path of a flow can require new coordinates in both layouts.

## Alternatives that were rejected

- One D2 diagram for each flow: no details on a click, no steps, and four pictures to keep consistent.
- A graph library in the browser: a large dependency, a layout that the site does not control, and colours outside the tokens of record 0023.
- Facts written in the component: no test could check them.

## References

- `src/data/architecture.json`, `tests/architecture-model.test.mjs`.
- [0008. Render every diagram with D2 at build time](0008-d2-diagrams-at-build-time.md).
- [0032. Limit the page weight to 256 KiB](0032-limit-the-page-weight-to-256-kibibytes.md).
- https://github.com/xila-project/website/issues/297.
