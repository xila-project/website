# 0059. Order the site for a company that builds devices

- Status: Proposed. Changes the header entries of 0040, parts of the home page of 0057, the regulation and comparison sections of Why Xila of 0058, the first screen and the board rows of 0039 and the cards of the catalog of 0037. 0069 removes the Hardware link of item 1 and supersedes item 15. 0070 removes the Why Xila link of item 1 and changes the order of item 4.
- Date: 2026-12-24
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a recorded package update on a board, a first customer, or a stable release

## Context

The reader to convince is a technical lead or a founder of a company that builds devices with a screen. This reader compares Xila with a firmware image that their team links itself. A design review of the four landing pages found that the arguments for this reader existed, but came late or had no link in the header.

## Decision

1. **Header.** The header links Why Xila, Hardware and Packages, then the Documentation and Try Xila menus. This is the order of an evaluation: the argument, the board, the applications, the details. The mobile menu starts with the same pages. Both read them from `src/data/header-links.ts`.
2. **First screen of the home page.** The headline stays. The introduction says that a device can start in one product screen or in a desktop, and that an application is a signed package outside the firmware. The panel shows Dashboard, not the desktop. A desktop with two rows of icons and an empty half looks like a small tablet, not like the product of the reader. The third fact is the size of the code for an ESP32 panel board, in place of the number of interface languages.
3. **Start of the browser version.** The picture gets dark while the frame loads, then the system appears over it. The caption below the panel says that the start occurs in this frame, because the picture shows another screen than the login. It also says that Dashboard installs from the Terminal, because the browser image does not contain it.
4. **Order of the home page.** Update, applications, system map, one file, trust, comparison, boards, last action. The update is the main argument, so it comes directly after the first screen.
5. **Applications.** Dashboard and Home Assistant come first at their full size. Hardware Lab replaces Story Writer. A phone shows each card. A row that scrolls to the side hid four of the six.
6. **One file, two teams.** The section says who does the work: the firmware team keeps the board image, and an application team or a customer builds and signs a screen without the firmware source.
7. **One walkthrough.** The map shows the sequences of the system. The interactive schematic was a second walkthrough on the same page. It moves to its guide, which already explained it.
8. **Package catalog.** The page opens with the same dark first screen as the other landing pages. It shows the size of one package next to the firmware image and to all the packages. The first action starts the browser version. A line below it says which applications are on its desktop, and which ones install from its Terminal.
9. **Order of the catalog.** The screens of a product come first, then the tools, then the games. The alphabet put Calculator first. `src/data/package-previews.ts` holds the order.
10. **Card of a package.** The main action opens the package. The copy of the install command is a small second action, because only one board build can run this command, without a recorded test. Shortcuts has no real capture without a USB or Bluetooth host, so its card keeps a drawing of its keys on the dark ground of the captures. The card says that it is a drawing.
11. **Regulation.** Why Xila shows the Cyber Resilience Act in two columns: the one duty that the design helps with, and what stays with the maker of the product. The second column states each present limit of Xila. A table with a row for each duty gave a full screen to the parts that Xila does not have.
12. **Open comparison.** The table on Why Xila shows the checks, the device action and the source of each method. The home page links to it as the complete comparison, so no part is behind a disclosure.
13. **One statement of a limit.** The last section of Why Xila lists the tests that are not recorded. The other sections keep a short note next to a claim that needs it.
14. **Crash test.** The steps of the crash test are on the demonstration page, where the reader does them. They are in a strip above the running system, so they never cover it or its on-screen keyboard. A phone shows one step at a time. The address `/demonstration/#crash-test` opens the strip.
15. **Hardware page.** The first screen has the status line of the other landing pages, and the boot log has a frame. The legend of the marks is above the test table, because the reader sees the marks there first. A row of a board without a test shows its flash and memory, because its name already gives the chip. With this status line, the Datasheet switch is at the end of the first screen of each landing page.
16. **Footer.** Packages is under Run Xila. The labels "Hardware reference", "Debugging reference" and "Debug on a computer" separate links that looked the same.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: one data file holds the header entries.

## Alternatives that were rejected

- Replace the headline with "Ship panel applications outside the firmware": rejected. A complete operating system on a microcontroller is the engineering that the reader remembers. The introduction gives the use.
- Put the system map after the trust section: rejected. The map shows how much of a system Xila supplies.
