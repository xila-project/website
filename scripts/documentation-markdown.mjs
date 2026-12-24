import { readFileSync, writeFileSync } from "node:fs";
import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";
import { toMdast } from "hast-util-to-mdast";
import { toString } from "hast-util-to-string";
import { gfmTableToMarkdown } from "mdast-util-gfm-table";
import { toMarkdown } from "mdast-util-to-markdown";

const sections = {
  "About Xila": [
    "/why-xila/",
    "/about/",
    "/hardware/",
    "/packages/",
    "/demonstration/",
  ],
  "Get started": [
    "/documentation/",
    "/tutorials/browser/",
    "/tutorials/native/",
    "/tutorials/first-application/",
  ],
  Hardware: [
    "/reference/supported-hardware/",
    "/how-to/install-on-a-board/",
    "/how-to/control-gpio-pins/",
  ],
  Applications: [
    "/reference/guest/",
    "/how-to/build-guest/",
    "/how-to/package-application/",
    "/how-to/submit-package/",
  ],
  System: [
    "/explanation/architecture/",
    "/reference/shell/",
    "/api/",
    "/reference/host/",
  ],
};

export function readingList(pages, site) {
  const byPath = new Map(
    pages.map((page) => [new URL(page.url).pathname, page]),
  );
  const lines = [
    "# Xila",
    "",
    `> ${byPath.get("/").description} It has no stable release.`,
  ];
  for (const [heading, paths] of Object.entries(sections)) {
    lines.push("", `## ${heading}`, "");
    for (const path of paths) {
      const page = byPath.get(path);
      if (!page)
        throw new Error(`Missing documentation page for llms.txt: ${path}`);
      lines.push(`- [${page.title}](${page.markdownUrl}): ${page.description}`);
    }
  }
  lines.push(
    "",
    "## Optional",
    "",
    `- [All documentation](${new URL("/llms-full.txt", site)})`,
    `- [Documentation, packages and boards](${new URL("/xila.json", site)})`,
    "",
  );
  return lines.join("\n");
}

// Starlight hides inactive panels. Keep every procedure with its own label.
function expandTabs(article) {
  const labels = new Map(
    selectAll('[role="tab"]', article).map((tab) => [
      tab.properties.id,
      toString(tab),
    ]),
  );
  for (const panel of selectAll('[role="tabpanel"]', article)) {
    const label = labels.get(String(panel.properties.ariaLabelledBy));
    if (!label) throw new Error(`Missing label for ${panel.properties.id}`);
    delete panel.properties.hidden;
    panel.children.unshift({
      type: "element",
      tagName: "p",
      properties: {},
      children: [
        {
          type: "element",
          tagName: "strong",
          properties: {},
          children: [{ type: "text", value: label }],
        },
      ],
    });
  }
}

// A diagram has a text alternative in the article. Link to the drawing by title.
function linkDiagrams(article, url) {
  for (const diagram of selectAll(".diagram", article)) {
    const title = select("svg title", diagram);
    if (!title) throw new Error(`Missing diagram title in ${url}`);
    diagram.children = [
      {
        type: "element",
        tagName: "a",
        properties: { href: url },
        children: [{ type: "text", value: "Diagram: " + toString(title) }],
      },
    ];
  }
}

// Keep warnings visible: an aside becomes a quotation that starts with its
// title in bold, for example "**Caution:**".
function quoteAsides(article, url) {
  for (const aside of selectAll("aside.starlight-aside", article)) {
    const title = select(".starlight-aside__title", aside);
    if (!title) throw new Error(`Missing aside title in ${url}`);
    title.tagName = "p";
    title.properties = {};
    title.children = [
      {
        type: "element",
        tagName: "strong",
        properties: {},
        children: [{ type: "text", value: `${toString(title).trim()}:` }],
      },
    ];
    aside.tagName = "blockquote";
    aside.properties = {};
  }
}

export function articleMarkdown(html, page) {
  const root = fromHtml(html);
  const article = select(".sl-markdown-content", root);
  if (!article) throw new Error(`Missing article in ${page.url}`);
  // The sections of the home page and of Why Xila are before the article.
  const inside = new Set(selectAll("section", article));
  article.children.unshift(
    ...selectAll("section:is(.home-section, .landing-section)", root).filter(
      (section) => !inside.has(section),
    ),
  );
  expandTabs(article);
  linkDiagrams(article, page.url);
  quoteAsides(article, page.url);
  // A bar of a chart repeats the value before it, and has no text.
  for (const row of selectAll('dl :has(> dd[aria-hidden="true"])', article))
    row.children = row.children.filter(
      (cell) => cell.properties?.ariaHidden !== "true",
    );
  // The controls of the demonstration need a browser. Keep its written steps.
  for (const demonstration of selectAll(".demonstration", article))
    demonstration.children = selectAll("[data-markdown]", demonstration);
  for (const node of selectAll(
    "script, style, svg, button, .copy, .sl-anchor-link, .sr-only:not([data-markdown]), .tablist-wrapper, [data-flasher-tool], [data-package-catalog]",
    article,
  )) {
    node.tagName = "span";
    node.children = [];
  }
  for (const description of selectAll(
    ".card-grid .description, .sl-link-card .description",
    article,
  )) {
    description.children.unshift({ type: "text", value: " - " });
  }
  // Resolve fragments and relative paths before combining pages.
  article.children.unshift({
    type: "element",
    tagName: "base",
    properties: { href: page.url },
    children: [],
  });
  const tree = toMdast(article, {
    nodeHandlers: { comment: () => undefined },
    document: false,
    handlers: {
      pre(_, node) {
        const lines = selectAll(".ec-line .code", node);
        return {
          type: "code",
          lang: node.properties.dataLanguage,
          value: lines.length
            ? lines.map((line) => toString(line)).join("\n")
            : toString(node),
        };
      },
    },
  });
  const body = toMarkdown(tree, {
    bullet: "-",
    extensions: [gfmTableToMarkdown({ tablePipeAlign: false })],
  }).trim();
  return `# ${page.title}\n\n<${page.url}>\n\n${page.description}\n${body ? "\n" + body + "\n" : ""}`;
}

export function xilaMarkdown(site) {
  return {
    name: "xila-markdown",
    hooks: {
      "astro:build:done": ({ dir }) => {
        const { documentation } = JSON.parse(
          readFileSync(new URL("xila.json", dir), "utf8"),
        );
        const articles = documentation.map((page) => {
          const directory = new URL("." + new URL(page.url).pathname, dir);
          const html = readFileSync(new URL("index.html", directory), "utf8");
          const markdown = articleMarkdown(html, page);
          writeFileSync(new URL("index.md", directory), markdown);
          return markdown;
        });
        writeFileSync(
          new URL("llms.txt", dir),
          readingList(documentation, site),
        );
        writeFileSync(
          new URL("llms-full.txt", dir),
          articles.join("\n---\n\n"),
        );
      },
    },
  };
}
