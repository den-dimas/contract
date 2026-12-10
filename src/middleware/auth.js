const { query } = require('../db');
const { parseId } = require('../lib/parse');

const COOKIE_NAME = 'userId';
const SUPPLIER_ROLE = 'supplier';
const SESSION_MS = 8 * 60 * 60 * 1000;

const cookieOptions = {
  signed: true, httpOnly: true, sameSite: 'lax', maxAge: SESSION_MS,
};

/**
 * Loads the logged in user from the signed cookie into req.user.
 */
async function loadUser(req, res, next) {
  const id = parseId(req.signedCookies[COOKIE_NAME]);
  if (id) {
    const rows = await query(
      "SELECT id, org_id, supplier_id, name, email, role FROM users WHERE id = ? AND seat_status = 'active'",
      [id],
    );
    req.user = rows[0] ?? null;
  }
  if (req.user) {
    const unread = await query(
      'SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND read_at IS NULL',
      [req.user.id],
    );
    res.locals.unreadCount = unread[0].cnt;
  }
  res.locals.user = req.user ?? null;
  next();
}

function requireLogin(req, res, next) {
  if (!req.user) return res.redirect('/login');
  next();
}

const isSupplier = (user) => user.role === SUPPLIER_ROLE;

/**
 * Picks the first page a user lands on: the portal for suppliers, the dashboard for staff.
 * @param {{role: string}} user
 */
const homeOf = (user) => (isSupplier(user) ? '/portal' : '/dashboard');

/**
 * Lets only contractor staff through. Supplier accounts go to their portal.
 */
function requireStaff(req, res, next) {
  if (isSupplier(req.user)) return res.redirect('/portal');
  next();
}

/**
 * Lets only supplier accounts through. Staff go to their dashboard.
 */
function requireSupplier(req, res, next) {
  if (!isSupplier(req.user)) return res.redirect('/dashboard');
  next();
}

function startSession(res, userId) {
  res.cookie(COOKIE_NAME, String(userId), cookieOptions);
}

function endSession(res) {
  res.clearCookie(COOKIE_NAME);
}

module.exports = {
  loadUser, requireLogin, requireStaff, requireSupplier, startSession, endSession, homeOf,
};
