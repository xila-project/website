# 0009. Publish the Rust API documentation as pages of the site

- Status: Accepted
- Date: 2026-11-24
- Source: Recorded (https://github.com/xila-project/website/issues/129, https://github.com/xila-project/website/pull/131, https://github.com/xila-project/website/pull/134, https://github.com/xila-project/website/pull/139, https://github.com/xila-project/website/pull/143)
- Crates: all
- Review trigger: docs.rs becomes possible, or rustdoc JSON becomes stable

## Context

The host and guest rustdoc was shown in an iframe of `/reference/host/` and `/reference/guest/`. The frame was 35 percent of the screen at 1280 px. The page URL did not follow navigation inside it. Site search found no API item. The theme did not match. No continuous integration (CI) check covered the 464 application programming interface (API) links. 5 were broken.

## Decision

The rustdoc output of Core (host) and Applications (guest) is published as real pages of the site under `/api/host/` and `/api/guest/`. `scripts/build-rustdoc.mjs` stages them in `public/api/`. The repositories keep ownership of the Cargo and rustdoc flags. A frame page `/reference/api/?path=<host|guest>/<path>#fragment` shows them in a full-height iframe under the real site header. A direct visit to an `/api/` page is replaced with the frame page URL for visitors. Crawlers without JavaScript stay on the API page. `scripts/api-shell.mjs` post-processes each rustdoc page. Its content security policy permits only the scripts that the website serves on the API pages, with the one inline script of rustdoc. A script keeps the wrapper URL and the document title in sync (`history.replaceState`). A stylesheet maps the rustdoc variables to the site palette and Montserrat. The build writes `api-index.json` from the rustdoc sidebars. A remark plugin resolves `rust:` links. An `<Api path="..." />` component does the same. The item kind is no longer needed. `check-docs.mjs` checks every `rust:` and `<Api>` target and anchor against the index. The check is strict in deployment. Site search gets one Pagefind record per API item in a second bundle merged with weight 0.002. Items under a `tests` module or named `test_*` are left out of the search records. The sitemap gets a `sitemap-api.xml` written from the API index. `/api/` gets an entry page.

## Impact on the design priorities

- RAM: static pages. No client framework.
- Flash memory: the API pages are static. Issue #147 estimated that redirects for the former URLs would need about 8,800 additional files. Search records are small. Not measured beyond the build.
- CPU time: indexing at build time. Search runs client-side on a prebuilt index.
- Security and stability: every API link is checked against the index. Renames fail CI instead of producing dead links. Hostile paths (`..`, `//`, schemes) are rejected by the frame page.
- Maintainability: one link syntax (`rust:`, `<Api>`) for both APIs. The old viewer components are removed, not kept beside the new ones. The site is pre-production.

## Alternatives that were rejected

- Keeping the iframe viewer and improving it: rejected. Search, theme and link checks stay out of reach. The site cannot see into the frame at build time.
- docs.rs: not possible. The crates are not on crates.io. The documentation needs the Xtensa and LVGL builds.
- Rendering rustdoc JSON with Astro: rejected. The JSON output needs nightly. Its format is unstable. A renderer is weeks of work.

## Consequences

Revisit if docs.rs becomes possible for the Xila crates or if rustdoc JSON becomes stable. The former `/rustdoc/` URLs get no redirect while the site is pre-production (record 0012).

## References

- `scripts/build-rustdoc.mjs`, `scripts/api-shell.mjs`, `api-index.json`.
- https://github.com/xila-project/website/issues/129.
- https://github.com/xila-project/website/issues/147.
- https://github.com/xila-project/website/pull/131.
