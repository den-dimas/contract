const { QUAL_LABELS } = require('../lib/qualification');
const { KIND_LABELS } = require('../lib/kind');

const MONEY_DIGITS = 2;
const DAY_FORMAT = { day: '2-digit', month: 'short', year: 'numeric' };
const DATE_FORMAT = {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
};

module.exports = {
  eq: (a, b) => String(a) === String(b),
  startsWith: (text, prefix) => String(text ?? '').startsWith(prefix),
  money: (value) => Number(value).toLocaleString('en-US', {
    minimumFractionDigits: MONEY_DIGITS,
    maximumFractionDigits: MONEY_DIGITS,
  }),
  percent: (value) => `${(Number(value) * 100).toFixed(1)}%`,
  day: (value) => (value ? new Date(value).toLocaleDateString('en-GB', DAY_FORMAT) : ''),
  date: (value) => (value ? new Date(value).toLocaleString('en-GB', DATE_FORMAT) : ''),
  qual: (value) => QUAL_LABELS[value] ?? value,
  kindLabel: (value) => KIND_LABELS[value] ?? value,
  stars: (value) => (value === null || value === undefined ? 'No ratings' : Number(value).toFixed(1)),
};
