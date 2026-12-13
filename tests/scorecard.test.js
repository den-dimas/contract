const test = require('node:test');
const assert = require('node:assert/strict');
const {
  buildScorecard, suggestQualification, VERDICT_PREFER, VERDICT_CARE, VERDICT_AVOID, VERDICT_NONE,
} = require('../src/lib/scorecard');

const rate = (punctuality, quantity, quality) => ({
  punctuality_score: punctuality, quantity_score: quantity, quality_score: quality,
});

test('fewer than two ratings gives not enough data', () => {
  assert.equal(buildScorecard([]).verdict, VERDICT_NONE);
  assert.equal(buildScorecard([rate(5, 5, 5)]).verdict, VERDICT_NONE);
  assert.equal(buildScorecard([]).overall, null);
});

test('averages, overall and on time rate', () => {
  const card = buildScorecard([rate(5, 4, 3), rate(3, 4, 5)]);
  assert.equal(card.count, 2);
  assert.deepEqual(card.averages, { punctuality: 4, quantity: 4, quality: 4 });
  assert.equal(card.overall, 4);
  assert.equal(card.onTimeRate, 0.5);
});

test('verdict follows the thresholds', () => {
  assert.equal(buildScorecard([rate(5, 5, 4), rate(4, 5, 5)]).verdict, VERDICT_PREFER);
  assert.equal(buildScorecard([rate(3, 3, 3), rate(3, 4, 3)]).verdict, VERDICT_CARE);
  assert.equal(buildScorecard([rate(1, 2, 2), rate(2, 2, 3)]).verdict, VERDICT_AVOID);
  assert.equal(buildScorecard([rate(5, 5, 5), rate(2, 5, 5)]).verdict, VERDICT_CARE);
});

test('trend compares the last five with the five before', () => {
  const recent = Array.from({ length: 5 }, () => rate(5, 5, 5));
  const older = Array.from({ length: 5 }, () => rate(2, 2, 2));
  assert.equal(buildScorecard([...recent, ...older]).trend, 'up');
  assert.equal(buildScorecard([...older, ...recent]).trend, 'down');
  assert.equal(buildScorecard([...recent, ...recent]).trend, 'flat');
  assert.equal(buildScorecard(recent).trend, 'flat');
});

test('response and win rates need data', () => {
  assert.equal(buildScorecard([]).responseRate, null);
  const card = buildScorecard([], { invited: 4, quoted: 2, awarded: 1 });
  assert.equal(card.responseRate, 0.5);
  assert.equal(card.winRate, 0.5);
});

test('suggests a change only when verdict and qualification disagree', () => {
  assert.equal(suggestQualification(VERDICT_AVOID, 'preferred').qualification, 'blocked');
  assert.equal(suggestQualification(VERDICT_AVOID, 'blocked'), null);
  assert.equal(suggestQualification(VERDICT_PREFER, 'qualified').qualification, 'preferred');
  assert.equal(suggestQualification(VERDICT_PREFER, 'preferred'), null);
  assert.equal(suggestQualification(VERDICT_CARE, 'preferred').qualification, 'qualified');
  assert.equal(suggestQualification(VERDICT_NONE, 'preferred'), null);
});
