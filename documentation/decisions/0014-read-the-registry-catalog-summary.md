# 0014. Read the registry catalog summary for the package list

- Status: Accepted
- Date: 2026-12-01
- Source: Recorded (https://github.com/xila-project/package_manager/issues/109, https://github.com/xila-project/website/pull/198)
- Crates: all
- Review trigger: the registry catalog schema or the registry entry format changes, or the registry stops publishing `catalog.json`

## Context

Record 0010 made the catalog at `/packages/` read the signed registry index and then one entry per package from the browser. Issue xila-project/package_manager#109 measured the cost: 11 requests for the 10 entries of 1 December 2026, and about 1,500 requests at 500 packages of 3 versions each. The list appeared only after every entry had arrived. The package_manager builder now generates an unsigned summary `catalog.json` next to the signed index, and the registry publication publishes it.

## Decision

The list view of `/packages/` sends one request for `catalog.json`. When the top-level file names pages, it sends one request per `catalog/<page>.json` page. The list, the search and the filters read only this summary. The detail view of one package still fetches the entries of that package alone, at the entry paths the catalog gives: `entry_path` for the latest version, the derived path for the other versions. The parser (`scripts/package-registry.mjs`) checks each catalog item against the patterns and limits of the registry catalog schema of package_manager (format 1, at most 500 packages per file, at least 2 pages when the list is split). It accepts only `https` URLs. It skips an invalid or duplicate item with a report on the page. An empty catalog is valid and shows an empty list. The list filters are the search, the target and the namespace. The detail view shows the versions, target, compatibility, capabilities, size, license, source, archive link, SHA-256, the package key with its generation, and the install command. The parser checks each entry against the patterns and limits of the registry entry schema, including the UTF-8 byte limits that xila-package enforces. The catalog accepts only registry entry format 4, the only format the registry serves since registry pull request #42. Format 4 entries carry no display name and no publisher, so the catalog shows the package identifier as the title. Registry strings are written with `textContent` only. The page keeps stating that it does not verify signatures. The `package` command on the device verifies them before installation. The catalog summary is unsigned and not trusted; devices never read it.

## Impact on the design priorities

- RAM: one request for the list with up to 500 packages, then one request per page. At 500 packages of 3 versions each, a visit costs 1 request instead of about 1,500.
- Flash memory: no server, no stored catalog. The page is static.
- CPU time: the browser fetches the summary once per page view, cached by the registry's `cache-control`.
- Security and stability: the catalog stays a viewer, not a verifier. It never claims authenticity. It never renders registry strings as HTML. The unsigned summary cannot mislead a device because devices never read it.
- Maintainability: no cross-repository token or dispatch workflow. The registry stays the only data source. The package_manager builder owns the generation of the summary.

## Alternatives that were rejected

- Keeping one request per entry: rejected. The request count grows with the registry, and the list appears only after every entry has arrived.
- Generating one static page per package at build time with a `repository_dispatch` from the registry: rejected, as in record 0010. It indexes better in search engines. It needs a cross-repository token and a workflow.

## Consequences

When the registry grows past 500 packages, the publication writes a top-level file that names the pages, and the list sends one request per page. The page shows the registry index date from the catalog `index_version`.

## References

- `scripts/package-registry.mjs`, `src/components/PackageCatalog.astro`.
- https://github.com/xila-project/package_manager/issues/109.
- https://github.com/xila-project/package_manager/blob/main/schemas/registry-catalog.schema.json.
- https://github.com/xila-project/package_manager/blob/main/schemas/registry-entry.schema.json.
- https://github.com/xila-project/registry/pull/42.
