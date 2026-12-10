const test = require('node:test');
const assert = require('node:assert/strict');
const {
  roundMoney, toPercent, toFraction, toNumber, toRating,
} = require('../src/lib/num');

test('roundMoney rounds to cents', () => {
  assert.equal(roundMoney(1.005), 1.01);
  assert.equal(roundMoney(10.1 * 3 + 2.5 * 4), 40.3);
});

test('toPercent and toFraction convert both ways', () => {
  assert.equal(toPercent(0.05), 5);
  assert.equal(toPercent('0.0525', 2), 5.25);
  assert.equal(toFraction(5, 4), 0.05);
});

test('toNumber keeps null and undefined as null', () => {
  assert.equal(toNumber(null), null);
  assert.equal(toNumber(undefined), null);
  assert.equal(toNumber('4.5'), 4.5);
});

test('toRating rounds to one decimal and keeps unrated as null', () => {
  assert.equal(toRating('4.2567'), 4.3);
  assert.equal(toRating(null), null);
});
