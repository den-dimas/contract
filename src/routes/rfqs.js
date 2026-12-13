const express = require('express');
const { query, withTransaction } = require('../db');
const { parseId, cleanText } = require('../lib/parse');
const { findProject } = require('../lib/projectAccess');

const router = express.Router();

// ==========================================
// Helper: Redirect to project
// ==========================================
function redirectProject(res, projectId, message) {
  if (message) {
    res.flash(message);
  }

  return res.redirect(`/projects/${projectId}`);
}

// ==========================================
// GET /rfqs
// Contractor RFQ list
// ==========================================
router.get('/', async (req, res) => {
  try {
    console.log('[RFQ] Loading RFQ list:', {
      userId: req.user?.id,
      orgId: req.user?.org_id,
    });

    const rfqs = await query(
      `SELECT
         r.id,
         r.title,
         r.visibility,
         r.status,
         r.deadline,
         p.id AS project_id,
         p.name AS project_name,
         COUNT(DISTINCT ri.id) AS item_count,
         COUNT(DISTINCT q.id) AS quotation_count
       FROM rfqs r
       JOIN projects p
         ON p.id = r.project_id
       LEFT JOIN rfq_items ri
         ON ri.rfq_id = r.id
       LEFT JOIN quotations q
         ON q.rfq_id = r.id
        AND q.status = 'submitted'
       WHERE p.org_id = ?
       GROUP BY
         r.id,
         r.title,
         r.visibility,
         r.status,
         r.deadline,
         p.id,
         p.name
       ORDER BY r.created_at DESC`,
      [req.user.org_id],
    );

    return res.page('rfqs/list', {
      title: 'Quotation Requests',
      rfqs,
    });

  } catch (error) {
    console.error('[RFQ] List error:', error);
    return res.status(500).send('Failed to load RFQs.');
  }
});

// ==========================================
// POST /rfqs/projects/:id
// Create RFQ from project requirements
// ==========================================
router.post('/projects/:id', async (req, res) => {
  try {
    const projectId = parseId(req.params.id);

    if (!projectId) {
      return res.status(400).send('Invalid project ID.');
    }

    const project = await findProject(projectId, req.user.org_id);

    if (!project) {
      return res.status(404).send('Project not found.');
    }

    const title = cleanText(req.body.title);
    const description = cleanText(req.body.description);
    const visibility = cleanText(req.body.visibility);
    const deadline = cleanText(req.body.deadline);

    if (!title || title.length > 160) {
      return redirectProject(
        res,
        projectId,
        'Please enter a valid RFQ title.',
      );
    }

    if (!['public', 'invited'].includes(visibility)) {
      return redirectProject(
        res,
        projectId,
        'Invalid RFQ visibility.',
      );
    }

    if (!deadline || Number.isNaN(Date.parse(deadline))) {
      return redirectProject(
        res,
        projectId,
        'Please enter a valid deadline.',
      );
    }

    if (new Date(deadline) <= new Date()) {
      return redirectProject(
        res,
        projectId,
        'Deadline must be in the future.',
      );
    }

    const requirements = await query(
      `SELECT material_id, required_quantity
       FROM project_requirements
       WHERE project_id = ?
       ORDER BY material_id`,
      [projectId],
    );

    if (requirements.length === 0) {
      return redirectProject(
        res,
        projectId,
        'Add project material requirements before creating an RFQ.',
      );
    }

    const rfqId = await withTransaction(async (conn) => {
      const [result] = await conn.execute(
        `INSERT INTO rfqs (
           project_id,
           created_by_user_id,
           title,
           description,
           visibility,
           status,
           deadline
         )
         VALUES (?, ?, ?, ?, ?, 'open', ?)`,
        [
          projectId,
          req.user.id,
          title,
          description || null,
          visibility,
          deadline.replace('T', ' '),
        ],
      );

      for (const item of requirements) {
        await conn.execute(
          `INSERT INTO rfq_items (
             rfq_id,
             material_id,
             quantity
           )
           VALUES (?, ?, ?)`,
          [
            result.insertId,
            item.material_id,
            item.required_quantity,
          ],
        );
      }

      return result.insertId;
    });

    res.flash(`RFQ #${rfqId} published successfully.`);
    return res.redirect('/rfqs');

  } catch (error) {
    console.error('[RFQ] Creation failed:', error);

    return res.status(500).send(
      'Failed to create RFQ. Check the server terminal.',
    );
  }
});

// ==========================================
// GET /rfqs/:id/quotations
// Contractor views quotations for one RFQ
// ==========================================
router.get('/:id/quotations', async (req, res) => {
  try {
    const rfqId = parseId(req.params.id);

    if (!rfqId) {
      return res.status(400).send('Invalid RFQ ID.');
    }

    // Verify RFQ belongs to contractor's organization
    const rfqs = await query(
      `SELECT
         r.id,
         r.title,
         r.description,
         r.status,
         r.deadline,
         p.id AS project_id,
         p.name AS project_name,
         p.location AS project_location
       FROM rfqs r
       JOIN projects p
         ON p.id = r.project_id
       WHERE r.id = ?
         AND p.org_id = ?
       LIMIT 1`,
      [rfqId, req.user.org_id],
    );

    const rfq = rfqs[0];

    if (!rfq) {
      return res.status(404).send('RFQ not found.');
    }

    // Get submitted quotations and their total prices
    const quotations = await query(
      `SELECT
         q.id AS quotation_id,
         q.status,
         q.delivery_days,
         q.notes,
         q.submitted_at,
         s.id AS supplier_id,
         s.company_name AS supplier_name,
         COUNT(qi.id) AS item_count,
         COALESCE(
           SUM(qi.unit_price * qi.offered_quantity),
           0
         ) AS total_price
       FROM quotations q
       JOIN suppliers s
         ON s.id = q.supplier_id
       LEFT JOIN quotation_items qi
         ON qi.quotation_id = q.id
        AND qi.rfq_id = q.rfq_id
       WHERE q.rfq_id = ?
         AND q.status = 'submitted'
       GROUP BY
         q.id,
         q.status,
         q.delivery_days,
         q.notes,
         q.submitted_at,
         s.id,
         s.company_name
       ORDER BY total_price ASC, q.delivery_days ASC`,
      [rfqId],
    );

    // Get detailed quotation items
    const quotationItems = await query(
      `SELECT
         qi.quotation_id,
         qi.rfq_item_id,
         mm.standard_name,
         mm.unit,
         ri.quantity AS required_quantity,
         qi.unit_price,
         qi.offered_quantity,
         qi.delivery_rate_km,
         (qi.unit_price * qi.offered_quantity) AS line_total
       FROM quotation_items qi
       JOIN rfq_items ri
         ON ri.id = qi.rfq_item_id
        AND ri.rfq_id = qi.rfq_id
       JOIN master_materials mm
         ON mm.id = ri.material_id
       WHERE qi.rfq_id = ?
       ORDER BY qi.quotation_id, qi.rfq_item_id`,
      [rfqId],
    );

    // Get existing award, if any
    const awards = await query(
      `SELECT
         a.id,
         a.quotation_id,
         a.awarded_at,
         s.company_name AS supplier_name
       FROM rfq_awards a
       JOIN quotations q
         ON q.id = a.quotation_id
        AND q.rfq_id = a.rfq_id
       JOIN suppliers s
         ON s.id = q.supplier_id
       WHERE a.rfq_id = ?
       LIMIT 1`,
      [rfqId],
    );

    const award = awards[0] || null;

    return res.page('rfqs/quotations', {
      title: 'Compare Quotations',
      rfq,
      quotations,
      quotationItems,
      award,
    });

  } catch (error) {
    console.error('[RFQ] Load quotations error:', error);

    return res.status(500).send(
      'Failed to load quotations. Check server terminal.',
    );
  }
});

// ==========================================
// POST /rfqs/:id/award
// Contractor awards RFQ to selected supplier
// ==========================================
router.post('/:id/award', async (req, res) => {
  try {
    const rfqId = parseId(req.params.id);
    const quotationId = parseId(req.body.quotation_id);

    if (!rfqId || !quotationId) {
      return res.status(400).send('Invalid RFQ or quotation ID.');
    }

    await withTransaction(async (conn) => {

      // Lock RFQ and verify organization ownership
      const [rfqs] = await conn.execute(
        `SELECT r.id, r.status
         FROM rfqs r
         JOIN projects p
           ON p.id = r.project_id
         WHERE r.id = ?
           AND p.org_id = ?
         FOR UPDATE`,
        [rfqId, req.user.org_id],
      );

      if (rfqs.length === 0) {
        throw new Error('RFQ_NOT_FOUND');
      }

      if (rfqs[0].status !== 'open') {
        throw new Error('RFQ_NOT_OPEN');
      }

      // Verify selected quotation belongs to this RFQ
      const [quotations] = await conn.execute(
        `SELECT id
         FROM quotations
         WHERE id = ?
           AND rfq_id = ?
           AND status = 'submitted'
         LIMIT 1`,
        [quotationId, rfqId],
      );

      if (quotations.length === 0) {
        throw new Error('QUOTATION_NOT_FOUND');
      }

      // Create award record
      await conn.execute(
        `INSERT INTO rfq_awards (
           rfq_id,
           quotation_id,
           awarded_by_user_id,
           awarded_at,
           notes
         )
         VALUES (?, ?, ?, NOW(), ?)`,
        [
          rfqId,
          quotationId,
          req.user.id,
          null,
        ],
      );

      // Update RFQ status
      await conn.execute(
        `UPDATE rfqs
         SET status = 'awarded',
             updated_at = NOW()
         WHERE id = ?`,
        [rfqId],
      );
    });

    console.log('[RFQ] Award completed:', {
      rfqId,
      quotationId,
      userId: req.user.id,
    });

    res.flash('Supplier awarded successfully.');
    return res.redirect(`/rfqs/${rfqId}/quotations`);

  } catch (error) {
    console.error('[RFQ] Award failed:', error);

    if (error.message === 'RFQ_NOT_FOUND') {
      return res.status(404).send('RFQ not found.');
    }

    if (error.message === 'RFQ_NOT_OPEN') {
      return res.status(400).send('This RFQ has already been awarded or closed.');
    }

    if (error.message === 'QUOTATION_NOT_FOUND') {
      return res.status(404).send('Selected quotation not found.');
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).send('This RFQ has already been awarded.');
    }

    return res.status(500).send(
      'Failed to award supplier. Check server terminal.',
    );
  }
});

module.exports = router;