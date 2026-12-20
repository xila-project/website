// Text, URLs and the state of the board flasher
// (src/components/BoardFlasher.astro). The component speaks to the board
// through the nanoflash package. This module holds what can be tested without
// a browser: the next step for each error kind, the text of the states and
// the description of a port.

import {
  boardsOfDevice,
  findBoard,
  findChip,
  usbKey,
} from "./board-targets.mjs";

export const UNSUPPORTED_MESSAGE =
  "This browser cannot use Web Serial. Use Chrome, Edge or Opera on a computer, or use the command-line method linked above.";

export const BOOTLOADER_NOTE =
  "The board restarts in its bootloader. The browser then asks for the port a second time: select the board again.";

// What to do next, by the `kind` of a NanoflashError. The library message
// says what failed. This text says what to do.
const HINTS = {
  "port-request-refused":
    "The browser did not show the port chooser. Open this page in its own tab, not in a frame, and try again.",
  io: "The browser could not use the port. Another program or browser tab may use it. Close it, unplug the board, plug it in again and try again.",
  "wrong-chip":
    "The board on the selected port has another chip than the selected target. Select the target of the board, or the port of the board that the target names. Unplug the other boards.",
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

// The stages of a nanoflash ProgressEvent, as the status line names them.
const STAGES = {
  connecting: "Connecting",
  erasing: "Erasing",
  writing: "Writing",
  verifying: "Verifying",
  resetting: "Restarting",
};

/** The status text of a progress event: the stage and, when known, the percentage. */
export function describeProgress(event) {
  const stage = STAGES[event?.stage] ?? "Working";
  const total = Number(event?.total) || 0;
  if (total <= 0) return { label: stage, percent: null };
  const percent = Math.min(100, Math.floor((Number(event.done) * 100) / total));
  return { label: `${stage} ${percent}%`, percent };
}

/**
 * Describes the port that the visitor selected for a board: its USB identity
 * and the boards whose manifests list it. `mismatch` names the board of
 * another chip that the port belongs to, when the identity proves it.
 */
export function describePort(devicesByBoard, selectedBoard, info = {}) {
  const { usbVendorId: vendor, usbProductId: product } = info;
  const identity =
    vendor === undefined || product === undefined
      ? null
      : usbKey(vendor, product);
  const boards = boardsOfDevice(devicesByBoard, vendor, product);
  const selected = findBoard(selectedBoard);
  let mismatch;
  if (boards.length > 0 && !boards.includes(selectedBoard)) {
    const other = boards
      .map((board) => findBoard(board))
      .find((board) => board && board.chip !== selected?.chip);
    mismatch = other?.identifier;
  }
  return { identity, boards, mismatch };
}

/** The display name of a chip identifier, or the identifier itself. */
export function chipName(identifier) {
  return findChip(identifier)?.name ?? identifier;
}

/** Formats a size in bytes as MiB or KiB. */
export function formatSize(bytes) {
  if (typeof bytes !== "number" || bytes <= 0) return null;
  const mebibytes = bytes / (1024 * 1024);
  if (mebibytes >= 1) return `${Number(mebibytes.toFixed(2))} MiB`;
  return `${Number((bytes / 1024).toFixed(2))} KiB`;
}

/** The log lines of a nanoflash FlashReport: the result and every warning. */
export function summarizeReport(report) {
  const unverified = report.warnings?.find(
    (warning) => warning.kind === "not-verified-in-secure-download-mode",
  );
  const lines = [
    report.verified
      ? `Done: ${report.board} was written, verified and restarted.`
      : `Done: ${report.board} was written and restarted, but not verified: ${unverified?.message ?? "verification was turned off"}.`,
  ];
  for (const warning of report.warnings ?? [])
    if (warning !== unverified) lines.push(`Warning: ${warning.message}.`);
  return lines;
}
