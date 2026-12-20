# 0034. Show application updates on the home page

- Status: Accepted. Supersedes 0026, 0027 and 0030. Changes the home page examples in 0028 and 0029.
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/288)
- Crates: none
- Review trigger: a change to the startup format, package checks, guest limits, board measurements or WebAssembly support on the Arduino Nano 33 BLE, or a WT32-SC01 Plus firmware with verified HTTPS that fits its factory partition

## Context

An embedded developer needs to know which changes require new firmware.
The graphical shell helps development and demonstration. It does not explain that boundary.

## Decision

Show the package of the first application tutorial above a fixed firmware layer.
Follow its local installation: build, copy with `xila device push`, install with the pinned public key.
The default board firmware has the installer but not the file transfer. Say so.
A registry installation on the WT32-SC01 Plus needs a TLS build that does not fit its factory partition (platforms#186).
Do not show it on a board until such a build exists.
The illustration gives the order of operations. It does not measure installation time.
The separate timing uses local Tile Merge and Dashboard archives.

Show the startup file first. Use the shortcut of the tutorial package and an example account.
Then show key rotation, guest limits, device files, build measurements and the developer commands.
Label the measured Nano build as a console build.
The application gallery distinguishes WebAssembly guests from native programs.
Each entry states what it proves and the archive size of its registry entry. A program without an entry is labelled as built from source.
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
