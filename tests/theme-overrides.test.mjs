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
  // The same component removes this attribute, and the script of the theme
  // then does nothing. src/scripts/copy-page.ts copies the page.
  assert.ok(
    markup.includes('<button class="copy-page-action" data-content={content}>'),
  );
  assert.match(markup, /if \(!content\) \{\s*return/);
});

// Keep the keyboard focus indicator from website#249.
test("the mobile menu button keeps a visible focus ring", () => {
  const css = fs.readFileSync(
    new URL("../src/styles/xila.css", import.meta.url),
    "utf8",
  );
  const rule = css.match(/\.mobile-menu-button:focus-visible\s*\{([^}]*)\}/);
  assert.ok(rule, "xila.css has no focus rule for the mobile menu button.");
  assert.match(rule[1], /outline:\s*2px solid var\(--xila-signal-text\)/);
});

// Website#483: the menu button was cut off in a window of 160 pixels. The
// header needs its own sizes below the width of the logo and three buttons.
test("a window below 268 pixels makes the header buttons smaller", () => {
  const css = fs.readFileSync(
    new URL("../src/styles/xila.css", import.meta.url),
    "utf8",
  );
  assert.match(
    css,
    /@media \(max-width: 267px\)\s*\{\s*header\.header\s*\{\s*--xila-header-button: clamp\(32px,/,
  );
});
