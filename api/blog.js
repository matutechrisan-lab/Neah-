const { q, supabaseConfigured } = require('./_lib');
const { page, esc, orgSchema } = require('./_layout');
const { render, plainText } = require('./_md');
const { getContent } = require('./_content');

function fmt(d) {
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function send(res, status, html, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'public, s-maxage=60, stale-while-revalidate=600');
  res.end(html);
}

function notFound(res, data) {
  const body =
    '<section class="wrap page-head"><h1>Post not found</h1><p class="lede">That post does not exist, or it has not been published yet.</p>' +
    '<p><a class="btn" href="/blog">Back to the blog</a></p></section>';
  send(res, 404, page({ data, path: '/blog', title: 'Post not found | heviman', description: 'This post could not be found.', body, active: 'blog', noindex: true }), 'no-store');
}

module.exports = async (req, res) => {
  const slug = req.query && req.query.slug ? String(req.query.slug).toLowerCase() : '';

  try {
    const data = await getContent(req);
    const site = data.site;
    const base = data.base;
    if (slug) {
      if (!/^[a-z0-9-]{1,80}$/.test(slug) || !supabaseConfigured()) return notFound(res, data);
      const rows = await q('select * from posts where slug = $1 and published limit 1', [slug]);
      const post = rows && rows[0];
      if (!post) return notFound(res, data);

      const desc = post.excerpt || plainText(post.content, 155);
      const words = plainText(post.content).split(' ').length;
      const minutes = Math.max(1, Math.round(words / 200));
      const url = base + '/blog/' + post.slug;
      const published = post.published_at || post.created_at;
      const firstImage = (String(post.content).match(/!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/) || [])[1];
      const body =
        '<article class="wrap post">' +
        '<p class="crumb"><a href="/blog">Blog</a></p>' +
        '<h1>' + esc(post.title) + '</h1>' +
        '<p class="meta"><time datetime="' + esc(published) + '">' + fmt(published) + '</time> &nbsp;by ' + esc(site.founder.name) + ' &nbsp;' + minutes + ' min read</p>' +
        '<div class="prose">' + render(post.content) + '</div>' +
        '<p class="post-foot"><a class="btn ghost" href="/blog">More from the heviman blog</a></p>' +
        '</article>';
      return send(
        res, 200,
        page({
          data, path: '/blog/' + post.slug,
          image: firstImage,
          title: post.title + ' | heviman blog',
          description: desc,
          body, active: 'blog', ogType: 'article',
          publishedTime: published, modifiedTime: post.updated_at,
          schema: [
            {
              '@type': 'BlogPosting',
              headline: post.title,
              description: desc,
              url,
              mainEntityOfPage: url,
              datePublished: published,
              dateModified: post.updated_at || published,
              author: { '@type': 'Person', name: site.founder.name },
              publisher: { '@type': 'Organization', name: site.name, logo: { '@type': 'ImageObject', url: base + '/icon-512.png' } },
              image: firstImage || base + '/og-image.png',
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: base + '/' },
                { '@type': 'ListItem', position: 2, name: 'Blog', item: base + '/blog' },
                { '@type': 'ListItem', position: 3, name: post.title, item: url },
              ],
            },
          ],
        })
      );
    }

    // Index
    let posts = [];
    if (supabaseConfigured()) {
      posts = await q('select slug, title, excerpt, content, published_at, created_at from posts where published order by published_at desc limit 100');
    }
    const list = posts.length
      ? '<ul class="post-list">' +
        posts.map((p) => {
          const d = p.published_at || p.created_at;
          return '<li><a href="/blog/' + esc(p.slug) + '"><h2>' + esc(p.title) + '</h2>' +
            '<p>' + esc(p.excerpt || plainText(p.content, 160)) + '</p>' +
            '<time datetime="' + esc(d) + '">' + fmt(d) + '</time></a></li>';
        }).join('') + '</ul>'
      : '<p class="empty">No posts yet. The first article is on its way.</p>';
    const body =
      '<section class="wrap page-head"><h1>The heviman blog</h1>' +
      '<p class="lede">Notes and articles on what we are building, what we are learning, and the technology behind it.</p></section>' +
      '<section class="wrap blog-index">' + list + '</section>';
    return send(
      res, 200,
      page({
        data, path: '/blog',
        title: 'Blog | heviman, building technology from ' + site.city + ', ' + site.country,
        description: 'Articles and updates from heviman on building apps and AI tools in ' + site.country + ', including ' + data.products.map((p) => p.name).join(', ') + '.',
        body, active: 'blog',
        schema: [
          { '@type': 'Blog', name: 'The heviman blog', url: base + '/blog', publisher: { '@id': base + '/#organization' } },
          orgSchema(base, site),
        ],
      })
    );
  } catch (e) {
    console.error('blog error', e);
    const body = '<section class="wrap page-head"><h1>Blog unavailable</h1><p class="lede">The blog could not load right now. Please try again in a moment.</p></section>';
    return send(res, 500, page({ path: '/blog', title: 'Blog unavailable | heviman', description: 'The blog is temporarily unavailable.', body, active: 'blog', noindex: true }), 'no-store');
  }
};
