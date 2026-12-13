const { PERCENT, roundMoney } = require('./num');
const { quoteTotals, savingsVsHighest } = require('./bidding');

const SPARK_WIDTH = 320;
const SPARK_HEIGHT = 60;
const SPARK_PAD = 4;
const POINT_DIGITS = 1;

/**
 * Adds a bar width (percent of the largest value) to each row.
 * @param {Array<{label: string, value: number}>} rows
 * @returns {Array<{label: string, value: number, pct: number}>}
 */
function toBars(rows) {
  const top = Math.max(0, ...rows.map((row) => Number(row.value)));
  return rows.map((row) => ({
    label: row.label,
    value: Number(row.value),
    pct: top > 0 ? Math.round((Number(row.value) / top) * PERCENT) : 0,
  }));
}

/**
 * Works out the total of each quote the same way as the bid comparison, with the tax of its project.
 * @param {Array<{quote_id: number, rfq_id: number, awarded_quote_id: number, delivery_fee: number, tax_rate: number, quantity: number|null, unit_price: number|null}>} rows One row per quote line. Quotes with no line have null quantity and price.
 * @returns {Array<{quote_id: number, rfq_id: number, awarded_quote_id: number, total: number}>}
 */
function totalQuotes(rows) {
  const byQuote = Map.groupBy(rows, (row) => row.quote_id);
  return [...byQuote.values()].map((group) => {
    const [first] = group;
    const lines = group
      .filter((row) => row.quantity !== null)
      .map((row) => ({ quantity: Number(row.quantity), unitPrice: Number(row.unit_price) }));
    const { total } = quoteTotals(lines, Number(first.delivery_fee), Number(first.tax_rate));
    return {
      quote_id: first.quote_id, rfq_id: first.rfq_id, awarded_quote_id: first.awarded_quote_id, total,
    };
  });
}

/**
 * Adds up what the contractor saved on awarded RFQs.
 * Saving of one RFQ is the highest bid minus the awarded bid, as shown in the bid comparison.
 * @param {Array<{rfq_id: number, quote_id: number, awarded_quote_id: number, total: number}>} rows Totals of the bids of awarded RFQs.
 * @returns {number}
 */
function sumSavings(rows) {
  const byRfq = Map.groupBy(rows, (row) => row.rfq_id);
  const saved = [...byRfq.values()].map((group) => {
    const won = group.find((row) => row.quote_id === row.awarded_quote_id);
    if (!won) return 0;
    const totals = group.map((row) => row.total);
    return savingsVsHighest(totals, won.total)?.amount ?? 0;
  });
  return roundMoney(saved.reduce((sum, amount) => sum + amount, 0));
}

/**
 * Builds SVG polyline points for a small price chart, oldest value first.
 * @param {number[]} values
 * @returns {{points: string, width: number, height: number, min: number, max: number, first: number, last: number, changePct: number}|null}
 */
function buildSparkline(values) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const innerW = SPARK_WIDTH - SPARK_PAD * 2;
  const innerH = SPARK_HEIGHT - SPARK_PAD * 2;
  const points = values.map((value, idx) => {
    const x = SPARK_PAD + (idx / (values.length - 1)) * innerW;
    const y = SPARK_PAD + innerH - ((value - min) / span) * innerH;
    return `${x.toFixed(POINT_DIGITS)},${y.toFixed(POINT_DIGITS)}`;
  }).join(' ');
  const first = values[0];
  const last = values[values.length - 1];
  return {
    points,
    width: SPARK_WIDTH,
    height: SPARK_HEIGHT,
    min,
    max,
    first,
    last,
    changePct: first > 0 ? Math.round(((last - first) / first) * PERCENT) : 0,
  };
}

module.exports = {
  toBars, totalQuotes, sumSavings, buildSparkline,
};
