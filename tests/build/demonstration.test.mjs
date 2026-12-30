import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";
import vm from "node:vm";
import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";
import { toString } from "hast-util-to-string";
import {
  PRODUCT_START,
  PRODUCT_START_QUERY,
} from "../../src/data/demonstration-entries.ts";
import { DEFAULT_LOCALE } from "../../src/data/demonstration-locales.ts";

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

/**
 * The elements of the built page for the script of the component. It has only the
 * members that the script uses before the first action of the reader.
 */
function pageDocument(root) {
  const elements = new Map();
  const wrap = (node) => {
    if (!node) return null;
    if (elements.has(node)) return elements.get(node);
    const { properties } = node;
    const name = (attribute) =>
      attribute.replace(/-(\w)/g, (_, letter) => letter.toUpperCase());
    const element = {
      listeners: {},
      dataset: new Proxy(
        {},
        {
          get: (_, key) =>
            properties[`data${key[0].toUpperCase()}${key.slice(1)}`],
          set: (_, key, value) => {
            properties[`data${key[0].toUpperCase()}${key.slice(1)}`] = value;
            return true;
          },
          deleteProperty: (_, key) =>
            delete properties[`data${key[0].toUpperCase()}${key.slice(1)}`],
          has: (_, key) =>
            `data${key[0].toUpperCase()}${key.slice(1)}` in properties,
        },
      ),
      classList: { toggle() {} },
      querySelector: (selector) => wrap(select(selector, node)),
      querySelectorAll: (selector) => selectAll(selector, node).map(wrap),
      addEventListener(type, listener) {
        this.listeners[type] = listener;
      },
      hasAttribute: (attribute) => name(attribute) in properties,
      setAttribute: (attribute, value) => {
        properties[name(attribute)] = value;
      },
      toggleAttribute: (attribute, on) => {
        if (on) properties[name(attribute)] = "";
        else delete properties[name(attribute)];
      },
      focus() {},
      get textContent() {
        return toString(node);
      },
      set textContent(value) {
        node.children = [{ type: "text", value }];
      },
      get options() {
        return selectAll("option", node).map(wrap);
      },
      hidden: Boolean(properties.hidden),
      checked: Boolean(properties.checked),
      value: properties.value,
      clientWidth: 720,
      clientHeight: 496,
      contentWindow: { location: { replace() {} } },
    };
    elements.set(node, element);
    return element;
  };
  return {
    querySelector: (selector) => wrap(select(selector, root)),
    querySelectorAll: (selector) => selectAll(selector, root).map(wrap),
    getElementById: (id) => wrap(select(`#${id}`, root)),
    addEventListener() {},
  };
}

/** Runs the script of the component on a new copy of the page. */
function startPage(address) {
  const document = pageDocument(
    fromHtml(readFileSync("dist/demonstration/index.html", "utf8")),
  );
  const source = readFileSync(
    "src/components/DemonstrationFrame.astro",
    "utf8",
  );
  const script = stripTypeScriptTypes(
    source.split("<script>")[1].split("</script>")[0],
  ).replace(/^\s*import [\s\S]*?;$/gm, "");
  const location = new URL(address, "https://www.xila.dev");
  vm.runInNewContext(script, {
    PRODUCT_START,
    PRODUCT_START_QUERY,
    DEFAULT_LOCALE,
    demonstrationAnswers: async () => true,
    document,
    location,
    history: { replaceState() {} },
    matchMedia: () => ({ matches: true, addEventListener() {} }),
    ResizeObserver: class {
      constructor(callback) {
        this.observe = callback;
      }
    },
    URL,
    URLSearchParams,
    window: { addEventListener() {} },
  });
  return document;
}

test("a start as a product keeps the names of the buttons and gives the size", () => {
  if (!PRODUCT_START) return;
  const names = (document) =>
    [
      ...document.querySelectorAll("[data-desktop-start]"),
      document.querySelector("[data-product-start]"),
    ].map(({ textContent }) => textContent.trim());
  const size = (document) =>
    document.querySelector(".panel-note").textContent.trim();
  const desktop = startPage("/demonstration/");
  assert.deepEqual(names(desktop), [
    "Back to the desktop",
    "Back to the desktop",
    "Start Dashboard",
  ]);
  assert.match(size(desktop), /^720 × 496 pixels\. The WT32-SC01 boards/);
  const product = startPage(`/demonstration/${PRODUCT_START_QUERY}`);
  assert.deepEqual(names(product), [
    "Back to the desktop",
    "Back to the desktop",
    "Restart Dashboard",
  ]);
  assert.match(size(product), /^720 × 496 pixels\. The WT32-SC01 boards/);
  for (const button of product.querySelectorAll("[data-desktop-start]"))
    assert.equal(button.hidden, false);
});
