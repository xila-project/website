# 0005. Build the site with Astro and Starlight

- Status: Accepted
- Date: 2026-11-07
- Source: Recorded (https://github.com/xila-project/website/pull/78, https://github.com/xila-project/website/blob/main/astro.config.mjs, https://github.com/xila-project/website/blob/main/package.json)
- Crates: all
- Review trigger: a Starlight major version breaks an override (issues #117, #175)

## Context

The site was built with VitePress. The Xila identity is black and white, square and uses Montserrat. The documentation needs a sidebar, search, themes and a sitemap that match that design.

## Decision

This record supersedes record 0001 (VitePress). The site uses Astro with the Starlight documentation plugin and the `starlight-theme-black` theme, adapted to the Xila black-and-white identity and Montserrat. Pages live in `src/content/docs/`. Each page heading is the `title` frontmatter. Starlight renders it once. The sidebar is explicit in `astro.config.mjs`. `@astrojs/sitemap` generates the sitemap. `robots.txt` points to it. Pages are served with or without a trailing slash (`trailingSlash: "ignore"`). Content links omit it. The deploy workflow uploads `dist/` to GitHub Pages. The home page is a Starlight splash page.

## Impact on the design priorities

- RAM: no device impact. The site is static HTML. Pages load no framework script.
- Flash memory: no device impact.
- CPU time: the build renders static pages. Search (Pagefind) is a prebuilt index, not a client computation.
- Security and stability: static output on GitHub Pages. No server-side code runs for a page view.
- Maintainability: Starlight provides the sidebar, search, themes and pagination. Overrides are limited to the components that carry the Xila look.

## Alternatives that were rejected

- Keeping VitePress: rejected because its default look and components did not match the Xila design and needed more custom code than the Starlight theme.
- A fully custom site without a documentation framework: rejected. It would duplicate sidebar, search, sitemap and theme handling.

## Consequences

Component overrides depend on Starlight internals (tracked in issues #117 and #175). Version bumps need a check of the overridden components (pull request #160).

## References

- `astro.config.mjs`, `package.json`.
- https://github.com/xila-project/website/pull/78.
