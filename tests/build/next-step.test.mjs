import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";
import { toString } from "hast-util-to-string";

const read = (name) =>
  fromHtml(readFileSync(`dist/${name}/index.html`, "utf8"));
const EVALUATION = 'a[href^="/explanation/integration-work/"]';

const tests = (section) => selectAll("ol li", section).map(toString);

// Decision record 0064 and 0069.
test("Packages ends with the evaluation", () => {
  const last = selectAll("main section", read("packages")).at(-1);
  assert.equal(last.properties.id, "evaluate", "packages");
  assert.ok(select(EVALUATION, last), "packages");
  assert.ok(select('a[href^="mailto:"]', last), "packages");
  assert.deepEqual(tests(last), tests(select("#evaluate", read("compare"))));
});

test("the documentation start page names the evaluation before the paths", () => {
  const [first] = selectAll("#first-experience a", read("documentation"));
  assert.equal(first.properties.href, "/explanation/integration-work/");
});

test("each part of a board is on or off, and each cost has a source", () => {
  const parts = select("#parts", read("reference/supported-hardware"));
  for (const cell of selectAll("tbody tr:not(.image) td", parts))
    assert.match(toString(cell), /^(On|Off)$/);
  const costs = selectAll(".costs:last-of-type dl > div", parts);
  assert.ok(costs.length);
  for (const cost of costs) assert.ok(select("dd a", cost), toString(cost));
});

test("the mark of a passed test always has its word", () => {
  const cells = selectAll(
    '#proof td[data-state="passed"]',
    read("reference/supported-hardware"),
  );
  assert.ok(cells.length);
  for (const cell of cells) assert.equal(toString(cell), "Passed");
});

// Decision record 0065: each limit is next to the claim that it limits.
test("the pages state the limits of an upgrade, the firmware and the screens", () => {
  const compare = read("compare");
  const not = toString(select("#not", compare));
  assert.match(not, /ESP-IDF component does not work there without a port/);
  assert.match(not, /no image widget/);
  assert.match(
    toString(read("explanation/integration-work")),
    /To upgrade the application[^.]+serial console, with a cable/,
  );
  assert.match(
    toString(select("main", read("reference/supported-hardware"))),
    /no record gives the frame rate/,
  );
});

// On a phone, a row of these tables is a block, so no table needs a minimum width.
test("each cell of the wide hardware tables names its column", () => {
  const page = read("reference/supported-hardware");
  const tables = selectAll("table.xila-table", page);
  assert.ok(tables.length >= 4);
  // A box that scrolls would cut its table on a phone.
  assert.equal(select(".table-scroll", page), undefined);
  for (const table of tables)
    for (const cell of selectAll("tbody td", table))
      assert.ok(cell.properties.dataLabel, toString(cell));
});
