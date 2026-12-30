import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { findBoard, listBoards } from "../scripts/board-targets.mjs";
import {
  BOARD_EXPOSURE,
  GROUPS,
  REVISIONS,
} from "../src/data/network-exposure.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PAGE = fs.readFileSync(
  path.join(ROOT, "src/content/docs/reference/network-exposure.mdx"),
  "utf8",
);

test("lists each board image of the release", () => {
  assert.deepEqual(
    Object.keys(BOARD_EXPOSURE).sort(),
    listBoards()
      .filter((board) => board.release)
      .map((board) => board.identifier)
      .sort(),
    "src/data/network-exposure.ts: list the same boards as the board release",
  );
});

test("gives each listed board a section on the page", () => {
  for (const identifier of Object.keys(BOARD_EXPOSURE)) {
    const { name } = findBoard(identifier);
    assert.ok(PAGE.includes(`\n## ${name}\n`), `no "## ${name}" section`);
    assert.ok(
      PAGE.includes(`<NetworkExposure board="${identifier}" />`),
      `no table of ${identifier}`,
    );
  }
});

test("gives each row of each group a source at a fixed revision", () => {
  const fixed = new RegExp(
    `^https://github\\.com/xila-project/(${Object.entries(REVISIONS)
      .map(([repository, revision]) => `${repository}/blob/${revision}/`)
      .join("|")}|platforms/issues/\\d+$)`,
  );
  for (const [identifier, { rows }] of Object.entries(BOARD_EXPOSURE))
    for (const group of GROUPS) {
      const where = `${identifier}, ${group.identifier}`;
      assert.ok(rows[group.identifier].length > 0, `${where}: no row`);
      for (const row of rows[group.identifier]) {
        assert.ok(row.sources.length > 0, `${where}: ${row.item}: no source`);
        for (const source of row.sources)
          assert.match(source.href, fixed, `${where}: ${row.item}`);
      }
    }
});

// The Platforms checkout, found as tests/board-targets.test.mjs finds it.
function platformsCheckout(t) {
  const configured = process.env.XILA_PLATFORMS_PATH;
  const platforms = configured ?? path.join(ROOT, "..", "platforms");
  if (fs.existsSync(path.join(platforms, "tools", "dev"))) return platforms;
  const strict = process.env.XILA_STRICT_SOURCE_REFERENCES === "1";
  assert.ok(
    !strict && configured === undefined,
    `no Platforms checkout at ${platforms}`,
  );
  t.skip("no Platforms checkout: set XILA_PLATFORMS_PATH");
  return undefined;
}

test("agrees with the features of the release builds of Platforms", (t) => {
  const platforms = platformsCheckout(t);
  if (!platforms) return;
  // Read the release commit, not the working tree: later changes of Platforms
  // are not in the release.
  const show = (name) =>
    spawnSync("git", ["show", `${REVISIONS.platforms}:${name}`], {
      cwd: platforms,
      encoding: "utf8",
    });
  const read = (name) => {
    const result = show(name);
    assert.equal(result.status, 0, `${name}: ${result.stderr}`);
    return result.stdout;
  };
  if (show("mise.ci.toml").status !== 0) {
    t.skip(`the Platforms checkout has no commit ${REVISIONS.platforms}`);
    return;
  }
  const tasks = read("mise.ci.toml");
  for (const [identifier, { features }] of Object.entries(BOARD_EXPOSURE)) {
    const directory =
      identifier === "nano-33-ble"
        ? "examples/nano_33_ble"
        : `examples/boards/${identifier}`;
    const source = read(`${directory}/Cargo.toml`).replace(/#.*$/gm, "");
    const defaults = /^default\s*=\s*\[([^\]]*)\]/m.exec(source);
    assert.ok(defaults, identifier);
    // Espressif boards also select features on the firmware dependency.
    const firmware = /^firmware\s*=\s*\{[^}]*features\s*=\s*\[([^\]]*)\]/m.exec(
      source,
    );
    // The release task can add features to the build.
    const release = new RegExp(
      `^\\[tasks\\."release:${identifier}"\\]([\\s\\S]*?)(?=^\\[)`,
      "m",
    ).exec(tasks);
    assert.ok(release, `mise.ci.toml: no release:${identifier} task`);
    const enabled = [
      defaults[1],
      firmware?.[1] ?? "",
      ...[...release[1].matchAll(/--features ([\w,-]+)/g)].map((match) =>
        match[1].replace(/([^,]+)/g, '"$1"'),
      ),
    ].join(",");
    const has = (pattern) => new RegExp(`"(${pattern})"`).test(enabled);
    assert.deepEqual(
      features,
      {
        wifi: has("wifi|wifi-command"),
        multicastDns: has("multicast-dns"),
        verifiedHttps: has("transport_layer_security"),
        secureShellServer: has("secure-shell-server"),
        packageInstaller: has("package-installer"),
        consoleTransfer: has("console_management"),
      },
      `${identifier}: update src/data/network-exposure.ts`,
    );
  }
});
