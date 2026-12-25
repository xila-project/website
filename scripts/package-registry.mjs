import { createHash } from "node:crypto";
import { isPresentationPath, parseIcon } from "./package-presentation.mjs";

export const DEFAULT_REGISTRY_URL = "https://registry.xila.dev";
export const DEFAULT_FETCH_CONCURRENCY = 6;
// Top-level registry catalog summary read by the package list view.
export const CATALOG_FILE = "catalog.json";

const SHA256_RE = /^[0-9a-f]{64}$/;
// Patterns from package_manager `schemas/registry-entry.schema.json`
// (format 5, the only format the registry serves). The package name needs at
// least three components, each at most 63 characters. The name and the
// version go into the install command, so they must not hold spaces or shell
// characters.
const PACKAGE_NAME_RE =
  /^[a-z0-9](?:[a-z0-9_-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9_-]{0,61}[a-z0-9])?){2,}$/;
const PACKAGE_VERSION_RE = /^[A-Za-z0-9.+-]{1,64}$/;
const TARGET_RE = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/;
// Suite-tagged package key of entry format 5: the suite name, a colon, and
// the canonical base64 key payload. The `ed25519` suite holds a raw 32-byte
// Ed25519 key: 42 base64 characters, a 43rd character whose two low bits are
// zero, and the padding `=`. The `ed25519+slh-dsa-sha2-128s` suite holds the
// 64-byte hybrid post-quantum key: 85 base64 characters and the padding `==`.
const PACKAGE_KEY_RE =
  /^(?:ed25519:[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]=|ed25519\+slh-dsa-sha2-128s:[A-Za-z0-9+/]{85}[AQgw]==)$/;
const KEY_SUITES = ["ed25519", "ed25519+slh-dsa-sha2-128s"];
// Suite identifiers of package_manager `verification::Suite`. A framed key is
// this byte followed by the key payload.
const KEY_SUITE_BYTES = { ed25519: 1, "ed25519+slh-dsa-sha2-128s": 5 };
const KEY_SUITE_RE = /^(ed25519|ed25519\+slh-dsa-sha2-128s):([A-Za-z0-9+/=]+)$/;
// package_manager `manifest::rotation::MAX_KEY_GENERATION`.
const MAXIMUM_KEY_GENERATION = 33;
// SPDX license expression character set; it also excludes control characters.
const LICENSE_RE = /^[A-Za-z0-9.+() -]*[A-Za-z0-9.+()-][A-Za-z0-9.+() -]*$/;
// Control characters are not allowed in catalog summaries.
// The catalog schema also excludes the C1 control characters from its
// free-text fields (author, summary).
const EXTENDED_CONTROL_CHARACTER_RE = /[\u0000-\u001f\u007f-\u009f]/;
const MAXIMUM_URL_LENGTH = 256;
// The catalog renders the index version as a Unix timestamp, so it must stay
// within the range that `Date` can represent (8.64e15 ms).
const MAXIMUM_INDEX_VERSION = 8_640_000_000_000;
const PACKAGE_ENTRY_PATH_RE =
  /^packages\/[A-Za-z0-9._+-]+(?:\/[A-Za-z0-9._+-]+)+\.json$/;
const MAXIMUM_ENTRY_PATH_LENGTH = 512;
const XILA_VERSION_RE =
  /^(?:0|[1-9][0-9]{0,3}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5])\.(?:0|[1-9][0-9]{0,3}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5])$/;
// Patterns from package_manager `schemas/registry-catalog.schema.json`. The
// catalog package name accepts only the format 2 rule (at least three
// components); the legacy two-component rule has no catalog form.
const CATALOG_PACKAGE_NAME_RE =
  /^[a-z0-9](?:[a-z0-9_-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9_-]{0,61}[a-z0-9])?){2,}$/;
const CATALOG_NAMESPACE_RE =
  /^[a-z0-9](?:[a-z0-9_-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9_-]{0,61}[a-z0-9])?)+$/;
const CATALOG_PAGE_PATH_RE = /^catalog\/[1-9][0-9]*\.json$/;
// Schema limits of the catalog: at most 500 packages per file, and at least 2
// pages when the package list is split.
const CATALOG_MAXIMUM_PACKAGES = 500;
const CATALOG_MINIMUM_PAGES = 2;

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

// xila-package enforces the schema length limits on UTF-8 bytes, so the
// parser measures bytes, not UTF-16 code units.
const UTF8_ENCODER = new TextEncoder();

function byteLength(value) {
  return UTF8_ENCODER.encode(value).length;
}

function isHttpsUrl(value) {
  if (
    typeof value !== "string" ||
    byteLength(value) > MAXIMUM_URL_LENGTH ||
    /\s/.test(value) ||
    EXTENDED_CONTROL_CHARACTER_RE.test(value)
  ) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && parsed.hostname !== "";
  } catch {
    return false;
  }
}

// Free-text fields (catalog author and summary, entry metadata summary and
// author): no control characters (including C1) and at least one
// non-whitespace character.
function isFreeText(value) {
  return (
    typeof value === "string" &&
    !EXTENDED_CONTROL_CHARACTER_RE.test(value) &&
    /\S/.test(value)
  );
}

function isValidEntryPath(path) {
  return (
    typeof path === "string" &&
    path.length <= MAXIMUM_ENTRY_PATH_LENGTH &&
    PACKAGE_ENTRY_PATH_RE.test(path) &&
    !path.split("/").some((segment) => segment === "." || segment === "..")
  );
}

/**
 * Split a suite-tagged package key into its suite and its base64 payload.
 */
function parsePackageKey(publicKey) {
  const match = KEY_SUITE_RE.exec(publicKey);
  return { suite: match[1], publicKey: match[2] };
}

/**
 * Parse and validate a registry entry payload (format version 5,
 * suite-tagged `package_key`), the only format the registry publishes.
 */
export function parseRegistryEntry(raw) {
  if (!isRecord(raw)) {
    throw new Error("Registry entry must be a JSON object.");
  }
  if (raw.format_version !== 5) {
    throw new Error(
      `Unsupported registry entry format version: ${String(raw.format_version)}.`,
    );
  }
  if (
    typeof raw.name !== "string" ||
    byteLength(raw.name) > 96 ||
    !PACKAGE_NAME_RE.test(raw.name)
  ) {
    throw new Error("Registry entry has an invalid package name.");
  }
  if (
    typeof raw.version !== "string" ||
    !PACKAGE_VERSION_RE.test(raw.version)
  ) {
    throw new Error(`Registry entry ${raw.name} has an invalid version.`);
  }
  if (
    typeof raw.target !== "string" ||
    byteLength(raw.target) > 64 ||
    !TARGET_RE.test(raw.target)
  ) {
    throw new Error(`Registry entry ${raw.name} has an invalid target.`);
  }
  if (
    typeof raw.xila_version !== "string" ||
    !XILA_VERSION_RE.test(raw.xila_version)
  ) {
    throw new Error(`Registry entry ${raw.name} has invalid xila_version.`);
  }
  if (
    !Array.isArray(raw.capabilities) ||
    raw.capabilities.length > 32 ||
    !raw.capabilities.every(
      (item) =>
        typeof item === "string" &&
        byteLength(item) >= 1 &&
        byteLength(item) <= 64,
    )
  ) {
    throw new Error(`Registry entry ${raw.name} has invalid capabilities.`);
  }

  let metadata = null;
  if (raw.metadata !== null) {
    if (!isRecord(raw.metadata)) {
      throw new Error(`Registry entry ${raw.name} has invalid metadata.`);
    }
    if (
      !isFreeText(raw.metadata.summary) ||
      byteLength(raw.metadata.summary) > 256 ||
      !isFreeText(raw.metadata.license) ||
      byteLength(raw.metadata.license) > 64 ||
      !LICENSE_RE.test(raw.metadata.license) ||
      !isHttpsUrl(raw.metadata.source)
    ) {
      throw new Error(
        `Registry entry ${raw.name} has incomplete catalog metadata.`,
      );
    }
    if (
      raw.metadata.homepage !== undefined &&
      raw.metadata.homepage !== null &&
      !isHttpsUrl(raw.metadata.homepage)
    ) {
      throw new Error(`Registry entry ${raw.name} has invalid homepage URL.`);
    }
    if (
      raw.metadata.author !== undefined &&
      raw.metadata.author !== null &&
      (!isFreeText(raw.metadata.author) ||
        byteLength(raw.metadata.author) > 128)
    ) {
      throw new Error(`Registry entry ${raw.name} has an invalid author.`);
    }
    metadata = {
      summary: raw.metadata.summary,
      license: raw.metadata.license,
      source: raw.metadata.source,
      homepage: raw.metadata.homepage ?? null,
      author: raw.metadata.author ?? null,
    };
  }

  if (
    !isRecord(raw.package_key) ||
    !Number.isInteger(raw.package_key.generation) ||
    raw.package_key.generation < 1 ||
    raw.package_key.generation > MAXIMUM_KEY_GENERATION ||
    typeof raw.package_key.public_key !== "string"
  ) {
    throw new Error(`Registry entry ${raw.name} has an invalid package key.`);
  }
  const separator = raw.package_key.public_key.indexOf(":");
  if (separator < 0) {
    throw new Error(
      `Registry entry ${raw.name} has a package key without a suite tag.`,
    );
  }
  const suite = raw.package_key.public_key.slice(0, separator);
  if (!KEY_SUITES.includes(suite)) {
    throw new Error(
      `Registry entry ${raw.name} has a package key with an unknown suite.`,
    );
  }
  if (!PACKAGE_KEY_RE.test(raw.package_key.public_key)) {
    throw new Error(
      `Registry entry ${raw.name} has an invalid public key for the suite ${suite}.`,
    );
  }
  const packageKey = parsePackageKey(raw.package_key.public_key);

  if (
    !isRecord(raw.archive) ||
    !isHttpsUrl(raw.archive.url) ||
    typeof raw.archive.sha256 !== "string" ||
    !SHA256_RE.test(raw.archive.sha256) ||
    !Number.isInteger(raw.archive.size) ||
    raw.archive.size < 1
  ) {
    throw new Error(`Registry entry ${raw.name} has invalid archive metadata.`);
  }

  return {
    formatVersion: raw.format_version,
    name: raw.name,
    version: raw.version,
    target: raw.target,
    xilaVersion: raw.xila_version,
    capabilities: [...raw.capabilities],
    metadata,
    packageKey: {
      generation: raw.package_key.generation,
      suite: packageKey.suite,
      publicKey: packageKey.publicKey,
    },
    archive: {
      url: raw.archive.url,
      sha256: raw.archive.sha256,
      size: raw.archive.size,
    },
  };
}

/**
 * Parse and validate one package summary of the registry catalog
 * (`catalog.json` or one `catalog/<page>.json` page).
 */
export function parseCatalogPackage(raw) {
  if (!isRecord(raw)) {
    throw new Error("Catalog package must be a JSON object.");
  }
  if (
    typeof raw.name !== "string" ||
    raw.name.length > 96 ||
    !CATALOG_PACKAGE_NAME_RE.test(raw.name)
  ) {
    throw new Error("Catalog package has an invalid name.");
  }
  if (
    typeof raw.namespace !== "string" ||
    raw.namespace.length > 94 ||
    !CATALOG_NAMESPACE_RE.test(raw.namespace)
  ) {
    throw new Error(`Catalog package ${raw.name} has an invalid namespace.`);
  }
  if (
    raw.author !== null &&
    (!isFreeText(raw.author) || raw.author.length > 128)
  ) {
    throw new Error(`Catalog package ${raw.name} has an invalid author.`);
  }
  if (
    raw.summary !== null &&
    (!isFreeText(raw.summary) || raw.summary.length > 256)
  ) {
    throw new Error(`Catalog package ${raw.name} has an invalid summary.`);
  }
  if (
    raw.license !== null &&
    (typeof raw.license !== "string" ||
      raw.license.length < 1 ||
      raw.license.length > 64 ||
      !LICENSE_RE.test(raw.license))
  ) {
    throw new Error(`Catalog package ${raw.name} has an invalid license.`);
  }
  if (
    !Array.isArray(raw.targets) ||
    raw.targets.length < 1 ||
    !raw.targets.every(
      (item) =>
        typeof item === "string" &&
        item.length >= 1 &&
        item.length <= 64 &&
        TARGET_RE.test(item),
    )
  ) {
    throw new Error(`Catalog package ${raw.name} has invalid targets.`);
  }
  if (
    typeof raw.xila_version !== "string" ||
    !XILA_VERSION_RE.test(raw.xila_version)
  ) {
    throw new Error(`Catalog package ${raw.name} has invalid xila_version.`);
  }
  if (
    !Array.isArray(raw.capabilities) ||
    raw.capabilities.length > 32 ||
    !raw.capabilities.every(
      (item) =>
        typeof item === "string" && item.length >= 1 && item.length <= 64,
    )
  ) {
    throw new Error(`Catalog package ${raw.name} has invalid capabilities.`);
  }
  if (
    typeof raw.latest_version !== "string" ||
    !PACKAGE_VERSION_RE.test(raw.latest_version)
  ) {
    throw new Error(
      `Catalog package ${raw.name} has an invalid latest_version.`,
    );
  }
  if (
    !Array.isArray(raw.versions) ||
    raw.versions.length < 1 ||
    !raw.versions.every(
      (item) => typeof item === "string" && PACKAGE_VERSION_RE.test(item),
    )
  ) {
    throw new Error(`Catalog package ${raw.name} has invalid versions.`);
  }
  if (!isValidEntryPath(raw.entry_path)) {
    throw new Error(`Catalog package ${raw.name} has an invalid entry_path.`);
  }
  // An invalid display field must not hide an installable package.
  const presentationPath = isPresentationPath(raw.presentation_path)
    ? raw.presentation_path
    : null;
  const archiveSize =
    Number.isInteger(raw.archive_size) && raw.archive_size >= 1
      ? raw.archive_size
      : null;
  let icon = null;
  if (raw.icon !== undefined && raw.icon !== null) {
    try {
      icon = parseIcon(raw.icon);
    } catch {
      icon = null;
    }
  }

  return {
    name: raw.name,
    namespace: raw.namespace,
    author: raw.author,
    summary: raw.summary,
    license: raw.license,
    targets: [...raw.targets],
    xilaVersion: raw.xila_version,
    capabilities: [...raw.capabilities],
    latestVersion: raw.latest_version,
    versions: [...raw.versions],
    entryPath: raw.entry_path,
    archiveSize,
    presentationPath,
    icon,
  };
}

/**
 * Parse and validate a registry catalog document: the top-level
 * `catalog.json` file, or one `catalog/<page>.json` page. The document holds
 * either the package summaries inline, or the paths of the pages.
 */
export function parseRegistryCatalog(raw) {
  if (!isRecord(raw)) {
    throw new Error("Registry catalog must be a JSON object.");
  }
  if (raw.format_version !== 1) {
    throw new Error(
      `Unsupported registry catalog format version: ${String(raw.format_version)}.`,
    );
  }
  if (!Number.isInteger(raw.index_version) || raw.index_version < 1) {
    throw new Error(
      "Registry catalog index version must be a positive integer.",
    );
  }
  if (raw.index_version > MAXIMUM_INDEX_VERSION) {
    throw new Error(
      "Registry catalog index version is too large to render as a date.",
    );
  }

  const hasPackages = "packages" in raw;
  const hasPages = "pages" in raw;
  if (hasPackages === hasPages) {
    throw new Error("Registry catalog must hold either packages or pages.");
  }

  if (hasPages) {
    if (
      !Array.isArray(raw.pages) ||
      raw.pages.length < CATALOG_MINIMUM_PAGES ||
      !raw.pages.every(
        (page) => typeof page === "string" && CATALOG_PAGE_PATH_RE.test(page),
      )
    ) {
      throw new Error(
        "Registry catalog pages must be an array of catalog page paths.",
      );
    }
    const seenPages = new Set();
    for (const page of raw.pages) {
      if (seenPages.has(page)) {
        throw new Error(`Registry catalog contains duplicate page: ${page}`);
      }
      seenPages.add(page);
    }
    return {
      formatVersion: raw.format_version,
      indexVersion: raw.index_version,
      packages: null,
      pages: [...raw.pages],
    };
  }

  if (
    !Array.isArray(raw.packages) ||
    raw.packages.length > CATALOG_MAXIMUM_PACKAGES
  ) {
    throw new Error(
      `Registry catalog packages must be an array of at most ${CATALOG_MAXIMUM_PACKAGES} items.`,
    );
  }
  return {
    formatVersion: raw.format_version,
    indexVersion: raw.index_version,
    packages: raw.packages,
    pages: null,
  };
}

function splitVersion(version) {
  const withoutBuild = version.split("+")[0];
  const dashIndex = withoutBuild.indexOf("-");
  const coreText =
    dashIndex === -1 ? withoutBuild : withoutBuild.slice(0, dashIndex);
  const prereleaseText =
    dashIndex === -1 ? "" : withoutBuild.slice(dashIndex + 1);
  return {
    core: coreText.split(".").map((part) => {
      return /^\d+$/.test(part) ? Number(part) : part;
    }),
    prerelease: prereleaseText
      ? prereleaseText.split(".").map((part) => {
          return /^\d+$/.test(part) ? Number(part) : part;
        })
      : [],
  };
}

function compareIdentifiers(a, b) {
  const aIsNum = typeof a === "number";
  const bIsNum = typeof b === "number";
  if (aIsNum && bIsNum) return a - b;
  if (aIsNum && !bIsNum) return -1;
  if (!aIsNum && bIsNum) return 1;
  return String(a).localeCompare(String(b), "en");
}

/**
 * Human-comparable fingerprint of a package key, as `xila-package registry
 * fingerprint` and the device print it (package_manager `trust::fingerprint`):
 * the first 16 bytes of the SHA-256 of the framed key, as eight groups of four
 * hexadecimal digits separated by spaces. The framed key is the suite byte
 * followed by the decoded key payload. `publicKey` is the suite-tagged text of
 * a registry entry, for example `ed25519:<base64>`.
 */
export function packageKeyFingerprint(publicKey) {
  const match = KEY_SUITE_RE.exec(publicKey);
  const suiteByte = match && KEY_SUITE_BYTES[match[1]];
  if (!suiteByte || !PACKAGE_KEY_RE.test(publicKey)) {
    throw new Error("The package key is not a supported suite-tagged key.");
  }
  const framed = Buffer.concat([
    Buffer.from([suiteByte]),
    Buffer.from(match[2], "base64"),
  ]);
  const digest = createHash("sha256").update(framed).digest("hex").slice(0, 32);
  return digest.match(/.{4}/g).join(" ");
}

/**
 * Compare two package version strings in ascending order.
 */
export function compareVersions(left, right) {
  if (left === right) return 0;
  const a = splitVersion(left);
  const b = splitVersion(right);
  const maxCore = Math.max(a.core.length, b.core.length);
  for (let i = 0; i < maxCore; i += 1) {
    const aPart = a.core[i] ?? 0;
    const bPart = b.core[i] ?? 0;
    const diff = compareIdentifiers(aPart, bPart);
    if (diff !== 0) return diff;
  }

  if (a.prerelease.length === 0 && b.prerelease.length > 0) return 1;
  if (a.prerelease.length > 0 && b.prerelease.length === 0) return -1;

  const maxPre = Math.max(a.prerelease.length, b.prerelease.length);
  for (let i = 0; i < maxPre; i += 1) {
    if (i >= a.prerelease.length) return -1;
    if (i >= b.prerelease.length) return 1;
    const diff = compareIdentifiers(a.prerelease[i], b.prerelease[i]);
    if (diff !== 0) return diff;
  }

  return left.localeCompare(right, "en");
}

/**
 * Group validated registry entries by package identifier, with versions sorted
 * latest first.
 */
export function groupPackages(entries) {
  const byName = new Map();
  for (const entry of entries) {
    let list = byName.get(entry.name);
    if (!list) {
      list = [];
      byName.set(entry.name, list);
    }
    list.push(entry);
  }

  const packages = [];
  for (const [name, versions] of byName) {
    const sorted = [...versions].sort((a, b) => {
      const versionOrder = compareVersions(b.version, a.version);
      if (versionOrder !== 0) return versionOrder;
      return a.target.localeCompare(b.target, "en");
    });
    const latest = sorted[0];
    const targets = [...new Set(sorted.map((entry) => entry.target))].sort(
      (a, b) => a.localeCompare(b, "en"),
    );

    packages.push({
      name,
      latestVersion: latest.version,
      latest,
      versions: sorted,
      targets,
    });
  }

  packages.sort((a, b) => a.name.localeCompare(b.name, "en"));

  return packages;
}

/** Match the target classification of the on-device installer. */
export function packageRuntime(target) {
  return target.startsWith("wasm32-") ? "WebAssembly" : "Native";
}

/** Derive a readable label while keeping the full identifier on each card. */
export function packageTitle(name) {
  return name
    .slice(name.lastIndexOf(".") + 1)
    .split(/[-_]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Filter catalog package summaries by search query, target, and namespace.
 */
export function filterCatalogPackages(
  packages,
  { query = "", target = "", namespace = "" } = {},
) {
  const needle = query.trim().toLowerCase();
  return packages.filter((pkg) => {
    if (target && !pkg.targets.includes(target)) {
      return false;
    }
    if (namespace && pkg.namespace !== namespace) {
      return false;
    }
    if (!needle) {
      return true;
    }
    const haystack = [
      pkg.name,
      packageTitle(pkg.name),
      ...pkg.targets.map(packageRuntime),
      pkg.namespace,
      pkg.author ?? "",
      pkg.summary ?? "",
      pkg.license ?? "",
      ...pkg.targets,
      ...pkg.capabilities,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}

/**
 * Build the exact on-device `package` CLI command for installing a package.
 * Matches `applications/executables/package/src/cli.rs`.
 */
export function buildInstallCommand(name, version = "", isLatest = true) {
  if (!isNonEmptyString(name)) {
    throw new Error("Package name is required to build an install command.");
  }
  const spec =
    isLatest || !isNonEmptyString(version) ? name : `${name}@${version}`;
  return `sudo package install ${spec}`;
}

/**
 * Format a size in bytes with a binary unit and one decimal, for example
 * `93.5 KiB`.
 */
export function formatBinarySize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KiB", "MiB", "GiB"];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(1)} ${units[unitIndex]}`;
}

/**
 * Format an archive size in bytes for catalog display, with the exact
 * number of bytes.
 */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  return `${formatBinarySize(bytes)} (${bytes.toLocaleString("en-US")} B)`;
}

/**
 * Run async tasks over `items` with bounded concurrency, preserving item order.
 */
export async function mapWithConcurrency(items, limit, worker) {
  const concurrency = Math.max(1, Math.floor(limit));
  const results = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await worker(items[current], current);
    }
  }

  const workerCount = Math.min(concurrency, items.length);
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return results;
}

/**
 * Registry-relative path of the entry of `name` at `version`. Matches
 * package_manager `trust::entry_path`.
 */
export function entryPathForVersion(name, version) {
  return `packages/${name.split(".").join("/")}/${version}.json`;
}

/**
 * Fetch a JSON document, classifying a request failure and a body parse
 * failure with distinct message prefixes.
 */
async function fetchJsonDocument(
  fetchImpl,
  url,
  signal,
  fetchPrefix,
  parsePrefix,
) {
  let response;
  try {
    response = await fetchImpl(url, { signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}.`);
    }
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(`${fetchPrefix}: ${errorMessage(error)}`);
  }
  try {
    return await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(`${parsePrefix}: ${errorMessage(error)}`);
  }
}

/**
 * Throw the aggregate error when nothing could be loaded and at least one
 * item was skipped. The prefix keeps the first failure's kind, so the catalog
 * page can tell a network failure from invalid registry data.
 */
function throwIfNothingLoaded(
  loadedCount,
  skipped,
  fetchFailureKind,
  invalidDataKind,
) {
  if (loadedCount === 0 && skipped.length > 0) {
    const first = skipped[0];
    const prefix = first.reason.startsWith("Failed to fetch")
      ? fetchFailureKind
      : invalidDataKind;
    throw new Error(
      `${prefix}. First failure: ${first.label}: ${first.reason}`,
    );
  }
}

function catalogItemLabel(raw, index) {
  if (isRecord(raw)) {
    if (typeof raw.name === "string") return raw.name;
    if (typeof raw.entry_path === "string") return raw.entry_path;
  }
  return `package #${index + 1}`;
}

/**
 * Fetch the registry catalog summary (`catalog.json`, plus its
 * `catalog/<page>.json` pages when the top-level file names pages) and
 * validate every package item. Invalid items are skipped and reported; an
 * empty catalog is valid.
 */
export async function fetchRegistryCatalog({
  baseUrl = DEFAULT_REGISTRY_URL,
  concurrency = DEFAULT_FETCH_CONCURRENCY,
  fetchImpl = fetch,
  signal,
} = {}) {
  const root = baseUrl.replace(/\/+$/, "");
  const payload = await fetchJsonDocument(
    fetchImpl,
    `${root}/${CATALOG_FILE}`,
    signal,
    "Failed to fetch the registry catalog",
    "Failed to parse the registry catalog",
  );
  const document = parseRegistryCatalog(payload);

  const packages = [];
  const skippedItems = [];
  const seenNames = new Set();

  const addPackage = (raw, label) => {
    let catalogPackage;
    try {
      catalogPackage = parseCatalogPackage(raw);
    } catch (error) {
      skippedItems.push({ label, reason: errorMessage(error) });
      return;
    }
    if (seenNames.has(catalogPackage.name)) {
      skippedItems.push({
        label,
        reason: "Duplicate package name in the registry catalog.",
      });
      return;
    }
    seenNames.add(catalogPackage.name);
    packages.push(catalogPackage);
  };

  if (document.pages !== null) {
    // A failed page request skips that page only. The catalog shows the
    // other pages and reports the skipped one. A cancelled load stops.
    const fetchedPages = await mapWithConcurrency(
      document.pages,
      concurrency,
      async (page) => {
        try {
          return {
            page,
            payload: await fetchJsonDocument(
              fetchImpl,
              `${root}/${page}`,
              signal,
              "Failed to fetch the catalog page",
              "Failed to parse the catalog page",
            ),
            error: null,
          };
        } catch (error) {
          if (signal?.aborted) throw error;
          return { page, payload: null, error: errorMessage(error) };
        }
      },
    );
    for (const { page, payload, error } of fetchedPages) {
      if (error !== null) {
        skippedItems.push({ label: page, reason: error });
        continue;
      }
      let pageDocument;
      try {
        pageDocument = parseRegistryCatalog(payload);
      } catch (pageError) {
        skippedItems.push({ label: page, reason: errorMessage(pageError) });
        continue;
      }
      if (pageDocument.pages !== null) {
        skippedItems.push({
          label: page,
          reason: "A catalog page must hold packages, not pages.",
        });
        continue;
      }
      pageDocument.packages.forEach((raw, index) =>
        addPackage(raw, catalogItemLabel(raw, index)),
      );
    }
  } else {
    document.packages.forEach((raw, index) =>
      addPackage(raw, catalogItemLabel(raw, index)),
    );
  }

  throwIfNothingLoaded(
    packages.length,
    skippedItems,
    "Failed to fetch the registry catalog",
    "No registry catalog package could be loaded",
  );

  return {
    indexVersion: document.indexVersion,
    packages,
    skippedItems,
  };
}

/**
 * Fetch and validate the registry entries of one catalog package, at the
 * entry paths the catalog gives (its `entry_path` for the latest version,
 * the derived path for the other versions).
 */
export async function fetchPackageEntries({
  baseUrl = DEFAULT_REGISTRY_URL,
  catalogPackage,
  concurrency = DEFAULT_FETCH_CONCURRENCY,
  fetchImpl = fetch,
  signal,
} = {}) {
  if (!catalogPackage) {
    throw new Error("A catalog package is required to fetch its entries.");
  }
  const root = baseUrl.replace(/\/+$/, "");
  const entryPaths = [
    ...new Set(
      catalogPackage.versions.map((version) =>
        version === catalogPackage.latestVersion
          ? catalogPackage.entryPath
          : entryPathForVersion(catalogPackage.name, version),
      ),
    ),
  ];

  // A failed entry request skips that entry only. A cancelled load stops.
  const fetched = await mapWithConcurrency(
    entryPaths,
    concurrency,
    async (entryPath) => {
      try {
        return {
          entryPath,
          payload: await fetchJsonDocument(
            fetchImpl,
            `${root}/${entryPath}`,
            signal,
            "Failed to fetch the entry",
            "Failed to parse the entry",
          ),
          error: null,
        };
      } catch (error) {
        if (signal?.aborted) throw error;
        return { entryPath, payload: null, error: errorMessage(error) };
      }
    },
  );

  const entries = [];
  const skippedEntries = [];
  for (const { entryPath, payload, error } of fetched) {
    if (error !== null) {
      skippedEntries.push({ label: entryPath, reason: error });
      continue;
    }
    try {
      entries.push(parseRegistryEntry(payload));
    } catch (parseError) {
      skippedEntries.push({
        label: entryPath,
        reason: errorMessage(parseError),
      });
    }
  }

  throwIfNothingLoaded(
    entries.length,
    skippedEntries,
    "Failed to fetch registry entries",
    "No registry entry could be loaded",
  );

  return { entries, skippedEntries };
}

/**
 * Read selected package name and optional version from URL search parameters or
 * hash fragment.
 */
export function readCatalogUrlState(search = "", hash = "") {
  const params = new URLSearchParams(search);
  const packageFromSearch = params.get("package")?.trim() || "";
  const versionFromSearch = params.get("version")?.trim() || "";
  if (packageFromSearch) {
    return {
      packageName: packageFromSearch,
      version: versionFromSearch,
    };
  }

  const rawHash = hash.replace(/^#/, "").trim();
  if (!rawHash) {
    return { packageName: "", version: "" };
  }
  if (rawHash.includes("=")) {
    const hashParams = new URLSearchParams(rawHash);
    return {
      packageName: hashParams.get("package")?.trim() || "",
      version: hashParams.get("version")?.trim() || "",
    };
  }
  const [packageName, version = ""] = rawHash.split("@");
  return { packageName: packageName.trim(), version: version.trim() };
}

/**
 * Build a shareable relative URL for the catalog or a package detail view.
 */
export function buildCatalogUrl(
  pathname,
  packageName = "",
  version = "",
  isLatest = true,
) {
  const params = new URLSearchParams();
  if (packageName) {
    params.set("package", packageName);
    if (version && !isLatest) {
      params.set("version", version);
    }
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}
