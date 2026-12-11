const express = require('express');
const { query } = require('../db');
const { parseId } = require('../lib/parse');
const { SUPPLIER_STATUS } = require('../lib/status');
const { QUAL_BLOCKED } = require('../lib/qualification');
const { createToken, buildInviteUrl, INVITE_DAYS } = require('../lib/invite');

const NOT_FOUND_MESSAGE = 'This supplier does not exist.';
const NOT_ALLOWED_MESSAGE = 'Blocked or inactive suppliers cannot get an invite link.';
const PANEL_VIEW = 'portal/access';

const router = express.Router({ mergeParams: true });

router.use(async (req, res, next) => {
  const id = parseId(req.params.id);
  const rows = id ? await query(
    'SELECT id, company_name, status, qualification FROM suppliers WHERE id = ? AND org_id = ?',
    [id, req.user.org_id],
  ) : [];
  if (!rows[0]) {
    return res.notFound(NOT_FOUND_MESSAGE);
  }
  req.supplier = rows[0];
  req.supplier.canInvite = rows[0].status === SUPPLIER_STATUS.ACTIVE && rows[0].qualification !== QUAL_BLOCKED;
  next();
});

async function showPanel(req, res, extra = {}) {
  const [accounts, pending] = await Promise.all([
    query(
      "SELECT name, email FROM users WHERE supplier_id = ? AND org_id = ? AND role = 'supplier' ORDER BY name",
      [req.supplier.id, req.user.org_id],
    ),
    query(
      `SELECT COUNT(*) AS cnt FROM supplier_invites
       WHERE supplier_id = ? AND used_at IS NULL AND expires_at > NOW()`,
      [req.supplier.id],
    ),
  ]);
  res.page(PANEL_VIEW, {
    title: 'Portal access',
    supplier: req.supplier,
    accounts,
    pendingCnt: pending[0].cnt,
    inviteDays: INVITE_DAYS,
    ...extra,
  });
}

router.get('/', (req, res) => showPanel(req, res));

router.post('/invite', async (req, res) => {
  if (!req.supplier.canInvite) {
    res.status(400);
    return showPanel(req, res, { error: NOT_ALLOWED_MESSAGE });
  }
  const { token, hash } = createToken();
  await query(
    `INSERT INTO supplier_invites (supplier_id, created_by_user_id, token_hash, expires_at)
     VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))`,
    [req.supplier.id, req.user.id, hash, INVITE_DAYS],
  );
  const link = buildInviteUrl(req.protocol, req.get('host'), token);
  await showPanel(req, res, { link });
});

router.post('/revoke', async (req, res) => {
  const result = await query(
    `UPDATE supplier_invites SET expires_at = NOW()
     WHERE supplier_id = ? AND used_at IS NULL AND expires_at > NOW()`,
    [req.supplier.id],
  );
  await showPanel(req, res, { notice: `Revoked ${result.affectedRows} unused link(s).` });
});

module.exports = router;
