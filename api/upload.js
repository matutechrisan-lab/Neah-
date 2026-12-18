// Images live in the Neon database (media table). Admin-only upload; public read at /media/:id.
const { q, supabaseConfigured, isAdmin, json, readBody, slugify } = require('./_lib');
const { siteUrl } = require('./_layout');

const MAX_BYTES = 3 * 1024 * 1024;

function detect(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: 'image/jpeg' };
  if (b.length > 8 && b[0] === 0x89 && b.toString('latin1', 1, 4) === 'PNG') return { mime: 'image/png' };
  if (b.length > 6 && b.toString('latin1', 0, 4) === 'GIF8') return { mime: 'image/gif' };
  if (b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return { mime: 'image/webp' };
  return null;
}

module.exports = async (req, res) => {
  if (req.method === 'GET') {
    const id = req.query && req.query.id ? String(req.query.id) : '';
    if (!/^[0-9a-f-]{36}$/i.test(id) || !supabaseConfigured()) { res.statusCode = 404; return res.end('Not found'); }
    try {
      const rows = await q("select mime, encode(data, 'base64') as b64 from media where id = $1", [id]);
      if (!rows[0]) { res.statusCode = 404; return res.end('Not found'); }
      res.statusCode = 200;
      res.setHeader('Content-Type', rows[0].mime);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.end(Buffer.from(rows[0].b64, 'base64'));
    } catch (e) { console.error('media read failed', e.message); res.statusCode = 500; return res.end('Error'); }
  }

  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
  if (!(await isAdmin(req))) return json(res, 401, { error: 'Sign in to upload images.' });
  if (!supabaseConfigured()) {
    return json(res, 503, { error: 'The database is not connected. Add DATABASE_URL in Vercel, then redeploy.' });
  }

  const body = await readBody(req);
  const buf = Buffer.from(String(body.data || ''), 'base64');
  if (!buf.length) return json(res, 400, { error: 'No image received.' });
  if (buf.length > MAX_BYTES) return json(res, 413, { error: 'That image is too large. Keep it under 3 MB.' });
  const kind = detect(buf);
  if (!kind) return json(res, 400, { error: 'Use a JPG, PNG, WebP or GIF image.' });

  const name = slugify(String(body.filename || 'image').replace(/\.[^.]+$/, '')).slice(0, 40) || 'image';
  try {
    const rows = await q("insert into media (filename, mime, size, data) values ($1, $2, $3, decode($4, 'base64')) returning id", [name, kind.mime, buf.length, buf.toString('base64')]);
    return json(res, 200, { url: siteUrl(req) + '/media/' + rows[0].id });
  } catch (e) {
    console.error('media save failed', e);
    return json(res, 502, { error: 'The image could not be saved. ' + e.message });
  }
};
