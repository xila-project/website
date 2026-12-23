import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";
import { toString } from "hast-util-to-string";

const home = fromHtml(readFileSync("dist/index.html", "utf8"));

// Decision record 0050: an application in use comes before the internals.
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
      "platforms",
      "browser",
    ],
  );
});

test("the trial states its requirement and the life of the account", () => {
  const trial = select('.home-hero a[href="/demonstration/"]', home);
  assert.ok(trial.properties.className.includes("home-button"));
  const note = select(`#${trial.properties.ariaDescribedBy}`, home);
  assert.match(toString(note), /No board is necessary/);
  assert.match(toString(note), /account is temporary/);
});

test("the home page and Why Xila state that no stable release exists", () => {
  const why = fromHtml(readFileSync("dist/why-xila/index.html", "utf8"));
  for (const page of [home, why])
    assert.match(
      toString(select(".home-hero .release-status", page)),
      /no stable release/,
    );
  assert.ok(select('.home-hero a[href="/why-xila/"]', home));
});

// The architecture guide and the schematic guide link to this anchor.
test("the schematic stays under #how-it-works", () => {
  assert.ok(select("#how-it-works details [data-flow-stage]", home));
});
