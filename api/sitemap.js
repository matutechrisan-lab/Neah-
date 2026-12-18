const { q, supabaseConfigured } = require('./_lib');
const { siteUrl, esc } = require('./_layout');

module.exports = async (req, res) => {
  const base = siteUrl(req);

  // /robots.txt is routed here too (see vercel.json) to stay within the free plan's function limit.
  if (req.query && req.query.robots) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.end('User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ' + base + '/sitemap.xml\n');
  }
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: '/', priority: '1.0', changefreq: 'monthly' },
    { loc: '/products', priority: '0.9', changefreq: 'monthly' },
    { loc: '/about', priority: '0.8', changefreq: 'monthly' },
    { loc: '/blog', priority: '0.7', changefreq: 'weekly' },
  ].map((u) => Object.assign({ lastmod: today }, u));

  if (supabaseConfigured()) {
    try {
      const posts = await q('select slug, updated_at from posts where published order by published_at desc limit 1000');
      posts.forEach((p) => urls.push({ loc: '/blog/' + p.slug, lastmod: String(p.updated_at).slice(0, 10), priority: '0.6', changefreq: 'yearly' }));
    } catch (e) { console.error('sitemap posts failed', e.message); }
  }

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => '  <url><loc>' + esc(base + u.loc) + '</loc><lastmod>' + u.lastmod + '</lastmod><changefreq>' + u.changefreq + '</changefreq><priority>' + u.priority + '</priority></url>').join('\n') +
    '\n</urlset>\n';
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.end(xml);
};
