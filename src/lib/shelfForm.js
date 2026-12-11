const { parseAmount, cleanText } = require('./parse');

const MAX_AMOUNT = 99999999;
const MAX_LEAD_DAYS = 365;
const MAX_NOTE = 200;

const AMOUNT_FIELDS = [
  { key: 'unit_price', body: 'unitPrice', label: 'Price' },
  { key: 'capacity', body: 'capacity', label: 'Capacity' },
  { key: 'delivery_rate_km', body: 'deliveryRateKm', label: 'Delivery rate per km' },
  { key: 'min_order_qty', body: 'minOrderQty', label: 'Minimum order' },
];

/**
 * Reads and checks a shelf item form.
 * @param {Object} body
 * @returns {{form: Object, error: string|null}}
 */
function readShelfForm(body) {
  const form = { note: cleanText(body.note) };
  for (const field of AMOUNT_FIELDS) {
    const raw = cleanText(body[field.body]);
    const num = field.key === 'min_order_qty' && raw === '' ? 0 : parseAmount(raw);
    if (num === null || num > MAX_AMOUNT) {
      return { form, error: `${field.label} must be a number from 0 to ${MAX_AMOUNT}.` };
    }
    form[field.key] = num;
  }
  const rawDays = cleanText(body.leadTimeDays);
  const days = Number(rawDays);
  if (rawDays === '' || !Number.isInteger(days) || days < 0 || days > MAX_LEAD_DAYS) {
    return { form, error: `Lead time must be a whole number of days from 0 to ${MAX_LEAD_DAYS}.` };
  }
  form.lead_time_days = days;
  if (form.note.length > MAX_NOTE) return { form, error: `Note can have at most ${MAX_NOTE} characters.` };
  form.note = form.note || null;
  return { form, error: null };
}

module.exports = { readShelfForm, MAX_AMOUNT, MAX_LEAD_DAYS, MAX_NOTE };
