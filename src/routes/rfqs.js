const express = require('express');
const { withTransaction } = require('../db');
const { parseId } = require('../lib/parse');
const { findProject } = require('../lib/projectAccess');
const { notify, listSupplierUserIds } = require('../lib/notify');
const { parseRfqForm, toIds } = require('../lib/rfqForm');
const {
  formatInput, formatSql, describeDue, parseDateTime,
} = require('../lib/rfqTime');
const { QUAL_PREFERRED, QUALIFICATIONS, AUTO_INVITE_QUALIFICATIONS } = require('../lib/qualification');
const { RFQ_STATUS_TAGS } = require('../lib/rfqView');
const { RFQ_STATUS } = require('../lib/status');
const { loadDetail } = require('../lib/rfqDetail');
const { bidTabRows } = require('../lib/bidTab');
const { toCsv } = require('../lib/bidCsv');
const rfqData = require('../lib/rfqData');

const TAB_ALL = 'all';
const TAB_OPEN = RFQ_STATUS.OPEN;
const TABS = [RFQ_STATUS.OPEN, RFQ_STATUS.AWARDED, RFQ_STATUS.CANCELLED, TAB_ALL];
const DEFAULT_DUE_DAYS = 7;
const DEFAULT_DUE_HOUR = 17;
const DEFAULT_SUGGEST = 'materials';
const NOT_FOUND_MESSAGE = 'This price request does not exist.';
const PROJECT_MISSING_MESSAGE = 'This project does not exist.';
const PICK_MODES = [
  { label: 'Preferred only', quals: [QUAL_PREFERRED] },
  { label: 'Preferred + qualified', quals: AUTO_INVITE_QUALIFICATIONS },
  { label: 'All', quals: QUALIFICATIONS },
  { label: 'None', quals: [] },
].map((mode) => ({ label: mode.label, quals: mode.quals.join(' ') }));

const router = express.Router();

function defaultDue(now) {
  const due = new Date(now.getFullYear(), now.getMonth(), now.getDate() + DEFAULT_DUE_DAYS, DEFAULT_DUE_HOUR);
  return formatInput(due);
}

async function buildSupplierTable({
  orgId, materialIds, checkedIds, shownIds,
}) {
  const [candidates, blockedCnt] = await Promise.all([
    rfqData.listCandidates({ orgId, materialIds }),
    rfqData.countBlocked(orgId, materialIds),
  ]);
  const suppliers = candidates.map((supplier) => {
    const isAuto = AUTO_INVITE_QUALIFICATIONS.includes(supplier.qualification);
    const isNew = !shownIds || !shownIds.has(supplier.id);
    const isChecked = checkedIds === null ? isAuto : checkedIds.has(supplier.id) || (isNew && isAuto);
    return { ...supplier, isChecked };
  });
  return {
    suppliers, blockedCnt, materialCnt: materialIds.length, pickModes: PICK_MODES,
  };
}

async function buildFormView({ orgId, projectId, values, now }) {
  const [projects, materialGroups] = await Promise.all([rfqData.listProjects(orgId), rfqData.listMaterialGroups()]);
  const project = projectId ? await findProject(projectId, orgId) : null;
  const view = {
    title: 'New RFQ',
    projects: projects.map((row) => ({ ...row, isSelected: project?.id === row.id })),
    project,
    materialGroups,
    form: {
      title: values.title ?? (project ? `${project.name} ${DEFAULT_SUGGEST}` : ''),
      notes: values.notes ?? '',
      due_at: values.dueText || defaultDue(now),
      needed_by: values.neededText ?? '',
    },
  };
  if (!project) return view;

  const requirements = await rfqData.listOpenRequirements(project.id);
  const picked = new Map(values.items.map((item) => [item.materialId, item]));
  const isFresh = values.items.length === 0;
  view.requirements = requirements.map((row) => {
    const item = picked.get(row.material_id);
    return {
      ...row,
      isChecked: isFresh || Boolean(item),
      quantity: item ? item.quantity : Number(row.required_quantity),
    };
  });
  const requirementIds = new Set(requirements.map((row) => row.material_id));
  const names = new Map(materialGroups.flatMap((group) => group.materials).map((row) => [row.id, row.standard_name]));
  view.extras = values.items
    .filter((item) => !requirementIds.has(item.materialId))
    .map((item) => ({ ...item, name: names.get(item.materialId) ?? 'Unknown material' }));
  const materialIds = [
    ...view.requirements.filter((row) => row.isChecked).map((row) => row.material_id),
    ...view.extras.map((item) => item.materialId),
  ];
  const checkedIds = values.supplierIds ? new Set(values.supplierIds) : null;
  Object.assign(view, await buildSupplierTable({ orgId, materialIds, checkedIds, shownIds: null }));
  return view;
}

const emptyValues = { items: [], supplierIds: null };

router.get('/', async (req, res) => {
  const tab = TABS.includes(req.query.tab) ? req.query.tab : TAB_OPEN;
  const now = new Date();
  const rows = await rfqData.listRfqs(req.user.org_id, tab === TAB_ALL ? null : tab);
  const rfqs = rows.map((row) => {
    const isOpen = row.status === RFQ_STATUS.OPEN;
    return { ...row, statusTag: RFQ_STATUS_TAGS[row.status], due: describeDue(parseDateTime(row.due_text), now, isOpen) };
  });
  res.page('rfqs/list', {
    title: 'RFQs',
    rfqs,
    tab,
    tabs: TABS.map((key) => ({ key, isActive: key === tab })),
  });
});

router.get('/new', async (req, res) => {
  const view = await buildFormView({
    orgId: req.user.org_id,
    projectId: parseId(req.query.project),
    values: emptyValues,
    now: new Date(),
  });
  res.page('rfqs/form', view);
});

router.get('/new/suppliers', async (req, res) => {
  const project = await findProject(parseId(req.query.project_id), req.user.org_id);
  if (!project) return res.notFound(PROJECT_MISSING_MESSAGE);
  const materialIds = [...new Set([...toIds(req.query.item_material), ...toIds(req.query.extra_material)])];
  const table = await buildSupplierTable({
    orgId: req.user.org_id,
    materialIds,
    checkedIds: new Set(toIds(req.query.supplier_id)),
    shownIds: new Set(toIds(req.query.shown)),
  });
  res.render('partials/rfqSuppliers', { layout: false, ...table });
});

router.get('/new/extra-row', async (req, res) => {
  const materialGroups = await rfqData.listMaterialGroups();
  res.render('partials/rfqExtraRow', { layout: false, materialGroups });
});

async function findRefsError(values, project, orgId) {
  if (!project) return PROJECT_MISSING_MESSAGE;
  const materialIds = values.items.map((item) => item.materialId);
  const existing = await rfqData.listExistingMaterialIds(materialIds);
  if (existing.length !== materialIds.length) return 'One of the materials does not exist.';
  const ordered = await rfqData.listOrderedMaterials(project.id, materialIds);
  if (ordered.length > 0) return `${ordered.join(', ')} already has an order in this project.`;
  const invitable = await rfqData.listInvitableIds(values.supplierIds, orgId);
  return invitable.length === values.supplierIds.length ? null : 'One of the suppliers cannot be invited.';
}

function saveRfq({ user, project, values }) {
  return withTransaction(async (conn) => {
    const [created] = await conn.execute(
      `INSERT INTO rfqs (org_id, project_id, created_by_user_id, title, notes, due_at, needed_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [user.org_id, project.id, user.id, values.title, values.notes || null, formatSql(values.dueAt), values.neededBy],
    );
    const rfqId = created.insertId;
    await conn.query('INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES ?', [
      values.items.map((item) => [rfqId, item.materialId, item.quantity]),
    ]);
    await conn.query('INSERT INTO rfq_invites (rfq_id, supplier_id) VALUES ?', [
      values.supplierIds.map((supplierId) => [rfqId, supplierId]),
    ]);
    const [orgs] = await conn.execute('SELECT company_name FROM organizations WHERE id = ?', [user.org_id]);
    await notify(
      await listSupplierUserIds(values.supplierIds, conn),
      `New RFQ from ${orgs[0].company_name}: ${values.title}`,
      `/portal/rfqs/${rfqId}`,
      conn,
    );
    return rfqId;
  });
}

router.post('/', async (req, res) => {
  const orgId = req.user.org_id;
  const now = new Date();
  const { values, error: formError } = parseRfqForm(req.body ?? {}, now);
  const project = await findProject(values.projectId, orgId);
  const error = formError ?? await findRefsError(values, project, orgId);
  if (error) {
    const view = await buildFormView({ orgId, projectId: values.projectId, values, now });
    return res.status(400).page('rfqs/form', { ...view, error });
  }
  const rfqId = await saveRfq({ user: req.user, project, values });
  res.flash(`RFQ created. ${values.supplierIds.length} supplier(s) invited.`);
  res.redirect(`/rfqs/${rfqId}`);
});

router.get('/:id', async (req, res) => {
  const rfq = await rfqData.findRfq(parseId(req.params.id), req.user.org_id);
  if (!rfq) return res.notFound(NOT_FOUND_MESSAGE);
  res.page('rfqs/show', await loadDetail(rfq, new Date()));
});

router.get('/:id/bids.csv', async (req, res) => {
  const rfq = await rfqData.findRfq(parseId(req.params.id), req.user.org_id);
  if (!rfq) return res.notFound(NOT_FOUND_MESSAGE);
  const detail = await loadDetail(rfq, new Date());
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="rfq-${rfq.id}-bids.csv"`,
  });
  res.send(toCsv(bidTabRows(detail.tab)));
});

router.use('/:id', require('./rfqActions'));

module.exports = router;
