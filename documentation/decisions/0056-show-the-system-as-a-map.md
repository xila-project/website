# 0056. Show the complete system as an animated map on the home page

- Status: Proposed. 0061 supersedes the pinned scroll, the place of the text and the time of a step.
- Date: 2026-12-23
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a new subsystem or driver class in Core, or a recorded package update on a board

## Context

The home page named some functions of Xila, but no part of it showed how much of a system is on the chip. The interactive schematic (record 0036) has these facts. It is in a closed section, because it needs time to read.

## Decision

The home page has a section with a map of the system after the applications. The map has the applications, the runtime, the subsystems and the libraries of Core, the driver classes and the hardware.

- Six sequences move a signal through the map: boot, tap, connect, refuse, native and update.
- On a large screen, the scroll plays the boot. Then the sequences play in a loop. A reader can select a sequence or stop the loop.
- A pointer on a block shows its description from `src/data/architecture.json`. A test keeps each block connected to that model. A block that the model does not have has its own text in `src/scripts/system-layout.ts`.
- The form shows the kind of a part: a window for an application, a cylinder for storage, a round pad for a driver and a chip with pins for the hardware. The icons are drawn for this map.
- A route turns between two rows and goes through a lane between two blocks, as a track on a circuit board. It crosses no block.
- The drivers are in groups: front panel, pins, buses, storage, links and board.
- The native interface and the native loader are beside the WebAssembly engine. The texts say that native code is trusted and has no sandbox, and that only developer builds load a native file.
- A block gets its width from its name. The blocks of a line share the free width.
- Color shows the parts that arrive as packages. A dashed line shows a part that is not available yet.
- The update sequence shows that its test on a board is not done.
- With reduced motion, in datasheet mode and without the script, the map is complete and the sequences are lists.
- The positions come from a list of lines in `src/scripts/system-layout.ts`. A new block needs no coordinates. Phones have their own arrangement.
- The figure is SVG with one small script. It uses no animation library.

The interactive schematic stays where it is, for the readers who want the details.

A page of the dash-vmc project (https://tariolle.com/dash-vmc/) gave the idea of a diagram that moves with the scroll. That project has no licence, so the figure uses none of its code or text.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: the texts of the sequences must agree with the main branches. The tests check the blocks and the routes, not the texts.

## Alternatives that were rejected

- Open the interactive schematic by default: rejected. It answers questions, but it does not give an overview in a few seconds.
- Show only one tap from the panel to the pin: rejected. It shows a small part of the system.
- A video: rejected. It is larger, and its text is not accessible.
