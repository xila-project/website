# 0040. Share navigation and page previews

- Status: Proposed. 0059 supersedes the header entries.
- Date: 2026-12-20
- Source: [Website issue 312](https://github.com/xila-project/website/issues/312)
- Review trigger: Starlight changes the sidebar tree or the site adds locales.

## Context

The mobile menu in [0024](0024-restyle-the-header-after-signal-paths.md) skips nested groups. It duplicates desktop links and depends on private theme selectors ([issue 117](https://github.com/xila-project/website/issues/117)). Shared links show the same logo for every page.

## Decision

Replace the mobile part of 0024 with a native dialog. Use the sidebar tree for documentation links and the same product destinations as the desktop header. Put the trigger last in the header so the visual and keyboard order agree. The browser handles focus and Escape. Keep the desktop disclosure menus and the colours and fonts of 0023.

Build a PNG preview for each published page from its title. Use the local artwork for the icons. A page can add one line under its title with the `previewLine` frontmatter field, for a title that does not say what the page is. The card has no screen capture, because of a brand rule. Keep the existing social image available to external links. The directory and the missing page give visitors another way to reach the documentation.

## Consequences

The mobile menu needs JavaScript. The footer links work without it. A flat list would cost less HTML but omit nested groups. The previews add build time and static files. Browsers do not download them to render a page. These changes have no effect on device firmware.
