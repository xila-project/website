import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import test from "node:test";

// Review the theme rules and colour variables used by xila.css when
// the theme base stylesheet changes. Issue #175 lists the dependencies.
const THEME_BASE = new URL(
  "../node_modules/starlight-theme-black/styles/base.css",
  import.meta.url,
);
const REVIEWED_SHA256 =
  "990b5dceeea387ad3f52e9d96ed120ea7b63df2984509a63c92d82399e83e7b3";

test("the style overrides use the reviewed theme base stylesheet", () => {
  const actual = crypto
    .createHash("sha256")
    .update(fs.readFileSync(THEME_BASE))
    .digest("hex");
  assert.equal(
    actual,
    REVIEWED_SHA256,
    "The theme's base.css changed. Check the dependencies in issue #175 " +
      "against src/styles/xila.css, then update REVIEWED_SHA256.",
  );
});
