// Backup and restore for local installs, built on the desktop edition's datastore.
// The running server never opens pos.db through this file's SQLite library (see createBackupFile).
// Restore never swaps the database under a running server: the upload is checked,
// parked as restore-pending.zip, and applied by applyPendingRestore() on the next start.
const fs = require('fs');
const os = require('os');
const path = require('path');
const ds = require('../desktop/datastore');
const { version: APP_VERSION } = require('../../package.json');

const MIGRATIONS_DIR = path.join(__dirname, '..', '..', 'prisma', 'migrations');
const PENDING = 'restore-pending.zip';
const RESULT = 'restore-result.json';
const AUTO_PREFIX = 'auto-';
const KEEP_AUTO = 14;
const DAY_MS = 24 * 60 * 60 * 1000;
// Exit code the start scripts treat as "restart me" rather than a crash.
const RESTART_EXIT_CODE = 3;

/** Folder holding pos.db, taken from DATABASE_URL so backups follow the real database. */
function dataDir() {
  const url = process.env.DATABASE_URL || 'file:./data/pos.db';
  return path.dirname(path.resolve(url.replace(/^file:/, '')));
}

const backupsDir = () => path.join(dataDir(), 'backups');
const pad = (n) => String(n).padStart(2, '0');
const stamp = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;

const ASSETS = ['signatures', 'product-images', 'display-key'];

/**
 * Zip a snapshot of the live data. The snapshot is taken with VACUUM INTO on the
 * server's own connection: a second SQLite library opening the live file would share
 * no locks with Prisma's copy and delete its WAL on close, losing later writes.
 */
async function createBackupFile(destFile) {
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-snapshot-'));
  try {
    const prisma = require('./prisma'); // required lazily: loading it opens the database
    const copy = path.join(stage, 'pos.db');
    await prisma.$executeRawUnsafe(`VACUUM INTO '${copy.replace(/'/g, "''")}'`);
    for (const name of ASSETS) {
      const src = path.join(dataDir(), name);
      if (fs.existsSync(src)) fs.cpSync(src, path.join(stage, name), { recursive: true });
    }
    return ds.createBackup({ dataDir: stage, destFile, appVersion: APP_VERSION });
  } catch (err) {
    return { ok: false, code: 'BACKUP_FAILED', message: `Backup failed: ${err.message}` };
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

/** Zip the data into a temp file for download; the caller deletes it. */
function backupToTemp(now = new Date()) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shop-backup-')), `shop-backup-${stamp(now)}.zip`);
  return createBackupFile(file);
}

function listAutoBackups() {
  const dir = backupsDir();
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.startsWith(AUTO_PREFIX) && f.endsWith('.zip'))
    .sort()
    .reverse()
    .map((name) => ({ name, bytes: fs.statSync(path.join(dir, name)).size, createdAt: fs.statSync(path.join(dir, name)).mtime.toISOString() }));
}

/** Path of a listed auto backup, or null for anything else (no path tricks). */
function autoBackupPath(name) {
  return listAutoBackups().some((b) => b.name === name) ? path.join(backupsDir(), name) : null;
}

function pruneAuto(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir).filter((f) => f.startsWith(AUTO_PREFIX) && f.endsWith('.zip')).sort();
  files.slice(0, Math.max(0, files.length - KEEP_AUTO)).forEach((f) => fs.rmSync(path.join(dir, f), { force: true }));
}

/** One auto backup into data/backups, copied to BACKUP_DIR (USB, Drive folder) when set. */
async function runAutoBackup(now = new Date()) {
  const file = path.join(backupsDir(), `${AUTO_PREFIX}${stamp(now)}.zip`);
  const made = await createBackupFile(file);
  if (!made.ok) {
    console.error(`auto backup failed: ${made.message}`);
    return made;
  }
  pruneAuto(backupsDir());
  const extra = process.env.BACKUP_DIR;
  if (extra) {
    try {
      fs.mkdirSync(extra, { recursive: true });
      fs.copyFileSync(file, path.join(extra, path.basename(file)));
      pruneAuto(extra);
    } catch (err) {
      console.error(`auto backup copy to BACKUP_DIR failed: ${err.message}`);
    }
  }
  return made;
}

function startAutoBackup() {
  const run = () => runAutoBackup().catch((err) => console.error(`auto backup failed: ${err.message}`));
  setTimeout(run, 30 * 1000).unref();
  setInterval(run, DAY_MS).unref();
}

/** Check an uploaded backup and park it for the next start. Nothing live is touched. */
function stageRestore(buffer) {
  const dir = dataDir();
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-restore-'));
  const upload = path.join(scratch, 'upload.zip');
  try {
    fs.writeFileSync(upload, buffer);
    const insp = ds.inspectSource({ source: upload, migrationsDir: MIGRATIONS_DIR, scratchDir: scratch });
    if (!insp.ok) return insp;
    fs.copyFileSync(upload, path.join(dir, PENDING));
    return { ok: true, summary: insp.summary };
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

/**
 * Apply a parked restore, then bring the database up to this version.
 * Must run before anything opens the database. Returns null when nothing was pending.
 */
function applyPendingRestore(now = new Date()) {
  const dir = dataDir();
  const pending = path.join(dir, PENDING);
  if (!fs.existsSync(pending)) return null;
  let result = ds.importInto({ dataDir: dir, source: pending, migrationsDir: MIGRATIONS_DIR, replace: true, appVersion: APP_VERSION });
  if (result.ok) {
    const prep = ds.prepare({ dataDir: dir, migrationsDir: MIGRATIONS_DIR });
    if (!prep.ok) result = { ...prep, safetyBackup: result.safetyBackup };
  }
  fs.rmSync(pending, { force: true });
  const record = { at: now.toISOString(), ok: result.ok, message: result.ok ? null : result.message, summary: result.summary ?? null, safetyBackup: result.safetyBackup ? path.basename(result.safetyBackup) : null };
  fs.writeFileSync(path.join(dir, RESULT), JSON.stringify(record, null, 2));
  console.log(result.ok ? `restore applied (safety copy: ${record.safetyBackup})` : `restore failed, data unchanged: ${result.message}`);
  return record;
}

function lastRestore() {
  try {
    return JSON.parse(fs.readFileSync(path.join(dataDir(), RESULT), 'utf8'));
  } catch {
    return null;
  }
}

module.exports = {
  RESTART_EXIT_CODE,
  dataDir,
  backupToTemp,
  listAutoBackups,
  autoBackupPath,
  runAutoBackup,
  startAutoBackup,
  stageRestore,
  applyPendingRestore,
  lastRestore,
};
