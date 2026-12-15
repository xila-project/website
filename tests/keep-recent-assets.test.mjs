import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  ASSET_DIRECTORY,
  keepRecentFiles,
  MANIFEST_NAME,
  MAXIMUM_AGE_MINUTES,
} from "../scripts/keep-recent-assets.mjs";

const NOW = Date.UTC(2026, 11, 15, 12, 0, 0);

function createBuild(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "xila-assets-"));
  fs.mkdirSync(path.join(directory, ASSET_DIRECTORY));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function assetPath(build, name) {
  return path.join(build, ASSET_DIRECTORY, name);
}

function writeAsset(build, name, text = name) {
  const file = assetPath(build, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return file;
}

function readManifest(build) {
  return JSON.parse(fs.readFileSync(path.join(build, MANIFEST_NAME), "utf8"));
}

test("records the build time as the removal time of a newly removed asset", (t) => {
  const previous = createBuild(t);
  const current = createBuild(t);
  fs.writeFileSync(path.join(previous, MANIFEST_NAME), "{}");
  const file = writeAsset(previous, "common.OLD.css");
  const buildTime = new Date(NOW - (MAXIMUM_AGE_MINUTES + 1) * 60_000);
  fs.utimesSync(file, buildTime, buildTime);

  assert.deepEqual(keepRecentFiles(previous, current, NOW), ["common.OLD.css"]);
  assert.deepEqual(readManifest(current), { "common.OLD.css": NOW });
  assert.equal(
    fs.readFileSync(assetPath(current, "common.OLD.css"), "utf8"),
    "common.OLD.css",
  );
});

test("treats assets from a build without a manifest as its own assets", (t) => {
  const previous = createBuild(t);
  const current = createBuild(t);
  writeAsset(previous, "page.OLD.js");

  assert.deepEqual(keepRecentFiles(previous, current, NOW), ["page.OLD.js"]);
  assert.deepEqual(readManifest(current), { "page.OLD.js": NOW });
});

test("does not replace or mark a file of the new build", (t) => {
  const previous = createBuild(t);
  const current = createBuild(t);
  writeAsset(previous, "print.SAME.css", "previous");
  writeAsset(current, "print.SAME.css", "current");

  assert.deepEqual(keepRecentFiles(previous, current, NOW), []);
  assert.deepEqual(readManifest(current), {});
  assert.equal(
    fs.readFileSync(assetPath(current, "print.SAME.css"), "utf8"),
    "current",
  );
});

test("drops a carried asset more than one hour after its removal", (t) => {
  const previous = createBuild(t);
  const current = createBuild(t);
  const cutoff = NOW - MAXIMUM_AGE_MINUTES * 60_000;
  writeAsset(previous, "recent.css");
  writeAsset(previous, "stale.css");
  fs.writeFileSync(
    path.join(previous, MANIFEST_NAME),
    JSON.stringify({ "recent.css": cutoff, "stale.css": cutoff - 1 }),
  );

  assert.deepEqual(keepRecentFiles(previous, current, NOW), ["recent.css"]);
  assert.deepEqual(readManifest(current), { "recent.css": cutoff });
  assert.ok(!fs.existsSync(assetPath(current, "stale.css")));
});

test("preserves removal times across three builds", (t) => {
  const first = createBuild(t);
  const second = createBuild(t);
  const third = createBuild(t);
  const thirdBuildTime = NOW + 30 * 60_000;
  writeAsset(first, "first.css");
  writeAsset(second, "second.css");
  writeAsset(third, "third.css");

  assert.deepEqual(keepRecentFiles(first, second, NOW), ["first.css"]);
  assert.deepEqual(keepRecentFiles(second, third, thirdBuildTime), [
    "first.css",
    "second.css",
  ]);
  assert.deepEqual(readManifest(third), {
    "first.css": NOW,
    "second.css": thirdBuildTime,
  });
});

test("keeps files in subdirectories", (t) => {
  const previous = createBuild(t);
  const current = createBuild(t);
  const file = path.join("fonts", "body.OLD.woff2");
  writeAsset(previous, file);

  assert.deepEqual(keepRecentFiles(previous, current, NOW), [file]);
  assert.deepEqual(readManifest(current), { [file]: NOW });
  assert.ok(fs.existsSync(assetPath(current, file)));
});

test("keeps nothing when the previous asset directory does not exist", (t) => {
  const current = createBuild(t);
  assert.deepEqual(
    keepRecentFiles(path.join(current, "missing"), current, NOW),
    [],
  );
  assert.deepEqual(readManifest(current), {});
});

for (const [name, text] of [
  ["malformed JSON", "{"],
  ["null", "null"],
  ["an array", "[]"],
]) {
  test(`treats a manifest that holds ${name} as empty`, (t) => {
    const previous = createBuild(t);
    const current = createBuild(t);
    writeAsset(previous, "page.OLD.js");
    fs.writeFileSync(path.join(previous, MANIFEST_NAME), text);
    // Capture the warning, so that it does not become a GitHub Actions
    // annotation of the test run.
    const log = t.mock.method(console, "log", () => {});

    assert.deepEqual(keepRecentFiles(previous, current, NOW), ["page.OLD.js"]);
    assert.deepEqual(readManifest(current), { "page.OLD.js": NOW });
    assert.deepEqual(
      log.mock.calls.map((call) => call.arguments),
      [
        [
          `::warning::${MANIFEST_NAME} of the previous deployment is not valid.`,
        ],
      ],
    );
  });
}

test("replaces a removal time that is not a number", (t) => {
  const previous = createBuild(t);
  const current = createBuild(t);
  writeAsset(previous, "page.OLD.js");
  fs.writeFileSync(
    path.join(previous, MANIFEST_NAME),
    JSON.stringify({ "page.OLD.js": "x" }),
  );

  assert.deepEqual(keepRecentFiles(previous, current, NOW), ["page.OLD.js"]);
  assert.deepEqual(readManifest(current), { "page.OLD.js": NOW });
});

test("ignores a manifest entry without a file in the previous build", (t) => {
  const previous = createBuild(t);
  const current = createBuild(t);
  fs.writeFileSync(
    path.join(previous, MANIFEST_NAME),
    JSON.stringify({ "missing.css": NOW }),
  );

  assert.deepEqual(keepRecentFiles(previous, current, NOW), []);
  assert.deepEqual(readManifest(current), {});
});
