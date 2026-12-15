// Text and URLs of the board flasher (src/components/BoardFlasher.astro).
// The flasher itself is the <nanoflash-button> element of the nanoflash
// package. This module only maps its error kinds to a next step for the user.

export const UNSUPPORTED_MESSAGE =
  "This browser cannot use Web Serial. Use Chrome, Edge or Opera on a computer, or use the command-line method linked above.";

export const BOOTLOADER_NOTE =
  "The board restarts in its bootloader. The browser then asks for the port a second time: select the board again.";

// What to do next, by the `kind` of a NanoflashError. The library message,
// which the button shows, says what failed. This text says what to do.
const HINTS = {
  "port-request-refused":
    "The browser did not show the port chooser. Open this page in its own tab, not in a frame, and try again.",
  io: "The browser could not use the port. Another program or browser tab may use it. Close it, unplug the board, plug it in again and try again.",
  "wrong-chip":
    "The selected port is not a board of this tab. Select the port of the board that the tab names. Unplug the other boards.",
  "no-sync":
    "The board did not answer. Use a USB cable that carries data, unplug the board, plug it in again and try again.",
  "no-response":
    "The board did not answer. Use a USB cable that carries data, unplug the board, plug it in again and try again.",
  "not-in-download-mode":
    "The board did not start its flash loader. Unplug the board, plug it in again and try again.",
  "no-bootloader":
    "The bootloader did not answer. Press the reset button of the board twice quickly to start the bootloader, then select the board in bootloader mode.",
  disconnected:
    "The board disconnected. Plug it in again and try again. Do not unplug the board while the flasher writes.",
  "checksum-mismatch":
    "A downloaded file differs from its manifest, and nothing was written. Reload the page and try again. If the error returns, report it as a website issue.",
  "image-source":
    "The page could not read a file of the release. Check the network connection, reload the page and try again.",
  "verification-failed":
    "The board does not hold what the flasher wrote. Try again. If the error returns, use the command-line method linked above.",
  "module-broken": "The flasher stopped. Reload the page and try again.",
};

/** Returns the next step for an error of the flasher, or null for an unknown kind. */
export function hintForError(error) {
  const kind = error?.kind;
  if (typeof kind !== "string" || !Object.hasOwn(HINTS, kind)) return null;
  return HINTS[kind];
}

/** Returns the root-relative URL of a staged board file. */
export function boardFileUrl(name, baseUrl = "/") {
  return `${baseUrl.replace(/\/?$/, "/")}boards/${name}`;
}
