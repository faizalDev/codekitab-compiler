// CodeKitab online compiler (run.codekitab.com).
// Serves the editor pages and forwards runs to Piston, which is only reachable
// on the private Docker network. No runtime dependencies.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { LANGS, byId } = require('./languages');
const CONTENT = require('./content');
const LASTMOD = new Date().toISOString().slice(0, 10);

const env = (k, d) => (process.env[k] === undefined || process.env[k] === '' ? d : process.env[k]);
const PORT = +env('PORT', 3000);
const PISTON = env('PISTON_URL', 'http://piston:2000');
const SITE = env('SITE_URL', 'https://run.codekitab.com');
const STORE = env('STORE_URL', 'https://www.codekitab.com');
const MAX_ACTIVE = +env('MAX_ACTIVE', 3); // runs at the same time
const MAX_QUEUE = +env('MAX_QUEUE', 20); // runs waiting; more get "busy"
const PER_MIN = +env('RATE_PER_MIN', 10); // runs per visitor per minute
const PER_DAY = +env('RATE_PER_DAY', 300); // runs per visitor per day
const MAX_CODE = 64 * 1024;
const MAX_STDIN = 16 * 1024;
const TURNSTILE_SITEKEY = env('TURNSTILE_SITEKEY', '');
const TURNSTILE_SECRET = env('TURNSTILE_SECRET', '');
const FRAME_ANCESTORS = env('FRAME_ANCESTORS', "'self' https://codekitab.com https://www.codekitab.com");
const INSTALL_RUNTIMES = env('INSTALL_RUNTIMES', '1') === '1';

// Piston packages that provide the languages
const PACKAGES = [['python', '3.12.0'], ['gcc', '10.2.0'], ['java', '15.0.2'], ['node', '20.11.1'], ['sqlite3', '3.36.0'], ['typescript', '5.0.3'], ['bash', '5.2.0']];

const log = (...a) => console.log(new Date().toISOString(), ...a);

// ---------- Piston ----------
let ready = false; // at least one runtime is usable
const installed = new Set(); // Piston package names that are installed
async function pistonJson(p, opts = {}) {
  const r = await fetch(PISTON + p, {
    method: opts.method || 'GET',
    body: opts.body,
    headers: { 'content-type': 'application/json' },
    signal: AbortSignal.timeout(opts.timeout || 15000),
  });
  const text = await r.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { message: text }; }
  return { ok: r.ok, status: r.status, body };
}
// Install missing runtimes, retrying any that fail (GitHub downloads can time out).
async function ensurePackages() {
  for (;;) {
    try {
      const { ok, body } = await pistonJson('/api/v2/packages');
      if (!ok) throw new Error('packages list failed');
      for (const p of body) if (p.installed) installed.add(p.language);
      const missing = PACKAGES.filter(([language, version]) =>
        !body.some((p) => p.language === language && p.language_version === version && p.installed));
      ready = installed.size > 0;
      if (!missing.length) { log('all runtimes ready'); return; }
      if (!INSTALL_RUNTIMES) return;
      for (const [language, version] of missing) {
        log(`installing ${language} ${version} ...`);
        const res = await pistonJson('/api/v2/packages', {
          method: 'POST', body: JSON.stringify({ language, version }), timeout: 20 * 60 * 1000,
        });
        log(`install ${language} ${version}:`, res.status, JSON.stringify(res.body).slice(0, 160));
        if (res.ok) { installed.add(language); ready = true; }
      }
    } catch (e) {
      log('waiting for piston:', e.message);
    }
    await new Promise((r) => setTimeout(r, 15000));
  }
}

// ---------- books from the Shopify store, cached 1 hour ----------
let books = [];
let booksAt = 0;
async function refreshBooks() {
  try {
    const r = await fetch(`${STORE}/products.json?limit=250`, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error('status ' + r.status);
    const { products } = await r.json();
    books = products
      .filter((p) => p.variants && p.variants.some((v) => v.available !== false))
      .map((p) => {
        const v = p.variants.find((x) => x.available !== false) || p.variants[0];
        const price = Math.round(+v.price);
        const mrp = v.compare_at_price ? Math.round(+v.compare_at_price) : 0;
        const img = p.images && p.images[0] ? p.images[0].src : '';
        return {
          title: p.title,
          handle: p.handle,
          price,
          mrp: mrp > price ? mrp : 0,
          image: img ? img + (img.includes('?') ? '&' : '?') + 'width=300' : '',
          haystack: ` ${p.title} ${(p.tags || []).join(' ')} ${p.product_type || ''} `.toLowerCase(),
        };
      });
    booksAt = Date.now();
    log(`books: ${books.length}`);
  } catch (e) {
    log('books refresh failed:', e.message);
    booksAt = Date.now() - 50 * 60e3; // retry in ~10 minutes
  }
}
function booksFor(lang) {
  if (Date.now() - booksAt > 60 * 60e3) refreshBooks();
  const words = lang.bookWords;
  // Rank: the book named after the language first, then by how early its keyword
  // appears in bookWords (the first words are the strongest match).
  const lead = ` ${lang.name.toLowerCase()} `;
  const rank = (b) => (b.haystack.startsWith(lead) ? -1 : words.findIndex((w) => b.haystack.includes(w)));
  const strong = books.filter((b) => words.some((w) => b.haystack.includes(w)))
    .sort((a, b) => rank(a) - rank(b));
  const rest = books.filter((b) => !strong.includes(b));
  return [...strong, ...rest].slice(0, 6).map((b) => ({
    title: b.title,
    price: b.price,
    mrp: b.mrp,
    image: b.image,
    match: strong.includes(b),
    url: `${STORE}/products/${b.handle}?utm_source=run.codekitab.com&utm_medium=compiler&utm_campaign=${lang.id}`,
  }));
}

// ---------- rate limit per visitor ----------
const hits = new Map(); // ip -> {min: [ts], day: [ts]}
function rateLimited(ip) {
  const now = Date.now();
  const h = hits.get(ip) || { min: [], day: [] };
  h.min = h.min.filter((t) => now - t < 60e3);
  h.day = h.day.filter((t) => now - t < 86400e3);
  if (h.min.length >= PER_MIN) return 'Too many runs in a minute. Wait a few seconds and try again.';
  if (h.day.length >= PER_DAY) return 'Daily run limit reached. Please come back tomorrow.';
  h.min.push(now); h.day.push(now);
  hits.set(ip, h);
  return null;
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, h] of hits) if (!h.day.some((t) => now - t < 86400e3)) hits.delete(ip);
}, 10 * 60e3).unref();

// Turnstile pass: one challenge per visitor per 30 minutes, kept in a signed cookie
const COOKIE_KEY = crypto.randomBytes(32);
const sign = (v) => crypto.createHmac('sha256', COOKIE_KEY).update(v).digest('base64url');
function hasPass(req, ip) {
  const m = /(?:^|;\s*)ckpass=([^;]+)/.exec(req.headers.cookie || '');
  if (!m) return false;
  const [exp, sig] = decodeURIComponent(m[1]).split('.');
  return +exp > Date.now() && sig === sign(exp + ip);
}
async function verifyTurnstile(token, ip) {
  if (!token) return false;
  const form = new URLSearchParams({ secret: TURNSTILE_SECRET, response: token, remoteip: ip });
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body: form, signal: AbortSignal.timeout(8000),
  });
  const j = await r.json().catch(() => ({}));
  return !!j.success;
}

// ---------- queue ----------
let active = 0;
const waiting = [];
function acquire() {
  if (active < MAX_ACTIVE) { active++; return Promise.resolve(); }
  if (waiting.length >= MAX_QUEUE) return null;
  return new Promise((resolve) => waiting.push(resolve));
}
function release() {
  const next = waiting.shift();
  if (next) next(); else active--;
}

// ---------- HTTP helpers ----------
function clientIp(req) {
  const real = req.headers['x-real-ip'];
  if (real) return String(real).trim();
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
  return xff.length ? xff[xff.length - 1] : req.socket.remoteAddress;
}
function send(res, status, body, headers = {}) {
  const isJson = typeof body !== 'string' && !Buffer.isBuffer(body);
  res.writeHead(status, {
    'content-type': isJson ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...headers,
  });
  res.end(isJson ? JSON.stringify(body) : body);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- pages ----------
const PUBLIC = path.join(__dirname, 'public');
const TEMPLATE = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');
const ASSET_VERSION = crypto.createHash('sha1')
  .update(['js/app.js', 'styles.css'].map((f) => { try { return fs.readFileSync(path.join(PUBLIC, f)); } catch { return ''; } }).join(''))
  .digest('hex').slice(0, 10);
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "frame-src https://challenges.cloudflare.com",
  "connect-src 'self'",
  "img-src 'self' data: https://cdn.shopify.com https://www.codekitab.com",
  `frame-ancestors ${FRAME_ANCESTORS}`,
  "base-uri 'none'",
  "form-action 'self'",
].join('; ');

function renderPage(lang) {
  const c = CONTENT[lang.id];
  const url = `${SITE}/${lang.id}`;
  const title = `Online ${lang.name} Compiler — Free, Runs on Mobile | CodeKitab`;
  const desc = `Free online ${lang.name} compiler (${lang.label}). Write, compile and run ${lang.name} code in your browser or phone, with input support and example programs. No sign-up.`;
  const config = {
    lang: lang.id,
    langs: LANGS.map((l) => ({ id: l.id, name: l.name, label: l.label, starter: l.starter, stdin: l.defaultStdin || '', seconds: l.seconds || 3 })),
    books: Object.fromEntries(LANGS.map((l) => [l.id, booksFor(l)])),
    examples: c.examples.map(([, code, stdin]) => ({ code, stdin })),
    store: STORE,
    turnstile: TURNSTILE_SITEKEY,
  };
  const faq = lang.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
  const examples = c.examples.map(([t, code], i) =>
    `<article class="ex"><div class="ex-head"><h3>${esc(t)}</h3><button type="button" class="try" data-ex="${i}">Try it</button></div><pre><code>${esc(code)}</code></pre></article>`).join('');
  const others = LANGS.filter((l) => l.id !== lang.id)
    .map((l) => `<a href="/${l.id}">Online ${esc(l.name)} compiler</a>`).join('');
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${url}#app`,
        name: `CodeKitab Online ${lang.name} Compiler`,
        url,
        description: desc,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any (web browser)',
        browserRequirements: 'Requires JavaScript',
        inLanguage: 'en-IN',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        publisher: { '@id': `${STORE}/#org` },
        image: `${SITE}/og/${lang.id}.png`,
      },
      {
        '@type': 'Organization',
        '@id': `${STORE}/#org`,
        name: 'CodeKitab',
        url: STORE,
        logo: `${SITE}/logo.svg`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'CodeKitab', item: STORE },
          { '@type': 'ListItem', position: 2, name: 'Online Compiler', item: `${SITE}/python` },
          { '@type': 'ListItem', position: 3, name: `${lang.name} Compiler`, item: url },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: lang.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ],
  };
  const nav = LANGS.map((l) => `<a href="/${l.id}"${l.id === lang.id ? ' aria-current="page"' : ''}>${esc(l.name)}</a>`).join('');
  const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
  return TEMPLATE
    .replaceAll('__TITLE__', () => esc(title))
    .replaceAll('__DESC__', () => esc(desc))
    .replaceAll('__KEYWORDS__', () => esc(c.keywords))
    .replaceAll('__CANONICAL__', () => url)
    .replaceAll('__OG_IMAGE__', () => `${SITE}/og/${lang.id}.png`)
    .replaceAll('__LANG_NAME__', () => esc(lang.name))
    .replaceAll('__LANG_LABEL__', () => esc(lang.label))
    .replaceAll('__STORE__', () => esc(STORE))
    .replaceAll('__V__', () => ASSET_VERSION)
    .replaceAll('__NAV__', () => nav)
    .replace('__INTRO__', () => esc(c.intro))
    .replace('__EXAMPLES__', () => examples)
    .replace('__OTHERS__', () => others)
    .replace('__FAQ__', () => faq)
    .replace('__LD__', () => json(ld))
    .replace('__CONFIG__', () => json(config))
    .replace('__TURNSTILE_SCRIPT__', () => TURNSTILE_SITEKEY
      ? '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script>' : '');
}

// Static files from public/, gzipped once and kept in memory.
const TYPES = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
const staticCache = new Map();
function serveStatic(req, res, pathname, versioned) {
  if (!/^\/(js\/[\w.-]+\.js|og\/[a-z]+\.png|styles\.css|logo\.svg|logo-dark\.svg|favicon\.svg|apple-touch-icon\.png)$/.test(pathname)) return false;
  let entry = staticCache.get(pathname);
  if (!entry) {
    let raw;
    try { raw = fs.readFileSync(path.join(PUBLIC, pathname)); } catch { return false; }
    const type = TYPES[path.extname(pathname)];
    entry = { raw, gz: type === 'image/png' ? null : zlib.gzipSync(raw, { level: 9 }), type };
    staticCache.set(pathname, entry);
  }
  const gzip = !!entry.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  const hashed = /^\/js\/c-/.test(pathname);
  res.writeHead(200, {
    'content-type': entry.type,
    'cache-control': hashed || versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=86400',
    'x-content-type-options': 'nosniff',
    vary: 'accept-encoding',
    ...(gzip ? { 'content-encoding': 'gzip' } : {}),
  });
  res.end(req.method === 'HEAD' ? undefined : gzip ? entry.gz : entry.raw);
  return true;
}

async function handleRun(req, res) {
  const ip = clientIp(req);
  let input;
  try { input = JSON.parse(await readBody(req, MAX_CODE * 4 + MAX_STDIN * 4 + 8192)); }
  catch { return send(res, 413, { error: 'Code is too long (max 64 KB).' }); }

  const lang = byId[input.language];
  const code = typeof input.code === 'string' ? input.code : '';
  const stdin = typeof input.stdin === 'string' ? input.stdin : '';
  if (!lang) return send(res, 400, { error: 'Unknown language.' });
  if (!code.trim()) return send(res, 400, { error: 'Write some code first.' });
  if (code.length > MAX_CODE) return send(res, 413, { error: 'Code is too long (max 64 KB).' });
  if (stdin.length > MAX_STDIN) return send(res, 413, { error: 'Input is too long (max 16 KB).' });

  const headers = {};
  if (TURNSTILE_SECRET && !hasPass(req, ip)) {
    if (!(await verifyTurnstile(input.turnstile, ip))) {
      return send(res, 403, { error: 'Please complete the quick check, then press Run again.', needCheck: true });
    }
    const exp = String(Date.now() + 30 * 60e3);
    headers['set-cookie'] = `ckpass=${encodeURIComponent(exp + '.' + sign(exp + ip))}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=1800`;
  }

  const limited = rateLimited(ip);
  if (limited) return send(res, 429, { error: limited }, headers);
  if (!ready) return send(res, 503, { error: 'The compiler is starting up. Try again in a minute.' }, headers);
  if (!installed.has(lang.pkg)) return send(res, 503, { error: `${lang.name} is still being set up. Try again in a few minutes.` }, headers);

  const slot = acquire();
  if (!slot) return send(res, 503, { error: 'The compiler is busy right now. Try again in a few seconds.' }, headers);
  await slot;
  const started = Date.now();
  try {
    const r = await pistonJson('/api/v2/execute', {
      method: 'POST',
      timeout: 30000,
      body: JSON.stringify({
        language: lang.piston.language,
        version: lang.piston.version,
        files: [{ name: lang.piston.file, content: code }],
        stdin,
      }),
    });
    if (!r.ok) {
      log('piston error', r.status, JSON.stringify(r.body).slice(0, 300));
      return send(res, 502, { error: 'The compiler could not run this. Try again.' }, headers);
    }
    const { compile, run } = r.body;
    send(res, 200, {
      compile: compile ? { output: compile.output, code: compile.code, signal: compile.signal, status: compile.status } : null,
      run: run ? { stdout: run.stdout, stderr: run.stderr, code: run.code, signal: run.signal, status: run.status, message: run.message, wall: run.wall_time, memory: run.memory } : null,
      ms: Date.now() - started,
    }, headers);
  } catch (e) {
    log('run failed', e.message);
    send(res, 504, { error: 'The run took too long.' }, headers);
  } finally {
    release();
  }
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname.replace(/\/+$/, '') || '/';
    if (req.method === 'POST' && p === '/api/run') return await handleRun(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');

    if (p === '/healthz') return send(res, 200, { ok: true, ready, runtimes: [...installed], active, waiting: waiting.length, books: books.length });
    if (serveStatic(req, res, p, url.searchParams.has('v'))) return;
    if (p === '/robots.txt') return send(res, 200, `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`, { 'cache-control': 'public, max-age=86400' });
    if (p === '/sitemap.xml') {
      const urls = LANGS.map((l) => `<url><loc>${SITE}/${l.id}</loc><lastmod>${LASTMOD}</lastmod><changefreq>weekly</changefreq><priority>${l.id === 'python' ? '1.0' : '0.8'}</priority></url>`).join('');
      return send(res, 200, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
        { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=86400' });
    }
    if (p === '/') { res.writeHead(301, { location: '/python' + url.search, 'cache-control': 'public, max-age=86400' }); return res.end(); }
    const aliases = { 'c++': 'cpp', js: 'javascript', py: 'python', sqlite: 'sql', ts: 'typescript', shell: 'bash', sh: 'bash', linux: 'bash' };
    const id = p.slice(1).toLowerCase();
    if (aliases[id]) { res.writeHead(301, { location: '/' + aliases[id] + url.search }); return res.end(); }
    if (byId[id]) {
      return send(res, 200, renderPage(byId[id]), {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=300',
        'content-security-policy': CSP,
        'referrer-policy': 'strict-origin-when-cross-origin',
        'permissions-policy': 'camera=(), microphone=(), geolocation=()',
      });
    }
    send(res, 404, 'Not found');
  } catch (e) {
    log('error', e);
    if (!res.headersSent) send(res, 500, { error: 'Something went wrong.' });
  }
}).listen(PORT, () => {
  log(`listening on ${PORT}, piston at ${PISTON}`);
  refreshBooks();
  ensurePackages();
});
