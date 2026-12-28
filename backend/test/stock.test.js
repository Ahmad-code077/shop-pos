const test = require('node:test');
const assert = require('node:assert/strict');
const { lacksStock, writeStockLevel, quantityByProduct, isLowStock, findLowStock } = require('../src/lib/stock');

test('lacksStock: refuses oversells unless the shop allows negative stock', () => {
  assert.equal(lacksStock({ allowNegativeStock: false }, 5, 5), false);
  assert.equal(lacksStock({ allowNegativeStock: false }, 5, 5.0001), true);
  assert.equal(lacksStock({ allowNegativeStock: false }, 0.1 + 0.2, 0.3), false); // float dust is not a shortage
  assert.equal(lacksStock({ allowNegativeStock: true }, 0, 99), false);
  assert.equal(lacksStock(null, 1, 2), true); // no settings row: the strict rule applies
});

// writeStockLevel only needs a tx exposing shopSettings.findFirst and product.update.
const fakeTx = (allowNegativeStock) => {
  const updates = [];
  return {
    updates,
    shopSettings: { findFirst: async () => ({ allowNegativeStock }) },
    product: { update: async (args) => (updates.push(args), { id: args.where.id, stock: args.data.stock }) },
  };
};

test('writeStockLevel: writes non-negative levels without consulting settings rules', async () => {
  const tx = fakeTx(false);
  assert.deepEqual(await writeStockLevel(tx, { id: 7 }, 12, 'no'), { id: 7, stock: 12 });
  assert.deepEqual(await writeStockLevel(tx, { id: 7 }, 0, 'no'), { id: 7, stock: 0 });
});

test('writeStockLevel: a negative level is a 409 with the caller message, or clamps to 0 when allowed', async () => {
  await assert.rejects(writeStockLevel(fakeTx(false), { id: 7 }, -1, 'Insufficient stock (have 0)'), (e) => e.status === 409 && e.message === 'Insufficient stock (have 0)');
  const tx = fakeTx(true);
  assert.deepEqual(await writeStockLevel(tx, { id: 7 }, -3, 'no'), { id: 7, stock: 0 });
});

test('quantityByProduct: the same product on several lines is summed', () => {
  assert.deepEqual([...quantityByProduct([{ productId: 1, quantity: 5 }, { productId: 2, quantity: 1 }, { productId: 1, quantity: 5 }])], [[1, 10], [2, 1]]);
});

test('isLowStock: the item reorder level wins over the shop-wide alert', () => {
  assert.equal(isLowStock({ stock: 47, reorderPoint: 50 }, 5), true);
  assert.equal(isLowStock({ stock: 5, reorderPoint: 3 }, 5), false);
  assert.equal(isLowStock({ stock: 5, reorderPoint: 0 }, 5), true);
  assert.equal(isLowStock({ stock: 6, reorderPoint: 0 }, 5), false);
});

test('findLowStock: keeps low items in stock order and honours the limit', async () => {
  const rows = [
    { id: 1, stock: 2, reorderPoint: 0 },
    { id: 2, stock: 47, reorderPoint: 50 },
    { id: 3, stock: 97, reorderPoint: 40 },
  ];
  const db = { product: { findMany: async () => rows } };
  assert.deepEqual((await findLowStock(db, 5)).map((p) => p.id), [1, 2]);
  assert.deepEqual((await findLowStock(db, 5, 1)).map((p) => p.id), [1]);
});
