import assert from "node:assert/strict";
import fs from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

// The script of the search dialog (src/components/Search.astro), without its
// types, so that a test runs the rule of the page itself.
const source = fs.readFileSync(
  path.join(ROOT, "src", "components", "Search.astro"),
  "utf8",
);
const script = stripTypeScriptTypes(
  source.split("<script>")[1].split("</script>")[0],
);

// The parts of the dialog that the script reads and writes, no more.
function openDialog() {
  const page = { query: "", results: [], attributes: new Set() };
  const element = (properties = {}) => ({
    textContent: "",
    addEventListener() {},
    ...properties,
  });
  const status = element();
  const missing = element();
  const input = Object.defineProperty(element(), "value", {
    get: () => page.query,
  });
  const search = element({
    after() {},
    toggleAttribute(name, on) {
      page.attributes[on ? "add" : "delete"](name);
    },
    querySelector(selector) {
      if (selector === ".pagefind-ui__search-input") return input;
      return element({
        textContent: page.results.length
          ? `${page.results.length} results for ${page.query}`
          : `No results for ${page.query}`,
      });
    },
    querySelectorAll: () =>
      page.results.map((result) => ({
        querySelector: () => (result === "loading" ? {} : null),
        querySelectorAll: () =>
          (result === "loading" ? [] : result).map((textContent) => ({
            textContent,
          })),
      })),
  });
  const frame = element({
    append() {},
    querySelector: (selector) =>
      ({
        '[role="status"]': status,
        "#starlight__search": search,
        ".xila-search-missing": missing,
      })[selector],
  });
  const dialog = element({ open: true, querySelector: () => frame });
  const observers = [];

  vm.runInNewContext(script, {
    document: {
      querySelector: (selector) =>
        selector === "site-search dialog"
          ? dialog
          : element({ content: { cloneNode: () => ({}) } }),
    },
    window: { setTimeout: (callback) => callback(), clearTimeout() {} },
    MutationObserver: class {
      constructor(callback) {
        observers.push(callback);
      }
      observe() {}
    },
  });

  // Pagefind shows the results of a query: one list of highlighted words for
  // each result.
  return (query, results) => {
    Object.assign(page, { query, results });
    for (const observer of observers) observer();
    return {
      missing: page.attributes.has("data-xila-missing"),
      sentence: missing.textContent,
      announced: status.textContent,
    };
  };
}

test("says that no page contains a word that Pagefind shortened", () => {
  const show = openDialog();
  for (const [word, highlighted] of [
    ["price", ["-p"]],
    ["brick", ["(pt-BR),"]],
    ["warranty", ["w.", "W,"]],
    ["roadmap", ["ro|rw"]],
    ["GDPR", ["g:", "g),"]],
  ]) {
    const shown = show(word, [highlighted]);
    assert.equal(shown.missing, true, word);
    assert.equal(
      shown.sentence,
      `No page contains “${word}”. Write to contact@xila.dev.`,
    );
    assert.equal(shown.announced, shown.sentence, "screen readers");
  }
});

test("gives the address when the search has no result", () => {
  const show = openDialog();
  const shown = show("OPC UA", []);
  assert.equal(shown.missing, true);
  assert.equal(
    shown.sentence,
    "No page contains “OPC UA”. Write to contact@xila.dev.",
  );
  assert.equal(shown.announced, shown.sentence, "screen readers");
});

test("keeps the results of short, misspelled and compound words", () => {
  const show = openDialog();
  for (const [word, highlighted] of [
    ["ls", ["ls."]],
    ["cp", ["CPU"]],
    ["I2C", ["i2c."]],
    ["C", ["can"]],
    ["-p", ["--public-key"]],
    ["wifi", ["Wi-Fi"]],
    ["instalation", ["installation."]],
    ["closed source", ["source"]],
  ]) {
    const shown = show(word, [highlighted]);
    assert.equal(shown.missing, false, word);
    assert.equal(shown.announced, `1 results for ${word}`);
  }
});

test("waits for the first results, and clears with the field", () => {
  const show = openDialog();
  assert.equal(show("price", [["-p"], "loading"]).missing, false);
  assert.equal(show("price", [["-p"]]).missing, true);
  assert.equal(show("", []).missing, false);
});
