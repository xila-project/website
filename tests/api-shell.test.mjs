import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  applyShell,
  applyShellToPage,
  writeShellAssets,
} from "../scripts/api-shell.mjs";

const INLINE =
  'if(window.location.protocol!=="file:")preload("../static.files/")';
const PAGE =
  '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
  '<link rel="stylesheet" href="../static.files/rustdoc.css">' +
  '<meta name="rustdoc-vars" data-root-path="../">' +
  `<script>${INLINE}</script>` +
  '<script src="../static.files/storage.js"></script>' +
  '<link rel="alternate icon" type="image/png" href="../static.files/favicon.png">' +
  '<link rel="icon" type="image/svg+xml" href="../static.files/favicon.svg">' +
  '</head><body class="rustdoc struct"><main></main></body></html>';

test("runs the frame script before rustdoc's storage script", () => {
  const html = applyShellToPage(PAGE);
  const script = html.indexOf('<script src="/api/xila-shell/shell.js">');
  const storage = html.indexOf("storage.js");
  assert.ok(script > 0 && script < storage);
});

test("permits only served scripts and the inline script of rustdoc", () => {
  const html = applyShellToPage(PAGE);
  const hash = createHash("sha256").update(INLINE).digest("base64");
  assert.ok(
    html.includes(
      `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="script-src 'self' 'sha256-${hash}'"><script src="/api/xila-shell/shell.js">`,
    ),
  );
});

for (const [name, page] of [
  ["without the inline script", PAGE.replace(`<script>${INLINE}</script>`, "")],
  [
    "with another inline script",
    PAGE.replace("<main>", "<main><script>other()</script>"),
  ],
  ["with a changed inline script", PAGE.replace(INLINE, "other()")],
  [
    "with a script in an attribute",
    PAGE.replace("<main>", '<main title="a>b" onclick="other()">'),
  ],
  [
    "with a script in an address",
    PAGE.replace("<main>", '<main><a href="javascript:other()">a</a>'),
  ],
])
  test(`fails on a rustdoc page ${name}`, () => {
    assert.throws(() => applyShellToPage(page), /Unexpected (inline )?script/);
  });

test("accepts the JSON data of rustdoc", () => {
  const page = PAGE.replace(
    "<main>",
    '<main><script type="text/json" id="notable-traits-data">{}</script>',
  );
  assert.ok(applyShellToPage(page));
});

test("accepts text that only names a script", () => {
  const page = PAGE.replace(
    "<main>",
    '<main title=" onclick=1"><pre>&lt;a onclick=&quot;x&quot;&gt;</pre>',
  );
  assert.ok(applyShellToPage(page));
});

test("gives the Back link of rustdoc to the frame script", () => {
  const html = applyShellToPage(
    PAGE.replace(
      "<main>",
      '<main><a id="back" href="javascript:void(0)" onclick="history.back();">Back</a>',
    ),
  );
  assert.ok(html.includes('<a id="back" href="#">Back</a>'));
});

test("adds the style sheets after rustdoc's and replaces the icons", () => {
  const html = applyShellToPage(PAGE);
  assert.ok(
    html.indexOf("/api/xila-shell/shell.css") > html.indexOf("rustdoc.css"),
  );
  // The API palette comes from the site, so that the rustdoc pages and the
  // documentation pages share one palette.
  assert.ok(html.indexOf("/styles/api-colors.css") > 0);
  assert.ok(
    html.indexOf("/api/xila-shell/shell.css") >
      html.indexOf("/styles/api-colors.css"),
  );
  assert.ok(html.includes("/fonts/fonts.css"));
  assert.ok(!html.includes("static.files/favicon"));
  assert.ok(html.includes('href="/images/favicon.svg"'));
});

test("changes nothing in the body of the page", () => {
  const html = applyShellToPage(PAGE);
  assert.ok(html.includes('<body class="rustdoc struct"><main></main></body>'));
});

test("leaves files that are not rustdoc pages unchanged", () => {
  const redirect =
    '<!DOCTYPE html><html><head><meta http-equiv="refresh" content="0;URL=../x.html"></head><body></body></html>';
  assert.equal(applyShellToPage(redirect), null);
});

test("applies the glue to a directory and writes the shared files", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "xila-api-shell-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const page = path.join(root, "host", "task", "index.html");
  const redirect = path.join(root, "host", "task", "redirect.html");
  fs.mkdirSync(path.dirname(page), { recursive: true });
  fs.writeFileSync(page, PAGE);
  fs.writeFileSync(redirect, "<html><body>moved</body></html>");

  assert.equal(applyShell(path.join(root, "host")), 1);
  assert.match(fs.readFileSync(page, "utf8"), /xila-shell\/shell\.js/);
  assert.equal(
    fs.readFileSync(redirect, "utf8"),
    "<html><body>moved</body></html>",
  );

  writeShellAssets(root);
  assert.ok(fs.existsSync(path.join(root, "xila-shell", "shell.css")));
  assert.ok(fs.existsSync(path.join(root, "xila-shell", "shell.js")));
});

test("fails on a rustdoc page whose structure is not recognised", () => {
  const changed =
    '<!DOCTYPE html><html><head><meta charset=utf-8><meta name="rustdoc-vars"></head><body class="rustdoc"></body></html>';
  assert.throws(() => applyShellToPage(changed), /Unexpected rustdoc/);
});

test("fails when a directory has no rustdoc page", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "xila-api-shell-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, "index.html"), "<html></html>");
  assert.throws(() => applyShell(root), /No rustdoc page/);
});
