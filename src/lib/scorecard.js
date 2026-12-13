const { QUAL_PREFERRED, QUAL_QUALIFIED, QUAL_BLOCKED } = require('./qualification');
const { MAX_RATING } = require('./ranking');

const MIN_RATINGS = 2;
const PREFER_MIN_SCORE = 4;
const AVOID_MAX_SCORE = 2.5;
const ON_TIME_MIN_SCORE = 4;
const PREFER_MIN_ON_TIME_RATE = 0.7;
const TREND_WINDOW = 5;
const TREND_MIN_CHANGE = 0.25;
const SCORE_DIGITS = 2;
const MIN_SCORE = 1;
const MAX_SCORE = MAX_RATING;
const RATING_CRITERIA = 3;

const VERDICT_PREFER = 'Prefer';
const VERDICT_CARE = 'Use with care';
const VERDICT_AVOID = 'Avoid';
const VERDICT_NONE = 'Not enough data';

const VERDICT_TAGS = {
  [VERDICT_PREFER]: 'tag-ok',
  [VERDICT_CARE]: 'tag-warn',
  [VERDICT_AVOID]: 'tag-bad',
  [VERDICT_NONE]: 'tag-off',
};

const TREND_UP = 'up';
const TREND_DOWN = 'down';
const TREND_FLAT = 'flat';

const round = (num) => Number(num.toFixed(SCORE_DIGITS));
const mean = (nums) => nums.reduce((sum, num) => sum + num, 0) / nums.length;
const overallOf = (row) => (row.punctuality_score + row.quantity_score + row.quality_score) / RATING_CRITERIA;

/**
 * Compares the newest ratings with the ones before them.
 * @param {number[]} overalls Overall scores, newest first.
 * @returns {'up'|'down'|'flat'}
 */
function trendOf(overalls) {
  const recent = overalls.slice(0, TREND_WINDOW);
  const before = overalls.slice(TREND_WINDOW, TREND_WINDOW * 2);
  if (before.length === 0) return TREND_FLAT;
  const change = mean(recent) - mean(before);
  if (change >= TREND_MIN_CHANGE) return TREND_UP;
  if (change <= -TREND_MIN_CHANGE) return TREND_DOWN;
  return TREND_FLAT;
}

/**
 * Picks the verdict and a plain reason from the numbers.
 * @param {number} count
 * @param {number|null} overall
 * @param {number|null} onTimeRate
 * @returns {{verdict: string, reason: string}}
 */
function judge(count, overall, onTimeRate) {
  if (count < MIN_RATINGS) {
    return { verdict: VERDICT_NONE, reason: `Needs at least ${MIN_RATINGS} ratings. It has ${count}.` };
  }
  if (overall < AVOID_MAX_SCORE) {
    return { verdict: VERDICT_AVOID, reason: `Overall score ${overall} is below ${AVOID_MAX_SCORE}.` };
  }
  if (overall >= PREFER_MIN_SCORE && onTimeRate >= PREFER_MIN_ON_TIME_RATE) {
    return { verdict: VERDICT_PREFER, reason: `Overall score ${overall} and most deliveries on time.` };
  }
  if (overall >= PREFER_MIN_SCORE) {
    return { verdict: VERDICT_CARE, reason: 'Good scores, but too many late deliveries.' };
  }
  return { verdict: VERDICT_CARE, reason: `Overall score ${overall} is between ${AVOID_MAX_SCORE} and ${PREFER_MIN_SCORE}.` };
}

/**
 * Turns an invite count and a result count into a rate, or null when there is nothing to divide.
 * @param {number} part
 * @param {number} whole
 * @returns {number|null}
 */
function rateOf(part, whole) {
  return whole > 0 ? round(part / whole) : null;
}

/**
 * Builds the scorecard of one supplier.
 * @param {Array<{punctuality_score: number, quantity_score: number, quality_score: number}>} ratings Newest first.
 * @param {{invited?: number, quoted?: number, awarded?: number}} [stats] Counts from RFQ invites and quotes.
 */
function buildScorecard(ratings, stats = {}) {
  const count = ratings.length;
  const averages = { punctuality: null, quantity: null, quality: null };
  let overall = null;
  let onTimeRate = null;
  if (count > 0) {
    averages.punctuality = round(mean(ratings.map((row) => row.punctuality_score)));
    averages.quantity = round(mean(ratings.map((row) => row.quantity_score)));
    averages.quality = round(mean(ratings.map((row) => row.quality_score)));
    overall = round(mean(ratings.map(overallOf)));
    onTimeRate = round(ratings.filter((row) => row.punctuality_score >= ON_TIME_MIN_SCORE).length / count);
  }
  const { verdict, reason } = judge(count, overall, onTimeRate);
  return {
    count,
    averages,
    overall,
    onTimeRate,
    trend: trendOf(ratings.map(overallOf)),
    verdict,
    verdictTag: VERDICT_TAGS[verdict],
    reason,
    responseRate: rateOf(stats.quoted ?? 0, stats.invited ?? 0),
    winRate: rateOf(stats.awarded ?? 0, stats.quoted ?? 0),
  };
}

/**
 * Suggests a qualification change when the verdict disagrees with the current level.
 * @param {string} verdict
 * @param {string} qualification
 * @returns {{qualification: string, label: string}|null}
 */
function suggestQualification(verdict, qualification) {
  if (verdict === VERDICT_AVOID && qualification !== QUAL_BLOCKED) {
    return { qualification: QUAL_BLOCKED, label: 'Consider blocking' };
  }
  if (verdict === VERDICT_PREFER && qualification !== QUAL_PREFERRED && qualification !== QUAL_BLOCKED) {
    return { qualification: QUAL_PREFERRED, label: 'Consider marking as preferred' };
  }
  if (verdict === VERDICT_CARE && qualification === QUAL_PREFERRED) {
    return { qualification: QUAL_QUALIFIED, label: 'Consider moving to qualified' };
  }
  return null;
}

module.exports = {
  MIN_RATINGS,
  PREFER_MIN_SCORE,
  AVOID_MAX_SCORE,
  VERDICT_PREFER,
  VERDICT_CARE,
  VERDICT_AVOID,
  VERDICT_NONE,
  MIN_SCORE,
  MAX_SCORE,
  overallOf,
  buildScorecard,
  suggestQualification,
};
