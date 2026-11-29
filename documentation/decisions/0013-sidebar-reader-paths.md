# 0013. Group the sidebar into reader paths with labels equal to page titles

- Status: Accepted
- Date: 2026-11-24
- Source: Recorded (https://github.com/xila-project/website/issues/150, https://github.com/xila-project/website/pull/152, https://github.com/xila-project/website/pull/177, https://github.com/xila-project/website/pull/178)
- Crates: all
- Review trigger: the reader paths change, or Starlight changes its sidebar internals

## Context

The sidebar was a flat list per section. Labels drifted from the page titles ("Build a guest" for the page "Build a guest application"), and the architecture subsystems, libraries, drivers and executables were buried one level under "Architecture". Readers could not see the reader paths (run Xila, build applications, develop Xila).

## Decision

The sidebar groups pages into reader paths and every sidebar label equals the page title: Tutorials; How-to guides with the groups Run Xila, Build applications and Develop Xila; Reference with the same three groups; Explanation with Architecture (overview, component map, guest applications), then Subsystems, Libraries, Drivers and Executables as siblings, plus a Topics group. Overview pages show one card grid per group. Page titles use the real names (LittleFS, Graphics bindings, Wasm, Package format). When a page moves, its old URL redirects only when compatibility is requested (record 0012); board tabs keep their fragments through the deep-link component.

## Impact on the design priorities

- RAM: no impact.
- Flash memory: no impact.
- CPU time: no impact.
- Security and stability: labels equal titles, so navigation and search results agree with the page.
- Maintainability: one rule (label equals title) enforced in review; the sidebar stays in `astro.config.mjs`.

## Alternatives that were rejected

- Keeping the flat per-section list: rejected; it hid the reader paths and let labels drift.
- Auto-generating the sidebar from the file tree: rejected; the groups carry the reader paths, which a file tree does not express.

## Consequences

New pages join a group in `astro.config.mjs` with the label copied from the `title` frontmatter.

## References

- `astro.config.mjs` sidebar
- https://github.com/xila-project/website/issues/150
- https://github.com/xila-project/website/pull/152
