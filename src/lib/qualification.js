const QUAL_PREFERRED = 'preferred';
const QUAL_QUALIFIED = 'qualified';
const QUAL_UNVETTED = 'unvetted';
const QUAL_BLOCKED = 'blocked';

const QUALIFICATIONS = [QUAL_PREFERRED, QUAL_QUALIFIED, QUAL_UNVETTED, QUAL_BLOCKED];

const AUTO_INVITE_QUALIFICATIONS = [QUAL_PREFERRED, QUAL_QUALIFIED];

const QUAL_LABELS = {
  [QUAL_PREFERRED]: 'Preferred',
  [QUAL_QUALIFIED]: 'Qualified',
  [QUAL_UNVETTED]: 'Not checked yet',
  [QUAL_BLOCKED]: 'Blocked',
};

/**
 * Checks that a value is one of the supplier qualification levels.
 * @param {*} value
 * @returns {boolean}
 */
function isQualification(value) {
  return QUALIFICATIONS.includes(value);
}

module.exports = {
  QUAL_PREFERRED,
  QUAL_QUALIFIED,
  QUAL_UNVETTED,
  QUAL_BLOCKED,
  QUALIFICATIONS,
  AUTO_INVITE_QUALIFICATIONS,
  QUAL_LABELS,
  isQualification,
};
