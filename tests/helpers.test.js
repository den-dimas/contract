const test = require('node:test');
const assert = require('node:assert/strict');
const helpers = require('../src/views/helpers');

test('startsWith matches a path prefix and tolerates missing text', () => {
  assert.equal(helpers.startsWith('/projects/1', '/projects'), true);
  assert.equal(helpers.startsWith('/suppliers', '/projects'), false);
  assert.equal(helpers.startsWith(undefined, '/projects'), false);
});
