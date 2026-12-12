import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  BOARDS,
  boardFileNames,
  checkBoardFiles,
  checkManifest,
  commitOfTag,
  describeTag,
  downloadBoardFiles,
  isDevelopmentTag,
  manifestFileName,
  parseManifest,
  parsePin,
  readStagedRelease,
  stageBoardRelease,
} from "../scripts/board-release.mjs";
import {
  boardFixture,
  digest,
  releaseFixture,
} from "./helpers/board-release-fixture.mjs";
import { createDirectory } from "./helpers/rustdoc-fixture.mjs";

const REPOSITORY = "xila-project/platforms";
const DEVELOPMENT_TAG = "development-2026-12-12-f6fb655c9d";
const RELEASE_TAG = "v0.1.0";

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
  });
  assert.deepEqual(parsePin({ repository: REPOSITORY, tag: DEVELOPMENT_TAG }), {
    repository: REPOSITORY,
    tag: DEVELOPMENT_TAG,
  });
  assert.deepEqual(parsePin({ repository: REPOSITORY, tag: RELEASE_TAG }), {
    repository: REPOSITORY,
    tag: RELEASE_TAG,
  });
});

test("rejects a pin that does not name a verifiable tag", () => {
  assert.throws(() => parsePin(null), /expected an object/);
  assert.throws(() => parsePin({ repository: "platforms" }), /owner\/name/);
  assert.throws(
    () => parsePin({ repository: REPOSITORY, tag: "main" }),
    /"tag" must be null/,
  );
  assert.throws(
    () => parsePin({ repository: REPOSITORY, tag: "development-2026-12-12" }),
    /"tag" must be null/,
  );
  assert.throws(
    () =>
      parsePin({
        repository: REPOSITORY,
        tag: "development-2026-12-12-abc",
      }),
    /"tag" must be null/,
  );
  assert.throws(
    () => parsePin({ repository: REPOSITORY, tag: "v0.1" }),
    /"tag" must be null/,
  );
});

test("tells development tags from release tags and reads their commit", () => {
  assert.equal(isDevelopmentTag(DEVELOPMENT_TAG), true);
  assert.equal(commitOfTag(DEVELOPMENT_TAG), "f6fb655c9d");
  assert.equal(isDevelopmentTag(RELEASE_TAG), false);
  assert.equal(commitOfTag(RELEASE_TAG), null);
  assert.deepEqual(
    describeTag({ repository: REPOSITORY, tag: DEVELOPMENT_TAG }),
    {
      repository: REPOSITORY,
      tag: DEVELOPMENT_TAG,
      commit: "f6fb655c9d",
      development: true,
    },
  );
  assert.deepEqual(describeTag({ repository: REPOSITORY, tag: RELEASE_TAG }), {
    repository: REPOSITORY,
    tag: RELEASE_TAG,
    commit: null,
    development: false,
  });
});

test("parses a manifest and rejects an invalid one", () => {
  const files = boardFixture("wt32-sc01-plus");
  const text = files.get("wt32-sc01-plus-install.json").toString();
  const board = parseManifest("install.json", text);
  assert.equal(board.identifier, "wt32-sc01-plus");
  assert.equal(board.image.length, 3);
  assert.throws(() => parseManifest("m", "{"), /not valid JSON/);
  assert.throws(() => parseManifest("m", '{"board":[]}'), /one board/);
  const manifest = JSON.parse(text);
  manifest.board[0].protocol = "avr109";
  assert.throws(() => parseManifest("m", JSON.stringify(manifest)), /protocol/);
  manifest.board[0].protocol = "espressif";
  manifest.board[0].image[0].sha256 = "abc";
  assert.throws(() => parseManifest("m", JSON.stringify(manifest)), /sha256/);
  manifest.board[0].image[0].sha256 = digest(Buffer.from("x"));
  manifest.board[0].image[0].path = "../firmware.bin";
  assert.throws(
    () => parseManifest("m", JSON.stringify(manifest)),
    /plain file name/,
  );
  manifest.board[0].image = [];
  assert.throws(() => parseManifest("m", JSON.stringify(manifest)), /no image/);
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
  manifest.board[0].image[0].path = "other.bin";
  assert.throws(
    () => checkManifest("update", JSON.stringify(manifest), files),
    /is not a file of the release/,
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

/** A fetch function that serves the files of a tag from a map. */
function releaseServer(files, tag = DEVELOPMENT_TAG) {
  const requested = [];
  const fetchFunction = async (url) => {
    requested.push(url);
    const prefix = `https://github.com/${REPOSITORY}/releases/download/${tag}/`;
    const name = url.startsWith(prefix) ? url.slice(prefix.length) : null;
    const body = name && files.get(name);
    if (!body) return { ok: false, status: 404 };
    return { ok: true, status: 200, arrayBuffer: async () => body };
  };
  return { fetchFunction, requested };
}

test("downloads the manifests first, then every file they reference", async () => {
  const files = releaseFixture();
  const { fetchFunction, requested } = releaseServer(files);
  const pin = { repository: REPOSITORY, tag: DEVELOPMENT_TAG };
  const downloaded = await downloadBoardFiles(pin, fetchFunction);
  assert.equal(downloaded.size, 17);
  assert.equal(requested.length, 17);
  // The six manifests come first, so that the build knows what to download.
  assert.deepEqual(requested.slice(0, 6), [
    `https://github.com/${REPOSITORY}/releases/download/${DEVELOPMENT_TAG}/nano-33-ble-install.json`,
    `https://github.com/${REPOSITORY}/releases/download/${DEVELOPMENT_TAG}/nano-33-ble-update.json`,
    `https://github.com/${REPOSITORY}/releases/download/${DEVELOPMENT_TAG}/wt32-sc01-install.json`,
    `https://github.com/${REPOSITORY}/releases/download/${DEVELOPMENT_TAG}/wt32-sc01-update.json`,
    `https://github.com/${REPOSITORY}/releases/download/${DEVELOPMENT_TAG}/wt32-sc01-plus-install.json`,
    `https://github.com/${REPOSITORY}/releases/download/${DEVELOPMENT_TAG}/wt32-sc01-plus-update.json`,
  ]);
});

test("rejects an image that differs from the digest of its manifest", async () => {
  const files = releaseFixture();
  const changed = new Map(files).set("nano-33-ble.bin", Buffer.from("x"));
  const pin = { repository: REPOSITORY, tag: DEVELOPMENT_TAG };
  await assert.rejects(
    downloadBoardFiles(pin, releaseServer(changed).fetchFunction),
    /nano-33-ble\.bin differs from its digest in the manifests/,
  );
});

test("rejects manifests that give different digests for one file", async () => {
  const files = releaseFixture();
  const update = JSON.parse(files.get("wt32-sc01-update.json"));
  update.board[0].image[0].sha256 = digest(Buffer.from("other"));
  files.set("wt32-sc01-update.json", Buffer.from(JSON.stringify(update)));
  const pin = { repository: REPOSITORY, tag: DEVELOPMENT_TAG };
  await assert.rejects(
    downloadBoardFiles(pin, releaseServer(files).fetchFunction),
    /different SHA-256 digests/,
  );
});

test("rejects a manifest that references a file of another board", async () => {
  const files = releaseFixture();
  const update = JSON.parse(files.get("nano-33-ble-update.json"));
  update.board[0].image[0].path = "wt32-sc01.bin";
  update.board[0].image[0].sha256 = digest(files.get("wt32-sc01.bin"));
  files.set("nano-33-ble-update.json", Buffer.from(JSON.stringify(update)));
  const pin = { repository: REPOSITORY, tag: DEVELOPMENT_TAG };
  await assert.rejects(
    downloadBoardFiles(pin, releaseServer(files).fetchFunction),
    /is not a file of the board nano-33-ble/,
  );
});

test("reports a failed download", async () => {
  const pin = { repository: REPOSITORY, tag: DEVELOPMENT_TAG };
  await assert.rejects(
    downloadBoardFiles(pin, async () => ({ ok: false, status: 404 })),
    /HTTP 404/,
  );
  await assert.rejects(
    downloadBoardFiles(pin, async () => {
      throw new Error("offline");
    }),
    /could not download .*: offline/,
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

test("stages the files of the pinned development tag", async (t) => {
  const directory = createDirectory(t, "xila-boards-");
  const destination = path.join(directory, "boards");
  const files = releaseFixture();
  const result = await stageBoardRelease({
    pinPath: writePin(directory, {
      repository: REPOSITORY,
      tag: DEVELOPMENT_TAG,
    }),
    destination,
    localDirectory: undefined,
    fetchFunction: releaseServer(files).fetchFunction,
  });
  assert.equal(result.status, "staged");
  assert.equal(fs.readdirSync(destination).length, 18);
  assert.deepEqual(readStagedRelease(destination), {
    repository: REPOSITORY,
    tag: DEVELOPMENT_TAG,
    commit: "f6fb655c9d",
    development: true,
    boards: ["nano-33-ble", "wt32-sc01", "wt32-sc01-plus"],
  });
  assert.equal(
    fs.readFileSync(path.join(destination, "nano-33-ble.bin"), "utf8"),
    "content of nano-33-ble.bin",
  );
});

test("keeps the old files when the pinned tag fails its checks", async (t) => {
  const directory = createDirectory(t, "xila-boards-");
  const destination = path.join(directory, "boards");
  fs.mkdirSync(destination);
  fs.writeFileSync(path.join(destination, "keep.bin"), "x");
  const files = releaseFixture();
  const changed = new Map(files).set("wt32-sc01.bin", Buffer.from("x"));
  await assert.rejects(
    stageBoardRelease({
      pinPath: writePin(directory, {
        repository: REPOSITORY,
        tag: DEVELOPMENT_TAG,
      }),
      destination,
      localDirectory: undefined,
      fetchFunction: releaseServer(changed).fetchFunction,
    }),
    /differs from its digest/,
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
    commit: null,
    development: true,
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
  // No development pre-release exists yet: the build stays green without a tag.
  assert.equal(pin.tag, null);
});
