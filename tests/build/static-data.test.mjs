import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import test from "node:test";
import { toString } from "hast-util-to-string";
import {
  BOARD_FEATURES,
  BOARD_PROFILES,
  TESTED_BOARDS,
  boardFeatureNames,
} from "../../src/data/hardware.ts";
import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";
import { readStagedRelease } from "../../scripts/board-release.mjs";
import { findChip, listBoards } from "../../scripts/board-targets.mjs";

const read = (path) => readFileSync(`dist/${path}`, "utf8");
const index = JSON.parse(read("xila.json"));
const site = new URL(index.documentation[0].url).origin;
// Pages that replace the title of the browser tab and of search results.
const SEARCH_PAGES = [
  "/",
  "/why-xila/",
  "/hardware/",
  "/tutorials/browser/",
  "/packages/",
];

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
    const title = select("head title", document).children[0].value;
    const description = select('meta[name="description"]', document).properties
      .content;
    if (SEARCH_PAGES.includes(new URL(url).pathname)) {
      // A title and a description for search results, which cut longer text.
      assert.notEqual(title, `${page.title} | Xila`, url);
      assert.ok(title.length <= 60, `${url}: ${title}`);
      assert.ok(description.length <= 155, `${url}: ${description}`);
      assert.equal(
        select('meta[property="og:title"]', document).properties.content,
        title.replace(/ \| Xila$/, ""),
      );
    } else assert.equal(title.split(" | ")[0], page.title);
    assert.equal(description, page.description);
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

// The theme draws the title row. A change of its markup drops the line for
// phones without an error.
test("a documentation page says what Xila is, on each screen width", () => {
  const document = fromHtml(read("reference/firmware-size/index.html"));
  for (const selector of [".docs-nav > .about-xila", ".about-xila-wide"])
    assert.equal(
      select(selector, document)?.properties.href,
      "/why-xila/",
      selector,
    );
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
  for (const name of Object.keys(JSON.parse(catalog.properties.dataCardFacts)))
    assert.ok(names.has(name), name);
});

test("the overview, home page and reference share the board targets", () => {
  const overview = fromHtml(read("hardware/index.html"));
  const home = fromHtml(read("index.html"));
  const reference = fromHtml(read("reference/supported-hardware/index.html"));
  const [hardware, emulated, builds, guests] = selectAll(
    "#platforms .targets dd",
    home,
  ).map((cell) => toString(cell).trim().split(", "));
  const rows = selectAll("tbody tr", select("table", reference)).map((row) =>
    selectAll("th, td", row).map((cell) => toString(cell).trim()),
  );
  assert.equal(rows.length, listBoards().length);
  assert.deepEqual(
    selectAll(".hardware-card", select(".hardware-cards", overview)).map(
      (card) => toString(select(".hardware-status", card)).trim(),
    ),
    TESTED_BOARDS.map(() => "Tested on hardware"),
  );
  const boards = listBoards();
  for (const board of boards) {
    const chip = findChip(board.chip).name;
    const profile = BOARD_PROFILES[board.identifier];
    const statuses = boards
      .filter((entry) => entry.chip === board.chip)
      .map((entry) => BOARD_PROFILES[entry.identifier].status);
    const expectedGroup = statuses.includes("Tested on hardware")
      ? hardware
      : statuses.includes("Renode emulator")
        ? emulated
        : builds;
    // The first row names the tested boards, each with its chip.
    const holds = (group) =>
      group.some((entry) => entry === chip || entry.endsWith(` (${chip})`));
    assert.ok(holds(expectedGroup), chip);
    assert.equal([hardware, emulated, builds].filter(holds).length, 1, chip);
    assert.equal(
      hardware.includes(`${board.name} (${chip})`),
      profile.status === "Tested on hardware",
      board.name,
    );
    if (BOARD_FEATURES[board.identifier].webAssembly)
      assert.ok(guests.includes(chip), chip);
    const card = select(`#board-${board.identifier}`, overview);
    assert.ok(toString(card).includes(board.name), board.name);
    assert.equal(
      toString(select(".hardware-status", card)).trim(),
      profile.status,
    );
    // Only a tested board shows a hardware result and marks the capabilities
    // without one.
    const tested = profile.status === "Tested on hardware";
    assert.equal(toString(card).includes("Last hardware result"), tested);

    const row = rows.find(([name]) => name === board.name);
    assert.deepEqual(row, [
      board.name,
      chip,
      profile.flash,
      profile.memory ?? "Unknown",
      profile.status,
    ]);
    const record = TESTED_BOARDS.find((entry) => entry.name === board.name);
    const expectedMarks = record
      ? boardFeatureNames(board.identifier).filter(
          (feature) => !record.recordedFeatures[feature],
        )
      : [];
    const marks = selectAll(".unrecorded", card).map((mark) => toString(mark));
    assert.deepEqual(
      marks,
      expectedMarks.map((feature) => `${feature}, no hardware result`),
      board.name,
    );
    if (record) {
      assert.ok(
        select(
          `.hardware-evidence a[href="https://github.com/xila-project/platforms/pull/${record.testPullRequest}"]`,
          card,
        ),
        board.name,
      );
      assert.equal(chip, record.processor);
      if (record.ram) assert.ok(row[3].includes(record.ram));
    }
  }
});

test("the home page counts the packages of the catalog, not the captures", () => {
  const home = fromHtml(read("index.html"));
  const heading = toString(select("#applications h2", home));
  if (index.catalogVersion === null) assert.doesNotMatch(heading, /\d/);
  else
    assert.match(
      heading.trim(),
      new RegExp(`^${index.packages.length} applications\\b`),
    );
});
