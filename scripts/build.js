// Builds the static site into /public. Run by Vercel (see vercel.json) or locally: node scripts/build.js
const fs = require('fs');
const path = require('path');
const { site } = require('../api/_site');
const { page, siteUrl } = require('../api/_layout');

// Fail the build early (with a clear log) if any server module has an error.
for (const f of fs.readdirSync(path.join(__dirname, '..', 'api'))) require(path.join(__dirname, '..', 'api', f));

const root = path.join(__dirname, '..');
const src = path.join(root, 'src');
const out = path.join(root, 'public');
const base = siteUrl();

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, f.name), b = path.join(to, f.name);
    f.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
}

// ----- static pages (Home, Products and About are rendered live by api/pages.js) -----
const pages = {
  admin: { path: '/admin', title: 'Admin | heviman', description: 'Private site admin.', noindex: true, scripts: ['/admin.js'], bodyClass: 'admin' },
  '404': { path: '/404', title: 'Page not found | heviman', description: 'This page does not exist.', noindex: true },
};
for (const [file, meta] of Object.entries(pages)) {
  const body = fs.readFileSync(path.join(src, 'pages', file + '.html'), 'utf8');
  fs.writeFileSync(path.join(out, file + '.html'), page(Object.assign({}, meta, { body })));
}

// ----- static assets -----
copyDir(path.join(src, 'static'), out);
copyDir(path.join(src, 'images'), path.join(out, 'images'));
for (const f of ['styles.css', 'app.js', 'admin.js']) fs.copyFileSync(path.join(src, f), path.join(out, f));

fs.writeFileSync(path.join(out, 'site.webmanifest'), JSON.stringify({
  name: 'heviman', short_name: 'heviman', description: site.tagline, start_url: '/', display: 'standalone',
  background_color: '#050505', theme_color: '#050505',
  icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
}, null, 2));

console.log('Built heviman site for ' + base + ' -> ' + out);
