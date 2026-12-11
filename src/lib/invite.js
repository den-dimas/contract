const { randomBytes, createHash } = require('node:crypto');

const TOKEN_BYTES = 32;
const INVITE_DAYS = 7;

/**
 * Hashes an invite token. Only the hash is stored in the database.
 * @param {string} token
 * @returns {string} 64 character hex string.
 */
function hashToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

/**
 * Makes a new random invite token and its hash.
 * @returns {{token: string, hash: string}}
 */
function createToken() {
  const token = randomBytes(TOKEN_BYTES).toString('base64url');
  return { token, hash: hashToken(token) };
}

/**
 * Builds the link a supplier opens to join.
 * @param {string} protocol
 * @param {string} host
 * @param {string} token
 */
function buildInviteUrl(protocol, host, token) {
  return `${protocol}://${host}/join/${token}`;
}

module.exports = {
  INVITE_DAYS, createToken, hashToken, buildInviteUrl,
};
