import assert from "node:assert/strict";
import test from "node:test";

import {
  buildCatalogUrl,
  buildInstallCommand,
  compareVersions,
  fetchPackageEntries,
  fetchRegistryCatalog,
  filterCatalogPackages,
  formatBytes,
  groupPackages,
  mapWithConcurrency,
  parseCatalogPackage,
  parseRegistryCatalog,
  parseRegistryEntry,
  readCatalogUrlState,
} from "../scripts/package-registry.mjs";

const VALID_SHA256 =
  "6976f8d118066b7294ac051160505b2c410fa9213cffa6a7c889946cf6fdbfcd";

function makeFormat2Entry(overrides = {}) {
  return {
    $schema:
      "https://raw.githubusercontent.com/xila-project/package_manager/main/schemas/registry-entry.schema.json",
    format_version: 2,
    name: "dev.xila.clock",
    version: "0.2.0",
    target: "wasm32-wasip1",
    xila_version: "0.1",
    capabilities: ["time"],
    display_name: "Clock",
    metadata: {
      summary: "Clock and timer application.",
      license: "Apache-2.0",
      source: "https://github.com/xila-project/applications",
      homepage: "https://www.xila.dev/",
    },
    publisher: "xila",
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

test("parses format 2 entries including metadata: null", () => {
  const v2 = parseRegistryEntry(makeFormat2Entry());
  assert.equal(v2.formatVersion, 2);
  assert.equal(v2.xilaVersion, "0.1");
  assert.equal(v2.metadata.license, "Apache-2.0");

  const v2NullMeta = parseRegistryEntry(
    makeFormat2Entry({ metadata: null, display_name: null }),
  );
  assert.equal(v2NullMeta.metadata, null);
  assert.equal(v2NullMeta.displayName, null);
});

test("rejects unsafe or invalid registry entries", () => {
  assert.throws(() =>
    parseRegistryEntry(makeFormat2Entry({ format_version: 99 })),
  );
  // The registry publishes format 2 only; format 1 entries are rejected.
  assert.throws(
    () =>
      parseRegistryEntry(
        makeFormat2Entry({ format_version: 1, minimum_xila_abi: 1 }),
      ),
    /Unsupported registry entry format version: 1/,
  );
  assert.throws(() =>
    parseRegistryEntry(
      makeFormat2Entry({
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
      makeFormat2Entry({
        metadata: {
          summary: "Clock",
          license: "MIT",
          source: "javascript:alert(1)",
        },
      }),
    ),
  );
});

test("rejects entry fields that do not match the registry entry schema", () => {
  for (const overrides of [
    { name: "dev.xila.clock; reboot" },
    { name: "Dev.Xila.Clock" },
    { name: "clock" },
    { version: "0.1.0 --allow-untrusted" },
    { target: "wasm32 wasip1" },
    { publisher: "Xila Project" },
    { capabilities: [""] },
    { display_name: "" },
    {
      metadata: {
        summary: "Line one\nLine two",
        license: "MIT",
        source: "https://github.com/xila-project/applications",
      },
    },
  ]) {
    assert.throws(
      () => parseRegistryEntry(makeFormat2Entry(overrides)),
      undefined,
      JSON.stringify(overrides),
    );
  }

  assert.equal(
    parseRegistryEntry(makeFormat2Entry({ name: "example.xila.weather_app" }))
      .name,
    "example.xila.weather_app",
  );
});

test("accepts only schema-valid package names", () => {
  const repeat = (count) => "a".repeat(count);

  // Format 2: at least three components, each at most 63 characters.
  assert.equal(
    parseRegistryEntry(makeFormat2Entry({ name: `dev.xila.${repeat(63)}` }))
      .name,
    `dev.xila.${repeat(63)}`,
  );
  // Legacy two-component names stay valid only under the xila namespace.
  assert.equal(
    parseRegistryEntry(makeFormat2Entry({ name: "xila.clock" })).name,
    "xila.clock",
  );

  for (const name of [
    "foo.bar",
    `xila.${repeat(64)}`,
    `${repeat(63)}.${repeat(63)}`,
  ]) {
    assert.throws(
      () => parseRegistryEntry(makeFormat2Entry({ name })),
      undefined,
      name,
    );
  }
});

test("enforces the schema license character set", () => {
  const withLicense = (license) =>
    makeFormat2Entry({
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
    { name: `${repeat(63)}.${repeat(31)}.a` }, // 97 characters, pattern valid
    { version: repeat(65) },
    { target: repeat(65) },
    { publisher: repeat(65) },
    { capabilities: Array.from({ length: 33 }, () => "time") },
    { capabilities: [repeat(65)] },
    { display_name: repeat(129) },
    { metadata: { ...baseMetadata, summary: repeat(257) } },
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
      () => parseRegistryEntry(makeFormat2Entry(overrides)),
      undefined,
      JSON.stringify(overrides).slice(0, 80),
    );
  }

  const accepted = parseRegistryEntry(
    makeFormat2Entry({
      name: `${repeat(63)}.${repeat(30)}.a`, // 96 characters
      version: repeat(64),
      target: repeat(64),
      publisher: repeat(64),
      capabilities: Array.from({ length: 32 }, () => repeat(64)),
      display_name: repeat(128),
      metadata: { ...baseMetadata, summary: repeat(256), homepage: url256 },
      archive: { url: url256, sha256: VALID_SHA256, size: 100 },
    }),
  );
  assert.equal(accepted.name.length, 96);
  assert.equal(accepted.version.length, 64);
  assert.equal(accepted.target.length, 64);
  assert.equal(accepted.publisher.length, 64);
  assert.equal(accepted.capabilities.length, 32);
  assert.equal(accepted.displayName.length, 128);
  assert.equal(accepted.metadata.summary.length, 256);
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
  const repeat = (count) => "a".repeat(count);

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
  assert.equal(repeat(0), "");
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
    parseRegistryEntry(makeFormat2Entry({ version: "0.1.0" })),
    parseRegistryEntry(makeFormat2Entry({ version: "0.10.0" })),
    parseRegistryEntry(makeFormat2Entry({ version: "0.2.0" })),
    parseRegistryEntry(
      makeFormat2Entry({
        name: "example.community.notes",
        display_name: "Notes",
        publisher: "community",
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
    "package install dev.xila.clock",
  );
  assert.equal(
    buildInstallCommand("dev.xila.clock", "0.1.0", false),
    "package install dev.xila.clock@0.1.0",
  );
});

test("formats byte sizes and URL state helpers", () => {
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(99840), "97.5 KiB (99,840 B)");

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

  // The top-level document names catalog/1.json and catalog/2.json; the
  // missing page is reported, and a page that names pages is rejected too.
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
          makeFormat2Entry({ version: "0.2.0" }),
        ],
        [
          "https://registry.example.org/packages/dev/xila/clock/0.1.0.json",
          makeFormat2Entry({ version: "0.1.0" }),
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
          makeFormat2Entry({ version: "0.2.0" }),
        ],
        // 0.1.0 is missing, and the parse of the body fails for another.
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
          makeFormat2Entry({ version: "0.2.0" }),
        ],
        [
          "https://registry.example.org/packages/dev/xila/clock/0.1.0.json",
          makeFormat2Entry({ version: "0.1.0", name: "foo.bar" }),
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
