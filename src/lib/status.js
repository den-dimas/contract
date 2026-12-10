const RFQ_STATUS = Object.freeze({ OPEN: 'open', AWARDED: 'awarded', CANCELLED: 'cancelled' });

const QUOTE_STATUS = Object.freeze({
  SUBMITTED: 'submitted', WITHDRAWN: 'withdrawn', AWARDED: 'awarded', LOST: 'lost',
});

const ORDER_STATUS = Object.freeze({ PLACED: 'placed', DELIVERED: 'delivered' });

const INVITE_STATUS = Object.freeze({
  INVITED: 'invited', VIEWED: 'viewed', QUOTED: 'quoted', DECLINED: 'declined',
});

const SUPPLIER_STATUS = Object.freeze({ ACTIVE: 'active', INACTIVE: 'inactive' });

/**
 * Turns status values into the text of a SQL list, for example 'a', 'b'. Use constants only.
 * @param {string[]} values
 * @returns {string}
 */
const sqlList = (values) => values.map((value) => `'${value}'`).join(', ');

module.exports = {
  RFQ_STATUS, QUOTE_STATUS, ORDER_STATUS, INVITE_STATUS, SUPPLIER_STATUS, sqlList,
};
