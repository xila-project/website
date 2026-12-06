import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Copies the board files of one pinned Platforms release into public/boards/,
// so that the flasher on the "Install Xila on a board" page reads them from
// the same origin as the page. The browser cannot read a GitHub release
// download: the download redirects to another host and neither response sends
// `Access-Control-Allow-Origin`.
//
// The pin is src/data/board-release.json. Without a pinned tag, the script
// removes the staged files and the page shows the command-line steps only.

export const BOARDS = {
  "nano-33-ble": { name: "Arduino Nano 33 BLE", bootloader: false },
  "wt32-sc01": { name: "WT32-SC01", bootloader: true },
  "wt32-sc01-plus": { name: "WT32-SC01 Plus", bootloader: true },
};

export const RELEASE_FILE = "release.json";
export const CHECKSUMS_FILE = "SHA256SUMS";
export const LOCAL_TAG = "local";

const REPOSITORY_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const TAG_PATTERN = /^v\d+\.\d+\.\d+$/;
const SHA256_PATTERN = /^[0-9a-f]{64}$/;
const FILE_NAME_PATTERN = /^[a-z0-9][a-z0-9.-]*$/;
const REQUEST_TIMEOUT_MILLISECONDS = 120_000;
// The largest published image, the storage image of the WT32-SC01 Plus, is
// 12 MiB. A file above this limit is not a board image.
const MAXIMUM_FILE_BYTES = 32 * 1024 * 1024;

export function getPinPath(root = process.cwd()) {
  return path.join(root, "src", "data", "board-release.json");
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

export function sha256(bytes) {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

/** Reads the pin: a repository, and a tag with the digest of its SHA256SUMS. */
export function parsePin(value) {
  const fail = (reason) => {
    throw new Error(`src/data/board-release.json: ${reason}`);
  };
  if (value === null || typeof value !== "object" || Array.isArray(value))
    fail("expected an object");
  const { repository, tag = null, checksums_sha256: checksums = null } = value;
  if (typeof repository !== "string" || !REPOSITORY_PATTERN.test(repository))
    fail('"repository" must be "owner/name"');
  if (tag === null) {
    if (checksums !== null) fail('"checksums_sha256" needs a "tag"');
    return { repository, tag: null, checksums: null };
  }
  if (typeof tag !== "string" || !TAG_PATTERN.test(tag))
    fail('"tag" must be null or look like "v0.1.0"');
  if (typeof checksums !== "string" || !SHA256_PATTERN.test(checksums))
    fail(
      '"checksums_sha256" must be the SHA-256 digest of the SHA256SUMS file',
    );
  return { repository, tag, checksums };
}

/** Reads a SHA256SUMS file: `<digest>  <name>` lines, as `sha256sum` prints them. */
export function parseChecksums(text) {
  const checksums = new Map();
  for (const line of text.split("\n")) {
    if (line === "") continue;
    const match = /^([0-9a-f]{64}) [ *]([^/\\\s]+)$/.exec(line);
    if (!match) throw new Error(`${CHECKSUMS_FILE}: invalid line "${line}"`);
    if (checksums.has(match[2]))
      throw new Error(`${CHECKSUMS_FILE}: "${match[2]}" appears twice`);
    checksums.set(match[2], match[1]);
  }
  return checksums;
}

/**
 * Checks the manifest of one board file set against the files themselves: it
 * names exactly one board, every image path is a file of the set, and every
 * digest matches the bytes of that file.
 */
export function checkManifest(name, text, files) {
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
  const referenced = [];
  if (board.layout !== undefined) referenced.push(board.layout);
  if (!Array.isArray(board.image) || board.image.length === 0)
    throw new Error(`${name}: the board lists no image`);
  for (const image of board.image) {
    if (!SHA256_PATTERN.test(image.sha256 ?? ""))
      throw new Error(`${name}: image "${image.path}" has no valid sha256`);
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
    if (typeof reference !== "string" || !FILE_NAME_PATTERN.test(reference))
      throw new Error(`${name}: "${reference}" is not a plain file name`);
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

async function download(url, fetchFunction) {
  let response;
  try {
    response = await fetchFunction(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS),
    });
  } catch (error) {
    throw new Error(`could not download ${url}: ${error.message}`);
  }
  if (!response.ok)
    throw new Error(`could not download ${url}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > MAXIMUM_FILE_BYTES)
    throw new Error(`${url} is larger than ${MAXIMUM_FILE_BYTES} bytes`);
  return bytes;
}

/** Downloads the board files of the pinned release and checks them. */
export async function downloadBoardFiles(pin, fetchFunction = fetch) {
  const base = `https://github.com/${pin.repository}/releases/download/${pin.tag}`;
  const checksumBytes = await download(
    `${base}/${CHECKSUMS_FILE}`,
    fetchFunction,
  );
  if (sha256(checksumBytes) !== pin.checksums)
    throw new Error(
      `${CHECKSUMS_FILE} of ${pin.repository} ${pin.tag} differs from the digest in src/data/board-release.json`,
    );
  const checksums = parseChecksums(checksumBytes.toString("utf8"));
  const files = new Map();
  for (const board of Object.keys(BOARDS)) {
    for (const name of boardFileNames(board)) {
      const expected = checksums.get(name);
      if (expected === undefined)
        throw new Error(`${CHECKSUMS_FILE} does not list ${name}`);
      const bytes = await download(`${base}/${name}`, fetchFunction);
      if (sha256(bytes) !== expected)
        throw new Error(`${name} differs from its digest in ${CHECKSUMS_FILE}`);
      files.set(name, bytes);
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
    });
    return { status: "local", boards };
  }
  if (pin.tag === null) {
    fs.rmSync(destination, { recursive: true, force: true });
    return { status: "unpinned", boards: [] };
  }
  const files = await downloadBoardFiles(pin, fetchFunction);
  const boards = checkBoardFiles(files, { requireAll: true });
  writeStaging(destination, files, boards, {
    repository: pin.repository,
    tag: pin.tag,
  });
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
