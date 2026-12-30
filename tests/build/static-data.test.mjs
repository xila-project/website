import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import test from "node:test";
import { toString } from "hast-util-to-string";
import {
  BOARD_PROFILES,
  TESTED_BOARDS,
  boardFeatureNames,
} from "../../src/data/hardware.ts";
import { formatBinarySize } from "../../scripts/package-registry.mjs";
import { stalePreviews } from "../../src/data/package-previews.ts";
import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";
import { readStagedRelease } from "../../scripts/board-release.mjs";
import { findChip, listBoards } from "../../scripts/board-targets.mjs";
import { DIRECTORY, GITHUB, MATRIX } from "../../src/data/site.ts";

const read = (path) => readFileSync(`dist/${path}`, "utf8");
const index = JSON.parse(read("xila.json"));
const site = new URL(index.documentation[0].url).origin;
// Pages that replace the title of the browser tab and of search results.
const SEARCH_PAGES = [
  "/",
  "/compare/",
  "/reference/supported-hardware/",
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

// The Markdown file has the values of the tables. The source has templates.
test("the copy button of a page does not hold the source of the page", () => {
  const html = read("reference/firmware-size/index.html");
  const button = select(".copy-page-action", fromHtml(html));
  assert.ok(button);
  assert.equal(button.properties.dataContent, undefined);
  assert.doesNotMatch(html, /\{measurements\./);
  assert.doesNotMatch(
    read("reference/firmware-size/index.md"),
    /\{measurements\./,
  );
});

// Decision record 0067: only the footer says it, on each screen width.
// Decision record 0072: one line below the documentation, the directory below
// each other page.
test("each footer has its links", () => {
  const links = (page) =>
    selectAll(".xila-footer a", fromHtml(read(page))).map(
      ({ properties }) => properties.href,
    );
  const line = links("reference/firmware-size/index.html");
  for (const href of ["/about/", "/legal-notice/", GITHUB, MATRIX])
    assert.ok(line.includes(href), href);
  const directory = links("index.html");
  for (const { links } of DIRECTORY)
    for (const { href } of links) assert.ok(directory.includes(href), href);
  assert.ok(directory.includes("/legal-notice/"));
});

// Decision record 0067: the headline is the title, and no other title is hidden.
test("each landing page has one visible title", () => {
  for (const [page, title] of [
    ["index.html", /^A complete operating system/],
    ["compare/index.html", /^Compare Xila/],
    ["packages/index.html", /^Ship one application at a time/],
  ]) {
    const titles = selectAll("h1", fromHtml(read(page)));
    assert.equal(titles.length, 1, page);
    assert.match(toString(titles[0]).trim(), title);
    assert.equal(titles[0].properties.ariaHidden, undefined, page);
  }
});

// Decision record 0060: the page that the first action opens leads to a mail.
test("the integration guide opens with the tests and a mail with questions", () => {
  const document = fromHtml(read("explanation/integration-work/index.html"));
  // The title repeats the action that opens the page.
  assert.equal(
    toString(select("h1", document)).trim(),
    toString(
      select(
        '.page-top a[href="/explanation/integration-work/"]',
        fromHtml(read("index.html")),
      ),
    ).trim(),
  );
  const headings = selectAll(".sl-markdown-content h2", document);
  assert.deepEqual(
    headings.slice(0, 2).map((heading) => heading.properties.id),
    ["your-tests", "ask-about-your-device"],
  );
  const mail = select('a.xila-action[href^="mailto:"]', document);
  const address = new URL(mail.properties.href);
  assert.ok(address.searchParams.get("subject"));
  assert.match(address.searchParams.get("body"), /panel controller/);
  assert.equal(toString(mail), "Write to contact@xila.dev");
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

// A new package version must not stop a deployment or a pull request, so this
// test only warns there. The weekly run of check.yml sets the variable and fails.
test("the package requirements follow the registry", (t) => {
  const stale = stalePreviews(index.packages);
  for (const line of stale) {
    const text = `Read the README and update src/data/package-previews.ts: ${line}`;
    if (process.env.GITHUB_ACTIONS)
      console.log(`::warning title=Package requirements::${text}`);
    else t.diagnostic(`warning: ${text}`);
  }
  if (process.env.XILA_REQUIRE_CURRENT_PREVIEWS === "1")
    assert.deepEqual(stale, []);
});

test("the catalog and the home page give one size for the firmware", () => {
  const figure = select(
    "[data-packages-hero] figure",
    fromHtml(read("packages/index.html")),
  );
  // Without the registry, the build shows no figure.
  if (index.catalogVersion === null) return assert.equal(figure, undefined);
  assert.equal(
    selectAll(".xila-bar:nth-of-type(4) [data-tone]", figure).length,
    index.packages.length,
  );
  const { measurements } = JSON.parse(
    readFileSync("src/data/firmware-measurements.json", "utf8"),
  );
  const { image } = measurements.find(
    ({ board }) => board === "wt32-sc01-plus",
  );
  const size = formatBinarySize(image);
  assert.ok(toString(figure).includes(size), size);
  const updates = select("#updates", fromHtml(read("index.html")));
  assert.ok(toString(updates).includes(size), size);
});

test("the hardware page and home page share the board targets", () => {
  const reference = fromHtml(read("reference/supported-hardware/index.html"));
  const home = fromHtml(read("index.html"));
  // The home page shows the tested boards in a table and counts the others.
  const tested = selectAll("#platforms tbody a", home).map(toString);
  const others = toString(select("#platforms .page-intro p", home));
  assert.deepEqual(
    selectAll(".hardware-card", select(".hardware-cards", reference)).map(
      (card) => toString(select(".hardware-status", card)).trim(),
    ),
    TESTED_BOARDS.map(() => "Tested on hardware"),
  );
  const boards = listBoards();
  assert.ok(
    others.includes(`${boards.length - tested.length} more boards.`),
    others,
  );
  for (const board of boards) {
    const chip = findChip(board.chip).name;
    const profile = BOARD_PROFILES[board.identifier];
    assert.equal(
      tested.includes(board.name),
      profile.status === "Tested on hardware",
      board.name,
    );
    const card = select(`#board-${board.identifier}`, reference);
    assert.ok(toString(card).includes(board.name), board.name);
    assert.equal(
      toString(select(".hardware-status", card)).trim(),
      profile.status,
    );
    // Only a tested board shows a hardware result and marks the capabilities
    // without one.
    assert.equal(
      toString(card).includes("Last hardware result"),
      profile.status === "Tested on hardware",
    );
    assert.ok(toString(card).includes(chip), board.name);
    assert.ok(toString(card).includes(profile.flash), board.name);
    const record = TESTED_BOARDS.find((entry) => entry.name === board.name);
    const expectedMarks = record
      ? boardFeatureNames(board.identifier).filter(
          (feature) => !record.recordedFeatures[feature],
        )
      : [];
    const marks = selectAll(".unrecorded", card).map((mark) => toString(mark));
    assert.deepEqual(
      marks,
      expectedMarks.map((feature) => `${feature}, no complete hardware result`),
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
      if (record.ram) assert.ok(profile.memory.includes(record.ram));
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
      new RegExp(`^Start with ${index.packages.length} signed applications$`),
    );
});

// MDX puts a text on its own line in a paragraph, which can split a link in two.
test("each link has a name", () => {
  for (const page of globSync("dist/**/*.html", { exclude: ["dist/api/**"] })) {
    const document = fromHtml(readFileSync(page, "utf8"));
    for (const link of selectAll("a[href]", document))
      assert.ok(
        toString(link).trim() ||
          link.properties.ariaLabel ||
          select("img[alt]:not([alt=''])", link),
        `${page}: ${link.properties.href}`,
      );
    assert.equal(select("a p", document), undefined, page);
  }
});
