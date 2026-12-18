// Shared page shell (head, header, footer) used by the static build and the server-rendered blog.
const defaults = require('./_site');

const DEFAULT_SITE_URL = 'https://heviman.vercel.app';

// The public address of the site. Order: SITE_URL (set this once you have a custom domain), then the address the
// visitor actually used, then Vercel's production address, then a placeholder.
function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '');
  const raw = req && req.headers ? req.headers['x-forwarded-host'] || req.headers.host : '';
  const host = String(raw || '').split(',')[0].trim().toLowerCase();
  if (/^[a-z0-9.-]+(:\d+)?$/.test(host)) return (/^(localhost|127\.)/.test(host) ? 'http://' : 'https://') + host;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return ('https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL).replace(/\/+$/, '');
  return DEFAULT_SITE_URL;
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function jsonLd(obj) {
  // Escape "<" so the JSON can never close the script tag.
  return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>';
}

const LOGO_SVG =
  '<svg class="mark" viewBox="455 368 690 863" aria-hidden="true" focusable="false">' +
  '<path fill="currentColor" d="M459 509 L630 372 L630 694 L860 694 L667 857 L630 857 L630 885 L459 1024Z"/>' +
  '<path fill="currentColor" d="M459 1078 L630 940 L630 1053 L459 1227Z"/>' +
  '<path fill="currentColor" d="M969 512 L1141 372 L1141 465 L969 606Z"/>' +
  '<path fill="currentColor" d="M1141 520 L1141 1068 L969 1227 L969 900 L922 857 L735 857 L925 694 L969 694 L969 661Z"/>' +
  '</svg>';

const NAV = [
  { href: '/products', label: 'Products', key: 'products' },
  { href: '/about', label: 'About', key: 'about' },
  { href: '/blog', label: 'Blog', key: 'blog' },
  { href: '/about#contact', label: 'Contact', key: 'contact' },
];

function header(active) {
  const links = NAV.map(
    (n) =>
      '<a href="' + n.href + '"' + (n.key === active ? ' aria-current="page"' : '') + '>' + n.label + '</a>'
  ).join('');
  return (
    '<header class="site-header"><div class="wrap bar">' +
    '<a class="brand" href="/" aria-label="heviman home">' + LOGO_SVG + '<span>heviman</span></a>' +
    '<nav aria-label="Main">' + links + '</nav></div></header>'
  );
}

function footer(data) {
  const { site, products } = data || defaults;
  const productLinks = products
    .map((p) => '<li><a href="/products#' + esc(p.slug) + '">' + esc(p.name) + '</a></li>')
    .join('');
  const socials = Object.entries(site.socials || {})
    .filter(([, v]) => v)
    .map(([k, v]) => '<li><a href="' + esc(v) + '" rel="me noopener" target="_blank">' + esc(k) + '</a></li>')
    .join('');
  return (
    '<footer class="site-footer"><div class="wrap">' +
    '<div class="foot-grid">' +
    '<div class="foot-brand">' + LOGO_SVG + '<p>' + esc(site.tagline) + '</p></div>' +
    '<div><h2>Products</h2><ul>' + productLinks + '</ul></div>' +
    '<div><h2>Company</h2><ul><li><a href="/about">About heviman</a></li><li><a href="/blog">Blog</a></li><li><a href="/about#contact">Contact</a></li></ul>' +
    '<h2>Follow</h2><ul>' + socials + '</ul></div>' +
    '<div><h2>Reach us</h2><address>' +
    esc(site.city) + ', ' + esc(site.country) + '<br>' +
    '<a href="mailto:' + esc(site.email) + '">' + esc(site.email) + '</a><br>' +
    '<a href="tel:' + esc(site.phoneE164) + '">' + esc(site.phoneDisplay) + '</a><br>' +
    '<a href="' + esc(site.whatsapp) + '" target="_blank" rel="noopener">WhatsApp</a></address></div>' +
    '</div>' +
    '<p class="legal">&copy; ' + new Date().getFullYear() + ' ' + esc(site.legalName) + '. Operating publicly as heviman.</p>' +
    '</div></footer>'
  );
}

function orgSchema(base, s) {
  const site = s || defaults.site;
  return {
    '@type': 'Organization',
    '@id': base + '/#organization',
    name: site.name,
    legalName: site.legalName,
    url: base + '/',
    logo: base + '/icon-512.png',
    slogan: site.tagline,
    description: site.mission,
    email: site.email,
    telephone: site.phoneE164,
    founder: { '@type': 'Person', name: site.founder.name, jobTitle: site.founder.title },
    address: {
      '@type': 'PostalAddress',
      addressLocality: site.city,
      addressRegion: site.region || undefined,
      addressCountry: site.countryCode || site.country,
    },
    areaServed: 'Worldwide',
    sameAs: Object.values(site.socials || {}).filter(Boolean),
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: site.email,
        telephone: site.phoneE164,
        availableLanguage: ['English', 'French'],
      },
    ],
  };
}

/**
 * Wrap body HTML in a full document.
 * opts: path, title, description, body, active, image, ogType, schema (array of objects), noindex, extraHead, publishedTime, modifiedTime
 */
function page(opts) {
  const data = opts.data || defaults;
  const site = data.site;
  const base = (opts.data && opts.data.base) || siteUrl();
  const gsv = /^[A-Za-z0-9_-]{10,100}$/.test(process.env.GOOGLE_SITE_VERIFICATION || '') ? process.env.GOOGLE_SITE_VERIFICATION : '';
  const url = base + (opts.path === '/' ? '/' : opts.path);
  const image = opts.image || base + '/og-image.png';
  const title = opts.title;
  const desc = opts.description;
  const schemas = (opts.schema || []).map((s) => jsonLd(Object.assign({ '@context': 'https://schema.org' }, s)));

  return (
    '<!doctype html>\n<html lang="en">\n<head>\n' +
    '<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(title) + '</title>\n' +
    '<meta name="description" content="' + esc(desc) + '">\n' +
    '<link rel="canonical" href="' + esc(url) + '">\n' +
    (opts.noindex
      ? '<meta name="robots" content="noindex, nofollow">\n'
      : '<meta name="robots" content="index, follow, max-image-preview:large">\n') +
    '<meta name="author" content="' + esc(site.founder.name) + '">\n' +
    '<meta name="theme-color" content="#050505">\n' +
    (gsv ? '<meta name="google-site-verification" content="' + gsv + '">\n' : '') +
    '<meta name="geo.placename" content="' + esc(site.city + ', ' + site.country) + '">\n' +
    '<meta property="og:site_name" content="heviman">\n' +
    '<meta property="og:type" content="' + (opts.ogType || 'website') + '">\n' +
    '<meta property="og:title" content="' + esc(title) + '">\n' +
    '<meta property="og:description" content="' + esc(desc) + '">\n' +
    '<meta property="og:url" content="' + esc(url) + '">\n' +
    '<meta property="og:image" content="' + esc(image) + '">\n' +
    '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n' +
    '<meta property="og:image:alt" content="heviman. Building technology that opens doors.">\n' +
    '<meta property="og:locale" content="en_US">\n' +
    (opts.publishedTime ? '<meta property="article:published_time" content="' + esc(opts.publishedTime) + '">\n' : '') +
    (opts.modifiedTime ? '<meta property="article:modified_time" content="' + esc(opts.modifiedTime) + '">\n' : '') +
    '<meta name="twitter:card" content="summary_large_image">\n' +
    '<meta name="twitter:title" content="' + esc(title) + '">\n' +
    '<meta name="twitter:description" content="' + esc(desc) + '">\n' +
    '<meta name="twitter:image" content="' + esc(image) + '">\n' +
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n' +
    '<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">\n' +
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n' +
    '<link rel="manifest" href="/site.webmanifest">\n' +
    '<link rel="alternate" type="application/rss+xml" title="heviman blog" href="/rss.xml">\n' +
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap">\n' +
    '<link rel="stylesheet" href="/styles.css">\n' +
    (opts.extraHead || '') +
    schemas.join('\n') +
    '\n</head>\n<body' + (opts.bodyClass ? ' class="' + opts.bodyClass + '"' : '') + '>\n' +
    '<a class="skip" href="#main">Skip to content</a>\n' +
    header(opts.active) +
    '\n<main id="main">\n' + opts.body + '\n</main>\n' +
    footer(data) +
    '\n<script src="/app.js" defer></script>\n' +
    (opts.scripts || []).map((src) => '<script src="' + src + '" defer></script>\n').join('') +
    '</body>\n</html>\n'
  );
}

module.exports = { siteUrl, esc, jsonLd, page, header, footer, orgSchema, LOGO_SVG, DEFAULT_SITE_URL };
