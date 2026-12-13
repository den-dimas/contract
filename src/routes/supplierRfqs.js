const express = require('express');
const { query, withTransaction } = require('../db');

const router = express.Router();

console.log('[SUPPLIER RFQ] Router loaded');

// ==========================================
// Get current supplier
// ==========================================
async function getSupplier(req) {
  const suppliers = await query(
    `SELECT id, company_name
     FROM suppliers
     WHERE id = ?
       AND org_id = ?
       AND status = 'active'`,
    [req.user.supplier_id, req.user.org_id],
  );

  return suppliers[0];
}

// ==========================================
// GET /supplier-portal/rfqs
// List available RFQs
// ==========================================
router.get('/', async (req, res) => {
  console.log('[SUPPLIER RFQ] List route reached');

  try {
    const supplier = await getSupplier(req);

    if (!supplier) {
      return res.status(404).send('Supplier not found.');
    }

    const rfqs = await query(
      `SELECT
         r.id,
         r.title,
         r.description,
         r.visibility,
         r.deadline,
         p.name AS project_name,
         p.location AS project_location,
         COUNT(DISTINCT ri.id) AS item_count,
         MAX(
           CASE
             WHEN invitation.id IS NOT NULL THEN 1
             ELSE 0
           END
         ) AS is_invited
       FROM rfqs r
       JOIN projects p
         ON p.id = r.project_id
       JOIN rfq_items ri
         ON ri.rfq_id = r.id
       JOIN supplier_catalogs sc
         ON sc.material_id = ri.material_id
        AND sc.supplier_id = ?
       LEFT JOIN rfq_invitations invitation
         ON invitation.rfq_id = r.id
        AND invitation.supplier_id = ?
       WHERE r.status = 'open'
         AND r.deadline > NOW()
         AND (
           r.visibility = 'public'
           OR invitation.id IS NOT NULL
         )
       GROUP BY
         r.id,
         r.title,
         r.description,
         r.visibility,
         r.deadline,
         p.name,
         p.location
       ORDER BY r.deadline ASC`,
      [supplier.id, supplier.id],
    );

    console.log('[SUPPLIER RFQ] Available RFQs:', rfqs.length);

    return res.page('supplierPortal/rfqs', {
      title: 'Quotation Requests',
      supplier,
      rfqs,
    });

  } catch (error) {
    console.error('[SUPPLIER RFQ] List error:', error);
    return res.status(500).send('Failed to load supplier RFQs.');
  }
});

// ==========================================
// GET /supplier-portal/rfqs/:id
// RFQ detail page
// ==========================================
router.get('/:id', async (req, res) => {
  console.log(
    '[SUPPLIER RFQ DETAIL] Route reached:',
    req.originalUrl,
  );

  try {
    const supplier = await getSupplier(req);

    if (!supplier) {
      return res.status(404).send('Supplier not found.');
    }

    const rfqId = Number(req.params.id);

    if (!Number.isInteger(rfqId) || rfqId <= 0) {
      return res.status(400).send('Invalid RFQ ID.');
    }

    // Check RFQ availability
    const rfqs = await query(
      `SELECT
         r.id,
         r.title,
         r.description,
         r.visibility,
         r.deadline,
         p.name AS project_name,
         p.location AS project_location
       FROM rfqs r
       JOIN projects p
         ON p.id = r.project_id
       LEFT JOIN rfq_invitations invitation
         ON invitation.rfq_id = r.id
        AND invitation.supplier_id = ?
       WHERE r.id = ?
         AND r.status = 'open'
         AND r.deadline > NOW()
         AND (
           r.visibility = 'public'
           OR invitation.id IS NOT NULL
         )
       LIMIT 1`,
      [supplier.id, rfqId],
    );

    const rfq = rfqs[0];

    if (!rfq) {
      return res.status(404).send(
        'RFQ not found or no longer available.',
      );
    }

    // Get matching materials in supplier catalog
    const items = await query(
      `SELECT
         ri.id,
         ri.material_id,
         ri.quantity,
         mm.standard_name,
         mm.unit,
         sc.id AS catalog_id,
         sc.unit_price AS current_unit_price,
         sc.capacity
       FROM rfq_items ri
       JOIN master_materials mm
         ON mm.id = ri.material_id
       JOIN supplier_catalogs sc
         ON sc.material_id = ri.material_id
        AND sc.supplier_id = ?
       WHERE ri.rfq_id = ?
       ORDER BY ri.id`,
      [supplier.id, rfqId],
    );

    if (items.length === 0) {
      return res.status(404).send(
        'No matching supplier products found.',
      );
    }

    // Check whether supplier has already submitted
    const existingQuotations = await query(
      `SELECT id
       FROM quotations
       WHERE rfq_id = ?
         AND supplier_id = ?
       LIMIT 1`,
      [rfqId, supplier.id],
    );

    console.log('[SUPPLIER RFQ DETAIL] RFQ loaded:', rfqId);
    console.log('[SUPPLIER RFQ DETAIL] Material count:', items.length);

    return res.page('supplierPortal/rfqDetail', {
      title: 'RFQ Details',
      supplier,
      rfq,
      items,
      alreadySubmitted: existingQuotations.length > 0,
    });

  } catch (error) {
    console.error('[SUPPLIER RFQ DETAIL] Error:', error);

    return res.status(500).send(
      'Failed to load RFQ details. Check server terminal.',
    );
  }
});

// ==========================================
// POST /supplier-portal/rfqs/:id/quotations
// Submit supplier quotation
// ==========================================
router.post('/:id/quotations', async (req, res) => {
  console.log('[SUPPLIER QUOTATION] Submit route reached');

  try {
    const supplier = await getSupplier(req);

    if (!supplier) {
      return res.status(404).send('Supplier not found.');
    }

    const rfqId = Number(req.params.id);
    const deliveryDays = Number(req.body.delivery_days);
    const notes = String(req.body.notes || '').trim();

    const userId = Number(req.user.id);

    if (!Number.isInteger(rfqId) || rfqId <= 0) {
      return res.status(400).send('Invalid RFQ ID.');
    }

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).send('Invalid user account.');
    }

    if (
      !Number.isInteger(deliveryDays) ||
      deliveryDays < 1 ||
      deliveryDays > 365
    ) {
      return res.status(400).send('Invalid delivery days.');
    }

    // Normalize form arrays
    const rfqItemIds = [].concat(req.body.rfq_item_id || []);
    const catalogIds = [].concat(req.body.catalog_id || []);
    const unitPrices = [].concat(req.body.unit_price || []);
    const offeredQuantities = [].concat(
      req.body.offered_quantity || [],
    );

    const rowCount = rfqItemIds.length;

    if (
      rowCount === 0 ||
      catalogIds.length !== rowCount ||
      unitPrices.length !== rowCount ||
      offeredQuantities.length !== rowCount
    ) {
      return res.status(400).send('Invalid quotation items.');
    }

    const submittedItems = rfqItemIds.map((id, index) => ({
      rfqItemId: Number(id),
      catalogId: Number(catalogIds[index]),
      unitPrice: Number(unitPrices[index]),
      offeredQuantity: Number(offeredQuantities[index]),
    }));

    // Validate submitted values
    const seenIds = new Set();

    for (const item of submittedItems) {
      if (
        !Number.isInteger(item.rfqItemId) ||
        item.rfqItemId <= 0 ||
        !Number.isInteger(item.catalogId) ||
        item.catalogId <= 0 ||
        !Number.isFinite(item.unitPrice) ||
        item.unitPrice <= 0 ||
        !Number.isFinite(item.offeredQuantity) ||
        item.offeredQuantity <= 0 ||
        seenIds.has(item.rfqItemId)
      ) {
        return res.status(400).send(
          'Invalid quotation price or quantity.',
        );
      }

      seenIds.add(item.rfqItemId);
    }

    // Save quotation and items in one transaction
    await withTransaction(async (conn) => {

      // Check RFQ availability
      const [rfqs] = await conn.execute(
        `SELECT id
         FROM rfqs
         WHERE id = ?
           AND status = 'open'
           AND deadline > NOW()
           AND (
             visibility = 'public'
             OR EXISTS (
               SELECT 1
               FROM rfq_invitations
               WHERE rfq_id = rfqs.id
                 AND supplier_id = ?
             )
           )
         FOR UPDATE`,
        [rfqId, supplier.id],
      );

      if (rfqs.length === 0) {
        throw new Error('RFQ_UNAVAILABLE');
      }

      // Prevent duplicate quotation
      const [existing] = await conn.execute(
        `SELECT id
         FROM quotations
         WHERE rfq_id = ?
           AND supplier_id = ?
         LIMIT 1`,
        [rfqId, supplier.id],
      );

      if (existing.length > 0) {
        throw new Error('QUOTATION_EXISTS');
      }

      // Verify RFQ items against supplier catalog
      const [requiredItems] = await conn.execute(
        `SELECT
           ri.id AS rfq_item_id,
           ri.quantity,
           sc.id AS catalog_id,
           sc.capacity,
           sc.delivery_rate_km
         FROM rfq_items ri
         JOIN supplier_catalogs sc
           ON sc.material_id = ri.material_id
          AND sc.supplier_id = ?
         WHERE ri.rfq_id = ?
         ORDER BY ri.id`,
        [supplier.id, rfqId],
      );

      if (
        requiredItems.length === 0 ||
        requiredItems.length !== submittedItems.length
      ) {
        throw new Error('INVALID_QUOTATION_ITEMS');
      }

      const requiredMap = new Map(
        requiredItems.map((item) => [
          Number(item.rfq_item_id),
          item,
        ]),
      );

      for (const submitted of submittedItems) {
        const required = requiredMap.get(submitted.rfqItemId);

        if (
          !required ||
          Number(required.catalog_id) !== submitted.catalogId ||
          submitted.offeredQuantity > Number(required.capacity)
        ) {
          throw new Error('INVALID_QUOTATION_ITEMS');
        }
      }

      // Create quotation header
      const [quotationResult] = await conn.execute(
        `INSERT INTO quotations (
           rfq_id,
           supplier_id,
           submitted_by_user_id,
           status,
           delivery_days,
           notes,
           submitted_at,
           updated_at
         )
         VALUES (?, ?, ?, 'submitted', ?, ?, NOW(), NOW())`,
        [
          rfqId,
          supplier.id,
          userId,
          deliveryDays,
          notes || null,
        ],
      );

      const quotationId = quotationResult.insertId;

      // Create quotation line items
      for (const submitted of submittedItems) {
        const required = requiredMap.get(submitted.rfqItemId);

        await conn.execute(
          `INSERT INTO quotation_items (
             quotation_id,
             rfq_id,
             rfq_item_id,
             catalog_id,
             unit_price,
             offered_quantity,
             delivery_rate_km
           )
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            quotationId,
            rfqId,
            submitted.rfqItemId,
            submitted.catalogId,
            submitted.unitPrice,
            submitted.offeredQuantity,
            required.delivery_rate_km,
          ],
        );
      }

    });

    console.log(
      '[SUPPLIER QUOTATION] Quotation submitted:',
      rfqId,
      supplier.id,
    );

    if (typeof req.flash === 'function') {
      req.flash('success', 'Quotation submitted successfully.');
    }

    return res.redirect('/supplier-portal/rfqs');

  } catch (error) {
    console.error('[SUPPLIER QUOTATION] Submission error:', error);

    if (error.message === 'RFQ_UNAVAILABLE') {
      return res.status(400).send(
        'RFQ is no longer available.',
      );
    }

    if (error.message === 'QUOTATION_EXISTS') {
      return res.status(409).send(
        'You have already submitted a quotation.',
      );
    }

    if (error.message === 'INVALID_QUOTATION_ITEMS') {
      return res.status(400).send(
        'Quotation items do not match the RFQ.',
      );
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).send(
        'You have already submitted a quotation.',
      );
    }

    return res.status(500).send(
      'Failed to submit quotation. Check server terminal.',
    );
  }
});

module.exports = router;