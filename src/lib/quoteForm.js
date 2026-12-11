const { parseAmount, cleanText } = require('./parse');
const { parseDay } = require('./rfqTime');

const MAX_PRICE = 99999999;
const MAX_LEAD_DAYS = 365;
const MAX_NOTE = 500;
function readLines(body, items) {
  return items.map((item) => ({
    rfq_item_id: item.id,
    unit_price: cleanText(body[`price_${item.id}`]),
  }));
}

function validate(raw, today) {
  if (raw.lines.some((line) => {
    const price = parseAmount(line.unit_price);
    return price === null || price > MAX_PRICE;
  })) return `Give a price for every item. Prices go from 0 to ${MAX_PRICE}.`;
  const fee = raw.delivery_fee === '' ? 0 : parseAmount(raw.delivery_fee);
  if (fee === null || fee > MAX_PRICE) return `Delivery fee must be a number from 0 to ${MAX_PRICE}.`;
  const days = Number(raw.lead_time_days);
  if (raw.lead_time_days === '' || !Number.isInteger(days) || days < 0 || days > MAX_LEAD_DAYS) {
    return `Lead time must be a whole number of days from 0 to ${MAX_LEAD_DAYS}.`;
  }
  if (raw.valid_until && parseDay(raw.valid_until) === null) return 'Valid until must be a date.';
  if (raw.valid_until && raw.valid_until < today) return 'Valid until cannot be in the past.';
  if (raw.note.length > MAX_NOTE) return `Note can have at most ${MAX_NOTE} characters.`;
  return null;
}

/**
 * Reads and checks a quote form. On error the form keeps the raw text so it can be shown again.
 * @param {Object} body Posted fields: price_<itemId>, deliveryFee, leadTimeDays, validUntil, note.
 * @param {{id: number}[]} items The RFQ items that need a price.
 * @param {string} today Today as YYYY-MM-DD.
 * @returns {{form: Object, error: string|null}}
 */
function readQuoteForm(body, items, today) {
  const raw = {
    lines: readLines(body, items),
    delivery_fee: cleanText(body.deliveryFee),
    lead_time_days: cleanText(body.leadTimeDays),
    valid_until: cleanText(body.validUntil),
    note: cleanText(body.note),
  };
  const error = validate(raw, today);
  if (error) return { form: raw, error };
  return {
    form: {
      lines: raw.lines.map((line) => ({ ...line, unit_price: parseAmount(line.unit_price) })),
      delivery_fee: raw.delivery_fee === '' ? 0 : parseAmount(raw.delivery_fee),
      lead_time_days: Number(raw.lead_time_days),
      valid_until: raw.valid_until || null,
      note: raw.note || null,
    },
    error: null,
  };
}

module.exports = {
  readQuoteForm, MAX_LEAD_DAYS, MAX_NOTE,
};
