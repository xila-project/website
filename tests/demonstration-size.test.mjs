import assert from "node:assert/strict";
import test from "node:test";
import {
  demonstrationFiles,
  demonstrationSize,
} from "../scripts/demonstration-size.mjs";

const ADDRESS = "https://demonstration.example/";
const HTML = `
  <link rel="modulepreload" href="/xila.js">
  <link rel="preload" href="/xila_bg.wasm" as="fetch">
  <link rel="icon" href="https://elsewhere.example/icon.png">
  <script type="module" src="/xila.js"></script>`;
const SIZES = { "xila.js": 100, "xila_bg.wasm": 2000, "seed.img": 700 };

/** A server that gives the compressed size of each file of `sizes`. */
const server =
  (sizes, html = HTML) =>
  async (address, options) =>
    options.method === "HEAD"
      ? {
          ok: true,
          headers: new Headers(
            new URL(address).pathname.slice(1) in sizes
              ? { "content-length": sizes[new URL(address).pathname.slice(1)] }
              : {},
          ),
        }
      : { ok: true, text: async () => html };

test("the download counts each file of the host one time, with the disk image", async () => {
  assert.deepEqual(demonstrationFiles(HTML, ADDRESS).sort(), [
    `${ADDRESS}seed.img`,
    `${ADDRESS}xila.js`,
    `${ADDRESS}xila_bg.wasm`,
  ]);
  assert.equal(await demonstrationSize(ADDRESS, server(SIZES)), 2800);
});

test("an unknown size gives an error instead of a sum that is too small", async () => {
  await assert.rejects(
    demonstrationSize(ADDRESS, server({ "xila.js": 100 })),
    /has no known size/,
  );
});

test("a page without a WebAssembly file gives an error", async () => {
  await assert.rejects(
    demonstrationSize(ADDRESS, server(SIZES, "<h1>Maintenance</h1>")),
    /names no WebAssembly file/,
  );
});
