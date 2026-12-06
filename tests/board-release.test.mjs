import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  BOARDS,
  boardFileNames,
  checkBoardFiles,
  checkManifest,
  downloadBoardFiles,
  manifestFileName,
  parseChecksums,
  parsePin,
  readStagedRelease,
  stageBoardRelease,
} from "../scripts/board-release.mjs";
import {
  boardFixture,
  checksumsText,
  digest,
  releaseFixture,
} from "./helpers/board-release-fixture.mjs";
import { createDirectory } from "./helpers/rustdoc-fixture.mjs";

const REPOSITORY = "xila-project/platforms";
const TAG = "v0.1.0";

test("lists the six or five files of each board", () => {
  assert.deepEqual(boardFileNames("nano-33-ble"), [
    "nano-33-ble.bin",
    "nano-33-ble-storage.img",
    "nano-33-ble-layout.toml",
    "nano-33-ble-install.json",
    "nano-33-ble-update.json",
  ]);
  assert.ok(boardFileNames("wt32-sc01").includes("wt32-sc01-bootloader.bin"));
  assert.equal(
    Object.keys(BOARDS).reduce(
      (count, board) => count + boardFileNames(board).length,
      0,
    ),
    17,
  );
  assert.throws(() => boardFileNames("unknown"), /unknown board/);
  assert.equal(
    manifestFileName("wt32-sc01-plus", "update"),
    "wt32-sc01-plus-update.json",
  );
  assert.throws(() => manifestFileName("wt32-sc01", "erase"), /variant/);
});

test("reads a pin without a tag and a pin with a tag", () => {
  assert.deepEqual(parsePin({ repository: REPOSITORY, tag: null }), {
    repository: REPOSITORY,
    tag: null,
    checksums: null,
  });
  assert.deepEqual(
    parsePin({
      repository: REPOSITORY,
      tag: TAG,
      checksums_sha256: digest("sums"),
    }),
    { repository: REPOSITORY, tag: TAG, checksums: digest("sums") },
  );
});

test("rejects a pin that does not name a verifiable release", () => {
  assert.throws(() => parsePin(null), /expected an object/);
  assert.throws(() => parsePin({ repository: "platforms" }), /owner\/name/);
  assert.throws(
    () => parsePin({ repository: REPOSITORY, tag: "main" }),
    /"tag" must be/,
  );
  assert.throws(
    () => parsePin({ repository: REPOSITORY, tag: TAG }),
    /checksums_sha256/,
  );
  assert.throws(
    () => parsePin({ repository: REPOSITORY, checksums_sha256: digest("x") }),
    /needs a "tag"/,
  );
});

test("parses a SHA256SUMS file", () => {
  const checksums = parseChecksums(
    `${digest("a")}  a.bin\n${digest("b")} *b.bin\n`,
  );
  assert.equal(checksums.get("a.bin"), digest("a"));
  assert.equal(checksums.get("b.bin"), digest("b"));
  assert.throws(() => parseChecksums("not a line\n"), /invalid line/);
  assert.throws(
    () => parseChecksums(`${digest("a")}  a.bin\n${digest("b")}  a.bin\n`),
    /twice/,
  );
  assert.throws(
    () => parseChecksums(`${digest("a")}  ../a.bin\n`),
    /invalid line/,
  );
});

test("accepts the manifests of a complete board", () => {
  const files = boardFixture("wt32-sc01-plus");
  const result = checkManifest(
    "wt32-sc01-plus-install.json",
    files.get("wt32-sc01-plus-install.json").toString(),
    files,
  );
  assert.equal(result.identifier, "wt32-sc01-plus");
  assert.deepEqual(checkBoardFiles(files, { requireAll: false }), [
    "wt32-sc01-plus",
  ]);
});

test("rejects an image that differs from the digest of its manifest", () => {
  const files = boardFixture("nano-33-ble");
  files.set("nano-33-ble.bin", Buffer.from("tampered"));
  assert.throws(
    () => checkBoardFiles(files, { requireAll: true }),
    /image "nano-33-ble\.bin" differs from its sha256/,
  );
});

test("rejects a manifest that names a file outside the release", () => {
  const files = boardFixture("nano-33-ble");
  const manifest = JSON.parse(files.get("nano-33-ble-update.json"));
  manifest.board[0].image[0].path = "../firmware.bin";
  assert.throws(
    () => checkManifest("update", JSON.stringify(manifest), files),
    /is not a file of the release/,
  );
  manifest.board[0].image[0].path = "other.bin";
  assert.throws(
    () => checkManifest("update", JSON.stringify(manifest), files),
    /is not a file of the release/,
  );
});

test("rejects a manifest without a board, an image or a valid digest", () => {
  const files = boardFixture("nano-33-ble");
  assert.throws(() => checkManifest("m", "{", files), /not valid JSON/);
  assert.throws(() => checkManifest("m", '{"board":[]}', files), /one board/);
  const manifest = JSON.parse(files.get("nano-33-ble-update.json"));
  manifest.board[0].protocol = "avr109";
  assert.throws(
    () => checkManifest("m", JSON.stringify(manifest), files),
    /unexpected protocol/,
  );
  manifest.board[0].protocol = "samba";
  manifest.board[0].image[0].sha256 = "abc";
  assert.throws(
    () => checkManifest("m", JSON.stringify(manifest), files),
    /no valid sha256/,
  );
  manifest.board[0].image = [];
  assert.throws(
    () => checkManifest("m", JSON.stringify(manifest), files),
    /lists no image/,
  );
});

test("requires every file of every board for a release", () => {
  const files = releaseFixture();
  assert.deepEqual(checkBoardFiles(files, { requireAll: true }), [
    "nano-33-ble",
    "wt32-sc01",
    "wt32-sc01-plus",
  ]);
  files.delete("wt32-sc01-bootloader.bin");
  assert.throws(
    () => checkBoardFiles(files, { requireAll: true }),
    /board wt32-sc01: missing wt32-sc01-bootloader\.bin/,
  );
  // A local directory may hold fewer boards: the incomplete board is skipped.
  assert.deepEqual(checkBoardFiles(files, { requireAll: false }), [
    "nano-33-ble",
    "wt32-sc01-plus",
  ]);
  assert.throws(
    () => checkBoardFiles(new Map(), { requireAll: false }),
    /no complete board/,
  );
});

function releaseServer(files, { sums = checksumsText(files) } = {}) {
  const requested = [];
  const fetchFunction = async (url) => {
    requested.push(url);
    const prefix = `https://github.com/${REPOSITORY}/releases/download/${TAG}/`;
    const name = url.startsWith(prefix) ? url.slice(prefix.length) : null;
    const body =
      name === "SHA256SUMS" ? Buffer.from(sums) : name && files.get(name);
    if (!body) return { ok: false, status: 404 };
    return { ok: true, status: 200, arrayBuffer: async () => body };
  };
  return { fetchFunction, requested };
}

test("downloads the board files and checks them against SHA256SUMS", async () => {
  const files = releaseFixture();
  const sums = checksumsText(files);
  const { fetchFunction, requested } = releaseServer(files, { sums });
  const pin = { repository: REPOSITORY, tag: TAG, checksums: digest(sums) };
  const downloaded = await downloadBoardFiles(pin, fetchFunction);
  assert.equal(downloaded.size, 17);
  assert.equal(requested.length, 18);
  assert.equal(
    requested[0],
    `https://github.com/${REPOSITORY}/releases/download/${TAG}/SHA256SUMS`,
  );
});

test("rejects a SHA256SUMS file that differs from the pin", async () => {
  const files = releaseFixture();
  const { fetchFunction } = releaseServer(files);
  const pin = { repository: REPOSITORY, tag: TAG, checksums: digest("other") };
  await assert.rejects(
    downloadBoardFiles(pin, fetchFunction),
    /differs from the digest in src\/data\/board-release\.json/,
  );
});

test("rejects a file that differs from SHA256SUMS or is not listed", async () => {
  const files = releaseFixture();
  const sums = checksumsText(files);
  const pin = { repository: REPOSITORY, tag: TAG, checksums: digest(sums) };
  const changed = new Map(files).set("nano-33-ble.bin", Buffer.from("x"));
  await assert.rejects(
    downloadBoardFiles(pin, releaseServer(changed, { sums }).fetchFunction),
    /nano-33-ble\.bin differs from its digest/,
  );
  const partial = new Map(files);
  partial.delete("wt32-sc01-update.json");
  const partialSums = checksumsText(partial);
  await assert.rejects(
    downloadBoardFiles(
      { ...pin, checksums: digest(partialSums) },
      releaseServer(partial, { sums: partialSums }).fetchFunction,
    ),
    /does not list wt32-sc01-update\.json/,
  );
});

test("reports a failed download", async () => {
  const pin = { repository: REPOSITORY, tag: TAG, checksums: digest("x") };
  await assert.rejects(
    downloadBoardFiles(pin, async () => ({ ok: false, status: 404 })),
    /HTTP 404/,
  );
  await assert.rejects(
    downloadBoardFiles(pin, async () => {
      throw new Error("offline");
    }),
    /could not download .*SHA256SUMS: offline/,
  );
});

function writePin(directory, pin) {
  const pinPath = path.join(directory, "board-release.json");
  fs.writeFileSync(pinPath, JSON.stringify(pin));
  return pinPath;
}

test("stages nothing and removes old files without a pinned tag", async (t) => {
  const directory = createDirectory(t, "xila-boards-");
  const destination = path.join(directory, "boards");
  fs.mkdirSync(destination);
  fs.writeFileSync(path.join(destination, "stale.bin"), "x");
  const result = await stageBoardRelease({
    pinPath: writePin(directory, { repository: REPOSITORY, tag: null }),
    destination,
    localDirectory: undefined,
  });
  assert.equal(result.status, "unpinned");
  assert.equal(fs.existsSync(destination), false);
  assert.equal(readStagedRelease(destination), null);
});

test("stages the files of the pinned release", async (t) => {
  const directory = createDirectory(t, "xila-boards-");
  const destination = path.join(directory, "boards");
  const files = releaseFixture();
  const sums = checksumsText(files);
  const result = await stageBoardRelease({
    pinPath: writePin(directory, {
      repository: REPOSITORY,
      tag: TAG,
      checksums_sha256: digest(sums),
    }),
    destination,
    localDirectory: undefined,
    fetchFunction: releaseServer(files, { sums }).fetchFunction,
  });
  assert.equal(result.status, "staged");
  assert.equal(fs.readdirSync(destination).length, 18);
  assert.deepEqual(readStagedRelease(destination), {
    repository: REPOSITORY,
    tag: TAG,
    boards: ["nano-33-ble", "wt32-sc01", "wt32-sc01-plus"],
  });
  assert.equal(
    fs.readFileSync(path.join(destination, "nano-33-ble.bin"), "utf8"),
    "content of nano-33-ble.bin",
  );
});

test("keeps the old files when the pinned release fails its checks", async (t) => {
  const directory = createDirectory(t, "xila-boards-");
  const destination = path.join(directory, "boards");
  fs.mkdirSync(destination);
  fs.writeFileSync(path.join(destination, "keep.bin"), "x");
  await assert.rejects(
    stageBoardRelease({
      pinPath: writePin(directory, {
        repository: REPOSITORY,
        tag: TAG,
        checksums_sha256: digest("other"),
      }),
      destination,
      localDirectory: undefined,
      fetchFunction: releaseServer(releaseFixture()).fetchFunction,
    }),
    /differs from the digest/,
  );
  assert.ok(fs.existsSync(path.join(destination, "keep.bin")));
});

test("stages the complete boards of a local directory", async (t) => {
  const directory = createDirectory(t, "xila-boards-");
  const source = path.join(directory, "artifact");
  fs.mkdirSync(source);
  for (const [name, bytes] of releaseFixture(["nano-33-ble"]))
    fs.writeFileSync(path.join(source, name), bytes);
  fs.writeFileSync(path.join(source, "wt32-sc01.bin"), "alone");
  const destination = path.join(directory, "boards");
  const result = await stageBoardRelease({
    pinPath: writePin(directory, { repository: REPOSITORY, tag: null }),
    destination,
    localDirectory: source,
  });
  assert.deepEqual(result, { status: "local", boards: ["nano-33-ble"] });
  assert.deepEqual(readStagedRelease(destination), {
    repository: REPOSITORY,
    tag: "local",
    boards: ["nano-33-ble"],
  });
  assert.equal(fs.existsSync(path.join(destination, "wt32-sc01.bin")), false);
});

test("reads the pin of the repository", () => {
  const pin = parsePin(
    JSON.parse(
      fs.readFileSync(
        new URL("../src/data/board-release.json", import.meta.url),
      ),
    ),
  );
  assert.equal(pin.repository, "xila-project/platforms");
});
