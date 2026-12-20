# 0038. Show the package signing key in the catalog

- Status: Proposed
- Date: 2026-12-20
- Source: https://github.com/xila-project/website/issues/310
- Review trigger: the registry summary supplies keys, sizes or application previews.

## Context

The catalog lists packages from the live registry (record 0014). On 20 December 2026, the registry listed 13 packages. None had a presentation document. The build already reads the latest entry for each archive size.

## Decision

Show the first 12 characters of the public key payload with each archive size. Read both from the same entry. Hide both when the live version differs. Keep the suite, full key and generation in the detail view. A prefix is a visual aid. It does not authenticate a package. The device verifies signatures and file hashes during installation.

Derive the title from the last part of the identifier. Keep the full identifier beside it. Show the runtime and version on each card. Offer target and namespace filters only when there is a choice. Keep common fields and the source of the measurements under **Registry data**.

Use the browser captures of record 0025 for the preview selector. Offer a capture only when the live catalog lists its package. The capture shows the browser demonstration and can differ from a release. The release README follows record 0035. Show it after the installation options and before the entry fields.

## Consequences

The list makes no additional registry requests. A missing build entry leaves the live package searchable. A new capture requires a website change. The device needs no additional memory or processing time.

Fetching each key in the browser would restore the request cost that record 0014 removed. Loading every README to find previews would also require extra requests.
