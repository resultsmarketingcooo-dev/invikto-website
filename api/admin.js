// Private dashboard API: needs the admin key. Lists leads and orders, and saves orders.
const { rpc, body } = require('./_sb');
const tries = new Map();
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  const t = tries.get(ip) || { n: 0, at: Date.now() };
  if (Date.now() - t.at > 15 * 60 * 1000) { t.n = 0; t.at = Date.now(); }
  if (t.n >= 20) return res.status(429).json({ ok: false, error: 'Too many attempts. Try again in 15 minutes.' });
  const b = body(req), token = String(b.token || '').slice(0, 200);
  try {
    if (b.action === 'save_order') {
      const o = b.order || {}, s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : null) || null;
      const code = s(o.code, 40);
      if (!code || !/^[A-Z0-9-]{6,40}$/i.test(code)) return res.status(400).json({ ok: false, error: 'Invalid order code.' });
      const r = await rpc('admin_save_order', { p_token: token, p_code: code, p_client_name: s(o.client_name, 200), p_client_email: s(o.client_email, 320), p_store_url: s(o.store_url, 500), p_plan: s(o.plan, 120), p_stage: Math.max(0, Math.min(4, parseInt(o.stage, 10) || 0)), p_note: s(o.note, 1000) });
      return res.status(200).json({ ok: true, order: r });
    }
    const [leads, orders] = await Promise.all([rpc('admin_leads', { p_token: token }), rpc('admin_orders', { p_token: token })]);
    t.n = 0; tries.set(ip, t);
    return res.status(200).json({ ok: true, leads, orders });
  } catch (e) {
    if (/not allowed/i.test(e.message)) { t.n++; tries.set(ip, t); return res.status(401).json({ ok: false, error: 'That access key is not right.' }); }
    console.error('admin error', e.message);
    return res.status(502).json({ ok: false, error: 'Could not load data. Please try again.' });
  }
};
