const express = require('express');
const { query } = require('../db');
const { parseId } = require('../lib/parse');
const { QUAL_BLOCKED } = require('../lib/qualification');
const { buildScorecard, VERDICT_AVOID } = require('../lib/scorecard');
const {
  toBars, totalQuotes, sumSavings, buildSparkline,
} = require('../lib/insights');
const { RFQ_STATUS, QUOTE_STATUS } = require('../lib/status');

const HOURS_PER_DAY = 24;
const AVG_DIGITS = 1;
const TREND_POINTS = 60;
const SOURCE_HISTORY = 'Past purchase';
const SOURCE_AWARD = 'Awarded quote';

const router = express.Router();

const QUOTE_LINES_SQL = `
  SELECT q.id AS quote_id, q.rfq_id, r.awarded_quote_id, q.delivery_fee, p.tax_rate,
         i.quantity, l.unit_price
  FROM quotes q
  JOIN rfqs r ON r.id = q.rfq_id
  JOIN projects p ON p.id = r.project_id
  LEFT JOIN quote_lines l ON l.quote_id = q.id
  LEFT JOIN rfq_items i ON i.id = l.rfq_item_id
  WHERE r.org_id = ? AND r.status = ? AND q.status <> ?`;

async function buildLeaderboard(orgId) {
  const [suppliers, ratings, orders] = await Promise.all([
    query('SELECT id, company_name, qualification FROM suppliers WHERE org_id = ?', [orgId]),
    query(
      `SELECT o.supplier_id, r.punctuality_score, r.quantity_score, r.quality_score
       FROM ratings r
       JOIN orders o ON o.id = r.order_id
       JOIN projects p ON p.id = o.project_id
       WHERE p.org_id = ?
       ORDER BY r.created_at DESC, r.id DESC`,
      [orgId],
    ),
    query(
      `SELECT o.supplier_id, COUNT(*) AS cnt
       FROM orders o
       JOIN projects p ON p.id = o.project_id
       WHERE p.org_id = ?
       GROUP BY o.supplier_id`,
      [orgId],
    ),
  ]);

  const ratingsBySupplier = Map.groupBy(ratings, (row) => row.supplier_id);
  const orderCnt = new Map(orders.map((row) => [row.supplier_id, Number(row.cnt)]));

  return suppliers
    .map((supplier) => ({
      ...supplier,
      orderCnt: orderCnt.get(supplier.id) ?? 0,
      card: buildScorecard(ratingsBySupplier.get(supplier.id) ?? []),
    }));
}

function splitLeaderboard(entries) {
  const rated = entries
    .filter((entry) => entry.card.count > 0)
    .sort((a, b) => b.card.overall - a.card.overall)
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  const avoid = entries.filter(
    (entry) => entry.card.verdict === VERDICT_AVOID || entry.qualification === QUAL_BLOCKED,
  );
  return { rated, avoid };
}

async function spendBars(orgId, groupColumn, joinSql) {
  const rows = await query(
    `SELECT ${groupColumn} AS label, SUM(o.total_landed_cost) AS value
     FROM orders o
     JOIN projects p ON p.id = o.project_id
     ${joinSql}
     WHERE p.org_id = ?
     GROUP BY ${groupColumn}
     ORDER BY value DESC`,
    [orgId],
  );
  return toBars(rows);
}

async function loadRfqStats(orgId) {
  const [[counts], [quoteCounts], [days], lines] = await Promise.all([
    query('SELECT COUNT(*) AS cnt FROM rfqs WHERE org_id = ? AND status <> ?', [orgId, RFQ_STATUS.CANCELLED]),
    query(
      `SELECT COUNT(*) AS cnt
       FROM quotes q
       JOIN rfqs r ON r.id = q.rfq_id
       WHERE r.org_id = ? AND r.status <> ? AND q.status <> ?`,
      [orgId, RFQ_STATUS.CANCELLED, QUOTE_STATUS.WITHDRAWN],
    ),
    query(
      `SELECT AVG(TIMESTAMPDIFF(HOUR, r.created_at, q.updated_at)) / ${HOURS_PER_DAY} AS days
       FROM rfqs r
       JOIN quotes q ON q.id = r.awarded_quote_id
       WHERE r.org_id = ? AND r.status = ? AND q.status = ?`,
      [orgId, RFQ_STATUS.AWARDED, QUOTE_STATUS.AWARDED],
    ),
    query(QUOTE_LINES_SQL, [orgId, RFQ_STATUS.AWARDED, QUOTE_STATUS.WITHDRAWN]),
  ]);

  const rfqCnt = Number(counts.cnt);
  return {
    rfqCnt,
    avgQuotes: rfqCnt > 0 ? (Number(quoteCounts.cnt) / rfqCnt).toFixed(AVG_DIGITS) : null,
    avgDays: days.days === null ? null : Number(days.days).toFixed(AVG_DIGITS),
    savings: sumSavings(totalQuotes(lines)),
  };
}

function listPriceMaterials(orgId) {
  return query(
    `SELECT m.id, m.standard_name, m.unit
     FROM master_materials m
     WHERE m.id IN (
       SELECT h.material_id FROM price_history h
       JOIN suppliers s ON s.id = h.supplier_id WHERE s.org_id = ?
       UNION
       SELECT i.material_id FROM rfq_items i
       JOIN rfqs r ON r.id = i.rfq_id WHERE r.org_id = ? AND r.status = ?
     )
     ORDER BY m.standard_name`,
    [orgId, orgId, RFQ_STATUS.AWARDED],
  );
}

async function loadPriceTrend(orgId, materialId) {
  const [history, awards] = await Promise.all([
    query(
      `SELECT h.transacted_on AS day, h.unit_price AS price
       FROM price_history h
       JOIN suppliers s ON s.id = h.supplier_id
       WHERE s.org_id = ? AND h.material_id = ?`,
      [orgId, materialId],
    ),
    query(
      `SELECT DATE(q.updated_at) AS day, l.unit_price AS price
       FROM rfqs r
       JOIN quotes q ON q.id = r.awarded_quote_id
       JOIN quote_lines l ON l.quote_id = q.id
       JOIN rfq_items i ON i.id = l.rfq_item_id AND i.rfq_id = r.id
       WHERE r.org_id = ? AND r.status = ? AND i.material_id = ?`,
      [orgId, RFQ_STATUS.AWARDED, materialId],
    ),
  ]);

  const points = [
    ...history.map((row) => ({ ...row, source: SOURCE_HISTORY })),
    ...awards.map((row) => ({ ...row, source: SOURCE_AWARD })),
  ]
    .map((row) => ({ ...row, price: Number(row.price), time: new Date(row.day).getTime() }))
    .sort((a, b) => a.time - b.time)
    .slice(-TREND_POINTS);

  return {
    count: points.length,
    spark: buildSparkline(points.map((point) => point.price)),
    latest: points.at(-1) ?? null,
  };
}

router.get('/', async (req, res) => {
  const orgId = req.user.org_id;
  const materials = await listPriceMaterials(orgId);
  const materialId = parseId(req.query.material);
  const selected = materials.find((mat) => mat.id === materialId) ?? null;

  const [entries, byCategory, byProject, rfq, trend] = await Promise.all([
    buildLeaderboard(orgId),
    spendBars(orgId, 'c.name', 'JOIN master_materials m ON m.id = o.material_id JOIN categories c ON c.id = m.category_id'),
    spendBars(orgId, 'p.name', ''),
    loadRfqStats(orgId),
    selected ? loadPriceTrend(orgId, selected.id) : null,
  ]);

  const { rated, avoid } = splitLeaderboard(entries);

  res.page('insights/index', {
    title: 'Insights',
    leaderboard: rated,
    avoid,
    byCategory,
    byProject,
    rfq,
    trend,
    selected,
    materials: materials.map((mat) => ({ ...mat, isSelected: selected?.id === mat.id })),
  });
});

module.exports = router;
