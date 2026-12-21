import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { findBoard } from "../scripts/board-targets.mjs";

const snapshot = JSON.parse(
  readFileSync(
    new URL("../src/data/firmware-measurements.json", import.meta.url),
  ),
);
const isSize = (value) => Number.isSafeInteger(value) && value > 0;

test("firmware measurements record the linked builds and their memory limits", () => {
  assert.match(snapshot.revision, /^[0-9a-f]{40}$/);
  assert.match(snapshot.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(isSize(snapshot.run));
  assert.equal(snapshot.measurements.length, 8);

  const boards = snapshot.measurements.map(({ board }) => board);
  assert.deepEqual(boards, [...new Set(boards)].sort());
  for (const row of snapshot.measurements) {
    assert.ok(
      findBoard(row.board) ||
        ["esp32-c3-qemu", "esp32-c3-generic"].includes(row.board),
      row.board,
    );
    assert.ok(row.name && row.features && row.ciJob);
    assert.match(row.manifest, /^examples\/.*\/Cargo\.toml$/);
    for (const field of [
      "job",
      "image",
      "partition",
      "staticRam",
      "ram",
      "primaryHeap",
    ]) {
      assert.ok(isSize(row[field]), `${row.board}: ${field}`);
    }
    assert.ok(row.image <= row.partition);
    assert.ok(row.staticRam < row.ram);
    assert.ok(
      Number.isSafeInteger(row.heapReservation) && row.heapReservation >= 0,
    );
    assert.ok(row.heapReservation < row.staticRam);
    if (row.heapReservation) assert.equal(row.primaryHeap, row.heapReservation);
    else assert.ok(row.primaryHeap + row.staticRam <= row.ram);
  }
});
