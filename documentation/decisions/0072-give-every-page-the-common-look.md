# 0072. Give every page the common look of the Xila web pages

- Status: Proposed. Supersedes 0023, 0024, 0028 and 0031, the button and first screen styles of 0060, the ground and the figures of 0061, the switch of the products of 0066, and the list of the limits of 0071.
- Date: 2026-12-30
- Source: Maintainer decision on 2026-12-30, after a trial of the look with pictures
- Crates: none
- Review trigger: a new version of Starlight that changes the markup of the side list, the tabs or the code blocks, or a third site that needs a part which only this repository has

## Context

The website, the board manager and the generated API pages had three sets of styles. The website had its own header, menus, footer, tokens and fonts, and it corrected a second theme on top of Starlight. A change of one page often moved another page.

The repository [`web_interface`](https://github.com/xila-project/web_interface) now has the values and the parts that all Xila web pages share.

## Decision

1. **Values, fonts and parts come from the package `xila-web-interface`.** The website installs it from GitHub at a fixed commit. The colours of the palette do not change.
2. **One design language.** Black, white and one paper ground. The signal colour is a square of 7 pixels that marks the present place, or a part of a figure. It is never a ground for text. Labels are in the text face. The monospace face is only for code and for what a computer prints.
3. **The header has the three links** Documentation, Packages and Try Xila, the search, GitHub, Matrix and the theme button. It has no menu that opens below a link. On a phone, one menu has the same links, the side list of the page, the board flasher and the contact.
4. **Two footers.** A documentation page has one line: author, logo credit, license, About Xila, source code, Matrix, contact and legal notice. Each other page also has the directory of the site in four lists. The home page has this directory, so each of its links is one click from the home page.
5. **Starlight owns the documentation.** `src/styles/documentation.css` gives its values and changes only what the look needs. The site does not use `starlight-theme-black` any more.
6. **Markdown stays plain.** `scripts/rehype-parts.mjs` gives the tables, the numbered lists, the notes and the lists of related pages the look of the shared parts when the site is built. On a phone, a row of a table becomes a block, and each value has the name of its column.
7. **What Xila prints is on black. What another computer prints is on paper.** A code block with a title that starts with "Xila" is on black.
8. **Notes have one line on the left.** The weight of the line and an icon say how important the note is, not a colour.
9. **No Datasheet mode.** The site has one version of each page. The home page has no text that hides a fact.
10. **No icons in the side list.** The words are sufficient, and the icons cost one style sheet of generated images.
11. **The home page shows screens of real applications.** The three products are three screens, not a switch. Six applications have a screen, and a phone shows the screen of the first three. No picture has the time of a computation in the browser. The tested boards are a table with a bar that compares their memory. The sections are on white or on paper. The map of the system has its own section. The products come before the crash. A short section says how a device without a screen starts.
12. **The packages are rows.** Each row has the screen, the needs, the size and the copy button of a package. The complete row opens the package. Packages and Compare end with the same evaluation section.
13. **The home page names its open work in one sentence.** This changes record 0071: the evaluation page has each limit, and the home page links to it.
14. **No script of React in the pages.** The shared parts are React components, and the build writes them as plain HTML. The header, the menu and the theme button use one small script of the package.

## Impact on the design priorities

- RAM, flash memory and CPU time: no effect on devices. The page of the first application tutorial becomes about 27 percent smaller, from 186.9 KiB to 136.0 KiB (transfer size of the page and its files).
- Security and stability: no request to another site is added, and the policy for the scripts of the API pages does not change.
- Maintainability: the website loses its own header menus, tokens, fonts and theme corrections.

## Alternatives that were rejected

- Keep `starlight-theme-black` and change its colours: rejected, because each update of the theme needed corrections in the website.
- Copy the values into the website: rejected, because the sites then differ after the first change.
- Hydrate the shared parts in the browser: rejected, because a page then loads React for a header.
- Colour each kind of note: rejected, because the palette has one signal colour, and colour alone does not help each reader.

## Consequences

- A change of the look for all sites is a change in `web_interface`, then a new commit in `package.json`.
- A new page uses the classes `page-*` of `src/styles/site.css` and the shared parts `xila-*`. It does not define its own button, table or list.
- The pages keep their addresses.

## References

- [0021. Limit documentation prose width](0021-limit-documentation-prose-width.md)
- [0023. Base the visual design on the "Signal paths" concept](0023-base-the-visual-design-on-signal-paths.md)
- [0060. Use one style for the actions and the first screens](0060-use-one-style-for-the-actions-and-the-first-screens.md)
- [0071. Keep the state of the project in the last section](0071-keep-the-state-of-the-project-in-the-last-section.md)
