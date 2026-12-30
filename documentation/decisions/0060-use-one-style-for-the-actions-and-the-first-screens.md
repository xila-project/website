# 0060. Use one style for the actions and the first screens of the site

- Status: Proposed. Changes the button styles of item 9 of 0058. 0072 supersedes the styles of the buttons and of the first screens.
- Date: 2026-12-24
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a new landing page, a change of the signal colour, or a new version of the documentation theme

## Context

Two reviews of the live site, one of the design and one by a technical buyer, found the same break. The landing pages had an orange first action and an outlined Try Xila button. The documentation had a black first action and a black Try Xila button. The first action of the landing pages leads to a documentation page, so the site seemed to end there.

The four first screens also had different heights. On a window of 1440 by 900 pixels, Packages stopped at 716 pixels and the headlines of the pages started at different heights.

## Decision

1. **Two buttons.** `src/styles/xila.css` defines `.xila-button`: solid in the signal colour for the first action of a page, or outlined with the class `secondary`. Each page uses it: the landing pages, the documentation, the package catalog and the 404 page. The link buttons of Starlight take the same look. The buttons of the board flasher use the same colours. Install keeps its red colour, because it erases a board.
2. **One Try Xila button.** The button of the header has an outline on each page. On a page of its menu, the outline and the text take the signal colour.
3. **One first screen.** Why Xila, Hardware and Packages share the headline, the introduction, the actions, a list of three facts and the place of the figure. `src/styles/landing.css` holds these rules. The first screen fills the window, and the line with the Datasheet switch ends it. On a narrow window, the figure comes before the facts. This record does not change the first screen of the home page.
4. **Facts of the first screens.** Hardware names the panel controller and the touch controller that the firmware drives, because they decide the work of a port. Why Xila gives the license of the system and says that an application can stay closed. Packages gives the signature algorithms and the languages.
5. **Title of a documentation page.** It is larger, up to 40 pixels. The metadata line has the date and the two links only. The sentence that says what Xila is moves to the footer. A phone keeps it beside the page actions, because its header shows no links.
6. **Integration work for a product.** The page opens with three parts: what a device maker gets, what the team builds and what is not ready. The five tests and the address come directly after them. The link of the address opens a mail with the questions.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: one definition replaces four definitions of a button and three definitions of a first screen.

## Alternatives that were rejected

- Keep a solid button for Try Xila on the documentation pages: rejected. The button competed with the first action of the page.
- Add a contact form: rejected. The site is static, so a form needs a server or another company that receives the data of the reader.
- Cap the height of the first screen of Packages to show the catalog: rejected. The four pages then have different proportions, and the first row was cut.
