const test = require('node:test');
const assert = require('node:assert/strict');
const {
  QUALIFICATIONS, AUTO_INVITE_QUALIFICATIONS, QUAL_LABELS, isQualification,
} = require('../src/lib/qualification');
const { KIND_LABELS } = require('../src/lib/kind');
const helpers = require('../src/views/helpers');

test('every qualification has a plain label', () => {
  QUALIFICATIONS.forEach((value) => assert.ok(QUAL_LABELS[value]));
  assert.equal(QUAL_LABELS.unvetted, 'Not checked yet');
});

test('isQualification accepts only known values', () => {
  assert.equal(isQualification('preferred'), true);
  assert.equal(isQualification('gold'), false);
});

test('auto invite picks preferred and qualified', () => {
  assert.deepEqual(AUTO_INVITE_QUALIFICATIONS, ['preferred', 'qualified']);
});

test('qual and kindLabel helpers print labels', () => {
  assert.equal(helpers.qual('unvetted'), 'Not checked yet');
  assert.equal(helpers.kindLabel('good'), KIND_LABELS.good);
  assert.equal(helpers.kindLabel('good'), 'Goods');
  assert.equal(helpers.kindLabel('service'), 'Service');
});
