// Gives the elements of the Markdown content the look of the shared parts
// (decision record 0072):
//
//   - a table gets `xila-table`, and each cell the name of its column, which a
//     phone shows in front of the value;
//   - an ordered list gets `xila-steps`, which also counts from its `start`;
//   - a note gets `xila-callout`;
//   - the list below "Related" or "Next steps" gets `page-links`.
import { toString } from "hast-util-to-string";

const LINK_LISTS = ["Related", "Next steps"];

const elements = (node, name) =>
  (node?.children ?? []).filter(
    ({ type, tagName }) =>
      type === "element" && (!name || name.includes(tagName)),
  );

function addClass(node, name) {
  const { className = [] } = node.properties;
  node.properties.className = [className, name].flat();
}

function labelCells(table) {
  const [head] = elements(table, ["thead"]);
  const names = elements(elements(head)[0]).map((cell) => toString(cell));
  for (const body of elements(table, ["tbody"]))
    for (const row of elements(body))
      elements(row).forEach((cell, index) => {
        if (names[index]) cell.properties.dataLabel = names[index];
      });
}

function visit(node) {
  const { tagName, properties } = node;
  if (tagName === "table") {
    addClass(node, "xila-table");
    labelCells(node);
  } else if (tagName === "ol") {
    addClass(node, "xila-steps");
    if (properties.start > 1)
      properties.style = `counter-reset: xila-step ${properties.start - 1}`;
  } else if (tagName === "aside") {
    const kind = String(properties.className).match(/aside--(\w+)/)?.[1];
    if (kind) {
      addClass(node, "xila-callout");
      properties.dataKind = kind;
      addClass(elements(node)[0], "xila-callout-title");
    }
  }
  elements(node).forEach((child, index, all) => {
    const before = all[index - 1];
    if (
      child.tagName === "ul" &&
      /^h\d$/.test(before?.tagName) &&
      LINK_LISTS.includes(toString(before))
    )
      addClass(child, "page-links");
  });
  node.children?.forEach(visit);
}

export function rehypeParts() {
  return visit;
}
