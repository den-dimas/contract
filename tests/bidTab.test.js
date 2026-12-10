const test = require('node:test');
const assert = require('node:assert/strict');
const { buildBidTab, bidTabRows } = require('../src/lib/bidTab');

const items = [{ id: 1, material: 'Cement', unit: 'bag', quantity: 10 }];
const base = {
  deliveryFee: 0, validUntil: null, avgScore: null, qualification: 'qualified', revision: 1,
};
const quotes = [
  { ...base, id: 1, name: 'A', leadTimeDays: 2, status: 'submitted' },
  { ...base, id: 2, name: 'B', leadTimeDays: 2, status: 'submitted' },
  { ...base, id: 3, name: '=Evil', leadTimeDays: 2, status: 'withdrawn' },
];
const prices = new Map([['1:1', 10], ['2:1', 12], ['3:1', 1]]);
const tab = buildBidTab({
  items, quotes, prices, taxRate: 0, neededBy: null, today: '2026-01-01',
});

test('buildBidTab marks the lowest price and ignores withdrawn quotes', () => {
  assert.deepEqual(tab.rows[0].cells.map((cell) => cell.isBest), [true, false, false]);
  assert.equal(tab.rows[0].cells[2].hasPrice, false);
  assert.equal(tab.columns[2].totals, null);
  assert.deepEqual(tab.savings, { amount: 20, percent: 16.7 });
  assert.equal(tab.columns[0].isRecommended, true);
});

test('bidTabRows builds a flat table', () => {
  const rows = bidTabRows(tab);
  assert.equal(rows[0][0], 'Item');
  assert.equal(rows[1][3], 10);
  assert.ok(rows.every((row) => row.length === rows[0].length));
});
