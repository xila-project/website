import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

// Decision record 0025: captures of the shell are lossless, keep the display
// size of the board, and have a documented source.
const SCREENS = new URL("../public/screens/", import.meta.url);
const CONTENT = new URL("../src/content/docs/", import.meta.url);

/** Reads the size of a lossless WebP file, or returns undefined. */
function losslessWebpSize(bytes) {
  const isLossless =
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP" &&
    bytes.toString("ascii", 12, 16) === "VP8L" &&
    bytes[20] === 0x2f;
  if (!isLossless) return undefined;
  const bits = bytes.readUInt32LE(21);
  return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
}

const captures = fs
  .readdirSync(SCREENS)
  .filter((name) => name.endsWith(".webp"));

test("every capture is a lossless WebP file at its display size", () => {
  assert.ok(captures.length > 0);
  for (const name of captures) {
    const size = losslessWebpSize(fs.readFileSync(new URL(name, SCREENS)));
    // Another size than the display of the board is in the name of the file.
    const [, width, height] = name.match(/-(\d+)x(\d+)\.webp$/) ?? [, 480, 320];
    assert.deepEqual(
      size,
      { width: Number(width), height: Number(height) },
      `public/screens/${name} must be lossless WebP at ${width} x ${height} pixels.`,
    );
  }
});

test("the README of the captures lists every capture", () => {
  const readme = fs.readFileSync(new URL("README.md", SCREENS), "utf8");
  for (const name of captures) {
    assert.ok(
      readme.includes(`\`${name}\``),
      `public/screens/README.md does not list ${name}.`,
    );
  }
});

test("every Screen in the documentation shows an existing capture", () => {
  const files = fs.readdirSync(CONTENT, { recursive: true });
  for (const file of files.filter((name) => name.endsWith(".mdx"))) {
    const source = fs.readFileSync(new URL(file, CONTENT), "utf8");
    for (const [, src] of source.matchAll(/<Screen\s[^>]*?src="([^"]+)"/g)) {
      assert.ok(
        src.startsWith("/screens/") &&
          captures.includes(path.posix.basename(src)),
        `${file} shows ${src}, which is not a file of public/screens/.`,
      );
    }
  }
});
