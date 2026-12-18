// Neon Postgres access over HTTP (no connection pool needed on serverless).
const { neon } = require('@neondatabase/serverless');
let client;
function configured() { return Boolean(process.env.DATABASE_URL); }
function iso(rows) {
  return (rows || []).map((r) => {
    const o = {};
    Object.keys(r).forEach((k) => { o[k] = r[k] instanceof Date ? r[k].toISOString() : r[k]; });
    return o;
  });
}
async function q(text, params) {
  if (!client) client = neon(process.env.DATABASE_URL);
  return iso(await client.query(text, params || []));
}
module.exports = { configured, q };
