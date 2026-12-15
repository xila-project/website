import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  keepRecentFiles,
  MAXIMUM_AGE_MINUTES,
} from "../scripts/keep-recent-assets.mjs";

const NOW = Date.UTC(2026, 11, 15, 12, 0, 0);

function createDirectory(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "xila-assets-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function writeFile(directory, name, ageMinutes, text = name) {
  const file = path.join(directory, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  const time = new Date(NOW - ageMinutes * 60_000);
  fs.utimesSync(file, time, time);
  return file;
}

test("keeps a recent file that the new build does not have", (t) => {
  const previous = createDirectory(t);
  const current = createDirectory(t);
  writeFile(previous, "common.OLD.css", 5);
  const copied = keepRecentFiles(previous, current, NOW);
  assert.deepEqual(copied, ["common.OLD.css"]);
  assert.equal(
    fs.readFileSync(path.join(current, "common.OLD.css"), "utf8"),
    "common.OLD.css",
  );
});

test("keeps the modification time of a copied file", (t) => {
  const previous = createDirectory(t);
  const current = createDirectory(t);
  writeFile(previous, "page.OLD.js", 20);
  keepRecentFiles(previous, current, NOW);
  const { mtime } = fs.statSync(path.join(current, "page.OLD.js"));
  assert.equal(mtime.getTime(), NOW - 20 * 60_000);
});

test("does not replace a file of the new build", (t) => {
  const previous = createDirectory(t);
  const current = createDirectory(t);
  writeFile(previous, "print.SAME.css", 5, "previous");
  writeFile(current, "print.SAME.css", 0, "current");
  assert.deepEqual(keepRecentFiles(previous, current, NOW), []);
  assert.equal(
    fs.readFileSync(path.join(current, "print.SAME.css"), "utf8"),
    "current",
  );
});

test("drops a file that is older than the maximum age", (t) => {
  const previous = createDirectory(t);
  const current = createDirectory(t);
  writeFile(previous, "recent.css", MAXIMUM_AGE_MINUTES - 1);
  writeFile(previous, "stale.css", MAXIMUM_AGE_MINUTES + 1);
  assert.deepEqual(keepRecentFiles(previous, current, NOW), ["recent.css"]);
  assert.ok(!fs.existsSync(path.join(current, "stale.css")));
});

test("keeps files in subdirectories", (t) => {
  const previous = createDirectory(t);
  const current = createDirectory(t);
  writeFile(previous, "fonts/body.OLD.woff2", 1);
  assert.deepEqual(keepRecentFiles(previous, current, NOW), [
    path.join("fonts", "body.OLD.woff2"),
  ]);
  assert.ok(fs.existsSync(path.join(current, "fonts", "body.OLD.woff2")));
});

test("keeps nothing when the previous directory does not exist", (t) => {
  const current = createDirectory(t);
  assert.deepEqual(
    keepRecentFiles(path.join(current, "missing"), current, NOW),
    [],
  );
});
