# 0002. Render diagrams with Mermaid in the browser

- Status: Superseded by 0008
- Date: 2026-01-12
- Source: Inferred (commit 99e139d "chore: add mermaid and vitepress-plugin-mermaid to devDependencies")
- Crates: all
- Review trigger: superseded; revisit only if the D2 rule of record 0008 is challenged

## Context

No recorded decision was found. This record is inferred from the code and the history; it states the probable reasons, not a recorded decision. On 2026-01-12 the site added `mermaid` and `vitepress-plugin-mermaid` (commit 99e139d), and the pages of that era carry `pre.mermaid` blocks that a script in the page footer renders in the browser with the Mermaid library.

## Decision

Diagrams were written as Mermaid blocks and rendered in the browser by the Mermaid library, with the theme chosen once at page load. No decision record states the reasons; the probable reason is that Mermaid is the diagram format the VitePress ecosystem supports out of the box.

## Impact on the design priorities

- RAM: the Mermaid library loads on every page that has a diagram. Not measured.
- Flash memory: no device impact.
- CPU time: rendering happens per page view in the browser. Not measured.
- Security and stability: client-side rendering of diagram text; the theme does not follow the site toggle.
- Maintainability: one diagram language, no build-time rendering.

## Alternatives that were rejected

- None recorded.

## Consequences

Superseded by record 0008 (D2 rendered at build time, 2026-11-24), which lists the defects that motivated the replacement.

## References

- Commit 99e139d in this repository
- The `pre.mermaid` blocks of the VitePress era
