import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

import {
  fetchPresentation,
  fetchVerifiedReadme,
  isPinnedReadmeUrl,
  parseIcon,
  parsePresentation,
} from "../scripts/package-presentation.mjs";
import { parseCatalogPackage } from "../scripts/package-registry.mjs";

const COMMIT = "0123456789abcdef0123456789abcdef01234567";
const README_URL = `https://raw.githubusercontent.com/xila-project/applications/${COMMIT}/executables/calculator/README.md`;
const README_TEXT = "# Calculator\n\nEvaluates expressions.\n";
const README_BYTES = new TextEncoder().encode(README_TEXT);
const README_SHA256 = createHash("sha256").update(README_BYTES).digest("hex");

function presentation(overrides = {}) {
  return {
    $schema:
      "https://raw.githubusercontent.com/xila-project/package_manager/main/schemas/package-presentation.schema.json",
    format_version: 1,
    name: "dev.xila.calculator",
    version: "0.6.0",
    readme: {
      url: README_URL,
      size: README_BYTES.length,
      sha256: README_SHA256,
    },
    icon: { text: "Ca", color: [158, 158, 158] },
    ...overrides,
  };
}

function response(bytes, status = 200) {
  return new Response(bytes, { status });
}

test("parses a presentation document", () => {
  assert.deepEqual(
    parsePresentation(presentation(), {
      name: "dev.xila.calculator",
      version: "0.6.0",
    }),
    {
      name: "dev.xila.calculator",
      version: "0.6.0",
      readme: {
        url: README_URL,
        size: README_BYTES.length,
        sha256: README_SHA256,
      },
      icon: { text: "Ca", color: "#9e9e9e" },
    },
  );
  assert.deepEqual(
    parsePresentation(presentation({ readme: null, icon: null })),
    {
      name: "dev.xila.calculator",
      version: "0.6.0",
      readme: null,
      icon: null,
    },
  );
});

test("rejects invalid presentation documents", () => {
  const invalid = [
    presentation({ format_version: 2 }),
    presentation({ name: "calculator" }),
    presentation({
      readme: { url: README_URL, size: 0, sha256: README_SHA256 },
    }),
    presentation({
      readme: { url: README_URL, size: 32769, sha256: README_SHA256 },
    }),
    presentation({
      readme: { url: README_URL, size: 10, sha256: "A".repeat(64) },
    }),
    presentation({
      readme: {
        url: README_URL.replace(COMMIT, "main"),
        size: 10,
        sha256: README_SHA256,
      },
    }),
    presentation({ icon: { text: "", color: [0, 0, 0] } }),
    presentation({ icon: { text: "Ca", color: [0, 0, 256] } }),
  ];
  for (const raw of invalid) {
    assert.throws(() => parsePresentation(raw));
  }
  assert.throws(
    () => parsePresentation(presentation(), { version: "0.5.0" }),
    /another package version/,
  );
});

test("accepts only README URLs pinned to a commit", () => {
  assert.equal(isPinnedReadmeUrl(README_URL), true);
  assert.equal(isPinnedReadmeUrl(README_URL.replace("https:", "http:")), false);
  assert.equal(isPinnedReadmeUrl(`${README_URL}?raw=1`), false);
  assert.equal(isPinnedReadmeUrl(`${README_URL}#top`), false);
  assert.equal(isPinnedReadmeUrl(README_URL.replace(COMMIT, "main")), false);
  assert.equal(isPinnedReadmeUrl(`https://${COMMIT}.example/README.md`), false);
  assert.equal(isPinnedReadmeUrl(`${README_URL}/${"a".repeat(256)}`), false);
});

test("parses desk icons", () => {
  assert.deepEqual(parseIcon({ text: "09", color: [121, 134, 203] }), {
    text: "09",
    color: "#7986cb",
  });
  assert.throws(() => parseIcon({ text: "123456789", color: [0, 0, 0] }));
  assert.throws(() => parseIcon({ text: "a\u0007", color: [0, 0, 0] }));
  assert.throws(() => parseIcon({ text: "Ca", color: [0, 0] }));
});

test("reads the presentation path and icon of a catalog package", () => {
  const item = {
    name: "dev.xila.calculator",
    namespace: "dev.xila",
    author: null,
    summary: "Calculates.",
    license: "Apache-2.0",
    targets: ["wasm32-wasip1"],
    xila_version: "0.1",
    capabilities: [],
    latest_version: "0.6.0",
    versions: ["0.6.0"],
    entry_path: "packages/dev/xila/calculator/0.6.0.json",
  };
  const withPresentation = parseCatalogPackage({
    ...item,
    presentation_path: "presentation/dev/xila/calculator/0.6.0.json",
    icon: { text: "Ca", color: [158, 158, 158] },
  });
  assert.equal(
    withPresentation.presentationPath,
    "presentation/dev/xila/calculator/0.6.0.json",
  );
  assert.deepEqual(withPresentation.icon, { text: "Ca", color: "#9e9e9e" });
  const without = parseCatalogPackage(item);
  assert.equal(without.presentationPath, null);
  assert.equal(without.icon, null);
  assert.throws(
    () => parseCatalogPackage({ ...item, presentation_path: "../secret.json" }),
    /presentation_path/,
  );
  assert.throws(
    () =>
      parseCatalogPackage({ ...item, icon: { text: "", color: [0, 0, 0] } }),
    /icon/,
  );
});

test("fetches the presentation document at its registry path", async () => {
  const requested = [];
  const parsed = await fetchPresentation({
    registryUrl: "https://registry.xila.dev/",
    path: "presentation/dev/xila/calculator/0.6.0.json",
    expected: { name: "dev.xila.calculator", version: "0.6.0" },
    fetchImpl: async (url) => {
      requested.push(url);
      return response(JSON.stringify(presentation()));
    },
  });
  assert.deepEqual(requested, [
    "https://registry.xila.dev/presentation/dev/xila/calculator/0.6.0.json",
  ]);
  assert.equal(parsed.readme.url, README_URL);
  await assert.rejects(
    fetchPresentation({
      registryUrl: "https://registry.xila.dev",
      path: "presentation/../../catalog.json",
      fetchImpl: async () => response("{}"),
    }),
    /Invalid presentation document path/,
  );
});

test("returns a README only when its size and SHA-256 match the pin", async () => {
  const pin = {
    url: README_URL,
    size: README_BYTES.length,
    sha256: README_SHA256,
  };
  assert.equal(
    await fetchVerifiedReadme(pin, {
      fetchImpl: async () => response(README_BYTES),
    }),
    README_TEXT,
  );
  const changed = new TextEncoder().encode(
    README_TEXT.replace("Evaluates", "evaluates"),
  );
  await assert.rejects(
    fetchVerifiedReadme(pin, { fetchImpl: async () => response(changed) }),
    /pinned SHA-256/,
  );
  await assert.rejects(
    fetchVerifiedReadme(pin, {
      fetchImpl: async () => response(README_BYTES.slice(1)),
    }),
    /pinned size/,
  );
  await assert.rejects(
    fetchVerifiedReadme(pin, {
      fetchImpl: async () =>
        response(new Uint8Array(README_BYTES.length + 4096)),
    }),
    /larger than its pinned size/,
  );
  await assert.rejects(
    fetchVerifiedReadme(pin, { fetchImpl: async () => response("", 404) }),
    /Failed to fetch the README: HTTP 404/,
  );
});
