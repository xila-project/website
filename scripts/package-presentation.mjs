/*
 * Presentation document of a package version (package_manager decision
 * record 0027). The registry signs it and serves it at
 * `presentation/<identifier path>/<version>.json`. It pins the README by
 * HTTPS URL, size and SHA-256, and the URL names the full commit of the
 * release. It also gives the desk icon. This module reads the document and
 * downloads the README with a check of its size and SHA-256.
 */

/** Largest README that a presentation document can pin. */
export const MAXIMUM_README_BYTES = 32 * 1024;
const MAXIMUM_URL_BYTES = 256;
const MAXIMUM_ICON_CHARACTERS = 8;
const PACKAGE_NAME_RE = /^[a-z0-9_-]{1,63}(?:\.[a-z0-9_-]{1,63}){2,}$/;
const PACKAGE_VERSION_RE = /^[A-Za-z0-9.+-]{1,64}$/;
const SHA256_RE = /^[0-9a-f]{64}$/;
const REVISION_RE = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const CONTROL_CHARACTER_RE = /[\u0000-\u001f\u007f-\u009f]/;

export const PRESENTATION_PATH_RE =
  /^presentation\/[a-z0-9_-]+(?:\/[a-z0-9_-]+){2,}\/[A-Za-z0-9.+-]{1,64}\.json$/;
export const MAXIMUM_PRESENTATION_PATH_LENGTH = 512;

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Index of the path segment of `url` that is a full commit identifier. */
export function revisionSegment(url) {
  return url.pathname
    .split("/")
    .findIndex((segment) => REVISION_RE.test(segment));
}

/**
 * Check a README URL with the rules of xila-package: HTTPS, at most 256
 * bytes, no query, fragment or backslash, and one path segment that is a
 * full commit identifier.
 */
export function isPinnedReadmeUrl(value) {
  if (
    typeof value !== "string" ||
    new TextEncoder().encode(value).length > MAXIMUM_URL_BYTES ||
    /[?#\\\s]/.test(value) ||
    !value.startsWith("https://")
  ) {
    return false;
  }
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname !== "" &&
      revisionSegment(url) > 0
    );
  } catch {
    return false;
  }
}

/** Parse a desk icon: 1 to 8 characters and an RGB color, as `#rrggbb`. */
export function parseIcon(raw) {
  if (
    !isRecord(raw) ||
    typeof raw.text !== "string" ||
    raw.text.trim() === "" ||
    [...raw.text].length > MAXIMUM_ICON_CHARACTERS ||
    CONTROL_CHARACTER_RE.test(raw.text) ||
    !Array.isArray(raw.color) ||
    raw.color.length !== 3 ||
    !raw.color.every(
      (value) => Number.isInteger(value) && value >= 0 && value <= 255,
    )
  ) {
    throw new Error("Invalid desk icon.");
  }
  return {
    text: raw.text,
    color: `#${raw.color.map((value) => value.toString(16).padStart(2, "0")).join("")}`,
  };
}

/** Return whether `value` is a valid presentation document path. */
export function isPresentationPath(value) {
  return (
    typeof value === "string" &&
    value.length <= MAXIMUM_PRESENTATION_PATH_LENGTH &&
    PRESENTATION_PATH_RE.test(value)
  );
}

/**
 * Parse a presentation document. `expected` gives the package identifier
 * and version that the catalog names; the document must match them.
 */
export function parsePresentation(raw, expected = {}) {
  if (!isRecord(raw) || raw.format_version !== 1) {
    throw new Error("Unsupported presentation document.");
  }
  if (
    typeof raw.name !== "string" ||
    !PACKAGE_NAME_RE.test(raw.name) ||
    typeof raw.version !== "string" ||
    !PACKAGE_VERSION_RE.test(raw.version)
  ) {
    throw new Error("Presentation document has an invalid package identity.");
  }
  if (
    (expected.name !== undefined && raw.name !== expected.name) ||
    (expected.version !== undefined && raw.version !== expected.version)
  ) {
    throw new Error("Presentation document names another package version.");
  }
  let readme = null;
  if (raw.readme !== undefined && raw.readme !== null) {
    const { url, size, sha256 } = isRecord(raw.readme) ? raw.readme : {};
    if (
      !isPinnedReadmeUrl(url) ||
      !Number.isInteger(size) ||
      size < 1 ||
      size > MAXIMUM_README_BYTES ||
      typeof sha256 !== "string" ||
      !SHA256_RE.test(sha256)
    ) {
      throw new Error("Presentation document has an invalid README pin.");
    }
    readme = { url, size, sha256 };
  }
  const icon =
    raw.icon === undefined || raw.icon === null ? null : parseIcon(raw.icon);
  return { name: raw.name, version: raw.version, readme, icon };
}

/** Fetch and parse the presentation document at `path` of the registry. */
export async function fetchPresentation({
  registryUrl,
  path,
  expected,
  fetchImpl = fetch,
  signal,
}) {
  if (!isPresentationPath(path)) {
    throw new Error("Invalid presentation document path.");
  }
  const url = new URL(path, `${registryUrl.replace(/\/+$/, "")}/`);
  let response;
  try {
    response = await fetchImpl(url.href, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}.`);
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(
      `Failed to fetch the presentation document: ${error.message}`,
    );
  }
  return parsePresentation(await response.json(), expected);
}

/** Read at most `limit` bytes of a response body, or throw. */
async function readBounded(response, limit) {
  if (!response.body?.getReader) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > limit) throw new Error("The README is too large.");
    return bytes;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > limit) {
      await reader.cancel();
      throw new Error("The README is larger than its pinned size.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

/**
 * Download the README that `readme` pins and return its text. Throw when its
 * size or SHA-256 differs from the pin, or when it is not UTF-8.
 */
export async function fetchVerifiedReadme(
  readme,
  { fetchImpl = fetch, signal, subtle = globalThis.crypto?.subtle } = {},
) {
  if (!subtle) throw new Error("This browser cannot compute SHA-256.");
  let response;
  try {
    response = await fetchImpl(readme.url, {
      signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}.`);
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(`Failed to fetch the README: ${error.message}`);
  }
  const bytes = await readBounded(response, readme.size);
  if (bytes.length !== readme.size) {
    throw new Error("The README does not have its pinned size.");
  }
  const digest = new Uint8Array(await subtle.digest("SHA-256", bytes));
  const hex = [...digest]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  if (hex !== readme.sha256) {
    throw new Error("The README does not have its pinned SHA-256.");
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("The README is not UTF-8.");
  }
}
