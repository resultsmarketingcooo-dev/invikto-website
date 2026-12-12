// Instant store audit: fetches a store's homepage and Google PageSpeed data, then scores it.
const dns = require('dns').promises;
const net = require('net');

const isPrivate = ip => {
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v.startsWith('::ffff:')) return isPrivate(v.slice(7));
    return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80');
  }
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
};

async function safeUrl(raw) {
  let u;
  try { u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw); } catch { return null; }
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return null;
  if (u.port && !['80', '443'].includes(u.port)) return null;
  const host = u.hostname;
  if (!host.includes('.') || host.endsWith('.local') || host.endsWith('.internal')) return null;
  try {
    const addrs = await dns.lookup(host, { all: true });
    if (!addrs.length || addrs.some(a => isPrivate(a.address))) return null;
  } catch { return null; }
  return u;
}

async function fetchPage(u) {
  let cur = u;
  for (let hop = 0; hop < 4; hop++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 9000);
    const start = Date.now();
    let r;
    try {
      r = await fetch(cur, { redirect: 'manual', signal: ctrl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; InviktoStoreAudit/1.0)', Accept: 'text/html' } });
    } finally { clearTimeout(t); }
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
      const next = await safeUrl(new URL(r.headers.get('location'), cur).toString());
      if (!next) throw new Error('blocked redirect');
      cur = next; continue;
    }
    const reader = r.body.getReader(); let size = 0; const chunks = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length; chunks.push(value);
      if (size > 3_000_000) { reader.cancel(); break; }
    }
    const html = Buffer.concat(chunks.map(c => Buffer.from(c))).toString('utf8');
    return { html, status: r.status, finalUrl: cur.toString(), ms: Date.now() - start, size };
  }
  throw new Error('too many redirects');
}

async function pageSpeed(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 45000);
  try {
    const key = process.env.PAGESPEED_API_KEY ? `&key=${process.env.PAGESPEED_API_KEY}` : '';
    const r = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}&strategy=mobile&category=performance${key}`, { signal: ctrl.signal });
    if (!r.ok) return null;
    const j = await r.json();
    const lh = j.lighthouseResult; if (!lh) return null;
    const a = lh.audits || {};
    return {
      score: Math.round((lh.categories.performance.score || 0) * 100),
      lcp: a['largest-contentful-paint']?.displayValue || null,
      cls: a['cumulative-layout-shift']?.displayValue || null,
      tbt: a['total-blocking-time']?.displayValue || null,
    };
  } catch { return null; } finally { clearTimeout(t); }
}

const has = (html, re) => re.test(html);

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  const raw = typeof b.url === 'string' ? b.url.trim().slice(0, 300) : '';
  const u = raw && await safeUrl(raw);
  if (!u) return res.status(400).json({ ok: false, error: 'Please enter a valid public store address, like yourstore.com' });

  const [page, speed] = await Promise.all([
    fetchPage(u).catch(() => null),
    pageSpeed(u.toString()),
  ]);
  if (!page || !page.html) return res.status(422).json({ ok: false, error: 'We could not reach that store. Check the address and try again.' });

  const h = page.html;
  const lower = h.toLowerCase();
  const title = (h.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || '';
  const desc = (h.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i) || h.match(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i) || [])[1] || '';
  const imgs = h.match(/<img\b[^>]*>/gi) || [];
  const noAlt = imgs.filter(t => !/\balt=["'][^"']+["']/i.test(t)).length;
  const scripts = (h.match(/<script\b/gi) || []).length;

  const platform = has(lower, /cdn\.shopify\.com|shopify\.theme|myshopify\.com/) ? 'Shopify'
    : has(lower, /woocommerce|wp-content/) ? 'WooCommerce / WordPress'
    : has(lower, /wixstatic\.com|wix\.com/) ? 'Wix'
    : has(lower, /squarespace/) ? 'Squarespace'
    : has(lower, /bigcommerce/) ? 'BigCommerce' : 'Unknown';

  const C = [];
  const add = (group, label, ok, warn, fix, service, weight = 1) => C.push({ group, label, status: ok ? 'pass' : warn ? 'warn' : 'fail', fix: ok ? null : fix, service, weight });

  // Speed
  if (speed) add('Speed', `Mobile speed score: ${speed.score}/100`, speed.score >= 70, speed.score >= 40, 'Compress images, remove unused apps and scripts, and lazy-load below-the-fold content.', 'SEO & website optimization', 3);
  add('Speed', `Homepage size: ${(page.size / 1024 / 1024).toFixed(1)} MB`, page.size < 1_200_000, page.size < 2_500_000, 'Your homepage HTML is heavy. Trim sections, apps and inline code.', 'SEO & website optimization');
  add('Speed', `${scripts} scripts load on the homepage`, scripts <= 40, scripts <= 70, 'Too many scripts slow your store. Remove apps you no longer use.', 'Shopify store design & optimization');
  // Tracking
  add('Tracking', 'Meta Pixel detected', has(lower, /connect\.facebook\.net|fbq\(/), false, 'Install the Meta Pixel and Conversions API so Facebook and Instagram ads can optimise for sales.', 'Meta Ads management', 2);
  add('Tracking', 'Google Analytics / Tag Manager detected', has(lower, /googletagmanager\.com|gtag\(|google-analytics\.com/), false, 'Add Google Analytics 4 to see where shoppers come from and where they drop off.', 'Google Ads & search marketing', 2);
  add('Tracking', 'TikTok Pixel detected', has(lower, /analytics\.tiktok\.com|ttq\./), true, 'Add the TikTok Pixel before running TikTok ads.', 'TikTok marketing & ads', 0.5);
  // SEO
  add('SEO', title ? `Page title: “${title.slice(0, 70)}”` : 'Page title is missing', title.length >= 15 && title.length <= 70, !!title, 'Write a clear page title of 15–70 characters that includes what you sell.', 'SEO & website optimization');
  add('SEO', desc ? 'Meta description present' : 'Meta description is missing', desc.length >= 50 && desc.length <= 170, !!desc, 'Add a 50–160 character meta description that sells the click from Google.', 'SEO & website optimization');
  add('SEO', 'Main heading (H1) on the homepage', has(h, /<h1[\s>]/i), false, 'Add one clear H1 heading that says what your store sells.', 'SEO & website optimization');
  add('SEO', 'Structured data for Google', has(lower, /application\/ld\+json/), false, 'Add product and organisation structured data so Google can show rich results.', 'SEO & website optimization');
  add('SEO', imgs.length ? `${imgs.length - noAlt} of ${imgs.length} images have alt text` : 'No images found on homepage', !imgs.length || noAlt / imgs.length < 0.2, noAlt / Math.max(1, imgs.length) < 0.5, 'Add descriptive alt text to product images for SEO and accessibility.', 'SEO & website optimization', 0.5);
  // Trust & conversion
  add('Trust & conversion', 'Secure connection (HTTPS)', page.finalUrl.startsWith('https://'), false, 'Turn on SSL so browsers do not warn shoppers your store is unsafe.', 'eCommerce store setup & configuration', 2);
  add('Trust & conversion', 'Mobile viewport set', has(lower, /name=["']viewport["']/), false, 'Add a mobile viewport tag so your store displays properly on phones.', 'Website redesign & revamp', 2);
  add('Trust & conversion', 'Product reviews app detected', has(lower, /judge\.me|judgeme|loox|yotpo|okendo|stamped\.io|reviews\.io|trustpilot/), false, 'Show customer reviews on product pages; they are one of the strongest drivers of conversion.', 'Conversion rate optimization (CRO)', 1.5);
  add('Trust & conversion', 'Social sharing preview (Open Graph)', has(lower, /property=["']og:image["']/), false, 'Add Open Graph tags so links to your store look good when shared on social media.', 'Social media marketing & management', 0.5);
  // Retention
  add('Email & retention', 'Email marketing platform detected', has(lower, /klaviyo|omnisend|mailchimp|privy|attentive|shopify-email|postscript/), false, 'Connect an email platform and set up welcome, abandoned-cart and post-purchase flows.', 'Email marketing & automation', 1.5);
  add('Email & retention', 'Email sign-up form on homepage', has(lower, /type=["']email["']/), false, 'Add a newsletter or discount sign-up so visitors who are not ready to buy stay in touch.', 'Email marketing & automation');

  const tot = C.reduce((a, c) => a + c.weight, 0);
  const got = C.reduce((a, c) => a + c.weight * (c.status === 'pass' ? 1 : c.status === 'warn' ? 0.5 : 0), 0);
  const score = Math.round(got / tot * 100);

  // Record the audit request (URL and score only) as a lead.
  try {
    if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
      await fetch(`${process.env.SUPABASE_URL}/rest/v1/leads`, {
        method: 'POST',
        headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: `Bearer ${process.env.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ kind: 'audit', store_url: page.finalUrl.slice(0, 500), platform, audit_score: score, source_page: '/audit' }),
      });
    }
  } catch {}

  // Mini audit: scores per area plus a preview of the top 2 issues. Everything else stays for the full audit.
  const groups = {};
  C.forEach(c => { const g = groups[c.group] = groups[c.group] || { pass: 0, total: 0, pts: 0, w: 0 }; g.total++; g.w += c.weight; if (c.status === 'pass') g.pass++; g.pts += c.weight * (c.status === 'pass' ? 1 : c.status === 'warn' ? .5 : 0); });
  Object.values(groups).forEach(g => { g.score = Math.round(g.pts / g.w * 100); delete g.pts; delete g.w; });
  const issues = C.filter(c => c.status !== 'pass').sort((a, b) => (a.status === 'fail' ? 0 : 1) - (b.status === 'fail' ? 0 : 1) || b.weight - a.weight);
  const issueTitle = c => {
    const L = c.label, fixed = {
      'Main heading (H1) on the homepage': 'No main heading (H1) on the homepage',
      'Structured data for Google': 'No structured data for Google',
      'Secure connection (HTTPS)': 'No secure connection (HTTPS)',
      'Mobile viewport set': 'Mobile viewport missing',
      'Meta description present': 'Meta description needs work',
      'Social sharing preview (Open Graph)': 'No social sharing preview',
      'Email sign-up form on homepage': 'No email sign-up form on homepage',
    };
    if (fixed[L]) return fixed[L];
    if (/ detected$/.test(L)) return L.replace(/ detected$/, ' not detected');
    return L;
  };
  const preview = issues.slice(0, 2).map(c => ({ group: c.group, label: issueTitle(c), fix: c.fix, service: c.service, status: c.status }));
  const locked = issues.slice(2).map(c => ({ group: c.group, status: c.status }));
  return res.status(200).json({ ok: true, url: page.finalUrl, platform, score, speed: speed ? { score: speed.score } : null, responseMs: page.ms, groups, issueCount: issues.length, preview, locked });
};
