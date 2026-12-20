# 0034. Show application updates on the home page

- Status: Accepted. Supersedes 0026, 0027 and 0030. Changes the home page examples in 0028 and 0029.
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/288)
- Crates: none
- Review trigger: a change to the package trust chain, startup format, supported architectures, memory target or browser applications

## Context

An embedded developer needs to know which changes require new firmware.
The home page shows what runs on Xila and how to replace an application.
The hardware reference records board specifications, test results and limits.

## Decision

Lead with signed WebAssembly updates. Show the tutorial package above a fixed firmware layer.
The illustration gives the order of operations. It does not measure installation time.
Use descriptive headings without numbered section labels.

Show the graphical shell and several real applications directly after the introduction.
Distinguish WebAssembly applications from native programs. Label sample data.
Name processor architectures and chip families. Link to the native and browser tutorials.
State the 256 KiB RAM target for the system. The nRF52840 build in Platforms
(`examples/nano_33_ble/README.md`) is an example of a console on this much RAM.

Keep board names, connector layouts, installation timings, guest limits and firmware budgets off the home page.
Keep board requirements and test coverage in the hardware reference and tutorials.
For example, the verified HTTPS build fits either 6 MiB slot in revision 2 of
`examples/boards/wt32-sc01-plus/layout.toml` in Platforms. Verified HTTPS stays off by default.
The compiler miscompiles two functions in the `rustls` handshake parser (platforms#432).
Releases have no official trust store key (platforms#186).

Show the registry trust chain separately from a local installation with an explicit public key.
Show how a shortcut and an account select the startup application.
Link the installation instructions for `xila` before the build and transfer commands.
State that the firmware needs `development_transfer`.
End with the browser desktop and an exercise with four virtual pins.

Use the colours and faces of 0023. Use the display frame and capture rules of 0025.
Datasheet mode removes artwork and shows the application list without horizontal scrolling.

## Alternatives

- A desktop tour alone hides the distinction between firmware and applications.
- Per-board budget tables and a module size calculator belong with the hardware requirements.
- A live runtime in the first screen downloads a disk before the reader chooses to run it.

## Impact on the design priorities

The website changes no board memory, flash or processor limits.
The animation runs once. Reduced motion shows the steps together.
The gallery loads captures on demand and works without scripts.
The page needs no device access or network credentials.
Record capture revisions and sample data in the screen inventory.

## Consequences

Check the chip families and browser applications against the Platforms build profiles.
Refresh a capture when an application changes the operation shown.
