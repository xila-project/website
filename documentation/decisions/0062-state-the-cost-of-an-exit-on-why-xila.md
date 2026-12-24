# 0062. State the cost of an exit on Why Xila

- Status: Proposed. Adds a section and a sentence to the page of 0058.
- Date: 2026-12-24
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a recorded move of an application from Xila to another system, a stable release, or a service that updates many devices

## Context

A technical buyer read the live site. The page did not answer two questions that decide a purchase:

- What does the company lose if the project stops, or if the company leaves it? Xila has one maintainer, so the buyer asks this question early.
- Who starts an update? The page compares the size of a change, so a reader can think that the devices update themselves.

## Decision

1. The section "If you stop using Xila" comes before "When not to choose Xila". A table gives, for the screens, the application, the registry and the system, what the company keeps and what it replaces. Each row links to its source.
2. The section names its limits: only the supported LVGL calls exist, some firmware components have other licenses, and no team has recorded such an exit. A product is independent of the project only with its own registry and its own firmware build. The build fetches the repositories from GitHub, so the company must keep a copy of each one.
3. The section does not say how to put another firmware on a board, because no test recorded it.
4. The comparison in the first screen says that a user with `sudo` rights starts each upgrade on each device, and that no service updates many devices. It has the normal text colour: it is a property of the system, not an error.
5. The address at the end of the page opens the mail with the evaluation questions.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: the table repeats facts of three documentation pages, and links to them.

## Alternatives that were rejected

- Promise that the project continues, or offer a contract: rejected. No such offer exists.
- Say that an LVGL screen moves without a change: rejected. The names of the calls differ, and Xila has calls of its own.
