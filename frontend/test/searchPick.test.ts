import { test } from "node:test";
import assert from "node:assert/strict";
import { pickSearchResult } from "../lib/searchPick.ts";

const rows = [
  { name: "Tap Chrome", barcode: "TAP1", stock: 0 },
  { name: "Tap Brass", barcode: "TAP2", stock: 4 },
  { name: "Tap Handle", barcode: "TAP22", stock: 9 },
];

test("Enter adds the first in-stock row, skipping sold-out items", () => {
  assert.equal(pickSearchResult(rows, "tap", 0, false), 1);
});

test("an exact barcode match wins over the highlighted row", () => {
  assert.equal(pickSearchResult(rows, "tap22", 1, false), 2);
});

test("the row chosen with the arrow keys is added", () => {
  assert.equal(pickSearchResult(rows, "tap", 2, false), 2);
});

test("sold-out rows are sellable when negative stock is allowed", () => {
  assert.equal(pickSearchResult(rows, "tap", 0, true), 0);
});

test("nothing to add returns -1", () => {
  assert.equal(pickSearchResult([], "tap", 0, false), -1);
  assert.equal(pickSearchResult([rows[0]], "tap", 0, false), -1);
});
