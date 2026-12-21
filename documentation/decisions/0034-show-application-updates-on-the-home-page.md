# 0034. Show application updates on the home page

- Status: Superseded by 0049. Supersedes 0026, 0027 and 0030. Changes the home page examples in 0028 and 0029.
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/288)
- Crates: none
- Review trigger: a change to the package trust chain, startup format, supported architectures, memory target or browser applications

## Context

A product team needs to know which changes require a firmware release.
A signed package can change the interface of a panel while the firmware
continues to provide the same drivers and runtime.

## Decision

Show the Dashboard package above a fixed firmware layer.
The illustration gives the order of operations without timing the installation.
Use descriptive headings without numbered section labels.

Show how the same panel can start Dashboard or Home Assistant under a chosen account.
Label sample data. Show the commands for a registry installation and an upgrade.
Explain key rotation, the signature policy and recovery after a power failure.
Tag the registry download on boards as coming soon until default firmware
includes verified HTTPS (xila-project/platforms#432).

Show Digits and Story Writer together. Both load their own models through
the same neural network device. Identify browser timings at the captures
so readers can distinguish them from measurements on a board.

Embed the schematic of record 0036 at the full content width.
Use the same model, controls and three flows. Keep keyboard instructions and
board requirements in the schematic guide. Link the guide and the architecture
overview to the figure on the home page.

Show native programs and WebAssembly applications with links to their source.
Name processor architectures and chip families. State the 256 KiB RAM figure
for a serial console. Keep board names and measurements in the hardware reference.

Show button creation from the Rust template and the package build command.
Keep local installation with an explicit public key and the board transfer
procedure in the first application tutorial. End with the graphical shell and
links to the browser runtime and the board flasher.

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

## Update on 21 December 2026

Count one package per name in the registry snapshot from record 0014.
The gallery also shows native tools, and desktop shortcuts depend on the image.
Neither gives the number of published packages.
Omit the count if the build cannot read the catalog.
The live catalog can change before the next website build.
See [issue 335](https://github.com/xila-project/website/issues/335).
