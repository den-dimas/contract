const test = require('node:test');
const assert = require('node:assert/strict');
const helpers = require('../src/views/helpers');

test('startsWith matches a path prefix and tolerates missing text', () => {
  assert.equal(helpers.startsWith('/projects/1', '/projects'), true);
  assert.equal(helpers.startsWith('/suppliers', '/projects'), false);
  assert.equal(helpers.startsWith(undefined, '/projects'), false);
});

test('day prints a date without a time and tolerates blanks', () => {
  assert.equal(helpers.day(new Date(2026, 11, 20)), '20 Dec 2026');
  assert.equal(helpers.day(null), '');
});
