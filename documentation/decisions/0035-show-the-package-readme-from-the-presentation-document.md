# 0035. Show the package README from the presentation document

- Status: Accepted
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/package_manager/issues/154, registry decision 0012)
- Crates: all
- Review trigger: the registry catalog or the presentation document format changes, the catalog starts to verify signatures, or a README needs Markdown that the subset does not render

## Context

The detail view of `/packages/` shows the summary and the facts of a registry entry. It does not show what the application looks like or how to use it. Package Manager adds a presentation document for each package version (its decision record 0027). The registry signs it and serves it at `presentation/<identifier path>/<version>.json`. It pins the README by HTTPS URL, size and SHA-256, and the URL names the full commit of the release. It also gives the desk icon. The registry catalog gives the path of the document of the latest version and its icon (`presentation_path`, `icon`).

## Decision

- The catalog parser reads the optional `presentation_path` and `icon` of each catalog package. A card uses the icon of the catalog when it has one, else the icon of `src/data/package-icons.ts`.
- When the selected version is the latest version and the catalog names its document, the detail view adds a README panel. The page fetches the document from the registry, then the README from its URL. It shows the README only when its size and SHA-256 equal the pin. A README of another size or digest shows an error.
- `scripts/package-readme.mjs` renders a Markdown subset with DOM nodes and `textContent` only: headings, paragraphs, fenced code, lists, block quotes, tables, rules, inline code, emphasis, links, images and autolinks. Raw HTML stays text. README headings start at `h4`, under the `h3` of the panel.
- Links resolve against the README URL. Only HTTPS links render. A link without a scheme that starts with `//` stays text. A file of a GitHub repository opens on `github.com` at the same commit.
- Only relative PNG, JPEG and WebP files under the README directory load as images. Other HTTPS images become links. A link inside another link keeps only its label.
- Each request times out after 15 seconds. The page caches successful loads by package, version and document path. A later visit retries a failed load.
- A table needs matching header and separator widths. The renderer allows 32 columns and 256 rows per table, including the header. It allows 2,048 cells per README, including padding. It shows larger tables as plain text to bound the number of page elements.

## Impact on the design priorities

- RAM: each cached README holds at most 32 KiB of source text. Only the selected package has a rendered README.
- Flash memory: no effect on devices. Devices never read the presentation document.
- CPU time: two requests and one SHA-256 calculation on the first successful load of each README.
- Security and stability: the page never inserts README text as HTML. As for the entries (record 0014), the page does not verify the signature of the document. The SHA-256 check stops a README that changed after publication on its host. The page does not check images, but it loads only images of the released commit.
- Maintainability: one module with tests. No Markdown dependency is added to the page.

## Alternatives that were rejected

- A Markdown library with an HTML sanitizer: rejected. It adds tens of kilobytes to the page and an HTML path that must stay safe.
- Images from any host: rejected. They can change after the release and they let a third party see each visit.
- Verifying the signature of the document in the page: rejected for now. The hybrid signature needs an SLH-DSA verifier in JavaScript, and the page does not verify entries either.

## Consequences

- The README shows only for the latest version, because the catalog names only its document.
- `src/data/package-icons.ts` stays until every official package has a presentation document. Then it can go.
- A README that uses Markdown outside the subset shows some markup as text.
