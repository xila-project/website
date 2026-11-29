# 0002. Render diagrams with Mermaid in the browser

- Status: Superseded by 0008
- Date: 2026-01-12
- Source: Recorded (commit 99e139d "chore: add mermaid and vitepress-plugin-mermaid to devDependencies" of 2026-01-12, the "Documentation stack" section of the README of that era, pull request #46, issue #132, pull request #135, pull request #165)
- Crates: all
- Review trigger: superseded; revisit only if the D2 rule of record 0008 is challenged

## Context

On 2026-01-12 the site added `mermaid` and `vitepress-plugin-mermaid` (commit 99e139d). The pages of that era carry `pre.mermaid` blocks, and a script in the page footer renders them in the browser with the Mermaid library. The README "Documentation stack" section of that era lists "Integrated with Mermaid for diagrams" (pull request #46). At the end of the VitePress era the site carried about 50 Mermaid diagrams (issue #132). The defects that later motivated the replacement are recorded in issue #132: colours, stroke widths and rounded corners that do not match the square black-and-white design, rendering after the page load with a possible layout shift, a theme chosen once at page load that does not follow the site toggle, the library loaded on every page that has a diagram, and shapes that carry no meaning.

## Decision

Diagrams were written as Mermaid blocks and rendered in the browser by the Mermaid library through `vitepress-plugin-mermaid` (commit 99e139d), with the theme chosen once at page load. Mermaid is the diagram integration that the VitePress ecosystem provides out of the box: commit 99e139d adds exactly that plugin, and the README of that era lists Mermaid as the diagram library (pull request #46).

## Impact on the design priorities

- RAM: the Mermaid library loads on every page that has a diagram. Measured in the diagram trial of pull request #135 (2026-11-24): a page with a diagram downloads 2.4 MB of decoded JavaScript, against 0.1 MB without a diagram. The site carried about 50 diagrams at the end of the VitePress era (issue #132).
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
- The `pre.mermaid` blocks of the VitePress era.
- [Issue #132](https://github.com/xila-project/website/issues/132) (defects, about 50 diagrams).
- [Pull request #135](https://github.com/xila-project/website/pull/135) (trial and measurements).
- [Pull request #165](https://github.com/xila-project/website/pull/165) (removal).
