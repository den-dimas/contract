const test = require('node:test');
const assert = require('node:assert/strict');
const {
  RFQ_STATUS, QUOTE_STATUS, INVITE_STATUS, sqlList,
} = require('../src/lib/status');

test('sqlList quotes each value', () => {
  assert.equal(sqlList(['a', 'b']), "'a', 'b'");
  assert.equal(sqlList([QUOTE_STATUS.SUBMITTED, QUOTE_STATUS.LOST]), "'submitted', 'lost'");
});

test('status objects keep the database values', () => {
  assert.equal(RFQ_STATUS.OPEN, 'open');
  assert.equal(INVITE_STATUS.DECLINED, 'declined');
});
