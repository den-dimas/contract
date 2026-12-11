const express = require('express');
const { query } = require('../db');
const { parseId } = require('../lib/parse');
const { readShelfForm } = require('../lib/shelfForm');
const { KIND_GOOD, KIND_SERVICE } = require('../lib/kind');

const DUPLICATE_KEY_CODE = 'ER_DUP_ENTRY';
const MISSING_PARENT_CODE = 'ER_NO_REFERENCED_ROW_2';
const ROW_VIEW = 'partials/portalShelfRow';
const LIST_PATH = '/portal/catalog';
const NOT_FOUND_MESSAGE = 'This shelf item does not exist.';

const router = express.Router();

const SHELF_SQL = `SELECT c.id, c.unit_price, c.capacity, c.delivery_rate_km, c.lead_time_days,
    c.min_order_qty, c.note, c.is_listed, c.updated_at, m.standard_name, m.unit, m.kind
  FROM supplier_catalogs c JOIN master_materials m ON m.id = c.material_id
  WHERE c.supplier_id = ?`;

const isHtmx = (req) => Boolean(req.get('HX-Request'));

function groupByCategory(materials) {
  const groups = [];
  for (const item of materials) {
    const last = groups[groups.length - 1];
    if (last && last.category === item.category) last.items.push(item);
    else groups.push({ category: item.category, items: [item] });
  }
  return groups;
}

async function showShelf(req, res, extra = {}) {
  const [rows, free] = await Promise.all([
    query(`${SHELF_SQL} ORDER BY m.standard_name`, [req.supplier.id]),
    query(
      `SELECT m.id, m.standard_name, m.unit, cat.name AS category
       FROM master_materials m JOIN categories cat ON cat.id = m.category_id
       WHERE NOT EXISTS (SELECT 1 FROM supplier_catalogs c WHERE c.material_id = m.id AND c.supplier_id = ?)
       ORDER BY cat.name, m.standard_name`,
      [req.supplier.id],
    ),
  ]);
  res.page('portal/catalog', {
    title: 'My shelf',
    goods: rows.filter((row) => row.kind === KIND_GOOD),
    services: rows.filter((row) => row.kind === KIND_SERVICE),
    groups: groupByCategory(free),
    ...extra,
  });
}

function findRow(id, supplierId) {
  return query(`${SHELF_SQL} AND c.id = ?`, [supplierId, id]).then((rows) => rows[0] ?? null);
}

router.get('/', (req, res) => showShelf(req, res));

router.post('/', async (req, res) => {
  const body = req.body ?? {};
  const materialId = parseId(body.materialId);
  const { form, error } = readShelfForm(body);
  const fail = (message) => {
    res.status(400);
    return showShelf(req, res, { error: message, addForm: { ...body } });
  };
  if (!materialId) return fail('Pick an item from the list.');
  if (error) return fail(error);
  try {
    await query(
      `INSERT INTO supplier_catalogs (supplier_id, material_id, unit_price, capacity, delivery_rate_km,
         lead_time_days, min_order_qty, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.supplier.id, materialId, form.unit_price, form.capacity, form.delivery_rate_km,
        form.lead_time_days, form.min_order_qty, form.note],
    );
  } catch (err) {
    if (err.code === DUPLICATE_KEY_CODE) return fail('This item is already on your shelf.');
    if (err.code === MISSING_PARENT_CODE) return fail('Pick an item from the list.');
    throw err;
  }
  res.flash('Item added to your shelf.');
  res.redirect(LIST_PATH);
});

router.use('/:id', async (req, res, next) => {
  const row = await findRow(parseId(req.params.id), req.supplier.id);
  if (!row) {
    return res.notFound(NOT_FOUND_MESSAGE);
  }
  req.row = row;
  next();
});

async function finish(req, res, message, error) {
  if (!isHtmx(req)) {
    res.flash(error ?? message);
    return res.redirect(LIST_PATH);
  }
  const row = await findRow(req.row.id, req.supplier.id);
  res.page(ROW_VIEW, { ...row, error, saved: !error });
}

router.post('/:id', async (req, res) => {
  const { form, error } = readShelfForm(req.body ?? {});
  if (error) return finish(req, res, null, error);
  await query(
    `UPDATE supplier_catalogs SET unit_price = ?, capacity = ?, delivery_rate_km = ?, lead_time_days = ?,
       min_order_qty = ?, note = ? WHERE id = ? AND supplier_id = ?`,
    [form.unit_price, form.capacity, form.delivery_rate_km, form.lead_time_days,
      form.min_order_qty, form.note, req.row.id, req.supplier.id],
  );
  return finish(req, res, 'Saved.');
});

router.post('/:id/toggle', async (req, res) => {
  await query(
    'UPDATE supplier_catalogs SET is_listed = NOT is_listed WHERE id = ? AND supplier_id = ?',
    [req.row.id, req.supplier.id],
  );
  return finish(req, res, req.row.is_listed ? 'Item hidden.' : 'Item is listed again.');
});

router.post('/:id/delete', async (req, res) => {
  const used = await query('SELECT COUNT(*) AS cnt FROM orders WHERE catalog_id = ?', [req.row.id]);
  if (used[0].cnt > 0) {
    return finish(req, res, null, 'Orders use this item, so it cannot be removed. Hide it instead.');
  }
  await query('DELETE FROM supplier_catalogs WHERE id = ? AND supplier_id = ?', [req.row.id, req.supplier.id]);
  if (!isHtmx(req)) {
    res.flash('Item removed.');
    return res.redirect(LIST_PATH);
  }
  res.status(200).send('');
});

module.exports = router;
