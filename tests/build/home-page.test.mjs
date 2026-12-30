import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";
import { toString } from "hast-util-to-string";

const home = fromHtml(readFileSync("dist/index.html", "utf8"));

// Decision records 0059 and 0070: the update comes first, then the crash and the
// products, before the internals.
test("the home page starts with the update and the two arguments", () => {
  assert.deepEqual(
    selectAll("main section", home).map(({ properties }) => properties.id),
    [
      undefined,
      "updates",
      "variants",
      "without-screen",
      "crash",
      "applications",
      "tools",
      "system",
      "platforms",
      "browser",
    ],
  );
});

test("the trial states its requirement and the life of the account", () => {
  const trial = select('.page-top a[href^="/demonstration/"]', home);
  assert.ok(trial.properties.className.includes("xila-action"));
  const note = select(`#${trial.properties.ariaDescribedBy}`, home);
  assert.match(toString(note), /needs no board/);
  assert.match(toString(select("#browser", home)), /a reload deletes it/);
});

test("the home page and the comparison page state that no stable release exists", () => {
  const compare = fromHtml(readFileSync("dist/compare/index.html", "utf8"));
  assert.match(
    toString(select("#browser .release-status", home)),
    /no stable release/,
  );
  assert.match(
    toString(select(".page-before", compare)),
    /Before version 1\.0/,
  );
  assert.match(
    toString(select("#evaluate .release-status", compare)),
    /no stable release/,
  );
  // The page says when another system is the better answer.
  assert.ok(select('.page-before a[href="#not"]', compare));
  // The end of the first screen says it too, and links to the statement.
  assert.match(toString(select(".page-top", home)), /Before version 1\.0/);
  assert.ok(select('.page-top a[href="#release-status"]', home));
});

// Decision record 0066: the comparison is on the comparison page only, and the update links to it.
test("the update section links to the comparison page", () => {
  const compare = fromHtml(readFileSync("dist/compare/index.html", "utf8"));
  assert.ok(select('#updates a[href="/compare/#comparison"]', home));
  // Decision record 0070: the crash and the last section link to the page too.
  assert.ok(select('#crash a[href="/compare/"]', home));
  assert.ok(select('#browser a[href="/compare/"]', home));
  assert.ok(select("#comparison table", compare));
});

// Decision record 0070: no card repeats a capture of the first screen or of the
// three products.
test("no card repeats a capture of the home page", () => {
  const sources = (selector) =>
    selectAll(selector, home).map(({ properties }) => properties.src);
  const all = sources('#applications img, #variants img[src^="/screens/"]');
  assert.equal(new Set(all).size, all.length);
  for (const card of sources("#applications img"))
    assert.doesNotMatch(card, /dashboard|home-assistant/);
});

// Decision records 0066 and 0070: a key change links to its limits.
test("the home page says how a key changes and links to the limits", () => {
  const trust = select("#how-it-works", home);
  assert.match(
    toString(trust),
    /replace a repository key or a package key without a firmware update/,
  );
  assert.ok(
    select(
      'a[href="/explanation/integration-work/#your-keys-and-your-registry"]',
      trust,
    ),
  );
  const guide = toString(
    select(
      "main",
      fromHtml(
        readFileSync("dist/explanation/integration-work/index.html", "utf8"),
      ),
    ),
  );
  assert.match(guide, /follows a new root key, and older builds do not/);
  assert.match(guide, /The installed copies of the package get no upgrade/);
  assert.match(guide, /No key change on a board is recorded/);
});

// Decision record 0072: the map has its own section.
test("the home page has one map of the system", () => {
  assert.ok(select("#system [data-system]", home));
  assert.equal(selectAll("[data-system]", home).length, 1);
});

// Decision record 0072: the three products are three screens.
test("the home page shows the three products", () => {
  assert.equal(selectAll("#variants li img", home).length, 3);
  assert.match(toString(select("#variants", home)), /Opens Dashboard at boot/);
});

// Decision record 0070: the two arguments exist one time, on the home page.
test("the moved sections are only on the home page", () => {
  const compare = fromHtml(readFileSync("dist/compare/index.html", "utf8"));
  for (const id of ["variants", "crash"]) {
    assert.ok(select(`#${id}`, home), id);
    assert.equal(select(`#${id}`, compare), undefined, id);
  }
  const redirect = readFileSync("dist/why-xila/index.html", "utf8");
  assert.match(redirect, /"variants":"\/#variants"/);
  assert.match(redirect, /"crash":"\/#crash"/);
});

// Decision record 0070: the limits that left the two sections have a new place.
test("the documentation has the limits of the two moved sections", () => {
  const read = (path) =>
    toString(
      select("main", fromHtml(readFileSync(`dist/${path}/index.html`, "utf8"))),
    );
  const guide = read("explanation/integration-work");
  assert.match(guide, /Each panel model needs its own firmware image/);
  assert.match(guide, /each language needs its own image and packages/);
  assert.match(
    guide,
    /board images do not contain Dashboard and Home Assistant/,
  );
  assert.match(
    guide,
    /no test of these applications with a server is recorded/,
  );
  const security = read("explanation/security");
  // A line break in the source must not stay as the two characters \n.
  assert.doesNotMatch(guide, /\\n/);
  assert.doesNotMatch(security, /\\n/);
  assert.match(security, /a native application has no sandbox/);
  assert.match(security, /No crash test of an application on a board/);
  assert.match(security, /No board test records this restart/);
  assert.match(
    toString(
      select(
        "#comparison",
        fromHtml(readFileSync("dist/compare/index.html", "utf8")),
      ),
    ),
    /Zephyr does not define for the ESP32-S3/,
  );
});

// Decision record 0057: only the action of the reader loads the system.
test("the home page loads no demonstration before the start", () => {
  assert.equal(select("iframe", home), undefined);
  assert.ok(select(".page-top [data-start][href^='/demonstration/']", home));
});

// Decision record 0059: the page has one walkthrough of the system, and the
// guide of the schematic holds the other one.
test("the home page links to the schematic", () => {
  const guide = "/explanation/architecture/schematic/";
  assert.ok(select(`#system a[href="${guide}"]`, home));
  assert.equal(select("[data-flow-stage]", home), undefined);
  const page = fromHtml(readFileSync(`dist${guide}index.html`, "utf8"));
  assert.ok(select("main [data-flow-stage]", page));
});

// Decision record 0059: an evaluation starts with the size of a port.
test("the first screen gives the size of the board code", () => {
  const link = select(
    '.page-top a[href="/explanation/integration-work/#add-your-board"]',
    home,
  );
  assert.equal(toString(link), "under 1,000 lines of Rust");
});

// Decision record 0072: the end names the open work, and the evaluation page has each limit.
test("the home page and the comparison page link to the limits of an update", () => {
  const compare = fromHtml(readFileSync("dist/compare/index.html", "utf8"));
  for (const end of [select("#browser", home), select("#evaluate", compare)]) {
    assert.match(toString(end), /Open work: firmware updates over the network/);
    assert.ok(
      select(
        'a[href="/explanation/integration-work/#updates-in-the-field"]',
        end,
      ),
    );
  }
  const guide = toString(
    select(
      "main",
      fromHtml(
        readFileSync("dist/explanation/integration-work/index.html", "utf8"),
      ),
    ),
  );
  assert.match(guide, /a user with sudo rights upgrades it/);
  assert.match(guide, /uses its serial console, with a cable/);
  assert.match(guide, /A service for many devices/);
  assert.match(guide, /An external security audit/);
  assert.match(
    guide,
    /No board test records this start on a device without a screen/,
  );
  assert.ok(
    select(
      '#without-screen a[href="/explanation/integration-work/#what-xila-gives"]',
      home,
    ),
  );
  assert.match(
    guide,
    /its only Wi-Fi traffic is the download of packages and the time from the network/,
  );
  assert.ok(
    select('#tools .lvgl a[href="/reference/graphics-bindings/"]', home),
  );
});

// PRODUCT_START in src/data/demonstration-entries.ts selects one of the two texts.
test("the first screen says what Dashboard shows after the start", () => {
  const panel = select(".page-top [data-panel]", home);
  const text = toString(select("[data-state]", panel));
  assert.match(text, /^Dashboard for Grafana, with simulated data/);
  if (panel.properties.dataAddress.endsWith("?start=dashboard"))
    assert.doesNotMatch(text, /empty|Grafana server/);
  else assert.match(text, /opens empty until you enter a Grafana server/);
});

// Decision record 0062: a buyer reads the exit before the cases against Xila.
test("the comparison page gives the cost of an exit and says who starts an update", () => {
  const compare = fromHtml(readFileSync("dist/compare/index.html", "utf8"));
  const sections = selectAll("main section", compare).map(
    ({ properties }) => properties.id,
  );
  assert.equal(sections.indexOf("exit") + 1, sections.indexOf("not"));
  for (const row of selectAll("#exit tbody tr", compare))
    assert.ok(select("a", row), `${toString(row)} has no source`);
  assert.match(toString(select("#exit", compare)), /BSD-3-Clause/);
  assert.match(toString(select(".page-top", compare)), /sudo rights starts/);
});

// Decision record 0070: three header entries, in one order for both menus, and
// the old address is not in the sitemap.
test("the header has three entries and the sitemap has no old address", () => {
  assert.deepEqual(
    selectAll(".xila-navigation a", home).map((link) => toString(link).trim()),
    ["Documentation", "Packages", "Try Xila"],
  );
  const sitemap = readFileSync("dist/sitemap-0.xml", "utf8");
  assert.match(sitemap, /\/compare\/</);
  assert.doesNotMatch(sitemap, /why-xila/);
});

// The sections are outside the article, so the Markdown version needs their classes.
test("the Markdown versions have the sections of the page", () => {
  for (const [page, title] of [
    ["index.md", /## Do not believe a web page/],
    ["compare/index.md", /## If you stop using Xila/],
  ])
    assert.match(readFileSync(`dist/${page}`, "utf8"), title);
});
