import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { decodeFrame, encodeFrame } from "../scripts/console-protocol.mjs";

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
      { type: "welcome", version: 2, privileged: true, fileTransfer: true },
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
