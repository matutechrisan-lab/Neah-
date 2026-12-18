// Editable site content. The built-in defaults live in _site.js; anything saved from /admin is stored in
// the neah_settings table and layered on top. If the database is unreachable the defaults are used.
const { q, supabaseConfigured, slugify } = require('./_lib');
const DEFAULTS = require('./_site');
const { siteUrl } = require('./_layout');

class ValidationError extends Error {
  constructor(message) { super(message); this.name = 'ValidationError'; }
}
const bad = (m) => new ValidationError(m);

const clone = (o) => JSON.parse(JSON.stringify(o));
const digits = (s) => String(s || '').replace(/\D/g, '');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ---------- cleaning helpers ----------
function text(v, max, label, required) {
  const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  if (!s) { if (required) throw bad(label + ' is required.'); return ''; }
  if (s.length > max) throw bad(label + ' is too long (maximum ' + max + ' characters).');
  return s;
}
function paragraphs(v, max, maxCount, label) {
  const list = String(v == null ? '' : v).replace(/\r\n?/g, '\n').split(/\n\s*\n/)
    .map((t) => t.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
  if (list.length > maxCount) throw bad(label + ' can have at most ' + maxCount + ' paragraphs.');
  list.forEach((t) => { if (t.length > max) throw bad('A paragraph in ' + label + ' is too long (maximum ' + max + ' characters).'); });
  return list;
}
function lines(v, max, maxCount, label) {
  const list = String(v == null ? '' : v).replace(/\r\n?/g, '\n').split('\n').map((t) => t.trim()).filter(Boolean);
  if (list.length > maxCount) throw bad(label + ' can have at most ' + maxCount + ' lines.');
  list.forEach((t) => { if (t.length > max) throw bad('A line in ' + label + ' is too long (maximum ' + max + ' characters).'); });
  return list;
}
function link(v, label) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return '';
  if (s.length > 300) throw bad(label + ' is too long.');
  let u;
  try { u = new URL(s); } catch { throw bad(label + ' must be a full link starting with https://'); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw bad(label + ' must start with https://');
  return u.toString();
}
function phone(v, label, required) {
  const s = String(v == null ? '' : v).trim();
  if (!s) { if (required) throw bad(label + ' is required.'); return ''; }
  if (s.length > 30 || !/^[+\d\s().-]+$/.test(s) || !/^\+\d{8,15}$/.test(s.replace(/[\s().-]/g, ''))) {
    throw bad(label + ' needs the country code, like +237 688 303 433.');
  }
  return s;
}

// ---------- company details ----------
function cleanSite(b) {
  b = b || {};
  const email = text(b.email, 200, 'Email', true);
  if (!EMAIL_RE.test(email)) throw bad('Enter a valid email address.');
  const bioList = paragraphs(b.founderBio, 1200, 6, 'the founder bio');
  if (!bioList.length) throw bad('Write a short founder bio.');
  return {
    email,
    phone: phone(b.phone, 'Phone number', true),
    whatsapp: phone(b.whatsapp, 'WhatsApp number', false),
    city: text(b.city, 80, 'City', true),
    region: text(b.region, 80, 'Region'),
    country: text(b.country, 80, 'Country', true),
    mission: text(b.mission, 400, 'Mission', true),
    founderName: text(b.founderName, 80, 'Founder name', true),
    founderTitle: text(b.founderTitle, 60, 'Founder title', true),
    founderBio: bioList,
    youtube: link(b.youtube, 'YouTube link'),
    tiktok: link(b.tiktok, 'TikTok link'),
    x: link(b.x, 'X link'),
  };
}

function effectiveSite(over) {
  const s = clone(DEFAULTS.site);
  if (!over || typeof over !== 'object') return s;
  s.email = over.email || s.email;
  if (over.phone) {
    s.phoneDisplay = over.phone;
    s.phoneE164 = '+' + digits(over.phone);
  }
  if (over.phone || over.whatsapp) s.whatsapp = 'https://wa.me/' + (digits(over.whatsapp) || digits(over.phone));
  s.city = over.city || s.city;
  s.region = over.region === undefined ? s.region : over.region;
  if (over.country) {
    s.country = over.country;
    s.countryCode = over.country.toLowerCase() === 'cameroon' ? 'CM' : '';
  }
  s.mission = over.mission || s.mission;
  s.founder = {
    name: over.founderName || s.founder.name,
    title: over.founderTitle || s.founder.title,
    bio: Array.isArray(over.founderBio) && over.founderBio.length ? over.founderBio : s.founder.bio,
  };
  s.socials = {};
  const pairs = [['YouTube', 'youtube'], ['TikTok', 'tiktok'], ['X', 'x']];
  pairs.forEach(([label, key]) => { if (over[key]) s.socials[label] = over[key]; });
  return s;
}

function siteToForm(s) {
  const waDigits = digits(s.whatsapp);
  return {
    email: s.email,
    phone: s.phoneDisplay,
    whatsapp: waDigits && waDigits !== digits(s.phoneE164) ? '+' + waDigits : '',
    city: s.city, region: s.region || '', country: s.country,
    mission: s.mission,
    founderName: s.founder.name, founderTitle: s.founder.title, founderBio: s.founder.bio.join('\n\n'),
    youtube: (s.socials || {}).YouTube || '', tiktok: (s.socials || {}).TikTok || '', x: (s.socials || {}).X || '',
  };
}

// ---------- products ----------
function cleanProducts(list) {
  if (!Array.isArray(list)) throw bad('Products must be a list.');
  if (!list.length) throw bad('Keep at least one product. To go back to the original list, use Reset.');
  if (list.length > 24) throw bad('You can list at most 24 products.');
  const seen = new Set();
  return list.map((p, i) => {
    p = p || {};
    const name = text(p.name, 60, 'Product ' + (i + 1) + ' name', true);
    const slug = slugify(p.slug || name);
    if (!slug) throw bad('"' + name + '" needs a web address made of letters and numbers.');
    if (seen.has(slug)) throw bad('Two products share the web address "' + slug + '". Rename one of them.');
    seen.add(slug);
    const short = text(p.short, 200, '"' + name + '" short description', true);
    const long = paragraphs(p.long, 1500, 8, '"' + name + '" full description');
    if (!long.length) throw bad('"' + name + '" needs a full description.');
    return {
      slug, name,
      category: text(p.category, 60, '"' + name + '" category'),
      short,
      url: link(p.url, '"' + name + '" Visit link') || null,
      long,
      points: lines(p.points, 160, 8, '"' + name + '" key points'),
    };
  });
}

function productToForm(p) {
  return { slug: p.slug, name: p.name, category: p.category || '', short: p.short, url: p.url || '', long: p.long.join('\n\n'), points: (p.points || []).join('\n') };
}

// ---------- load / save ----------
function assemble(over) {
  let products = clone(DEFAULTS.products);
  let productsCustom = false;
  if (Array.isArray(over.products) && over.products.length) {
    try {
      products = cleanProducts(over.products.map((p) => Object.assign({}, p, { long: (p.long || []).join('\n\n'), points: (p.points || []).join('\n') })));
      productsCustom = true;
    } catch (e) { console.error('stored products invalid, using defaults:', e.message); }
  }
  return { site: effectiveSite(over.site), products, custom: { site: Boolean(over.site), products: productsCustom } };
}

async function getContent(req) {
  const over = {};
  if (supabaseConfigured()) {
    try {
      const rows = await q('select key, value from settings');
      rows.forEach((r) => { over[r.key] = r.value; });
    } catch (e) { console.error('settings load failed, using defaults:', e.message); }
  }
  return Object.assign(assemble(over), { base: siteUrl(req) });
}

async function put(key, value) {
  await q('insert into settings (key, value, updated_at) values ($1, $2::jsonb, now()) on conflict (key) do update set value = excluded.value, updated_at = now()', [key, JSON.stringify(value)]);
}

async function saveSite(body) { await put('site', cleanSite(body)); }
async function saveProducts(list) { await put('products', cleanProducts(list)); }
async function reset(part) { await q('delete from settings where key = $1', [part]); }

module.exports = {
  ValidationError, getContent, saveSite, saveProducts, reset,
  siteToForm, productToForm, effectiveSite, cleanSite, cleanProducts, DEFAULTS,
};
