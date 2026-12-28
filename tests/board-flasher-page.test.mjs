import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";
import { toString } from "hast-util-to-string";

import { applicationLimit } from "../src/data/hardware.ts";
import { BOARDS } from "../scripts/board-release.mjs";
import { CHIPS, findBoard, listBoards } from "../scripts/board-targets.mjs";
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
const HARDWARE = path.join(
  ROOT,
  "dist",
  "reference",
  "supported-hardware",
  "index.html",
);
const BUILD_STEPS = "/how-to/install-on-a-board/#before-you-build-the-firmware";
const ASTRO = path.join(ROOT, "node_modules", "astro", "bin", "astro.mjs");
const FLASHER_SCRIPT = /<script[^>]*src="[^"]*FlasherDevice\.astro[^"]*\.js"/;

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

/** The boards that the flasher lists (Platforms decision 0114). */
function flasherBoards() {
  return listBoards().filter((board) => board.flasher !== false);
}

test("the built page shows the board picker, the actions and the caution", (t) => {
  const artifact = createDirectory(t, "xila-flasher-artifact-");
  for (const [name, bytes] of releaseFixture())
    fs.writeFileSync(path.join(artifact, name), bytes);
  const html = buildPage({ XILA_BOARD_RELEASE_DIRECTORY: artifact });
  // Board files are staged, so the connected board, the log and the flasher
  // script are emitted. The nanoflash modules load only at the first action,
  // so no tag of the page names them.
  assert.match(html, /data-flasher-device=/);
  assert.match(html, /<div role="log"[^>]*>\s*<ol data-log/);
  assert.match(html, /<progress[^>]*aria-label="Flash progress"/);
  // Install asks for a confirmation in the page before it erases a board.
  assert.match(html, /data-confirm hidden/);
  // The text for a browser without Web Serial is above the picker. "Connect a
  // board" follows the USB requirement. The port and the chip come after it,
  // hidden until the page finds them.
  const order = [
    'class="connection-missing"',
    "data-picker",
    "data-status",
    'class="connection-help"',
    "data-connect",
    "data-port",
    "data-detected",
  ].map((marker) => html.indexOf(marker));
  assert.ok(order[0] > 0, "the text without Web Serial is rendered");
  assert.deepEqual(
    order,
    [...order].sort((left, right) => left - right),
  );
  assert.match(html, /<dl[^>]*data-facts[^>]*hidden/);
  assert.match(html, />\s*Erase and install\s*</);
  assert.match(html, FLASHER_SCRIPT);
  assert.doesNotMatch(html, /<script[^>]*src="[^"]*nanoflash/);
  assert.doesNotMatch(html, /\.wasm"/);
  // The script reads the manifests and the USB devices of each board with
  // files from the data of the connected board.
  const data = JSON.parse(
    html
      .match(/data-flasher-device="([^"]+)"/)[1]
      .replaceAll("&quot;", '"')
      .replaceAll("&#34;", '"'),
  );
  assert.deepEqual(Object.keys(data.boards).sort(), Object.keys(BOARDS).sort());
  for (const board of Object.keys(BOARDS)) {
    assert.match(
      data.boards[board].install,
      new RegExp(`${board}-install\\.json$`),
    );
    assert.match(
      data.boards[board].update,
      new RegExp(`${board}-update\\.json$`),
    );
    assert.ok(Array.isArray(data.devices[board]), board);
  }

  // Every target of the flasher is in the tree, in the order of the target
  // list, and each chip shows its Rust target.
  assert.deepEqual(
    targetsOf(html),
    flasherBoards().map((board) => board.identifier),
  );
  for (const chip of CHIPS)
    assert.ok(html.includes(`>${chip.rustTarget}</code>`), chip.identifier);
  assert.match(html, /value="wt32-sc01-plus"[^>]*checked/);
  // The boards without release files stay in the picker, tagged Coming soon
  // and disabled, without a panel.
  assert.equal(
    [...html.matchAll(/flasher-unavailable[^>]*>Coming soon</g)].length,
    flasherBoards().length - Object.keys(BOARDS).length,
  );
  assert.equal(
    [
      ...html.matchAll(
        /<input type="radio" name="flasher-target"[^>]*disabled/g,
      ),
    ].length,
    flasherBoards().length - Object.keys(BOARDS).length,
  );
  assert.equal(
    [...html.matchAll(/<section class="flasher-target"/g)].length,
    Object.keys(BOARDS).length,
  );
  // The server markup is a plain list. The picker script sets the roles.
  assert.doesNotMatch(html, /role="(combobox|listbox|option)"/);
  assert.match(html, /<input id="flasher-picker-input" type="text" hidden/);
  // The notice for no JavaScript is above the list and links the build steps.
  assert.match(
    html,
    /needs JavaScript[\s\S]{0,300}#before-you-build-the-firmware[\s\S]*data-picker/,
  );
  // The build inlines a small script and emits a larger one as a file.
  const picker = html.match(
    /<script[^>]*src="\/(_astro\/BoardPicker\.astro[^"]*\.js)"/,
  );
  const pickerScript = picker
    ? fs.readFileSync(path.join(ROOT, "dist", picker[1]), "utf8")
    : html;
  for (const role of ["combobox", "listbox", "option"])
    assert.match(pickerScript, new RegExp("role:[\"'`]" + role + "[\"'`]"));
  assert.match(pickerScript, /["'`]No exact match\. Nearest board:["'`]/);
  // Only the panels of the boards with files have the two actions.
  const panels = html.split(/(?=<section class="flasher-target")/).slice(1);
  const actions = panels
    .filter((panel) => panel.includes('data-action="install"'))
    .map((panel) => panel.match(/data-target="([^"]+)"/)[1]);
  assert.deepEqual(actions.sort(), Object.keys(BOARDS).sort());
  assert.equal(
    [...html.matchAll(/data-action="update"/g)].length,
    actions.length,
  );

  assert.equal(
    html.match(/flasher-available[^>]*>Flash now</g)?.length,
    actions.length,
  );
  for (const panel of panels) {
    const board = panel.match(/data-target="([^"]+)"/)[1];
    assert.match(panel, /Local build/);
    assert.ok(panel.includes(`content of ${board}-layout.toml`));

    const recoveryId = `flasher-target-${board}-recovery`;
    const recoveryLink = panel.indexOf(`href="#${recoveryId}"`);
    assert.ok(recoveryLink > panel.indexOf('data-action="update"'), board);
    const recovery = panel.match(
      new RegExp(
        `<section class="flasher-recovery" aria-labelledby="${recoveryId}"[^>]*>([\\s\\S]*?)</section>`,
      ),
    );
    assert.ok(recovery, board);
    assert.ok(recovery[1].includes(`id="${recoveryId}"`), board);
    assert.match(recovery[1], />If something goes wrong</);
    assert.match(recovery[1], /No port appears/);
    assert.match(
      recovery[1],
      /The screen stays black or the board does not start after an update/,
    );
    assert.equal(
      recovery[1].includes("#xila-does-not-start-after-an-update"),
      ["wt32-sc01", "wt32-sc01-plus", "esp32-generic"].includes(board),
      board,
    );

    const { generic } = findBoard(board);
    assert.ok(
      panel.includes(
        generic
          ? "#install-on-a-generic-development-board"
          : `#build-the-firmware-${board}`,
      ),
    );
    assert.ok(
      panel.includes(
        generic
          ? "#troubleshooting-generic"
          : board === "nano-33-ble"
            ? `#recover-the-board-${board}`
            : `#troubleshooting-${board}`,
      ),
    );
    // A generic board needs its UART port.
    assert.equal(panel.includes("UART port"), Boolean(generic), board);
    // No board has run the image of a generic board or of the Nano.
    assert.equal(
      panel.includes("Nobody has run this image on a real board yet."),
      Boolean(generic) || board === "nano-33-ble",
      board,
    );
    // The limits of the image come before its Install button.
    const limit = applicationLimit(board);
    if (limit)
      assert.ok(
        panel.indexOf(limit) > 0 &&
          panel.indexOf(limit) < panel.indexOf('data-action="install"'),
        board,
      );
    assert.equal(
      panel.includes("Offline package install"),
      limit === undefined,
      board,
    );
    assert.equal(
      panel.includes("a storage image without applications"),
      Boolean(generic),
      board,
    );
    // Every board has a new storage format in this release, so every panel
    // asks for Install before its buttons (decision record 0015).
    const warning = panel.indexOf("A board with an older build needs Install");
    assert.ok(
      warning > 0 && warning < panel.indexOf('data-action="install"'),
      board,
    );
    // Update firmware is not safe on a board with an older build. On the Nano
    // it starts and deletes the files.
    const update = panel.slice(
      panel.indexOf('data-variant="update"'),
      panel.indexOf('data-action="update"'),
    );
    assert.match(update, /partition layout or the storage format/, board);
    assert.equal(
      update.includes("also deletes the accounts and files"),
      board === "nano-33-ble",
      board,
    );
    // The staying choice, and no method that no board test proved.
    assert.match(panel, /keep the older build/, board);
    // The layout change of the Plus is named before its Install button.
    assert.equal(
      panel.includes("Partition layout revision 2"),
      board === "wt32-sc01-plus",
      board,
    );
    if (board === "wt32-sc01-plus")
      assert.ok(
        panel.indexOf("Partition layout revision 2") <
          panel.indexOf('data-action="install"'),
      );
    assert.ok(
      panel.indexOf("Partition layout") <
        panel.indexOf('data-action="install"'),
    );
  }

  // The caution comes before the Install button, and each option section is
  // labelled by its own heading.
  const caution = html.indexOf("Install permanently deletes");
  const install = html.indexOf('data-action="install"');
  assert.ok(caution > 0, "the caution is rendered");
  assert.ok(install > caution, "the caution comes before the Install button");
  const labels = [
    ...html.matchAll(
      /<section class="flasher-option"[^>]*data-variant="[a-z]+"[^>]*aria-labelledby="([^"]+)"/g,
    ),
  ].map((match) => match[1]);
  assert.equal(labels.length, 2 * Object.keys(BOARDS).length);
  for (const id of labels) assert.ok(html.includes(`id="${id}"`), id);
  // The Nano second-port note is in the panel of the Nano.
  assert.match(html, /data-target="nano-33-ble"[\s\S]*?second USB device/);

  const guide = fs.readFileSync(GUIDE, "utf8");
  assert.match(guide, /id="flash-from-the-browser"/);
  assert.match(guide, /href="\/board-flasher\/">board flasher<\/a>/);
  assert.doesNotMatch(guide, /data-flasher-device/);
  assert.doesNotMatch(guide, FLASHER_SCRIPT);

  // The hardware page links the flasher for each board with files.
  const hardware = fs.readFileSync(HARDWARE, "utf8");
  for (const board of Object.keys(BOARDS))
    assert.ok(hardware.includes(`href="/board-flasher/#${board}"`), board);
  assert.doesNotMatch(hardware, /ready to flash/);
});

test("without a pinned tag the built page shows the picker without actions", (t) => {
  const directory = createDirectory(t, "xila-flasher-pin-");
  const pin = path.join(directory, "board-release.json");
  fs.writeFileSync(
    pin,
    JSON.stringify({ repository: "xila-project/platforms", tag: null }),
  );
  const html = buildPage({ XILA_BOARD_RELEASE_PIN: pin });
  assert.equal(targetsOf(html).length, flasherBoards().length);
  assert.equal(
    [...html.matchAll(/flasher-unavailable[^>]*>Coming soon</g)].length,
    flasherBoards().length,
  );
  // Without a release the note keeps a route to the build steps.
  assert.match(
    html,
    /class="picker-note"[\s\S]*?href="\/how-to\/install-on-a-board\/#before-you-build-the-firmware"/,
  );
  assert.doesNotMatch(html, /data-action=/);
  assert.doesNotMatch(html, /data-flasher-device=/);
  assert.doesNotMatch(html, FLASHER_SCRIPT);
  assert.doesNotMatch(html, /<script[^>]*src="[^"]*nanoflash/);

  // The hardware page offers no flashing and links no missing file: each
  // board links the build steps and names its build task. The ESP32-P4X
  // links the section of the Platforms board guide, which the guide of this
  // site does not cover.
  const hardware = fs.readFileSync(HARDWARE, "utf8");
  assert.doesNotMatch(hardware, /href="[^"]*undefined[^"]*"/);
  const overview = fromHtml(hardware);
  for (const link of selectAll(".board-directory a", overview))
    assert.doesNotMatch(link.properties.href ?? "", /^\/board-flasher\/#/);
  const withSiteSteps = listBoards().filter((board) => !board.buildSteps);
  assert.equal(
    [...hardware.matchAll(new RegExp(`href="${BUILD_STEPS}"`, "g"))].length,
    withSiteSteps.length,
  );
  for (const board of listBoards().filter((entry) => entry.buildSteps))
    assert.ok(
      hardware.includes(
        `href="https://github.com/xila-project/platforms/blob/main/${board.buildSteps}"`,
      ),
      board.identifier,
    );
  for (const { identifier } of listBoards()) {
    const command = select(
      `#board-${identifier} .hardware-evidence code`,
      overview,
    );
    assert.equal(toString(command), `mise run build:${identifier}`, identifier);
  }
  assert.equal(
    [...hardware.matchAll(/Browser flashing coming soon/g)].length,
    flasherBoards().length,
  );
});
