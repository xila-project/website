import assert from "node:assert/strict";
import test from "node:test";
import { articleMarkdown } from "../scripts/documentation-markdown.mjs";

const page = {
  url: "https://example.org/guide/",
  title: "Guide",
  description: "Install Xila.",
};

test("Markdown keeps tab labels, commands, tables and resolved links without page controls", () => {
  const html = `<header>Menu</header><div class="sl-markdown-content">
 <div class="tablist-wrapper"><a role="tab" id="board">Second board</a></div>
 <div role="tabpanel" aria-labelledby="board" hidden>
 <pre data-language="sh"><code><div class="ec-line"><div class="code">one &amp; two</div></div><div class="ec-line"><div class="code">  three</div></div></code></pre>
 </div>
 <table><thead><tr><th>Chip</th></tr></thead><tbody><tr><td>ESP32</td></tr></tbody></table>
 <a href="../reference/#pin">Pin</a><a href="#pin" class="sl-anchor-link">Anchor</a>
 <script>script()</script><!-- component comment --></div>`;
  const markdown = articleMarkdown(html, page);
  assert.ok(markdown.includes("**Second board**"));
  assert.ok(markdown.includes("```sh\none & two\n  three\n```"));
  assert.match(markdown, /\| Chip \|\n\| -+ \|\n\| ESP32 \|/);
  assert.ok(markdown.includes("[Pin](https://example.org/reference/#pin)"));
  assert.doesNotMatch(markdown, /Menu|Anchor|script|comment/);
});

test("Markdown keeps warnings as quotations and refuses a diagram without a title", () => {
  const html = `<div class="sl-markdown-content">
 <aside aria-label="Caution" class="starlight-aside starlight-aside--caution"><p class="starlight-aside__title" aria-hidden="true"><svg aria-hidden="true"></svg>Caution</p><div class="starlight-aside__content"><p>Install erases the board.</p></div></aside>
 </div>`;
  assert.match(
    articleMarkdown(html, page),
    /> \*\*Caution:\*\*\n>\n> Install erases the board\./,
  );
  assert.throws(
    () =>
      articleMarkdown(
        `<div class="sl-markdown-content"><div class="diagram"><svg></svg></div></div>`,
        page,
      ),
    /Missing diagram title/,
  );
});

test("Markdown starts with the sections that are before the article", () => {
  const markdown = articleMarkdown(
    `<main><section class="home-section"><h2>First</h2></section>
 <section class="landing-section"><h2>Second</h2></section>
 <div class="sl-markdown-content"><section class="landing-section"><h2>Third</h2></section></div></main>
 <footer class="home-section">Footer</footer>`,
    page,
  );
  assert.match(markdown, /## First\n\n## Second\n\n## Third/);
  assert.equal(markdown.match(/Third/g).length, 1);
  assert.doesNotMatch(markdown, /Footer/);
});

test("Markdown keeps the hidden text that names an interactive choice", () => {
  const markdown = articleMarkdown(
    `<main><div class="sl-markdown-content"><p><span class="sr-only" data-markdown>For a chart: </span>You ship one package<span class="sr-only"> (new tab)</span></p></div></main>`,
    page,
  );
  assert.match(markdown, /For a chart: You ship one package$/m);
});

test("Markdown keeps the written steps of the demonstration without its controls", () => {
  const markdown = articleMarkdown(
    `<main><div class="sl-markdown-content"><section class="demonstration"><p class="notice">Loading</p><div hidden><div data-markdown><h2>Crash an application</h2><ol><li>Download the file.</li><li>Choose the file.</li></ol></div><button>Close</button></div></section></div></main>`,
    page,
  );
  assert.match(
    markdown,
    /## Crash an application\n\n1\. Download the file\.\n2\. Choose the file\./,
  );
  assert.doesNotMatch(markdown, /Loading|Close/);
});

test("Markdown has no empty entry for the bar of a chart", () => {
  const markdown = articleMarkdown(
    `<main><div class="sl-markdown-content"><dl><div><dt>Image</dt><dd>2 MiB</dd><dd aria-hidden="true"></dd></div><div><dt>Package</dt><dd>50 KiB</dd><dd aria-hidden="true"><i></i></dd></div></dl></div></main>`,
    page,
  );
  assert.match(markdown, /- Image\n\n +2 MiB\n\n- Package\n\n +50 KiB$/m);
});
