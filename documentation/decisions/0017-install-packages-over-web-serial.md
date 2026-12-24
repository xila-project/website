# 0017. Install packages on a board from the catalog over Web Serial

- Status: Accepted, with the version rule superseded by 0068
- Date: 2026-12-14
- Source: Recorded (https://github.com/xila-project/website/issues/218)
- Crates: none
- Review trigger: the console protocol changes its version, the debugging or screenshot messages are needed in the browser, a board without a network connection must install from the page, or the console input queue of a board grows

## Context

The package catalog shows the `package install` command. The visitor types it in a terminal. The board has a `transfer` responder that receives files and runs programs over the serial console (Core decision 0370, Applications). Chromium-based browsers reach a serial port with Web Serial. The registry entries give the archive as a GitHub Pages URL, which a page can read.

The board verifies a package with the signed registry files. It fetches them itself over HTTPS. It has no way to verify an archive without a network connection.

## Decision

The detail view of a package has a panel "Install on a connected board". The visitor types the user name and the password. The page then:

1. downloads the archive and compares its size and SHA-256 digest with the registry entry;
2. logs in on the console and runs `sudo transfer serve`;
3. sends the archive to `/temporary` and runs `package install` or `package upgrade`;
4. removes the archive, ends the transfer and logs out.

The "Remove" button runs `package remove`. When the transfer is disabled on the board, the page asks before it enables it, and disables it again after the operation. The page stores no password and clears the field when it starts.

The protocol is a JavaScript implementation of the messages that the panel uses, not the Core crate compiled to WebAssembly. The crate is a `no_std` library with a Rust API and fixed buffers. A browser build needs a second wrapper crate, a Rust toolchain in the website build and a binary in the site. The messages that the panel uses fit in one small module. A test compares it with frames that the Core crate encodes (`tests/fixtures/console-protocol-vectors.json`), and the page refuses a board with a different protocol version. The encoder throws when a field is over a limit of the Core crate (path, data, arguments, file size), and the page refuses a board whose `maximum_data` is smaller than the chunk, so the visitor sees the reason at once instead of a timeout.

The page sends the file in chunks of 176 bytes, not 512. A frame is then 248 characters. The console input queue of the Espressif boards holds 256 bytes, so one frame always fits and the board needs no more RAM.

## Impact on the design priorities

- RAM, flash memory and CPU time of the device: none in the website. The board image needs the `development_transfer` feature of Platforms, which Platforms measures.
- Time: the chunk size costs transfer speed. An archive of 116 KB needs 660 exchanges.
- Security and stability: the board verifies the signed chain of an archive before it installs it. The browser digest check only finds a damaged download early. The visitor gives the password of a `sudo` group member to the page, and the page gets a root session: it can write and read any file and run any program, for example `package install --allow-untrusted`. The verification on the board protects against a bad archive, not against a compromised page or website deployment. The visitor trusts the page as much as the board.
- Maintainability: the protocol exists in Rust and in JavaScript. The frame vectors are generated once, so a change of the crate does not update them. A new protocol version makes the page refuse the board until this module follows.

## Alternatives that were rejected

- A link to a tool on the computer, or a copy of the command: rejected in website#218. The visitor still types in a terminal.
- A download by the board itself with `package install NAME`: kept as the terminal path, not used by the panel. It needs a terminal. The panel downloads the archive in the browser, so the board must reach the registry but not the archive host.
- `package install --public-key` with the key from the page: rejected. It moves the trust from the board to the browser.

## Consequences

- The panel needs a board image with the `transfer` responder, the `package` installer, a network connection and an English console. It drives the prompts of the shell, so a change of a prompt breaks the login. The messages that it reads are `User name: `, `Password: `, `[sudo] Password for`, the shell prompt and `Device transfer is disabled`.
- The panel does not create the first account. The visitor does that in a terminal.
- Other browsers see a message and the command.

## References

- `scripts/console-protocol.mjs`, `scripts/board-console.mjs`, `scripts/board-packages.mjs`, `scripts/board-package-panel.mjs`.
- https://github.com/xila-project/website/issues/218.
- https://github.com/xila-project/tools/issues/30.
