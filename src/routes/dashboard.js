const express = require('express');
const { query } = require('../db');
const {
  RFQ_STATUS, QUOTE_STATUS, ORDER_STATUS, SUPPLIER_STATUS,
} = require('../lib/status');
const { QUAL_BLOCKED } = require('../lib/qualification');

const CLOSING_HOURS = 48;
const LIST_LIMIT = 10;
const ACTIVITY_LIMIT = 8;

const router = express.Router();

async function countOne(sql, params) {
  const [row] = await query(sql, params);
  return Number(row.cnt);
}

function loadKpis(orgId) {
  return Promise.all([
    countOne('SELECT COUNT(*) AS cnt FROM suppliers WHERE org_id = ? AND status = ?', [orgId, SUPPLIER_STATUS.ACTIVE]),
    countOne('SELECT COUNT(*) AS cnt FROM rfqs WHERE org_id = ? AND status = ?', [orgId, RFQ_STATUS.OPEN]),
    countOne(
      `SELECT COUNT(*) AS cnt
       FROM quotes q
       JOIN rfqs r ON r.id = q.rfq_id
       WHERE r.org_id = ? AND r.status = ? AND q.status = ?`,
      [orgId, RFQ_STATUS.OPEN, QUOTE_STATUS.SUBMITTED],
    ),
    countOne(
      `SELECT COUNT(*) AS cnt
       FROM orders o
       JOIN projects p ON p.id = o.project_id
       WHERE p.org_id = ? AND o.status = ?`,
      [orgId, ORDER_STATUS.PLACED],
    ),
    countOne(
      `SELECT COUNT(*) AS cnt
       FROM orders o
       JOIN projects p ON p.id = o.project_id
       LEFT JOIN ratings r ON r.order_id = o.id
       WHERE p.org_id = ? AND o.status = ? AND r.id IS NULL`,
      [orgId, ORDER_STATUS.DELIVERED],
    ),
    query(
      `SELECT COALESCE(SUM(o.total_landed_cost), 0) AS total
       FROM orders o
       JOIN projects p ON p.id = o.project_id
       WHERE p.org_id = ? AND o.created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')`,
      [orgId],
    ),
  ]).then(([suppliers, rfqs, quotes, transit, toRate, [spend]]) => ({
    suppliers, rfqs, quotes, transit, toRate, spend: spend.total,
  }));
}

function listClosingRfqs(orgId) {
  return query(
    `SELECT r.id, r.title, r.due_at,
            (SELECT COUNT(*) FROM quotes q WHERE q.rfq_id = r.id AND q.status = ?) AS quote_cnt
     FROM rfqs r
     WHERE r.org_id = ? AND r.status = ?
       AND r.due_at >= NOW() AND r.due_at <= DATE_ADD(NOW(), INTERVAL ${CLOSING_HOURS} HOUR)
     ORDER BY r.due_at
     LIMIT ${LIST_LIMIT}`,
    [QUOTE_STATUS.SUBMITTED, orgId, RFQ_STATUS.OPEN],
  );
}

function listPastDueRfqs(orgId) {
  return query(
    `SELECT r.id, r.title, r.due_at,
            (SELECT COUNT(*) FROM quotes q WHERE q.rfq_id = r.id AND q.status = ?) AS quote_cnt
     FROM rfqs r
     WHERE r.org_id = ? AND r.status = ? AND r.due_at < NOW()
       AND EXISTS (SELECT 1 FROM quotes q WHERE q.rfq_id = r.id AND q.status = ?)
     ORDER BY r.due_at
     LIMIT ${LIST_LIMIT}`,
    [QUOTE_STATUS.SUBMITTED, orgId, RFQ_STATUS.OPEN, QUOTE_STATUS.SUBMITTED],
  );
}

function listUnrated(orgId) {
  return query(
    `SELECT o.id, o.project_id, p.name AS project, s.company_name AS supplier, m.standard_name AS material
     FROM orders o
     JOIN projects p ON p.id = o.project_id
     JOIN suppliers s ON s.id = o.supplier_id
     JOIN master_materials m ON m.id = o.material_id
     LEFT JOIN ratings r ON r.order_id = o.id
     WHERE p.org_id = ? AND o.status = ? AND r.id IS NULL
     ORDER BY o.created_at DESC
     LIMIT ${LIST_LIMIT}`,
    [orgId, ORDER_STATUS.DELIVERED],
  );
}

function listBlockedOnOpenRfqs(orgId) {
  return query(
    `SELECT r.id AS rfq_id, r.title, s.id AS supplier_id, s.company_name
     FROM rfq_invites i
     JOIN rfqs r ON r.id = i.rfq_id
     JOIN suppliers s ON s.id = i.supplier_id
     WHERE r.org_id = ? AND r.status = ? AND s.org_id = ? AND s.qualification = ?
     ORDER BY r.due_at
     LIMIT ${LIST_LIMIT}`,
    [orgId, RFQ_STATUS.OPEN, orgId, QUAL_BLOCKED],
  );
}

function listActivity(userId) {
  return query(
    `SELECT message, link, read_at, created_at
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC, id DESC
     LIMIT ${ACTIVITY_LIMIT}`,
    [userId],
  );
}

async function countProjects(orgId) {
  return countOne('SELECT COUNT(*) AS cnt FROM projects WHERE org_id = ?', [orgId]);
}

router.get('/', async (req, res) => {
  const orgId = req.user.org_id;
  const [kpis, closing, pastDue, unrated, blocked, activity, projectCnt] = await Promise.all([
    loadKpis(orgId),
    listClosingRfqs(orgId),
    listPastDueRfqs(orgId),
    listUnrated(orgId),
    listBlockedOnOpenRfqs(orgId),
    listActivity(req.user.id),
    countProjects(orgId),
  ]);

  const hasAttention = [closing, pastDue, unrated, blocked].some((list) => list.length > 0);
  const isNewOrg = kpis.suppliers === 0 && projectCnt === 0;

  res.page('dashboard', {
    title: 'Dashboard',
    kpis,
    closing,
    pastDue,
    unrated,
    blocked,
    activity,
    hasAttention,
    isNewOrg,
  });
});

module.exports = router;
