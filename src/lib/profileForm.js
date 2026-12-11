const { cleanText } = require('./parse');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FIELDS = [
  { key: 'trade_name', label: 'Trade name', max: 120 },
  { key: 'phone', label: 'Phone', max: 40 },
  { key: 'email', label: 'Email', max: 160 },
  { key: 'address', label: 'Address', max: 200 },
  { key: 'description', label: 'Description', max: 200 },
];

/**
 * Reads and checks the company profile form. Blank fields become null.
 * @param {Object} body
 * @returns {{form: Object, error: string|null}}
 */
function readProfileForm(body) {
  const form = {};
  for (const field of FIELDS) form[field.key] = cleanText(body[field.key]);
  const tooLong = FIELDS.find((field) => form[field.key].length > field.max);
  if (tooLong) return { form, error: `${tooLong.label} can have at most ${tooLong.max} characters.` };
  if (form.email && !EMAIL_PATTERN.test(form.email)) return { form, error: 'Email does not look right.' };
  const clean = Object.fromEntries(FIELDS.map((field) => [field.key, form[field.key] || null]));
  return { form: clean, error: null };
}

module.exports = { readProfileForm };
