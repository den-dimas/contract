const { PRICE_WEIGHT, RATING_WEIGHT, LEAD_WEIGHT, quoteTotals } = require('./bidding');
const { PREFER_MIN_SCORE, AVOID_MAX_SCORE } = require('./scorecard');
const { INVITE_DAYS } = require('./invite');
const { toPercent } = require('./num');

const SAMPLE_QUOTE = {
  item: 'Ready-mix concrete C30',
  unit: 'm3',
  quantity: 500,
  unitPrice: 2700,
  deliveryFee: 12000,
  taxRate: 0.05,
};

/**
 * Builds the numbers shown on the public landing page from the same rules the app uses.
 * @returns {{weights: Array<{label: string, pct: number}>, sample: object, inviteDays: number,
 *   preferMin: number, avoidMax: number}}
 */
function buildHomeFacts() {
  const { quantity, unitPrice, deliveryFee, taxRate } = SAMPLE_QUOTE;
  return {
    weights: [
      { label: 'Price', pct: toPercent(PRICE_WEIGHT) },
      { label: 'Past rating', pct: toPercent(RATING_WEIGHT) },
      { label: 'Lead time', pct: toPercent(LEAD_WEIGHT) },
    ],
    sample: {
      ...SAMPLE_QUOTE,
      taxPct: toPercent(taxRate),
      ...quoteTotals([{ quantity, unitPrice }], deliveryFee, taxRate),
    },
    inviteDays: INVITE_DAYS,
    preferMin: PREFER_MIN_SCORE,
    avoidMax: AVOID_MAX_SCORE,
  };
}

module.exports = { buildHomeFacts };
