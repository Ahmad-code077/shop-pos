import { test } from "node:test";
import assert from "node:assert/strict";
import { isLowStock } from "../lib/lowStock.ts";

test("an item is low at its own reorder level, else at the shop-wide alert", () => {
  assert.equal(isLowStock({ stock: 47, reorderPoint: 50 }, 5), true);
  assert.equal(isLowStock({ stock: 5, reorderPoint: 3 }, 5), false);
  assert.equal(isLowStock({ stock: 5, reorderPoint: 0 }, 5), true);
});
