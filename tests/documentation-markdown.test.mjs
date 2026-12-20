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
