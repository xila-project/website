# 0034. Show application updates on the home page

- Status: Accepted. Supersedes 0026, 0027 and 0030. Changes the home page examples in 0028 and 0029.
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/288)
- Crates: none
- Review trigger: a change to the startup format, package checks, guest limits, board measurements or WebAssembly support on the Arduino Nano 33 BLE

## Context

An embedded developer needs to know which changes require new firmware.
The graphical shell helps development and demonstration. It does not explain that boundary.

## Decision

Show a signed Dashboard package above a fixed firmware layer.
The installation sequence ends with a browser capture of the guest.
Its Grafana responses use sample data. The illustration gives the order of operations.
It does not measure installation time. The separate timing uses a local Tile Merge archive.

Show the startup file first. Use the published Dashboard shortcut and an example account.
Then show key rotation, guest limits, device files, build measurements and the developer commands.
Label the measured Nano build as a console build.
The application gallery distinguishes WebAssembly guests from native programs.
End with a command that the reader can try on virtual pins.

Use the colours and faces of 0023. Use the display frame and capture rules of 0025.
Datasheet mode removes artwork and shows the application list without horizontal scrolling.
Supported hardware remains the test record. Link the image sizes to the dated build measurements.

## Alternatives

- A desktop tour hides the distinction between firmware and applications.
- A live runtime in the first screen downloads a disk before the reader chooses to run it.
- A single minimum RAM value hides the difference between a console and an interpreter build.

## Impact on the design priorities

The website changes no board memory, flash or processor limits.
The animation runs once. Reduced motion shows the steps together.
The gallery loads captures on demand and works without scripts.
The page needs no device access or network credentials.
Record capture revisions and sample data in the screen inventory.

## Consequences

Check the board reports separately from the browser exercise.
Refresh a capture when an application changes the operation shown.
