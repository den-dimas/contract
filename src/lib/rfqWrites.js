const { withTransaction } = require('../db');
const { notify, listSupplierUserIds } = require('./notify');
const { splitOrderTotals } = require('./bidding');
const { formatSql } = require('./rfqTime');
const { listOrderedMaterials } = require('./rfqData');
const {
  RFQ_STATUS, QUOTE_STATUS, ORDER_STATUS, INVITE_STATUS,
} = require('./status');
const { QUAL_BLOCKED } = require('./qualification');

const DUPLICATE_KEY_CODE = 'ER_DUP_ENTRY';
const OUT_OF_RANGE_CODE = 'ER_WARN_DATA_OUT_OF_RANGE';
const FIRST_VERSION = 1;
const STALE_MESSAGE = 'This price request was changed by someone else. Refresh the page and check it again.';
const CLOSED_MESSAGE = 'This price request is no longer open.';
const TOO_BIG_MESSAGE = 'This quote is too large to turn into orders. Check the quantities and prices.';
const ORDERED_RACE_MESSAGE = 'One of these materials was just ordered in this project. Check the project orders.';

async function lockRfq(conn, rfqId, orgId) {
  const [rows] = await conn.execute(
    `SELECT id, title, status, version_id, project_id FROM rfqs WHERE id = ? AND org_id = ? FOR UPDATE`,
    [rfqId, orgId],
  );
  return rows[0] ?? null;
}

const supplierIdsOf = async (conn, rfqId) => {
  const [rows] = await conn.execute('SELECT supplier_id FROM rfq_invites WHERE rfq_id = ?', [rfqId]);
  return rows.map((row) => row.supplier_id);
};

async function insertOrders(conn, { rfq, quote, lines, userId, taxRate }) {
  const totals = splitOrderTotals(
    lines.map((line) => ({ quantity: line.quantity, unitPrice: line.unit_price })),
    Number(quote.delivery_fee),
    taxRate,
  );
  for (const [idx, line] of lines.entries()) {
    await conn.execute(
      `INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id,
                           quantity, total_landed_cost, status, version_id)
       VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?)`,
      [
        rfq.project_id, quote.supplier_id, line.material_id, quote.id, userId,
        line.quantity, totals[idx], ORDER_STATUS.PLACED, FIRST_VERSION,
      ],
    );
  }
}

async function runAward(conn, { rfqId, orgId, userId, quoteId, versionId }) {
  const rfq = await lockRfq(conn, rfqId, orgId);
  if (!rfq) return { error: 'This price request does not exist.' };
  if (rfq.status !== RFQ_STATUS.OPEN) return { error: CLOSED_MESSAGE };
  if (rfq.version_id !== versionId) return { error: STALE_MESSAGE };

  const [quotes] = await conn.execute(
    `SELECT q.id, q.supplier_id, q.delivery_fee, q.status, s.company_name, s.qualification
     FROM quotes q JOIN suppliers s ON s.id = q.supplier_id
     WHERE q.id = ? AND q.rfq_id = ? FOR UPDATE`,
    [quoteId, rfqId],
  );
  const quote = quotes[0];
  if (!quote || quote.status !== QUOTE_STATUS.SUBMITTED) return { error: 'This quote cannot be awarded. It may be withdrawn.' };
  if (quote.qualification === QUAL_BLOCKED) return { error: 'This supplier is blocked and cannot win a price request.' };

  const [lines] = await conn.execute(
    `SELECT i.material_id, i.quantity, l.unit_price
     FROM rfq_items i JOIN quote_lines l ON l.rfq_item_id = i.id AND l.quote_id = ?
     WHERE i.rfq_id = ? ORDER BY i.id`,
    [quote.id, rfqId],
  );
  const [[{ cnt }]] = await conn.execute('SELECT COUNT(*) AS cnt FROM rfq_items WHERE rfq_id = ?', [rfqId]);
  if (lines.length !== cnt) return { error: 'This quote does not price every material.' };

  const ordered = await listOrderedMaterials(rfq.project_id, lines.map((line) => line.material_id), conn);
  if (ordered.length > 0) {
    return { error: `${ordered.join(', ')} already has an order in this project. Remove it from the request or cancel the request.` };
  }
  const [projects] = await conn.execute('SELECT tax_rate FROM projects WHERE id = ?', [rfq.project_id]);
  await insertOrders(conn, { rfq, quote, lines, userId, taxRate: Number(projects[0].tax_rate) });

  const [losers] = await conn.execute(
    'SELECT supplier_id FROM quotes WHERE rfq_id = ? AND id <> ? AND status = ?',
    [rfqId, quote.id, QUOTE_STATUS.SUBMITTED],
  );
  await conn.execute('UPDATE quotes SET status = ? WHERE id = ?', [QUOTE_STATUS.AWARDED, quote.id]);
  await conn.execute(
    'UPDATE quotes SET status = ? WHERE rfq_id = ? AND id <> ? AND status = ?',
    [QUOTE_STATUS.LOST, rfqId, quote.id, QUOTE_STATUS.SUBMITTED],
  );
  await conn.execute(
    'UPDATE rfqs SET status = ?, awarded_quote_id = ?, version_id = version_id + 1 WHERE id = ?',
    [RFQ_STATUS.AWARDED, quote.id, rfqId],
  );
  const link = `/portal/rfqs/${rfqId}`;
  await notify(await listSupplierUserIds([quote.supplier_id], conn), `You won ${rfq.title}`, link, conn);
  await notify(
    await listSupplierUserIds(losers.map((row) => row.supplier_id), conn),
    `Thanks, ${rfq.title} was awarded to another supplier`,
    link,
    conn,
  );
  return { winner: quote.company_name, orderCnt: lines.length };
}

/**
 * Awards an RFQ to one quote and creates one order per item, all in one transaction.
 * @returns {Promise<{error: string}|{winner: string, orderCnt: number}>}
 */
async function awardQuote(args) {
  try {
    return await withTransaction((conn) => runAward(conn, args));
  } catch (err) {
    if (err.code === DUPLICATE_KEY_CODE) return { error: ORDERED_RACE_MESSAGE };
    if (err.code === OUT_OF_RANGE_CODE) return { error: TOO_BIG_MESSAGE };
    throw err;
  }
}

/**
 * Cancels an open RFQ and tells the invited suppliers.
 * @returns {Promise<{error: string}|{ok: true}>}
 */
function cancelRfq({ rfqId, orgId, reason }) {
  return withTransaction(async (conn) => {
    const rfq = await lockRfq(conn, rfqId, orgId);
    if (!rfq) return { error: 'This price request does not exist.' };
    if (rfq.status !== RFQ_STATUS.OPEN) return { error: CLOSED_MESSAGE };
    await conn.execute('UPDATE rfqs SET status = ?, version_id = version_id + 1 WHERE id = ?', [RFQ_STATUS.CANCELLED, rfqId]);
    const suffix = reason ? ` Reason: ${reason}` : '';
    await notify(
      await listSupplierUserIds(await supplierIdsOf(conn, rfqId), conn),
      `${rfq.title} was cancelled.${suffix}`,
      `/portal/rfqs/${rfqId}`,
      conn,
    );
    return { ok: true };
  });
}

/**
 * Saves a quote that staff typed in for an invited supplier.
 * @returns {Promise<{error: string}|{ok: true}>}
 */
function saveManualQuote({ rfqId, orgId, userId, values }) {
  return withTransaction(async (conn) => {
    const rfq = await lockRfq(conn, rfqId, orgId);
    if (!rfq) return { error: 'This price request does not exist.' };
    if (rfq.status !== RFQ_STATUS.OPEN) return { error: CLOSED_MESSAGE };
    const invited = await supplierIdsOf(conn, rfqId);
    if (!invited.includes(values.supplierId)) return { error: 'This supplier was not invited to this request.' };

    const [existing] = await conn.execute(
      'SELECT id FROM quotes WHERE rfq_id = ? AND supplier_id = ? FOR UPDATE',
      [rfqId, values.supplierId],
    );
    let quoteId;
    if (existing[0]) {
      quoteId = existing[0].id;
      await conn.execute(
        `UPDATE quotes SET submitted_by_user_id = ?, delivery_fee = ?, lead_time_days = ?, valid_until = ?,
                note = ?, status = ?, revision = revision + 1 WHERE id = ?`,
        [
          userId, values.deliveryFee, values.leadTimeDays, values.validUntil, values.note || null,
          QUOTE_STATUS.SUBMITTED, quoteId,
        ],
      );
      await conn.execute('DELETE FROM quote_lines WHERE quote_id = ?', [quoteId]);
    } else {
      const [created] = await conn.execute(
        `INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [rfqId, values.supplierId, userId, values.deliveryFee, values.leadTimeDays, values.validUntil, values.note || null],
      );
      quoteId = created.insertId;
    }
    await conn.query('INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES ?', [
      values.prices.map((price) => [quoteId, price.rfqItemId, price.unitPrice]),
    ]);
    await conn.execute(
      'UPDATE rfq_invites SET status = ? WHERE rfq_id = ? AND supplier_id = ?',
      [INVITE_STATUS.QUOTED, rfqId, values.supplierId],
    );
    return { ok: true };
  });
}

/**
 * Invites more suppliers to an open RFQ. Suppliers already invited are skipped.
 * @returns {Promise<{error: string}|{added: number}>}
 */
function addInvites({ rfqId, orgId, supplierIds, companyName }) {
  return withTransaction(async (conn) => {
    const rfq = await lockRfq(conn, rfqId, orgId);
    if (!rfq) return { error: 'This price request does not exist.' };
    if (rfq.status !== RFQ_STATUS.OPEN) return { error: CLOSED_MESSAGE };
    const invited = new Set(await supplierIdsOf(conn, rfqId));
    const fresh = supplierIds.filter((id) => !invited.has(id));
    if (fresh.length === 0) return { added: 0 };
    await conn.query('INSERT INTO rfq_invites (rfq_id, supplier_id) VALUES ?', [fresh.map((id) => [rfqId, id])]);
    await notify(
      await listSupplierUserIds(fresh, conn),
      `New RFQ from ${companyName}: ${rfq.title}`,
      `/portal/rfqs/${rfqId}`,
      conn,
    );
    return { added: fresh.length };
  });
}

/**
 * Moves the due date of an open RFQ and tells the invited suppliers.
 * @returns {Promise<{error: string}|{ok: true}>}
 */
function changeDue({ rfqId, orgId, dueAt }) {
  return withTransaction(async (conn) => {
    const rfq = await lockRfq(conn, rfqId, orgId);
    if (!rfq) return { error: 'This price request does not exist.' };
    if (rfq.status !== RFQ_STATUS.OPEN) return { error: CLOSED_MESSAGE };
    await conn.execute(
      'UPDATE rfqs SET due_at = ?, version_id = version_id + 1 WHERE id = ?',
      [formatSql(dueAt), rfqId],
    );
    await notify(
      await listSupplierUserIds(await supplierIdsOf(conn, rfqId), conn),
      `The due date of ${rfq.title} changed to ${formatSql(dueAt).slice(0, 'YYYY-MM-DD HH:mm'.length)}`,
      `/portal/rfqs/${rfqId}`,
      conn,
    );
    return { ok: true };
  });
}

module.exports = {
  awardQuote, cancelRfq, saveManualQuote, addInvites, changeDue,
};
