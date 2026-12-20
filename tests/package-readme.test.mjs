import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  parseInline,
  parseMarkdown,
  renderMarkdown,
  resolveReadmeImage,
  resolveReadmeLink,
} from "../scripts/package-readme.mjs";

const COMMIT = "0123456789abcdef0123456789abcdef01234567";
const README_URL = `https://raw.githubusercontent.com/xila-project/applications/${COMMIT}/executables/calculator/README.md`;

test("resolves README links and images against the released commit", () => {
  assert.equal(
    resolveReadmeLink("../clock/README.md#use", README_URL),
    `https://github.com/xila-project/applications/blob/${COMMIT}/executables/clock/README.md#use`,
  );
  assert.equal(
    resolveReadmeLink("https://example.com/a", README_URL),
    "https://example.com/a",
  );
  assert.equal(resolveReadmeLink("javascript:alert(1)", README_URL), null);
  assert.equal(resolveReadmeLink("http://example.com/a", README_URL), null);

  assert.equal(
    resolveReadmeImage("screenshots/main.png", README_URL),
    `https://raw.githubusercontent.com/xila-project/applications/${COMMIT}/executables/calculator/screenshots/main.png`,
  );
  assert.equal(
    resolveReadmeImage("./screenshots/main.png", README_URL),
    resolveReadmeImage("screenshots/main.png", README_URL),
  );
  for (const target of [
    "./../escape.png",
    "screenshots/./main.png",
    ".//a.png",
    "../../media/logo.png",
    "../../../main/logo.png",
    "https://example.com/logo.png",
    "main.png?size=2",
    "data:image/png;base64,AAAA",
    "../escape.png",
    "%2e%2e/a.png",
    "logo.svg",
    "/a.png",
  ])
    assert.equal(resolveReadmeImage(target, README_URL), null);
});

test("parses the Markdown blocks of a README", () => {
  const blocks = parseMarkdown(
    [
      "# Title",
      "",
      "First line",
      "second line.",
      "",
      "![Screen](screenshots/main.png)",
      "",
      "```sh",
      "cargo test",
      "```",
      "",
      "- one",
      "- two",
      "  continued",
      "",
      "1. first",
      "2. second",
      "",
      "> quoted",
      "",
      "| Key | Action |",
      "| --- | ------ |",
      "| `a\\|b` | Moves |",
      "",
      "---",
      "<div>raw</div>",
    ].join("\n"),
  );
  assert.deepEqual(
    blocks.map((block) => block.type),
    [
      "heading",
      "paragraph",
      "paragraph",
      "code",
      "list",
      "list",
      "quote",
      "table",
      "rule",
      "paragraph",
    ],
  );
  assert.deepEqual(blocks[1].children, [
    { type: "text", text: "First line second line." },
  ]);
  assert.deepEqual(blocks[2].children, [
    { type: "image", source: "screenshots/main.png", alternative: "Screen" },
  ]);
  assert.deepEqual(blocks[3], {
    type: "code",
    language: "sh",
    text: "cargo test",
  });
  assert.equal(blocks[4].ordered, false);
  assert.deepEqual(blocks[4].items[1], [
    { type: "paragraph", children: [{ type: "text", text: "two continued" }] },
  ]);
  assert.equal(blocks[5].ordered, true);
  assert.deepEqual(blocks[7].rows[0][0], [{ type: "code", text: "a|b" }]);
  // Raw HTML stays text.
  assert.deepEqual(blocks[9].children, [
    { type: "text", text: "<div>raw</div>" },
  ]);
});

test("parses inline Markdown", () => {
  assert.deepEqual(parseInline("Use **bold**, *it* and `code`."), [
    { type: "text", text: "Use " },
    { type: "strong", children: [{ type: "text", text: "bold" }] },
    { type: "text", text: ", " },
    { type: "emphasis", children: [{ type: "text", text: "it" }] },
    { type: "text", text: " and " },
    { type: "code", text: "code" },
    { type: "text", text: "." },
  ]);
  assert.deepEqual(parseInline("snake_case_name and 2 * 3 * 4"), [
    { type: "text", text: "snake_case_name and 2 * 3 * 4" },
  ]);
  assert.deepEqual(parseInline("[Docs](../a.md) <https://xila.dev>"), [
    {
      type: "link",
      href: "../a.md",
      children: [{ type: "text", text: "Docs" }],
    },
    { type: "text", text: " " },
    {
      type: "link",
      href: "https://xila.dev",
      children: [{ type: "text", text: "https://xila.dev" }],
    },
  ]);
  assert.deepEqual(parseInline("\\*not emphasis\\*"), [
    { type: "text", text: "*not emphasis*" },
  ]);
});

test("only an ordered list starting at one interrupts a paragraph", () => {
  const blocks = parseMarkdown(
    "reserved\n0) followed by 16,000 palette indexes\n1. first\n2. next",
  );
  assert.equal(
    blocks[0].children[0].text,
    "reserved 0) followed by 16,000 palette indexes",
  );
  assert.equal(blocks[1].items.length, 2);
  assert.equal(parseMarkdown("2. first")[0].start, 2);
});

test("skips HTML comments on one line and over several lines", () => {
  const paragraphs = (text) =>
    parseMarkdown(text).map((block) => block.children[0].text);
  assert.deepEqual(
    paragraphs(
      "before\n<!-- hidden\n\n# hidden\n```\n-->\nafter\n<!-- one -->\nlast",
    ),
    ["before", "after", "last"],
  );
  assert.deepEqual(paragraphs("shown\n  <!--\nhidden"), ["shown"]);
  assert.equal(parseMarkdown("- item\n<!--\nhidden\n-->")[0].items.length, 1);
  assert.equal(
    parseMarkdown("```\n<!--\ncode\n-->\n```")[0].text,
    "<!--\ncode\n-->",
  );
});

test("bounds table dimensions and the total number of padded cells", () => {
  const table = (width, height) =>
    "a|".repeat(width) +
    "\n" +
    "-|".repeat(width) +
    "\n" +
    "|\n".repeat(height - 1);
  for (const input of [
    "a|b\n|-|",
    table(33, 2),
    table(2, 257),
    table(32, 65),
    "|".repeat(5000) + "\n|-|\n" + "|\n".repeat(11000),
  ]) {
    assert.equal(parseMarkdown(input)[0].text, input.trimEnd());
  }
  const blocks = parseMarkdown(table(32, 64) + "\n" + table(2, 2));
  assert.deepEqual(
    blocks.map((block) => block.type),
    ["table", "code"],
  );
});

function render(text) {
  const elements = [];
  function createElement(tag) {
    const node = {
      tag,
      children: [],
      append(...children) {
        this.children.push(...children);
      },
      setAttribute(name, value) {
        this[name] = value;
      },
      set innerHTML(value) {
        assert.fail(value);
      },
    };
    elements.push(node);
    return node;
  }
  renderMarkdown(parseMarkdown(text), README_URL, {
    createElement,
    createTextNode: (value) => value,
    createDocumentFragment: () => createElement("fragment"),
  });
  return (tag) => elements.filter((node) => node.tag === tag);
}

test("renders HTML as text and refuses unsafe links and images", () => {
  const html = '<img src="x" onerror="alert(1)">';
  const nodes = render("# Title\n\n" + html);
  assert.equal(nodes("h4").length, 1);
  assert.deepEqual(nodes("p")[0].children, [html]);
  for (const target of [
    "javascript:alert(1)",
    "data:text/html,test",
    "http://example.com",
    "//example.com/a.png",
  ]) {
    const find = render(`[link](${target}) ![picture](${target})`);
    assert.equal(find("a").length + find("img").length, 0);
    assert.deepEqual(find("p")[0].children, ["link", " ", "Image: picture"]);
  }
  const external = render("![badge](https://example.com/badge.png)");
  assert.equal(external("img").length, 0);
  assert.equal(external("a")[0].href, "https://example.com/badge.png");
});

test("renders a relative image that starts with ./", () => {
  assert.equal(
    render("![shot](./screenshots/main.png)")("img")[0].src,
    resolveReadmeImage("screenshots/main.png", README_URL),
  );
});

test("keeps the outer link and names linked images", () => {
  for (const label of [
    "![CI](https://example.com/a.svg)",
    "[text](inner)",
    "**[text](inner)**",
    "![](main.png)",
  ]) {
    const find = render(`[${label}](https://example.com/outer)`);
    assert.deepEqual(
      find("a").map((link) => link.href),
      ["https://example.com/outer"],
    );
    if (label.startsWith("![]")) assert.equal(find("img")[0].alt, "main.png");
  }
});

test("names the scroll areas and puts them in the tab order", () => {
  const find = render("~~~\ncode\n~~~\n\na|b\n-|-");
  for (const tag of ["pre", "div"]) {
    assert.equal(find(tag)[0].tabIndex, 0);
    assert.ok(find(tag)[0]["aria-label"]);
  }
});

test("keeps long runs of incomplete markup as text", () => {
  for (const token of ["[", "[](", "*a "]) {
    const input = token.repeat(Math.floor(32768 / token.length));
    assert.deepEqual(parseInline(input), [{ type: "text", text: input }]);
  }
  assert.deepEqual(parseMarkdown("#" + " ".repeat(32767))[0].children, []);
});

test("renders a 32 KiB adversarial README in linear time", () => {
  const long = (character) => character.repeat(32760);
  for (const input of [
    `a|\n-${long(" ")}x`,
    `- ${long(" ")}\u2028`,
    "```" + long("`") + "\u2028",
    "~~~" + long("~") + "\u2028",
  ]) {
    const start = performance.now();
    render(input);
    const elapsed = performance.now() - start;
    assert.ok(elapsed < 100, `${input.slice(0, 4)}: ${elapsed} ms`);
  }
});

test("the catalog reports a README renderer error", () => {
  const catalog = readFileSync(
    new URL("../src/components/PackageCatalog.astro", import.meta.url),
    "utf8",
  );
  assert.match(catalog, /loadReadme\(pkg\)\.then\(show\)\.catch\(report\);/);
});
