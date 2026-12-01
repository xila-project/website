# 0010. Read the package registry from the browser in the catalog

- Status: Superseded by 0014
- Date: 2026-11-24
- Source: Recorded (https://github.com/xila-project/website/issues/106, https://github.com/xila-project/website/pull/108, https://github.com/xila-project/website/blob/main/scripts/package-registry.mjs)
- Crates: all
- Review trigger: superseded; revisit only if the catalog summary of record 0014 is challenged

## Context

The registry publishes signed metadata at `registry.xila.dev` with `access-control-allow-origin: *` and a short cache. No page let a user browse the published packages and see how to install them.

## Decision

The catalog at `/packages/` reads `registry.xila.dev` directly from the browser. It sends one request for the signed index. It sends at most 6 concurrent requests for the entries. The site needs no rebuild when the registry changes. A new package appears within about 10 minutes. The parser (`scripts/package-registry.mjs`) checks each entry against the patterns and limits of the registry entry schema of package_manager. It accepts only `https` URLs. It skips a failed or invalid entry with a report on the page. The list view has search and filters by target and publisher. The detail view shows the versions, target, compatibility, capabilities, size, license, source, archive link, SHA-256 and the install command. Registry data is written with `textContent` only. The page states that it does not verify signatures. The `package` command on the device verifies them before installation. The catalog accepts only the current entry format. The temporary format 1 path was removed when the registry served format 2 (pull request #173).

## Impact on the design priorities

- RAM: one request per entry. Acceptable for tens of packages.
- Flash memory: no server, no stored catalog. The page is static.
- CPU time: the browser fetches the entries once per page view, cached by the registry's `cache-control`.
- Security and stability: the catalog is a viewer, not a verifier. It never claims authenticity. It never renders registry strings as HTML.
- Maintainability: no cross-repository token or dispatch workflow. The registry stays the only data source.

## Alternatives that were rejected

- Generating one static page per package at build time with a `repository_dispatch` from the registry: rejected for now. It indexes better in search engines. It needs a cross-repository token and a workflow. Add it on top later if search indexing matters.

## Consequences

If the registry grows large, the registry publish step can generate a summary file instead of one request per entry.

## References

- `scripts/package-registry.mjs`, `src/components/PackageCatalog.astro`.
- https://github.com/xila-project/website/issues/106.
- https://github.com/xila-project/website/pull/108.
