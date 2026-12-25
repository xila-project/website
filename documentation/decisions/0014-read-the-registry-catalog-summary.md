# 0014. Read the registry catalog summary for the package list

- Status: Accepted
- Date: 2026-12-01
- Source: Recorded (https://github.com/xila-project/package_manager/issues/109, https://github.com/xila-project/website/pull/198)
- Crates: all
- Review trigger: the registry catalog schema or the registry entry format changes, or the registry stops publishing `catalog.json`, or the catalog summary publishes the archive size

## Context

Record 0010 made the catalog at `/packages/` read the signed registry index and then one entry per package from the browser. Issue xila-project/package_manager#109 measured the cost: 11 requests for the 10 entries of 1 December 2026, and about 1,500 requests at 500 packages of 3 versions each. The list appeared only after every entry had arrived. The package_manager builder now generates an unsigned summary `catalog.json` next to the signed index, and the registry publication publishes it.

## Decision

The list view of `/packages/` sends one request for `catalog.json`. When the top-level file names pages, it sends one request per `catalog/<page>.json` page. The list, the search and the filters read only this summary. The detail view of one package still fetches the entries of that package alone, at the entry paths the catalog gives: `entry_path` for the latest version, the derived path for the other versions. The parser (`scripts/package-registry.mjs`) checks each catalog item against the patterns and limits of the registry catalog schema of package_manager (format 1, at most 500 packages per file, at least 2 pages when the list is split). It accepts only `https` URLs. It skips an invalid or duplicate item with a report on the page. An empty catalog is valid and shows an empty list. The list filters are the search, the target and the namespace. The detail view shows the versions, target, compatibility, capabilities, size, license, source, archive link, SHA-256, the package key with its suite and generation, and the install command. The parser checks each entry against the patterns and limits of the registry entry schema, including the UTF-8 byte limits that xila-package enforces. The catalog accepts only registry entry format 5, the only format that the registry serves since registry pull request #50 (see the update below). Format 5 entries carry no display name and no publisher, so the catalog shows the package identifier as the title. Registry strings are written with `textContent` only. The page keeps stating that it does not verify signatures. The `package` command on the device verifies them before installation. The catalog summary is unsigned and not trusted; devices never read it.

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

## Update for registry entry format 5

- Status: Accepted
- Date: 2026-12-14
- Source: Recorded (https://github.com/xila-project/registry/pull/50, https://github.com/xila-project/registry/issues/48, registry decision 0011)

Registry pull request #50 moves the registry to entry format 5 in one change: `format_version` 5 and a suite-tagged `package_key.public_key` (`<suite>:<base64 payload>`, for example `ed25519+slh-dsa-sha2-128s`). The format 4 entries move to `history/format-4/` in the same publication, so no format 4 entry stays reachable at the `packages/` paths that the catalog names. The parser of `scripts/package-registry.mjs` now accepts only format 5 and rejects format 4 with the same unsupported-version error as any other format. The detail view shows the key suite next to the package key payload and the key generation.

Keeping a format 4 path beside format 5 was rejected. The cutover serves one format at a time, so a second accepted format would read data that the registry no longer publishes at those paths. Before Xila 1.0 the project replaces old formats instead of carrying compatibility layers, as in the earlier removal of the format 1 path (website#173). The catalog summary stays format 1; the cutover changes only the entries.

## Update for the "Signal paths" restyle of the list

- Status: Accepted
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/263)

This update also applies to the list view that record 0010 started and this record superseded. The list view now shows each package as a card in the look of record 0023: the desk icon, the identifier, the summary, chips, a size bar, the install command with a copy button and a link to the detail view. The list itself still sends one request, for `catalog.json`.

- **Icons.** The registry does not publish the shell shortcut of a package. `src/data/package-icons.ts` copies the `icon_string` and the `icon_color` of each shortcut from xila-project/applications at a named revision. The card draws the two characters in white on that colour, as the graphical shell does. A package without a row gets a neutral icon with the first two letters of the last part of its identifier. The icon is decoration and is hidden from assistive technology.
- **Chips.** The latest version, the license, the fields that differ between the packages, and the number of versions when there is more than one. The fields that are the same for every package stay in one line above the cards.
- **Size bars.** The catalog summary has no archive size. The website build reads the registry entry of the latest version of each package (`registryArchiveSizes` in `src/data/registry-summary.ts`) and writes the sizes into the page. A bar is the archive size divided by the largest archive of the catalog, so a bar keeps its length when a filter hides other packages. The value is in binary units (`formatBinarySize`, for example `93.5 KiB`). A line above the cards names the largest archive and the date of the build that read the sizes. When the live catalog names a newer latest version than the build read, the card shows no bar. The detail view still reads the size from the live entry.
- **Empty states.** The empty registry and a search without a match use the voice of the site: the fact first, the joke after it. The error states keep plain text.
- The signal colour marks only the size bars and the selected version. It is never the colour of text.

Reading every entry in the browser to get the sizes was rejected: it brings back the request count that this record removed. Sizes in the registry catalog summary would remove the build step: see https://github.com/xila-project/package_manager/issues/147.

## Update for the archive size in the catalog summary

- Status: Accepted
- Date: 2026-12-25
- Source: Recorded (https://github.com/xila-project/website/issues/435, https://github.com/xila-project/package_manager/pull/195)

The catalog summary can give `archive_size`, the archive size of the latest version. The website uses this value for the sizes of the package cards and for the total size. The value is optional: without a valid value, the website uses the size from the registry entry. On 25 December 2026 the published catalog has no `archive_size`.

The website build still reads the registry entry of the latest version of each package, because the key fingerprint comes from the package key, and the catalog summary does not give that key. One request for each package and each build remains.
