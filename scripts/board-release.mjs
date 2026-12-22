import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { listBoards } from "./board-targets.mjs";

// Copies the board files of one pinned Platforms pre-release into
// public/boards/, so that the board flasher reads them from the same origin
// as the page. A GitHub release download redirects to another host. Neither
// response sends `Access-Control-Allow-Origin`, so the browser cannot read it.
//
// The pin is src/data/board-release.json: the repository, one tag,
// `development-<YYYY-MM-DD>-<short commit>` before the first Xila release,
// a `vX.Y.Z` release tag from 0.1 on, and the SHA-256 digests of the
// manifest and layout files of that tag. The build downloads the two
// manifests of every board first, then every file they reference, and
// checks each image against the SHA-256 digest of the manifests and each
// manifest or layout file against the digest of the pin, so a replaced
// release asset fails the build. Any failure stops the build. Without a
// pinned tag, the script removes the staged files and the flasher points to
// the command-line method.
//
// The boards with release files come from the target list of the flasher
// (scripts/board-targets.mjs), sorted by identifier.
export const BOARDS = Object.fromEntries(
  listBoards()
    .filter((board) => board.release !== undefined)
    .sort((left, right) => left.identifier.localeCompare(right.identifier))
    .map((board) => [
      board.identifier,
      { name: board.name, bootloader: board.release.bootloader },
    ]),
);

export const RELEASE_FILE = "release.json";
export const LOCAL_TAG = "local";

const REPOSITORY_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
// A development pre-release of Platforms, or a release tag from 0.1 on.
const TAG_PATTERN =
  /^(?:development-\d{4}-\d{2}-\d{2}-[0-9a-f]{7,40}|v\d+\.\d+\.\d+)$/;
const DEVELOPMENT_TAG_PATTERN =
  /^development-(\d{4}-\d{2}-\d{2})-([0-9a-f]{7,40})$/;
const SHA256_PATTERN = /^[0-9a-f]{64}$/;
const FILE_NAME_PATTERN = /^[a-z0-9][a-z0-9.-]*$/;
const REQUEST_TIMEOUT_MILLISECONDS = 120_000;
// The largest published image, the storage image of the WT32-SC01 Plus, is
// 12 MiB. A file above this limit is not a board image.
const MAXIMUM_FILE_BYTES = 32 * 1024 * 1024;
// A transient network error is retried a limited number of times.
const DOWNLOAD_ATTEMPTS = 3;
const RETRY_DELAY_MILLISECONDS = 1_000;

// XILA_BOARD_RELEASE_PIN replaces the pin file. The tests use it to build
// the page without a pinned tag.
export function getPinPath(root = process.cwd()) {
  return (
    process.env.XILA_BOARD_RELEASE_PIN ??
    path.join(root, "src", "data", "board-release.json")
  );
}

export function getStagingDirectory(root = process.cwd()) {
  return path.join(root, "public", "boards");
}

export function boardFileNames(board) {
  const description = BOARDS[board];
  if (!description) throw new Error(`unknown board "${board}"`);
  return [
    `${board}.bin`,
    `${board}-storage.img`,
    `${board}-layout.toml`,
    ...(description.bootloader ? [`${board}-bootloader.bin`] : []),
    `${board}-install.json`,
    `${board}-update.json`,
  ];
}

export function manifestFileName(board, variant) {
  if (!BOARDS[board]) throw new Error(`unknown board "${board}"`);
  if (variant !== "install" && variant !== "update")
    throw new Error(`unknown variant "${variant}"`);
  return `${board}-${variant}.json`;
}

/**
 * The manifest files of every board: the files whose SHA-256 digest the pin
 * must fix while a tag is pinned. Layout files are separate release assets
 * too, but only the manifests name them, so their digests are checked when
 * they are downloaded.
 */
export function pinnedFileNames() {
  const names = [];
  for (const board of Object.keys(BOARDS)) {
    names.push(manifestFileName(board, "install"));
    names.push(manifestFileName(board, "update"));
  }
  return names;
}

export function sha256(bytes) {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

/** Whether a tag is a development pre-release rather than a release. */
export function isDevelopmentTag(tag) {
  return DEVELOPMENT_TAG_PATTERN.test(tag);
}

/** The short commit of a development tag, or null for another tag. */
export function commitOfTag(tag) {
  const match = DEVELOPMENT_TAG_PATTERN.exec(tag);
  return match ? match[2] : null;
}

/** The ISO 8601 date in a development tag, or null for another tag. */
export function dateOfTag(tag) {
  const match = DEVELOPMENT_TAG_PATTERN.exec(tag);
  return match ? match[1] : null;
}

/**
 * Reads the pin: a repository and, when one is published, its tag, plus
 * the SHA-256 digests that fix the manifest (and layout) files of the tag.
 * With `tag: null` no digests are needed.
 */
export function parsePin(value) {
  const fail = (reason) => {
    throw new Error(`src/data/board-release.json: ${reason}`);
  };
  if (value === null || typeof value !== "object" || Array.isArray(value))
    fail("expected an object");
  const { repository, tag = null, sha256: digests = null } = value;
  if (typeof repository !== "string" || !REPOSITORY_PATTERN.test(repository))
    fail('"repository" must be "owner/name"');
  if (tag !== null && (typeof tag !== "string" || !TAG_PATTERN.test(tag)))
    fail(
      '"tag" must be null, a development pre-release tag ' +
        '("development-YYYY-MM-DD-<short commit>") or a release tag ("v0.1.0")',
    );
  if (digests !== null) {
    if (typeof digests !== "object" || Array.isArray(digests))
      fail('"sha256" must map a file name to its SHA-256 digest');
    for (const [name, digest] of Object.entries(digests)) {
      if (!FILE_NAME_PATTERN.test(name))
        fail(`"sha256" holds the invalid file name "${name}"`);
      if (!SHA256_PATTERN.test(digest))
        fail(`"sha256" holds no valid SHA-256 digest for "${name}"`);
    }
  }
  // A board that awaits a release stays "Coming soon" until it gets release
  // settings. Digests for its files mean that the pin moved to a release that
  // holds them, so the board must get its settings in the same change.
  for (const board of listBoards().filter((entry) => entry.awaitingRelease)) {
    const names = ["install.json", "update.json", "layout.toml"].map(
      (suffix) => `${board.identifier}-${suffix}`,
    );
    if (names.some((name) => digests?.[name] !== undefined))
      fail(
        `"sha256" holds files of ${board.identifier}, which awaits a release: ` +
          "replace its awaitingRelease with release settings",
      );
  }
  if (tag === null) {
    if (digests !== null && Object.keys(digests).length > 0)
      fail('"sha256" is only needed while a tag is pinned');
  } else {
    const prefix = commitOfTag(tag);
    if (
      typeof value.commit !== "string" ||
      !/^[a-f0-9]{40}$/.test(value.commit) ||
      (prefix && !value.commit.startsWith(prefix))
    )
      fail('"commit" must be a full source commit that matches the tag');
    // While a tag is pinned, the pin fixes the digest of every manifest, so a
    // replaced release asset fails the build instead of passing silently.
    const missing = pinnedFileNames().filter(
      (name) => digests?.[name] === undefined,
    );
    if (missing.length > 0)
      fail(`"sha256" must hold the digest of ${missing.join(", ")}`);
  }
  return {
    repository,
    tag,
    commit: tag ? value.commit : null,
    sha256: digests,
  };
}

/**
 * Parses one manifest: exactly one board, a known protocol, and images with
 * a path and a SHA-256 digest. Returns the board and its file references.
 */
export function parseManifest(name, text) {
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch (error) {
    throw new Error(`${name}: not valid JSON (${error.message})`);
  }
  const boards = manifest?.board;
  if (!Array.isArray(boards) || boards.length !== 1)
    throw new Error(`${name}: expected exactly one board`);
  const [board] = boards;
  if (typeof board.identifier !== "string" || board.identifier === "")
    throw new Error(`${name}: the board has no identifier`);
  if (board.protocol !== "espressif" && board.protocol !== "samba")
    throw new Error(`${name}: unexpected protocol ${board.protocol}`);
  if (board.layout !== undefined && typeof board.layout !== "string")
    throw new Error(`${name}: the layout is not a file name`);
  if (!Array.isArray(board.image) || board.image.length === 0)
    throw new Error(`${name}: the board lists no image`);
  for (const image of board.image) {
    if (typeof image.path !== "string" || !FILE_NAME_PATTERN.test(image.path))
      throw new Error(
        `${name}: image path "${image.path}" is not a plain file name`,
      );
    if (!SHA256_PATTERN.test(image.sha256 ?? ""))
      throw new Error(`${name}: image "${image.path}" has no valid sha256`);
  }
  return board;
}

/**
 * Checks the manifest of one board file set against the files themselves:
 * every referenced file is a file of the set, and every image digest
 * matches the bytes of that file.
 */
export function checkManifest(name, text, files) {
  const board = parseManifest(name, text);
  const referenced = [];
  if (board.layout !== undefined) referenced.push(board.layout);
  for (const image of board.image) {
    referenced.push(image.path);
    const bytes = files.get(image.path);
    if (bytes === undefined)
      throw new Error(
        `${name}: image "${image.path}" is not a file of the release`,
      );
    if (sha256(bytes) !== image.sha256)
      throw new Error(`${name}: image "${image.path}" differs from its sha256`);
  }
  for (const reference of referenced) {
    if (!files.has(reference))
      throw new Error(`${name}: "${reference}" is not a file of the release`);
  }
  return { identifier: board.identifier, name: board.name ?? null };
}

/** Checks the files of every complete board, and returns the boards they hold. */
export function checkBoardFiles(files, { requireAll }) {
  const boards = [];
  for (const board of Object.keys(BOARDS)) {
    const names = boardFileNames(board);
    const missing = names.filter((name) => !files.has(name));
    if (missing.length > 0) {
      if (requireAll)
        throw new Error(`board ${board}: missing ${missing.join(", ")}`);
      continue;
    }
    const identifiers = [];
    for (const variant of ["install", "update"]) {
      const name = manifestFileName(board, variant);
      identifiers.push(
        checkManifest(name, files.get(name).toString("utf8"), files).identifier,
      );
    }
    if (identifiers[0] !== identifiers[1])
      throw new Error(`board ${board}: the manifests name different boards`);
    boards.push(board);
  }
  if (boards.length === 0)
    throw new Error("the release holds no complete board");
  return boards;
}

/** A download failure; only retryable failures are retried. */
class DownloadError extends Error {
  constructor(message, retryable) {
    super(message);
    this.retryable = retryable;
  }
}

/** Rejects a manifest or layout file whose digest differs from the pin. */
function checkPinDigest(name, bytes, pin) {
  const digests = pin.sha256;
  if (!digests) return;
  const expected = digests[name];
  if (expected === undefined)
    throw new Error(
      `${name} has no SHA-256 digest in src/data/board-release.json`,
    );
  if (sha256(bytes) !== expected)
    throw new Error(
      `${name} differs from the digest pinned in src/data/board-release.json`,
    );
}

async function downloadOnce(url, fetchFunction) {
  let response;
  try {
    response = await fetchFunction(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS),
    });
  } catch (error) {
    throw new DownloadError(
      `could not download ${url}: ${error.message}`,
      true,
    );
  }
  if (!response.ok)
    throw new DownloadError(
      `could not download ${url}: HTTP ${response.status}`,
      response.status >= 500,
    );
  // Read the body in chunks, so a file above the size limit is stopped while
  // it streams instead of after the whole response is buffered.
  if (response.body) {
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > MAXIMUM_FILE_BYTES) {
          await reader.cancel();
          throw new DownloadError(
            `${url} is larger than ${MAXIMUM_FILE_BYTES} bytes`,
            false,
          );
        }
        chunks.push(Buffer.from(value));
      }
    } catch (error) {
      if (error instanceof DownloadError) throw error;
      throw new DownloadError(`could not read ${url}: ${error.message}`, true);
    }
    return Buffer.concat(chunks);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > MAXIMUM_FILE_BYTES)
    throw new DownloadError(
      `${url} is larger than ${MAXIMUM_FILE_BYTES} bytes`,
      false,
    );
  return bytes;
}

/** Downloads one file, with a limited retry for transient failures. */
async function download(
  url,
  fetchFunction,
  {
    attempts = DOWNLOAD_ATTEMPTS,
    retryDelayMilliseconds = RETRY_DELAY_MILLISECONDS,
  } = {},
) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await downloadOnce(url, fetchFunction);
    } catch (error) {
      const retryable = error instanceof DownloadError && error.retryable;
      if (!retryable || attempt === attempts) throw error;
      await new Promise((resolve) =>
        setTimeout(resolve, retryDelayMilliseconds),
      );
    }
  }
  throw new Error("unreachable");
}

/**
 * Downloads the manifests of every board of the pinned tag, then every
 * file they reference, and checks each image against the SHA-256 digest
 * of the manifests. The manifests of one board must name one board, and a
 * file must have the same digest in every manifest that references it.
 * Every downloaded manifest and layout file must also match the digest
 * pinned in src/data/board-release.json, so a replaced release asset fails
 * the build.
 */
export async function downloadBoardFiles(
  pin,
  fetchFunction = fetch,
  options = {},
) {
  const base = `https://github.com/${pin.repository}/releases/download/${pin.tag}`;
  const files = new Map();
  const manifests = [];
  for (const board of Object.keys(BOARDS)) {
    const allowed = new Set(boardFileNames(board));
    for (const variant of ["install", "update"]) {
      const name = manifestFileName(board, variant);
      const bytes = await download(`${base}/${name}`, fetchFunction, options);
      checkPinDigest(name, bytes, pin);
      const parsed = parseManifest(name, bytes.toString("utf8"));
      const references = [
        ...(parsed.layout !== undefined ? [parsed.layout] : []),
        ...parsed.image.map((image) => image.path),
      ];
      for (const reference of references) {
        if (!allowed.has(reference))
          throw new Error(
            `${name}: "${reference}" is not a file of the board ${board}`,
          );
      }
      files.set(name, bytes);
      manifests.push({ board, name, parsed });
    }
  }
  const digests = new Map();
  for (const { name, parsed } of manifests) {
    for (const image of parsed.image) {
      const known = digests.get(image.path);
      if (known !== undefined && known !== image.sha256)
        throw new Error(
          `${image.path}: the manifests give different SHA-256 digests`,
        );
      digests.set(image.path, image.sha256);
    }
  }
  for (const [name, expected] of digests) {
    const bytes = await download(`${base}/${name}`, fetchFunction, options);
    if (sha256(bytes) !== expected)
      throw new Error(`${name} differs from its digest in the manifests`);
    files.set(name, bytes);
  }
  for (const { parsed } of manifests) {
    if (parsed.layout !== undefined && !files.has(parsed.layout)) {
      const bytes = await download(
        `${base}/${parsed.layout}`,
        fetchFunction,
        options,
      );
      checkPinDigest(parsed.layout, bytes, pin);
      files.set(parsed.layout, bytes);
    }
  }
  return files;
}

/** Reads the board files of a local directory, such as a Platforms CI artifact. */
export function readBoardDirectory(directory) {
  const files = new Map();
  for (const board of Object.keys(BOARDS)) {
    for (const name of boardFileNames(board)) {
      const file = path.join(directory, name);
      if (fs.existsSync(file)) files.set(name, fs.readFileSync(file));
    }
  }
  return files;
}

/** Replaces the staging directory with the checked files. */
export function writeStaging(destination, files, boards, description) {
  const staging = `${destination}.new`;
  fs.rmSync(staging, { recursive: true, force: true });
  fs.mkdirSync(staging, { recursive: true });
  for (const board of boards)
    for (const name of boardFileNames(board))
      fs.writeFileSync(path.join(staging, name), files.get(name));
  fs.writeFileSync(
    path.join(staging, RELEASE_FILE),
    `${JSON.stringify({ ...description, boards }, null, 2)}\n`,
  );
  fs.rmSync(destination, { recursive: true, force: true });
  fs.renameSync(staging, destination);
}

/** Reads the description of the staged files, or null when nothing is staged. */
export function readStagedRelease(directory = getStagingDirectory()) {
  const file = path.join(directory, RELEASE_FILE);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

/** The description of the staged files of one pinned tag. */
export function describeTag(pin) {
  return {
    repository: pin.repository,
    tag: pin.tag,
    commit: pin.commit,
    development: isDevelopmentTag(pin.tag),
  };
}

export async function stageBoardRelease({
  pinPath = getPinPath(),
  destination = getStagingDirectory(),
  localDirectory = process.env.XILA_BOARD_RELEASE_DIRECTORY,
  fetchFunction = fetch,
} = {}) {
  const pin = parsePin(JSON.parse(fs.readFileSync(pinPath, "utf8")));
  if (localDirectory) {
    const files = readBoardDirectory(localDirectory);
    const boards = checkBoardFiles(files, { requireAll: false });
    writeStaging(destination, files, boards, {
      repository: pin.repository,
      tag: LOCAL_TAG,
      commit: null,
      development: true,
    });
    return { status: "local", boards };
  }
  if (pin.tag === null) {
    fs.rmSync(destination, { recursive: true, force: true });
    return { status: "unpinned", boards: [] };
  }
  const files = await downloadBoardFiles(pin, fetchFunction);
  const boards = checkBoardFiles(files, { requireAll: true });
  writeStaging(destination, files, boards, describeTag(pin));
  return { status: "staged", boards, tag: pin.tag };
}

async function main() {
  const result = await stageBoardRelease();
  if (result.status === "unpinned")
    console.log(
      "No board release is pinned: the page shows the command line only.",
    );
  else if (result.status === "local")
    console.log(
      `Staged the board files of XILA_BOARD_RELEASE_DIRECTORY (${result.boards.join(", ")}).`,
    );
  else
    console.log(
      `Staged the board files of ${result.tag} (${result.boards.join(", ")}).`,
    );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  try {
    await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
