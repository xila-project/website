// Frames and messages of the Xila console protocol, version 2.
// The reference implementation is the `xila-console-protocol` crate in Core
// (Core decision 0370). This module has only the messages that the package
// panel uses. `tests/console-protocol.test.mjs` compares it with frames that
// the crate encodes.

export const VERSION = 2;
export const FRAME_PREFIX = "~XC";

// The console input queue of the Espressif boards holds 256 bytes. A frame
// with 176 data bytes is 248 characters, so one frame always fits.
export const CHUNK_SIZE = 176;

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

// A field is a 16-bit little-endian length and the bytes.
const field = (value) => {
  const bytes =
    typeof value === "string" ? new TextEncoder().encode(value) : value;
  return [bytes.length & 0xff, bytes.length >> 8, ...bytes];
};

/** Encode one request as a frame line, line feed included. */
export function encodeFrame(message) {
  const body = [REQUESTS[message.type]];
  switch (message.type) {
    case "writeBegin":
      body.push(...field(message.path), ...uint32(message.size), 0, 0, 0, 0);
      break;
    case "writeData":
      body.push(...field(message.data));
      break;
    case "writeEnd":
      body.push(...message.digest);
      break;
    case "remove":
      body.push(...field(message.path));
      break;
    case "run":
      body.push(...field(message.path), ...field(message.arguments.join("\0")));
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
      return {
        type: "welcome",
        version: body[1],
        privileged: body[2] === 1,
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
