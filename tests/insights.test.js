const test = require('node:test');
const assert = require('node:assert/strict');
const {
  toBars, totalQuotes, sumSavings, buildSparkline,
} = require('../src/lib/insights');
const { quoteTotals } = require('../src/lib/bidding');

test('toBars scales to the largest value', () => {
  const bars = toBars([{ label: 'A', value: '200' }, { label: 'B', value: 50 }]);
  assert.deepEqual(bars.map((bar) => bar.pct), [100, 25]);
  assert.deepEqual(toBars([]), []);
  assert.equal(toBars([{ label: 'A', value: 0 }])[0].pct, 0);
});

test('sumSavings is highest bid minus awarded bid for each RFQ', () => {
  const rows = [
    { rfq_id: 1, quote_id: 10, awarded_quote_id: 10, total: 100 },
    { rfq_id: 1, quote_id: 11, awarded_quote_id: 10, total: 150 },
    { rfq_id: 2, quote_id: 20, awarded_quote_id: 21, total: 300 },
    { rfq_id: 2, quote_id: 21, awarded_quote_id: 21, total: 280 },
  ];
  assert.equal(sumSavings(rows), 70);
  assert.equal(sumSavings([]), 0);
});

test('totalQuotes uses the bid comparison totals with tax', () => {
  const row = {
    quote_id: 1, rfq_id: 1, awarded_quote_id: 1, delivery_fee: 50, tax_rate: 0.05,
  };
  const rows = [
    { ...row, quantity: 2, unit_price: 100 },
    { ...row, quote_id: 2, quantity: null, unit_price: null },
  ];
  const [full, empty] = totalQuotes(rows);
  assert.equal(full.total, quoteTotals([{ quantity: 2, unitPrice: 100 }], 50, 0.05).total);
  assert.equal(full.total, 262.5);
  assert.equal(empty.total, 52.5);
});

test('buildSparkline needs two points and reports change', () => {
  assert.equal(buildSparkline([5]), null);
  const line = buildSparkline([10, 15, 20]);
  assert.equal(line.min, 10);
  assert.equal(line.last, 20);
  assert.equal(line.changePct, 100);
  assert.equal(line.points.split(' ').length, 3);
  assert.ok(buildSparkline([7, 7]).points);
});
