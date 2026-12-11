const express = require('express');
const { query, withTransaction } = require('../db');
const { hashPassword } = require('../lib/password');
const { cleanText } = require('../lib/parse');
const { SUPPLIER_STATUS } = require('../lib/status');
const { QUAL_BLOCKED } = require('../lib/qualification');
const { hashToken } = require('../lib/invite');
const { notify, listStaffIds } = require('../lib/notify');
const { startSession } = require('../middleware/auth');

const MIN_PASSWORD_LENGTH = 8;
const MAX_NAME_LENGTH = 80;
const MAX_EMAIL_LENGTH = 160;
const DUPLICATE_KEY_CODE = 'ER_DUP_ENTRY';
const SUPPLIER_ROLE = 'supplier';
const FORM_VIEW = 'join/form';
const GONE_VIEW = 'join/gone';
const GONE_MESSAGES = {
  missing: 'This invite link is not valid. Ask the contractor for a new one.',
  used: 'This invite link was already used. Log in instead, or ask for a new link.',
  expired: 'This invite link has expired. Ask the contractor for a new one.',
  closed: 'This supplier cannot join right now. Contact the contractor.',
};
const LOCK_CLAUSE = ' FOR UPDATE';

const router = express.Router();

const INVITE_SQL = `SELECT i.id, i.supplier_id, i.used_at, i.expires_at <= NOW() AS is_expired,
    s.org_id, s.company_name, s.status, s.qualification
  FROM supplier_invites i
  JOIN suppliers s ON s.id = i.supplier_id
  WHERE i.token_hash = ?`;

function checkInvite(invite) {
  if (!invite) return 'missing';
  if (invite.used_at) return 'used';
  if (invite.is_expired) return 'expired';
  if (invite.status !== SUPPLIER_STATUS.ACTIVE || invite.qualification === QUAL_BLOCKED) return 'closed';
  return null;
}

function showGone(res, reason) {
  return res.status(410).page(GONE_VIEW, { title: 'Invite', message: GONE_MESSAGES[reason] });
}

router.get('/:token', async (req, res) => {
  const rows = await query(INVITE_SQL, [hashToken(req.params.token)]);
  const reason = checkInvite(rows[0]);
  if (reason) return showGone(res, reason);
  res.page(FORM_VIEW, { title: 'Join', company: rows[0].company_name });
});

function readJoinForm(body) {
  const form = { name: cleanText(body.name), email: cleanText(body.email).toLowerCase() };
  const password = String(body.password ?? '');
  if (!form.name || !form.email) return { form, error: 'Fill in every field.' };
  if (form.name.length > MAX_NAME_LENGTH || form.email.length > MAX_EMAIL_LENGTH) {
    return { form, error: 'Name or email is too long.' };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { form, error: `Password needs at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  return { form, password, error: null };
}

async function claimInvite(hash, form, passwordHash) {
  return withTransaction(async (conn) => {
    const [rows] = await conn.execute(INVITE_SQL + LOCK_CLAUSE, [hash]);
    const reason = checkInvite(rows[0]);
    if (reason) return { reason };
    const invite = rows[0];
    const [user] = await conn.execute(
      'INSERT INTO users (org_id, supplier_id, email, name, password_hash, role) VALUES (?, ?, ?, ?, ?, ?)',
      [invite.org_id, invite.supplier_id, form.email, form.name, passwordHash, SUPPLIER_ROLE],
    );
    await conn.execute('UPDATE supplier_invites SET used_at = NOW() WHERE id = ?', [invite.id]);
    const staffIds = await listStaffIds(invite.org_id, conn);
    await notify(staffIds, `${form.name} joined the portal for ${invite.company_name}`, `/suppliers/${invite.supplier_id}`, conn);
    return { userId: user.insertId };
  });
}

router.post('/:token', async (req, res) => {
  const hash = hashToken(req.params.token);
  const rows = await query(INVITE_SQL, [hash]);
  const reason = checkInvite(rows[0]);
  if (reason) return showGone(res, reason);

  const { form, password, error } = readJoinForm(req.body ?? {});
  const fail = (message) => res.status(400).page(FORM_VIEW, {
    title: 'Join', company: rows[0].company_name, form, error: message,
  });
  if (error) return fail(error);

  try {
    const result = await claimInvite(hash, form, await hashPassword(password));
    if (result.reason) return showGone(res, result.reason);
    startSession(res, result.userId);
    res.redirect('/portal');
  } catch (err) {
    if (err.code === DUPLICATE_KEY_CODE) return fail('This email is already registered.');
    throw err;
  }
});

module.exports = router;
