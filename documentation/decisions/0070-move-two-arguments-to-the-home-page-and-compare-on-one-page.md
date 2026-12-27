# 0070. Move two arguments to the home page and compare on one page

- Status: Proposed. Supersedes the name and the address of the page of 0044 and 0058, the Why Xila link of the header of 0059, the large applications card of 0066 and the place of its three products. Changes the home page of 0057, 0059, 0061 and 0066, the crash text of 0065 and the header consequence of 0069. 0071 changes two headings of the home page and the limits of its update and boards sections.
- Date: 2026-12-27
- Source: Maintainer decision on 2026-12-27 ([website#508](https://github.com/xila-project/website/issues/508))
- Crates: none
- Review trigger: the home page gets another argument, or the maintainer sets a new length limit for a phone

## Context

Two arguments were on the Why Xila page only: three products from one firmware image, and an application crash that does not stop the desktop. A reader of the home page did not see them. The rest of the page compares Xila with other systems and states the cost of an exit. Its name and its header link did not say this.

The home page had two sections about the application that a team builds: "Build and sign your own application" and "What runs below your application".

## Decision

1. **One page that compares.** `/why-xila/` becomes `/compare/`, with the title "Compare Xila" and the heading "Compare Xila with ESP-IDF and Zephyr", on two lines. Its order is: first screen, comparison with ESP-IDF, Zephyr, NuttX and FreeRTOS, European law, releases, the end of the use of Xila, when not to choose Xila, evaluation. The first screen says that Xila is an operating system. The components move from `src/components/why/` to `src/components/compare/`.
2. **A fair comparison.** The comparison says that Zephyr with MCUboot verifies a signature, and that ESP-IDF loads an ELF file with a component. It says that ESP-IDF and Zephyr with MCUboot update the firmware over the network and return to the previous image, and that Xila cannot do this.
3. **Header and links.** The header has three entries: Packages, Documentation and Try Xila. The mobile menu has the same order. The footer links Compare. On the home page, the update section, the crash section and the last section link to it.
4. **Home page order.** First screen, update, crash, three products, applications, build and sign, boards, last action. With the Datasheet switch, the page has nine sections. A line separates the applications and the build section, because they have the same ground.
5. **Two arguments on the home page only.** The two sections move to `src/components/home/` and are shorter. The crash heading is "A sandboxed application can crash. The system continues.", because a native application has no sandbox. The three products are "Living room panel", "Greenhouse monitor" and "Workshop terminal". The first one shows Home Assistant, because the first screen shows Dashboard.
6. **One build section.** The map of the system is a card inside "Build and sign your own application", under a heading of level 3. The section links the first application tutorial. The block "What it can reach" is removed: the crash section, the Refuse sequence of the map and the limits of the security page say these facts.
7. **Applications.** Four small cards: Hardware Lab, Digits, Synth and Weather. The Home Assistant card is removed, because the three products show its capture.
8. **Old addresses.** `src/pages/why-xila.astro` redirects with `LegacyRedirect.astro` (without `noindex`), and `movedDocumentation` in `astro.config.mjs` contains `/why-xila`. `#variants` and `#crash` lead to the home page. All other fragments stay on `/compare/`. Without JavaScript, each old address leads to the top of `/compare/`, and the link to the crash test there leads to `#crash`. The Markdown copy `/why-xila/index.md` is removed without a redirect, as for `/hardware/`. [Record 0012](0012-no-redirects-while-pre-production.md) permits this redirect on request of the maintainer.

Each limit that leaves a moved or merged section stays on the site:

| Limit                                                                              | Place                                                         |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Each panel model needs its own image and display driver                            | Integration guide, "The hardware port"                        |
| Each interface language needs its own image and packages                           | Integration guide, "What Xila gives"                          |
| Dashboard and Home Assistant are not in the board image                            | Integration guide, "What Xila gives"                          |
| Isolation in Zephyr on the ESP32-S3                                                | Compare, comparison section                                   |
| Board and browser use different engines, no crash test on a board                  | Security page, "Application isolation"                        |
| A native application has no sandbox                                                | Security page, "Application isolation"                        |
| Restart of a startup application, without a board test                             | Security page, "Application isolation"                        |
| An application can read the files of its user, use much memory or delay the others | Security page, "Limits"                                       |
| Limits of a key change                                                             | Integration guide, "Your keys and your registry", linked      |
| No image widget, font of your own or style objects                                 | Compare, "When not to choose Xila"                            |
| Which boards receive packages                                                      | Supported hardware                                            |
| No verified boot and no external audit                                             | Last section of the home page and limits of the security page |

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Page weight: the home page is 203.0 KiB of the 256 KiB budget of [record 0032](0032-limit-the-page-weight-to-256-kibibytes.md).
- Page length: at a width of 1440 pixels, the home page grows from 6,112 to 7,143 pixels. At 390 pixels, it grows from 9,399 to 10,945 pixels. The second value is above the limit of about 9,500 pixels of [record 0057](0057-start-the-real-system-in-the-first-screen.md), and this change accepts it. The merged build section is also higher than a window of 900 pixels.
- Maintainability: each argument has one place, and one redirect page keeps `/why-xila/` working.

## Alternatives that were rejected

- Show the two arguments on both pages: rejected, because a change must then be made two times.
- Keep the name Why Xila and its header link: rejected, because the remaining page is a comparison and the header has three entries.
- Move the two sections without a change: rejected, because the details for an evaluator make the home page longer.
- Hide parts of the sections on a phone to meet the length limit: rejected, because a phone reader then misses an argument.
- Keep Home Assistant as the large applications card: rejected, because the page then shows one capture two times.

## Consequences

- Incoming links to `/why-xila/` redirect in the browser. GitHub Pages does not send HTTP 301 or 302.
- A redirect to the home page is necessary only for the two moved fragments.
- The home page has three sections with the paper colour, not two as in item 1 of [record 0061](0061-keep-one-ground-on-the-home-page-and-fit-the-map-in-one-screen.md).
- The site search now includes the home page, because two arguments moved to it.
- The older records that name Why Xila apply to Compare.

## References

- [0044. Compare application updates for device makers](0044-compare-application-updates.md)
- [0057. Start the real system in the first screen](0057-start-the-real-system-in-the-first-screen.md)
- [0058. Argue against the linked image on Why Xila](0058-argue-against-the-linked-image-on-why-xila.md)
- [0059. Order the site for a company that builds devices](0059-order-the-site-for-a-buyer.md)
- [0061. Keep one ground on the home page](0061-keep-one-ground-on-the-home-page-and-fit-the-map-in-one-screen.md)
- [0065. State the limits that an engineer finds on the first day](0065-state-the-limits-that-an-engineer-finds-on-the-first-day.md)
- [0066. Shorten the home page and say how a key changes](0066-shorten-the-home-page-and-say-how-a-key-changes.md)
- [0069. Merge the hardware overview into Supported hardware](0069-merge-the-hardware-overview-into-supported-hardware.md)
