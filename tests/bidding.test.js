const test = require('node:test');
const assert = require('node:assert/strict');
const {
  quoteTotals, splitOrderTotals, quoteFlags, scoreQuotes, savingsVsHighest,
} = require('../src/lib/bidding');

const lines = [
  { quantity: 10, unitPrice: 33.33 },
  { quantity: 3, unitPrice: 100 },
  { quantity: 7, unitPrice: 12.5 },
];

test('quoteTotals adds delivery and tax on the subtotal', () => {
  const totals = quoteTotals([{ quantity: 2, unitPrice: 100 }], 50, 0.05);
  assert.deepEqual(totals, {
    subtotal: 200, delivery: 50, tax: 12.5, total: 262.5,
  });
});

test('splitOrderTotals adds up to the quote total', () => {
  for (const fee of [0, 33.33, 100, 77.77]) {
    const parts = splitOrderTotals(lines, fee, 0.07);
    const sum = Math.round(parts.reduce((acc, part) => acc + part, 0) * 100) / 100;
    assert.equal(sum, quoteTotals(lines, fee, 0.07).total);
    assert.equal(parts.length, lines.length);
  }
});

test('splitOrderTotals shares delivery by line value', () => {
  const parts = splitOrderTotals([{ quantity: 1, unitPrice: 100 }, { quantity: 1, unitPrice: 300 }], 40, 0);
  assert.deepEqual(parts, [110, 330]);
});

test('splitOrderTotals handles free lines', () => {
  const parts = splitOrderTotals([{ quantity: 1, unitPrice: 0 }, { quantity: 1, unitPrice: 0 }], 10, 0);
  assert.deepEqual(parts, [5, 5]);
});

test('quoteFlags marks late and expired quotes', () => {
  const flags = quoteFlags({ leadTimeDays: 5, validUntil: '2026-01-01' }, '2026-01-10', '2026-01-08');
  assert.deepEqual(flags, { arrival: '2026-01-13', isLate: true, isExpired: true });
  const fine = quoteFlags({ leadTimeDays: 1, validUntil: null }, null, '2026-01-08');
  assert.equal(fine.isLate, false);
  assert.equal(fine.isExpired, false);
});

const quote = (id, total, avgScore, leadTimeDays, extra = {}) => ({
  id, total, avgScore, leadTimeDays, isLate: false, isExpired: false, ...extra,
});

test('scoreQuotes recommends the lowest total when all else is equal', () => {
  const scored = scoreQuotes([quote(1, 100, 4, 3), quote(2, 120, 4, 3)], true);
  assert.equal(scored.find((entry) => entry.isRecommended).id, 1);
  assert.match(scored[0].reason, /Lowest total/);
});

test('scoreQuotes uses a neutral rating for unrated suppliers', () => {
  const [only] = scoreQuotes([quote(1, 100, null, 3)], false);
  assert.equal(only.score, Number((0.6 + 0.25 * (3 / 5) + 0.15).toFixed(4)));
});

test('scoreQuotes penalizes a late quote so a pricier on-time quote can win', () => {
  const scored = scoreQuotes([quote(1, 100, 3, 3, { isLate: true }), quote(2, 105, 3, 3)], true);
  assert.equal(scored.find((entry) => entry.isRecommended).id, 2);
});

test('scoreQuotes returns nothing for no quotes', () => {
  assert.deepEqual(scoreQuotes([], false), []);
});

test('savingsVsHighest compares extremes', () => {
  assert.deepEqual(savingsVsHighest([100, 150, 200]), { amount: 100, percent: 50 });
  assert.equal(savingsVsHighest([100]), null);
  assert.deepEqual(savingsVsHighest([100, 150, 200], 150), { amount: 50, percent: 25 });
});
