const { parseAmount, parseId, cleanText } = require('./parse');
const { parseDateTime, parseDay, checkDue } = require('./rfqTime');

const MAX_TITLE = 160;
const MAX_NOTES = 1000;
const MAX_QUOTE_NOTE = 500;
const MAX_QUANTITY = 999999999999;
const MAX_PRICE = 9999999999;
const MAX_LEAD_DAYS = 365;
const MAX_ITEMS = 100;

const toList = (value) => {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
};

const toIds = (value) => toList(value).map(parseId).filter(Boolean);

/**
 * Reads the chosen items. Project items are checkboxes with a quantity field per material.
 * Extra items come as pairs of material and quantity.
 * @param {object} body
 * @returns {{items: Array<{materialId: number, quantity: number|null}>, hasRepeat: boolean}}
 */
function readItems(body) {
  const picked = toIds(body.item_material).map((materialId) => ({
    materialId,
    quantity: parseAmount(body[`qty_${materialId}`]),
  }));
  const extraQty = toList(body.extra_qty);
  const extra = toList(body.extra_material)
    .map((value, idx) => ({ materialId: parseId(value), quantity: parseAmount(extraQty[idx]) }))
    .filter((item) => item.materialId);
  const items = [...picked, ...extra];
  const hasRepeat = new Set(items.map((item) => item.materialId)).size !== items.length;
  return { items, hasRepeat };
}

function checkItems(items, hasRepeat) {
  if (items.length === 0) return 'Pick at least one material.';
  if (items.length > MAX_ITEMS) return `An RFQ can have at most ${MAX_ITEMS} materials.`;
  if (hasRepeat) return 'Each material can be added only once.';
  const isBad = items.some((item) => !item.quantity || item.quantity > MAX_QUANTITY);
  return isBad ? 'Every material needs a quantity above zero.' : null;
}

/**
 * Reads and checks the new RFQ form.
 * @param {object} body
 * @param {Date} now
 * @returns {{values: object, error: string|null}}
 */
function parseRfqForm(body, now) {
  const { items, hasRepeat } = readItems(body);
  const neededText = cleanText(body.needed_by);
  const values = {
    projectId: parseId(body.project_id),
    title: cleanText(body.title),
    notes: cleanText(body.notes),
    dueText: cleanText(body.due_at),
    dueAt: parseDateTime(body.due_at),
    neededBy: neededText ? parseDay(neededText) : null,
    neededText,
    items,
    supplierIds: [...new Set(toIds(body.supplier_id))],
  };
  return { values, error: validateRfq(values, hasRepeat, now) };
}

function validateRfq(values, hasRepeat, now) {
  if (!values.projectId) return 'Choose a project.';
  if (!values.title) return 'Give the RFQ a title.';
  if (values.title.length > MAX_TITLE) return `The title can have at most ${MAX_TITLE} characters.`;
  if (values.notes.length > MAX_NOTES) return `Notes can have at most ${MAX_NOTES} characters.`;
  const dueError = checkDue(values.dueAt, now);
  if (dueError) return dueError;
  if (values.neededText && !values.neededBy) return 'The needed-by date is not valid.';
  const dueDay = values.dueText.slice(0, 'YYYY-MM-DD'.length);
  if (values.neededBy && values.neededBy < dueDay) return 'The needed-by date cannot be before the due date.';
  const itemError = checkItems(values.items, hasRepeat);
  if (itemError) return itemError;
  return values.supplierIds.length === 0 ? 'Pick at least one supplier to invite.' : null;
}

/**
 * Reads and checks a quote typed in by staff.
 * @param {object} body
 * @param {number[]} itemIds Ids of the RFQ items. Each needs a price.
 * @param {string} today YYYY-MM-DD
 * @returns {{values: object, error: string|null}}
 */
function parseQuoteForm(body, itemIds, today) {
  const feeText = cleanText(body.delivery_fee);
  const validText = cleanText(body.valid_until);
  const leadText = cleanText(body.lead_time_days);
  const values = {
    supplierId: parseId(body.supplier_id),
    deliveryFee: feeText === '' ? 0 : parseAmount(feeText),
    leadTimeDays: leadText === '' ? null : parseAmount(leadText),
    validText,
    validUntil: validText ? parseDay(validText) : null,
    note: cleanText(body.note),
    priceTexts: Object.fromEntries(itemIds.map((id) => [id, cleanText(body[`price_${id}`])])),
    prices: itemIds.map((id) => ({ rfqItemId: id, unitPrice: parseAmount(body[`price_${id}`]) })),
  };
  return { values, error: validateQuote(values, today) };
}

function validateQuote(values, today) {
  if (!values.supplierId) return 'Choose the supplier who gave this quote.';
  if (values.prices.some((price) => price.unitPrice === null || price.unitPrice > MAX_PRICE)) {
    return 'Enter a price for every material. Use 0 or more.';
  }
  if (values.deliveryFee === null || values.deliveryFee > MAX_PRICE) return 'The delivery fee must be 0 or more.';
  const lead = values.leadTimeDays;
  if (lead === null || !Number.isInteger(lead) || lead > MAX_LEAD_DAYS) {
    return `Lead time must be a whole number of days from 0 to ${MAX_LEAD_DAYS}.`;
  }
  if (values.validText && !values.validUntil) return 'The valid-until date is not valid.';
  if (values.validUntil && values.validUntil < today) return 'The valid-until date is already in the past.';
  return values.note.length > MAX_QUOTE_NOTE ? `The note can have at most ${MAX_QUOTE_NOTE} characters.` : null;
}

module.exports = { MAX_QUANTITY, toIds, parseRfqForm, parseQuoteForm };
