# 0001. Build the documentation site with VitePress and Pagefind search

- Status: Superseded by 0005
- Date: 2026-01-11
- Source: Inferred (commit 17d32ec "Replace Hugo with Vitepress", commit c420814 adding Pagefind, the README "Documentation stack" section of that era)
- Crates: all
- Review trigger: superseded; revisit only if the current stack of record 0005 is challenged

## Context

No recorded decision was found. This record is inferred from the code and the history; it states the probable reasons, not a recorded decision. The site was a Hugo site deployed with Docker Compose until 2026-01-11. The repository history shows the replacement by VitePress on 2026-01-11 (commit 17d32ec) and the addition of Pagefind full-text search on 2026-01-14 (commit c420814). The README of that era lists the stack: VitePress "for fast, modern documentation", Diátaxis organization, Mermaid diagrams, Pagefind search and Prettier formatting.

## Decision

The documentation site was rebuilt with VitePress, with Diátaxis navigation, Pagefind search at build time and Prettier formatting, replacing Hugo and its Compose deployment. No decision record states the reasons; the probable reason is a static documentation generator that is faster to build and easier to theme than Hugo.

## Impact on the design priorities

- RAM: no runtime impact; the output is static HTML plus a prebuilt search index.
- Flash memory: no device impact.
- CPU time: the search index is built at build time, not per page view.
- Security and stability: static output on GitHub Pages; no server-side code.
- Maintainability: one Node.js project with a documented stack in the README.

## Alternatives that were rejected

- Keeping Hugo with Docker Compose: replaced on 2026-01-11. The history does not record the reason.

## Consequences

Superseded by record 0005 (Astro and Starlight, 2026-11-07), which records the reasons for the replacement.

## References

- Commit 17d32ec (replace Hugo with VitePress) and commit c420814 (Pagefind) in this repository
- The README "Documentation stack" section at that revision
