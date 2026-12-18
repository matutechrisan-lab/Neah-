// Server helpers: Neon database access, admin sessions, small utilities.
const crypto = require('crypto');

// ---------- Database (Neon) ----------
const { configured: dbConfigured, q } = require('./_db');
function supabaseConfigured() { return dbConfigured(); } // kept name so call sites stay simple

// ---------- Admin session (signed cookie) ----------
const COOKIE = 'heviman_admin';
const SESSION_SECONDS = 60 * 60 * 24 * 14;

function secret() {
  return process.env.SESSION_SECRET || (process.env.ADMIN_PASSWORD ? process.env.ADMIN_PASSWORD + '|heviman-session' : '');
}
function b64u(buf) { return Buffer.from(buf).toString('base64url'); }
function sign(payload) { return crypto.createHmac('sha256', secret()).update(payload).digest('base64url'); }

function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ab.length !== bb.length) {
    crypto.timingSafeEqual(ab, ab);
    return false;
  }
  return crypto.timingSafeEqual(ab, bb);
}

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return 'scrypt$' + salt + '$' + crypto.scryptSync(String(pw), salt, 64).toString('hex');
}
function checkPassword(pw, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const h = crypto.scryptSync(String(pw), parts[1], 64).toString('hex');
  return safeEqual(h, parts[2]);
}

function makeSession(adminId) {
  const payload = b64u(JSON.stringify({ id: adminId, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS }));
  return payload + '.' + sign(payload);
}

function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

// Returns the signed-in admin row (or null). Checked against the database on every request.
async function getAdmin(req) {
  if (!secret()) return null;
  const token = parseCookies(req)[COOKIE];
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig || !safeEqual(sig, sign(payload))) return null;
  try {
    const { id, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (typeof exp !== 'number' || exp <= Date.now() / 1000 || !id) return null;
    const rows = await q('select id, name, email, role from admins where id = $1 and active', [id]);
    return rows[0] || null;
  } catch { return null; }
}
async function isAdmin(req) { return Boolean(await getAdmin(req)); }

function sessionCookie(value, maxAge) {
  return COOKIE + '=' + value + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + maxAge;
}

// ---------- Misc ----------
function json(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  if (req.body !== undefined && req.body !== null && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return {};
}

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

module.exports = {
  supabaseConfigured, q, isAdmin, getAdmin, hashPassword, checkPassword, makeSession, sessionCookie, safeEqual,
  COOKIE, SESSION_SECONDS, json, readBody, slugify, secret,
};
