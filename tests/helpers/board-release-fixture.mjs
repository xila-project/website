import crypto from "node:crypto";

import { BOARDS, boardFileNames } from "../../scripts/board-release.mjs";

export const digest = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");

/** The files of one board, with manifests in the format of Platforms. */
export function boardFixture(board) {
  const files = new Map();
  for (const name of boardFileNames(board))
    files.set(name, Buffer.from(`content of ${name}`));
  const protocol = board === "nano-33-ble" ? "samba" : "espressif";
  const manifest = (images) => ({
    board: [
      {
        identifier: board,
        name: BOARDS[board].name,
        protocol,
        layout: `${board}-layout.toml`,
        image: images.map(([partition, name]) => ({
          partition,
          path: name,
          sha256: digest(files.get(name)),
        })),
      },
    ],
  });
  const installImages = [
    ...(BOARDS[board].bootloader
      ? [["bootloader", `${board}-bootloader.bin`]]
      : []),
    ["firmware", `${board}.bin`],
    ["storage", `${board}-storage.img`],
  ];
  files.set(
    `${board}-install.json`,
    Buffer.from(JSON.stringify(manifest(installImages))),
  );
  files.set(
    `${board}-update.json`,
    Buffer.from(JSON.stringify(manifest([["firmware", `${board}.bin`]]))),
  );
  return files;
}

/** The files of every board of a release. */
export function releaseFixture(boards = Object.keys(BOARDS)) {
  const files = new Map();
  for (const board of boards)
    for (const [name, bytes] of boardFixture(board)) files.set(name, bytes);
  return files;
}

/** The SHA256SUMS text of a set of files. */
export function checksumsText(files) {
  return [...files]
    .map(([name, bytes]) => `${digest(bytes)}  ${name}\n`)
    .join("");
}
