# Design decisions

This folder holds the decision records of this repository. Each record is one Markdown file named `NNNN-short-title.md`, where `NNNN` is a four-digit number in date order inside this repository. A record states one design decision, the context, the reasons, the impact on the design priorities (RAM, flash memory, CPU time, security and stability, maintainability), the rejected alternatives and the consequences. The header of a record gives its status, its date, its source, the crates or packages it concerns (`Crates:`), and the event or measurement that should make someone revisit it (`Review trigger:`). Records are written in ASD-STE100 Simplified Technical English: one idea per sentence, short active sentences, present tense, the same term for the same concept, no em or en dashes. A record has `Source: Recorded (link)` when a pull request, issue, commit or document states the decision, or `Source: Inferred` when the code and the history show a deliberate choice without a recorded decision. Never rewrite an accepted record: a change of decision is a new record that supersedes the old one, and the old one gets `Superseded by NNNN`. Read this folder before you change a design that a record covers, and add or supersede a record when you make a design choice.

| Number | Title                                                                       | Status                                                       | Date       |
| ------ | --------------------------------------------------------------------------- | ------------------------------------------------------------ | ---------- |
| 0001   | Build the documentation site with VitePress and Pagefind search             | Superseded by 0005                                           | 2026-01-11 |
| 0002   | Render diagrams with Mermaid in the browser                                 | Superseded by 0008                                           | 2026-01-12 |
| 0003   | License the website under Apache 2.0                                        | Accepted                                                     | 2026-10-15 |
| 0004   | Machine-check documentation links and source references                     | Accepted                                                     | 2026-10-28 |
| 0005   | Build the site with Astro and Starlight                                     | Accepted                                                     | 2026-11-07 |
| 0006   | Organize the documentation with Diátaxis and write it from the code         | Accepted                                                     | 2026-11-17 |
| 0007   | Write every page in ASD-STE100 Simplified Technical English                 | Accepted                                                     | 2026-11-24 |
| 0008   | Render every diagram with D2 at build time                                  | Accepted                                                     | 2026-11-24 |
| 0009   | Publish the Rust API documentation as pages of the site                     | Accepted                                                     | 2026-11-24 |
| 0010   | Read the package registry from the browser in the catalog                   | Superseded by 0014                                           | 2026-11-24 |
| 0011   | Show the browser demonstration in a frame of the site                       | Accepted, with the frame size superseded by 0054             | 2026-11-24 |
| 0012   | Move pages directly and add no redirects while pre-production               | Accepted                                                     | 2026-11-24 |
| 0013   | Group the sidebar into reader paths with labels equal to page titles        | Accepted                                                     | 2026-11-24 |
| 0014   | Read the registry catalog summary for the package list                      | Accepted                                                     | 2026-12-01 |
| 0015   | Flash boards from release files that the build copies                       | Superseded by 0073                                           | 2026-12-06 |
| 0016   | Style every component with one set of design tokens                         | Superseded by 0023                                           | 2026-12-07 |
| 0017   | Install packages on a board from the catalog over Web Serial                | Accepted, with the version rule superseded by 0068           | 2026-12-14 |
| 0018   | Offer the browser demonstration and the board flasher in one header menu    | Accepted, with the flasher destination superseded by 0019    | 2026-12-15 |
| 0019   | Give the board flasher its own page                                         | Superseded by 0073                                           | 2026-12-15 |
| 0020   | Show the product and tested facts on the home page                          | Superseded by 0026                                           | 2026-12-15 |
| 0021   | Limit documentation prose width                                             | Accepted                                                     | 2026-12-15 |
| 0022   | Keep the recent assets of the previous deployment                           | Accepted                                                     | 2026-12-15 |
| 0023   | Base the visual design on the "Signal paths" concept with one set of tokens | Superseded by 0072                                           | 2026-12-15 |
| 0024   | Restyle the header after the "Signal paths" concept                         | Superseded by 0072                                           | 2026-12-15 |
| 0025   | Show captures of the shell at an integer scale                              | Accepted, with an exception for the home page in 0057        | 2026-12-15 |
| 0026   | Build the home page from the approved "Signal paths" prototype              | Superseded by 0034                                           | 2026-12-15 |
| 0027   | Play the boot animation of Xila on the home page                            | Superseded by 0034                                           | 2026-12-15 |
| 0028   | Offer a Datasheet mode on the home page                                     | Superseded by 0072                                           | 2026-12-15 |
| 0029   | Publish the hardware test record from one data file                         | Home page examples superseded by 0034                        | 2026-12-15 |
| 0030   | Present the direction of the project to device makers                       | Superseded by 0034                                           | 2026-12-15 |
| 0031   | Restyle the documentation pages after the "Signal paths" concept            | Superseded by 0072                                           | 2026-12-15 |
| 0032   | Limit the page weight to 256 KiB                                            | Accepted                                                     | 2026-12-15 |
| 0033   | Select the flasher target by architecture, chip and board                   | Accepted, with parts superseded by 0045, 0046, 0052 and 0073 | 2026-12-20 |
| 0034   | Show application updates on the home page                                   | Superseded by 0049                                           | 2026-12-20 |
| 0035   | Show the package README from the presentation document                      | Accepted                                                     | 2026-12-20 |
| 0036   | Draw the interactive architecture schematic from one data file              | Accepted                                                     | 2026-12-20 |
| 0037   | Present the package catalog as an application store                         | Proposed, with parts superseded by 0059                      | 2026-12-20 |
| 0038   | Start the documentation with a browser exercise                             | Proposed, with the entry paths changed by 0048               | 2026-12-20 |
| 0039   | Build the hardware overview from flasher targets                            | Accepted, with parts superseded by 0059                      | 2026-12-20 |
| 0040   | Share navigation and page previews                                          | Proposed, with the header entries superseded by 0059         | 2026-12-20 |
| 0042   | Publish static documentation and data for tools                             | Proposed                                                     | 2026-12-20 |
| 0043   | Identify commands and file edits in code blocks                             | Proposed                                                     | 2026-12-20 |
| 0044   | Compare application updates for device makers                               | Proposed, with the page parts superseded by 0058 and 0070    | 2026-12-20 |
| 0045   | Pick the flasher board with a searchable combobox                           | Superseded by 0073                                           | 2026-12-20 |
| 0046   | Offer a generic board for each Espressif chip in the flasher                | Accepted, with parts superseded by 0073                      | 2026-12-21 |
| 0047   | Publish firmware size from one measured build                               | Proposed                                                     | 2026-12-21 |
| 0048   | Offer three get started paths on the documentation start page               | Proposed                                                     | 2026-12-21 |
| 0049   | Present the operating system on the home page                               | Proposed, with parts superseded by 0050 and 0057             | 2026-12-21 |
| 0050   | Show applications first on the home page                                    | Accepted, with parts superseded by 0055 and 0057             | 2026-12-22 |
| 0051   | Publish network exposure from one data file                                 | Proposed                                                     | 2026-12-22 |
| 0052   | Put Connect a board before the port and the chip in the flasher             | Superseded by 0073                                           | 2026-12-22 |
| 0053   | Select the WT32-SC01 Plus first and state the limits of each image          | Proposed, with parts superseded by 0073                      | 2026-12-22 |
| 0054   | Show the demonstration as a 480 by 320 panel                                | Proposed, with the panel size superseded by 0063             | 2026-12-23 |
| 0055   | Shorten the home page and state what stops an evaluation                    | Proposed, with the home page items superseded by 0057        | 2026-12-23 |
| 0056   | Show the complete system as an animated map on the home page                | Proposed                                                     | 2026-12-23 |
| 0057   | Start the real system in the first screen and give each argument a figure   | Proposed, with parts superseded by 0059, 0070 and 0071       | 2026-12-23 |
| 0058   | Argue against the linked image on Why Xila and prove it with a crash        | Proposed, with parts superseded by 0059 and 0070             | 2026-12-23 |
| 0059   | Order the site for a company that builds devices                            | Proposed, with parts superseded by 0070                      | 2026-12-24 |
| 0060   | Use one style for the actions and the first screens of the site             | Proposed, with the styles superseded by 0072                 | 2026-12-24 |
| 0061   | Keep one ground on the home page and fit the map in one screen              | Proposed, with parts superseded by 0070, 0071 and 0072       | 2026-12-24 |
| 0062   | State the cost of an exit on Why Xila                                       | Proposed                                                     | 2026-12-24 |
| 0063   | Put a guide beside the demonstration panel                                  | Proposed                                                     | 2026-12-24 |
| 0064   | Lead Packages, Hardware and the documentation to the evaluation             | Proposed                                                     | 2026-12-24 |
| 0065   | State the limits that an engineer finds on the first day                    | Proposed, with parts superseded by 0070 and 0071             | 2026-12-24 |
| 0066   | Shorten the home page and say how a key changes                             | Proposed, with parts superseded by 0070 and 0072             | 2026-12-24 |
| 0067   | Correct the visual faults of the landing pages and of the demonstration     | Proposed                                                     | 2026-12-24 |
| 0068   | Speak two console protocol versions in the package panel                    | Proposed                                                     | 2026-12-24 |
| 0069   | Merge the hardware overview into Supported hardware                         | Proposed                                                     | 2026-12-27 |
| 0070   | Move two arguments to the home page and compare on one page                 | Proposed, with parts superseded by 0071                      | 2026-12-27 |
| 0071   | Keep the state of the project in the last section of the home page          | Proposed, with parts superseded by 0072                      | 2026-12-27 |
| 0072   | Give every page the common look of the Xila web pages                       | Proposed                                                     | 2026-12-30 |
| 0073   | Embed the board manager in place of the board flasher                       | Accepted                                                     | 2026-12-30 |
