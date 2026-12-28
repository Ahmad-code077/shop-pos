import { test } from "node:test";
import assert from "node:assert/strict";
import { categoriesOf, filterStock, sortForCount, stockCsv } from "../lib/stockList.ts";

const rows = [
  { name: "Tap Chrome", category: "Taps", rack: "B2", unit: "PCS", stock: 4, reorderPoint: 3, purchasePrice: 900, sellingPrice: 1200 },
  { name: "Elbow 1/2in", category: "Fittings", rack: "A10", unit: "PCS", stock: 47, reorderPoint: 50, purchasePrice: 50, sellingPrice: 80 },
  { name: "Tee 3/4in", category: "Fittings", rack: "A2", unit: "PCS", stock: 30, reorderPoint: 10, purchasePrice: 60, sellingPrice: 90 },
  { name: "Pipe, 1/2in", category: "Pipes", rack: null, unit: "FT", stock: 97, reorderPoint: 40, purchasePrice: 40, sellingPrice: 50 },
];

test("filter by category and by low stock", () => {
  assert.deepEqual(filterStock(rows, { category: "Fittings", lowOnly: false }, 5).map((p) => p.name), ["Elbow 1/2in", "Tee 3/4in"]);
  assert.deepEqual(filterStock(rows, { category: "", lowOnly: true }, 5).map((p) => p.name), ["Elbow 1/2in"]);
});

test("unracked items come after racked ones in the same category", () => {
  const list = [
    { name: "Valve", category: "Pipes", rack: null, stock: 1, sellingPrice: 1 },
    { name: "Socket", category: "Pipes", rack: "C1", stock: 1, sellingPrice: 1 },
  ];
  assert.deepEqual(sortForCount(list).map((p) => p.name), ["Socket", "Valve"]);
});

test("counting order is category, then rack with A2 before A10, then name", () => {
  assert.deepEqual(sortForCount(rows).map((p) => p.name), ["Tee 3/4in", "Elbow 1/2in", "Pipe, 1/2in", "Tap Chrome"]);
});

test("categories are unique and sorted", () => {
  assert.deepEqual(categoriesOf(rows), ["Fittings", "Pipes", "Taps"]);
});

test("CSV quotes commas, starts with a BOM and hides cost when it is not visible", () => {
  const csv = stockCsv(rows);
  assert.ok(csv.startsWith("\uFEFFItem,Category,Rack,Unit,Stock,Reorder level,Cost price,"));
  assert.ok(csv.includes('"Pipe, 1/2in",Pipes,,FT,97,40,40,50,4850'));
  const noCost = stockCsv(rows.map(({ purchasePrice, ...r }) => (void purchasePrice, r)));
  assert.ok(!noCost.includes("Cost price"));
});
