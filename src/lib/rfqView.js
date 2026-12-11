const { RFQ_STATUS, QUOTE_STATUS, INVITE_STATUS } = require('./status');

const TAB_NEEDS = 'needs';
const TAB_QUOTED = 'quoted';
const TAB_CLOSED = 'closed';
const TABS = [TAB_NEEDS, TAB_QUOTED, TAB_CLOSED];
const RFQ_STATUS_TAGS = {
  [RFQ_STATUS.OPEN]: 'tag-info',
  [RFQ_STATUS.AWARDED]: 'tag-ok',
  [RFQ_STATUS.CANCELLED]: 'tag-off',
};

/**
 * Says which inbox tab an invite belongs to.
 * @param {{rfq_status: string, invite_status: string, is_overdue: boolean|number}} row
 * @returns {string}
 */
function tabOf(row) {
  if (row.rfq_status !== RFQ_STATUS.OPEN || row.invite_status === INVITE_STATUS.DECLINED) return TAB_CLOSED;
  if (row.invite_status === INVITE_STATUS.QUOTED) return TAB_QUOTED;
  return row.is_overdue ? TAB_CLOSED : TAB_NEEDS;
}

/**
 * Says how the RFQ ended for this supplier.
 * @param {string} rfqStatus
 * @param {string|null} quoteStatus
 * @returns {'won'|'lost'|'cancelled'|null}
 */
function outcomeOf(rfqStatus, quoteStatus) {
  if (rfqStatus === RFQ_STATUS.CANCELLED) return 'cancelled';
  if (rfqStatus !== RFQ_STATUS.AWARDED) return null;
  return quoteStatus === QUOTE_STATUS.AWARDED ? 'won' : 'lost';
}

module.exports = {
  TABS, TAB_NEEDS, TAB_QUOTED, TAB_CLOSED, RFQ_STATUS_TAGS, tabOf, outcomeOf,
};
