const { pool, query } = require('../db');
const { toNumber, toRating } = require('./num');
const {
  QUOTE_STATUS, ORDER_STATUS, SUPPLIER_STATUS, sqlList,
} = require('./status');
const {
  QUAL_PREFERRED, QUAL_QUALIFIED, QUAL_UNVETTED, QUAL_BLOCKED,
} = require('./qualification');

const QUALITY_ORDER = `FIELD(s.qualification, ${sqlList([QUAL_PREFERRED, QUAL_QUALIFIED, QUAL_UNVETTED])})`;
const QUOTED_STATUSES = `(${sqlList([QUOTE_STATUS.SUBMITTED, QUOTE_STATUS.AWARDED, QUOTE_STATUS.LOST])})`;
const ACTIVE_SUPPLIER = `s.status = '${SUPPLIER_STATUS.ACTIVE}'`;
const NOT_BLOCKED = `s.qualification <> '${QUAL_BLOCKED}'`;

const dueText = (column) => `DATE_FORMAT(${column}, '%Y-%m-%d %H:%i:%s')`;
const dayText = (column) => `DATE_FORMAT(${column}, '%Y-%m-%d')`;

const SUPPLIER_FIELDS = `s.id, s.company_name, s.qualification,
  sr.avg_score, COALESCE(sr.rating_cnt, 0) AS rating_cnt,
  (SELECT COUNT(*) FROM orders o WHERE o.supplier_id = s.id AND o.status = '${ORDER_STATUS.DELIVERED}') AS order_cnt,
  EXISTS(SELECT 1 FROM users u WHERE u.supplier_id = s.id AND u.role = 'supplier' AND u.seat_status = 'active') AS has_portal`;

const withRating = (row) => ({ ...row, rating: toRating(row.avg_score), has_portal: Boolean(row.has_portal) });

/**
 * Lists the RFQs of an organization with counts.
 * @param {number} orgId
 * @param {string|null} status Null lists all.
 */
function listRfqs(orgId, status) {
  const filter = status ? 'AND r.status = ?' : '';
  const params = status ? [orgId, status] : [orgId];
  return query(
    `SELECT r.id, r.title, r.status, ${dueText('r.due_at')} AS due_text,
            p.id AS project_id, p.name AS project,
            (SELECT COUNT(*) FROM rfq_items i WHERE i.rfq_id = r.id) AS item_cnt,
            (SELECT COUNT(*) FROM rfq_invites v WHERE v.rfq_id = r.id) AS invite_cnt,
            (SELECT COUNT(*) FROM quotes q WHERE q.rfq_id = r.id AND q.status IN ${QUOTED_STATUSES}) AS quote_cnt
     FROM rfqs r JOIN projects p ON p.id = r.project_id
     WHERE r.org_id = ? ${filter}
     ORDER BY r.created_at DESC, r.id DESC`,
    params,
  );
}

/**
 * Finds an RFQ only when it belongs to the organization.
 * @param {number|null} id
 * @param {number} orgId
 */
async function findRfq(id, orgId) {
  if (!id) return null;
  const rows = await query(
    `SELECT r.id, r.org_id, r.title, r.notes, r.status, r.version_id, r.awarded_quote_id,
            ${dueText('r.due_at')} AS due_text, ${dayText('r.needed_by')} AS needed_by,
            ${dayText('r.created_at')} AS created_day,
            p.id AS project_id, p.name AS project, p.tax_rate, u.name AS created_by
     FROM rfqs r
     JOIN projects p ON p.id = r.project_id
     JOIN users u ON u.id = r.created_by_user_id
     WHERE r.id = ? AND r.org_id = ?`,
    [id, orgId],
  );
  return rows[0] ?? null;
}

const listItems = (rfqId) => query(
  `SELECT i.id, i.material_id, i.quantity, m.standard_name AS material, m.unit
   FROM rfq_items i JOIN master_materials m ON m.id = i.material_id
   WHERE i.rfq_id = ? ORDER BY m.standard_name`,
  [rfqId],
);

const listInvites = async (rfqId) => (await query(
  `SELECT v.supplier_id, v.status, v.decline_reason, ${dueText('v.viewed_at')} AS viewed_text,
          ${SUPPLIER_FIELDS}
   FROM rfq_invites v
   JOIN suppliers s ON s.id = v.supplier_id
   LEFT JOIN v_supplier_ratings sr ON sr.supplier_id = s.id
   WHERE v.rfq_id = ? ORDER BY v.invited_at, s.company_name`,
  [rfqId],
)).map(withRating);

/**
 * Loads the quotes of an RFQ and their unit prices.
 * @param {number} rfqId
 * @returns {Promise<{quotes: object[], prices: Map<string, number>}>}
 */
async function listQuotes(rfqId) {
  const [rows, lines] = await Promise.all([
    query(
      `SELECT q.id, q.supplier_id AS supplierId, s.company_name AS name, s.qualification,
              q.delivery_fee AS deliveryFee, q.lead_time_days AS leadTimeDays,
              ${dayText('q.valid_until')} AS validUntil, q.note, q.status, q.revision,
              sr.avg_score AS avgScore, u.name AS submitter, u.role AS submitterRole
       FROM quotes q
       JOIN suppliers s ON s.id = q.supplier_id
       JOIN users u ON u.id = q.submitted_by_user_id
       LEFT JOIN v_supplier_ratings sr ON sr.supplier_id = s.id
       WHERE q.rfq_id = ? ORDER BY q.submitted_at, q.id`,
      [rfqId],
    ),
    query(
      `SELECT l.quote_id, l.rfq_item_id, l.unit_price
       FROM quote_lines l JOIN quotes q ON q.id = l.quote_id WHERE q.rfq_id = ?`,
      [rfqId],
    ),
  ]);
  const quotes = rows.map((row) => ({
    ...row,
    deliveryFee: Number(row.deliveryFee),
    avgScore: toNumber(row.avgScore),
    rating: toRating(row.avgScore),
    isStaffEntry: row.submitterRole !== 'supplier',
  }));
  const prices = new Map(lines.map((line) => [`${line.quote_id}:${line.rfq_item_id}`, Number(line.unit_price)]));
  return { quotes, prices };
}

const listAwardOrders = (quoteId) => query(
  `SELECT o.id, o.project_id, o.quantity, o.total_landed_cost, o.status, m.standard_name AS material, m.unit
   FROM orders o JOIN master_materials m ON m.id = o.material_id
   WHERE o.quote_id = ? ORDER BY m.standard_name`,
  [quoteId],
);

const listProjects = (orgId) => query(
  'SELECT id, name FROM projects WHERE org_id = ? ORDER BY created_at DESC, id DESC',
  [orgId],
);

const listOpenRequirements = (projectId) => query(
  `SELECT q.material_id, q.required_quantity, m.standard_name AS material, m.unit
   FROM project_requirements q JOIN master_materials m ON m.id = q.material_id
   WHERE q.project_id = ?
     AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.project_id = q.project_id AND o.material_id = q.material_id)
   ORDER BY m.standard_name`,
  [projectId],
);

/**
 * Lists master materials in groups by category, for pick lists.
 */
async function listMaterialGroups() {
  const rows = await query(
    `SELECT m.id, m.standard_name, m.unit, m.kind, c.name AS category
     FROM master_materials m JOIN categories c ON c.id = m.category_id
     ORDER BY c.name, m.standard_name`,
  );
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.category)) groups.set(row.category, { category: row.category, materials: [] });
    groups.get(row.category).materials.push(row);
  }
  return [...groups.values()];
}

/**
 * Lists the ids that exist as master materials.
 * @param {number[]} ids
 * @returns {Promise<number[]>}
 */
async function listExistingMaterialIds(ids) {
  if (ids.length === 0) return [];
  const [rows] = await pool.query('SELECT id FROM master_materials WHERE id IN (?)', [ids]);
  return rows.map((row) => row.id);
}

/**
 * Lists the names of materials that already have an order in the project.
 * @param {number} projectId
 * @param {number[]} materialIds
 * @param {import('mysql2/promise').Pool|import('mysql2/promise').PoolConnection} [db]
 * @returns {Promise<string[]>}
 */
async function listOrderedMaterials(projectId, materialIds, db = pool) {
  if (materialIds.length === 0) return [];
  const [rows] = await db.query(
    `SELECT m.standard_name FROM orders o JOIN master_materials m ON m.id = o.material_id
     WHERE o.project_id = ? AND o.material_id IN (?)`,
    [projectId, materialIds],
  );
  return rows.map((row) => row.standard_name);
}

/**
 * Lists the ids of suppliers that belong to the organization and can be invited.
 * @param {number[]} ids
 * @param {number} orgId
 * @returns {Promise<number[]>}
 */
async function listInvitableIds(ids, orgId) {
  if (ids.length === 0) return [];
  const [rows] = await pool.query(
    `SELECT s.id FROM suppliers s WHERE s.org_id = ? AND ${ACTIVE_SUPPLIER} AND ${NOT_BLOCKED} AND s.id IN (?)`,
    [orgId, ids],
  );
  return rows.map((row) => row.id);
}

/**
 * Lists suppliers that can be invited, best qualification first.
 * @param {object} opts
 * @param {number} opts.orgId
 * @param {number[]} opts.materialIds Materials used for the "carries" count.
 * @param {number[]} [opts.skipIds] Suppliers to leave out.
 * @param {boolean} [opts.mustCarry] Keep only suppliers that list at least one material.
 */
async function listCandidates({
  orgId, materialIds, skipIds = [], mustCarry = true,
}) {
  if (materialIds.length === 0 && mustCarry) return [];
  const carries = materialIds.length === 0
    ? '0'
    : '(SELECT COUNT(*) FROM supplier_catalogs c WHERE c.supplier_id = s.id AND c.is_listed = TRUE AND c.material_id IN (?))';
  const skip = skipIds.length > 0 ? 'AND s.id NOT IN (?)' : '';
  const params = [
    ...(materialIds.length === 0 ? [] : [materialIds]),
    orgId,
    ...(skipIds.length > 0 ? [skipIds] : []),
  ];
  const [rows] = await pool.query(
    `SELECT ${SUPPLIER_FIELDS}, ${carries} AS carries
     FROM suppliers s LEFT JOIN v_supplier_ratings sr ON sr.supplier_id = s.id
     WHERE s.org_id = ? AND ${ACTIVE_SUPPLIER} AND ${NOT_BLOCKED} ${skip}
     ${mustCarry ? 'HAVING carries > 0' : ''}
     ORDER BY ${QUALITY_ORDER}, sr.avg_score DESC, s.company_name`,
    params,
  );
  return rows.map(withRating);
}

/**
 * Counts blocked suppliers that carry one of the materials. They are never listed.
 * @param {number} orgId
 * @param {number[]} materialIds
 * @returns {Promise<number>}
 */
async function countBlocked(orgId, materialIds) {
  if (materialIds.length === 0) return 0;
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS cnt FROM suppliers s
     WHERE s.org_id = ? AND ${ACTIVE_SUPPLIER} AND s.qualification = '${QUAL_BLOCKED}'
       AND EXISTS (SELECT 1 FROM supplier_catalogs c
                   WHERE c.supplier_id = s.id AND c.is_listed = TRUE AND c.material_id IN (?))`,
    [orgId, materialIds],
  );
  return rows[0].cnt;
}

module.exports = {
  listRfqs,
  findRfq,
  listItems,
  listInvites,
  listQuotes,
  listAwardOrders,
  listProjects,
  listOpenRequirements,
  listMaterialGroups,
  listExistingMaterialIds,
  listOrderedMaterials,
  listInvitableIds,
  listCandidates,
  countBlocked,
};
