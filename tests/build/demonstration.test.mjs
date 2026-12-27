import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";
import { toString } from "hast-util-to-string";

const page = fromHtml(readFileSync("dist/demonstration/index.html", "utf8"));

// Decision record 0063: the guide is beside the panel.
test("each part of the guide has a tab and a visible step", () => {
  const tabs = selectAll('[data-guide] [role="tab"]', page);
  assert.ok(tabs.length >= 2);
  for (const { properties } of tabs) {
    const panel = select(`#${properties.ariaControls}`, page);
    assert.equal(panel.properties.ariaLabelledBy[0], properties.id);
    const steps = selectAll("li", panel);
    if (steps.length)
      assert.equal(
        steps.filter((s) => "dataCurrent" in s.properties).length,
        1,
      );
  }
  assert.ok(select('.next a[href="/explanation/integration-work/"]', page));
});

// The comparison page and the menu link to the steps of the crash test.
test("the address of the crash test is a part of the guide", () => {
  assert.ok(select("#crash-test[data-guide-panel] a[download]", page));
});

test("the guide is before the frame and warns about the temporary account", () => {
  const parts = selectAll(".workspace > *", page);
  const [guide, stage] = parts.map(({ properties }) => properties);
  assert.ok("dataGuide" in guide);
  assert.ok(stage.className.includes("stage"));
  // A narrow window hides `.more` only.
  const notes = selectAll(".guide-note", page).map(toString).join(" ");
  assert.match(notes, /A reload deletes the account and the packages/);
  for (const part of selectAll(".guide-note .more", page))
    assert.doesNotMatch(toString(part), /deletes/);
  if (select("[data-product-start]", page)) {
    assert.match(notes, /This starts Xila again and deletes/);
    assert.ok(select(".first [data-desktop-start]", page));
  }
});

// PRODUCT_START in src/data/demonstration-entries.ts selects the choice.
test("the guide claims simulated data only with the start of Dashboard", () => {
  const tour = toString(select("#tour", page));
  if (select("[data-product-start]", page)) {
    assert.doesNotMatch(tour, /Grafana/);
    assert.match(toString(select("#product", page)), /values are simulated/);
  } else {
    assert.equal(select("#product", page), undefined);
    assert.match(tour, /opens empty until you enter a Grafana server/);
  }
});
