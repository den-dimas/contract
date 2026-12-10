const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const SOON_HOURS = 48;
const MAX_DUE_DAYS = 90;
const INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::\d{2})?$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const PAD = 2;
const STATE_SOON = 'due-soon';
const STATE_OVER = 'due-over';

const pad = (num) => String(num).padStart(PAD, '0');

/**
 * Reads a datetime-local or SQL datetime string as a local Date.
 * @param {*} text
 * @returns {Date|null} Null when the text is not a real date and time.
 */
function parseDateTime(text) {
  const match = INPUT_PATTERN.exec(String(text ?? '').trim());
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day, hour, minute);
  const isReal = date.getFullYear() === year && date.getMonth() === month - 1
    && date.getDate() === day && date.getHours() === hour && date.getMinutes() === minute;
  return isReal ? date : null;
}

/**
 * Formats a Date as local YYYY-MM-DD.
 * @param {Date} date
 */
function formatDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Formats a Date for a datetime-local input.
 * @param {Date} date
 */
function formatInput(date) {
  return `${formatDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Formats a Date as the SQL DATETIME text.
 * @param {Date} date
 */
function formatSql(date) {
  return `${formatDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

/**
 * Checks a plain YYYY-MM-DD text.
 * @param {*} text
 * @returns {string|null} The same text, or null when it is not a real date.
 */
function parseDay(text) {
  const value = String(text ?? '').trim();
  const match = DATE_PATTERN.exec(value);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const isReal = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return isReal ? value : null;
}

/**
 * Adds whole days to a YYYY-MM-DD text.
 * @param {string} day
 * @param {number} count
 */
function addDays(day, count) {
  const [year, month, dom] = day.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, dom + count));
  return date.toISOString().slice(0, 'YYYY-MM-DD'.length);
}

/**
 * Checks a due date. It must be in the future and at most 90 days away.
 * @param {Date|null} due
 * @param {Date} now
 * @returns {string|null} A friendly message, or null when it is fine.
 */
function checkDue(due, now) {
  if (!due) return 'Pick a valid due date and time.';
  if (due <= now) return 'The due date must be in the future.';
  if (due - now > MAX_DUE_DAYS * MS_PER_DAY) return `The due date can be at most ${MAX_DUE_DAYS} days from now.`;
  return null;
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function spanText(ms) {
  const hours = Math.floor(ms / MS_PER_HOUR);
  if (hours < 1) return plural(Math.max(Math.floor(ms / MS_PER_MINUTE), 1), 'minute');
  if (hours < SOON_HOURS) return plural(hours, 'hour');
  return plural(Math.floor(ms / MS_PER_DAY), 'day');
}

/**
 * Describes how far a due date is, for an RFQ.
 * @param {Date} due
 * @param {Date} now
 * @param {boolean} isOpen Closed RFQs show no countdown state.
 * @returns {{text: string, state: string}}
 */
function describeDue(due, now, isOpen) {
  const diff = due - now;
  if (diff <= 0) {
    return { text: `passed ${spanText(-diff)} ago`, state: isOpen ? STATE_OVER : '' };
  }
  const isSoon = diff < SOON_HOURS * MS_PER_HOUR;
  return { text: `in ${spanText(diff)}`, state: isOpen && isSoon ? STATE_SOON : '' };
}

module.exports = {
  MAX_DUE_DAYS,
  parseDateTime,
  parseDay,
  formatDate,
  formatInput,
  formatSql,
  addDays,
  checkDue,
  describeDue,
};
