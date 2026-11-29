# 0001. Build the documentation site with VitePress and Pagefind search

- Status: Superseded by 0005
- Date: 2026-01-11
- Source: Recorded (commit 17d32ec "Replace Hugo with Vitepress" of 2026-01-11, commit c420814 "add pagefind and vitepress-plugin-pagefind" of 2026-01-14, the "Documentation stack" section of the README of that era, pull request #46)
- Crates: all
- Review trigger: superseded; revisit only if the current stack of record 0005 is challenged

## Context

The site was built with Hugo until 2026-01-11. On that date the maintainer replaced Hugo with VitePress (commit 17d32ec). That commit removes the Hugo build chain: the continuous integration workflow installs Go 1.25, Dart Sass 1.91.0 and the Hugo 0.149.0 extended binary, and the repository carries a Netlify configuration, a `go.mod` and the Compose Hugo theme as a submodule. The new deploy workflow runs a plain Node.js and npm build and uploads the result to GitHub Pages. Pagefind full-text search was added on 2026-01-14 (commit c420814). The README "Documentation stack" section of that era (pull request #46) records the reason: the site is built with VitePress "for fast, modern documentation", with Diátaxis organization, Mermaid diagrams, Pagefind search and Prettier formatting.

## Decision

The documentation site was rebuilt with VitePress on 2026-01-11, with Diátaxis navigation, Pagefind search at build time and Prettier formatting, replacing Hugo, its Compose theme and its Netlify deployment chain with a plain Node.js build on GitHub Pages. The recorded reason is a static documentation generator that builds fast and modern (commit 17d32ec, the README of that era in pull request #46).

## Impact on the design priorities

- RAM: no runtime impact. The output is static HTML plus a prebuilt search index.
- Flash memory: no device impact.
- CPU time: the search index is built at build time, not per page view.
- Security and stability: static output on GitHub Pages. No server-side code runs.
- Maintainability: one Node.js project with a documented stack in the README.

## Alternatives that were rejected

- Keeping Hugo: replaced on 2026-01-11 (commit 17d32ec). The Hugo era needed a Go toolchain, Dart Sass and a downloaded Hugo binary in every build, plus a Netlify configuration and a theme submodule. The commit removes all of them.

## Consequences

Superseded by record 0005 (Astro and Starlight, 2026-11-07), which records the reasons for the replacement.

## References

- [Commit 17d32ec "Replace Hugo with Vitepress" (2026-01-11)](https://github.com/xila-project/website/commit/17d32ecaac574458666c91756cb284118033d190), with the Hugo workflow, `netlify.toml`, `go.mod` and Compose theme it removes.
- [Commit c420814 "chore: add pagefind and vitepress-plugin-pagefind dependencies" (2026-01-14)](https://github.com/xila-project/website/commit/c4208148d30842d071c7594c3e18aa70a4699686).
- The README "Documentation stack" section of that era, added by [pull request #46](https://github.com/xila-project/website/pull/46) (commit 016cbc0).
- [Pull request #78](https://github.com/xila-project/website/pull/78), the migration that superseded this record.
