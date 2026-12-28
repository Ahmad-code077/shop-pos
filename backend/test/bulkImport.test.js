const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');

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

test('the stock-list export imports back: friendly headings, unit words, racks, no barcodes', async () => {
  const csv = [
    '\uFEFFItem,Category,Rack,Unit,Stock,Reorder level,Cost price,Sale price,Stock value (sale)',
    'PPR Tee 3/4in,Fittings,A1,pcs,30,10,60,90,2700',
    '"Pipe, 1/2in",Pipes,,Feet,97,40,40,50,4850',
    'Teflon Tape,Glue,C2,Roll,100,20,30,50,5000',
  ].join('\r\n');
  const res = await admin.raw('/api/products/import?format=csv', csv, 'text/csv');
  assert.equal(res.status, 200, JSON.stringify(res.data));
  assert.equal(res.data.committed, 3, JSON.stringify(res.data.results));

  const products = (await admin.get('/api/products')).data;
  const byName = Object.fromEntries(products.map((p) => [p.name, p]));
  assert.deepEqual(
    ['PPR Tee 3/4in', 'Pipe, 1/2in', 'Teflon Tape'].map((n) => [byName[n].unit, byName[n].rack, byName[n].stock, byName[n].reorderPoint, byName[n].purchasePrice, byName[n].sellingPrice]),
    [
      ['PCS', 'A1', 30, 10, 60, 90],
      ['FT', null, 97, 40, 40, 50],
      ['ROL', 'C2', 100, 20, 30, 50],
    ]
  );
  assert.ok(products.every((p) => /^2\d{12}$/.test(p.barcode)), 'items without a barcode get an in-store one');

  const again = await admin.raw('/api/products/import?format=csv', csv, 'text/csv');
  assert.equal(again.data.duplicates, 3, 'importing the same list twice adds nothing');
});

test('the template downloads with the plumbing columns', async () => {
  const sample = (await admin.get('/api/products/import/sample.csv')).data.toString();
  assert.match(sample, /^\uFEFF?name,category,unit,rack,purchase_price,selling_price,stock,reorder_point,supplier,barcode\r\n/);
  const back = await admin.raw('/api/products/import?format=csv&dry_run=1', sample, 'text/csv');
  assert.equal(back.data.errors, 0, JSON.stringify(back.data.results));
});
