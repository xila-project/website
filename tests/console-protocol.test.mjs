import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  MAXIMUM_ARGUMENTS,
  MAXIMUM_DATA,
  MAXIMUM_PATH,
  MAXIMUM_SIZE,
  decodeFrame,
  encodeFrame,
} from "../scripts/console-protocol.mjs";

// Frames that `encode_frame` of the `xila-console-protocol` crate made from
// the messages below (Core commit 26d145c).
const vectors = JSON.parse(
  readFileSync(
    new URL("fixtures/console-protocol-vectors.json", import.meta.url),
  ),
);

test("encodes each request as the Core crate does", () => {
  const data = Uint8Array.from({ length: 176 }, (_, index) => index);
  const requests = [
    { type: "writeBegin", path: "/temporary/é.xpk", size: 116224 },
    { type: "writeData", data },
    { type: "writeEnd", digest: new Uint8Array(32).fill(0xa5) },
    { type: "remove", path: "/temporary/a.xpk" },
    {
      type: "run",
      path: "package",
      arguments: ["install", "/temporary/a.xpk"],
    },
    { type: "end" },
  ];
  assert.deepEqual(
    requests.map(encodeFrame),
    vectors.requests.map((frame) => `${frame}\n`),
  );
});

test("decodes the responses of the Core crate", () => {
  assert.deepEqual(
    vectors.responses.map((frame) => decodeFrame(frame.slice(3))),
    [
      {
        type: "welcome",
        version: 2,
        privileged: true,
        maximumData: 512,
        fileTransfer: true,
      },
      { type: "done" },
      { type: "failure", code: 3, text: "The digest does not match." },
      { type: "exited", status: -1 },
    ],
  );
});

test("rejects a damaged frame", () => {
  const [, done] = vectors.responses;
  assert.equal(decodeFrame(`${done.slice(3, -4)}AAAA`), null);
  assert.equal(decodeFrame("not Base64!"), null);
  assert.equal(decodeFrame(""), null);
});

// Each limit of the `xila-console-protocol` crate in Core: the encoder
// accepts a field at the limit and throws one byte over it.
test("accepts a path of 255 bytes and refuses 256", () => {
  const path = "a".repeat(MAXIMUM_PATH);
  for (const type of ["writeBegin", "remove", "run"]) {
    const message =
      type === "writeBegin"
        ? { type, path, size: 0 }
        : type === "run"
          ? { type, path, arguments: [] }
          : { type, path };
    assert.doesNotThrow(() => encodeFrame(message));
    assert.throws(() => encodeFrame({ ...message, path: `${path}a` }), {
      message: `The path is ${MAXIMUM_PATH + 1} bytes long; the board accepts at most ${MAXIMUM_PATH} bytes.`,
    });
  }
});

test("accepts a data chunk of 512 bytes and refuses 513", () => {
  const data = new Uint8Array(MAXIMUM_DATA);
  assert.doesNotThrow(() => encodeFrame({ type: "writeData", data }));
  assert.throws(
    () =>
      encodeFrame({
        type: "writeData",
        data: new Uint8Array(MAXIMUM_DATA + 1),
      }),
    {
      message: `A data chunk is ${MAXIMUM_DATA + 1} bytes long; the board accepts at most ${MAXIMUM_DATA} bytes.`,
    },
  );
});

test("accepts an argument list of 255 bytes and refuses 256", () => {
  const argument = "b".repeat(MAXIMUM_ARGUMENTS);
  assert.doesNotThrow(() =>
    encodeFrame({ type: "run", path: "package", arguments: [argument] }),
  );
  assert.throws(
    () =>
      encodeFrame({
        type: "run",
        path: "package",
        arguments: [`${argument}b`],
      }),
    {
      message: `The argument list is ${MAXIMUM_ARGUMENTS + 1} bytes long; the board accepts at most ${MAXIMUM_ARGUMENTS} bytes.`,
    },
  );
});

test("accepts a file size below 2^32 and refuses 2^32", () => {
  const path = "/temporary/a.xpk";
  assert.doesNotThrow(() =>
    encodeFrame({ type: "writeBegin", path, size: MAXIMUM_SIZE - 1 }),
  );
  assert.throws(
    () => encodeFrame({ type: "writeBegin", path, size: MAXIMUM_SIZE }),
    /whole number of bytes below 2\^32/,
  );
  assert.throws(
    () => encodeFrame({ type: "writeBegin", path, size: 1.5 }),
    /whole number of bytes below 2\^32/,
  );
  assert.throws(
    () => encodeFrame({ type: "writeBegin", path, size: -1 }),
    /whole number of bytes below 2\^32/,
  );
});

test("accepts a 32-byte digest and refuses another length", () => {
  const digest = new Uint8Array(32).fill(0xa5);
  assert.doesNotThrow(() => encodeFrame({ type: "writeEnd", digest }));
  assert.throws(
    () => encodeFrame({ type: "writeEnd", digest: new Uint8Array(33) }),
    /digest must be 32 bytes/,
  );
});
