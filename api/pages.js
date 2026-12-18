const { getContent } = require('./_content');
const { renderHome, renderProducts, renderAbout } = require('./_pages');

const RENDER = { index: renderHome, products: renderProducts, about: renderAbout };

module.exports = async (req, res) => {
  const which = req.query && req.query.page ? String(req.query.page) : 'index';
  const render = RENDER[which];
  if (!render) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Not found');
  }
  try {
    const html = render(await getContent(req));
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    // Edits made in /admin show up within about a minute.
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=600');
    res.end(html);
  } catch (e) {
    console.error('page render failed', which, e);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('This page could not load. Please try again in a moment.');
  }
};
