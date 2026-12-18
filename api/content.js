// Admin-only: read and change the editable parts of the site (company details, product list).
const { supabaseConfigured, isAdmin, json, readBody } = require('./_lib');
const C = require('./_content');

async function snapshot() {
  const c = await C.getContent();
  return {
    site: C.siteToForm(c.site),
    products: c.products.map(C.productToForm),
    custom: c.custom,
    defaults: { site: C.siteToForm(C.effectiveSite(null)), products: C.DEFAULTS.products.map(C.productToForm) },
  };
}

module.exports = async (req, res) => {
  if (!(await isAdmin(req))) return json(res, 401, { error: 'Sign in to edit the site.' });
  if (!supabaseConfigured()) {
    return json(res, 503, { error: 'The database is not connected. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel, then redeploy.' });
  }
  const part = req.query && req.query.part ? String(req.query.part) : '';

  try {
    if (req.method === 'GET') return json(res, 200, await snapshot());

    if (req.method === 'PUT') {
      const body = await readBody(req);
      if (part === 'site') await C.saveSite(body);
      else if (part === 'products') await C.saveProducts(body.products);
      else return json(res, 400, { error: 'Unknown section.' });
      return json(res, 200, await snapshot());
    }

    if (req.method === 'DELETE') {
      if (part !== 'site' && part !== 'products') return json(res, 400, { error: 'Unknown section.' });
      await C.reset(part);
      return json(res, 200, await snapshot());
    }

    return json(res, 405, { error: 'Method not allowed' });
  } catch (e) {
    if (e.name === 'ValidationError') return json(res, 400, { error: e.message });
    if (e.code === '42P01' || /relation .* does not exist/i.test(e.message)) {
      return json(res, 500, { error: 'The settings table is missing. Run schema.sql in your Neon database.' });
    }
    console.error('content api error', e);
    return json(res, 500, { error: 'Something went wrong saving. ' + e.message });
  }
};
