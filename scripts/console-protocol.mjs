// Frames and messages of the Xila console protocol, versions 2 and 3.
// The reference implementation is the `xila-console-protocol` crate in Core
// (Core decision 0370). This module has only the messages that the package
// panel uses. `tests/console-protocol.test.mjs` compares it with frames that
// the crate encodes.

// The page speaks the version of the board. Version 3 differs from version 2
// in one request of this module: `writeBegin` also has the permission bits of
// the file.
export const VERSIONS = [2, 3];
// The value of the bits when the board must select them. The page sends only
// temporary archives, so it has no bits to give.
const NO_MODE = [0xff, 0xff];
export const FRAME_PREFIX = "~XC";

// The console input queue of the Espressif boards holds 256 bytes. A frame
// with 176 data bytes is 248 characters, so one frame always fits.
export const CHUNK_SIZE = 176;

// Field limits of the `xila-console-protocol` crate in Core
// (libraries/console_protocol/src/lib.rs, Core decision 0370). A frame over
// a limit is ignored by the board, so `encodeFrame` throws instead.
export const MAXIMUM_PATH = 255;
export const MAXIMUM_DATA = 512;
export const MAXIMUM_ARGUMENTS = 255;
// The size of a write travels as a 64-bit integer, but this page sends files
// below 4 GiB, and a larger value would wrap in the encoder.
export const MAXIMUM_SIZE = 2 ** 32;
// A write ends with the SHA-256 digest of the file.
const DIGEST_SIZE = 32;

const REQUESTS = {
  writeBegin: 0x05,
  writeData: 0x06,
  writeEnd: 0x07,
  remove: 0x08,
  run: 0x09,
  end: 0x0a,
};

const RESPONSES = { welcome: 0x81, done: 0x82, failure: 0x83, exited: 0x88 };

const TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value >>> 0;
});

export function crc32(bytes) {
  let value = 0xffffffff;
  for (const byte of bytes) {
    value = TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
}

const uint32 = (value) => {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, true);
  return [...bytes];
};

// A field is a 16-bit little-endian length and the bytes. The Core crate
// rejects a field over its limit, so the page throws at encode time.
const field = (value, limit, what) => {
  const bytes =
    typeof value === "string" ? new TextEncoder().encode(value) : value;
  if (bytes.length > limit) {
    throw new Error(
      `${what} is ${bytes.length} bytes long; the board accepts at most ${limit} bytes.`,
    );
  }
  return [bytes.length & 0xff, bytes.length >> 8, ...bytes];
};

/** Encode one request as a frame line, line feed included, for a board that
 * speaks `version`. Only `writeBegin` needs the version. Throws when a field
 * is over its limit in the Core crate. */
export function encodeFrame(message, version) {
  const body = [REQUESTS[message.type]];
  switch (message.type) {
    case "writeBegin":
      if (!VERSIONS.includes(version)) {
        throw new Error(`The protocol version ${version} is not supported.`);
      }
      if (
        !Number.isInteger(message.size) ||
        message.size < 0 ||
        message.size >= MAXIMUM_SIZE
      ) {
        throw new Error(
          `The file size must be a whole number of bytes below 2^32 (4 GiB), not ${message.size}.`,
        );
      }
      body.push(
        ...field(message.path, MAXIMUM_PATH, "The path"),
        ...uint32(message.size),
        0,
        0,
        0,
        0,
        ...(version === 2 ? [] : NO_MODE),
      );
      break;
    case "writeData":
      body.push(...field(message.data, MAXIMUM_DATA, "A data chunk"));
      break;
    case "writeEnd":
      if (message.digest.length !== DIGEST_SIZE) {
        throw new Error(
          `The digest must be ${DIGEST_SIZE} bytes (SHA-256), not ${message.digest.length}.`,
        );
      }
      body.push(...message.digest);
      break;
    case "remove":
      body.push(...field(message.path, MAXIMUM_PATH, "The path"));
      break;
    case "run":
      body.push(
        ...field(message.path, MAXIMUM_PATH, "The path"),
        ...field(
          message.arguments.join("\0"),
          MAXIMUM_ARGUMENTS,
          "The argument list",
        ),
      );
      break;
  }
  const payload = [...body, ...uint32(crc32(body))];
  return `${FRAME_PREFIX}${btoa(String.fromCharCode(...payload))}\n`;
}

/**
 * Decode the Base64 text of one response frame. Returns `null` for a damaged
 * frame and for a message that the panel does not use.
 */
export function decodeFrame(text) {
  let payload;
  try {
    payload = Uint8Array.from(atob(text), (character) =>
      character.charCodeAt(0),
    );
  } catch {
    return null;
  }
  if (payload.length < 5) return null;
  const view = new DataView(payload.buffer);
  const body = payload.subarray(0, -4);
  if (view.getUint32(body.length, true) !== crc32(body)) return null;
  switch (body[0]) {
    case RESPONSES.welcome:
      // version, privileged, maximum_data (u16), services.
      if (body.length < 6) return null;
      return {
        type: "welcome",
        version: body[1],
        privileged: body[2] === 1,
        maximumData: view.getUint16(3, true),
        fileTransfer: (body[5] & 1) === 1,
      };
    case RESPONSES.done:
      return { type: "done" };
    case RESPONSES.failure:
      return {
        type: "failure",
        code: body[1],
        text: new TextDecoder().decode(body.subarray(4)),
      };
    case RESPONSES.exited:
      return { type: "exited", status: view.getInt32(1, true) };
    default:
      return null;
  }
}
