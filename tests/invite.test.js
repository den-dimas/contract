const test = require('node:test');
const assert = require('node:assert/strict');
const { createToken, hashToken, buildInviteUrl } = require('../src/lib/invite');

test('createToken gives a url safe token and its sha256 hash', () => {
  const { token, hash } = createToken();
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.equal(hashToken(token), hash);
});

test('createToken gives a different token each time', () => {
  assert.notEqual(createToken().token, createToken().token);
});

test('buildInviteUrl joins host and token', () => {
  assert.equal(buildInviteUrl('https', 'a.com', 'abc'), 'https://a.com/join/abc');
});
