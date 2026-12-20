# 0042. Publish static documentation and data for tools

- Status: Proposed
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/326)
- Crates: website
- Review trigger: The combined Markdown exceeds 1 MiB, the Starlight article structure changes or clients need live registry data.

## Context

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) serves static files. A [Model Context Protocol (MCP) server](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) needs a process that reads JSON-RPC requests and sends responses. GitHub Pages cannot run that process.

## Decision

Publish a [reading list](https://llmstxt.org/), one Markdown file per published Starlight page and a combined download. Use the home page description for the project summary. Select the reading list by route and obtain each title, description and link from the collection. Fail the build if a selected page moves without an update to the list.

Convert the rendered article after Starlight resolves components and links. Keep the text of every tab and link diagrams to their HTML page. Omit navigation, scripts and interactive controls. Pages that contain only a browser tool or a home page layout have a title, link and summary. Exclude drafts, the error page, redirects and individual generated Rust API pages. Include both API entry pages.

Publish [the index schema](../../README.md#json-index-schema) with the website source. Generate `/xila.json` from the collection, the flasher targets and staged release, and the same registry snapshot that the site reads for package counts. Report incomplete or unavailable catalog data explicitly.

[Tools issue 50](https://github.com/xila-project/tools/issues/50) tracks a local `xila mcp` subcommand. It will read the static files and handle requests over standard input and output.

## Impact on the design priorities

- RAM and flash memory: No change to firmware. The browser does not request these files on page load.
- CPU time: The build converts each article once. Clients can request one article without parsing the whole site.
- Security and stability: The index is unsigned. It cannot authorize installation. The website needs no server process or new credentials.
- Maintainability: The build checks the alternate links, page coverage, combined text and index against the site.

## Alternatives and consequences

Publishing raw MDX leaves imports and component expressions in the text. A hosted MCP service requires a second deployment and an operator. Static files use the existing deployment and change when the website rebuilds.

On 20 December 2026 a local production build with the published API index produced about 535 KiB of UTF-8 Markdown for 102 pages. A 1 MiB limit allows almost twice that content while keeping the bulk download bounded. Validation fails above this limit. Review splitting the download by section before increasing the limit. Never truncate a page to fit.
