const test = require('node:test');
const assert = require('node:assert/strict');
const { readShelfForm } = require('../src/lib/shelfForm');
const { readProfileForm } = require('../src/lib/profileForm');

const good = () => ({
  unitPrice: '100', capacity: '50', deliveryRateKm: '2', leadTimeDays: '3', minOrderQty: '', note: ' ok ',
});

test('readShelfForm accepts valid input and defaults min order', () => {
  const { form, error } = readShelfForm(good());
  assert.equal(error, null);
  assert.equal(form.unit_price, 100);
  assert.equal(form.min_order_qty, 0);
  assert.equal(form.note, 'ok');
});

test('readShelfForm rejects bad numbers and lead time', () => {
  assert.ok(readShelfForm({ ...good(), unitPrice: '' }).error);
  assert.ok(readShelfForm({ ...good(), capacity: '-1' }).error);
  assert.ok(readShelfForm({ ...good(), deliveryRateKm: 'x' }).error);
  assert.ok(readShelfForm({ ...good(), leadTimeDays: '366' }).error);
  assert.ok(readShelfForm({ ...good(), leadTimeDays: '2.5' }).error);
  assert.ok(readShelfForm({ ...good(), note: 'x'.repeat(201) }).error);
});

test('readProfileForm turns blanks into null and checks email and length', () => {
  const { form, error } = readProfileForm({ phone: ' 02-123 ', email: 'a@b.co' });
  assert.equal(error, null);
  assert.equal(form.phone, '02-123');
  assert.equal(form.address, null);
  assert.ok(readProfileForm({ email: 'nope' }).error);
  assert.ok(readProfileForm({ phone: 'x'.repeat(41) }).error);
});
