const FORMULA_START = /^[=+\-@\t\r]/;
const NEEDS_QUOTES = /[",\r\n]/;
const LINE_END = '\r\n';

/**
 * Turns one value into a safe CSV cell.
 * Text that starts like a spreadsheet formula gets a single quote in front.
 * @param {*} value
 * @returns {string}
 */
function toCell(value) {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (typeof value === 'string' && FORMULA_START.test(text)) text = `'${text}`;
  return NEEDS_QUOTES.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * Builds CSV text from rows of values.
 * @param {Array<Array<*>>} rows
 * @returns {string}
 */
function toCsv(rows) {
  return rows.map((row) => row.map(toCell).join(',')).join(LINE_END) + LINE_END;
}

module.exports = { toCell, toCsv };
