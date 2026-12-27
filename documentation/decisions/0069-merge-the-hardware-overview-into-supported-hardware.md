# 0069. Merge the hardware overview into Supported hardware

- Status: Proposed. Supersedes the separate `/hardware/` page in 0039 and 0064, removes the Hardware link of item 1 and supersedes item 15 of 0059, and removes the evaluation section from Hardware in item 1 of 0064. 0070 removes the Why Xila link that the consequences name.
- Date: 2026-12-27
- Source: Maintainer decision on 2026-12-27 ([website#508](https://github.com/xila-project/website/issues/508))
- Crates: none
- Review trigger: Platforms publishes a machine-readable board feature list, or traffic to `/hardware/` ends

## Context

The site had two pages about hardware: `/hardware/` (overview, board cards, proof table, parts and "Your board is one crate") and `/reference/supported-hardware/` (specification tables, limits, registry installation and test record). Readers moved between both pages and several facts repeated. Search engines index `/hardware/` under "ESP32 touch panels and boards that run Xila".

## Decision

1. Make `/reference/supported-hardware/` the single page about hardware. Remove `/hardware/` and its link from `src/data/header-links.ts`. Update links in the footer, board flasher, home page, documentation and `scripts/documentation-markdown.mjs`.
2. Order `/reference/supported-hardware/` as a documentation page with its sidebar and table of contents: choose a board, boards and specifications, parts and costs, limits, registry installation, and hardware test record.
3. Move "Your board is one crate" (`src/components/hardware/AddYourBoard.astro`) to `/explanation/integration-work/#add-your-board`, keeping each fact once.
4. Keep "ESP32 touch panels" in the `<title>` and `<meta name="description">` of `/reference/supported-hardware/`, while keeping the heading and sidebar label "Supported hardware".
5. Redirect `/hardware/` with one `src/pages/hardware.astro` page (`LegacyRedirect.astro`, `noindex={false}` so search results stay), added to `movedDocumentation` in `astro.config.mjs`. Map `#add-your-board` to `/explanation/integration-work/#add-your-board`, `#proof` to `/reference/supported-hardware/#hardware-test-record`, `#evaluate` to `/explanation/integration-work/`, and keep all other fragments. On 2026-12-27 the maintainer explicitly requested this URL compatibility, which [record 0012](0012-no-redirects-while-pre-production.md) permits.
6. Keep `NextStep.astro` on `/packages/` only; link `/explanation/integration-work/` instead of repeating the five evaluation tests.
7. Keep the card, proof table and parts visual styles without changing theme colours, and remove humorous side notes from documentation copy.

## Impact on the design priorities

- Devices: no impact on RAM, flash memory, CPU time, security or stability.
- Maintainability: one hardware page replaces two; one redirect page keeps `/hardware/` working during the transition.

## Alternatives that were rejected

- Keep both pages separate: rejected because readers and search results split across duplicate content.
- Make `/reference/supported-hardware/` a splash page without sidebar or table of contents: rejected because readers use it as a reference page.
- Drop `/hardware/` without a redirect: rejected on 2026-12-27 because the maintainer requested URL compatibility for search engines.

## Consequences

- Incoming links to `/hardware/` redirect client-side (GitHub Pages does not emit HTTP 301/302).
- Header navigation keeps "Why Xila" and "Packages"; the sidebar and footer link "Supported hardware".

## References

- [Issue 508](https://github.com/xila-project/website/issues/508)
- [0012. Move pages directly and add no redirects while pre-production](0012-no-redirects-while-pre-production.md)
- [0029. Publish the hardware test record from one data file](0029-publish-the-hardware-test-record-from-one-data-file.md)
- [0039. Build the hardware overview from flasher targets](0039-build-the-hardware-overview-from-flasher-targets.md)
- [0059. Order the site for a company that builds devices](0059-order-the-site-for-a-buyer.md)
- [0064. Lead Packages, Hardware and the documentation to the evaluation](0064-lead-packages-hardware-and-documentation-to-the-evaluation.md)
