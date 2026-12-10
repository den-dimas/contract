const test = require('node:test');
const assert = require('node:assert/strict');
const { toCell, toCsv } = require('../src/lib/bidCsv');

test('toCell quotes commas, quotes and line breaks', () => {
  assert.equal(toCell('a,b'), '"a,b"');
  assert.equal(toCell('say "hi"'), '"say ""hi"""');
  assert.equal(toCell('a\nb'), '"a\nb"');
});

test('toCell guards against formula injection in text', () => {
  for (const text of ['=SUM(A1)', '+1', '-1', '@cmd']) {
    assert.equal(toCell(text), `'${text}`);
  }
});

test('toCell keeps negative numbers and blanks', () => {
  assert.equal(toCell(-5), '-5');
  assert.equal(toCell(null), '');
  assert.equal(toCell(0), '0');
});

test('toCsv joins rows with line breaks', () => {
  assert.equal(toCsv([['a', 1], ['=x', 'b,c']]), "a,1\r\n'=x,\"b,c\"\r\n");
});
