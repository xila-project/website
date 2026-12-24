# 0054. Show the demonstration as a 480 by 320 panel

- Status: Proposed. 0063 supersedes the default size of the panel.
- Date: 2026-12-23
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a tested board gets another panel resolution, or a visitor cannot use the applications at 480 by 320 pixels

## Context

[Record 0011](0011-demonstration-in-a-frame.md) makes the frame fill the rest of the viewport. A desktop visitor then sees a layout that no supported panel shows. A device maker evaluates Xila for a small panel.

## Decision

From a window width of 1024 pixels, the default view of `/demonstration/` is a panel. The frame has 480 by 320 CSS pixels, the resolution of the WT32-SC01 boards. A bezel surrounds the frame. A note states that the size on the monitor is different from the size of the panel. The visitor can select "Fill window". A narrower window always fills the window.

A change of view changes the style of the frame only. It does not move or reload the frame, because a reload deletes the temporary account of the demonstration.

This record supersedes the frame size of record 0011. The other decisions of record 0011 stay.

## Impact on the design priorities

- RAM and flash memory: no change on a device. The page adds CSS and a few lines of script.
- CPU time: the demonstration draws fewer pixels in the panel view.
- Security and stability: a browser test on 2026-12-23 changed the view and the window size while the Calculator ran. The frame did not reload. The Calculator kept its digits and accepted input.
- Maintainability: one component.

## Alternatives that were rejected

- Keep the frame that fills the window as the default: rejected. It does not show what the panel shows.
- Scale the panel to the physical size of the board: rejected. The browser does not know the pixel density of the monitor.
