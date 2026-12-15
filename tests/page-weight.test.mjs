import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import zlib from "node:zlib";

import {
  exclusionOf,
  htmlResources,
  measureBuild,
  measurePage,
  PAGE_WEIGHT_BUDGET,
  scriptImports,
  stylesheetResources,
} from "../scripts/page-weight.mjs";

function createBuild(t, files) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "xila-weight-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(directory, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
  return directory;
}

const gzip = (text) => zlib.gzipSync(Buffer.from(text)).length;

test("the budget is 256 KiB", () => {
  assert.equal(PAGE_WEIGHT_BUDGET, 262144);
});

test("the HTML resources include stylesheets, preloads, scripts and images", () => {
  const html = `
    <link rel="stylesheet" href="/a.css">
    <link rel="stylesheet" href="/print.css" media="print">
    <link rel="preload" href="/font.woff2" as="font" crossorigin>
    <link rel="icon" href="/icon.svg">
    <link rel="canonical" href="https://example.invalid/">
    <script type="module" src="/b.js"></script>
    <script>const inline = 1;</script>
    <img src='/c.webp' loading="lazy">
    <img srcset="/small.webp 1x, /large.webp 2x" src="/small.webp">
    <iframe src="/frame/"></iframe>
    <!-- <img src="/commented.webp"> -->`;
  assert.deepEqual(htmlResources(html), [
    "/a.css",
    "/font.woff2",
    "/icon.svg",
    "/b.js",
    "/c.webp",
    "/small.webp",
    "/large.webp",
  ]);
});

test("static imports are followed and dynamic imports are not", () => {
  const source = `import{a as b}from"./one.js";import"./two.js";export{c}from"./three.js";const d=()=>import("./four.js");`;
  assert.deepEqual(scriptImports(source), [
    "./one.js",
    "./two.js",
    "./three.js",
  ]);
});

test("stylesheet urls skip data URIs", () => {
  const source = `@import "./base.css";@font-face{src:url(/fonts/a.woff2) format("woff2")}.x{background:url("data:image/svg+xml,%3Csvg%3E")}`;
  assert.deepEqual(stylesheetResources(source), [
    "/fonts/a.woff2",
    "./base.css",
  ]);
});

test("a page counts each file once, with gzip for text only", (t) => {
  const html = `<link rel="stylesheet" href="/s.css"><script type="module" src="/m.js"></script><script type="module" src="/m.js"></script><script defer src="https://analytics.invalid/script.js"></script>`;
  const css = `@font-face{src:url(font.woff2)}`;
  const script = `import"./shared.js";`;
  const shared = `export const value = 1;`;
  const font = Buffer.alloc(1000, 7);
  const build = createBuild(t, {
    "guide/index.html": html,
    "s.css": css,
    "m.js": script,
    "shared.js": shared,
    "font.woff2": font,
  });
  const result = measurePage(build, "guide/index.html");
  assert.equal(
    result.total,
    gzip(html) + gzip(css) + gzip(script) + gzip(shared) + font.length,
  );
  assert.deepEqual(result.external, ["https://analytics.invalid/script.js"]);
  assert.deepEqual(result.missing, []);
});

test("references to files that the build lacks are reported", (t) => {
  const build = createBuild(t, {
    "index.html": `<img src="missing.webp">`,
  });
  assert.deepEqual(measurePage(build, "index.html").missing, ["missing.webp"]);
});

test("the API reference pages are excluded and sorted with the others", (t) => {
  const build = createBuild(t, {
    "index.html": "<p>home</p>",
    "api/host/xila/index.html": "<p>rustdoc</p>".repeat(100),
  });
  const results = measureBuild(build);
  assert.equal(results[0].page, "api/host/xila/index.html");
  assert.ok(results[0].excluded);
  assert.equal(results[1].excluded, undefined);
  assert.equal(exclusionOf("api/index.html"), undefined);
});
