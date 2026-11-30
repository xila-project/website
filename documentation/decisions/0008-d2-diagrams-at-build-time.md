# 0008. Render every diagram with D2 at build time

- Status: Accepted
- Date: 2026-11-24
- Source: Recorded (https://github.com/xila-project/website/issues/132, https://github.com/xila-project/website/pull/146, https://github.com/xila-project/website/pull/165, https://github.com/xila-project/website/blob/main/AGENTS.md)
- Crates: all
- Review trigger: astro-d2 drops the WebAssembly build, or a diagram needs a new shape

## Context

The site had about 50 Mermaid diagrams rendered in the browser. Their colours, stroke widths and rounded corners did not match the square black-and-white design. They appeared after page load. The theme did not follow the site toggle. The Mermaid library loaded on every page with a diagram. The shapes carried no meaning. A storage, a hardware part and a software layer looked the same.

## Decision

This record supersedes record 0002 (browser-rendered Mermaid). Every diagram of the site is a D2 block. `astro-d2` (pinned) renders it at build time to a static inline scalable vector graphics (SVG) image. It runs D2.js as WebAssembly. The build needs no `d2` binary. The page loads no diagram script. Mermaid was removed entirely (pull request #165). The stylesheet `src/styles/diagrams.css` maps every colour, stroke and font of a diagram to the site theme variables. One render serves the light and the dark theme. The shared shape vocabulary lives in `src/diagrams/xila.d2`. `scripts/remark-d2-preamble.mjs` prepends it to every block. One shape always means the same kind of thing. A cylinder means stored data. A document means a signed record. An oval means a key. A hexagon means hardware. A diamond means a decision. A thick `trust` arrow means signing or authentication. Every diagram carries a title for assistive technology in the fence metadata. Layout rules keep diagrams crossing-free. Plain chains or one top-to-bottom flow stay under the 832 px content column. Labels are short. No `grid-columns` with labelled arrows between cells. In D2, `-->` is a solid arrow. A returned value or an optional relation needs `class: optional`. Diagrams may be redesigned, not just translated.

## Impact on the design priorities

- RAM: no client-side rendering. The SVG is inline in the static HTML.
- Flash memory: measured in the trial of pull request #135 (2026-11-24). The D2 SVG of the repository-layering diagram is 6.2 KB (1.8 KB gzip) against 18 KB (3.6 KB gzip) for themed Mermaid. A D2 page downloads no diagram JavaScript, against 2.4 MB decoded for a page with a Mermaid diagram.
- CPU time: rendering happens once at build time, not per page view.
- Security and stability: no client script parses diagram text. The theme toggle needs no second render.
- Maintainability: one shape vocabulary and authoring rules in the AGENTS.md "Diagrams" section.

## Alternatives that were rejected

- Themed Mermaid rendered at build time (`rehype-mermaid`): rejected. It needs a headless browser at build time. It gives limited control of shapes and layout.
- Keeping the browser-rendered Mermaid: rejected for the defects listed in the context.

## Consequences

New diagrams are D2 only. A `mermaid` fence no longer renders. The conversion was done in batches and audited. 12 more pages got diagrams (pull requests #155 to #167).

## References

- AGENTS.md section "Diagrams".
- `src/diagrams/xila.d2`, `src/styles/diagrams.css`.
- https://github.com/xila-project/website/issues/132.
- https://github.com/xila-project/website/pull/135.
- https://github.com/xila-project/website/pull/146.
