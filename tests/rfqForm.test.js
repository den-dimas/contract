const test = require('node:test');
const assert = require('node:assert/strict');
const { parseRfqForm, parseQuoteForm } = require('../src/lib/rfqForm');

const NOW = new Date(2026, 0, 10, 12, 0);
const valid = {
  project_id: '1',
  title: 'Site materials',
  due_at: '2026-01-15T10:00',
  needed_by: '2026-01-20',
  item_material: ['5', '6'],
  qty_5: '10',
  qty_6: '2.5',
  extra_material: '9',
  extra_qty: '1',
  supplier_id: ['3', '4'],
};

test('parseRfqForm accepts a full form', () => {
  const { values, error } = parseRfqForm(valid, NOW);
  assert.equal(error, null);
  assert.equal(values.items.length, 3);
  assert.deepEqual(values.supplierIds, [3, 4]);
});

test('parseRfqForm rejects bad input', () => {
  const run = (patch) => parseRfqForm({ ...valid, ...patch }, NOW).error;
  assert.match(run({ title: ' ' }), /title/);
  assert.match(run({ due_at: '2026-01-01T10:00' }), /future/);
  assert.match(run({ needed_by: '2026-01-12' }), /before the due date/);
  assert.match(run({ item_material: [], extra_material: [], extra_qty: [] }), /at least one material/i);
  assert.match(run({ qty_5: '0' }), /quantity/);
  assert.match(run({ extra_material: '5' }), /only once/);
  assert.match(run({ supplier_id: [] }), /at least one supplier/);
});

test('parseQuoteForm needs every price and a whole lead time', () => {
  const body = {
    supplier_id: '3', price_1: '10', price_2: '5.5', delivery_fee: '20', lead_time_days: '4', valid_until: '2026-02-01',
  };
  assert.equal(parseQuoteForm(body, [1, 2], '2026-01-10').error, null);
  assert.match(parseQuoteForm({ ...body, price_2: '' }, [1, 2], '2026-01-10').error, /price/);
  assert.match(parseQuoteForm({ ...body, lead_time_days: '1.5' }, [1, 2], '2026-01-10').error, /Lead time/);
  assert.match(parseQuoteForm({ ...body, valid_until: '2026-01-01' }, [1, 2], '2026-01-10').error, /past/);
});
