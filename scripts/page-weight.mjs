// Page weight budget (decision record 0032): the bytes that a visitor
// transfers to load one page of the built site. The check reads the build
// output only. It runs no browser and needs no network access.
//
// Usage: node scripts/page-weight.mjs [build directory] [--top <count>]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import zlib from "node:zlib";

import { fromHtml } from "hast-util-from-html";

// 256 KiB, in bytes.
export const PAGE_WEIGHT_BUDGET = 256 * 1024;

// Pages that the budget does not apply to, with the reason. The paths are
// relative to the build directory, with "/" separators.
export const EXCLUDED_PAGES = [
  {
    pattern: /^api\/(host|guest)\//,
    reason:
      "rustdoc generates the API reference pages and their assets; the site does not control them",
  },
];

// GitHub Pages compresses these types with gzip (response headers checked
// on 15 December 2026). The other files (fonts, raster images) are counted
// at their size on disk.
const COMPRESSED_EXTENSIONS = new Set([
  ".html",
  ".css",
  ".js",
  ".mjs",
  ".json",
  ".svg",
  ".wasm",
]);

function htmlFiles(directory, root = directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return htmlFiles(full, root);
    return entry.name.endsWith(".html")
      ? [path.relative(root, full).split(path.sep).join("/")]
      : [];
  });
}

/** The transferred size of one file: gzip for text types, else the size. */
export function transferredSize(file) {
  const content = fs.readFileSync(file);
  return COMPRESSED_EXTENSIONS.has(path.extname(file).toLowerCase())
    ? zlib.gzipSync(content).length
    : content.length;
}

function attribute(tag, name) {
  const match = tag.match(
    new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"),
  );
  return match ? (match[1] ?? match[2] ?? match[3]) : undefined;
}

// The HTML without its comments. A scan, not a replacement, so that a
// comment that a removal would join from two parts cannot remain.
function withoutComments(html) {
  let result = "";
  let position = 0;
  for (;;) {
    const start = html.indexOf("<!--", position);
    if (start < 0) return result + html.slice(position);
    result += html.slice(position, start);
    const end = html.indexOf("-->", start + 4);
    if (end < 0) return result;
    position = end + 3;
  }
}

/**
 * The resources that the HTML of a page loads without a user action:
 * stylesheets (except print stylesheets), preloaded files, the icon,
 * scripts and images, lazy images included. Inline content is part of the
 * HTML. Frames are separate documents and are not followed.
 */
export function htmlResources(html) {
  const found = [];
  const content = withoutComments(html);
  for (const [tag] of content.matchAll(/<link\b[^>]*>/gi)) {
    const relation = (attribute(tag, "rel") ?? "").toLowerCase().split(/\s+/);
    const href = attribute(tag, "href");
    if (!href) continue;
    if (relation.includes("stylesheet")) {
      if ((attribute(tag, "media") ?? "").trim().toLowerCase() === "print")
        continue;
      found.push(href);
    } else if (
      relation.some((value) =>
        ["preload", "modulepreload", "icon"].includes(value),
      )
    ) {
      found.push(href);
    }
  }
  for (const [tag] of content.matchAll(/<(script|img)\b[^>]*>/gi)) {
    const source = attribute(tag, "src");
    if (source) found.push(source);
    // Count the largest candidate of a source set: the measure is an upper
    // bound, so it does not depend on the screen of the visitor.
    const sourceSet = attribute(tag, "srcset");
    if (sourceSet) found.push(...largestCandidate(sourceSet));
  }
  return found;
}

function largestCandidate(sourceSet) {
  const candidates = sourceSet
    .split(",")
    .map((candidate) => candidate.trim().split(/\s+/))
    .filter(([url]) => url)
    .map(([url, descriptor = "1x"]) => ({
      url,
      value: Number.parseFloat(descriptor) || 1,
    }));
  if (candidates.length === 0) return [];
  return [candidates.reduce((a, b) => (b.value > a.value ? b : a)).url];
}

/** Static imports of a JavaScript module. Dynamic import() is not followed. */
export function scriptImports(source) {
  return [
    ...source.matchAll(
      /(?:^|[;\s}])import\s*(?:[\w$*{}\s,]+from\s*)?["']([^"']+)["']/g,
    ),
    ...source.matchAll(
      /(?:^|[;\s}])export\s*[\w$*{}\s,]+from\s*["']([^"']+)["']/g,
    ),
  ].map((match) => match[1]);
}

/** The static imports and the import() addresses of a script. */
export function moduleReferences(source) {
  return [...scriptImports(source), ...dynamicImports(source)];
}

// import() with an address that is a plain string.
function dynamicImports(source) {
  return [
    ...source.matchAll(
      /\bimport\s*\(\s*(?:"([^"\n]*)"|'([^'\n]*)'|`([^`$]*)`)/g,
    ),
  ].map((match) => match[1] ?? match[2] ?? match[3]);
}

/**
 * The addresses of the scripts that a page runs: script files and the
 * imports of inline scripts. The HTML is parsed as a browser parses it.
 */
export function scriptSources(html) {
  const found = [];
  const visit = (node) => {
    if (node.tagName === "script") {
      const { src, href, xLinkHref, type = "" } = node.properties;
      const address = src ?? href ?? xLinkHref;
      const text = () => node.children.map((child) => child.value).join("");
      if (address !== undefined) found.push(String(address));
      else if (/^module$/i.test(type)) found.push(...moduleReferences(text()));
      else if (/^$|javascript|ecmascript/i.test(type))
        found.push(...dynamicImports(text()));
    }
    for (const child of node.children ?? []) visit(child);
    if (node.content) visit(node.content);
  };
  visit(fromHtml(html));
  return found;
}

/** Fonts and images that a stylesheet references with url() or @import. */
export function stylesheetResources(source) {
  return [
    ...source.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)/g),
    ...source.matchAll(/@import\s+["']([^"']+)["']/g),
  ]
    .map((match) => match[1] ?? match[2] ?? match[3])
    .filter((url) => url && !url.startsWith("data:") && !url.startsWith("#"));
}

function resolveLocal(from, reference) {
  const base = new URL(
    "https://site.invalid/" + from.split(path.sep).join("/"),
  );
  const target = new URL(reference, base);
  if (target.origin !== "https://site.invalid")
    return { external: target.href };
  let relative = decodeURIComponent(target.pathname).replace(/^\//, "");
  if (relative === "" || relative.endsWith("/")) relative += "index.html";
  return { file: relative };
}

/**
 * Measure one page. Returns the total transferred bytes, the files counted
 * and the references to other origins, which the measure cannot count.
 */
export function measurePage(output, page) {
  const counted = new Map();
  const external = new Set();
  const missing = new Set();
  const pending = [{ file: page, kind: "html" }];
  while (pending.length > 0) {
    const { file, kind } = pending.pop();
    if (counted.has(file)) continue;
    const full = path.join(output, file);
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
      missing.add(file);
      continue;
    }
    counted.set(file, transferredSize(full));
    const extension = path.extname(file).toLowerCase();
    let references = [];
    if (kind === "html") {
      references = htmlResources(fs.readFileSync(full, "utf8"));
    } else if (extension === ".js" || extension === ".mjs") {
      references = scriptImports(fs.readFileSync(full, "utf8"));
    } else if (extension === ".css") {
      references = stylesheetResources(fs.readFileSync(full, "utf8"));
    }
    for (const reference of references) {
      const target = resolveLocal(file, reference);
      if (target.external) external.add(target.external);
      else pending.push({ file: target.file, kind: "resource" });
    }
  }
  let total = 0;
  for (const size of counted.values()) total += size;
  return {
    page,
    total,
    files: [...counted].map(([file, size]) => ({ file, size })),
    external: [...external],
    missing: [...missing],
  };
}

export function exclusionOf(page) {
  return EXCLUDED_PAGES.find(({ pattern }) => pattern.test(page));
}

/** Measure every page of a build, heaviest first. */
export function measureBuild(output) {
  return htmlFiles(output)
    .map((page) => ({
      ...measurePage(output, page),
      excluded: exclusionOf(page),
    }))
    .sort((a, b) => b.total - a.total);
}

export function formatKibibytes(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

function main() {
  const argumentsList = process.argv.slice(2);
  const topIndex = argumentsList.indexOf("--top");
  const top = topIndex >= 0 ? Number(argumentsList[topIndex + 1]) : 10;
  const positional =
    topIndex >= 0
      ? argumentsList.filter(
          (_, index) => index !== topIndex && index !== topIndex + 1,
        )
      : argumentsList;
  const output = path.resolve(positional[0] ?? "dist");
  if (!fs.existsSync(output)) throw new Error(`${output} does not exist`);

  const results = measureBuild(output);
  const measured = results.filter((result) => !result.excluded);
  const over = measured.filter((result) => result.total > PAGE_WEIGHT_BUDGET);
  const external = new Set(measured.flatMap((result) => result.external));
  const missing = new Set(measured.flatMap((result) => result.missing));

  console.log(
    `Page weight: ${measured.length} pages measured, budget ${formatKibibytes(PAGE_WEIGHT_BUDGET)} each (decision record 0032).`,
  );
  console.log(`Heaviest pages:`);
  for (const result of measured.slice(0, top)) {
    console.log(
      `  ${formatKibibytes(result.total).padStart(10)}  ${result.page}`,
    );
  }
  const excluded = results.filter((result) => result.excluded);
  if (excluded.length > 0)
    console.log(`Not measured: ${excluded.length} pages (API reference).`);
  if (external.size > 0)
    console.log(
      `Not counted, on other origins: ${[...external].sort().join(", ")}`,
    );
  for (const file of [...missing].sort())
    console.log(
      `::warning::A page references ${file}, which the build does not contain.`,
    );

  if (over.length > 0) {
    for (const result of over) {
      console.log(
        `::error::${result.page} transfers ${formatKibibytes(result.total)}, more than the budget of ${formatKibibytes(PAGE_WEIGHT_BUDGET)}.`,
      );
      for (const { file, size } of [...result.files]
        .sort((a, b) => b.size - a.size)
        .slice(0, 5))
        console.log(`  ${formatKibibytes(size).padStart(10)}  ${file}`);
    }
    process.exitCode = 1;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
