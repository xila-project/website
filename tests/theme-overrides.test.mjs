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

// PagefindIgnoreMarkdownActions.astro names the dropdown button by
// replacing this exact markup of the theme.
test("the theme still renders the markup that gets the accessible name", () => {
  const markup = fs.readFileSync(
    new URL(
      "../node_modules/starlight-theme-black/components/MarkdownActions.astro",
      import.meta.url,
    ),
    "utf8",
  );
  assert.ok(
    markup.includes('<button class="markdown-actions-trigger"'),
    "The theme changed the markup of the page actions dropdown. Update " +
      "src/components/PagefindIgnoreMarkdownActions.astro.",
  );
});

// The theme sets `all: unset` on the mobile menu button, which removes its
// focus indicator (website#249). The header restyle keeps the focus rule of
// xila.css, so a keyboard user still sees where the focus is.
test("the mobile menu button keeps a visible focus ring", () => {
  const css = fs.readFileSync(
    new URL("../src/styles/xila.css", import.meta.url),
    "utf8",
  );
  const rule = css.match(
    /black-menu-button button:focus-visible\s*\{([^}]*)\}/,
  );
  assert.ok(rule, "xila.css has no focus rule for the mobile menu button.");
  assert.match(rule[1], /outline:\s*2px solid var\(--foreground\)/);
});
