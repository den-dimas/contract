const { pool } = require('../db');

const MAX_MESSAGE = 200;

/**
 * Saves one notification for each user.
 * Pass a transaction connection to save them in the same commit as the change they report.
 * @param {number[]} userIds
 * @param {string} message
 * @param {string} link Path inside the app the notification opens.
 * @param {import('mysql2/promise').Pool|import('mysql2/promise').PoolConnection} [db]
 */
async function notify(userIds, message, link, db = pool) {
  const ids = [...new Set(userIds)];
  if (ids.length === 0) return;
  const rows = ids.map((id) => [id, message.slice(0, MAX_MESSAGE), link]);
  await db.query('INSERT INTO notifications (user_id, message, link) VALUES ?', [rows]);
}

/**
 * Lists the active staff users of an organization, the people who follow its RFQs.
 * @param {number} orgId
 * @param {import('mysql2/promise').Pool|import('mysql2/promise').PoolConnection} [db]
 * @returns {Promise<number[]>}
 */
async function listStaffIds(orgId, db = pool) {
  const [rows] = await db.execute(
    "SELECT id FROM users WHERE org_id = ? AND role <> 'supplier' AND seat_status = 'active'",
    [orgId],
  );
  return rows.map((row) => row.id);
}

/**
 * Lists the active portal accounts of the given suppliers.
 * @param {number[]} supplierIds
 * @param {import('mysql2/promise').Pool|import('mysql2/promise').PoolConnection} [db]
 * @returns {Promise<number[]>}
 */
async function listSupplierUserIds(supplierIds, db = pool) {
  if (supplierIds.length === 0) return [];
  const [rows] = await db.query(
    "SELECT id FROM users WHERE supplier_id IN (?) AND role = 'supplier' AND seat_status = 'active'",
    [supplierIds],
  );
  return rows.map((row) => row.id);
}

module.exports = { notify, listStaffIds, listSupplierUserIds };
