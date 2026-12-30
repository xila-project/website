import assert from "node:assert/strict";
import test from "node:test";

import { BOARD_RELEASE, dateOfTag } from "../scripts/board-release.mjs";

test("pins a release tag and its full commit", () => {
  const { repository, tag, commit, date } = BOARD_RELEASE;
  assert.equal(repository, "xila-project/platforms");
  assert.match(
    tag,
    /^(development-\d{4}-\d{2}-\d{2}-[0-9a-f]{7,40}|v\d+\.\d+\.\d+)$/,
  );
  assert.match(commit, /^[0-9a-f]{40}$/);
  if (date) assert.ok(commit.startsWith(tag.split("-").at(-1)));
});

test("reads the date of a development tag only", () => {
  assert.equal(dateOfTag("development-2026-12-28-1fca2bf7b8"), "2026-12-28");
  assert.equal(dateOfTag("v0.1.0"), null);
});
