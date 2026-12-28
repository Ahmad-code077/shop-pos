const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const { withRunningBalance, receivedValue } = require('../src/lib/supplierAccount');

test('running balance goes oldest to newest; received value is quantity times cost', () => {
  const rows = withRunningBalance([
    { id: 2, type: 'PAYMENT', amount: 1500, createdAt: '2026-01-02' },
    { id: 1, type: 'BILL', amount: 6500.5, createdAt: '2026-01-01' },
  ]);
  assert.deepEqual(rows.map((r) => r.balance), [6500.5, 5000.5]);
  assert.equal(receivedValue([{ quantity: 100, unitCost: 40 }, { quantity: 0.5, unitCost: 10.01 }]), 4005.01);
});

const PW = 'test-only-password';
let srv;
let admin;
test.before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  assert.equal((await admin.post('/api/auth/register', { name: 'Owner', email: 'o@example.com', password: PW })).status, 201);
  assert.equal((await admin.post('/api/auth/login', { email: 'o@example.com', password: PW })).status, 200);
  assert.equal((await admin.post('/api/settings', { shopName: 'Plumbing', address1: 'Bazaar' })).status, 201);
});
test.after(() => srv?.stop());

test('receiving goods bills the supplier; payments and manual bills move what is owed', async () => {
  const sup = (await admin.post('/api/purchasing/suppliers', { name: 'Ali Traders' })).data;
  const pipe = (await admin.post('/api/products', { name: 'Pipe', unit: 'FT', purchasePrice: 40, sellingPrice: 50 })).data;
  const po = (await admin.post('/api/purchasing/orders', { supplierId: sup.id, items: [{ productId: pipe.id, quantity: 100, unitCost: 40 }] })).data;
  const line = (await admin.get(`/api/purchasing/orders/${po.id}`)).data.items[0];

  // Part of the order arrives first: only that part is billed.
  assert.equal((await admin.post(`/api/purchasing/orders/${po.id}/receive`, { items: [{ itemId: line.id, quantity: 60 }] })).status, 200);
  let list = (await admin.get('/api/purchasing/suppliers')).data;
  assert.equal(list.find((s) => s.id === sup.id).owed, 2400);

  assert.equal((await admin.post(`/api/purchasing/orders/${po.id}/receive`, { items: [{ itemId: line.id, quantity: 40 }] })).status, 200);
  assert.equal((await admin.post(`/api/purchasing/suppliers/${sup.id}/payments`, { amount: 1500, method: 'JAZZCASH', note: 'part payment' })).status, 201);
  assert.equal((await admin.post(`/api/purchasing/suppliers/${sup.id}/bills`, { amount: 700, reference: 'AT-552' })).status, 201);

  const acct = (await admin.get(`/api/purchasing/suppliers/${sup.id}/account`)).data;
  assert.equal(acct.owed, 4000 - 1500 + 700);
  assert.deepEqual(acct.entries.map((e) => [e.type, e.amount, e.balance]), [
    ['BILL', 700, 3200],
    ['PAYMENT', 1500, 2500],
    ['BILL', 1600, 4000],
    ['BILL', 2400, 2400],
  ]);
  assert.equal(acct.entries[1].method, 'JAZZCASH');
  assert.equal(acct.entries[3].reference, po.number);

  assert.equal((await admin.post(`/api/purchasing/suppliers/${sup.id}/payments`, { amount: 0 })).status, 400);
  assert.equal((await admin.post(`/api/purchasing/suppliers/${sup.id}/payments`, { amount: 5, method: 'UPI' })).status, 400);

  // A hand-typed entry can be undone with the password; an order's bill cannot.
  const manual = acct.entries[0];
  assert.equal((await admin.del(`/api/purchasing/suppliers/${sup.id}/entries/${manual.id}`, {})).status, 401);
  assert.equal((await admin.del(`/api/purchasing/suppliers/${sup.id}/entries/${manual.id}`, { confirmPassword: PW })).status, 204);
  assert.equal((await admin.del(`/api/purchasing/suppliers/${sup.id}/entries/${acct.entries[3].id}`, { confirmPassword: PW })).status, 409);
  assert.equal((await admin.get(`/api/purchasing/suppliers/${sup.id}/account`)).data.owed, 2500);
});

test('a supplier with account history cannot be deleted', async () => {
  const sup = (await admin.post('/api/purchasing/suppliers', { name: 'Cash Supplier' })).data;
  assert.equal((await admin.post(`/api/purchasing/suppliers/${sup.id}/bills`, { amount: 100 })).status, 201);
  assert.equal((await admin.del(`/api/purchasing/suppliers/${sup.id}`)).status, 409);
});
