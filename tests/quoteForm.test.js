const test = require('node:test');
const assert = require('node:assert/strict');
const { readQuoteForm } = require('../src/lib/quoteForm');

const ITEMS = [{ id: 1 }, { id: 2 }];
const TODAY = '2026-12-13';
const good = () => ({
  price_1: '10', price_2: '2.5', deliveryFee: '100', leadTimeDays: '5', validUntil: '2026-12-31', note: ' hi ',
});

test('readQuoteForm accepts a valid form', () => {
  const { form, error } = readQuoteForm(good(), ITEMS, TODAY);
  assert.equal(error, null);
  assert.deepEqual(form.lines, [
    { rfq_item_id: 1, unit_price: 10 },
    { rfq_item_id: 2, unit_price: 2.5 },
  ]);
  assert.equal(form.delivery_fee, 100);
  assert.equal(form.lead_time_days, 5);
  assert.equal(form.valid_until, '2026-12-31');
  assert.equal(form.note, 'hi');
});

test('readQuoteForm treats blank fee as zero and blank date as none', () => {
  const { form, error } = readQuoteForm({ ...good(), deliveryFee: '', validUntil: '', note: '' }, ITEMS, TODAY);
  assert.equal(error, null);
  assert.equal(form.delivery_fee, 0);
  assert.equal(form.valid_until, null);
  assert.equal(form.note, null);
});

test('readQuoteForm rejects missing or bad prices', () => {
  assert.ok(readQuoteForm({ ...good(), price_2: '' }, ITEMS, TODAY).error);
  assert.ok(readQuoteForm({ ...good(), price_1: '-3' }, ITEMS, TODAY).error);
  assert.ok(readQuoteForm({ ...good(), price_1: 'abc' }, ITEMS, TODAY).error);
});

test('readQuoteForm rejects bad lead time, fee, date and long note', () => {
  assert.ok(readQuoteForm({ ...good(), leadTimeDays: '1.5' }, ITEMS, TODAY).error);
  assert.ok(readQuoteForm({ ...good(), leadTimeDays: '366' }, ITEMS, TODAY).error);
  assert.ok(readQuoteForm({ ...good(), leadTimeDays: '' }, ITEMS, TODAY).error);
  assert.ok(readQuoteForm({ ...good(), deliveryFee: '-1' }, ITEMS, TODAY).error);
  assert.ok(readQuoteForm({ ...good(), validUntil: '2026-12-12' }, ITEMS, TODAY).error);
  assert.ok(readQuoteForm({ ...good(), validUntil: '2026-02-30' }, ITEMS, TODAY).error);
  assert.ok(readQuoteForm({ ...good(), note: 'x'.repeat(501) }, ITEMS, TODAY).error);
});

test('readQuoteForm keeps raw text on error', () => {
  const { form } = readQuoteForm({ ...good(), price_2: 'abc' }, ITEMS, TODAY);
  assert.equal(form.lines[1].unit_price, 'abc');
});
