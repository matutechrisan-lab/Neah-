const { q, supabaseConfigured, isAdmin, json, readBody, slugify } = require('./_lib');
const { render } = require('./_md');

const FIELDS = 'id,slug,title,excerpt,published,published_at,created_at,updated_at';

function clean(body) {
  const title = String(body.title || '').trim().slice(0, 200);
  const content = String(body.content || '');
  const excerpt = String(body.excerpt || '').trim().slice(0, 300);
  const slug = slugify(body.slug || title);
  return { title, content, excerpt, slug, published: Boolean(body.published) };
}

module.exports = async (req, res) => {
  if (!(await isAdmin(req))) return json(res, 401, { error: 'Sign in to manage posts.' });
  if (!supabaseConfigured()) {
    return json(res, 503, { error: 'The database is not connected. Add DATABASE_URL in Vercel, then redeploy.' });
  }

  const id = req.query && req.query.id ? String(req.query.id) : '';
  const idOk = /^[0-9a-f-]{36}$/i.test(id);

  try {
    if (req.method === 'GET') {
      if (id) {
        if (!idOk) return json(res, 400, { error: 'Bad post id.' });
        const rows = await q('select * from posts where id = $1', [id]);
        return rows && rows[0] ? json(res, 200, rows[0]) : json(res, 404, { error: 'Post not found.' });
      }
      const rows = await q('select ' + FIELDS + ' from posts order by updated_at desc limit 200');
      return json(res, 200, { posts: rows || [] });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      if (body.action === 'preview') return json(res, 200, { html: render(body.content || '') });
      const p = clean(body);
      if (!p.title) return json(res, 400, { error: 'Add a title.' });
      if (!p.content.trim()) return json(res, 400, { error: 'Write some content.' });
      if (!p.slug) return json(res, 400, { error: 'The web address (slug) is empty. Use letters and numbers.' });
      const created = await q('insert into posts (title, content, excerpt, slug, published, published_at) values ($1,$2,$3,$4,$5, case when $5::boolean then now() end) returning *', [p.title, p.content, p.excerpt, p.slug, p.published]);
      return json(res, 201, created[0]);
    }

    if (req.method === 'PUT') {
      if (!idOk) return json(res, 400, { error: 'Bad post id.' });
      const body = await readBody(req);
      const p = clean(body);
      if (!p.title) return json(res, 400, { error: 'Add a title.' });
      if (!p.content.trim()) return json(res, 400, { error: 'Write some content.' });
      if (!p.slug) return json(res, 400, { error: 'The web address (slug) is empty.' });
      const saved = await q('update posts set title=$1, content=$2, excerpt=$3, slug=$4, published=$5, published_at=coalesce(published_at, case when $5::boolean then now() end), updated_at=now() where id=$6 returning *', [p.title, p.content, p.excerpt, p.slug, p.published, id]);
      if (!saved[0]) return json(res, 404, { error: 'Post not found.' });
      return json(res, 200, saved[0]);
    }

    if (req.method === 'DELETE') {
      if (!idOk) return json(res, 400, { error: 'Bad post id.' });
      await q('delete from posts where id = $1', [id]);
      return json(res, 200, { ok: true });
    }

    return json(res, 405, { error: 'Method not allowed' });
  } catch (e) {
    if (e.code === '23505') return json(res, 409, { error: 'Another post already uses that web address. Change the slug.' });
    if (e.code === '42P01' || /relation .* does not exist/i.test(e.message)) {
      return json(res, 500, { error: 'The posts table is missing. Run schema.sql in your Neon database.' });
    }
    console.error('posts api error', e);
    return json(res, 500, { error: 'Something went wrong saving. ' + e.message });
  }
};
