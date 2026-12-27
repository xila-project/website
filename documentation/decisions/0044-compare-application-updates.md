# 0044. Compare application updates for device makers

- Status: Proposed, with the page parts superseded by 0058. 0070 supersedes the name and the address of the page, and moves its two product screens to the home page.
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/309)
- Crates: none
- Review trigger: the installer or startup policy changes, a project changes its update procedure, or a new processor architecture boots on hardware

## Context

A device maker must decide which changes require a firmware release. Firmware can include an application, load it separately or do both. A feature checklist hides this distinction.

## Decision

Give device makers a separate page at `/why-xila/`. Link it from both header menus and the home page directory. Show Dashboard and Home Assistant on the same display. Identify the sample data. Show the package installation sequence from record 0034. Use Pixel Painter and Synth for the two examples that a reader can try in the browser. The selector changes the capture and the startup shortcut shown beside it. A link leads to the first application tutorial.

The extra link needs space in the header. Change the breakpoint of record 0028. Keep the Datasheet mode switch in the first screen below 1152 pixels. Reduce the horizontal padding at 352 pixels and below to keep the menu button visible with a scroll bar.

Compare one documented way to change application code per row. Name the file, the checks and the device action. Link each row to its source. Give examples of product changes without implying that a customer has deployed them. Show how a dedicated panel can omit the graphical shell and file manager. Distinguish architectures with a recorded hardware boot from planned board support. Keep measurements for each board in the hardware reference.

## Impact on the design priorities

- Device RAM, flash memory and processor time do not change.
- The page reuses the browser captures and the display component from decision 0025. It loads no runtime to switch applications.
- The page distinguishes signature checks at installation from the choice of startup application.
- Each project has one row to maintain. Check its source when the procedure changes.

## Alternatives and consequences

A ranking by memory or speed would need the same hardware and workload for each approach. A list of supported features would require a definition of every configuration. The comparison answers a narrower question. It does not cover every way to deploy each system.
