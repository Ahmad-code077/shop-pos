const express = require('express');
const fs = require('fs');
const path = require('path');
const { requireAuth, requireAdmin, requirePasswordConfirm, verifyPassword } = require('../middleware/auth');
const backup = require('../lib/backup');

const router = express.Router();
router.use(requireAuth, requireAdmin);

function sendAndDelete(res, file) {
  res.download(file, path.basename(file), () => fs.rmSync(path.dirname(file), { recursive: true, force: true }));
}

router.get('/', (req, res) => {
  res.json({ auto: backup.listAutoBackups(), lastRestore: backup.lastRestore(), extraFolder: process.env.BACKUP_DIR || null });
});

router.post('/download', requirePasswordConfirm, async (req, res) => {
  const made = await backup.backupToTemp();
  if (!made.ok) return res.status(500).json({ error: made.message });
  sendAndDelete(res, made.file);
});

router.post('/auto/:name', requirePasswordConfirm, (req, res) => {
  const file = backup.autoBackupPath(req.params.name);
  if (!file) return res.status(404).json({ error: 'Backup not found' });
  res.download(file, req.params.name);
});

// The zip is the raw body, so the password comes in a header instead of JSON.
router.post('/restore', express.raw({ type: () => true, limit: '500mb' }), async (req, res) => {
  if (!(await verifyPassword(req.user.id, req.get('x-confirm-password')))) {
    return res.status(401).json({ error: 'Confirm your password to continue', code: 'PASSWORD_CONFIRM_REQUIRED' });
  }
  if (!req.body?.length) return res.status(400).json({ error: 'Choose a backup file first' });
  const staged = backup.stageRestore(req.body);
  if (!staged.ok) return res.status(400).json({ error: staged.message, code: staged.code });
  res.json({ ok: true, summary: staged.summary, restarting: true });
  res.on('finish', () => setTimeout(() => process.exit(backup.RESTART_EXIT_CODE), 300));
});

module.exports = router;
