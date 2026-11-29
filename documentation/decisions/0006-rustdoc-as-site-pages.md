# 0006. Publish the Rust API documentation as pages of the site

- Status: Accepted
- Date: 2026-11-24
- Source: Recorded (https://github.com/xila-project/website/issues/129, https://github.com/xila-project/website/pull/131, https://github.com/xila-project/website/pull/134, https://github.com/xila-project/website/pull/139, https://github.com/xila-project/website/pull/143)
- Crates: all
- Review trigger: docs.rs becomes possible, or rustdoc JSON becomes stable

## Context

The host and guest rustdoc was shown in an iframe of `/reference/host/` and `/reference/guest/`. The frame was 35 percent of the screen at 1280 px, the page URL did not follow navigation inside it, site search found no API item, the theme did not match, and no CI check covered the 464 API links (5 were broken).

## Decision

The rustdoc output of Core (host) and Applications (guest) is published as real pages of the site under `/api/host/` and `/api/guest/` (staged in `public/api/` by `scripts/build-rustdoc.mjs`; the repositories keep ownership of the Cargo and rustdoc flags). A frame page `/reference/api/?path=<host|guest>/<path>#fragment` shows them in a full-height iframe under the real site header; a direct visit to an `/api/` page is replaced with the frame page URL for visitors, while crawlers without JavaScript stay on the API page. `scripts/api-shell.mjs` post-processes each rustdoc page: a script keeps the wrapper URL and the document title in sync (`history.replaceState`), and a stylesheet maps the rustdoc variables to the site palette and Montserrat. The build writes `api-index.json` from the rustdoc sidebars; a remark plugin resolves `rust:` links and an `<Api path="..." />` component does the same, so the item kind is no longer needed. `check-docs.mjs` checks every `rust:` and `<Api>` target and anchor against the index (strict in deployment). Site search gets one Pagefind record per API item in a second bundle merged with weight 0.002, and items under a `tests` module or named `test_*` are left out of the search records. The sitemap gets a `sitemap-api.xml` written from the API index, and `/api/` gets an entry page.

## Impact on the design priorities

- RAM: static pages; no client framework.
- Flash memory: the API is large (about 8,800 pages) but static; search records are small. Not measured beyond the build.
- CPU time: indexing at build time; search runs client-side on a prebuilt index.
- Security and stability: every API link is checked against the index, so renames fail CI instead of producing dead links; hostile paths (`..`, `//`, schemes) are rejected by the frame page.
- Maintainability: one link syntax (`rust:`, `<Api>`) for both APIs; the old viewer components are removed, not kept beside the new ones, because the site is pre-production.

## Alternatives that were rejected

- Keeping the iframe viewer and improving it: rejected; search, theme and link checks stay out of reach because the site cannot see into the frame at build time.
- docs.rs: not possible; the crates are not on crates.io and the documentation needs the Xtensa and LVGL builds.
- Rendering rustdoc JSON with Astro: rejected; the JSON output needs nightly, its format is unstable, and a renderer is weeks of work.

## Consequences

Revisit if docs.rs becomes possible for the Xila crates or if rustdoc JSON becomes stable. The former `/rustdoc/` URLs get no redirect while the site is pre-production (record 0009).

## References

- `scripts/build-rustdoc.mjs`, `scripts/api-shell.mjs`, `api-index.json`
- https://github.com/xila-project/website/issues/129
- https://github.com/xila-project/website/pull/131
