/*
 * README of a package version in the catalog (decision record 0035).
 *
 * Renders a Markdown subset with DOM nodes and `textContent` only. It never
 * inserts the README as HTML. Links and images resolve against the README
 * URL, which names the commit of the release.
 */

import { isPinnedReadmeUrl } from "./package-presentation.mjs";

function resolveTarget(target, base) {
  if (/^\/\/|[\\\s\u0000-\u001f]/.test(target)) return null;
  try {
    const url = new URL(target, base);
    return url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/** Open a GitHub file on github.com at the same commit. */
export function resolveReadmeLink(target, readmeUrl) {
  const url = resolveTarget(target, readmeUrl);
  if (!url) return null;
  if (url.hostname === "raw.githubusercontent.com") {
    const [, owner, repository, ...rest] = url.pathname.split("/");
    if (owner && repository && rest.length > 0) {
      return `https://github.com/${owner}/${repository}/blob/${rest.join("/")}${url.hash}`;
    }
  }
  return url.href;
}

/** Load only relative image files below the pinned README directory. */
export function resolveReadmeImage(target, readmeUrl) {
  // A leading `./` names the README directory itself.
  const path = target.replace(/^(?:\.\/)+/, "");
  if (
    !isPinnedReadmeUrl(readmeUrl) ||
    !/^[A-Za-z0-9_./-]+\.(?:png|jpe?g|webp)$/i.test(path) ||
    path.split("/").some((part) => !part || part === "." || part === "..")
  ) {
    return null;
  }
  return new URL(path, readmeUrl).href;
}

// The `s` flag lets `.` match U+2028 and U+2029. Without it, a long line that
// contains one of them takes quadratic time to reject.
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/s;
const HEADING_RE = /^ {0,3}(#{1,6})([ \t].*)?$/;
const MAXIMUM_COLUMNS = 32;
const MAXIMUM_ROWS = 256;
const MAXIMUM_CELLS = 2048;
const RULE_RE = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const LIST_ITEM_RE = /^( {0,3})([-*+]|\d{1,9}[.)])(?:[ \t]+(.*))?$/s;
const QUOTE_RE = /^ {0,3}> ?(.*)$/;
// Each run of spaces has one possible match, so a long line takes linear time.
const TABLE_SEPARATOR_RE =
  /^(?: {0,3}\|)?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*(?:\|[ \t]*)?$/;
const HTML_COMMENT_RE = /^ {0,3}<!--.*-->[ \t]*$/;
const HTML_COMMENT_START_RE = /^ {0,3}<!--/;

function isBlank(line) {
  return line.trim() === "";
}

/** A comment that continues on the next lines. */
function opensComment(line) {
  return HTML_COMMENT_START_RE.test(line) && !line.includes("-->");
}

function splitTableRow(line) {
  let text = line.trim();
  if (text.startsWith("|")) text = text.slice(1);
  if (text.endsWith("|") && !text.endsWith("\\|")) text = text.slice(0, -1);
  const cells = [];
  let cell = "";
  let inCode = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === "\\" && text[index + 1] === "|") {
      cell += "|";
      index += 1;
    } else if (character === "`") {
      inCode = !inCode;
      cell += character;
    } else if (character === "|" && !inCode) {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += character;
    }
  }
  cells.push(cell.trim());
  return cells;
}

function startsBlock(line, nextLine, orderedList = false) {
  const marker = LIST_ITEM_RE.exec(line)?.[2];

  return (
    HTML_COMMENT_RE.test(line) ||
    opensComment(line) ||
    FENCE_RE.test(line) ||
    HEADING_RE.test(line) ||
    RULE_RE.test(line) ||
    (marker &&
      (orderedList ||
        !/\d/.test(marker) ||
        Number.parseInt(marker, 10) === 1)) ||
    QUOTE_RE.test(line) ||
    (line.includes("|") &&
      nextLine !== undefined &&
      TABLE_SEPARATOR_RE.test(nextLine))
  );
}

/** Parse Markdown `text` into a list of blocks. */
export function parseMarkdown(text) {
  return parseBlocks(text.replace(/\r\n?/g, "\n").split("\n"), 0, {
    cells: MAXIMUM_CELLS,
  });
}

function parseBlocks(lines, depth, budget) {
  const blocks = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (isBlank(line) || HTML_COMMENT_RE.test(line)) {
      index += 1;
      continue;
    }
    if (opensComment(line)) {
      // An unclosed comment hides the rest of the README, as on GitHub.
      do index += 1;
      while (index < lines.length && !lines[index].includes("-->"));
      index += 1;
      continue;
    }
    const fence = FENCE_RE.exec(line);
    if (fence) {
      const marker = fence[1];
      const end = new RegExp(`^\\s*${marker[0]}{${marker.length},}\\s*$`);
      const start = ++index;
      while (index < lines.length && !end.test(lines[index])) index += 1;
      blocks.push({
        type: "code",
        language: fence[2].trim(),
        text: lines.slice(start, index).join("\n"),
      });
      index += 1;
      continue;
    }
    const heading = HEADING_RE.exec(line);
    if (heading) {
      blocks.push({
        type: "heading",
        level: heading[1].length,
        children: parseInline(
          (heading[2] ?? "")
            .trimEnd()
            .replace(/[ \t]#+$/, "")
            .trim(),
        ),
      });
      index += 1;
      continue;
    }
    if (RULE_RE.test(line)) {
      blocks.push({ type: "rule" });
      index += 1;
      continue;
    }
    if (line.includes("|") && TABLE_SEPARATOR_RE.test(lines[index + 1] ?? "")) {
      const start = index;
      const header = splitTableRow(line);
      const width = header.length;
      index += 2;
      while (lines[index]?.includes("|")) index += 1;
      // Count the header and all padded cells before allocating any rows.
      const height = index - start - 1;
      const cells = width * height;
      if (
        width !== splitTableRow(lines[start + 1]).length ||
        width > MAXIMUM_COLUMNS ||
        height > MAXIMUM_ROWS ||
        cells > budget.cells
      ) {
        blocks.push({
          type: "code",
          text: lines.slice(start, index).join("\n"),
        });
      } else {
        budget.cells -= cells;
        const rows = lines.slice(start + 2, index).map((row) =>
          splitTableRow(row)
            .slice(0, width)
            .map((cell) => parseInline(cell)),
        );
        blocks.push({
          type: "table",
          header: header.map((cell) => parseInline(cell)),
          rows,
        });
      }
      continue;
    }
    if (QUOTE_RE.test(line)) {
      const quoted = [];
      while (index < lines.length && QUOTE_RE.test(lines[index])) {
        quoted.push(QUOTE_RE.exec(lines[index])[1]);
        index += 1;
      }
      blocks.push({
        type: "quote",
        children: depth < 8 ? parseBlocks(quoted, depth + 1, budget) : [],
      });
      continue;
    }
    const item = LIST_ITEM_RE.exec(line);
    if (item) {
      const ordered = /\d/.test(item[2]);
      const items = [];
      while (index < lines.length) {
        const match = LIST_ITEM_RE.exec(lines[index]);
        if (!match || /\d/.test(match[2]) !== ordered) break;
        const indent = match[1].length + match[2].length + 1;
        const content = [match[3] ?? ""];
        index += 1;
        while (index < lines.length) {
          const next = lines[index];
          if (isBlank(next)) {
            const following = lines[index + 1];
            if (following !== undefined && /^\s{2,}\S/.test(following)) {
              content.push("");
              index += 1;
              continue;
            }
            break;
          }
          if (/^\s{2,}\S/.test(next)) {
            const strip = Math.min(
              indent,
              next.length - next.trimStart().length,
            );
            content.push(next.slice(strip));
          } else if (!startsBlock(next, lines[index + 1], ordered)) {
            content.push(next);
          } else {
            break;
          }
          index += 1;
        }
        items.push(depth < 8 ? parseBlocks(content, depth + 1, budget) : []);
        while (index < lines.length && isBlank(lines[index])) {
          const following = lines[index + 1];
          const nextItem =
            following === undefined ? null : LIST_ITEM_RE.exec(following);
          if (!nextItem || /\d/.test(nextItem[2]) !== ordered) break;
          index += 1;
        }
      }
      blocks.push({
        type: "list",
        ordered,
        start: ordered ? Number.parseInt(item[2], 10) : 1,
        items,
      });
      continue;
    }
    const paragraph = [];
    while (
      index < lines.length &&
      !isBlank(lines[index]) &&
      (paragraph.length === 0 || !startsBlock(lines[index], lines[index + 1]))
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    blocks.push({
      type: "paragraph",
      children: parseInline(paragraph.join("\n")),
    });
  }
  return blocks;
}

const ESCAPABLE = "\\`*_{}[]()#+-.!|<>~\"'";

/** Pair brackets once so unmatched opening brackets take linear time. */
function closingBrackets(text) {
  const stack = [];
  const pairs = new Map();
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === "\\") index += 1;
    else if (character === "`") {
      const end = text.indexOf("`", index + 1);
      if (end >= 0) index = end;
    } else if (character === "[") stack.push(index);
    else if (character === "]" && stack.length) pairs.set(stack.pop(), index);
  }
  return pairs;
}

/** Parse `(destination "title")` at `start`; return the destination and the end. */
function linkDestination(text, start) {
  if (text[start] !== "(") return null;
  let index = start + 1;
  while (text[index] === " ") index += 1;
  let destination = "";
  if (text[index] === "<") {
    const end = text.indexOf(">", index);
    if (end < 0) return null;
    destination = text.slice(index + 1, end);
    index = end + 1;
  } else {
    const first = index;
    let depth = 0;
    while (index < text.length && !/\s/.test(text[index])) {
      // Bound repeated scans of nested, incomplete destinations.
      if (text[index] === "(" && ++depth > 32) return null;
      if (text[index] === ")") {
        if (depth === 0) break;
        depth -= 1;
      }
      index += 1;
    }
    destination = text.slice(first, index);
  }
  while (text[index] === " " || text[index] === "\n") index += 1;
  const quote = text[index];
  if (quote === '"' || quote === "'") {
    const end = text.indexOf(quote, index + 1);
    if (end < 0) return null;
    index = end + 1;
    while (text[index] === " ") index += 1;
  }
  if (text[index] !== ")") return null;
  return { destination, end: index + 1 };
}

function isWordCharacter(character) {
  return character !== undefined && /[\p{L}\p{N}]/u.test(character);
}

/** Parse the inline Markdown of `text` into nodes. */
export function parseInline(text, depth = 0) {
  const nodes = [];
  let brackets;
  // A failed search rules out this closing marker for the remaining text.
  const unmatched = new Set();
  let plain = "";
  const flush = () => {
    if (plain) nodes.push({ type: "text", text: plain });
    plain = "";
  };
  let index = 0;
  while (index < text.length) {
    const character = text[index];
    if (character === "\\" && ESCAPABLE.includes(text[index + 1])) {
      plain += text[index + 1];
      index += 2;
      continue;
    }
    if (character === "\\" && text[index + 1] === "\n") {
      flush();
      nodes.push({ type: "break" });
      index += 2;
      continue;
    }
    if (character === "`") {
      let run = 1;
      while (text[index + run] === "`") run += 1;
      const marker = "`".repeat(run);
      let end = text.indexOf(marker, index + run);
      while (end >= 0 && text[end + run] === "`") {
        end = text.indexOf(marker, end + run + 1);
      }
      if (end >= 0) {
        let code = text.slice(index + run, end).replace(/\n/g, " ");
        if (code.length > 2 && code.startsWith(" ") && code.endsWith(" ")) {
          code = code.slice(1, -1);
        }
        flush();
        nodes.push({ type: "code", text: code });
        index = end + run;
        continue;
      }
      plain += marker;
      index += run;
      continue;
    }
    const isImage = character === "!" && text[index + 1] === "[";
    if (character === "[" || isImage) {
      const open = isImage ? index + 1 : index;
      brackets ??= closingBrackets(text);
      const close = brackets.get(open) ?? -1;
      const target = close < 0 ? null : linkDestination(text, close + 1);
      if (target) {
        const label = text.slice(open + 1, close);
        flush();
        if (isImage) {
          nodes.push({
            type: "image",
            source: target.destination,
            alternative: label,
          });
        } else {
          nodes.push({
            type: "link",
            href: target.destination,
            children:
              depth < 4
                ? parseInline(label, depth + 1)
                : [{ type: "text", text: label }],
          });
        }
        index = target.end;
        continue;
      }
    }
    if (character === "<") {
      const autolink = /^<(https:\/\/[^\s<>]+)>/.exec(text.slice(index));
      if (autolink) {
        flush();
        nodes.push({
          type: "link",
          href: autolink[1],
          children: [{ type: "text", text: autolink[1] }],
        });
        index += autolink[0].length;
        continue;
      }
    }
    if (character === "*" || character === "_") {
      const strong = text[index + 1] === character;
      const marker = strong ? character.repeat(2) : character;
      const after = text[index + marker.length];
      const canOpen =
        after !== undefined &&
        !/\s/.test(after) &&
        (character === "*" || !isWordCharacter(text[index - 1]));
      if (canOpen && depth < 4 && !unmatched.has(marker)) {
        let end = text.indexOf(marker, index + marker.length + 1);
        while (
          end >= 0 &&
          (/\s/.test(text[end - 1]) ||
            (character === "_" && isWordCharacter(text[end + marker.length])) ||
            (!strong && text[end + 1] === character))
        ) {
          end = text.indexOf(marker, end + (strong ? marker.length : 2));
        }
        if (end >= 0) {
          flush();
          nodes.push({
            type: strong ? "strong" : "emphasis",
            children: parseInline(
              text.slice(index + marker.length, end),
              depth + 1,
            ),
          });
          index = end + marker.length;
          continue;
        }
        unmatched.add(marker);
      }
    }
    plain += character === "\n" ? " " : character;
    index += 1;
  }
  flush();
  return nodes;
}

/** Place README headings below the panel heading at level three. */
export function renderMarkdown(blocks, readmeUrl, document) {
  const fragment = document.createDocumentFragment();
  const element = (name, text) => {
    const node = document.createElement(name);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const scrollArea = (tag, label) => {
    const area = element(tag);
    area.tabIndex = 0;
    area.setAttribute("role", "region");
    area.setAttribute("aria-label", label);
    return area;
  };
  const inline = (parent, nodes, insideLink = false) => {
    for (const node of nodes) {
      if (node.type === "text") {
        parent.append(document.createTextNode(node.text));
      } else if (node.type === "break") {
        parent.append(element("br"));
      } else if (node.type === "code") {
        parent.append(element("code", node.text));
      } else if (node.type === "strong" || node.type === "emphasis") {
        const child = element(node.type === "strong" ? "strong" : "em");
        inline(child, node.children, insideLink);
        parent.append(child);
      } else if (node.type === "link" || node.type === "image") {
        const image = node.type === "image";
        const source = image && resolveReadmeImage(node.source, readmeUrl);
        if (source) {
          const picture = element("img");
          picture.src = source;
          picture.alt = node.alternative || (insideLink ? node.source : "");
          picture.loading = "lazy";
          picture.decoding = "async";
          picture.referrerPolicy = "no-referrer";
          parent.append(picture);
          continue;
        }
        const href =
          !insideLink &&
          resolveReadmeLink(image ? node.source : node.href, readmeUrl);
        const label = href ? element("a") : parent;
        if (href) {
          label.href = href;
          label.rel = "noopener noreferrer nofollow";
          parent.append(label);
        }
        if (image) {
          const text = `Image: ${node.alternative || node.source}`;
          label.append(document.createTextNode(text));
        } else {
          inline(label, node.children, true);
        }
      }
    }
  };
  const blocksInto = (parent, list) => {
    for (const block of list) {
      if (block.type === "heading") {
        const level = Math.min(6, block.level + 3);
        const heading = element(`h${level}`);
        inline(heading, block.children);
        parent.append(heading);
      } else if (block.type === "paragraph") {
        const paragraph = element("p");
        inline(paragraph, block.children);
        parent.append(paragraph);
      } else if (block.type === "code") {
        const pre = scrollArea("pre", "README code");
        pre.append(element("code", block.text));
        parent.append(pre);
      } else if (block.type === "rule") {
        parent.append(element("hr"));
      } else if (block.type === "quote") {
        const quote = element("blockquote");
        blocksInto(quote, block.children);
        parent.append(quote);
      } else if (block.type === "list") {
        const list = element(block.ordered ? "ol" : "ul");
        if (block.ordered && block.start !== 1) list.start = block.start;
        for (const item of block.items) {
          const entry = element("li");
          if (item.length === 1 && item[0].type === "paragraph") {
            inline(entry, item[0].children);
          } else {
            blocksInto(entry, item);
          }
          list.append(entry);
        }
        parent.append(list);
      } else if (block.type === "table") {
        const wrapper = scrollArea("div", "README table");
        wrapper.className = "readme-table";
        const table = element("table");
        const head = element("thead");
        const body = element("tbody");
        const appendRow = (section, row, tag) => {
          const line = element("tr");
          for (let column = 0; column < block.header.length; column += 1) {
            const cell = element(tag);
            if (tag === "th") cell.scope = "col";
            inline(cell, row[column] ?? []);
            line.append(cell);
          }
          section.append(line);
        };
        appendRow(head, block.header, "th");
        for (const row of block.rows) appendRow(body, row, "td");
        table.append(head, body);
        wrapper.append(table);
        parent.append(wrapper);
      }
    }
  };
  blocksInto(fragment, blocks);
  return fragment;
}
