// Public contact form. Messages are saved to the database and read in /admin (Messages tab).
// Nothing is emailed: replies are sent by hand from your own Gmail.
const { q, supabaseConfigured, json, readBody } = require('./_lib');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PAUSE = 'Please try the email address or WhatsApp number on this page instead.';

module.exports = async (req, res) => {
  const isForm = /application\/x-www-form-urlencoded/i.test(req.headers['content-type'] || '');
  const finish = (status, data) => {
    if (isForm) {
      res.statusCode = 303;
      res.setHeader('Location', '/about?' + (data.ok ? 'sent=1' : 'error=1') + '#contact');
      return res.end();
    }
    return json(res, status, data);
  };

  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });

  const body = await readBody(req);
  // Honeypot: real people leave this hidden field empty.
  if (body.website) return finish(200, { ok: true });

  const name = String(body.name || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
  const country = String(body.country || '').trim().slice(0, 80);
  const company = String(body.company || '').trim().slice(0, 120);
  const message = String(body.message || '').trim().slice(0, 5000);

  if (!name) return finish(400, { error: 'Enter your name.' });
  if (!country) return finish(400, { error: 'Enter your country.' });
  if (!EMAIL_RE.test(email)) return finish(400, { error: 'Enter a valid email address so we can reply.' });
  if (message.length < 5) return finish(400, { error: 'Write a short message.' });

  if (!supabaseConfigured()) {
    return finish(503, { error: 'The contact form is not connected yet. ' + PAUSE });
  }

  // Light flood guard: no more than 3 messages from one address in 10 minutes.
  try {
    const recent = await q("select id from messages where email = $1 and created_at >= now() - interval '10 minutes' limit 3", [email]);
    if (recent && recent.length >= 3) {
      return finish(429, { error: 'You have sent several messages in a row. Please wait a few minutes, then try again.' });
    }
  } catch (e) { console.error('throttle check failed', e.message); }

  try {
    await q('insert into messages (name, email, country, company, message) values ($1,$2,$3,$4,$5)', [name, email, country, company, message]);
  } catch (e) {
    console.error('store message failed', e.message);
    return finish(502, { error: 'Your message could not be sent. ' + PAUSE });
  }
  return finish(200, { ok: true });
};
