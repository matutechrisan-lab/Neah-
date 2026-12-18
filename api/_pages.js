// Home, Products and About pages, rendered from live content (company details + product list).
const { page, esc, orgSchema } = require('./_layout');

const APP_CATEGORY = {
  'bear-money': 'FinanceApplication', lyrica: 'MultimediaApplication', 'nicky-ai': 'BusinessApplication',
  'cindy-ai': 'BusinessApplication', 'rizen-core': 'MultimediaApplication', june: 'BusinessApplication', jupiter: 'HealthApplication',
};

function nameList(products) {
  const n = products.map((p) => p.name);
  return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
}

function status(p) {
  return p.url
    ? '<a class="btn small" href="' + esc(p.url) + '" target="_blank" rel="noopener" aria-label="Visit ' + esc(p.name) + '">Visit</a>'
    : '<span class="p-status">In development</span>';
}

function crumbs(base, name, path) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: base + '/' },
      { '@type': 'ListItem', position: 2, name, item: base + path },
    ],
  };
}

function contactLines(s) {
  return (
    '<a href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a>' +
    '<a href="tel:' + esc(s.phoneE164) + '">' + esc(s.phoneDisplay) + '</a>' +
    '<a href="' + esc(s.whatsapp) + '" target="_blank" rel="noopener">Message us on WhatsApp</a>'
  );
}

function paras(list) { return list.map((t) => '<p>' + esc(t) + '</p>').join(''); }

function founderBlock(s, count) {
  return (
    '<div class="founder">' +
    '<img class="portrait" src="/images/founder.jpg" width="704" height="834" alt="' + esc(s.founder.name + ', ' + s.founder.title.toLowerCase() + ' of heviman') + '" loading="lazy" decoding="async">' +
    '<div><h2 id="founder-title">' + esc(s.founder.name) + '</h2><p class="role">' + esc(s.founder.title) + ' of heviman</p>' +
    paras(count ? s.founder.bio.slice(0, count) : s.founder.bio) +
    (count ? '<div class="actions"><a class="btn ghost" href="/about">Read more about heviman</a></div>' : '') +
    '</div></div>'
  );
}

function renderHome(data) {
  const { site: s, products } = data;
  const base = data.base;
  const where = s.city + ', ' + s.country;
  const rows = products.map((p) =>
    '<li class="row"><a class="row-main" href="/products#' + esc(p.slug) + '"><span class="p-name">' + esc(p.name) +
    '</span><span class="p-desc">' + esc(p.short) + '</span></a><span class="row-side">' + status(p) + '</span></li>'
  ).join('\n');
  const body =
    '<section class="hero"><div class="wrap">' +
    '<h1><span class="wordmark">heviman</span><span class="tagline">' + esc(s.tagline) + '</span></h1>' +
    '<p class="lead">heviman is a technology company based in ' + esc(where) + '. We build apps and AI tools for earning, finding work, creating music and video, selling, and staying consistent.</p>' +
    '<div class="actions"><a class="btn" href="/products">See our products</a><a class="btn ghost" href="/about#contact">Get in touch</a></div>' +
    '</div></section>' +
    '<section class="section wrap" aria-labelledby="products-title"><h2 class="section-title" id="products-title">What we are building</h2><ul class="rows">' + rows + '</ul></section>' +
    '<section class="invert" aria-labelledby="mission-title"><div class="wrap"><h2 class="section-title" id="mission-title">Our mission</h2><p class="statement">' + esc(s.mission) + '</p></div></section>' +
    '<section class="section wrap" aria-labelledby="founder-title">' + founderBlock(s, 2) + '</section>' +
    '<section class="section contact-strip" aria-labelledby="talk-title"><div class="wrap"><h2 class="section-title" id="talk-title">Talk to us</h2>' +
    '<p class="lede" style="margin-top:0">Questions, partnerships or feedback on a product. We read every message.</p>' +
    '<div class="contact-lines">' + contactLines(s) + '</div>' +
    '<div class="actions" style="margin-top:2rem"><a class="btn" href="/about#contact">Send a message</a></div></div></section>';
  return page({
    data, path: '/', body,
    title: 'heviman | Apps and AI tools built in ' + where,
    description: 'heviman (' + s.legalName + ') is a technology company in ' + where + ' building apps and AI tools: ' + nameList(products) + '.',
    schema: [
      orgSchema(base, s),
      { '@type': 'WebSite', '@id': base + '/#website', url: base + '/', name: 'heviman', description: s.tagline, publisher: { '@id': base + '/#organization' }, inLanguage: 'en' },
    ],
  });
}

function renderProducts(data) {
  const { site: s, products } = data;
  const base = data.base;
  const live = products.filter((p) => p.url).length;
  const sections = products.map((p) =>
    '<article class="product" id="' + esc(p.slug) + '"><div class="product-head"><h2>' + esc(p.name) + '</h2>' +
    (p.category ? '<p class="cat">' + esc(p.category) + '</p>' : '') +
    (p.url ? '<a class="btn small" href="' + esc(p.url) + '" target="_blank" rel="noopener">Visit ' + esc(p.name) + '</a>' : '<span class="p-status">In development</span>') +
    '</div><div class="product-body">' + paras(p.long) +
    (p.points && p.points.length ? '<ul class="points">' + p.points.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '') +
    '</div></article>'
  ).join('\n');
  const lede = live
    ? 'heviman builds a small family of apps and AI tools. ' + (live === 1 ? 'One is' : live === 2 ? 'Two are' : live + ' are') + ' open to try now, and the rest are in development.'
    : 'heviman builds a small family of apps and AI tools. All of them are in development.';
  const body =
    '<section class="wrap page-head"><h1>Products</h1><p class="lede">' + esc(lede) + '</p></section>' +
    '<div class="wrap">' + sections + '</div>' +
    '<section class="section wrap"><h2 class="section-title">Have an idea or a question?</h2><div class="actions"><a class="btn" href="/about#contact">Contact heviman</a></div></section>';
  return page({
    data, path: '/products', active: 'products', body,
    title: 'Products | heviman, apps and AI tools from ' + s.country,
    description: 'Explore heviman products: ' + nameList(products) + '.',
    schema: [
      {
        '@type': 'ItemList', name: 'heviman products',
        itemListElement: products.map((p, i) => ({
          '@type': 'ListItem', position: i + 1,
          item: {
            '@type': 'SoftwareApplication', name: p.name, description: p.short,
            applicationCategory: APP_CATEGORY[p.slug] || 'BusinessApplication',
            publisher: { '@id': base + '/#organization' },
            url: p.url || base + '/products#' + p.slug,
          },
        })),
      },
      crumbs(base, 'Products', '/products'),
    ],
  });
}

function renderAbout(data) {
  const { site: s, products } = data;
  const base = data.base;
  const where = s.city + ', ' + s.country;
  const body =
    '<section class="wrap page-head"><h1>About heviman</h1><p class="lede">' + esc(s.mission) + '</p></section>' +
    '<section class="section wrap" aria-labelledby="who-title"><h2 class="section-title" id="who-title">Who we are</h2><div class="prose-block">' +
    '<p>heviman, legally ' + esc(s.legalName) + ', is a technology company based in ' + esc(where) + '. We build apps and AI tools that remove barriers for everyday people: earning online, finding work, writing songs, making videos, growing a YouTube channel, selling on WhatsApp and building healthy habits.</p>' +
    '<p>Our products start with the problems people around us face, and they are built to work for anyone, anywhere.</p></div>' +
    '<dl class="facts"><div><dt>Company</dt><dd>' + esc(s.legalName) + '</dd></div><div><dt>Public name</dt><dd>heviman</dd></div>' +
    '<div><dt>Based in</dt><dd>' + esc(where) + '</dd></div><div><dt>Products</dt><dd>' + products.length + ' apps and AI tools</dd></div></dl></section>' +
    '<section class="section wrap" aria-labelledby="founder-title">' + founderBlock(s, 0) + '</section>' +
    '<section class="section wrap" aria-labelledby="where-title"><h2 class="section-title" id="where-title">Where we are</h2><div class="prose-block">' +
    '<p>heviman is based in ' + esc(s.city) + (s.region ? ', in ' + esc(s.country) + '&#39;s ' + esc(s.region) : ', ' + esc(s.country)) +
    ', and builds for users in ' + esc(s.country) + ', across Africa and around the world. We work online, so the best way to reach us is the form below, email, WhatsApp or a call.</p></div></section>' +
    '<section class="section contact-strip" id="contact" aria-labelledby="contact-title"><div class="wrap"><h2 class="section-title" id="contact-title">Contact heviman</h2><div class="contact-grid">' +
    '<form id="contact-form" class="contact-form" action="/api/contact" method="post">' +
    '<label>Your name<input type="text" name="name" autocomplete="name" required maxlength="120"></label>' +
    '<label>Country<input type="text" name="country" autocomplete="country-name" required maxlength="80"></label>' +
    '<label>Company name (optional)<input type="text" name="company" autocomplete="organization" maxlength="120"></label>' +
    '<label>Your email<input type="email" name="email" autocomplete="email" required maxlength="200"></label>' +
    '<label>Your message<textarea name="message" required minlength="5" maxlength="5000" placeholder="How can we help you? Tell us what is on your mind."></textarea></label>' +
    '<div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
    '<div><button class="btn" type="submit">Send message</button></div><p class="form-status" role="status" aria-live="polite"></p></form>' +
    '<div class="direct"><h3>Prefer to reach us directly?</h3><ul>' +
    '<li><span>Email</span><a href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a></li>' +
    '<li><span>WhatsApp</span><a href="' + esc(s.whatsapp) + '" target="_blank" rel="noopener">' + esc(s.phoneDisplay) + '</a></li>' +
    '<li><span>Call</span><a href="tel:' + esc(s.phoneE164) + '">' + esc(s.phoneDisplay) + '</a></li>' +
    '<li><span>Location</span>' + esc(where) + '</li></ul></div></div></div></section>';
  return page({
    data, path: '/about', active: 'about', body,
    title: 'About heviman and founder ' + s.founder.name + ' | ' + where,
    description: 'heviman builds practical software that opens doors to opportunities, income, tools and better habits. Meet founder ' + s.founder.name + ' and contact the team in ' + where + '.',
    schema: [
      { '@type': 'AboutPage', name: 'About heviman', url: base + '/about', about: { '@id': base + '/#organization' } },
      { '@type': 'Person', '@id': base + '/about#founder', name: s.founder.name, jobTitle: s.founder.title, image: base + '/images/founder.jpg', worksFor: { '@id': base + '/#organization' }, homeLocation: { '@type': 'Place', name: where } },
      orgSchema(base, s),
      crumbs(base, 'About', '/about'),
    ],
  });
}

module.exports = { renderHome, renderProducts, renderAbout };
