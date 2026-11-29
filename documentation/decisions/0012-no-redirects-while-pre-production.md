# 0012. Move pages directly and add no redirects while pre-production

- Status: Accepted
- Date: 2026-11-24
- Source: Recorded (https://github.com/xila-project/website/blob/main/AGENTS.md, https://github.com/xila-project/website/issues/147)
- Crates: all
- Review trigger: the first website release happens

## Context

The site is not released yet. Renaming or moving a page breaks every external link to the old URL. GitHub Pages has no server-side redirect. A redirect needs one stub page per old URL or a script in `404.html`.

## Decision

While the site is pre-production, move pages directly and update the links instead of adding redirects. A redirect is added only when URL compatibility is explicitly requested. The former `/rustdoc/` API URLs therefore got no redirect when the API moved to `/api/` (issue #147, option 1, decided 2026-11-25). No Xila repository links to the old URLs. The status code stays 404 for search engines.

## Impact on the design priorities

- RAM: no impact.
- Flash memory: no stub pages (about 8,800 extra files for the API alone).
- CPU time: no redirect script to run.
- Security and stability: no redirect targets to maintain.
- Maintainability: one rule in `AGENTS.md`. The navigation changes of issue #150 moved pages. Their fragments were preserved only where a board tab needed it.

## Alternatives that were rejected

- A `404.html` script that maps old prefixes to new URLs: rejected while pre-production. It keeps 404 status codes. It adds a permanent mapping to maintain.
- Stub pages with a meta refresh per old URL: rejected. Thousands of extra files for a site that is not released.

## Consequences

After the first release, the rule changes. Preserve old URLs with redirects when compatibility is requested.

## References

- AGENTS.md "Navigation and links".
- https://github.com/xila-project/website/issues/147.
