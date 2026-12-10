const {
  quoteTotals, quoteFlags, scoreQuotes, savingsVsHighest,
} = require('./bidding');
const { roundMoney } = require('./num');
const { QUOTE_STATUS } = require('./status');

/**
 * Builds the bid comparison: one column per quote and one row per item.
 * Withdrawn quotes stay as empty columns and do not count in scores or savings.
 * @param {object} input
 * @param {Array<{id: number, material: string, unit: string, quantity: number}>} input.items
 * @param {Array<object>} input.quotes Quotes with supplier details.
 * @param {Map<string, number>} input.prices Unit price by "quoteId:itemId".
 * @param {number} input.taxRate
 * @param {string|null} input.neededBy
 * @param {string} input.today
 * @returns {{columns: object[], rows: object[], savings: object|null, hasQuotes: boolean}}
 */
function buildBidTab({
  items, quotes, prices, taxRate, neededBy, today,
}) {
  const priceOf = (quote, item) => prices.get(`${quote.id}:${item.id}`) ?? null;
  const active = quotes.filter((quote) => quote.status !== QUOTE_STATUS.WITHDRAWN);
  const scored = scoreQuotes(active.map((quote) => {
    const lines = items.map((item) => ({ quantity: item.quantity, unitPrice: priceOf(quote, item) ?? 0 }));
    const flags = quoteFlags({ leadTimeDays: quote.leadTimeDays, validUntil: quote.validUntil }, neededBy, today);
    const totals = quoteTotals(lines, quote.deliveryFee, taxRate);
    return {
      id: quote.id,
      total: totals.total,
      totals,
      avgScore: quote.avgScore,
      leadTimeDays: quote.leadTimeDays,
      ...flags,
    };
  }), Boolean(neededBy));
  const scoreById = new Map(scored.map((entry) => [entry.id, entry]));
  const awardedQuoteId = quotes.find((quote) => quote.status === QUOTE_STATUS.AWARDED)?.id;

  const columns = quotes.map((quote) => {
    const entry = scoreById.get(quote.id);
    return {
      ...quote,
      isWithdrawn: quote.status === QUOTE_STATUS.WITHDRAWN,
      isAwarded: quote.status === QUOTE_STATUS.AWARDED,
      isLost: quote.status === QUOTE_STATUS.LOST,
      totals: entry?.totals ?? null,
      arrival: entry?.arrival ?? null,
      isLate: entry?.isLate ?? false,
      isExpired: entry?.isExpired ?? false,
      score: entry?.score ?? null,
      isRecommended: entry?.isRecommended ?? false,
      reason: entry?.reason ?? '',
    };
  });

  const rows = items.map((item) => {
    const offered = active.map((quote) => priceOf(quote, item)).filter((price) => price !== null);
    const lowest = Math.min(...offered);
    return {
      item,
      cells: columns.map((column) => {
        const unitPrice = column.isWithdrawn ? null : priceOf(column, item);
        return {
          hasPrice: unitPrice !== null,
          unitPrice,
          lineTotal: unitPrice === null ? null : roundMoney(unitPrice * item.quantity),
          isBest: unitPrice !== null && unitPrice === lowest && offered.length > 1,
        };
      }),
    };
  });

  return {
    columns,
    rows,
    savings: savingsVsHighest(scored.map((entry) => entry.total), scoreById.get(awardedQuoteId)?.total),
    hasQuotes: quotes.length > 0,
  };
}

/**
 * Flattens the bid comparison into rows for a CSV file.
 * @param {{columns: object[], rows: object[]}} tab
 * @returns {Array<Array<*>>}
 */
function bidTabRows(tab) {
  const live = (value) => (value === null || value === undefined ? '' : value);
  const header = ['Item', 'Unit', 'Quantity'];
  tab.columns.forEach((column) => header.push(`${column.name} unit price`, `${column.name} line total`));
  const itemRows = tab.rows.map((row) => [
    row.item.material,
    row.item.unit,
    row.item.quantity,
    ...row.cells.flatMap((cell) => [live(cell.unitPrice), live(cell.lineTotal)]),
  ]);
  const footer = (label, pick) => [label, '', '', ...tab.columns.flatMap((column) => [
    column.isWithdrawn ? QUOTE_STATUS.WITHDRAWN : live(pick(column)),
    '',
  ])];
  return [
    header,
    ...itemRows,
    footer('Materials subtotal', (column) => column.totals?.subtotal),
    footer('Delivery fee', (column) => column.totals?.delivery),
    footer('Tax', (column) => column.totals?.tax),
    footer('Total landed cost', (column) => column.totals?.total),
    footer('Lead time days', (column) => column.leadTimeDays),
    footer('Arrival date', (column) => column.arrival),
    footer('Valid until', (column) => column.validUntil),
    footer('Qualification', (column) => column.qualification),
    footer('Average rating', (column) => column.avgScore),
    footer('Score', (column) => column.score),
    footer('Status', (column) => column.status),
  ];
}

module.exports = { buildBidTab, bidTabRows };
