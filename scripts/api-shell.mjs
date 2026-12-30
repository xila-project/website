import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { fromHtml } from "hast-util-from-html";

// The glue that the build adds to every rustdoc page under /api/: a script
// that shows the page in the frame page of the site and keeps the themes in
// agreement (scripts/api-shell/shell.js), and a style sheet that maps the
// rustdoc colours and fonts to the site (scripts/api-shell/shell.css). The
// colours of the item kinds come from the palette that public/styles/
// api-colors.css defines once for the whole site. Rustdoc writes complete
// HTML pages; the build only post-processes them, so that Core and
// Applications stay the only owners of the rustdoc flags.

const ASSETS = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "api-shell",
);

/** The directory of the injected files, relative to the API directory. */
export const SHELL_DIRECTORY = "xila-shell";

// The API directory of the site. Keep in sync with API_ROOT of
// scripts/api-shell/shell.js.
const API_BASE = "/api";

const CHARSET = /<meta charset="utf-8">/i;
const RUSTDOC_PAGE = /<meta name="rustdoc-vars"/;
const ICONS = /<link rel="(?:alternate )?icon"[^>]*>/g;
const BODY = /<body\b[^>]*>/;

// The start of the one inline script of rustdoc.
const INLINE_START = 'if(window.location.protocol!=="file:")';
// The "Back" link of the settings and help pages of rustdoc has a script in
// its attributes. shell.js serves the link instead.
const BACK_LINK =
  '<a id="back" href="javascript:void(0)" onclick="history.back();">';

/**
 * The pages permit only the scripts that the website serves, and the one
 * inline script of rustdoc. That script names files relative to its page, so
 * each page has its own hash.
 */
function inlineScriptHash(html) {
  const inline = [];
  const visit = (node) => {
    const properties = Object.entries(node.properties ?? {});
    if (
      properties.some(
        ([name, value]) =>
          /^on[A-Z]/.test(name) || /^\s*javascript:/i.test(String(value)),
      )
    )
      throw new Error("Unexpected script in an attribute of a rustdoc page");
    // The browser does not run the JSON data of rustdoc.
    if (
      node.tagName === "script" &&
      node.properties.src === undefined &&
      node.properties.type !== "text/json"
    )
      inline.push(node.children.map((child) => child.value).join(""));
    for (const child of node.children ?? []) visit(child);
    if (node.content) visit(node.content);
  };
  visit(fromHtml(html));
  if (inline.length !== 1 || !inline[0].startsWith(INLINE_START))
    throw new Error(
      "Unexpected inline scripts: expected only the one of rustdoc",
    );
  return createHash("sha256").update(inline[0]).digest("base64");
}

/**
 * Adds the glue to one rustdoc page. Returns `null` for files that are not
 * rustdoc pages, such as the redirect pages of re-exported items.
 */
export function applyShellToPage(html) {
  if (!RUSTDOC_PAGE.test(html)) return null;
  // A rustdoc page that the patterns do not match means that rustdoc changed
  // its output: fail instead of publishing pages without the glue.
  if (!CHARSET.test(html) || !BODY.test(html) || !html.includes("</head>"))
    throw new Error(
      "Unexpected rustdoc page structure: no <meta charset>, </head> or <body>",
    );
  const page = html.replace(BACK_LINK, '<a id="back" href="#">');
  const policy =
    `<meta http-equiv="Content-Security-Policy" ` +
    `content="script-src 'self' 'sha256-${inlineScriptHash(page)}'">`;
  const assets = `${API_BASE}/${SHELL_DIRECTORY}`;
  // The script must run before rustdoc's storage script, which applies the
  // stored theme as soon as it loads in the head.
  return page
    .replace(
      CHARSET,
      (tag) => `${tag}${policy}<script src="${assets}/shell.js"></script>`,
    )
    .replace(ICONS, "")
    .replace(
      "</head>",
      `<link rel="icon" type="image/svg+xml" href="/images/favicon.svg">` +
        `<link rel="stylesheet" href="/fonts/fonts.css">` +
        `<link rel="stylesheet" href="/styles/api-colors.css">` +
        `<link rel="stylesheet" href="${assets}/shell.css"></head>`,
    );
}

function htmlFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return htmlFiles(full);
    return entry.name.endsWith(".html") ? [full] : [];
  });
}

/** Adds the glue to every rustdoc page under `directory`. */
export function applyShell(directory) {
  let pages = 0;
  for (const file of htmlFiles(directory)) {
    let html;
    try {
      html = applyShellToPage(fs.readFileSync(file, "utf8"));
    } catch (error) {
      throw new Error(`${file}: ${error.message}`);
    }
    if (html === null) continue;
    fs.writeFileSync(file, html);
    pages += 1;
  }
  if (pages === 0) throw new Error(`No rustdoc page found under ${directory}`);
  return pages;
}

/** Copies the shared files into the API directory. */
export function writeShellAssets(apiDirectory) {
  const destination = path.join(apiDirectory, SHELL_DIRECTORY);
  fs.rmSync(destination, { recursive: true, force: true });
  fs.cpSync(ASSETS, destination, { recursive: true });
}
