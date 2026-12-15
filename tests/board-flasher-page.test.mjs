import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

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

test("the built page puts the caution before the Install slot", (t) => {
  const artifact = createDirectory(t, "xila-flasher-artifact-");
  for (const [name, bytes] of releaseFixture())
    fs.writeFileSync(path.join(artifact, name), bytes);
  const html = buildPage({ XILA_BOARD_RELEASE_DIRECTORY: artifact });
  assert.match(html, /data-board-flasher/);
  // Board files are staged, so the flasher script is emitted.
  assert.match(html, /<script[^>]*src="[^"]*BoardFlasher[^"]*\.js"/);
  const caution = html.indexOf("Install permanently deletes");
  const slot = html.indexOf("data-manifest");
  assert.ok(caution > 0, "the caution is rendered");
  assert.ok(slot > caution, "the caution comes before the Install slot");
  // Each option section is labelled by its own heading.
  const labels = [
    ...html.matchAll(
      /<section class="flasher-option" data-variant="[a-z]+" aria-labelledby="([^"]+)"/g,
    ),
  ].map((match) => match[1]);
  assert.equal(labels.length, 6);
  for (const id of labels)
    assert.ok(html.includes(`<h3 class="flasher-title" id="${id}"`), id);
  // The Nano second-port note comes before the flasher button.
  const note = html.indexOf("second USB device");
  assert.ok(note > 0, "the Nano second-port note is rendered");
  assert.ok(note < html.indexOf("data-board-flasher"));

  const guide = fs.readFileSync(GUIDE, "utf8");
  assert.match(guide, /id="flash-from-the-browser"/);
  assert.match(guide, /href="\/board-flasher\/">board flasher<\/a>/);
  assert.doesNotMatch(
    guide,
    /data-board-flasher|<script[^>]*src="[^"]*BoardFlasher[^"]*\.js"/,
  );
});

test("without a pinned tag the built page shows the note and no flasher script", (t) => {
  const directory = createDirectory(t, "xila-flasher-pin-");
  const pin = path.join(directory, "board-release.json");
  fs.writeFileSync(
    pin,
    JSON.stringify({ repository: "xila-project/platforms", tag: null }),
  );
  const html = buildPage({ XILA_BOARD_RELEASE_PIN: pin });
  assert.match(html, /has no board files/);
  assert.ok(
    !/<script[^>]*src="[^"]*BoardFlasher[^"]*\.js"/.test(html),
    "no flasher script is emitted",
  );
  assert.ok(
    !/<script[^>]*src="[^"]*nanoflash[^"]*\.js"/.test(html),
    "no nanoflash script is emitted",
  );
  assert.ok(
    !html.includes("<nanoflash-button"),
    "no flasher button is rendered",
  );
});
