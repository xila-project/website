import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";
import { toString } from "hast-util-to-string";

const home = fromHtml(readFileSync("dist/index.html", "utf8"));

// Decision records 0050 and 0057: an application in use comes before the internals.
test("the home page shows applications directly after the first section", () => {
  const sections = selectAll("section.home-section", home);
  assert.ok(sections[0].properties.className.includes("home-hero"));
  assert.deepEqual(
    sections.slice(1).map((section) => section.properties.id),
    [
      "applications",
      "system",
      "updates",
      "tools",
      "how-it-works",
      "comparison",
      "platforms",
      "browser",
    ],
  );
});

test("the trial states its requirement and the life of the account", () => {
  const trial = select('.home-hero a[href="/demonstration/"]', home);
  assert.ok(trial.properties.className.includes("home-button"));
  const note = select(`#${trial.properties.ariaDescribedBy}`, home);
  assert.match(toString(note), /needs no board/);
  assert.match(toString(select("#browser", home)), /a reload deletes it/);
});

test("the home page and Why Xila state that no stable release exists", () => {
  const why = fromHtml(readFileSync("dist/why-xila/index.html", "utf8"));
  assert.match(
    toString(select("#browser .release-status", home)),
    /no stable release/,
  );
  assert.match(toString(select(".bar", why)), /Before version 1\.0/);
  assert.match(
    toString(select("#evaluate .release-status", why)),
    /no stable release/,
  );
  // The page says when another system is the better answer.
  assert.ok(select('.bar a[href="#not"]', why));
  // The end of the first screen says it too, and links to the statement.
  assert.match(toString(select(".bar", home)), /Before version 1\.0/);
  assert.ok(select('.bar a[href="#browser"]', home));
  assert.ok(select('#comparison a[href^="/why-xila/"]', home));
});

// Decision record 0057: only the action of the reader loads the system.
test("the home page loads no demonstration before the start", () => {
  assert.equal(select("iframe", home), undefined);
  assert.ok(select(".home-hero [data-start][href='/demonstration/']", home));
});

// Decision record 0028: Datasheet mode hides the artwork.
test("each capture of the home page is hidden in Datasheet mode", () => {
  const captures = selectAll('img[src^="/screens/"]', home);
  assert.ok(captures.length > 0);
  assert.equal(
    selectAll('.home-pitch img[src^="/screens/"]', home).length,
    captures.length,
  );
});

// The architecture guide and the schematic guide link to this anchor.
test("the schematic stays under #how-it-works", () => {
  assert.ok(select("#how-it-works details [data-flow-stage]", home));
});
