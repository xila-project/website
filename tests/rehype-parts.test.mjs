import assert from "node:assert/strict";
import test from "node:test";

import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";

import { rehypeParts } from "../scripts/rehype-parts.mjs";

function run(html) {
  const tree = fromHtml(html, { fragment: true });
  rehypeParts()(tree);
  return tree;
}

test("each cell of a table has the name of its column", () => {
  const tree = run(
    "<table><thead><tr><th>Stage</th><th></th><th>Disk <b>space</b></th></tr></thead>" +
      "<tbody><tr><td>Build</td><td>A</td><td>1 MB</td></tr></tbody></table>",
  );
  assert.ok(select("table.xila-table", tree));
  assert.deepEqual(
    selectAll("td", tree).map(({ properties }) => properties.dataLabel),
    ["Stage", undefined, "Disk space"],
  );
});

test("a numbered list counts from its first number", () => {
  const tree = run("<ol><li>One</li></ol><ol start=4><li>Four</li></ol>");
  const lists = selectAll("ol.xila-steps", tree);
  assert.deepEqual(
    lists.map(({ properties }) => properties.style),
    [undefined, "counter-reset: xila-step 3"],
  );
});

test("a note keeps its kind", () => {
  const tree = run(
    '<aside class="starlight-aside starlight-aside--caution"><p>Caution</p></aside><aside>Plain</aside>',
  );
  const notes = selectAll("aside.xila-callout", tree);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].properties.dataKind, "caution");
  assert.ok(select("p.xila-callout-title", tree));
});

test("only the list directly below Related or Next steps has rows", () => {
  const tree = run(
    "<h2>Related</h2><ul id=a><li>A</li></ul><h2>Limits</h2><ul id=b><li>B</li></ul>" +
      "<h2>Next steps</h2><p>Text</p><ul id=c><li>C</li></ul>",
  );
  assert.deepEqual(
    selectAll("ul.page-links", tree).map(({ properties }) => properties.id),
    ["a"],
  );
});
