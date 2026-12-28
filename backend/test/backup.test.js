const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const ds = require('../src/desktop/datastore');
const backup = require('../src/lib/backup');

const MIG = path.join(__dirname, '..', 'prisma', 'migrations');

// Each shop is created before anything opens it, the same order the server uses.
function freshShop() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-backup-test-'));
  assert.equal(ds.prepare({ dataDir: dir, migrationsDir: MIG }).ok, true);
  return dir;
}
const useShop = (dir) => (process.env.DATABASE_URL = `file:${path.join(dir, 'pos.db')}`);

// Read from a separate process: a second SQLite library inside this one is the bug under test.
function namesOnDisk(dir) {
  const script = `const D=require('better-sqlite3');const db=new D(process.argv[1],{readonly:true});console.log(JSON.stringify(db.prepare('SELECT name FROM Product ORDER BY id').all().map(r=>r.name)))`;
  return JSON.parse(execFileSync(process.execPath, ['-e', script, path.join(dir, 'pos.db')], { cwd: path.join(__dirname, '..') }).toString());
}

// One live shop served through Prisma for the whole file (Prisma binds to the first DATABASE_URL).
const live = freshShop();
useShop(live);
const prisma = require('../src/lib/prisma');
const addProduct = (name) => prisma.product.create({ data: { barcode: `B-${name}`, name, purchasePrice: 1, sellingPrice: 2 } });
after(() => prisma.$disconnect());

test('a backup while the server runs keeps every later sale and item', async () => {
  useShop(live);
  await addProduct('Elbow');
  const made = await backup.runAutoBackup(new Date(2026, 0, 1, 9, 0));
  assert.equal(made.ok, true, made.message);
  await addProduct('Tee');
  assert.equal(fs.existsSync(path.join(live, 'pos.db-wal')), true, 'the live WAL must survive a backup');
  await prisma.$queryRawUnsafe('PRAGMA wal_checkpoint(TRUNCATE)');
  assert.deepEqual(namesOnDisk(live), ['Elbow', 'Tee']);
});

test('a downloaded backup holds the data and auto backups are listed newest first', async () => {
  useShop(live);
  const made = await backup.backupToTemp();
  assert.equal(made.ok, true, made.message);
  const insp = ds.inspectSource({ source: made.file, migrationsDir: MIG, scratchDir: os.tmpdir() });
  assert.equal(insp.ok, true);
  assert.ok(insp.summary.products >= 1);
  assert.equal((await backup.runAutoBackup(new Date(2026, 0, 2, 9, 0))).ok, true);
  const names = backup.listAutoBackups().map((b) => b.name);
  assert.deepEqual(names.slice(0, 2), ['auto-2026-01-02-0900.zip', 'auto-2026-01-01-0900.zip']);
  assert.ok(backup.autoBackupPath('auto-2026-01-01-0900.zip'));
  assert.equal(backup.autoBackupPath('../pos.db'), null);
});

test('a parked restore is applied on start, once, with a safety copy of the old data', () => {
  // Restore runs before the server opens the database, so this shop is never opened by Prisma.
  const source = freshShop();
  const Database = require('better-sqlite3');
  const add = (dir, name) => {
    const db = new Database(path.join(dir, 'pos.db'));
    db.prepare('INSERT INTO Product (barcode,name,purchasePrice,sellingPrice,updatedAt) VALUES (?,?,1,2,CURRENT_TIMESTAMP)').run(`B-${name}`, name);
    db.close();
  };
  add(source, 'Elbow');
  add(source, 'Tap');
  const zip = path.join(source, 'export.zip');
  assert.equal(ds.createBackup({ dataDir: source, destFile: zip }).ok, true);

  const shop = freshShop();
  add(shop, 'Junk');
  useShop(shop);
  const staged = backup.stageRestore(fs.readFileSync(zip));
  assert.equal(staged.ok, true);
  assert.equal(staged.summary.products, 2);
  assert.deepEqual(namesOnDisk(shop), ['Junk'], 'staging must not touch the live database');

  const record = backup.applyPendingRestore();
  assert.equal(record.ok, true);
  assert.deepEqual(namesOnDisk(shop), ['Elbow', 'Tap']);
  assert.ok(fs.existsSync(path.join(shop, 'backups', record.safetyBackup)));
  assert.equal(backup.applyPendingRestore(), null, 'a restore is applied only once');
  assert.equal(backup.lastRestore().ok, true);
});

test('a file that is not a shop backup is refused and nothing is parked', () => {
  const shop = freshShop();
  useShop(shop);
  assert.equal(backup.stageRestore(Buffer.from('not a zip')).ok, false);
  assert.equal(fs.existsSync(path.join(shop, 'restore-pending.zip')), false);
});
