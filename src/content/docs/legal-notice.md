---
title: Legal notice
description: Publisher, hosting, privacy, and licensing information for the Xila website.
template: doc
---

This notice identifies the people and services responsible for publishing and hosting [www.xila.dev](https://www.xila.dev), in accordance with the French Law on Confidence in the Digital Economy (LCEN).

## Publisher

Xila is an independent open-source project. The website is published by **Alix ANNERAUD**, an individual, who is also its publication director and editorial lead.

Contact: [alix@anneraud.fr](mailto:alix@anneraud.fr)

The publisher does not make a personal postal address public. As a non-professional individual publisher, Alix ANNERAUD has provided the required identifying information to the hosting provider under the conditions set out in [Article 1-1 of the LCEN](https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000801164/).

## Hosting

The website's static files are hosted and delivered by GitHub Pages, provided by GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, United States. See [GitHub Pages](https://pages.github.com/) and [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement).

## Personal data and cookies

This website does not provide accounts or contact forms and does not use advertising trackers. It uses [Umami](https://umami.is/) analytics to measure page views and aggregate site usage. The website serves the Umami script itself, and the script sends the data to the analytics server `s.anneraud.fr`. Umami does not use cookies. Its tracker processes browser and network information to create anonymous analytics; see [Umami's metric definitions](https://docs.umami.is/docs/metric-definitions) for details.

The documentation's “Was this helpful?” buttons send a `Page feedback` event to Umami only when clicked. The event contains the page path and the selected yes/no response. The site does not send a name or email address with this event.

At the end of each attempt to install or update on `/board-flasher/`, also if you stop it, the board manager in the frame gives the website the action (`install` or `update`), the board model and the result (`success`, `failure` or `cancelled`). The website sends these three values to Umami as an `Installation` event, with the same page data as a page view, such as the page address, which can name the board. It sends no identifier of the board or of you. The board manager that you open directly at `board.xila.dev` sends nothing.

The site stores your theme and the documentation tabs that you select in the local storage of your browser. It keeps the state of the documentation sidebar until you close the tab. The generated API pages also store their display settings in your browser. The browser demonstration keeps a disk in your browser only if you turn on **Keep my files between visits**. It also stores the names and versions of these disks. The site does not send this data to Xila. GitHub may process technical request data to operate and secure the hosted site; see [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement) for information about that processing. For questions about data handled through the site, contact [alix@anneraud.fr](mailto:alix@anneraud.fr).

Pages also load data from other origins. Measured at page load in a fresh browser context, these pages of the site requested the following other origins:

| Service              | What it serves                                                                                                                                                                                                               | Pages that contact it                                                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `s.anneraud.fr`      | The analytics server. It receives the page views and the `Page feedback` and `Installation` events. It serves no file to the website.                                                                                        | Every page with the site header. The redirect pages and the generated API pages send nothing to it.                                     |
| `board.xila.dev`     | The board manager, which the page shows in a frame, and the board images that it installs.                                                                                                                                   | `/board-flasher/`.                                                                                                                      |
| `registry.xila.dev`  | The package registry: `catalog.json` on `/packages/`, plus the registry entry of the shown package on a package detail page. The board manager reads it, and archives from `xila-project.github.io`, to manage applications. | `/packages/`, package detail pages, for example `/packages/?package=dev.xila.calculator`, and `/board-flasher/` with a connected board. |
| `platforms.xila.dev` | The browser demonstration: the WebAssembly application, its assets and its disk image.                                                                                                                                       | `/demonstration/`.                                                                                                                      |

Links to the Xila demonstration and other external sites lead to services operated by their respective providers, which have their own privacy practices.

## Intellectual property

The Xila software and website source are distributed under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0), unless a repository or file states otherwise. The Xila logo was designed by [Martin Legand](https://www.behance.net/martinlegand). Third-party names, marks, and other credited works remain with their respective owners.

For questions about this notice or requests concerning website content, contact [alix@anneraud.fr](mailto:alix@anneraud.fr).
