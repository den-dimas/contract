
const express = require('express');
const { query } = require('../db');

const router = express.Router();

// Get current supplier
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

// List available RFQs
router.get('/', async (req, res) => {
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
         CASE WHEN invitation.id IS NOT NULL THEN 1 ELSE 0 END
       ) AS is_invited
     FROM rfqs r
     JOIN projects p ON p.id = r.project_id
     JOIN rfq_items ri ON ri.rfq_id = r.id
     JOIN supplier_catalogs sc
       ON sc.material_id = ri.material_id
      AND sc.supplier_id = ?
     JOIN suppliers s
       ON s.id = sc.supplier_id
      AND s.status = 'active'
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
       r.id, r.title, r.description, r.visibility,
       r.deadline, p.name, p.location
     ORDER BY r.deadline ASC`,
    [supplier.id, supplier.id],
  );

  return res.page('supplierPortal/rfqs', {
    title: 'Quotation Requests',
    supplier,
    rfqs,
  });
});

// RFQ detail page
router.get('/:id', async (req, res) => {
  const supplier = await getSupplier(req);

  if (!supplier) {
    return res.status(404).send('Supplier not found.');
  }

  const rfqId = Number(req.params.id);

  if (!Number.isInteger(rfqId) || rfqId <= 0) {
    return res.status(400).send('Invalid RFQ ID.');
  }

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
     JOIN projects p ON p.id = r.project_id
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
    return res.status(404).send('RFQ not found or no longer available.');
  }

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
     JOIN master_materials mm ON mm.id = ri.material_id
     JOIN supplier_catalogs sc
       ON sc.material_id = ri.material_id
      AND sc.supplier_id = ?
     WHERE ri.rfq_id = ?
     ORDER BY ri.id`,
    [supplier.id, rfqId],
  );

  if (items.length === 0) {
    return res.status(404).send('No matching supplier products found.');
  }

  return res.page('supplierPortal/rfqDetail', {
    title: 'RFQ Details',
    supplier,
    rfq,
    items,
  });
});

module.exports = router;
