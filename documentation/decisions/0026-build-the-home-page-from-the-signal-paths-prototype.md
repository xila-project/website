# 0026. Build the home page from the approved "Signal paths" prototype

- Status: Superseded in part by [0033](0033-lead-with-the-application-workflow.md)
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/263)
- Crates: none
- Review trigger: a board changes its test status in Supported hardware, the registry stops publishing `catalog.json`, the graphical shell changes its look, or a section of the home page is added or removed

## Context

Record 0020 put a screenshot of the shell and four cards of facts on the home page. Issue #263 replaces the look of the site with concept B ("Signal paths", record 0023) and the proof sections of concept A. A version 2 prototype of the home page combined both. The maintainer approved it on 15 December 2026 with these choices: the headline "Give your ESP32 a desk job.", the boot animation once per browser session (record 0027), a redacted serial log excerpt on the hardware test record as the source of the boot log on the home page, the comparison of code loading paths, and registry numbers that refresh at each website build.

## Decision

The home page has these sections, in this order:

1. First screen: the label "Open-source operating system in Rust", the headline, one sentence about the WT32-SC01 boards, three actions (the browser demonstration, the board flasher and the Core source), the captures of the shell in four tabs (Desk, Calculator, Terminal, Story Writer) on paper with copper traces, and a line of milestones with a pause button (added in the motion pull request).
2. Tested hardware: one cell for each KiB of the 256 KiB of RAM of the Arduino Nano 33 BLE, and a table of the three tested boards.
3. Hardware tests: the guest starts of the stress test of each WT32-SC01 board, a replay of the boot log of the WT32-SC01 Plus, and the method and firmware of the test (record 0029).
4. Applications: a gallery of captures and four numbered reasons to build for Xila (P01 to P04).
5. Package verification: the size of a package signature, the trust chain from the root key to the file hashes, and what the installer verifies today and where it runs.
6. Runtime comparison: one documented code loading path for Xila, Zephyr and Linux without a memory management unit, each with its primary source.
7. For device makers: the direction of the project, a status list with three labels and a contact address (record 0030).
8. Get started: tabs for the browser, a board, the three templates and the package installer, with the real commands.
9. Footer: a closing call to the browser version, a directory of links and the credits. Only the directory and the credits show on the other pages.

The sections landed one pull request at a time (#268 to #275). The earlier Markdown content of the page left with the last of them.

Rules for the first screen:

- `src/components/Hero.astro` renders `src/components/home/HomeHero.astro` on the home page. The page keeps the splash template and an empty `hero` entry, so Starlight draws no page title. The headline has the id of Starlight's page title (`_top`), so the skip link reaches it.
- The home page sections use the full width of the page, with a content width of at most 80rem (1280 pixels) and a side margin from 16 to 80 pixels. Each section root has the class `not-content`. The shared rules are in `src/styles/home.css`.
- The captures are the files of `public/screens/` in the `Screen` component (record 0025), at scale 1. The alternative text describes these captures. The prototype used other captures without a known revision; their text was not kept.
- "Try it in your browser" opens the demonstration page of the site (record 0011), not the hosted runtime directly. "Flash a board" opens the board flasher (record 0019).
- Every number of the milestones comes from a file: the test results and the RAM of the Nano from `src/data/hardware.ts` (which repeats Supported hardware), the 260,000 parameters of Story Writer from `executables/story_writer/README.md` of Applications `5b9b64b`, and the 16 MiB browser disk from Browser storage.
- The package count comes from `src/data/registry-summary.ts`. It reads `catalog.json` of the registry once per build, with the parser of the package catalog (record 0014). If the registry cannot be read, the build prints a warning and the page leaves the number out. The count is as new as the last deployment.
- The milestones show three items from 1024 pixels, two from 720 pixels and one below. Every 4.6 seconds the first item moves to the end. The line stops while the pointer or the focus is in it, while the tab is hidden, after the pause button, and in Datasheet mode (record 0028). Under reduced motion it shows every item and does not move.
- Without a script, the milestone line shows every item, the tabs and the pause button are hidden, and the desk shows. An inline script in the head of every page (`astro.config.mjs`) marks the root element with `data-xila-script` before the page is drawn, so controls that need a script cause no layout shift.
- Text, arrows and focus rings in the signal colour use `--xila-signal-text`, a darker copper: `#AC3010` on light grounds (6.59:1 on the page, 5.99:1 on `--muted`) and `#FF8059` on dark grounds (7.64:1 and 6.76:1). `--xila-signal` stays for marks and traces, as record 0023 requires.
- The headline is larger than `--xila-text-display`: 40 to 88 pixels, as in the prototype. It is the only text of that size.

Rules for the applications section:

- The gallery shows four captures of `public/screens/` (Story Writer, Activity, Clock, Serpent) in tabs, labelled "Browser captures". The tab icons are 48 pixel parts of `desk.webp`, which the first screen already loads, so the gallery adds no icon files.
- Below 1024 pixels the gallery comes before the four reasons, and below 720 pixels it reaches the edges of the screen. It then covers about a quarter of the section at 390 pixels, which the design gate of the prototype asked for.
- Each reason (P01 to P04) starts on the left edge of the column: the number, the heading, one sentence and a link to the page that gives the details. The sentences say what Xila does today. They do not claim isolation or security beyond what the linked pages document.

Rules for the get started section and the footer:

- Get started has six routes in tabs: Browser, Board, Rust / Wasm, Native Rust, Native C and Package. Each route gives its requirements, one action and the real steps or commands. The commands are those of the README files of the three templates and of the `package` installer. A route that no board has run says so.
- The tabs sit on the section ground with a line under them, not on a band of their own. The design gate of the prototype found that band. Without a script, every route shows, one under the other.
- The tab script (`src/scripts/tabs.ts`) gives each panel the `tabpanel` role, its name and `tabindex="0"`. The markup of Get started and of the gallery does not set them, so without a script a screen reader finds plain content, not tab panels without tabs.
- The footer of every page (`src/components/Footer.astro`) has a directory of links and the credits. The directory has a contributor path ("Contribute a Core change", "Submit a package" and the source on GitHub) and a "Contact" link to `mailto:contact@xila.dev`. On the home page the footer starts with a closing call to the browser version and a contact line for device makers (record 0030), and uses the whole width on the dark ground. The other pages show only the directory and the credits in the content column: a documentation reader needs no second pitch at the end of each page. Pagefind does not index the footer, so it does not repeat in the search results.
- The home page has no Markdown content. The empty Markdown and edit link elements of Starlight are hidden on the home page, and the sections touch each other.

## Impact on the design priorities

- RAM, flash memory, CPU time: no impact on the devices.
- Page weight: the first screen loads one capture of 5,862 bytes. The other three captures load when their tab opens. The complete home page transferred 144.8 KiB with gzip at 1440 pixels on 15 December 2026 (22 requests, measured with the gzipped bodies after a scroll to the end of the page), under the budget of 256 KiB of issue #263.
- Security and stability: the build reads the registry over HTTPS with the validated parser. A registry failure does not stop the build.
- Maintainability: one data file holds the board numbers of the home page and of Supported hardware (record 0029).

## Alternatives that were rejected

- The cards of record 0020: rejected. They gave numbers without the product and no reason to try it.
- A package count fixed in the source: rejected by the maintainer. It becomes wrong at the next publication.
- A failed build when the registry is down: rejected. A registry outage must not stop a documentation fix.
- The hosted runtime as the target of "Try it in your browser": rejected. The header menu already leads to the demonstration page of the site.

## Consequences

- `src/data/hardware.ts` holds the board numbers of the home page and of Supported hardware (record 0029).
- When the shell changes its look, capture `public/screens/` again (record 0025) and check the alternative texts of `HomeHero.astro`.

## References

- `src/components/home/HomeHero.astro`, `src/components/home/HomeHardware.astro`, `src/components/home/HomeTests.astro`, `src/components/home/HomeApplications.astro`, `src/components/home/HomePackages.astro`, `src/components/home/HomeComparison.astro`, `src/components/home/HomeDeviceMakers.astro`, `src/components/home/HomeStart.astro`, `src/components/home/Arrow.astro`, `src/components/Footer.astro`, `src/styles/home.css`, `src/data/hardware.ts`, `src/data/registry-summary.ts`, `src/scripts/home-hero.ts`, `src/scripts/tabs.ts`.
- [0020. Show the product and tested facts on the home page](0020-show-the-product-and-tested-facts-on-the-home-page.md), superseded by this record.
- https://github.com/xila-project/website/issues/263.
