import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

import { fromHtml } from "hast-util-from-html";
import { select, selectAll } from "hast-util-select";

const page = fromHtml(readFileSync("dist/board-flasher/index.html", "utf8"));

test("the frame of the board manager can use a serial port and nothing else", () => {
  const frames = selectAll("iframe", page);
  assert.equal(frames.length, 1);
  const { title, allow, dataSource, sandbox, referrerPolicy } =
    frames[0].properties;
  assert.equal(title, "Xila board manager");
  assert.equal([allow].flat().join(" "), "serial https://board.xila.dev");
  assert.equal(dataSource, "https://board.xila.dev/#firmware");
  assert.equal(sandbox, undefined);
  assert.equal(referrerPolicy, undefined);
  assert.equal(select('meta[name="referrer"]', page), undefined);
});

test("the old addresses of the board flasher have their targets", () => {
  for (const identifier of [
    "wt32-sc01-plus",
    "nano-33-ble",
    "flash-the-board",
    "start-xila",
  ])
    assert.ok(select(`#${identifier}`, page), identifier);
  const links = selectAll("p[data-fallback] a", page).map(
    (link) => link.properties.href,
  );
  assert.deepEqual(links, [
    "https://board.xila.dev/#firmware",
    "/how-to/install-on-a-board/",
  ]);
  assert.ok(!existsSync("dist/boards"), "the build has no board files");
});

test("each board without an image has an entry to go to", () => {
  const hardware = fromHtml(
    readFileSync("dist/reference/supported-hardware/index.html", "utf8"),
  );
  const [manager] = selectAll("[data-board-manager]", page);
  const waiting = [manager.properties.dataWaiting].flat().join(" ").split(" ");
  assert.ok(waiting.includes("raspberry-pi-pico-2-w"));
  for (const identifier of waiting)
    assert.ok(select(`#board-${identifier}`, hardware), identifier);
});
