const { q, supabaseConfigured } = require('./_lib');
const { siteUrl, esc } = require('./_layout');
const { plainText } = require('./_md');

module.exports = async (req, res) => {
  const base = siteUrl(req);
  let posts = [];
  if (supabaseConfigured()) {
    try { posts = await q('select slug, title, excerpt, content, published_at, created_at from posts where published order by published_at desc limit 30'); }
    catch (e) { console.error('feed failed', e.message); }
  }
  const items = posts.map((p) => {
    const d = new Date(p.published_at || p.created_at).toUTCString();
    return '<item><title>' + esc(p.title) + '</title><link>' + base + '/blog/' + esc(p.slug) + '</link><guid>' + base + '/blog/' + esc(p.slug) +
      '</guid><pubDate>' + d + '</pubDate><description>' + esc(p.excerpt || plainText(p.content, 200)) + '</description></item>';
  }).join('');
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>The heviman blog</title><link>' + base + '/blog</link>' +
    '<description>Articles and updates from heviman, building technology that opens doors.</description><language>en</language>' + items + '</channel></rss>\n';
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=86400');
  res.end(xml);
};
