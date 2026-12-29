# 0073. Embed the board manager in place of the board flasher

- Status: Accepted. Supersedes 0015, 0019, 0045 and 0052, and parts of 0033, 0046 and 0053.
- Date: 2026-12-30
- Source: Recorded (https://github.com/xila-project/board_manager/issues/1)
- Crates: none
- Review trigger: the website must load a script from another host, a browser gives a serial port to the origin of a frame, or the board manager asks for a right that the frame does not have

## Context

The website had its own board flasher. The board manager at `board.xila.dev` installs and updates the same images, and it also manages the applications and the settings of a board. Two tools for one task need two release pins, two sets of warnings and two test suites.

## Decision

1. **One tool.** The website has no flasher code, no board files and no `nanoflash` dependency. The addresses `/board-flasher/`, `/board-flasher/#<board>` and `/board-flasher/#start-xila` continue to work.
2. **A frame, not a component.** `/board-flasher/` shows the board manager in a frame with `allow="serial https://board.xila.dev"`. The board manager stays a separate application with its own origin and its own content security policy. The page around the frame has the common look of record 0072. This ends the exception of that record for `/board-flasher/`.
3. **The frame shows only when it can.** The frame is invisible until its first height message. Without a height after 3 seconds, the page hides the frame and links to the full page and to the command line guide.
4. **One place for warnings.** The board manager states its warnings and its steps. The website does not repeat them. The website keeps the steps of "Start Xila", and the board manager links to them.
5. **Three messages.** The frame sends its height, from 640 to 20000 pixels, and the result of an installation or an update. The website sends its theme. Each side checks the exact origin and the source of a message. No message starts an operation. [The board manager documents the format](https://github.com/xila-project/board_manager/blob/main/documentation/embedding.md).
6. **Count of installations.** At the end of an installation or an update, the frame sends the action, the board model and the result. The website sends them as the analytics event `Installation`. It accepts only listed values and the boards of its board table, and it sends no other field of the message. The event has the same page data as a page view. The count shows how often an installation works, for each board. The board manager outside the frame sends nothing.
7. **The release facts.** `src/data/board-release.json` names the release that the other pages describe. The board manager pins its own copy. Move both pins together.
8. **Update rule.** The installation guide names the first build that an update can keep. Read this date again when a release changes the storage format or the partition layout.

## The serial port and the website

Chromium gives the permission for a serial port to the origin of the top page, `https://www.xila.dev` ([`chrome_serial_delegate.cc`](https://github.com/chromium/chromium/blob/main/chrome/browser/serial/chrome_serial_delegate.cc)). The website and the board manager thus have the same trust. The npm packages of the website build have the same trust. The website runs only scripts that it serves itself, and the documentation check enforces this.

## Impact on the design priorities

- RAM, flash memory and CPU time: no effect on devices.
- Security and stability: one tool checks the partition table before an update. The website and the board manager have the same trust.
- Maintainability: the website loses the flasher, its tests and the download of the board files in each build.

## Alternatives that were rejected

- A link or a redirect to `board.xila.dev`: the permission then belongs to `board.xila.dev` only, but the maintainer wants the board manager as a part of the website.
- The board manager as a component of the website: its code would run beside the scripts of the website.
