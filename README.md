<h1>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/brand/header-dark.svg">
  <img src=".github/brand/header-light.svg" alt="Xila Website — Documentation, tutorials and architecture guides." width="1280">
</picture>
</h1>

[Documentation](https://www.xila.dev/docs/) ·
[Try Xila](https://platforms.xila.dev/) ·
[Community](https://matrix.to/#/#xila:anneraud.fr)

[![vulnerabilities](https://vulnerabilities.xila.dev/badges/113c5d3a23dbe126aa6d34c76b91bade.svg)](https://vulnerabilities.xila.dev/public/22a17c99185f8826858e03776c1e9ed7)

Learn to run Xila, build a WebAssembly application, and explore the architecture
of an open-source embedded operating system written in Rust. This repository
publishes **[xila.dev](https://www.xila.dev/)**, the official Xila website and
developer documentation.

[Explore Core](https://github.com/xila-project/core)

## Find your starting point

| Your goal                                  | Start here                                                                                                                                      |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Run Xila for the first time                | [Native tutorial](https://www.xila.dev/tutorials/native) or [browser tutorial](https://www.xila.dev/tutorials/browser).                         |
| Build a Wasm application                   | [Guest application guide](https://www.xila.dev/how-to/build-guest).                                                                             |
| Understand the OS                          | [Architecture and design](https://www.xila.dev/explanation/) and the [component map](https://www.xila.dev/explanation/architecture/components). |
| Look up commands, capabilities, or APIs    | [Reference](https://www.xila.dev/reference/).                                                                                                   |
| Improve a guide or fix a documentation gap | [Documentation contribution guide](src/how-to/write-documentation.md).                                                                          |

Xila's Rust implementation lives in **[xila-project/core](https://github.com/xila-project/core)**.
The Node.js commands below build the documentation website; use the
[Core contributor guide](https://www.xila.dev/how-to/contribute-core) to work on
the operating system.

## Documentation stack

- Built with [Astro + Starlight](https://starlight.astro.build/) and the [Starlight Black](https://github.com/adrian-ub/starlight-theme-black) theme, adapted to Xila's black-and-white identity
- Reader-focused documentation organized with [Diátaxis](https://diataxis.fr/)
- Local authoring templates informed by [The Good Docs Project](https://github.com/thegooddocsproject/templates)
- Diagrams written in [D2](https://d2lang.com/) and rendered to static SVG at build time
- Full-text search powered by [Pagefind](https://pagefind.app/)
- Prettier formatting for consistent style

## Static data for tools

Run `npm run docs:build` to generate these files in `dist/`. Run `npm run docs:validate` to check them.

- [Reading list](https://www.xila.dev/llms.txt) gives the project summary and links to selected Markdown pages.
- [Complete documentation](https://www.xila.dev/llms-full.txt) contains the Markdown pages in index order. Each starts with the title, the HTML URL and the description.
- Append `index.md` to a page URL that ends in `/`. For example, [the documentation overview](https://www.xila.dev/documentation/index.md) is the Markdown alternate of `/documentation/`. The HTML head identifies the alternate with `rel="alternate"` and `type="text/markdown"`.
- [The JSON index](https://www.xila.dev/xila.json) lists pages, boards and packages at build time. The live catalog can change between builds.

### JSON index schema

The root is a JSON object. Check the integer `schemaVersion` before reading the other fields. Version 1 requires all the fields below. All URLs are absolute HTTPS URLs. Ignore additional fields.

| Field             | Type                       | Meaning                                                                                                                                                                                                                                                          |
| ----------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `documentation`   | Array of objects           | Each object has four strings. `title` and `description` come from Starlight. `url` opens the HTML page. `markdownUrl` opens its Markdown alternate.                                                                                                              |
| `boards`          | Array of objects           | Each object has five strings, `identifier`, `name`, `architecture`, `chip` and `rustTarget` (the Rust target triple). The boolean `reference` matches the flasher's reference flag. The boolean `available` means the website has firmware files for this board. |
| `packages`        | Array of objects           | Each object has the strings `name` (package identifier), `latestVersion` and `url` (catalog detail page). `summary` is a string or `null`. `targets` is an array of target strings.                                                                              |
| `catalogVersion`  | Positive integer or `null` | The registry catalog's `index_version`. If the build cannot read the catalog, this field is `null` and `packages` is empty.                                                                                                                                      |
| `catalogComplete` | Boolean                    | False if the catalog was unavailable or the reader skipped a page or package. A complete catalog can be empty.                                                                                                                                                   |

Use the unsigned package data for discovery only. The device checks the registry and package signatures before installation.

## Project Structure

```
src/
  content/docs/    # Starlight documentation collection
    docs/          # Documentation entry point
    tutorials/     # Guided learning experiences
    how-to/        # Task-focused procedures
    reference/     # Commands, capabilities, limits, and the generated API reference
    explanation/   # Concepts, architecture, component map, and design choices
    about/         # Project information
  components/      # Reference links, API frame, footer, and card components
  styles/          # Xila adjustments to the Starlight Black theme
public/            # Static assets (fonts, images, robots.txt)
docs/templates/    # Authoring templates, excluded from the published site
astro.config.mjs   # Astro and Starlight configuration, including the sidebar
scripts/           # Documentation validation and shared reference helpers
AGENTS.md          # Documentation conventions and maintenance instructions
```

## Run the website locally

Use a current Node.js LTS release and npm, matching the website CI. From your host
terminal, clone the repository and enter its directory:

```sh
git clone https://github.com/xila-project/website.git
cd website
```

1. **Install dependencies:**

   ```sh
   npm ci
   ```

2. **Start local development server:**

   ```sh
   npm run docs:dev
   ```

3. **Build the static site:**

   ```sh
   npm run docs:build
   ```

4. **Preview the built site:**
   ```sh
   npm run docs:preview
   ```

Open the local URL printed by Astro + Starlight to view the site. Before submitting a
change, run `npm run check` to check formatting, build the site, and validate
documentation links.

## Available Commands

| Command         | Description                                         |
| --------------- | --------------------------------------------------- |
| `docs:dev`      | Start Astro + Starlight in development mode         |
| `docs:build`    | Build the static site with Astro + Starlight        |
| `docs:boards`   | Copy the pinned Platforms board files (flasher)     |
| `docs:preview`  | Preview the built site locally                      |
| `format:fix`    | Format all files using Prettier                     |
| `format:check`  | Check formatting with Prettier                      |
| `docs:validate` | Check documentation links and anchors after a build |
| `docs:weight`   | Check the 256 KiB page weight budget after a build  |
| `check`         | Check formatting, build, and validate documentation |

The board flasher of the page "Install Xila on a board" reads the files of the Platforms tag that `src/data/board-release.json` pins (`development-<YYYY-MM-DD>-<short commit>` before the first Xila release, a `vX.Y.Z` tag from 0.1 on, plus the SHA-256 digests of the manifest and layout files of the tag). `docs:build` runs `docs:boards` first: it downloads the two manifests of every board, then every file they reference, and checks each image against the SHA-256 digest of the manifests and each manifest or layout file against the digest of the pin. With no pinned tag, the build stages nothing and the page shows the command-line steps. To test the flasher before a tag is pinned, set `XILA_BOARD_RELEASE_DIRECTORY` to a directory that holds the board files (for example the `xila-nano-33-ble` artifact of Platforms CI) and run `npm run docs:build` and `npm run docs:preview`.

Run any command with:

```sh
npm run <command>
```

## Contributing

Read [AGENTS.md](AGENTS.md) for documentation conventions and [docs/templates/README.md](docs/templates/README.md) to choose a writing template. The [documentation contribution guide](src/how-to/write-documentation.md) covers the workflow for this repository; [Core contributions](src/how-to/contribute-core.md) have their own tooling and checks.

Keep each substantive page focused on one reader need. Split mixed onboarding pages into guided tutorials, independent task guides, exact reference, and conceptual explanation, then connect them with links. Use the `sidebar` in `astro.config.mjs` and the landing pages to make content discoverable. The site is pre-production: moved pages use their new URLs directly, without redirects.

## License

This project is under the [Apache License 2.0](LICENSE).

## Validate code references against source repositories

Website documentation can embed `CodeReference` components pointing to files in
Core, Applications, Platforms, Package Manager or Registry. The check command
validates those paths against local checkouts when available; a missing local
checkout is reported as skipped to keep standalone documentation development
possible.

On pull requests, CI checks out all five repositories at their current `main`
revisions in `.reference-checkouts/` using `actions/checkout` with shallow
history and no persisted credentials. It sets `XILA_STRICT_SOURCE_REFERENCES=1`
and the corresponding `XILA_<REPO>_PATH` variables, so missing checkouts or
files are build failures. Checkout directories are ignored by Git and Prettier.

To reproduce strict CI checks locally, place these repositories next to Website
or set their `XILA_<REPO>_PATH` environment variables and run:

```sh
XILA_STRICT_SOURCE_REFERENCES=1 mise run documentation:check
```

The supported repository names come from
`scripts/source-reference.mjs` and are shared with the
source link generator. `npm run test:reference` covers all reference and
checkout validation tests.

<!-- xila:footer:start -->

---

Part of **[Xila](https://www.xila.dev/)** ·
[Repositories](https://github.com/xila-project) ·
[Community](https://matrix.to/#/#xila:anneraud.fr)

Special thanks to [Martin Legand](https://www.behance.net/martinlegand) for generously designing the Xila logo.

<!-- xila:footer:end -->
