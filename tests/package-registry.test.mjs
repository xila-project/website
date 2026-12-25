import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  buildCatalogUrl,
  buildInstallCommand,
  compareVersions,
  fetchPackageEntries,
  fetchRegistryCatalog,
  filterCatalogPackages,
  formatBinarySize,
  formatBytes,
  groupPackages,
  mapWithConcurrency,
  packageKeyFingerprint,
  packageRuntime,
  packageTitle,
  parseCatalogPackage,
  parseRegistryCatalog,
  parseRegistryEntry,
  readCatalogUrlState,
} from "../scripts/package-registry.mjs";

const VALID_SHA256 =
  "6976f8d118066b7294ac051160505b2c410fa9213cffa6a7c889946cf6fdbfcd";
// Canonical base64 of a raw 32-byte Ed25519 public key payload.
const VALID_PUBLIC_KEY = "tCksw4lfGA6GtjUyeMYcLdj0fM9rDxpnUKXUjQBbGh8=";
// Canonical base64 of a 64-byte hybrid Ed25519 + SLH-DSA-SHA2-128s key
// payload.
const VALID_HYBRID_PUBLIC_KEY =
  "njKh7x3kM4J/jp9TrjZDmFs1M9moLkW3qUGQ74F8gWv5S+EYMUI2siCnObMF9KbJfBN8Mw2Cj88pmxPa4aRSxQ==";
const HYBRID_SUITE = "ed25519+slh-dsa-sha2-128s";
const CLASSICAL_SUITE = "ed25519";
// Suite-tagged keys of entry format 5, as the registry writes them.
const VALID_CLASSICAL_TAGGED_KEY = `${CLASSICAL_SUITE}:${VALID_PUBLIC_KEY}`;
const VALID_HYBRID_TAGGED_KEY = `${HYBRID_SUITE}:${VALID_HYBRID_PUBLIC_KEY}`;

// Registry entry examples of the cutover branch of
// xila-project/registry#50 (`feat/hybrid-registry-cutover`), copied without
// changes from its `packages/` tree.
function loadRegistryEntryFixture(name, version) {
  const path = `packages/${name.split(".").join("/")}/${version}.json`;
  const url = new URL(`./fixtures/registry-entries/${path}`, import.meta.url);
  return JSON.parse(readFileSync(url, "utf8"));
}

function makeFormat5Entry(overrides = {}) {
  return {
    $schema:
      "https://raw.githubusercontent.com/xila-project/package_manager/main/schemas/registry-entry.schema.json",
    format_version: 5,
    name: "dev.xila.clock",
    version: "0.2.0",
    target: "wasm32-wasip1",
    xila_version: "0.1",
    capabilities: ["time"],
    metadata: {
      summary: "Clock and timer application.",
      license: "Apache-2.0",
      source: "https://github.com/xila-project/applications",
      homepage: "https://www.xila.dev/",
      author: "Xila Project",
    },
    package_key: { generation: 1, public_key: VALID_HYBRID_TAGGED_KEY },
    archive: {
      url: "https://github.com/xila-project/applications/releases/download/dev.xila.clock-v0.2.0/dev.xila.clock-0.2.0-wasm32-wasip1.xpk",
      sha256: VALID_SHA256,
      size: 99840,
    },
    ...overrides,
  };
}

function makeCatalogPackage(overrides = {}) {
  return {
    name: "dev.xila.clock",
    namespace: "dev.xila",
    author: "Xila Project",
    summary: "Clock and timer application.",
    license: "Apache-2.0",
    targets: ["wasm32-wasip1"],
    xila_version: "0.1",
    capabilities: ["time"],
    latest_version: "0.2.0",
    versions: ["0.2.0", "0.1.0"],
    entry_path: "packages/dev/xila/clock/0.2.0.json",
    ...overrides,
  };
}

function makeCatalogDocument(packages, overrides = {}) {
  return {
    $schema:
      "https://raw.githubusercontent.com/xila-project/package_manager/main/schemas/registry-catalog.schema.json",
    format_version: 1,
    index_version: 1_800_000_000,
    packages,
    ...overrides,
  };
}

function makeCatalogPagesDocument(pages, overrides = {}) {
  return {
    format_version: 1,
    index_version: 1_800_000_000,
    pages,
    ...overrides,
  };
}

function fixtureFetch(fixtures) {
  return async (url) => {
    const payload = fixtures.get(url);
    if (!payload) return { ok: false, status: 404 };
    return { ok: true, status: 200, json: async () => payload };
  };
}

test("parses a format 5 entry including its package key and metadata: null", () => {
  const entry = parseRegistryEntry(makeFormat5Entry());
  assert.equal(entry.formatVersion, 5);
  assert.equal(entry.name, "dev.xila.clock");
  assert.equal(entry.xilaVersion, "0.1");
  assert.equal(entry.metadata.license, "Apache-2.0");
  assert.equal(entry.metadata.author, "Xila Project");
  assert.deepEqual(entry.packageKey, {
    generation: 1,
    suite: HYBRID_SUITE,
    publicKey: VALID_HYBRID_PUBLIC_KEY,
  });

  // The format accepts the classical suite. A root with the package policy
  // `hybrid-required` makes devices refuse such a key.
  const classical = parseRegistryEntry(
    makeFormat5Entry({
      package_key: { generation: 2, public_key: VALID_CLASSICAL_TAGGED_KEY },
    }),
  );
  assert.deepEqual(classical.packageKey, {
    generation: 2,
    suite: CLASSICAL_SUITE,
    publicKey: VALID_PUBLIC_KEY,
  });

  const nullMetadata = parseRegistryEntry(
    makeFormat5Entry({
      metadata: null,
      package_key: { generation: 33, public_key: VALID_HYBRID_TAGGED_KEY },
    }),
  );
  assert.equal(nullMetadata.metadata, null);
  assert.equal(nullMetadata.packageKey.generation, 33);
});

test("parses the registry entry examples of the cutover branch of registry#50", () => {
  // The fixtures are the unchanged `packages/` entries of the branch
  // `feat/hybrid-registry-cutover` of xila-project/registry#50.
  const fixtures = [
    ["dev.xila.calculator", "0.6.0"],
    ["dev.xila.clock", "0.5.1"],
    ["dev.xila.serpent", "0.1.0"],
    ["dev.xila.tile-merge", "0.1.1"],
  ];
  for (const [name, version] of fixtures) {
    const raw = loadRegistryEntryFixture(name, version);
    const entry = parseRegistryEntry(raw);
    assert.equal(entry.formatVersion, 5);
    assert.equal(entry.name, name);
    assert.equal(entry.version, version);
    assert.equal(entry.packageKey.suite, HYBRID_SUITE);
    assert.equal(
      entry.packageKey.publicKey,
      raw.package_key.public_key.split(":")[1],
    );
    assert.equal(entry.archive.sha256, raw.archive.sha256);
    assert.equal(entry.archive.size, raw.archive.size);
    assert.equal(entry.archive.url, raw.archive.url);
  }

  // One fixture in full: the hybrid key payload and the GitHub Pages archive
  // URL of dev.xila.clock 0.5.1.
  const clock = parseRegistryEntry(
    loadRegistryEntryFixture("dev.xila.clock", "0.5.1"),
  );
  assert.equal(clock.metadata.summary.length > 0, true);
  assert.equal(clock.metadata.homepage, null);
  assert.equal(clock.metadata.author, null);
  assert.deepEqual(clock.packageKey, {
    generation: 1,
    suite: HYBRID_SUITE,
    publicKey: VALID_HYBRID_PUBLIC_KEY,
  });
  assert.equal(
    clock.archive.url,
    "https://xila-project.github.io/applications/packages/dev.xila.clock/0.5.1/dev.xila.clock-0.5.1-wasm32-wasip1.xpk",
  );
  assert.equal(
    clock.archive.sha256,
    "1d17fc93c078a7673ef72897155be16cf06dd7232d5581c11e935e7e0ed5dc48",
  );
  assert.equal(clock.archive.size, 104960);
});

test("rejects other entry format versions and unsafe registry entries", () => {
  assert.throws(() =>
    parseRegistryEntry(makeFormat5Entry({ format_version: 99 })),
  );
  // The registry serves format 5 only since the cutover of registry pull
  // request #50; format 4 and format 2 entries are rejected.
  assert.throws(
    () =>
      parseRegistryEntry(
        makeFormat5Entry({
          format_version: 4,
          package_key: { generation: 1, public_key: VALID_PUBLIC_KEY },
        }),
      ),
    /Unsupported registry entry format version: 4/,
  );
  assert.throws(
    () =>
      parseRegistryEntry(
        makeFormat5Entry({ format_version: 2, publisher: "xila" }),
      ),
    /Unsupported registry entry format version: 2/,
  );
  assert.throws(() =>
    parseRegistryEntry(
      makeFormat5Entry({
        archive: {
          url: "http://insecure.example/a.xpk",
          sha256: VALID_SHA256,
          size: 100,
        },
      }),
    ),
  );
  assert.throws(() =>
    parseRegistryEntry(
      makeFormat5Entry({
        metadata: {
          summary: "Clock",
          license: "MIT",
          source: "javascript:alert(1)",
        },
      }),
    ),
  );
});

test("names the cause of a rejected package key", () => {
  const withKey = (public_key) =>
    makeFormat5Entry({ package_key: { generation: 1, public_key } });
  assert.throws(
    () => parseRegistryEntry(withKey(VALID_HYBRID_PUBLIC_KEY)),
    /has a package key without a suite tag\./,
  );
  assert.throws(
    () => parseRegistryEntry(withKey(`ml-dsa-44:${VALID_HYBRID_PUBLIC_KEY}`)),
    /has a package key with an unknown suite\./,
  );
  assert.throws(
    () => parseRegistryEntry(withKey(`${HYBRID_SUITE}:${VALID_PUBLIC_KEY}`)),
    /has an invalid public key for the suite ed25519\+slh-dsa-sha2-128s\./,
  );
});

test("rejects entry fields that do not match the registry entry schema", () => {
  for (const overrides of [
    { name: "dev.xila.clock; reboot" },
    { name: "Dev.Xila.Clock" },
    { name: "clock" },
    { name: "xila.clock" }, // two components are not a valid identifier
    { version: "0.1.0 --allow-untrusted" },
    { target: "wasm32 wasip1" },
    { target: ".wasm32" },
    { xila_version: "0.1.0" },
    { capabilities: [""] },
    { capabilities: "time" },
    { metadata: null, package_key: null },
    { package_key: { generation: 0, public_key: VALID_HYBRID_TAGGED_KEY } },
    { package_key: { generation: 34, public_key: VALID_HYBRID_TAGGED_KEY } },
    { package_key: { generation: 1.5, public_key: VALID_HYBRID_TAGGED_KEY } },
    { package_key: { generation: 1 } },
    { package_key: { generation: 1, public_key: "not base64!" } },
    // A raw key without its suite tag is not a format 5 key.
    { package_key: { generation: 1, public_key: VALID_HYBRID_PUBLIC_KEY } },
    { package_key: { generation: 1, public_key: VALID_PUBLIC_KEY } },
    // An unknown suite is rejected.
    {
      package_key: {
        generation: 1,
        public_key: `ml-dsa-44:${VALID_HYBRID_PUBLIC_KEY}`,
      },
    },
    {
      package_key: {
        generation: 1,
        public_key: `${CLASSICAL_SUITE}:${VALID_PUBLIC_KEY.slice(0, 42)}9=`, // low bits set
      },
    },
    {
      package_key: {
        generation: 1,
        public_key: `${CLASSICAL_SUITE}:${VALID_PUBLIC_KEY.slice(0, 43)}`, // missing padding
      },
    },
    {
      package_key: {
        generation: 1,
        // The hybrid payload needs 85 characters and `==`; this one is short.
        public_key: `${HYBRID_SUITE}:${VALID_HYBRID_PUBLIC_KEY.slice(0, 84)}=`,
      },
    },
    {
      package_key: {
        generation: 1,
        // The hybrid payload ends in `==`, not `=`.
        public_key: `${HYBRID_SUITE}:${VALID_HYBRID_PUBLIC_KEY.slice(0, 86)}`,
      },
    },
    {
      metadata: {
        summary: "Line one\nLine two",
        license: "MIT",
        source: "https://github.com/xila-project/applications",
      },
    },
    {
      metadata: {
        summary: "Clock",
        license: "MIT",
        source: "https://",
      },
    },
    {
      metadata: {
        summary: "Clock",
        license: "MIT",
        source: "https://github.com/xila-project/applications",
        author: "line\u0085break",
      },
    },
    {
      archive: {
        url: "https://example.com/a.xpk",
        sha256: VALID_SHA256.toUpperCase(),
        size: 100,
      },
    },
    {
      archive: {
        url: "https://example.com/a.xpk",
        sha256: VALID_SHA256,
        size: 0,
      },
    },
  ]) {
    assert.throws(
      () => parseRegistryEntry(makeFormat5Entry(overrides)),
      undefined,
      JSON.stringify(overrides).slice(0, 90),
    );
  }

  assert.equal(
    parseRegistryEntry(makeFormat5Entry({ name: "example.xila.weather_app" }))
      .name,
    "example.xila.weather_app",
  );
});

test("accepts only schema-valid package names", () => {
  const repeat = (count) => "a".repeat(count);

  // At least three components, each at most 63 characters.
  assert.equal(
    parseRegistryEntry(makeFormat5Entry({ name: `dev.xila.${repeat(63)}` }))
      .name,
    `dev.xila.${repeat(63)}`,
  );

  for (const name of [
    "xila.clock",
    "foo.bar",
    `xila.${repeat(64)}`,
    `${repeat(63)}.${repeat(63)}`,
    `${repeat(63)}.${repeat(63)}.a`, // 129 bytes
  ]) {
    assert.throws(
      () => parseRegistryEntry(makeFormat5Entry({ name })),
      undefined,
      name.slice(0, 40),
    );
  }
});

test("enforces the schema license character set", () => {
  const withLicense = (license) =>
    makeFormat5Entry({
      metadata: {
        summary: "Clock and timer application.",
        license,
        source: "https://github.com/xila-project/applications",
      },
    });

  assert.equal(
    parseRegistryEntry(withLicense("Apache-2.0 OR (MIT)")).metadata.license,
    "Apache-2.0 OR (MIT)",
  );

  for (const license of ["MIT!", "MIT; rm -rf /", "MIT\n", "   ", ""]) {
    assert.throws(
      () => parseRegistryEntry(withLicense(license)),
      undefined,
      JSON.stringify(license),
    );
  }
});

test("enforces the schema length limits on every entry field", () => {
  const repeat = (count) => "a".repeat(count);
  const baseMetadata = {
    summary: "Clock and timer application.",
    license: "MIT",
    source: "https://github.com/xila-project/applications",
  };
  const url256 = `https://${repeat(248)}`;

  const rejected = [
    { name: `${repeat(63)}.${repeat(31)}.a` }, // 97 bytes, pattern valid
    { version: repeat(65) },
    { target: repeat(65) },
    { capabilities: Array.from({ length: 33 }, () => "time") },
    { capabilities: [repeat(65)] },
    { metadata: { ...baseMetadata, summary: repeat(257) } },
    // The limits count UTF-8 bytes: 129 two-byte characters are 258 bytes.
    { metadata: { ...baseMetadata, summary: "é".repeat(129) } },
    { metadata: { ...baseMetadata, author: "é".repeat(65) } }, // 130 bytes
    {
      archive: {
        url: `https://${repeat(249)}`,
        sha256: VALID_SHA256,
        size: 100,
      },
    },
    { metadata: { ...baseMetadata, homepage: "http://example.com/" } },
    { metadata: { ...baseMetadata, homepage: "not a URL" } },
    { metadata: { ...baseMetadata, homepage: `https://${repeat(249)}` } },
  ];
  for (const overrides of rejected) {
    assert.throws(
      () => parseRegistryEntry(makeFormat5Entry(overrides)),
      undefined,
      JSON.stringify(overrides).slice(0, 80),
    );
  }

  const accepted = parseRegistryEntry(
    makeFormat5Entry({
      name: `${repeat(63)}.${repeat(30)}.a`, // 96 bytes
      version: repeat(64),
      target: repeat(64),
      capabilities: Array.from({ length: 32 }, () => repeat(64)),
      metadata: {
        ...baseMetadata,
        summary: repeat(256),
        author: "é".repeat(64), // 128 bytes
        homepage: url256,
      },
      archive: { url: url256, sha256: VALID_SHA256, size: 100 },
    }),
  );
  assert.equal(accepted.name.length, 96);
  assert.equal(accepted.version.length, 64);
  assert.equal(accepted.target.length, 64);
  assert.equal(accepted.capabilities.length, 32);
  assert.equal(accepted.metadata.summary.length, 256);
  assert.equal(accepted.metadata.author.length, 64);
  assert.equal(accepted.metadata.homepage.length, 256);
  assert.equal(accepted.archive.url.length, 256);
});

test("parses a catalog document with inline packages", () => {
  const document = parseRegistryCatalog(
    makeCatalogDocument([
      makeCatalogPackage(),
      makeCatalogPackage({
        name: "dev.xila.digits",
        entry_path: "packages/dev/xila/digits/0.3.0.json",
      }),
    ]),
  );

  assert.equal(document.formatVersion, 1);
  assert.equal(document.indexVersion, 1_800_000_000);
  assert.equal(document.pages, null);
  assert.equal(document.packages.length, 2);
});

test("parses a catalog document that names pages", () => {
  const document = parseRegistryCatalog(
    makeCatalogPagesDocument(["catalog/1.json", "catalog/2.json"]),
  );

  assert.equal(document.packages, null);
  assert.deepEqual(document.pages, ["catalog/1.json", "catalog/2.json"]);
});

test("rejects malformed catalog documents", () => {
  assert.throws(() => parseRegistryCatalog(null));
  assert.throws(() => parseRegistryCatalog([]));
  assert.throws(() =>
    parseRegistryCatalog(makeCatalogDocument([], { format_version: 2 })),
  );
  assert.throws(() =>
    parseRegistryCatalog(makeCatalogDocument([], { index_version: 0 })),
  );
  assert.throws(() =>
    parseRegistryCatalog(makeCatalogDocument([], { index_version: 1.5 })),
  );
  // The catalog renders the index version as a date, so it must stay within
  // the range that `Date` can represent.
  assert.throws(() =>
    parseRegistryCatalog(
      makeCatalogDocument([], { index_version: 8_640_000_000_001 }),
    ),
  );
  const boundary = parseRegistryCatalog(
    makeCatalogDocument([], { index_version: 8_640_000_000_000 }),
  );
  assert.equal(
    new Date(boundary.indexVersion * 1000).toISOString(),
    "+275760-09-13T00:00:00.000Z",
  );

  // Exactly one of packages or pages is required.
  assert.throws(() =>
    parseRegistryCatalog({
      format_version: 1,
      index_version: 1,
      packages: [],
      pages: ["catalog/1.json", "catalog/2.json"],
    }),
  );
  assert.throws(() =>
    parseRegistryCatalog({ format_version: 1, index_version: 1 }),
  );
  assert.throws(() =>
    parseRegistryCatalog(makeCatalogDocument("not an array")),
  );
  // At most 500 packages per catalog file.
  assert.throws(() =>
    parseRegistryCatalog(
      makeCatalogDocument(
        Array.from({ length: 501 }, (_, index) => ({
          name: `dev.xila.app${index}`,
        })),
      ),
    ),
  );
  assert.equal(
    parseRegistryCatalog(
      makeCatalogDocument(
        Array.from({ length: 500 }, (_, index) => ({
          name: `dev.xila.app${index}`,
        })),
      ),
    ).packages.length,
    500,
  );

  // Pages: at least two, valid page paths, no duplicates.
  assert.throws(() =>
    parseRegistryCatalog(makeCatalogPagesDocument(["catalog/1.json"])),
  );
  for (const page of [
    "catalog/0.json",
    "catalog/a.json",
    "catalog/1.JSON",
    "pages/1.json",
    "catalog/1.json/",
    "/catalog/1.json",
    "https://registry.example.org/catalog/1.json",
  ]) {
    assert.throws(
      () =>
        parseRegistryCatalog(
          makeCatalogPagesDocument([page, "catalog/2.json"]),
        ),
      undefined,
      page,
    );
  }
  assert.throws(() =>
    parseRegistryCatalog(
      makeCatalogPagesDocument(["catalog/1.json", "catalog/1.json"]),
    ),
  );
});

test("parses one catalog package summary", () => {
  const parsed = parseCatalogPackage(makeCatalogPackage());

  assert.equal(parsed.name, "dev.xila.clock");
  assert.equal(parsed.namespace, "dev.xila");
  assert.equal(parsed.author, "Xila Project");
  assert.equal(parsed.summary, "Clock and timer application.");
  assert.equal(parsed.license, "Apache-2.0");
  assert.deepEqual(parsed.targets, ["wasm32-wasip1"]);
  assert.equal(parsed.xilaVersion, "0.1");
  assert.deepEqual(parsed.capabilities, ["time"]);
  assert.equal(parsed.latestVersion, "0.2.0");
  assert.deepEqual(parsed.versions, ["0.2.0", "0.1.0"]);
  assert.equal(parsed.entryPath, "packages/dev/xila/clock/0.2.0.json");

  // Nullable free-text fields stay null.
  const nulls = parseCatalogPackage(
    makeCatalogPackage({ author: null, summary: null, license: null }),
  );
  assert.equal(nulls.author, null);
  assert.equal(nulls.summary, null);
  assert.equal(nulls.license, null);
});

test("reads the archive size of the latest version when it is valid", () => {
  const sizeOf = (archive_size) =>
    parseCatalogPackage(makeCatalogPackage({ archive_size })).archiveSize;

  assert.equal(sizeOf(95_744), 95_744);
  for (const invalid of [undefined, null, 0, -1, 1.5, "95744"]) {
    assert.equal(sizeOf(invalid), null);
  }
});

test("rejects catalog package summaries that do not match the schema", () => {
  const repeat = (count) => "a".repeat(count);

  const rejected = [
    { name: "xila.clock" }, // legacy two-component name has no catalog form
    { name: "Dev.Xila.Clock" },
    { name: "dev.xila.clock; reboot" },
    { name: `${repeat(63)}.${repeat(31)}.a` }, // 97 characters
    { namespace: "dev" }, // at least two components
    { namespace: `${repeat(63)}.${repeat(31)}` }, // 95 characters
    { author: "" },
    { author: "   " },
    { author: "line\u0001break" },
    { author: "nex\u0085t" }, // C1 control character
    { author: repeat(129) },
    { summary: "" },
    { summary: "tab\there" },
    { summary: repeat(257) },
    { license: "" },
    { license: "MIT!" },
    { license: "MIT\n" },
    { license: repeat(65) },
    { targets: [] },
    { targets: ["wasm32 wasip1"] },
    { targets: [repeat(65)] },
    { targets: [42] },
    { xila_version: "0.1.0" }, // major.minor only
    { xila_version: "v0.1" },
    { capabilities: Array.from({ length: 33 }, () => "time") },
    { capabilities: [""] },
    { latest_version: "" },
    { latest_version: repeat(65) },
    { versions: [] },
    { versions: ["0.1.0 --allow-untrusted"] },
    {
      entry_path:
        "http://registry.example.org/packages/dev/xila/clock/0.2.0.json",
    },
    { entry_path: "packages/x.json" }, // at least two path segments
    { entry_path: "packages/dev/xila/../clock/0.2.0.json" },
    { entry_path: `packages/${repeat(500)}/0.2.0.json` }, // over 512 characters
  ];
  for (const overrides of rejected) {
    assert.throws(
      () => parseCatalogPackage(makeCatalogPackage(overrides)),
      undefined,
      JSON.stringify(overrides).slice(0, 80),
    );
  }

  assert.throws(() => parseCatalogPackage(null));
  assert.throws(() => parseCatalogPackage("dev.xila.clock"));

  const accepted = parseCatalogPackage(
    makeCatalogPackage({
      name: `${repeat(63)}.${repeat(30)}.a`, // 96 characters
      namespace: `${repeat(63)}.${repeat(30)}`, // 94 characters
      author: repeat(128),
      summary: repeat(256),
      license: repeat(64),
      targets: [repeat(64)],
      capabilities: Array.from({ length: 32 }, () => repeat(64)),
      versions: [repeat(64)],
      entry_path: `packages/${repeat(477)}/0.2.0.json`, // 497 characters
    }),
  );
  assert.equal(accepted.name.length, 96);
  assert.equal(accepted.namespace.length, 94);
  assert.equal(accepted.author.length, 128);
  assert.equal(accepted.summary.length, 256);
  assert.equal(accepted.license.length, 64);
  assert.equal(accepted.targets[0].length, 64);
  assert.equal(accepted.capabilities.length, 32);
  assert.equal(accepted.versions[0].length, 64);
  assert.equal(accepted.entryPath.length, 497);
});

test("sorts versions latest first and picks latest version for package cards", () => {
  assert.ok(compareVersions("0.10.0", "0.2.0") > 0);
  assert.ok(compareVersions("1.0.0", "1.0.0-rc.1") > 0);
  assert.ok(compareVersions("1.0.0-rc.2", "1.0.0-rc.1") > 0);

  const grouped = groupPackages([
    parseRegistryEntry(makeFormat5Entry({ version: "0.1.0" })),
    parseRegistryEntry(makeFormat5Entry({ version: "0.10.0" })),
    parseRegistryEntry(makeFormat5Entry({ version: "0.2.0" })),
    parseRegistryEntry(
      makeFormat5Entry({
        name: "example.community.notes",
        target: "native",
        version: "1.0.0",
      }),
    ),
  ]);

  assert.equal(grouped.length, 2);
  const clock = grouped.find((item) => item.name === "dev.xila.clock");
  assert.equal(clock.latestVersion, "0.10.0");
  assert.deepEqual(
    clock.versions.map((entry) => entry.version),
    ["0.10.0", "0.2.0", "0.1.0"],
  );
  assert.deepEqual(clock.targets, ["wasm32-wasip1"]);
  assert.equal(clock.latest.packageKey.generation, 1);
});

test("labels the runtime and finds a package by its displayed name", () => {
  assert.equal(packageRuntime("wasm32-wasip1"), "WebAssembly");
  assert.equal(packageRuntime("wasm32-wasip2"), "WebAssembly");
  assert.equal(packageRuntime("riscv32imc-unknown-none-elf"), "Native");
  const painter = parseCatalogPackage(
    makeCatalogPackage({ name: "dev.xila.pixel-painter" }),
  );
  assert.equal(packageTitle(painter.name), "Pixel Painter");
  for (const query of ["pixel painter", "webassembly", painter.name]) {
    assert.deepEqual(filterCatalogPackages([painter], { query }), [painter]);
  }
});

test("filters catalog packages by search query, target, and namespace", () => {
  const packages = [
    parseCatalogPackage(makeCatalogPackage()),
    parseCatalogPackage(
      makeCatalogPackage({
        name: "example.community.synth",
        namespace: "example.community",
        summary: "Plays notes on a synthesizer.",
        targets: ["native"],
        capabilities: ["audio"],
        license: null,
      }),
    ),
  ];

  assert.equal(filterCatalogPackages(packages, { query: "timer" }).length, 1);
  assert.equal(filterCatalogPackages(packages, { query: "audio" }).length, 1);
  assert.equal(filterCatalogPackages(packages, { target: "native" }).length, 1);
  assert.equal(
    filterCatalogPackages(packages, { namespace: "example.community" }).length,
    1,
  );
  assert.equal(
    filterCatalogPackages(packages, {
      target: "native",
      namespace: "dev.xila",
    }).length,
    0,
  );
  assert.equal(
    filterCatalogPackages(packages, { query: "synthesizer" }).length,
    1,
  );
});

test("builds exact on-device package install commands", () => {
  assert.equal(
    buildInstallCommand("dev.xila.clock", "0.2.0", true),
    "sudo package install dev.xila.clock",
  );
  assert.equal(
    buildInstallCommand("dev.xila.clock", "0.1.0", false),
    "sudo package install dev.xila.clock@0.1.0",
  );
});

test("formats byte sizes and URL state helpers", () => {
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(99840), "97.5 KiB (99,840 B)");
  assert.equal(formatBinarySize(512), "512 B");
  assert.equal(formatBinarySize(95744), "93.5 KiB");
  assert.equal(formatBinarySize(3 * 1024 * 1024), "3.0 MiB");

  assert.deepEqual(
    readCatalogUrlState("?package=dev.xila.clock&version=0.1.0", ""),
    { packageName: "dev.xila.clock", version: "0.1.0" },
  );
  assert.deepEqual(readCatalogUrlState("", "#dev.xila.clock@0.1.0"), {
    packageName: "dev.xila.clock",
    version: "0.1.0",
  });
  assert.equal(
    buildCatalogUrl("/packages/", "dev.xila.clock", "0.2.0", true),
    "/packages/?package=dev.xila.clock",
  );
  assert.equal(
    buildCatalogUrl("/packages/", "dev.xila.clock", "0.1.0", false),
    "/packages/?package=dev.xila.clock&version=0.1.0",
  );
});

test("fetches catalog packages with bounded concurrency", async () => {
  let inFlight = 0;
  let maxInFlight = 0;

  const outputs = await mapWithConcurrency([1, 2, 3, 4, 5, 6], 2, async (n) => {
    inFlight += 1;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((resolve) => setTimeout(resolve, 5));
    inFlight -= 1;
    return n * 2;
  });

  assert.deepEqual(outputs, [2, 4, 6, 8, 10, 12]);
  assert.ok(maxInFlight <= 2);
});

test("fetches and validates the inline catalog in one request", async () => {
  const requests = [];
  const catalog = await fetchRegistryCatalog({
    baseUrl: "https://registry.example.org/",
    fetchImpl: async (url) => {
      requests.push(url);
      return {
        ok: true,
        status: 200,
        json: async () =>
          makeCatalogDocument([
            makeCatalogPackage(),
            makeCatalogPackage({
              name: "dev.xila.digits",
              summary: "Recognizes handwritten digits.",
              latest_version: "0.3.0",
              versions: ["0.3.0"],
              entry_path: "packages/dev/xila/digits/0.3.0.json",
            }),
          ]),
      };
    },
  });

  assert.deepEqual(requests, ["https://registry.example.org/catalog.json"]);
  assert.equal(catalog.indexVersion, 1_800_000_000);
  assert.deepEqual(
    catalog.packages.map((pkg) => pkg.name),
    ["dev.xila.clock", "dev.xila.digits"],
  );
  assert.equal(catalog.packages[0].latestVersion, "0.2.0");
  assert.deepEqual(catalog.skippedItems, []);
});

test("skips invalid or duplicate catalog items and reports them", async () => {
  const catalog = await fetchRegistryCatalog({
    baseUrl: "https://registry.example.org",
    fetchImpl: fixtureFetch(
      new Map([
        [
          "https://registry.example.org/catalog.json",
          makeCatalogDocument([
            makeCatalogPackage(),
            makeCatalogPackage({ name: "xila.clock" }), // invalid catalog name
            makeCatalogPackage(), // duplicate name
            { summary: "no name at all" }, // not even a name to label it
            makeCatalogPackage({
              name: "dev.xila.digits",
              entry_path: "packages/dev/xila/../digits/0.3.0.json",
            }),
          ]),
        ],
      ]),
    ),
  });

  assert.deepEqual(
    catalog.packages.map((pkg) => pkg.name),
    ["dev.xila.clock"],
  );
  assert.deepEqual(
    catalog.skippedItems.map((item) => item.label),
    ["xila.clock", "dev.xila.clock", "package #4", "dev.xila.digits"],
  );
  assert.match(catalog.skippedItems[0].reason, /invalid name/);
  assert.match(catalog.skippedItems[1].reason, /Duplicate package name/);
  assert.match(catalog.skippedItems[3].reason, /invalid entry_path/);
});

test("accepts an empty catalog", async () => {
  const catalog = await fetchRegistryCatalog({
    baseUrl: "https://registry.example.org",
    fetchImpl: fixtureFetch(
      new Map([
        ["https://registry.example.org/catalog.json", makeCatalogDocument([])],
      ]),
    ),
  });

  assert.deepEqual(catalog.packages, []);
  assert.deepEqual(catalog.skippedItems, []);
});

test("fetches the pages named by a paged catalog", async () => {
  const requests = [];
  const catalog = await fetchRegistryCatalog({
    baseUrl: "https://registry.example.org",
    concurrency: 2,
    fetchImpl: async (url) => {
      requests.push(url);
      const fixtures = new Map([
        [
          "https://registry.example.org/catalog.json",
          makeCatalogPagesDocument(["catalog/1.json", "catalog/2.json"]),
        ],
        [
          "https://registry.example.org/catalog/1.json",
          makeCatalogDocument([makeCatalogPackage()]),
        ],
        [
          "https://registry.example.org/catalog/2.json",
          makeCatalogDocument([
            makeCatalogPackage({
              name: "dev.xila.digits",
              entry_path: "packages/dev/xila/digits/0.3.0.json",
            }),
          ]),
        ],
      ]);
      return fixtureFetch(fixtures)(url);
    },
  });

  assert.deepEqual(requests.sort(), [
    "https://registry.example.org/catalog.json",
    "https://registry.example.org/catalog/1.json",
    "https://registry.example.org/catalog/2.json",
  ]);
  assert.deepEqual(
    catalog.packages.map((pkg) => pkg.name),
    ["dev.xila.clock", "dev.xila.digits"],
  );
  assert.deepEqual(catalog.skippedItems, []);
});

test("skips a failed or invalid catalog page and reports it", async () => {
  const catalog = await fetchRegistryCatalog({
    baseUrl: "https://registry.example.org",
    fetchImpl: fixtureFetch(
      new Map([
        [
          "https://registry.example.org/catalog.json",
          makeCatalogPagesDocument(["catalog/1.json", "catalog/2.json"]),
        ],
        [
          "https://registry.example.org/catalog/1.json",
          makeCatalogDocument([makeCatalogPackage()]),
        ],
        // catalog/2.json is missing: HTTP 404.
        [
          "https://registry.example.org/catalog/3.json",
          makeCatalogPagesDocument(["catalog/4.json", "catalog/5.json"]),
        ],
      ]),
    ),
  });

  assert.deepEqual(
    catalog.packages.map((pkg) => pkg.name),
    ["dev.xila.clock"],
  );
  assert.deepEqual(
    catalog.skippedItems.map((item) => item.label),
    ["catalog/2.json"],
  );
  assert.match(catalog.skippedItems[0].reason, /HTTP 404/);

  const nested = await fetchRegistryCatalog({
    baseUrl: "https://registry.example.org",
    fetchImpl: fixtureFetch(
      new Map([
        [
          "https://registry.example.org/catalog.json",
          makeCatalogPagesDocument(["catalog/1.json", "catalog/3.json"]),
        ],
        [
          "https://registry.example.org/catalog/1.json",
          makeCatalogDocument([makeCatalogPackage()]),
        ],
        [
          "https://registry.example.org/catalog/3.json",
          makeCatalogPagesDocument(["catalog/4.json", "catalog/5.json"]),
        ],
      ]),
    ),
  });
  assert.equal(nested.packages.length, 1);
  assert.match(nested.skippedItems[0].reason, /must hold packages, not pages/);
});

test("fails when no catalog package can be loaded", async () => {
  await assert.rejects(
    fetchRegistryCatalog({
      baseUrl: "https://registry.example.org",
      fetchImpl: fixtureFetch(
        new Map([
          [
            "https://registry.example.org/catalog.json",
            makeCatalogDocument([makeCatalogPackage({ name: "xila.clock" })]),
          ],
        ]),
      ),
    }),
    /No registry catalog package could be loaded\. First failure: xila\.clock: Catalog package has an invalid name\./,
  );

  // Every page fails: the aggregate keeps the fetch failure kind.
  await assert.rejects(
    fetchRegistryCatalog({
      baseUrl: "https://registry.example.org",
      fetchImpl: fixtureFetch(
        new Map([
          [
            "https://registry.example.org/catalog.json",
            makeCatalogPagesDocument(["catalog/1.json", "catalog/2.json"]),
          ],
        ]),
      ),
    }),
    /Failed to fetch the registry catalog\. First failure: catalog\/1\.json: Failed to fetch the catalog page: HTTP 404\./,
  );
});

test("classifies catalog failures as fetch, parse, or validation errors", async () => {
  await assert.rejects(
    fetchRegistryCatalog({
      baseUrl: "https://registry.example.org",
      fetchImpl: fixtureFetch(new Map()),
    }),
    /Failed to fetch the registry catalog: HTTP 404\./,
  );

  await assert.rejects(
    fetchRegistryCatalog({
      baseUrl: "https://registry.example.org",
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError("Unexpected token");
        },
      }),
    }),
    /Failed to parse the registry catalog: /,
  );

  await assert.rejects(
    fetchRegistryCatalog({
      baseUrl: "https://registry.example.org",
      fetchImpl: fixtureFetch(
        new Map([
          [
            "https://registry.example.org/catalog.json",
            makeCatalogDocument([], { format_version: 7 }),
          ],
        ]),
      ),
    }),
    /Unsupported registry catalog format version: 7\./,
  );
});

test("rethrows an aborted catalog request instead of reporting it", async () => {
  const controller = new AbortController();
  controller.abort();

  await assert.rejects(
    fetchRegistryCatalog({
      baseUrl: "https://registry.example.org",
      signal: controller.signal,
      fetchImpl: async () => {
        throw new DOMException("The operation was aborted.", "AbortError");
      },
    }),
    (error) => error instanceof DOMException && error.name === "AbortError",
  );
});

test("fetches the entries of one catalog package at the catalog paths", async () => {
  const catalogPackage = parseCatalogPackage(makeCatalogPackage());
  const requests = [];
  const result = await fetchPackageEntries({
    baseUrl: "https://registry.example.org",
    catalogPackage,
    fetchImpl: async (url) => {
      requests.push(url);
      const fixtures = new Map([
        [
          "https://registry.example.org/packages/dev/xila/clock/0.2.0.json",
          makeFormat5Entry({ version: "0.2.0" }),
        ],
        [
          "https://registry.example.org/packages/dev/xila/clock/0.1.0.json",
          makeFormat5Entry({ version: "0.1.0" }),
        ],
      ]);
      return fixtureFetch(fixtures)(url);
    },
  });

  // The latest version is fetched at the catalog entry_path; the other
  // versions at the path derived like package_manager `trust::entry_path`.
  assert.deepEqual(requests.sort(), [
    "https://registry.example.org/packages/dev/xila/clock/0.1.0.json",
    "https://registry.example.org/packages/dev/xila/clock/0.2.0.json",
  ]);
  assert.deepEqual(result.entries.map((entry) => entry.version).sort(), [
    "0.1.0",
    "0.2.0",
  ]);
  assert.deepEqual(result.skippedEntries, []);
  assert.equal(result.entries[0].packageKey.publicKey, VALID_HYBRID_PUBLIC_KEY);
});

test("skips failed or invalid entries of one package and reports them", async () => {
  const catalogPackage = parseCatalogPackage(makeCatalogPackage());
  const result = await fetchPackageEntries({
    baseUrl: "https://registry.example.org",
    catalogPackage,
    fetchImpl: fixtureFetch(
      new Map([
        [
          "https://registry.example.org/packages/dev/xila/clock/0.2.0.json",
          makeFormat5Entry({ version: "0.2.0" }),
        ],
        // 0.1.0 is missing: HTTP 404.
      ]),
    ),
  });

  assert.equal(result.entries.length, 1);
  assert.deepEqual(
    result.skippedEntries.map((item) => item.label),
    ["packages/dev/xila/clock/0.1.0.json"],
  );
  assert.match(result.skippedEntries[0].reason, /HTTP 404/);

  const invalid = await fetchPackageEntries({
    baseUrl: "https://registry.example.org",
    catalogPackage: parseCatalogPackage(makeCatalogPackage()),
    fetchImpl: fixtureFetch(
      new Map([
        [
          "https://registry.example.org/packages/dev/xila/clock/0.2.0.json",
          makeFormat5Entry({ version: "0.2.0" }),
        ],
        [
          "https://registry.example.org/packages/dev/xila/clock/0.1.0.json",
          makeFormat5Entry({ version: "0.1.0", name: "foo.bar" }),
        ],
      ]),
    ),
  });
  assert.equal(invalid.entries.length, 1);
  assert.deepEqual(
    invalid.skippedEntries.map((item) => item.label),
    ["packages/dev/xila/clock/0.1.0.json"],
  );
  assert.match(
    invalid.skippedEntries[0].reason,
    /Registry entry has an invalid package name\./,
  );
});

test("fails when no entry of the package can be loaded", async () => {
  await assert.rejects(
    fetchPackageEntries({
      baseUrl: "https://registry.example.org",
      catalogPackage: parseCatalogPackage(makeCatalogPackage()),
      fetchImpl: fixtureFetch(new Map()),
    }),
    /Failed to fetch registry entries\. First failure: packages\/dev\/xila\/clock\/0\.2\.0\.json: Failed to fetch the entry: HTTP 404\./,
  );

  await assert.rejects(
    fetchPackageEntries({
      baseUrl: "https://registry.example.org",
      catalogPackage: parseCatalogPackage(makeCatalogPackage()),
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError("Unexpected token");
        },
      }),
    }),
    /No registry entry could be loaded\. First failure: packages\/dev\/xila\/clock\/0\.2\.0\.json: Failed to parse the entry: /,
  );

  // Format 4 entries are rejected: invalid registry data, not a fetch error.
  await assert.rejects(
    fetchPackageEntries({
      baseUrl: "https://registry.example.org",
      catalogPackage: parseCatalogPackage(
        makeCatalogPackage({ versions: ["0.2.0"] }),
      ),
      fetchImpl: fixtureFetch(
        new Map([
          [
            "https://registry.example.org/packages/dev/xila/clock/0.2.0.json",
            makeFormat5Entry({ format_version: 4 }),
          ],
        ]),
      ),
    }),
    /No registry entry could be loaded\. First failure: packages\/dev\/xila\/clock\/0\.2\.0\.json: Unsupported registry entry format version: 4\./,
  );

  await assert.rejects(
    fetchPackageEntries({ baseUrl: "https://registry.example.org" }),
    /A catalog package is required/,
  );
});

test("rethrows an aborted entry request instead of skipping the entry", async () => {
  const controller = new AbortController();
  controller.abort();

  await assert.rejects(
    fetchPackageEntries({
      baseUrl: "https://registry.example.org",
      catalogPackage: parseCatalogPackage(makeCatalogPackage()),
      signal: controller.signal,
      fetchImpl: async () => {
        throw new DOMException("The operation was aborted.", "AbortError");
      },
    }),
    (error) => error instanceof DOMException && error.name === "AbortError",
  );
});

// The expected values come from `xila-package registry fingerprint`, built from
// package_manager commit 1e6919c, run on the suite byte followed by the key
// payload. The hybrid key is the package key of dev.xila.calculator 0.6.0 in
// the registry. The Ed25519 key is a throwaway key pair.
test("packageKeyFingerprint matches xila-package registry fingerprint", () => {
  assert.equal(
    packageKeyFingerprint(
      "ed25519+slh-dsa-sha2-128s:htynPbnJK1egWuK0eUtKIwQLOI8/QNA2Lgj9ye2FAbdQzI8SXql8jwKbljxrOfcIfjqpq5B/Vz7nzCFe5hbztg==",
    ),
    "51a3 e19e 9be6 21b2 aae7 9c78 c838 e787",
  );
  assert.equal(
    packageKeyFingerprint(
      "ed25519:qMXHHSx4DYFvbc/nngMQ4nQCOmN3eo7M7Sbc4PxlT2c=",
    ),
    "a5c5 9f88 162e 1d40 871d 1039 e76f ba7a",
  );
});

test("packageKeyFingerprint rejects a key that is not a supported suite-tagged key", () => {
  for (const key of [
    "htynPbnJK1egWuK0eUtKIwQLOI8/QNA2Lgj9ye2FAbdQ",
    "ml-dsa-44:qMXHHSx4DYFvbc/nngMQ4nQCOmN3eo7M7Sbc4PxlT2c=",
    "ed25519:qMXHHSx4DYFvbc",
  ]) {
    assert.throws(() => packageKeyFingerprint(key), /supported suite-tagged/);
  }
});
