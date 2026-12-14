// Install, update and remove a package on a board through its console. The
// board verifies the archive against the signed registry. This module only
// moves the archive and runs the `package` program.

import { BoardError } from "./board-console.mjs";

const hexadecimal = (bytes) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

/** Download the archive of a registry entry and check its size and digest. */
export async function downloadArchive(entry, fetchArchive = fetch) {
  const response = await fetchArchive(entry.archive.url);
  if (!response.ok) {
    throw new Error(`Cannot download the archive: HTTP ${response.status}.`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  if (
    bytes.length !== entry.archive.size ||
    hexadecimal(digest) !== entry.archive.sha256
  ) {
    throw new Error("The archive does not match its registry entry.");
  }
  return { bytes, digest };
}

async function runPackage(board, programArguments) {
  const lines = [];
  const forward = board.onOutput;
  board.onOutput = (line) => {
    lines.push(line);
    forward(line);
  };
  try {
    const status = await board.run("package", programArguments);
    if (status !== 0) {
      throw new BoardError(
        lines.findLast((line) => line.startsWith("package: ")) ??
          `package ${programArguments[0]} failed with status ${status}.`,
      );
    }
    return lines;
  } finally {
    board.onOutput = forward;
  }
}

export async function installedVersion(board, name) {
  const lines = await runPackage(board, ["list"]);
  return lines.map((line) => line.split("\t")).find(([id]) => id === name)?.[1];
}

/** Install `entry`, or upgrade the installed version to it. */
export async function installPackage(board, entry, archive, onProgress) {
  const installed = await installedVersion(board, entry.name);
  if (installed === entry.version) {
    return `${entry.name} ${entry.version} is already installed.`;
  }
  // `/temporary` is cleared at each start. The random part avoids the file of
  // an upload that a disconnection interrupted.
  const suffix = crypto.randomUUID().slice(0, 8);
  const path = `/temporary/${entry.name}-${suffix}.xpk`;
  await board.writeFile(path, archive.bytes, archive.digest, onProgress);
  try {
    await runPackage(board, [installed ? "upgrade" : "install", path]);
  } finally {
    await board.request({ type: "remove", path });
  }
  return installed
    ? `Updated ${entry.name} from ${installed} to ${entry.version}.`
    : `Installed ${entry.name} ${entry.version}.`;
}

export async function removePackage(board, name) {
  if (!(await installedVersion(board, name))) {
    return `${name} is not installed.`;
  }
  await runPackage(board, ["remove", name]);
  return `Removed ${name}. The board keeps its user data.`;
}
