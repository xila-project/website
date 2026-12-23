# 0049. Present the operating system on the home page

- Status: Proposed, with the section order and detail changed by 0050 and 0057. Supersedes 0034.
- Date: 2026-12-21
- Source: Recorded (https://github.com/xila-project/website/issues/356)
- Crates: none
- Review trigger: a change to the shell, guest isolation, hardware test record, diagnostic features or registry policy

## Context

The first screen and three later sections explained application updates.
A visitor had to scroll past the installer to see the operating system.

## Decision

Start with what a device maker can build. Show the desktop first.
Let the reader switch to Files, Terminal and Controls.
Use the browser captures and the display frame from record 0025.
State the origin of the captures below them. Show no memory figure there.
Load the desktop first. The selector uses radio buttons and works without a script.
Make the browser demonstration the primary action. Link to the hardware test record.

Use file paths from the Espressif firmware to connect storage and devices.
State how tasks run and link to the architecture page.
Start the schematic of record 0036 with a file access that the system refuses.
A guest that asks for an account record receives `EACCES`.
This operation shows isolation. A write to a configured output pin does not,
because the default permissions of a device file let each user write to it.
The preopened directory of a guest is `/`, so a path outside it is not an example.
Keep the pin write and the other operations as the next choices.

Show native programs, WebAssembly guests and neural networks.
Put the applications for home control and monitoring first in the gallery.
Then show the build command and the route from a `.wasm` file to the browser.
Label the code as an excerpt and link to the full file.
Keep browser measurements separate from board results.
Scope the 256 KiB RAM figure to a serial console.
Group the chips by hardware tests and firmware builds. Take both groups and the
WebAssembly support from `src/data/hardware.ts`.
Name the firmware features that supply diagnostics.
Keep the application gallery, its catalog link and Datasheet mode.

Show one offline upgrade. State the signature checks in two sentences.
Explain the keys, their rotation and the registry policy on the Package management page.
Link to the status of verified HTTPS on boards.
Keep the installation animation and the product comparison on the Why Xila page.
End with the browser exercise.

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
