/*
 * The application of the crash test (decision record 0058). The comparison page shows its
 * text, and the demonstration page shows the steps to run it.
 */

/** The text on the comparison page, translated with `wasm-tools parse`. */
const MODULE =
  "AGFzbQEAAAABBAFgAAADAgEABQMBAAEHEwIGbWVtb3J5AgAGX3N0YXJ0AAAKDQELAEGAgARBAToAAAs=";

export const CRASH_FILE = "supplier.wasm";
export const CRASH_BYTES = Buffer.from(MODULE, "base64").length;
export const CRASH_DOWNLOAD = `data:application/wasm;base64,${MODULE}`;
