const test = require('node:test');
const assert = require('node:assert/strict');
const { tabOf, outcomeOf } = require('../src/lib/rfqView');

const row = (rfq_status, invite_status, is_overdue = 0) => ({ rfq_status, invite_status, is_overdue });

test('tabOf sorts invites into tabs', () => {
  assert.equal(tabOf(row('open', 'invited')), 'needs');
  assert.equal(tabOf(row('open', 'viewed')), 'needs');
  assert.equal(tabOf(row('open', 'quoted')), 'quoted');
  assert.equal(tabOf(row('open', 'declined')), 'closed');
  assert.equal(tabOf(row('open', 'invited', 1)), 'closed');
  assert.equal(tabOf(row('cancelled', 'invited')), 'closed');
  assert.equal(tabOf(row('awarded', 'quoted')), 'closed');
});

test('outcomeOf names the result', () => {
  assert.equal(outcomeOf('open', null), null);
  assert.equal(outcomeOf('cancelled', 'submitted'), 'cancelled');
  assert.equal(outcomeOf('awarded', 'awarded'), 'won');
  assert.equal(outcomeOf('awarded', 'lost'), 'lost');
  assert.equal(outcomeOf('awarded', null), 'lost');
});
