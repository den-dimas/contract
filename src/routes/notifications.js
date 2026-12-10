const express = require('express');
const { query } = require('../db');
const { parseId } = require('../lib/parse');

const LIST_LIMIT = 50;
const SAFE_LINK = /^\/[a-z0-9/_-]*$/i;
const HOME_LINK = '/';

const router = express.Router();

router.get('/', async (req, res) => {
  const items = await query(
    `SELECT id, message, link, read_at, created_at FROM notifications
     WHERE user_id = ? ORDER BY id DESC LIMIT ${LIST_LIMIT}`,
    [req.user.id],
  );
  res.page('notifications/list', { title: 'Notifications', items });
});

router.post('/read-all', async (req, res) => {
  await query('UPDATE notifications SET read_at = NOW() WHERE user_id = ? AND read_at IS NULL', [req.user.id]);
  res.redirect('/notifications');
});

router.get('/:id', async (req, res) => {
  const rows = await query(
    'SELECT id, link FROM notifications WHERE id = ? AND user_id = ?',
    [parseId(req.params.id), req.user.id],
  );
  const item = rows[0];
  if (!item) return res.redirect('/notifications');
  await query('UPDATE notifications SET read_at = COALESCE(read_at, NOW()) WHERE id = ?', [item.id]);
  res.redirect(SAFE_LINK.test(item.link) ? item.link : HOME_LINK);
});

module.exports = router;
