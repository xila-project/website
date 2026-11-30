# 0002. Render diagrams with Mermaid in the browser

- Status: Superseded by 0008
- Date: 2026-01-12
- Source: Inferred (commit 99e139d "chore: add mermaid and vitepress-plugin-mermaid to devDependencies" of 2026-01-12, the "Documentation stack" section of the README of that era, pull request #46, issue #132, pull request #135, pull request #165)
- Crates: all
- Review trigger: superseded; revisit only if the D2 rule of record 0008 is challenged

## Context

On 2026-01-12 the site added `mermaid` and `vitepress-plugin-mermaid` (commit 99e139d). No recorded decision was found: the reasons below are inferred. The VitePress configuration renders the blocks through `vitepress-plugin-mermaid`, and the README "Documentation stack" section of that era lists Mermaid for diagrams (pull request #46). The later Astro site (pull request #78) renders `pre.mermaid` blocks in the browser with a footer script. Issue #132 records about 50 diagrams on that Astro site. It also records style differences, a possible layout shift after page load and a diagram theme that does not follow the site toggle. The Astro diagram trial measured a decoded JavaScript page payload of 2.4 MB with a diagram and 0.1 MB without one (pull request #135, 2026-11-24).

## Decision

Diagrams were written as Mermaid blocks and rendered in the browser by the Mermaid library, with the theme chosen once at page load. No decision record states the reasons. The probable reason is that Mermaid is the diagram format the VitePress ecosystem supports out of the box.

## Impact on the design priorities

- RAM: browser memory use was not measured.
- Flash memory: no device impact.
- CPU time: rendering happens per page view in the browser, after the page load. Not measured.
- Security and stability: client-side rendering of diagram text. The theme does not follow the site toggle.
- Maintainability: one diagram language, no build-time rendering.

## Alternatives that were rejected

- None recorded for the original choice of 2026-01-12. The replacement decision of 2026-11-24 (record 0008, issue #132) rejected themed Mermaid rendered at build time and browser-rendered Mermaid for the defects listed in the context.

## Consequences

Superseded by record 0008 (D2 rendered at build time, 2026-11-24), which lists the defects that motivated the replacement. Mermaid was removed entirely in pull request #165.

## References

- [Commit 99e139d "chore: add mermaid and vitepress-plugin-mermaid to devDependencies" (2026-01-12)](https://github.com/xila-project/website/commit/99e139d3a5f553a29022d9cfd71a35b359e94d9e).
- The README "Documentation stack" section of that era, added by [pull request #46](https://github.com/xila-project/website/pull/46).
- [Pull request #78](https://github.com/xila-project/website/pull/78) (Astro migration and footer renderer).
- [Issue #132](https://github.com/xila-project/website/issues/132) (defects, about 50 diagrams).
- [Pull request #135](https://github.com/xila-project/website/pull/135) (trial and measurements).
- [Pull request #165](https://github.com/xila-project/website/pull/165) (removal).
