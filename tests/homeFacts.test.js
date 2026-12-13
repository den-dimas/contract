const test = require('node:test');
const assert = require('node:assert/strict');
const { buildHomeFacts } = require('../src/lib/homeFacts');

test('buildHomeFacts gives score weights that add up to 100 percent', () => {
  const { weights } = buildHomeFacts();
  assert.deepEqual(weights.map((weight) => weight.label), ['Price', 'Past rating', 'Lead time']);
  assert.equal(weights.reduce((sum, weight) => sum + weight.pct, 0), 100);
});

test('buildHomeFacts works out the sample landed cost with delivery and tax', () => {
  const { sample } = buildHomeFacts();
  assert.equal(sample.subtotal, 1350000);
  assert.equal(sample.delivery, 12000);
  assert.equal(sample.tax, 68100);
  assert.equal(sample.total, 1430100);
  assert.equal(sample.taxPct, 5);
});

test('buildHomeFacts uses the invite and verdict rules of the app', () => {
  const facts = buildHomeFacts();
  assert.equal(facts.inviteDays, 7);
  assert.ok(facts.preferMin > facts.avoidMax);
});
