import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";

import {
  byUse,
  previews,
  requirements,
  stalePreviews,
} from "../src/data/package-previews.ts";

test("each mapped browser capture exists and belongs to its package", () => {
  for (const [name, { screen }] of Object.entries(previews)) {
    if (!screen) continue;
    // A capture of another size has its size, and a word about its content, in its name.
    assert.equal(name, `dev.xila.${screen.replace(/-line-\d+x\d+$/, "")}`);
    assert.ok(
      existsSync(new URL(`../public/screens/${screen}.webp`, import.meta.url)),
      name,
    );
  }
});

test("requirements apply to the minor version that was read", () => {
  const { version, needs } = previews["dev.xila.story-writer"];
  const [major, minor, patch] = version.split(".").map(Number);
  const read = (...parts) =>
    requirements("dev.xila.story-writer", parts.join("."));
  assert.match(needs, /PSRAM/);
  assert.equal(read(major, minor, patch + 1), needs);
  assert.equal(read(major, minor + 1, 0), undefined);
  assert.equal(requirements("org.other.story-writer", version), undefined);
});

test("each application shows a capture or some of its keys", () => {
  for (const [name, { screen, keys }] of Object.entries(previews))
    assert.ok(Boolean(screen) !== Boolean(keys), name);
});

test("a row is stale when the registry has a newer version", () => {
  const name = "dev.xila.clock";
  const { version } = previews[name];
  const [major, minor, patch] = version.split(".").map(Number);
  const stale = (latestVersion) => stalePreviews([{ name, latestVersion }]);
  assert.deepEqual(stale(version), []);
  assert.deepEqual(stale(`${major}.${minor - 1}.${patch + 9}`), []);
  assert.equal(stale(`${major}.${minor}.${patch + 1}`).length, 1);
  assert.equal(stale(`${major + 1}.0.0`).length, 1);
  assert.equal(
    stalePreviews([{ name: "org.other.clock", latestVersion: "1.0.0" }]).length,
    1,
  );
});

test("the catalog starts with the screens of a product", () => {
  const names = Object.keys(previews);
  const sorted = [...names, "org.other.b", "org.other.a"]
    .map((name) => ({ name }))
    .sort(byUse)
    .map(({ name }) => name);
  assert.deepEqual(sorted.slice(0, 3), [
    "dev.xila.dashboard",
    "dev.xila.home-assistant",
    "dev.xila.hardware-lab",
  ]);
  // Each application has a place, so an unknown package comes after them.
  assert.deepEqual(sorted.slice(-2), ["org.other.a", "org.other.b"]);
});
