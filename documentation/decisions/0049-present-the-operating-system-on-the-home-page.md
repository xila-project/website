# 0049. Present the operating system on the home page

- Status: Proposed. Supersedes 0034.
- Date: 2026-12-21
- Source: Recorded (https://github.com/xila-project/website/issues/356)
- Crates: none
- Review trigger: a change to the shell, guest isolation, hardware test record, diagnostic features or registry policy

## Context

The first screen and three later sections explained application updates.
A visitor had to scroll past the installer to see the operating system.

## Decision

Show the desktop first. Let the reader switch to Files, Terminal and Activity.
Use the browser captures and the display frame from record 0025.
Load the desktop first. The selector uses radio buttons and works without a script.

Use file paths from the Espressif firmware to connect storage and devices.
Start the schematic of record 0036 with a guest write to an output pin.
Keep the other operations and the existing links to the schematic.

Show native programs, WebAssembly guests and neural networks.
Keep browser measurements separate from board results.
Scope the 256 KiB RAM figure to a serial console.
Name the firmware features that supply diagnostics.
Keep the application gallery, its catalog link and Datasheet mode.

Show one offline upgrade and the registry trust chain in one section.
Link to the signature checks and the status of verified HTTPS on boards.
Keep the installation animation and the product comparison on the Why Xila page.
End with the Rust example and the browser exercise.

## Alternatives

Changing only the headline would leave the installer as the first illustration.
Embedding a live system would download its disk before the reader chose to run it.
Removing the schematic would break links from the architecture guide.

## Impact on the design priorities

Device RAM, flash memory and processor time do not change.
The selector adds no script and requires no hardware access.
The home page uses the existing capture files and architecture data.
The page weight limit of record 0032 still applies.

## Consequences

Check the capture descriptions when the shell changes.
Review diagnostic defaults and the registry policy when releases change.
Keep the offline update instructions consistent with the first application tutorial.
