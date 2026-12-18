const { getAdmin, makeSession, sessionCookie, safeEqual, checkPassword, hashPassword, q, json, readBody, SESSION_SECONDS, secret } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method === 'GET') {
    const a = await getAdmin(req);
    return json(res, 200, { admin: Boolean(a), name: a ? a.name : null });
  }

  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', sessionCookie('', 0));
    return json(res, 200, { ok: true });
  }

  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });

  if (!process.env.DATABASE_URL || !secret()) {
    return json(res, 503, { error: 'Admin is not set up yet. Add DATABASE_URL and SESSION_SECRET in Vercel, then redeploy.' });
  }

  const body = await readBody(req);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  try {
    const rows = email && password ? await q('select id, password_hash, active from admins where lower(email) = $1', [email]) : [];
    const a = rows[0];
    let ok = false;
    if (a && a.active) {
      if (a.password_hash) ok = checkPassword(password, a.password_hash);
      else if (process.env.ADMIN_PASSWORD && safeEqual(password, process.env.ADMIN_PASSWORD)) {
        // First sign-in for the owner: adopt the existing password and store it hashed.
        ok = true;
        await q('update admins set password_hash = $1 where id = $2', [hashPassword(password), a.id]);
      }
    }
    if (!ok) {
      await new Promise((r) => setTimeout(r, 800)); // slow down guessing
      return json(res, 401, { error: 'Wrong email or password.' });
    }
    await q('update admins set last_login_at = now() where id = $1', [a.id]);
    res.setHeader('Set-Cookie', sessionCookie(makeSession(a.id), SESSION_SECONDS));
    return json(res, 200, { ok: true });
  } catch (e) {
    console.error('login error', e);
    return json(res, 500, { error: 'Sign-in failed. ' + e.message });
  }
};
