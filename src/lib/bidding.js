const { NEUTRAL_RATING, MAX_RATING } = require('./ranking');
const { addDays } = require('./rfqTime');
const { roundMoney, toPercent } = require('./num');

const PRICE_WEIGHT = 0.6;
const RATING_WEIGHT = 0.25;
const LEAD_WEIGHT = 0.15;
const FLAG_PENALTY = 0.2;
const GOOD_RATING = 4;
const SCORE_DIGITS = 4;
const PERCENT_DIGITS = 1;

/**
 * Works out the money of one quote.
 * @param {Array<{quantity: number, unitPrice: number}>} lines
 * @param {number} deliveryFee
 * @param {number} taxRate Fraction, for example 0.05.
 * @returns {{subtotal: number, delivery: number, tax: number, total: number}}
 */
function quoteTotals(lines, deliveryFee, taxRate) {
  const subtotal = roundMoney(lines.reduce((sum, line) => sum + roundMoney(line.quantity * line.unitPrice), 0));
  const delivery = roundMoney(deliveryFee);
  const total = roundMoney((subtotal + delivery) * (1 + taxRate));
  return { subtotal, delivery, tax: roundMoney(total - subtotal - delivery), total };
}

/**
 * Splits the quote total over its lines, so each order gets its own total.
 * The delivery fee is shared by line value. The last line takes the rounding rest.
 * @param {Array<{quantity: number, unitPrice: number}>} lines
 * @param {number} deliveryFee
 * @param {number} taxRate
 * @returns {number[]} One total per line. They add up to the quote total.
 */
function splitOrderTotals(lines, deliveryFee, taxRate) {
  const values = lines.map((line) => roundMoney(line.quantity * line.unitPrice));
  const subtotal = values.reduce((sum, value) => sum + value, 0);
  const { total } = quoteTotals(lines, deliveryFee, taxRate);
  const shares = values.map((value) => (subtotal > 0 ? value / subtotal : 1 / lines.length));
  const parts = shares.map((share, idx) => roundMoney((values[idx] + deliveryFee * share) * (1 + taxRate)));
  const lastIdx = parts.length - 1;
  const others = parts.slice(0, lastIdx).reduce((sum, part) => sum + part, 0);
  parts[lastIdx] = roundMoney(total - others);
  return parts;
}

/**
 * Checks a quote against the needed-by date and its own valid-until date.
 * @param {{leadTimeDays: number, validUntil: string|null}} quote
 * @param {string|null} neededBy YYYY-MM-DD
 * @param {string} today YYYY-MM-DD
 * @returns {{arrival: string, isLate: boolean, isExpired: boolean}}
 */
function quoteFlags(quote, neededBy, today) {
  const arrival = addDays(today, quote.leadTimeDays);
  return {
    arrival,
    isLate: Boolean(neededBy) && arrival > neededBy,
    isExpired: Boolean(quote.validUntil) && quote.validUntil < today,
  };
}

const joinWords = (words) => (
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
);

function explain(quote, ctx) {
  const words = [quote.total === ctx.cheapest ? 'Lowest total' : 'Best overall score'];
  if (quote.leadTimeDays === ctx.fastest && ctx.count > 1) words.push('fastest delivery');
  if (quote.avgScore !== null && quote.avgScore >= GOOD_RATING) words.push('good rating');
  if (ctx.hasNeededBy && !quote.isLate) words.push('on time');
  const text = joinWords(words);
  return quote.isLate || quote.isExpired ? `${text}, but check the late or expired warning` : text;
}

/**
 * Scores quotes with price 60 percent, rating 25 percent and lead time 15 percent.
 * A late or expired quote loses points. Quotes without a rating count as neutral.
 * @param {Array<{id: number, total: number, avgScore: number|null, leadTimeDays: number, isLate: boolean, isExpired: boolean}>} quotes
 * @param {boolean} hasNeededBy
 * @returns {Array<object>} The quotes with score, isRecommended and reason.
 */
function scoreQuotes(quotes, hasNeededBy) {
  if (quotes.length === 0) return [];
  const cheapest = Math.min(...quotes.map((quote) => quote.total));
  const fastest = Math.min(...quotes.map((quote) => quote.leadTimeDays));
  const scored = quotes.map((quote) => {
    const priceRatio = quote.total > 0 ? cheapest / quote.total : 1;
    const leadRatio = quote.leadTimeDays > 0 ? fastest / quote.leadTimeDays : 1;
    const rating = (quote.avgScore ?? NEUTRAL_RATING) / MAX_RATING;
    const penalty = FLAG_PENALTY * (Number(quote.isLate) + Number(quote.isExpired));
    const raw = PRICE_WEIGHT * priceRatio + RATING_WEIGHT * rating + LEAD_WEIGHT * leadRatio - penalty;
    return { ...quote, score: Number(raw.toFixed(SCORE_DIGITS)) };
  });
  const topScore = Math.max(...scored.map((quote) => quote.score));
  const topIdx = scored.findIndex((quote) => quote.score === topScore);
  const ctx = { cheapest, fastest, hasNeededBy, count: quotes.length };
  return scored.map((quote, idx) => (
    idx === topIdx
      ? { ...quote, isRecommended: true, reason: explain(quote, ctx) }
      : { ...quote, isRecommended: false, reason: '' }
  ));
}

/**
 * Compares the highest total with the total that is paid, which is the lowest unless one is given.
 * @param {number[]} totals
 * @param {number} [paid] Total of the accepted quote.
 * @returns {{amount: number, percent: number}|null} Null with fewer than two totals.
 */
function savingsVsHighest(totals, paid = Math.min(...totals)) {
  if (totals.length < 2) return null;
  const highest = Math.max(...totals);
  const amount = roundMoney(highest - paid);
  const percent = highest > 0 ? toPercent(amount / highest, PERCENT_DIGITS) : 0;
  return { amount, percent };
}

module.exports = {
  PRICE_WEIGHT,
  RATING_WEIGHT,
  LEAD_WEIGHT,
  quoteTotals,
  splitOrderTotals,
  quoteFlags,
  scoreQuotes,
  savingsVsHighest,
};
