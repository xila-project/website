# 0033. Lead with the application workflow on the home page

- Status: Accepted
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/288)
- Crates: none
- Review trigger: the loader, Clock window setup, board measurements or package verification changes

## Context

The home page hides the desktop during boot. The rotating figures separate measurements from their test conditions. The 256 KiB console board and the two display boards run different builds. A reader needs to know which board runs the applications.

## Decision

This record supersedes the section order, milestones and application examples of 0026 and the automatic start of 0027. Keep the visual system of 0023, the captures of 0025, Datasheet mode and the hardware records.

Show the desktop immediately. Keep the boot animation on request. Link the memory capacity, guest launches and signature timing to their sources on the page. Put Clock beside the two Rust calls that check the host and create the window. Link the source revision and the tutorial.

Follow the board list with measured flash and static RAM use, the launch tests and package verification. Each bar compares a build with its own limit. The hardware status and setup commands follow the evidence. Keep the browser and board actions on the first screen.

## Impact on the design priorities

- RAM, flash memory and CPU time on devices do not change. The page no longer runs a timer to rotate facts.
- Security and stability depend on the target. Identify the local archive test separately from the registry path.
- Maintainability requires a new source check when an example changes. Keep each measurement with its revision and method.

## Alternatives that were rejected

- A list of subsystems does not explain how to change an application.
- An embedded runtime starts a second application before the reader requests it.
- A comparison of loaders does not answer whether the firmware fits a board. Compare measured builds with their limits instead.

## Consequences

Update the Clock excerpt and its source link together. Compare firmware images from the same build configuration. Keep heap and stack use separate from static RAM.

## References

- [Clock window setup](https://github.com/xila-project/applications/blob/ef5fa66e479bbb6e1f1b7e8f66d6a9966671f9e9/executables/clock/src/interface.rs#L269-L270)
- [Build limits and measurements](https://github.com/xila-project/platforms/blob/6493f883447ba1373727df62f077bfacdf575d1a/tools/ci/size_budgets.toml)
- [Local installation timings](https://github.com/xila-project/package_manager/issues/123)
