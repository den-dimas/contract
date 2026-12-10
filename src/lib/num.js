const CENTS = 100;
const PERCENT = 100;
const RATING_DIGITS = 1;

/**
 * Rounds a number to 2 decimals.
 * @param {number} value
 */
const roundMoney = (value) => Math.round((value + Number.EPSILON) * CENTS) / CENTS;

/**
 * Turns a fraction into a percent, for example 0.05 into 5.
 * @param {number} fraction
 * @param {number} digits Decimals to keep.
 */
const toPercent = (fraction, digits = 0) => Number((Number(fraction) * PERCENT).toFixed(digits));

/**
 * Turns a percent into a fraction, for example 5 into 0.05.
 * @param {number} percent
 * @param {number} digits Decimals to keep.
 */
const toFraction = (percent, digits) => Number((percent / PERCENT).toFixed(digits));

/**
 * Reads a database value as a number, keeping null and undefined as null.
 * @param {*} value
 * @returns {number|null}
 */
const toNumber = (value) => (value === null || value === undefined ? null : Number(value));

/**
 * Rounds an average rating to 1 decimal. Unrated stays null.
 * @param {*} value
 * @returns {number|null}
 */
const toRating = (value) => {
  const num = toNumber(value);
  return num === null ? null : Number(num.toFixed(RATING_DIGITS));
};

module.exports = {
  PERCENT, roundMoney, toPercent, toFraction, toNumber, toRating,
};
