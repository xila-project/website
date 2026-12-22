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
  dateOfTag,
  describeTag,
  downloadBoardFiles,
  isDevelopmentTag,
  manifestFileName,
  parseManifest,
  parsePin,
  pinnedFileNames,
  readStagedRelease,
  stageBoardRelease,
} from "../scripts/board-release.mjs";
import { CHIPS } from "../scripts/board-targets.mjs";
import {
  boardFixture,
  digest,
  releaseFixture,
} from "./helpers/board-release-fixture.mjs";
import { createDirectory } from "./helpers/rustdoc-fixture.mjs";

const REPOSITORY = "xila-project/platforms";
const DEVELOPMENT_TAG = "development-2026-12-12-f6fb655c9d";
const COMMIT = "f6fb655c9d" + "0".repeat(30);
const RELEASE_TAG = "v0.1.0";
// The boards with release files, and the number of their files.
const ALL_BOARDS = Object.keys(BOARDS);
const FILE_COUNT = ALL_BOARDS.reduce(
  (count, board) => count + boardFileNames(board).length,
  0,
);

test("lists the six or five files of each board", () => {
  assert.deepEqual(boardFileNames("nano-33-ble"), [
    "nano-33-ble.bin",
    "nano-33-ble-storage.img",
    "nano-33-ble-layout.toml",
    "nano-33-ble-install.json",
    "nano-33-ble-update.json",
  ]);
  assert.ok(boardFileNames("wt32-sc01").includes("wt32-sc01-bootloader.bin"));
  // Six files for each board with a bootloader, five for the Nano 33 BLE.
  assert.equal(FILE_COUNT, 6 * (ALL_BOARDS.length - 1) + 5);
  assert.throws(() => boardFileNames("unknown"), /unknown board/);
  assert.equal(
    manifestFileName("wt32-sc01-plus", "update"),
    "wt32-sc01-plus-update.json",
  );
  assert.throws(() => manifestFileName("wt32-sc01", "erase"), /variant/);
});

test("reads a pin without a tag and a pin with a tag", () => {
  const digests = digestsOf(releaseFixture());
  assert.deepEqual(parsePin({ repository: REPOSITORY, tag: null }), {
    repository: REPOSITORY,
    tag: null,
    commit: null,
    sha256: null,
  });
  assert.deepEqual(
    parsePin({
      repository: REPOSITORY,
      tag: DEVELOPMENT_TAG,
      commit: COMMIT,
      sha256: digests,
    }),
    {
      repository: REPOSITORY,
      tag: DEVELOPMENT_TAG,
      commit: COMMIT,
      sha256: digests,
    },
  );
  assert.deepEqual(
    parsePin({
      repository: REPOSITORY,
      tag: RELEASE_TAG,
      commit: COMMIT,
      sha256: digests,
    }),
    {
      repository: REPOSITORY,
      tag: RELEASE_TAG,
      commit: COMMIT,
      sha256: digests,
    },
  );
});

/** The SHA-256 digests that a pin stores for the manifests of the fixture. */
function digestsOf(files) {
  const digests = {};
  for (const name of pinnedFileNames())
    if (files.has(name)) digests[name] = digest(files.get(name));
  for (const board of Object.keys(BOARDS)) {
    const layout = `${board}-layout.toml`;
    if (files.has(layout)) digests[layout] = digest(files.get(layout));
  }
  return digests;
}

/** A pin whose digests fix the manifests and layout files of the files. */
function pinWithDigests(files, tag = DEVELOPMENT_TAG) {
  return {
    repository: REPOSITORY,
    tag,
    commit: COMMIT,
    sha256: digestsOf(files),
  };
}

test("refuses digests of a board that awaits a release", (t) => {
  // No board awaits a release now, so the test marks one for its duration.
  const board = CHIPS.flatMap((chip) => chip.boards).find(
    (entry) => entry.identifier === "raspberry-pi-pico-2-w",
  );
  board.awaitingRelease = true;
  t.after(() => delete board.awaitingRelease);
  const digests = digestsOf(releaseFixture());
  assert.throws(
    () =>
      parsePin({
        repository: REPOSITORY,
        tag: DEVELOPMENT_TAG,
        sha256: {
          ...digests,
          "raspberry-pi-pico-2-w-install.json": "0".repeat(64),
        },
      }),
    /raspberry-pi-pico-2-w, which awaits a release/,
  );
});

test("requires the digests of every manifest while a tag is pinned", () => {
  const files = releaseFixture();
  const digests = digestsOf(files);
  const missing = { ...digests };
  delete missing["wt32-sc01-plus-install.json"];
  assert.throws(
    () =>
      parsePin({
        repository: REPOSITORY,
        tag: DEVELOPMENT_TAG,
        commit: COMMIT,
        sha256: missing,
      }),
    /must hold the digest of wt32-sc01-plus-install\.json/,
  );
  assert.throws(
    () =>
      parsePin({
        repository: REPOSITORY,
        tag: DEVELOPMENT_TAG,
        commit: COMMIT,
        sha256: { ...digests, "wt32-sc01-plus-install.json": "abc" },
      }),
    /no valid SHA-256 digest/,
  );
  assert.throws(
    () =>
      parsePin({
        repository: REPOSITORY,
        tag: DEVELOPMENT_TAG,
        commit: COMMIT,
        sha256: { ...digests, "../evil": digests["nano-33-ble-install.json"] },
      }),
    /invalid file name/,
  );
  // With tag: null no digests are needed, and none may be left over.
  assert.deepEqual(parsePin({ repository: REPOSITORY, tag: null }), {
    repository: REPOSITORY,
    tag: null,
    commit: null,
    sha256: null,
  });
  assert.throws(
    () =>
      parsePin({
        repository: REPOSITORY,
        tag: null,
        sha256: {
          "nano-33-ble-install.json": digests["nano-33-ble-install.json"],
        },
      }),
    /only needed while a tag is pinned/,
  );
});

test("requires a full commit that matches the development tag", () => {
  for (const commit of [undefined, "f6fb655c9d", "1".repeat(40)]) {
    assert.throws(
      () => parsePin({ ...pinWithDigests(releaseFixture()), commit }),
      /full source commit/,
    );
  }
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

test("tells development tags from release tags and reads their commit and date", () => {
  assert.equal(isDevelopmentTag(DEVELOPMENT_TAG), true);
  assert.equal(commitOfTag(DEVELOPMENT_TAG), "f6fb655c9d");
  assert.equal(dateOfTag(DEVELOPMENT_TAG), "2026-12-12");
  assert.equal(isDevelopmentTag(RELEASE_TAG), false);
  assert.equal(commitOfTag(RELEASE_TAG), null);
  assert.equal(dateOfTag(RELEASE_TAG), null);
  assert.deepEqual(
    describeTag({
      repository: REPOSITORY,
      tag: DEVELOPMENT_TAG,
      commit: COMMIT,
    }),
    {
      repository: REPOSITORY,
      tag: DEVELOPMENT_TAG,
      commit: COMMIT,
      development: true,
    },
  );
  assert.deepEqual(
    describeTag({ repository: REPOSITORY, tag: RELEASE_TAG, commit: COMMIT }),
    {
      repository: REPOSITORY,
      tag: RELEASE_TAG,
      commit: COMMIT,
      development: false,
    },
  );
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
  const files = releaseFixture();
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
  assert.deepEqual(checkBoardFiles(files, { requireAll: true }), ALL_BOARDS);
  files.delete("wt32-sc01-bootloader.bin");
  assert.throws(
    () => checkBoardFiles(files, { requireAll: true }),
    /board wt32-sc01: missing wt32-sc01-bootloader\.bin/,
  );
  // A local directory may hold fewer boards: the incomplete board is skipped.
  assert.deepEqual(
    checkBoardFiles(files, { requireAll: false }),
    ALL_BOARDS.filter((board) => board !== "wt32-sc01"),
  );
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
  assert.equal(downloaded.size, FILE_COUNT);
  assert.equal(requested.length, FILE_COUNT);
  // The manifests come first, so that the build knows what to download.
  assert.deepEqual(
    requested.slice(0, pinnedFileNames().length),
    pinnedFileNames().map(
      (name) =>
        `https://github.com/${REPOSITORY}/releases/download/${DEVELOPMENT_TAG}/${name}`,
    ),
  );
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
    downloadBoardFiles(
      pin,
      async () => {
        throw new Error("offline");
      },
      { retryDelayMilliseconds: 0 },
    ),
    /could not download .*: offline/,
  );
});

test("retries a transient download failure a limited number of times", async () => {
  const files = releaseFixture();
  let failures = 2;
  const requested = [];
  const fetchFunction = async (url) => {
    requested.push(url);
    if (failures > 0) {
      failures -= 1;
      throw new Error("connection reset");
    }
    return releaseServer(files).fetchFunction(url);
  };
  const pin = pinWithDigests(files);
  const downloaded = await downloadBoardFiles(pin, fetchFunction, {
    attempts: 3,
    retryDelayMilliseconds: 0,
  });
  assert.equal(downloaded.size, FILE_COUNT);
  // The first manifest failed twice, then succeeded on the third attempt.
  const first = `https://github.com/${REPOSITORY}/releases/download/${DEVELOPMENT_TAG}/${pinnedFileNames()[0]}`;
  assert.equal(requested.filter((url) => url === first).length, 3);
});

test("gives up after the limited number of attempts", async () => {
  const pin = pinWithDigests(releaseFixture());
  let attempts = 0;
  const fetchFunction = async () => {
    attempts += 1;
    throw new Error("offline");
  };
  await assert.rejects(
    downloadBoardFiles(pin, fetchFunction, {
      attempts: 3,
      retryDelayMilliseconds: 0,
    }),
    /could not download .*: offline/,
  );
  assert.equal(attempts, 3);
});

test("stops a download above the size limit while it streams", async () => {
  const pin = pinWithDigests(releaseFixture());
  const oversized = {
    ok: true,
    status: 200,
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(33 * 1024 * 1024));
        controller.close();
      },
    }),
  };
  await assert.rejects(
    downloadBoardFiles(pin, async () => oversized, {
      attempts: 1,
      retryDelayMilliseconds: 0,
    }),
    /larger than 33554432 bytes/,
  );
});

test("rejects a manifest that differs from the digest of the pin", async () => {
  const files = releaseFixture();
  const tampered = new Map(files).set(
    "nano-33-ble-install.json",
    Buffer.from("replaced asset"),
  );
  const pin = pinWithDigests(files);
  await assert.rejects(
    downloadBoardFiles(pin, releaseServer(tampered).fetchFunction, {
      retryDelayMilliseconds: 0,
    }),
    /nano-33-ble-install\.json differs from the digest pinned/,
  );
});

test("rejects a layout file that differs from the digest of the pin", async () => {
  const files = releaseFixture();
  const tampered = new Map(files).set(
    "wt32-sc01-layout.toml",
    Buffer.from("replaced layout"),
  );
  const pin = pinWithDigests(files);
  await assert.rejects(
    downloadBoardFiles(pin, releaseServer(tampered).fetchFunction, {
      retryDelayMilliseconds: 0,
    }),
    /wt32-sc01-layout\.toml differs from the digest pinned/,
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
    pinPath: writePin(directory, pinWithDigests(files)),
    destination,
    localDirectory: undefined,
    fetchFunction: releaseServer(files).fetchFunction,
  });
  assert.equal(result.status, "staged");
  // The files of the boards and the description of the release.
  assert.equal(fs.readdirSync(destination).length, FILE_COUNT + 1);
  assert.deepEqual(readStagedRelease(destination), {
    repository: REPOSITORY,
    tag: DEVELOPMENT_TAG,
    commit: COMMIT,
    development: true,
    boards: ALL_BOARDS,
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
      pinPath: writePin(directory, pinWithDigests(files)),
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
  // The pin names a development pre-release or a release tag, or no tag.
  assert.ok(
    pin.tag === null ||
      /^(development-\d{4}-\d{2}-\d{2}-[0-9a-f]+|v\d+\.\d+\.\d+)$/.test(
        pin.tag,
      ),
    pin.tag,
  );
});
