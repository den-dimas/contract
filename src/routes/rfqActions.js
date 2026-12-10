const express = require('express');
const { query } = require('../db');
const { parseId, cleanText } = require('../lib/parse');
const { parseQuoteForm, toIds } = require('../lib/rfqForm');
const { parseDateTime, checkDue, formatDate } = require('../lib/rfqTime');
const { loadDetail } = require('../lib/rfqDetail');
const data = require('../lib/rfqData');
const writes = require('../lib/rfqWrites');

const MAX_REASON = 120;
const NOT_FOUND_MESSAGE = 'This price request does not exist.';
const STATUS_BAD_REQUEST = 400;
const STATUS_CONFLICT = 409;

const router = express.Router({ mergeParams: true });

async function loadRfq(req, res, next) {
  const rfq = await data.findRfq(parseId(req.params.id), req.user.org_id);
  if (!rfq) return res.notFound(NOT_FOUND_MESSAGE);
  req.rfq = rfq;
  next();
}

async function showError(req, res, status, error, extra = {}) {
  const fresh = await data.findRfq(req.rfq.id, req.user.org_id);
  const detail = await loadDetail(fresh, new Date());
  res.status(status).page('rfqs/show', { ...detail, error, ...extra });
}

const goBack = (req, res, message) => {
  res.flash(message);
  res.redirect(`/rfqs/${req.rfq.id}`);
};

router.use(loadRfq);

router.post('/award', async (req, res) => {
  const quoteId = parseId(req.body.quote_id);
  const versionId = parseId(req.body.version_id);
  if (!quoteId || !versionId) return showError(req, res, STATUS_BAD_REQUEST, 'Choose a quote to award.');
  const result = await writes.awardQuote({
    rfqId: req.rfq.id, orgId: req.user.org_id, userId: req.user.id, quoteId, versionId,
  });
  if (result.error) return showError(req, res, STATUS_CONFLICT, result.error);
  goBack(req, res, `Awarded to ${result.winner}. ${result.orderCnt} order(s) created in the project.`);
});

router.post('/cancel', async (req, res) => {
  const reason = cleanText(req.body.reason).slice(0, MAX_REASON);
  const result = await writes.cancelRfq({ rfqId: req.rfq.id, orgId: req.user.org_id, reason });
  if (result.error) return showError(req, res, STATUS_CONFLICT, result.error);
  goBack(req, res, 'RFQ cancelled. The invited suppliers were told.');
});

router.post('/due', async (req, res) => {
  const dueAt = parseDateTime(req.body.due_at);
  const error = checkDue(dueAt, new Date());
  if (error) return showError(req, res, STATUS_BAD_REQUEST, error);
  const result = await writes.changeDue({ rfqId: req.rfq.id, orgId: req.user.org_id, dueAt });
  if (result.error) return showError(req, res, STATUS_CONFLICT, result.error);
  goBack(req, res, 'Due date changed.');
});

router.post('/invites', async (req, res) => {
  const ids = [...new Set(toIds(req.body.supplier_id))];
  const invitable = await data.listInvitableIds(ids, req.user.org_id);
  if (ids.length === 0 || invitable.length !== ids.length) {
    return showError(req, res, STATUS_BAD_REQUEST, 'Pick suppliers from the list.');
  }
  const [org] = await query('SELECT company_name FROM organizations WHERE id = ?', [req.user.org_id]);
  const result = await writes.addInvites({
    rfqId: req.rfq.id, orgId: req.user.org_id, supplierIds: ids, companyName: org.company_name,
  });
  if (result.error) return showError(req, res, STATUS_CONFLICT, result.error);
  goBack(req, res, `${result.added} supplier(s) invited.`);
});

router.post('/manual-quote', async (req, res) => {
  const items = await data.listItems(req.rfq.id);
  const { values, error } = parseQuoteForm(req.body, items.map((item) => item.id), formatDate(new Date()));
  if (error) return showError(req, res, STATUS_BAD_REQUEST, error, { manual: values });
  const result = await writes.saveManualQuote({
    rfqId: req.rfq.id, orgId: req.user.org_id, userId: req.user.id, values,
  });
  if (result.error) return showError(req, res, STATUS_CONFLICT, result.error, { manual: values });
  goBack(req, res, 'Quote saved.');
});

module.exports = router;
