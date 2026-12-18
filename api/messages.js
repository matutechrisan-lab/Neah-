// Admin-only inbox for contact form messages.
const { q, supabaseConfigured, isAdmin, json, readBody } = require('./_lib');

module.exports = async (req, res) => {
  if (!(await isAdmin(req))) return json(res, 401, { error: 'Sign in to read messages.' });
  if (!supabaseConfigured()) {
    return json(res, 503, { error: 'The database is not connected. Add DATABASE_URL in Vercel, then redeploy.' });
  }
  const id = req.query && req.query.id ? String(req.query.id) : '';
  const idOk = /^[0-9a-f-]{36}$/i.test(id);

  try {
    if (req.method === 'GET') {
      const rows = await q('select * from messages order by created_at desc limit 300');
      return json(res, 200, { messages: rows, unread: rows.filter((m) => !m.read).length });
    }
    if (req.method === 'PATCH') {
      if (!idOk) return json(res, 400, { error: 'Bad message id.' });
      const body = await readBody(req);
      const rd = typeof body.read === 'boolean' ? body.read : null;
      const rp = typeof body.replied === 'boolean' ? body.replied : null;
      if (rd === null && rp === null) return json(res, 400, { error: 'Nothing to change.' });
      const saved = await q('update messages set read = coalesce($1::boolean, read), replied = coalesce($2::boolean, replied) where id = $3 returning *', [rd, rp, id]);
      return saved && saved[0] ? json(res, 200, saved[0]) : json(res, 404, { error: 'Message not found.' });
    }
    if (req.method === 'DELETE') {
      if (!idOk) return json(res, 400, { error: 'Bad message id.' });
      await q('delete from messages where id = $1', [id]);
      return json(res, 200, { ok: true });
    }
    return json(res, 405, { error: 'Method not allowed' });
  } catch (e) {
    console.error('messages api error', e);
    return json(res, 500, { error: 'Something went wrong. ' + e.message });
  }
};
