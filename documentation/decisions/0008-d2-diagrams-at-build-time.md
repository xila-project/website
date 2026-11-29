# 0008. Render every diagram with D2 at build time

- Status: Accepted
- Date: 2026-11-24
- Source: Recorded (https://github.com/xila-project/website/issues/132, https://github.com/xila-project/website/pull/146, https://github.com/xila-project/website/pull/165, https://github.com/xila-project/website/blob/main/AGENTS.md)
- Crates: all
- Review trigger: astro-d2 drops the WebAssembly build, or a diagram needs a new shape

## Context

The site had about 50 Mermaid diagrams rendered in the browser. Their colours, stroke widths and rounded corners did not match the square black-and-white design, they appeared after page load, the theme did not follow the site toggle, the Mermaid library loaded on every page with a diagram, and the shapes carried no meaning (a storage, a hardware part and a software layer looked the same).

## Decision

This record supersedes record 0002 (browser-rendered Mermaid). Every diagram of the site is a D2 block, rendered at build time to a static inline SVG by `astro-d2` (pinned), which runs D2.js as WebAssembly, so the build needs no `d2` binary and the page loads no diagram script. Mermaid was removed entirely (pull request #165). The stylesheet `src/styles/diagrams.css` maps every colour, stroke and font of a diagram to the site theme variables, so one render serves the light and the dark theme. The shared shape vocabulary lives in `src/diagrams/xila.d2` and `scripts/remark-d2-preamble.mjs` prepends it to every block: one shape always means the same kind of thing (cylinder for stored data, document for a signed record, oval for a key, hexagon for hardware, diamond for a decision, thick `trust` arrow for signing or authentication). Every diagram carries a title for assistive technology in the fence metadata. Layout rules keep diagrams crossing-free: plain chains or one top-to-bottom flow under the 832 px content column, short labels, and no `grid-columns` with labelled arrows between cells. In D2, `-->` is a solid arrow, so a returned value or an optional relation needs `class: optional`. Diagrams may be redesigned, not just translated.

## Impact on the design priorities

- RAM: no client-side rendering; the SVG is inline in the static HTML.
- Flash memory: smaller page payloads than a client-side diagram library. Not measured.
- CPU time: rendering happens once at build time, not per page view.
- Security and stability: no client script parses diagram text; the theme toggle needs no second render.
- Maintainability: one shape vocabulary and authoring rules in the AGENTS.md "Diagrams" section.

## Alternatives that were rejected

- Themed Mermaid rendered at build time (`rehype-mermaid`): rejected; it needs a headless browser at build time and gives limited control of shapes and layout.
- Keeping the browser-rendered Mermaid: rejected for the defects listed in the context.

## Consequences

New diagrams are D2 only; a `mermaid` fence no longer renders. The conversion was done in batches and audited so that 12 more pages got diagrams (pull requests #155 to #167).

## References

- AGENTS.md section "Diagrams"
- `src/diagrams/xila.d2`, `src/styles/diagrams.css`
- https://github.com/xila-project/website/issues/132
- https://github.com/xila-project/website/pull/146
