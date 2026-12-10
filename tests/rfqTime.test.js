const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseDateTime, parseDay, addDays, checkDue, describeDue, formatSql, formatInput,
} = require('../src/lib/rfqTime');

const NOW = new Date(2026, 0, 10, 12, 0);

test('parseDateTime reads datetime-local text and rejects fake dates', () => {
  assert.equal(formatInput(parseDateTime('2026-02-03T04:05')), '2026-02-03T04:05');
  assert.equal(parseDateTime('2026-02-30T04:05'), null);
  assert.equal(parseDateTime('nope'), null);
  assert.equal(formatSql(parseDateTime('2026-02-03 04:05:59')), '2026-02-03 04:05:00');
});

test('parseDay and addDays work on plain dates', () => {
  assert.equal(parseDay('2026-02-30'), null);
  assert.equal(parseDay('2026-02-28'), '2026-02-28');
  assert.equal(addDays('2026-02-27', 3), '2026-03-02');
});

test('checkDue needs a future date within 90 days', () => {
  assert.match(checkDue(null, NOW), /valid/);
  assert.match(checkDue(new Date(2026, 0, 9), NOW), /future/);
  assert.match(checkDue(new Date(2026, 6, 1), NOW), /90 days/);
  assert.equal(checkDue(new Date(2026, 0, 20), NOW), null);
});

test('describeDue flags soon and overdue only while open', () => {
  assert.deepEqual(describeDue(new Date(2026, 0, 11, 6), NOW, true), { text: 'in 18 hours', state: 'due-soon' });
  assert.equal(describeDue(new Date(2026, 0, 20), NOW, true).state, '');
  assert.equal(describeDue(new Date(2026, 0, 9), NOW, true).state, 'due-over');
  assert.equal(describeDue(new Date(2026, 0, 9), NOW, false).state, '');
});
