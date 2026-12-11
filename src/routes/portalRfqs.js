const express = require('express');
const { query, withTransaction } = require('../db');
const { parseId, cleanText } = require('../lib/parse');
const { readQuoteForm } = require('../lib/quoteForm');
const { quoteTotals } = require('../lib/bidding');
const { describeDue, formatDate } = require('../lib/rfqTime');
const {
  TABS, TAB_NEEDS, tabOf, outcomeOf,
} = require('../lib/rfqView');
const {
  RFQ_STATUS, QUOTE_STATUS, INVITE_STATUS, SUPPLIER_STATUS,
} = require('../lib/status');
const { QUAL_BLOCKED } = require('../lib/qualification');
const { notify, listStaffIds } = require('../lib/notify');

const MAX_REASON = 300;
const DETAIL_VIEW = 'portal/rfq';
const NO_TAX = 0;
const NOT_FOUND_MESSAGE = 'This price request does not exist.';
const CLOSED_MESSAGE = 'This price request is closed for quotes.';
const SUSPENDED_MESSAGE = 'Your account cannot send quotes right now. Contact the buyer.';
const BACK_PATH = '/portal/rfqs';

const router = express.Router();

const INVITE_SQL = `SELECT r.id, r.title, r.notes, r.due_at, r.needed_by, r.status, r.created_by_user_id,
    r.due_at <= NOW() AS is_overdue, p.name AS project_name, p.location,
    ri.status AS invite_status, ri.decline_reason, s.status AS supplier_status, s.qualification AS supplier_qual
  FROM rfq_invites ri
  JOIN rfqs r ON r.id = ri.rfq_id
  JOIN suppliers s ON s.id = ri.supplier_id
  JOIN projects p ON p.id = r.project_id
  WHERE ri.supplier_id = ? AND r.org_id = ?`;

async function findInvite(rfqId, req, conn = null) {
  const params = [req.supplier.id, req.user.org_id, rfqId];
  const sql = `${INVITE_SQL} AND r.id = ?`;
  if (conn) {
    const [rows] = await conn.execute(`${sql} FOR SHARE`, params);
    return rows[0] ?? null;
  }
  const rows = await query(sql, params);
  return rows[0] ?? null;
}

router.get('/', async (req, res) => {
  const tab = TABS.includes(req.query.tab) ? req.query.tab : TAB_NEEDS;
  const rows = await query(
    `SELECT r.id, r.title, r.due_at, r.needed_by, r.status AS rfq_status, r.due_at <= NOW() AS is_overdue,
            p.name AS project_name, p.location, ri.status AS invite_status, q.status AS quote_status
     FROM rfq_invites ri
     JOIN rfqs r ON r.id = ri.rfq_id
     JOIN projects p ON p.id = r.project_id
     LEFT JOIN quotes q ON q.rfq_id = r.id AND q.supplier_id = ri.supplier_id
     WHERE ri.supplier_id = ? AND r.org_id = ?
     ORDER BY r.due_at DESC`,
    [req.supplier.id, req.user.org_id],
  );
  const now = new Date();
  const counts = Object.fromEntries(TABS.map((name) => [name, 0]));
  const shown = [];
  for (const row of rows) {
    const rowTab = tabOf(row);
    counts[rowTab] += 1;
    if (rowTab === tab) {
      shown.push({ ...row, due: describeDue(new Date(row.due_at), now, row.rfq_status === RFQ_STATUS.OPEN), outcome: outcomeOf(row.rfq_status, row.quote_status) });
    }
  }
  res.page('portal/rfqs', {
    title: 'RFQ inbox', tab, counts, rows: shown,
  });
});

router.use('/:rfqId', async (req, res, next) => {
  const rfq = await findInvite(parseId(req.params.rfqId), req);
  if (!rfq) {
    return res.notFound(NOT_FOUND_MESSAGE);
  }
  req.rfq = rfq;
  next();
});

function listItems(rfqId, supplierId) {
  return query(
    `SELECT i.id, i.quantity, m.standard_name, m.unit, m.kind,
            ql.unit_price AS quoted_price, c.unit_price AS catalog_price
     FROM rfq_items i
     JOIN master_materials m ON m.id = i.material_id
     LEFT JOIN quotes q ON q.rfq_id = i.rfq_id AND q.supplier_id = ?
     LEFT JOIN quote_lines ql ON ql.quote_id = q.id AND ql.rfq_item_id = i.id
     LEFT JOIN supplier_catalogs c ON c.material_id = i.material_id AND c.supplier_id = ?
     WHERE i.rfq_id = ? ORDER BY m.standard_name`,
    [supplierId, supplierId, rfqId],
  );
}

function findQuote(rfqId, supplierId) {
  return query(
    `SELECT id, delivery_fee, lead_time_days, valid_until, note, status, revision, updated_at
     FROM quotes WHERE rfq_id = ? AND supplier_id = ?`,
    [rfqId, supplierId],
  ).then((rows) => rows[0] ?? null);
}

function startForm(items, quote) {
  return {
    lines: items.map((item) => ({ rfq_item_id: item.id, unit_price: item.quoted_price ?? item.catalog_price ?? '' })),
    delivery_fee: quote?.delivery_fee ?? '',
    lead_time_days: quote?.lead_time_days ?? '',
    valid_until: quote?.valid_until ? formatDate(new Date(quote.valid_until)) : '',
    note: quote?.note ?? '',
  };
}

async function showRfq(req, res, { form: posted = null, error = null } = {}) {
  const [items, quote] = await Promise.all([
    listItems(req.rfq.id, req.supplier.id),
    findQuote(req.rfq.id, req.supplier.id),
  ]);
  const form = posted ?? startForm(items, quote);
  const priceById = Object.fromEntries(form.lines.map((line) => [line.rfq_item_id, line.unit_price]));
  const quantities = Object.fromEntries(items.map((item) => [item.id, Number(item.quantity)]));
  const lines = form.lines.map((line) => ({
    quantity: quantities[line.rfq_item_id], unitPrice: Number(line.unit_price) || 0,
  }));
  res.page(DETAIL_VIEW, {
    title: req.rfq.title,
    rfq: { ...req.rfq, due: describeDue(new Date(req.rfq.due_at), new Date(), req.rfq.status === RFQ_STATUS.OPEN) },
    items: items.map((item) => ({ ...item, price: priceById[item.id] })),
    quote: quote && quote.status !== QUOTE_STATUS.WITHDRAWN ? quote : null,
    form,
    error,
    total: quoteTotals(lines, Number(form.delivery_fee) || 0, NO_TAX).total,
    canQuote: req.rfq.status === RFQ_STATUS.OPEN && !req.rfq.is_overdue,
    isDeclined: req.rfq.invite_status === INVITE_STATUS.DECLINED,
    outcome: outcomeOf(req.rfq.status, quote?.status ?? null),
  });
}

router.get('/:rfqId', async (req, res) => {
  if (req.rfq.invite_status === INVITE_STATUS.INVITED) {
    await query(
      `UPDATE rfq_invites SET status = ?, viewed_at = NOW()
       WHERE rfq_id = ? AND supplier_id = ? AND status = ?`,
      [INVITE_STATUS.VIEWED, req.rfq.id, req.supplier.id, INVITE_STATUS.INVITED],
    );
    req.rfq.invite_status = INVITE_STATUS.VIEWED;
  }
  await showRfq(req, res);
});

async function notifyStaff(conn, req, message) {
  const staffIds = await listStaffIds(req.user.org_id, conn);
  await notify([...staffIds, req.rfq.created_by_user_id], message, `/rfqs/${req.rfq.id}`, conn);
}

async function saveQuote(conn, req, form) {
  const [found] = await conn.execute(
    'SELECT id FROM quotes WHERE rfq_id = ? AND supplier_id = ? FOR UPDATE',
    [req.rfq.id, req.supplier.id],
  );
  let quoteId = found[0]?.id;
  if (quoteId) {
    await conn.execute(
      `UPDATE quotes SET delivery_fee = ?, lead_time_days = ?, valid_until = ?, note = ?,
         submitted_by_user_id = ?, status = ?, revision = revision + 1
       WHERE id = ?`,
      [form.delivery_fee, form.lead_time_days, form.valid_until, form.note, req.user.id, QUOTE_STATUS.SUBMITTED, quoteId],
    );
    await conn.execute('DELETE FROM quote_lines WHERE quote_id = ?', [quoteId]);
  } else {
    const [added] = await conn.execute(
      `INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.rfq.id, req.supplier.id, req.user.id, form.delivery_fee, form.lead_time_days, form.valid_until, form.note],
    );
    quoteId = added.insertId;
  }
  const rows = form.lines.map((line) => [quoteId, line.rfq_item_id, line.unit_price]);
  await conn.query('INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES ?', [rows]);
  await conn.execute(
    'UPDATE rfq_invites SET status = ? WHERE rfq_id = ? AND supplier_id = ?',
    [INVITE_STATUS.QUOTED, req.rfq.id, req.supplier.id],
  );
  await notifyStaff(conn, req, `${req.supplier.company_name} sent a quote for ${req.rfq.title}`);
}

router.post('/:rfqId/quote', async (req, res) => {
  const outcome = await withTransaction(async (conn) => {
    const rfq = await findInvite(req.rfq.id, req, conn);
    if (!rfq || rfq.status !== RFQ_STATUS.OPEN || rfq.is_overdue) return { error: CLOSED_MESSAGE, form: null };
    if (rfq.supplier_status !== SUPPLIER_STATUS.ACTIVE || rfq.supplier_qual === QUAL_BLOCKED) return { error: SUSPENDED_MESSAGE, form: null };
    const [items] = await conn.execute('SELECT id FROM rfq_items WHERE rfq_id = ?', [rfq.id]);
    const { form, error } = readQuoteForm(req.body ?? {}, items, formatDate(new Date()));
    if (error) return { error, form };
    await saveQuote(conn, req, form);
    return { error: null };
  });
  if (outcome.error) {
    res.status(400);
    return showRfq(req, res, outcome);
  }
  res.flash('Quote sent.');
  res.redirect(`${BACK_PATH}/${req.rfq.id}`);
});

router.post('/:rfqId/withdraw', async (req, res) => {
  const changed = await withTransaction(async (conn) => {
    const rfq = await findInvite(req.rfq.id, req, conn);
    if (!rfq || rfq.status !== RFQ_STATUS.OPEN) return false;
    const [result] = await conn.execute(
      'UPDATE quotes SET status = ? WHERE rfq_id = ? AND supplier_id = ? AND status = ?',
      [QUOTE_STATUS.WITHDRAWN, rfq.id, req.supplier.id, QUOTE_STATUS.SUBMITTED],
    );
    if (!result.affectedRows) return false;
    await conn.execute(
      'UPDATE rfq_invites SET status = ? WHERE rfq_id = ? AND supplier_id = ?',
      [INVITE_STATUS.VIEWED, rfq.id, req.supplier.id],
    );
    await notifyStaff(conn, req, `${req.supplier.company_name} withdrew the quote for ${req.rfq.title}`);
    return true;
  });
  res.flash(changed ? 'Quote withdrawn.' : 'There is no open quote to withdraw.');
  res.redirect(`${BACK_PATH}/${req.rfq.id}`);
});

router.post('/:rfqId/decline', async (req, res) => {
  const reason = cleanText(req.body?.reason).slice(0, MAX_REASON) || null;
  const changed = await withTransaction(async (conn) => {
    const rfq = await findInvite(req.rfq.id, req, conn);
    if (!rfq || rfq.status !== RFQ_STATUS.OPEN || rfq.invite_status === INVITE_STATUS.QUOTED) return false;
    await conn.execute(
      'UPDATE rfq_invites SET status = ?, decline_reason = ? WHERE rfq_id = ? AND supplier_id = ?',
      [INVITE_STATUS.DECLINED, reason, rfq.id, req.supplier.id],
    );
    await notifyStaff(conn, req, `${req.supplier.company_name} declined ${req.rfq.title}`);
    return true;
  });
  res.flash(changed ? 'You declined this request.' : 'You cannot decline this request now. Withdraw your quote first.');
  res.redirect(`${BACK_PATH}/${req.rfq.id}`);
});

module.exports = router;
