# 0059. Order the site for a company that builds devices

- Status: Proposed. Changes the header entries of 0040.
- Date: 2026-12-24
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a recorded package update on a board, a first customer, or a stable release

## Context

The reader to convince is a technical lead or a founder of a company that builds devices with a screen. This reader compares Xila with a firmware image that their team links itself. A design review of the four landing pages found that the arguments for this reader existed, but came late or had no link in the header.

## Decision

1. **Header.** The header links Why Xila, Hardware and Packages, then the Documentation and Try Xila menus. This is the order of an evaluation: the argument, the board, the applications, the details. The mobile menu starts with the same pages. Both read them from `src/data/header-links.ts`.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: one data file holds the header entries.
