/*
 * Presentation document of a package version (package_manager decision
 * record 0027). The registry signs it and serves it at
 * `presentation/<identifier path>/<version>.json`. It pins the README by
 * HTTPS URL, size and SHA-256, and the URL names the full commit of the
 * release. It also gives the desk icon. This module reads the document and
 * downloads the README with a check of its size and SHA-256.
 */

const REQUEST_TIMEOUT_MILLISECONDS = 15_000;
const MAXIMUM_PRESENTATION_BYTES = 1024;
const PRESENTATION_SCHEMA =
  "https://raw.githubusercontent.com/xila-project/package_manager/main/schemas/package-presentation.schema.json";

/** Largest README that a presentation document can pin. */
export const MAXIMUM_README_BYTES = 32 * 1024;
const MAXIMUM_URL_BYTES = 256;
const MAXIMUM_ICON_CHARACTERS = 8;
const PACKAGE_NAME_RE =
  /^[a-z0-9](?:[a-z0-9_-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9_-]{0,61}[a-z0-9])?){2,}$/;
const PACKAGE_VERSION_RE = /^[A-Za-z0-9.+-]{1,64}$/;
const SHA256_RE = /^[0-9a-f]{64}$/;
const REVISION_RE = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const CONTROL_CHARACTER_RE = /[\u0000-\u001f\u007f-\u009f]/;

export const PRESENTATION_PATH_RE =
  /^presentation\/[a-z0-9_-]+(?:\/[a-z0-9_-]+){2,}\/[A-Za-z0-9.+-]{1,64}\.json$/;
export const MAXIMUM_PRESENTATION_PATH_LENGTH = 512;

function hasOnlyFields(value, fields) {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => fields.includes(key))
  );
}

/** The commit follows the owner and repository in a pinned URL. */
export function revisionSegment(url) {
  return REVISION_RE.test(url.pathname.split("/")[3]) ? 3 : -1;
}

/** Check the literal path before URL parsing can remove dot segments. */
export function isPinnedReadmeUrl(value) {
  if (
    typeof value !== "string" ||
    value.length > MAXIMUM_URL_BYTES ||
    !value.startsWith("https://")
  ) {
    return false;
  }
  const [host, ...path] = value.slice("https://".length).split("/");
  // The format permits only ASCII, so the length in bytes equals the string length.
  return (
    /^[a-z0-9.-]+$/.test(host) &&
    path.length >= 4 &&
    REVISION_RE.test(path[2]) &&
    path.every(
      (segment) =>
        segment !== "." &&
        segment !== ".." &&
        /^[A-Za-z0-9._~!$&'()*+,;=:@-]+$/.test(segment),
    ) &&
    URL.canParse(value) &&
    new URL(value).hostname === host
  );
}

/** Select the text with the higher contrast from the relative luminance. */
export function iconTextColor(color) {
  const [red, green, blue] = [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(color.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05)
    ? "black"
    : "white";
}

/** Parse a desk icon: 1 to 8 characters and an RGB color, as `#rrggbb`. */
export function parseIcon(raw) {
  if (
    !hasOnlyFields(raw, ["text", "color"]) ||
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
  if (
    !hasOnlyFields(raw, [
      "$schema",
      "format_version",
      "name",
      "version",
      "readme",
      "icon",
    ]) ||
    (raw.$schema != null && raw.$schema !== PRESENTATION_SCHEMA) ||
    raw.format_version !== 1
  ) {
    throw new Error("Unsupported presentation document.");
  }
  if (
    typeof raw.name !== "string" ||
    raw.name.length > 96 ||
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
    const { url, size, sha256 } = hasOnlyFields(raw.readme, [
      "url",
      "size",
      "sha256",
    ])
      ? raw.readme
      : {};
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
  const bytes = await fetchBounded(
    fetchImpl,
    url.href,
    { signal },
    "presentation document",
    MAXIMUM_PRESENTATION_BYTES,
  );
  let raw;
  try {
    if (!bytes)
      throw new Error("The presentation document exceeds 1024 bytes.");
    raw = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (cause) {
    throw new Error("Failed to read the presentation document.", { cause });
  }
  return parsePresentation(raw, expected);
}

async function fetchBounded(fetchImpl, url, options, name, limit) {
  try {
    const response = await fetchImpl(url, options);
    if (!response.ok) throw new Error(`HTTP ${response.status}.`);
    return await readBounded(response, limit);
  } catch (cause) {
    const timedOut =
      cause.name === "TimeoutError" ||
      options.signal?.reason?.name === "TimeoutError";
    if (options.signal?.aborted && !timedOut) throw cause;
    const reason = timedOut ? "The request timed out." : cause.message;
    throw new Error(`Failed to fetch the ${name}: ${reason}`, { cause });
  }
}

/** Read at most `limit` bytes. Return null if the body exceeds the limit. */
async function readBounded(response, limit) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Missing response body.");
  const bytes = new Uint8Array(limit);
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return bytes.subarray(0, length);
    if (length + value.length > limit) {
      await reader.cancel();
      return null;
    }
    bytes.set(value, length);
    length += value.length;
  }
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
  const bytes = await fetchBounded(
    fetchImpl,
    readme.url,
    {
      signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    },
    "README",
    readme.size,
  );
  if (!bytes) throw new Error("The README is larger than its pinned size.");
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

/** Share pending and successful loads within one catalog. Retry failures on the next visit. */
export function createReadmeLoader(registryUrl, fetchImpl = fetch) {
  const readmes = new Map();
  return ({ name, latestVersion: version, presentationPath: path }) => {
    const key = JSON.stringify([name, version, path]);
    if (!readmes.has(key)) {
      const pending = fetchPresentation({
        registryUrl,
        path,
        expected: { name, version },
        fetchImpl,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS),
      }).then(async ({ readme }) => {
        if (!readme) return null;
        const text = await fetchVerifiedReadme(readme, {
          fetchImpl,
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS),
        });
        return { text, url: readme.url };
      });
      readmes.set(key, pending);
      pending.catch(() => readmes.delete(key));
    }
    return readmes.get(key);
  };
}
