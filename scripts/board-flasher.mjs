// Text, URLs and the state of the board flasher page. This module holds
// what can be tested without a browser: the next step for each error kind,
// the text of the states and the description of a port.

import {
  SHARED_USB_DEVICES,
  boardsOfDevice,
  findBoard,
  findChip,
  usbKey,
} from "./board-targets.mjs";

export const UNSUPPORTED_MESSAGE =
  "This browser cannot use Web Serial. Use Chrome, Edge, Opera or Zen on a computer, or build and flash from the command line.";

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
 * Describes the port that the visitor selected for a board, from its USB
 * identity only:
 * - `boards`: the boards whose manifests list the identity. A shared
 *   identity (SHARED_USB_DEVICES) names no board.
 * - `sharedChips`: the chips that can show a shared identity.
 * - `mismatch`: `{ board }` when the identity belongs to a board of another
 *   chip, or `{ identity, chips }` when it is a shared identity that the chip of the
 *   selected target cannot show. The identity proves the mismatch. A match
 *   proves nothing: nanoflash checks the chip when it connects.
 */
export function describePort(devicesByBoard, selectedBoard, info = {}) {
  const { usbVendorId: vendor, usbProductId: product } = info;
  const identity =
    vendor === undefined || product === undefined
      ? null
      : usbKey(vendor, product);
  const selected = findBoard(selectedBoard);
  const sharedChips = (identity && SHARED_USB_DEVICES[identity]) || [];
  if (sharedChips.length > 0) {
    const mismatch =
      selected && !sharedChips.includes(selected.chip)
        ? { identity, chips: sharedChips }
        : undefined;
    return { identity, boards: [], sharedChips, mismatch };
  }
  const boards = boardsOfDevice(devicesByBoard, vendor, product);
  let mismatch;
  if (boards.length > 0 && !boards.includes(selectedBoard)) {
    const other = boards
      .map((board) => findBoard(board))
      .find((board) => board && board.chip !== selected?.chip);
    if (other) mismatch = { board: other.identifier };
  }
  return { identity, boards, sharedChips, mismatch };
}

/** The warning text of a port mismatch from describePort. */
export function describeMismatch(mismatch, selectedBoard) {
  const selected = findBoard(selectedBoard);
  const target = `The selected target is the ${selected.name} (${chipName(selected.chip)})`;
  if (mismatch.board) {
    const other = findBoard(mismatch.board);
    return `The USB identity of this port matches the ${other.name} (${chipName(other.chip)}). ${target}.`;
  }
  const chips = mismatch.chips.map(chipName);
  const list = `${chips.slice(0, -1).join(", ")} or ${chips.at(-1)}`;
  return `The USB identity of this port, ${mismatch.identity}, belongs to boards with an ${list}. ${target}.`;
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
  const resetFailed = report.warnings?.find(
    (warning) => warning.kind === "reset-failed",
  );
  const notVerified = unverified?.message ?? "verification was turned off";
  let summary;
  if (report.verified) {
    summary = resetFailed
      ? `Done: ${report.board} was written and verified, but did not restart: ${resetFailed.message}.`
      : `Done: ${report.board} was written, verified and restarted.`;
  } else {
    summary = resetFailed
      ? `Done: ${report.board} was written, not verified (${notVerified}), and did not restart: ${resetFailed.message}.`
      : `Done: ${report.board} was written and restarted, but not verified: ${notVerified}.`;
  }
  const lines = [summary];
  for (const warning of report.warnings ?? [])
    if (warning !== unverified && warning !== resetFailed)
      lines.push(`Warning: ${warning.message}.`);
  return lines;
}
