import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";

import {
  applicationReadme,
  previews,
  requirements,
} from "../src/data/package-previews.ts";

test("each mapped browser capture exists and belongs to its package", () => {
  for (const [name, { screen }] of Object.entries(previews)) {
    if (!screen) continue;
    assert.equal(name, `dev.xila.${screen}`);
    assert.ok(
      existsSync(new URL(`../public/screens/${screen}.webp`, import.meta.url)),
      name,
    );
  }
});

test("requirements apply only to the reviewed identifier and version", () => {
  assert.match(requirements("dev.xila.story-writer", "0.1.0"), /PSRAM/);
  assert.equal(requirements("dev.xila.story-writer", "0.2.0"), undefined);
  assert.equal(requirements("org.other.story-writer", "0.1.0"), undefined);
  assert.equal(previews["dev.xila.shortcuts"].screen, undefined);
  assert.match(requirements("dev.xila.shortcuts", "0.4.1"), /USB/);
});

test("the README link follows the directory of the application", () => {
  assert.match(
    applicationReadme("dev.xila.tile-merge"),
    /\/tile_merge\/README\.md$/,
  );
  assert.equal(applicationReadme("org.other.clock"), undefined);
});
