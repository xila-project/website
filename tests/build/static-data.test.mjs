import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import test from "node:test";
import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";
import { readStagedRelease } from "../../scripts/board-release.mjs";
import { findChip, listBoards } from "../../scripts/board-targets.mjs";

const read = (path) => readFileSync(`dist/${path}`, "utf8");
const index = JSON.parse(read("xila.json"));
const site = new URL(index.documentation[0].url).origin;

test("each Starlight article has one indexed Markdown alternate", () => {
  assert.equal(index.schemaVersion, 1);
  const pages = new Map(index.documentation.map((page) => [page.url, page]));
  assert.equal(pages.size, index.documentation.length);
  for (const path of globSync("**/index.html", {
    cwd: "dist",
    exclude: ["api/host/**", "api/guest/**"],
  })) {
    const html = read(path);
    if (!html.includes('class="sl-markdown-content"')) continue;
    const document = fromHtml(html);
    const url = new URL(path.slice(0, -"index.html".length), site).href;
    const page = pages.get(url);
    assert.ok(page, url);
    assert.equal(
      select("head title", document).children[0].value.split(" | ")[0],
      page.title,
    );
    assert.equal(
      select('meta[name="description"]', document).properties.content,
      page.description,
    );
    assert.equal(page.markdownUrl, new URL("index.md", url).href);
    const alternates = selectAll(
      'head link[rel="alternate"][type="text/markdown"]',
      document,
    );
    assert.deepEqual(
      alternates.map((link) => link.properties.href),
      [page.markdownUrl],
    );
    const markdown = read(path.replace(/html$/, "md"));
    assert.ok(
      markdown.startsWith(
        `# ${page.title}\n\n<${url}>\n\n${page.description}\n`,
      ),
      url,
    );
    assert.doesNotMatch(markdown, /<!--|<script\b|\[\]\(#/i);
    pages.delete(url);
  }
  assert.deepEqual([...pages.keys()], []);
});

test("the reading list resolves and the full download includes every page in order", () => {
  const reading = read("llms.txt");
  assert.match(reading, /^# Xila\n\n> .+\n\n## /);
  const links = [...reading.matchAll(/^- \[(.+?)\]\((.+?)\)(?:: (.+))?$/gm)];
  assert.ok(links.length > 2);
  const pages = new Map(
    index.documentation.map((page) => [page.markdownUrl, page]),
  );
  for (const [, title, url, description] of links) {
    if (url === site + "/llms-full.txt" || url === site + "/xila.json")
      continue;
    const page = pages.get(url);
    assert.ok(page, url);
    assert.equal(page.title, title);
    assert.equal(page.description, description);
  }
  const full = read("llms-full.txt");
  assert.equal(
    full,
    index.documentation
      .map((page) => read(new URL(page.markdownUrl).pathname.slice(1)))
      .join("\n---\n\n"),
  );
  assert.ok(
    Buffer.byteLength(full) <= 1024 * 1024,
    "Review the full download size in decision 0042",
  );
});

test("the board list matches the flasher and the staged release", () => {
  const staged = readStagedRelease()?.boards ?? [];
  const boards = listBoards();
  assert.equal(index.boards.length, boards.length);
  for (const {
    identifier,
    name,
    architecture,
    chip,
    reference,
    release,
  } of boards) {
    assert.deepEqual(
      index.boards.find((board) => board.identifier === identifier),
      {
        identifier,
        name,
        architecture,
        chip,
        rustTarget: findChip(chip).rustTarget,
        reference: !!reference,
        available: !!release && staged.includes(identifier),
      },
    );
  }
});

test("catalog entries link to their detail pages and report snapshot availability", () => {
  assert.equal(typeof index.catalogComplete, "boolean");
  if (index.catalogVersion === null) {
    assert.equal(index.catalogComplete, false);
    assert.deepEqual(index.packages, []);
  } else
    assert.ok(
      Number.isInteger(index.catalogVersion) && index.catalogVersion > 0,
    );
  const names = new Set();
  for (const entry of index.packages) {
    assert.ok(entry.name && !names.has(entry.name));
    names.add(entry.name);
    assert.equal(
      entry.url,
      site + "/packages/?package=" + encodeURIComponent(entry.name),
    );
    assert.ok(entry.latestVersion && entry.targets.length);
    assert.ok(entry.summary === null || typeof entry.summary === "string");
  }
  const catalog = select(
    "[data-package-catalog]",
    fromHtml(read("packages/index.html")),
  );
  for (const name of Object.keys(
    JSON.parse(catalog.properties.dataArchiveSizes),
  ))
    assert.ok(names.has(name), name);
});
