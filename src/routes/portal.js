const express = require('express');
const { query } = require('../db');
const { readProfileForm } = require('../lib/profileForm');
const { describeDue } = require('../lib/rfqTime');
const {
  RFQ_STATUS, QUOTE_STATUS, INVITE_STATUS,
} = require('../lib/status');

const CLOSING_LIMIT = 5;
const RECENT_LIMIT = 5;
const NO_SUPPLIER_MESSAGE = 'This account is not linked to a supplier.';
const OPEN_INVITE_STATUSES = [INVITE_STATUS.INVITED, INVITE_STATUS.VIEWED];

const router = express.Router();

router.use(async (req, res, next) => {
  const rows = req.user.supplier_id ? await query(
    `SELECT id, org_id, company_name, license_no, trade_name, phone, email, address, description
     FROM suppliers WHERE id = ? AND org_id = ?`,
    [req.user.supplier_id, req.user.org_id],
  ) : [];
  if (!rows[0]) {
    return res.status(403).page('error', { title: 'No access', message: NO_SUPPLIER_MESSAGE });
  }
  req.supplier = rows[0];
  next();
});

router.get('/', async (req, res) => {
  const sid = req.supplier.id;
  const oid = req.user.org_id;
  const [waiting, quoteStats, rating, shelf, closing, orders, ratings] = await Promise.all([
    query(
      `SELECT COUNT(*) AS cnt FROM rfq_invites ri JOIN rfqs r ON r.id = ri.rfq_id
       WHERE ri.supplier_id = ? AND r.org_id = ? AND r.status = ? AND r.due_at > NOW()
         AND ri.status IN (?, ?)`,
      [sid, oid, RFQ_STATUS.OPEN, ...OPEN_INVITE_STATUSES],
    ),
    query(
      `SELECT SUM(q.status <> ?) AS sent,
              SUM(q.status = ?) AS won, SUM(q.status = ?) AS lost
       FROM quotes q JOIN rfqs r ON r.id = q.rfq_id
       WHERE q.supplier_id = ? AND r.org_id = ?`,
      [QUOTE_STATUS.WITHDRAWN, QUOTE_STATUS.AWARDED, QUOTE_STATUS.LOST, sid, oid],
    ),
    query('SELECT avg_score, rating_cnt FROM v_supplier_ratings WHERE supplier_id = ?', [sid]),
    query('SELECT COUNT(*) AS cnt FROM supplier_catalogs WHERE supplier_id = ?', [sid]),
    query(
      `SELECT r.id, r.title, r.due_at, p.name AS project_name, ri.status AS invite_status
       FROM rfq_invites ri JOIN rfqs r ON r.id = ri.rfq_id JOIN projects p ON p.id = r.project_id
       WHERE ri.supplier_id = ? AND r.org_id = ? AND r.status = ? AND r.due_at > NOW()
         AND ri.status IN (?, ?)
       ORDER BY r.due_at LIMIT ?`,
      [sid, oid, RFQ_STATUS.OPEN, ...OPEN_INVITE_STATUSES, CLOSING_LIMIT],
    ),
    query(
      `SELECT o.id, o.quantity, o.total_landed_cost, o.status, o.created_at,
              p.name AS project_name, m.standard_name, m.unit
       FROM orders o JOIN projects p ON p.id = o.project_id AND p.org_id = ?
       JOIN master_materials m ON m.id = o.material_id
       WHERE o.supplier_id = ? ORDER BY o.created_at DESC LIMIT ?`,
      [oid, sid, RECENT_LIMIT],
    ),
    query(
      `SELECT rt.punctuality_score, rt.quantity_score, rt.quality_score, rt.comment, rt.created_at,
              p.name AS project_name, m.standard_name
       FROM ratings rt JOIN orders o ON o.id = rt.order_id
       JOIN projects p ON p.id = o.project_id AND p.org_id = ?
       JOIN master_materials m ON m.id = o.material_id
       WHERE o.supplier_id = ? ORDER BY rt.created_at DESC LIMIT ?`,
      [oid, sid, RECENT_LIMIT],
    ),
  ]);
  const stats = quoteStats[0];
  const decided = Number(stats.won ?? 0) + Number(stats.lost ?? 0);
  const now = new Date();
  res.page('portal/overview', {
    title: 'Overview',
    supplier: req.supplier,
    waitingCnt: waiting[0].cnt,
    sentCnt: Number(stats.sent ?? 0),
    winRate: decided ? Number(stats.won) / decided : null,
    rating: rating[0] ?? null,
    shelfCnt: shelf[0].cnt,
    closing: closing.map((row) => ({ ...row, due: describeDue(new Date(row.due_at), now, true) })),
    orders,
    ratings,
  });
});

router.get('/profile', (req, res) => {
  res.page('portal/profile', { title: 'Company profile', supplier: req.supplier, form: req.supplier });
});

router.post('/profile', async (req, res) => {
  const { form, error } = readProfileForm(req.body ?? {});
  if (error) {
    return res.status(400).page('portal/profile', {
      title: 'Company profile', supplier: req.supplier, form, error,
    });
  }
  await query(
    `UPDATE suppliers SET trade_name = ?, phone = ?, email = ?, address = ?, description = ?
     WHERE id = ? AND org_id = ?`,
    [form.trade_name, form.phone, form.email, form.address, form.description, req.supplier.id, req.user.org_id],
  );
  res.flash('Profile saved.');
  res.redirect('/portal/profile');
});

router.get('/orders', async (req, res) => {
  const orders = await query(
    `SELECT o.id, o.quantity, o.total_landed_cost, o.status, o.created_at,
            p.name AS project_name, p.location, m.standard_name, m.unit,
            rt.punctuality_score, rt.quantity_score, rt.quality_score, rt.comment
     FROM orders o JOIN projects p ON p.id = o.project_id AND p.org_id = ?
     JOIN master_materials m ON m.id = o.material_id
     LEFT JOIN ratings rt ON rt.order_id = o.id
     WHERE o.supplier_id = ? ORDER BY o.created_at DESC`,
    [req.user.org_id, req.supplier.id],
  );
  res.page('portal/orders', { title: 'Orders', orders });
});

router.use('/catalog', require('./portalCatalog'));
router.use('/rfqs', require('./portalRfqs'));

module.exports = router;
