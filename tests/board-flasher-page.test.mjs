import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { BOARDS } from "../scripts/board-release.mjs";
import { CHIPS, listBoards } from "../scripts/board-targets.mjs";
import { releaseFixture } from "./helpers/board-release-fixture.mjs";
import { createDirectory } from "./helpers/rustdoc-fixture.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PAGE = path.join(ROOT, "dist", "board-flasher", "index.html");
const GUIDE = path.join(
  ROOT,
  "dist",
  "how-to",
  "install-on-a-board",
  "index.html",
);
const ASTRO = path.join(ROOT, "node_modules", "astro", "bin", "astro.mjs");
const FLASHER_SCRIPT = /<script[^>]*src="[^"]*BoardFlasher\.astro[^"]*\.js"/;

/**
 * Runs the board staging and the production build, like `npm run docs:build`,
 * and returns the HTML of the board flasher page.
 */
function buildPage(environment = {}) {
  const env = { ...process.env, ...environment };
  if (!("XILA_BOARD_RELEASE_DIRECTORY" in environment))
    delete env.XILA_BOARD_RELEASE_DIRECTORY;
  if (!("XILA_BOARD_RELEASE_PIN" in environment))
    delete env.XILA_BOARD_RELEASE_PIN;
  const staging = spawnSync(process.execPath, ["scripts/board-release.mjs"], {
    cwd: ROOT,
    encoding: "utf8",
    env,
  });
  assert.equal(staging.status, 0, staging.stderr);
  const build = spawnSync(process.execPath, [ASTRO, "build"], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  assert.equal(build.status, 0, build.stdout + build.stderr);
  return fs.readFileSync(PAGE, "utf8");
}

/** The values of the target radio buttons, in page order. */
const targetsOf = (html) =>
  [
    ...html.matchAll(
      /<input type="radio" name="flasher-target" value="([^"]+)"/g,
    ),
  ].map((match) => match[1]);

test("the built page shows the target tree, the actions and the caution", (t) => {
  const artifact = createDirectory(t, "xila-flasher-artifact-");
  for (const [name, bytes] of releaseFixture())
    fs.writeFileSync(path.join(artifact, name), bytes);
  const html = buildPage({ XILA_BOARD_RELEASE_DIRECTORY: artifact });
  assert.match(html, /data-board-flasher/);
  // Board files are staged, so the flasher script is emitted.
  assert.match(html, FLASHER_SCRIPT);

  // Every target is in the tree, in the order of the target list, and each
  // chip shows its Rust target.
  assert.deepEqual(
    targetsOf(html),
    listBoards().map((board) => board.identifier),
  );
  for (const chip of CHIPS)
    assert.ok(html.includes(`>${chip.rustTarget}</code>`), chip.identifier);
  assert.match(html, /value="wt32-sc01"[^>]*checked/);
  // The boards without release files stay in the tree, without actions.
  assert.equal([...html.matchAll(/Not in this release/g)].length, 4);
  const actions = [
    ...html.matchAll(/data-target="([^"]+)" data-board-flasher/g),
  ].map((match) => match[1]);
  assert.deepEqual(actions.sort(), Object.keys(BOARDS).sort());

  // The caution comes before the Install slot, and each option section is
  // labelled by its own heading.
  const caution = html.indexOf("Install permanently deletes");
  const slot = html.indexOf("data-manifest");
  assert.ok(caution > 0, "the caution is rendered");
  assert.ok(slot > caution, "the caution comes before the Install slot");
  const labels = [
    ...html.matchAll(
      /<section class="flasher-option"[^>]*data-variant="[a-z]+"[^>]*aria-labelledby="([^"]+)"/g,
    ),
  ].map((match) => match[1]);
  assert.equal(labels.length, 6);
  for (const id of labels) assert.ok(html.includes(`id="${id}"`), id);
  // The Nano second-port note is in the panel of the Nano.
  assert.match(html, /data-target="nano-33-ble"[\s\S]*?second USB device/);

  const guide = fs.readFileSync(GUIDE, "utf8");
  assert.match(guide, /id="flash-from-the-browser"/);
  assert.match(guide, /href="\/board-flasher\/">board flasher<\/a>/);
  assert.doesNotMatch(guide, /data-board-flasher/);
  assert.doesNotMatch(guide, FLASHER_SCRIPT);
});

test("without a pinned tag the built page shows the tree without actions", (t) => {
  const directory = createDirectory(t, "xila-flasher-pin-");
  const pin = path.join(directory, "board-release.json");
  fs.writeFileSync(
    pin,
    JSON.stringify({ repository: "xila-project/platforms", tag: null }),
  );
  const html = buildPage({ XILA_BOARD_RELEASE_PIN: pin });
  assert.equal(targetsOf(html).length, listBoards().length);
  assert.equal(
    [...html.matchAll(/Not in this release/g)].length,
    listBoards().length,
  );
  assert.doesNotMatch(html, /data-manifest=/);
  assert.doesNotMatch(html, FLASHER_SCRIPT);
  assert.doesNotMatch(html, /<script[^>]*src="[^"]*nanoflash/);
});
