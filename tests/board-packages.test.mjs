import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

import { BoardConsole } from "../scripts/board-console.mjs";
import { CHUNK_SIZE } from "../scripts/console-protocol.mjs";
import {
  downloadArchive,
  installPackage,
  removePackage,
} from "../scripts/board-packages.mjs";
import { fakeBoard } from "./helpers/fake-board.mjs";

const ENTRY = { name: "dev.xila.clock", version: "0.2.0" };
const bytes = Uint8Array.from({ length: 1000 }, (_, index) => index % 251);
const digest = new Uint8Array(createHash("sha256").update(bytes).digest());

async function session(options, userName = "tester", password = "secret") {
  const board = fakeBoard(options);
  const host = new BoardConsole(board.transport, {
    timeouts: { probe: 50, prompt: 500, boot: 500, program: 500, settle: 20 },
  });
  await host.logIn(userName, password);
  return { board, host };
}

// Released firmware speaks version 2. Version 3 adds the mode to `writeBegin`,
// and the page leaves the selection to the board.
for (const [version, tail] of [
  [2, []],
  [3, [0xff, 0xff]],
]) {
  test(`installs on a board with protocol version ${version}`, async () => {
    const { board, host } = await session({ version });
    await host.startTransfer("secret");
    assert.equal(
      await installPackage(host, ENTRY, { bytes, digest }),
      "Installed dev.xila.clock 0.2.0.",
    );
    assert.deepEqual(board.writeBeginTails, [tail]);
    await host.endTransfer();
  });
}

test("names the older side of another protocol version", async () => {
  for (const [version, advice] of [
    [1, "The system of the board is older. Update the system of the board."],
    [4, "This page is older. Reload the page."],
  ]) {
    const { host } = await session({ loggedInAs: "tester", version });
    await assert.rejects(
      host.startTransfer("secret"),
      new Error(
        `The board uses version ${version} of the console protocol and this page uses versions 2 and 3. ${advice}`,
      ),
    );
  }
});

test("logs in, sends the archive, installs it and logs out", async () => {
  const { board, host } = await session();
  await host.startTransfer("secret");
  const message = await installPackage(host, ENTRY, { bytes, digest });
  await host.endTransfer();
  await host.logOut();

  assert.equal(message, "Installed dev.xila.clock 0.2.0.");
  assert.deepEqual(board.chunkSizes, [176, 176, 176, 176, 176, 120]);
  assert.equal(board.uploads.size, 0, "the archive is removed");
  assert.equal(board.commands[0], "sudo transfer serve");
  assert.match(board.commands[2], /^package install \/temporary\/dev\.xila/);
  assert.equal(board.commands.at(-1), "exit");
  assert.equal(board.state, "userName");
});

test("upgrades an installed package and keeps an open session", async () => {
  const { board, host } = await session({
    loggedInAs: "tester",
    installed: { "dev.xila.clock": "0.1.0" },
  });
  await host.startTransfer("secret");
  const message = await installPackage(host, ENTRY, { bytes, digest });
  assert.equal(message, "Updated dev.xila.clock from 0.1.0 to 0.2.0.");
  assert.equal(
    await installPackage(host, ENTRY, { bytes, digest }),
    "dev.xila.clock 0.2.0 is already installed.",
  );
  assert.equal(
    await removePackage(host, ENTRY.name),
    "Removed dev.xila.clock. The board keeps its user data.",
  );
  await host.endTransfer();
  await host.logOut();
  assert.equal(board.state, "shell");
});

test("treats a listed package without a version as installed", async () => {
  const { board, host } = await session({
    loggedInAs: "tester",
    installed: { "dev.xila.clock": null },
  });
  await host.startTransfer("secret");
  assert.equal(
    await installPackage(host, ENTRY, { bytes, digest }),
    "Updated dev.xila.clock to 0.2.0.",
  );
  assert.match(
    board.commands.at(-1),
    /^package upgrade \/temporary\/dev\.xila/,
  );
  board.installed["dev.xila.clock"] = null;
  assert.equal(
    await removePackage(host, ENTRY.name),
    "Removed dev.xila.clock. The board keeps its user data.",
  );
  await host.endTransfer();
});

test("refuses a package identifier that is not valid", async () => {
  const { host } = await session({ loggedInAs: "tester" });
  await assert.rejects(
    removePackage(host, "../applications"),
    /not a valid package identifier/,
  );
});

test("leaves the session of another user", async () => {
  const { board } = await session({ loggedInAs: "other" });
  assert.equal(board.userName, "tester");
  assert.equal(board.commands[1], "exit");
});

test("reports a refused password", async () => {
  await assert.rejects(
    session({}, "tester", "wrong"),
    /refused the user name or the password\. The board answered: Authentication failed: Invalid password/,
  );
});

test("logs in after keys sent while the board starts", async () => {
  // The probe and Control+C reach the board after its first prompt. Each one
  // makes it ask again, so the page must answer the last prompt only.
  const { board } = await session({ bootTime: 80 });
  assert.equal(board.state, "shell");
  assert.equal(board.userName, "tester");
});

test("enables a disabled transfer only on request", async () => {
  const { board, host } = await session({ transferEnabled: false });
  await assert.rejects(host.startTransfer("secret"), { code: "disabled" });
  assert.equal(board.transferEnabled, false);
  await host.enableTransfer("secret", true);
  await host.startTransfer("secret");
});

test("refuses a board that accepts less data than one chunk", async () => {
  const { host } = await session({
    loggedInAs: "tester",
    maximumData: CHUNK_SIZE - 1,
  });
  await assert.rejects(
    host.startTransfer("secret"),
    new Error(
      `This board accepts at most ${CHUNK_SIZE - 1} bytes per data frame, but this page sends ${CHUNK_SIZE}. Update the system of the board to a newer version.`,
    ),
  );
  const { host: bigEnough } = await session({
    loggedInAs: "tester",
    maximumData: CHUNK_SIZE,
  });
  await bigEnough.startTransfer("secret");
});

test("rejects an archive that does not match its registry entry", async () => {
  const archive = {
    url: "https://example.org/a.xpk",
    size: bytes.length,
    sha256: Buffer.from(digest).toString("hex"),
  };
  const respond = async () => new Response(bytes);
  assert.deepEqual((await downloadArchive({ archive }, respond)).bytes, bytes);
  await assert.rejects(
    downloadArchive(
      { archive: { ...archive, sha256: "0".repeat(64) } },
      respond,
    ),
    /does not match/,
  );
});
