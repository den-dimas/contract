const rfqData = require('./rfqData');
const { buildBidTab } = require('./bidTab');
const { describeDue, parseDateTime, formatDate } = require('./rfqTime');
const { RFQ_STATUS_TAGS } = require('./rfqView');
const {
  RFQ_STATUS, QUOTE_STATUS, INVITE_STATUS,
} = require('./status');

const INVITE_TAGS = {
  [INVITE_STATUS.INVITED]: 'tag-off',
  [INVITE_STATUS.VIEWED]: 'tag-info',
  [INVITE_STATUS.QUOTED]: 'tag-ok',
  [INVITE_STATUS.DECLINED]: 'tag-bad',
};
const LIVE_QUOTE = [QUOTE_STATUS.SUBMITTED, QUOTE_STATUS.AWARDED, QUOTE_STATUS.LOST];

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function buildSteps(rfq, invites, quoteCnt) {
  const isOpen = rfq.status === RFQ_STATUS.OPEN;
  const last = rfq.status === RFQ_STATUS.CANCELLED
    ? { title: 'Cancelled', note: 'No supplier was chosen', state: 'is-done' }
    : {
      title: 'Awarded',
      note: rfq.status === RFQ_STATUS.AWARDED ? 'A winner was chosen' : 'Choose the winning quote',
      state: rfq.status === RFQ_STATUS.AWARDED ? 'is-done' : '',
    };
  return [
    { title: 'Created', note: `${rfq.created_day} by ${rfq.created_by}`, state: 'is-done' },
    { title: 'Suppliers invited', note: plural(invites.length, 'supplier'), state: 'is-done' },
    {
      title: 'Quotes in',
      note: `${quoteCnt} of ${invites.length}`,
      state: quoteCnt > 0 ? 'is-done' : (isOpen ? 'is-current' : ''),
    },
    last,
  ];
}

/**
 * Builds everything the RFQ page shows.
 * @param {object} rfq Row from findRfq.
 * @param {Date} now
 * @returns {Promise<object>}
 */
async function loadDetail(rfq, now) {
  const isOpen = rfq.status === RFQ_STATUS.OPEN;
  const [items, invites, { quotes, prices }] = await Promise.all([
    rfqData.listItems(rfq.id),
    rfqData.listInvites(rfq.id),
    rfqData.listQuotes(rfq.id),
  ]);
  const itemsView = items.map((item) => ({ ...item, quantity: Number(item.quantity) }));
  const tab = buildBidTab({
    items: itemsView,
    quotes,
    prices,
    taxRate: Number(rfq.tax_rate),
    neededBy: rfq.needed_by,
    today: formatDate(now),
  });
  const quoteCnt = quotes.filter((quote) => LIVE_QUOTE.includes(quote.status)).length;
  const invitedIds = invites.map((invite) => invite.supplier_id);
  const addable = isOpen
    ? await rfqData.listCandidates({
      orgId: rfq.org_id,
      materialIds: items.map((item) => item.material_id),
      skipIds: invitedIds,
      mustCarry: false,
    })
    : [];
  const orders = rfq.status === RFQ_STATUS.AWARDED ? await rfqData.listAwardOrders(rfq.awarded_quote_id) : [];
  return {
    title: rfq.title,
    rfq: {
      ...rfq,
      isOpen,
      statusTag: RFQ_STATUS_TAGS[rfq.status],
      due: describeDue(parseDateTime(rfq.due_text), now, isOpen),
      dueInput: rfq.due_text.slice(0, 'YYYY-MM-DD HH:mm'.length).replace(' ', 'T'),
    },
    steps: buildSteps(rfq, invites, quoteCnt),
    items: itemsView,
    invites: invites.map((invite) => ({ ...invite, tagClass: INVITE_TAGS[invite.status] })),
    tab,
    addable,
    orders,
    canAward: isOpen && tab.columns.some((column) => column.status === QUOTE_STATUS.SUBMITTED),
  };
}

module.exports = { loadDetail };
