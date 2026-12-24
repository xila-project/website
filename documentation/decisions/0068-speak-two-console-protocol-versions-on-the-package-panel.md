# 0068. Speak two console protocol versions in the package panel

- Status: Proposed. Changes the version rule of 0017.
- Date: 2026-12-24
- Source: Recorded (https://github.com/xila-project/core/issues/1132)
- Crates: none
- Review trigger: no published firmware uses version 2, or the console protocol gets a version 4

## Context

Record 0017 refuses a board with another protocol version. Released firmware uses version 2. Version 3 adds the permission bits of a file to the `WriteBegin` request. The other messages that the panel uses do not change. A page with one version would refuse the released boards or the new boards. The website and the firmware would then have to change at the same moment.

## Decision

The panel supports versions 2 and 3. The greeting of `transfer` gives the version of the board, and the panel encodes `WriteBegin` for that version. With version 3, the panel sends no permission bits, and the board selects them. The panel sends only temporary archives.

The panel refuses another version. The message gives both sides and names the older one.

## Impact on the design priorities

- RAM, flash memory and CPU time of the device: none.
- Security and stability: the board greets first and sets the version. It can only select one of two request formats of the page.
- Maintainability: one condition in `scripts/console-protocol.mjs` and a test for each version. The website can be published before the firmware.

## Alternatives that were rejected

- Version 3 only, published together with the firmware: a board with a released firmware could then not use the panel.
- A `Hello` request that negotiates a version: released firmware answers only its own version.

## Consequences

- Remove version 2 when no published firmware uses it.
