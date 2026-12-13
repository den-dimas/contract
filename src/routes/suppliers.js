
const express = require('express');
const { query, withTransaction } = require('../db');
const { parseId, parseAmount, cleanText } = require('../lib/parse');
const { toPercent } = require('../lib/num');
const {
  SUPPLIER_STATUS, INVITE_STATUS, QUOTE_STATUS,
} = require('../lib/status');
const { QUAL_LABELS, QUALIFICATIONS, isQualification } = require('../lib/qualification');
const { MAX_SCORE, overallOf, buildScorecard, suggestQualification } = require('../lib/scorecard');
const {
  MAX_AMOUNT,
  MAX_NAME_LENGTH,
  MAX_LICENSE_LENGTH,
} = require('../lib/importRow');

const DUPLICATE_KEY_CODE = 'ER_DUP_ENTRY';
const REFERENCED_CODE = 'ER_ROW_IS_REFERENCED_2';
const MISSING_PARENT_CODE = 'ER_NO_REFERENCED_ROW_2';

const NOT_FOUND_MESSAGE = 'This supplier does not exist.';
const STATUS_ALL = 'all';

const STATUSES = [
  SUPPLIER_STATUS.ACTIVE,
  SUPPLIER_STATUS.INACTIVE,
  STATUS_ALL,
];

const QUAL_ALL = 'all';
const DEFAULT_LEAD_DAYS = 3;
const MAX_LEAD_DAYS = 365;
const DEFAULT_MIN_QTY = 0;
const MAX_NOTE_LENGTH = 120;
const RECENT_RATINGS = 10;
const NOTES_SHOWN = 5;

const SUPPLIER_ROW_VIEW = 'partials/supplierRow';
const CATALOG_ROW_VIEW = 'partials/catalogRow';

const router = express.Router();

// ==========================================
// Supplier Functions
// ==========================================

// Find supplier belonging to the current organization
function findSupplier(id, orgId) {
  return query(
    `SELECT
       id,
       org_id,
       company_name,
       license_no,
       trade_name,
       phone,
       email,
       address,
       description,
       status,
       qualification,
       (SELECT COUNT(*)
        FROM supplier_catalogs c
        WHERE c.supplier_id = suppliers.id) AS catalog_cnt
     FROM suppliers
     WHERE id = ? AND org_id = ?`,
    [id, orgId],
  ).then((rows) => rows[0] ?? null);
}

// Get all available materials
function listMaterials() {
  return query(
    `SELECT id, standard_name, unit
     FROM master_materials
     ORDER BY standard_name`,
  );
}

// Get supplier catalog
function listCatalog(supplierId) {
  return query(
    `SELECT
       c.id,
       c.supplier_id,
       c.unit_price,
       c.capacity,
       c.delivery_rate_km,
       c.lead_time_days,
       c.min_order_qty,
       c.is_listed,
       m.id AS material_id,
       m.standard_name,
       m.unit
     FROM supplier_catalogs c
     JOIN master_materials m ON m.id = c.material_id
     WHERE c.supplier_id = ?
     ORDER BY m.standard_name`,
    [supplierId],
  );
}

// Find a specific catalog row
function findCatalogRow(id, supplierId) {
  return query(
    `SELECT
       c.id,
       c.supplier_id,
       c.material_id,
       c.unit_price,
       c.capacity,
       c.delivery_rate_km,
       c.lead_time_days,
       c.min_order_qty,
       c.is_listed,
       m.standard_name,
       m.unit
     FROM supplier_catalogs c
     JOIN master_materials m ON m.id = c.material_id
     WHERE c.id = ? AND c.supplier_id = ?`,
    [id, supplierId],
  ).then((rows) => rows[0] ?? null);
}

function buildQualOptions(current) {
  return QUALIFICATIONS.map((value) => ({
    value,
    label: QUAL_LABELS[value],
    isCurrent: value === current,
  }));
}

function listRatingRows(supplierId, orgId) {
  return query(
    `SELECT
       r.punctuality_score,
       r.quantity_score,
       r.quality_score,
       r.comment,
       r.created_at,
       o.project_id,
       p.name AS project,
       m.standard_name AS material
     FROM ratings r
     JOIN orders o ON o.id = r.order_id
     JOIN projects p ON p.id = o.project_id
     JOIN master_materials m ON m.id = o.material_id
     WHERE o.supplier_id = ? AND p.org_id = ?
     ORDER BY r.created_at DESC, r.id DESC`,
    [supplierId, orgId],
  );
}

async function loadInviteStats(supplierId, orgId) {
  const [[invites], [awards]] = await Promise.all([
    query(
      `SELECT
         COUNT(*) AS invited,
         COALESCE(SUM(i.status = ?), 0) AS quoted
       FROM rfq_invites i
       JOIN rfqs r ON r.id = i.rfq_id
       WHERE i.supplier_id = ? AND r.org_id = ?`,
      [INVITE_STATUS.QUOTED, supplierId, orgId],
    ),
    query(
      `SELECT COUNT(*) AS awarded
       FROM quotes q
       JOIN rfqs r ON r.id = q.rfq_id
       WHERE q.supplier_id = ? AND r.org_id = ? AND q.status = ?`,
      [supplierId, orgId, QUOTE_STATUS.AWARDED],
    ),
  ]);

  return {
    invited: Number(invites.invited),
    quoted: Number(invites.quoted),
    awarded: Number(awards.awarded),
  };
}

function scoreBars(averages) {
  const labels = [
    ['punctuality', 'On time delivery'],
    ['quantity', 'Correct quantity'],
    ['quality', 'Quality'],
  ];

  return labels.map(([key, label]) => ({
    label,
    value: averages[key],
    pct: toPercent((averages[key] ?? 0) / MAX_SCORE),
  }));
}

function withOverall(row) {
  return { ...row, overall: overallOf(row).toFixed(1) };
}

function listNotes(supplierId) {
  return query(
    `SELECT note
     FROM supplier_notes
     WHERE supplier_id = ?
     ORDER BY id DESC
     LIMIT ${NOTES_SHOWN}`,
    [supplierId],
  );
}

// ==========================================
// Supplier Form Validation
// ==========================================

function readSupplierForm(body) {
  const form = {
    company_name: cleanText(body.companyName),
    license_no: cleanText(body.licenseNo),
    trade_name: cleanText(body.tradeName),
    phone: cleanText(body.phone),
    email: cleanText(body.email),
    address: cleanText(body.address),
    description: cleanText(body.description),
  };

  const limits = {
    company_name: MAX_NAME_LENGTH,
    license_no: MAX_LICENSE_LENGTH,
    trade_name: 120,
    phone: 40,
    email: 160,
    address: 200,
    description: 200,
  };

  if (!form.company_name) {
    return {
      form,
      error: 'Company name is required.',
    };
  }

  for (const [field, limit] of Object.entries(limits)) {
    if (form[field].length > limit) {
      return {
        form,
        error: `${field} can have at most ${limit} characters.`,
      };
    }
  }

  if (
    form.email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
  ) {
    return {
      form,
      error: 'Please enter a valid email address.',
    };
  }

  return { form };
}

// ==========================================
// Catalog Form Validation
// ==========================================

function readCatalogForm(body) {
  const price = parseAmount(body.unitPrice);
  const capacity = parseAmount(body.capacity);
  const rate = parseAmount(body.deliveryRateKm);

  const leadTime = parseAmount(body.leadTimeDays);
  const minQty = parseAmount(body.minOrderQty);

  const isValid = [price, capacity, rate].every(
    (num) => num !== null && num <= MAX_AMOUNT,
  );

  if (!isValid) {
    return {
      error: `Price, capacity and delivery rate must be numbers from 0 to ${MAX_AMOUNT}.`,
    };
  }

  const isLeadValid =
    leadTime === null ||
    (Number.isInteger(leadTime) && leadTime <= MAX_LEAD_DAYS);

  if (!isLeadValid) {
    return {
      error: `Lead time must be a whole number of days from 0 to ${MAX_LEAD_DAYS}.`,
    };
  }

  if (minQty !== null && minQty > MAX_AMOUNT) {
    return {
      error: `Minimum order must be a number from 0 to ${MAX_AMOUNT}.`,
    };
  }

  return {
    value: {
      price,
      capacity,
      rate,
      leadTime,
      minQty,
    },
  };
}

function buildQualTabs(filters, current) {
  const tabs = [
    { value: QUAL_ALL, label: 'All' },
    ...QUALIFICATIONS.map((value) => ({ value, label: QUAL_LABELS[value] })),
  ];

  return tabs.map((tab) => {
    const params = new URLSearchParams();

    for (const [key, val] of Object.entries(filters)) {
      if (val) params.set(key, val);
    }

    if (tab.value !== QUAL_ALL) params.set('qual', tab.value);

    return {
      ...tab,
      href: `/suppliers?${params}`,
      isActive: tab.value === current,
    };
  });
}

// ==========================================
// Supplier List
// GET /suppliers
// ==========================================

router.get('/', async (req, res) => {
  const status = STATUSES.includes(req.query.status)
    ? req.query.status
    : SUPPLIER_STATUS.ACTIVE;

  const qual = isQualification(req.query.qual)
    ? req.query.qual
    : QUAL_ALL;

  const q = cleanText(req.query.q);
  const materialId = parseId(req.query.material);

  const conditions = ['s.org_id = ?'];
  const params = [req.user.org_id];

  if (q) {
    conditions.push('s.company_name LIKE ?');
    params.push(`%${q}%`);
  }

  if (status !== STATUS_ALL) {
    conditions.push('s.status = ?');
    params.push(status);
  }

  if (qual !== QUAL_ALL) {
    conditions.push('s.qualification = ?');
    params.push(qual);
  }

  if (materialId) {
    conditions.push(
      `EXISTS (
        SELECT 1
        FROM supplier_catalogs f
        WHERE f.supplier_id = s.id
        AND f.material_id = ?
      )`,
    );
    params.push(materialId);
  }

  const [suppliers, materials] = await Promise.all([
    query(
      `SELECT
         s.id,
         s.company_name,
         s.license_no,
         s.phone,
         s.email,
         s.status,
         s.qualification,
         COUNT(c.id) AS catalog_cnt
       FROM suppliers s
       LEFT JOIN supplier_catalogs c
         ON c.supplier_id = s.id
       WHERE ${conditions.join(' AND ')}
       GROUP BY s.id
       ORDER BY s.company_name`,
      params,
    ),
    listMaterials(),
  ]);

  const materialOptions = materials.map((mat) => ({
    ...mat,
    isSelected: mat.id === materialId,
  }));

  res.page('suppliers/list', {
    title: 'Suppliers',
    suppliers,
    materials: materialOptions,
    qualTabs: buildQualTabs({ q, status, material: materialId }, qual),
    q,
    status,
    qual,
    materialId,
  });
});

// ==========================================
// Create Supplier Form
// GET /suppliers/new
// ==========================================

router.get('/new', (req, res) => {
  res.page('suppliers/form', {
    title: 'New supplier',
    form: {},
    action: '/suppliers',
  });
});

// ==========================================
// Create Supplier
// POST /suppliers
// ==========================================

router.post('/', async (req, res) => {
  const { form, error } = readSupplierForm(req.body);

  const fail = (message) =>
    res.status(400).page('suppliers/form', {
      title: 'New supplier',
      form,
      action: '/suppliers',
      error: message,
    });

  if (error) return fail(error);

  try {
    const rows = await query(
      `INSERT INTO suppliers (
         org_id,
         company_name,
         license_no,
         trade_name,
         phone,
         email,
         address,
         description
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.org_id,
        form.company_name,
        form.license_no || null,
        form.trade_name || null,
        form.phone || null,
        form.email || null,
        form.address || null,
        form.description || null,
      ],
    );

    res.flash('Supplier added.');
    res.redirect(`/suppliers/${rows.insertId}`);

  } catch (err) {
    if (err.code === DUPLICATE_KEY_CODE) {
      return fail('A supplier with this name already exists.');
    }

    throw err;
  }
});

// ==========================================
// Supplier Details
// GET /suppliers/:id
// ==========================================

router.get('/:id', async (req, res) => {
  const supplier = await findSupplier(
    parseId(req.params.id),
    req.user.org_id,
  );

  if (!supplier) return res.notFound(NOT_FOUND_MESSAGE);

  const [catalog, materials, ratings, stats, notes] = await Promise.all([
    listCatalog(supplier.id),
    listMaterials(),
    listRatingRows(supplier.id, req.user.org_id),
    loadInviteStats(supplier.id, req.user.org_id),
    listNotes(supplier.id),
  ]);

  const scorecard = buildScorecard(ratings, stats);
  const recentRatings = ratings.slice(0, RECENT_RATINGS).map(withOverall);

  const bars = scoreBars(scorecard.averages);

  const suggestion = suggestQualification(
    scorecard.verdict,
    supplier.qualification,
  );

  res.page('suppliers/show', {
    title: supplier.company_name,
    supplier,
    catalog,
    materials,
    scorecard,
    bars,
    recentRatings,
    notes,
    suggestion,
    qualOptions: buildQualOptions(supplier.qualification),
  });
});

// ==========================================
// Edit Supplier Form
// GET /suppliers/:id/edit
// ==========================================

router.get('/:id/edit', async (req, res) => {
  const supplier = await findSupplier(
    parseId(req.params.id),
    req.user.org_id,
  );

  if (!supplier) return res.notFound(NOT_FOUND_MESSAGE);

  res.page('suppliers/form', {
    title: 'Edit supplier',
    form: supplier,
    action: `/suppliers/${supplier.id}`,
    isEdit: true,
  });
});

// ==========================================
// Update Supplier
// POST /suppliers/:id
// ==========================================

router.post('/:id', async (req, res) => {
  const supplier = await findSupplier(
    parseId(req.params.id),
    req.user.org_id,
  );

  if (!supplier) return res.notFound(NOT_FOUND_MESSAGE);

  const { form, error } = readSupplierForm(req.body);

  const fail = (message) =>
    res.status(400).page('suppliers/form', {
      title: 'Edit supplier',
      form,
      action: `/suppliers/${supplier.id}`,
      isEdit: true,
      error: message,
    });

  if (error) return fail(error);

  try {
    await query(
      `UPDATE suppliers SET
         company_name = ?,
         license_no = ?,
         trade_name = ?,
         phone = ?,
         email = ?,
         address = ?,
         description = ?
       WHERE id = ? AND org_id = ?`,
      [
        form.company_name,
        form.license_no || null,
        form.trade_name || null,
        form.phone || null,
        form.email || null,
        form.address || null,
        form.description || null,
        supplier.id,
        req.user.org_id,
      ],
    );

    res.flash('Supplier saved.');
    res.redirect(`/suppliers/${supplier.id}`);

  } catch (err) {
    if (err.code === DUPLICATE_KEY_CODE) {
      return fail('A supplier with this name already exists.');
    }

    throw err;
  }
});

// ==========================================
// Activate / Deactivate Supplier
// ==========================================

function setStatus(status) {
  return async (req, res) => {
    const supplier = await findSupplier(
      parseId(req.params.id),
      req.user.org_id,
    );

    if (!supplier) return res.notFound(NOT_FOUND_MESSAGE);

    await query(
      'UPDATE suppliers SET status = ? WHERE id = ? AND org_id = ?',
      [status, supplier.id, req.user.org_id],
    );

    res.render(SUPPLIER_ROW_VIEW, {
      ...supplier,
      status,
      layout: false,
    });
  };
}

router.post('/:id/deactivate', setStatus(SUPPLIER_STATUS.INACTIVE));
router.post('/:id/reactivate', setStatus(SUPPLIER_STATUS.ACTIVE));

// ==========================================
// Set Qualification
// POST /suppliers/:id/qualification
// ==========================================

router.post('/:id/qualification', async (req, res) => {
  const supplier = await findSupplier(
    parseId(req.params.id),
    req.user.org_id,
  );

  if (!supplier) return res.notFound(NOT_FOUND_MESSAGE);

  const back = () => res.redirect(`/suppliers/${supplier.id}`);
  const { qualification } = req.body;
  const note = cleanText(req.body.note);

  if (!isQualification(qualification)) {
    res.flash('Pick a valid qualification.');
    return back();
  }

  await withTransaction(async (conn) => {
    await conn.execute(
      'UPDATE suppliers SET qualification = ? WHERE id = ? AND org_id = ?',
      [qualification, supplier.id, req.user.org_id],
    );

    if (!note) return;

    await conn.execute(
      'INSERT IGNORE INTO supplier_notes (supplier_id, note) VALUES (?, ?)',
      [
        supplier.id,
        `${QUAL_LABELS[qualification]}: ${note}`.slice(0, MAX_NOTE_LENGTH),
      ],
    );
  });

  res.flash(`Marked as ${QUAL_LABELS[qualification].toLowerCase()}.`);
  return back();
});

// ==========================================
// Add Material to Supplier Catalog
// POST /suppliers/:id/catalog
// ==========================================

router.post('/:id/catalog', async (req, res) => {
  const supplier = await findSupplier(
    parseId(req.params.id),
    req.user.org_id,
  );

  if (!supplier) return res.notFound(NOT_FOUND_MESSAGE);

  const materialId = parseId(req.body.materialId);
  const { value, error } = readCatalogForm(req.body);

  const back = () => res.redirect(`/suppliers/${supplier.id}`);

  if (!materialId) {
    res.flash('Pick a material.');
    return back();
  }

  if (error) {
    res.flash(error);
    return back();
  }

  try {
    await query(
      `INSERT INTO supplier_catalogs (
         supplier_id,
         material_id,
         unit_price,
         capacity,
         delivery_rate_km,
         lead_time_days,
         min_order_qty
       )
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        supplier.id,
        materialId,
        value.price,
        value.capacity,
        value.rate,
        value.leadTime ?? DEFAULT_LEAD_DAYS,
        value.minQty ?? DEFAULT_MIN_QTY,
      ],
    );

    res.flash('Material added to the catalog.');

  } catch (err) {
    if (err.code === DUPLICATE_KEY_CODE) {
      res.flash(
        'This supplier already sells that material. Edit the existing row instead.',
      );
    } else if (err.code === MISSING_PARENT_CODE) {
      res.flash('That material does not exist.');
    } else {
      throw err;
    }
  }

  return back();
});

// ==========================================
// Update Catalog Item
// POST /suppliers/:id/catalog/:catalogId
// ==========================================

router.post('/:id/catalog/:catalogId', async (req, res) => {
  const supplier = await findSupplier(
    parseId(req.params.id),
    req.user.org_id,
  );

  if (!supplier) return res.notFound(NOT_FOUND_MESSAGE);

  const catalogId = parseId(req.params.catalogId);

  const row = await findCatalogRow(
    catalogId,
    supplier.id,
  );

  if (!row) {
    return res.status(404).send('Catalog row not found.');
  }

  const { value, error } = readCatalogForm(req.body);

  if (error) {
    return res.render(CATALOG_ROW_VIEW, {
      ...row,
      error,
      layout: false,
    });
  }

  await query(
    `UPDATE supplier_catalogs
     SET
       unit_price = ?,
       capacity = ?,
       delivery_rate_km = ?,
       lead_time_days = ?,
       min_order_qty = ?
     WHERE id = ? AND supplier_id = ?`,
    [
      value.price,
      value.capacity,
      value.rate,
      value.leadTime ?? row.lead_time_days,
      value.minQty ?? row.min_order_qty,
      row.id,
      supplier.id,
    ],
  );

  const saved = await findCatalogRow(
    row.id,
    supplier.id,
  );

  res.render(CATALOG_ROW_VIEW, {
    ...saved,
    saved: true,
    layout: false,
  });
});

// ==========================================
// Delete Catalog Item
// POST /suppliers/:id/catalog/:catalogId/delete
// ==========================================

router.post('/:id/catalog/:catalogId/delete', async (req, res) => {
  const supplier = await findSupplier(
    parseId(req.params.id),
    req.user.org_id,
  );

  if (!supplier) return res.notFound(NOT_FOUND_MESSAGE);

  const row = await findCatalogRow(
    parseId(req.params.catalogId),
    supplier.id,
  );

  if (!row) {
    return res.status(404).send('Catalog row not found.');
  }

  try {
    await query(
      `DELETE FROM supplier_catalogs
       WHERE id = ? AND supplier_id = ?`,
      [row.id, supplier.id],
    );

  } catch (err) {
    if (err.code !== REFERENCED_CODE) throw err;

    const error =
      'This catalog row has orders, so it cannot be deleted.';

    return res.render(CATALOG_ROW_VIEW, {
      ...row,
      error,
      layout: false,
    });
  }

  res.send('');
});

module.exports = router;
