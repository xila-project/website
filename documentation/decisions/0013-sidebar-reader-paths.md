# 0013. Group the sidebar into reader paths with labels equal to page titles

- Status: Accepted
- Date: 2026-11-24
- Source: Recorded (https://github.com/xila-project/website/issues/150, https://github.com/xila-project/website/pull/152, https://github.com/xila-project/website/pull/177, https://github.com/xila-project/website/pull/178)
- Crates: all
- Review trigger: the reader paths change, or Starlight changes its sidebar internals

## Context

The sidebar was a flat list per section. Labels drifted from the page titles ("Build a guest" for the page "Build a guest application"). The architecture subsystems, libraries, drivers and executables were buried one level under "Architecture". Readers could not see the reader paths (run Xila, build applications, develop Xila).

## Decision

The sidebar groups pages into reader paths. Every sidebar label equals the page title. The first group is Tutorials. How-to guides have the groups Run Xila, Build applications and Develop Xila. Reference has the same three groups. Explanation starts with Architecture (overview, component map, guest applications). Subsystems, Libraries, Drivers and Executables are siblings. A Topics group follows. Overview pages show one card grid per group. Page titles use the real names (LittleFS, Graphics bindings, Wasm, Package format). When a page moves, its old URL redirects only when compatibility is requested (record 0012). Board tabs keep their fragments through the deep-link component.

## Impact on the design priorities

- RAM: no impact.
- Flash memory: no impact.
- CPU time: no impact.
- Security and stability: labels equal titles. Navigation and search results agree with the page.
- Maintainability: one rule (label equals title) enforced in review. The sidebar stays in `astro.config.mjs`.

## Alternatives that were rejected

- Keeping the flat per-section list: rejected. It hid the reader paths. It let labels drift.
- Auto-generating the sidebar from the file tree: rejected. The groups carry the reader paths. A file tree does not express them.

## Consequences

New pages join a group in `astro.config.mjs` with the label copied from the `title` frontmatter.
The sidebar renders the overview of a nested group as a separate link beside
the disclosure. For example, "Subsystems overview" opens the landing page
while "Subsystems" expands or collapses the list. Keep the overview in the
sidebar tree so breadcrumbs and previous and next links use the same order.

## References

- `astro.config.mjs` sidebar.
- https://github.com/xila-project/website/issues/150.
- https://github.com/xila-project/website/pull/152.

## Update on 23 December 2026

The component map is removed from the Architecture group. It promised every crate of three repositories, but nobody updated it for new crates. The index pages of the Subsystems, Libraries, Drivers and Executables groups link to the page of each component.
