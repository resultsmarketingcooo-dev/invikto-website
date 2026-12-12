// PayPal checkout: creates and captures orders on the server, so prices cannot be changed in the browser.
// Needs these Vercel environment variables: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_ENV ("live" or "sandbox"), INVIKTO_ADMIN_KEY.
const PLANS = require('./_plans');
const { rpc, body } = require('./_sb');
const BASE = () => (process.env.PAYPAL_ENV === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com');
const enabled = () => !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
async function token() {
  const r = await fetch(BASE() + '/v1/oauth2/token', { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(process.env.PAYPAL_CLIENT_ID + ':' + process.env.PAYPAL_CLIENT_SECRET).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
  const j = await r.json(); if (!r.ok) throw new Error('PayPal sign-in failed'); return j.access_token;
}
const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
function code() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = 'INV-'; for (let i = 0; i < 8; i++) { s += a[Math.floor(Math.random() * a.length)]; if (i === 3) s += '-'; } return s; }
async function saveLead(row) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_ANON_KEY;
  await fetch(url + '/rest/v1/leads', { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row) });
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ ok: true, enabled: enabled(), clientId: enabled() ? process.env.PAYPAL_CLIENT_ID : null, env: process.env.PAYPAL_ENV === 'sandbox' ? 'sandbox' : 'live' });
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  if (!enabled()) return res.status(503).json({ ok: false, error: 'Online payment is not switched on yet. Please message us to pay.' });
  const b = body(req), plan = PLANS[b.plan];
  if (!plan) return res.status(400).json({ ok: false, error: 'Please choose a plan.' });
  const buyer = { name: clip(b.name, 200), email: clip(b.email, 320), store: clip(b.store, 500), notes: clip(b.notes, 1000) };
  try {
    const t = await token();
    if (b.action === 'create') {
      if (!buyer.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyer.email)) return res.status(400).json({ ok: false, error: 'Please add your name and a valid email.' });
      const r = await fetch(BASE() + '/v2/checkout/orders', { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{ reference_id: 'invikto', description: ('Marketing with Invikto: ' + plan.name).slice(0, 127), amount: { currency_code: 'USD', value: plan.price.toFixed(2) } }],
        payment_source: { paypal: { experience_context: { brand_name: 'Marketing with Invikto', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' } } },
      }) });
      const j = await r.json(); if (!r.ok) { console.error('create', JSON.stringify(j).slice(0, 500)); throw new Error('Could not start the payment'); }
      return res.status(200).json({ ok: true, id: j.id });
    }
    if (b.action === 'capture') {
      const id = clip(b.orderID, 64); if (!/^[A-Z0-9]+$/.test(id)) return res.status(400).json({ ok: false, error: 'Invalid payment reference.' });
      const r = await fetch(BASE() + '/v2/checkout/orders/' + id + '/capture', { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' } });
      const j = await r.json();
      const cap = j && j.purchase_units && j.purchase_units[0] && j.purchase_units[0].payments && j.purchase_units[0].payments.captures && j.purchase_units[0].payments.captures[0];
      if (!r.ok || j.status !== 'COMPLETED' || !cap) { console.error('capture', JSON.stringify(j).slice(0, 500)); return res.status(402).json({ ok: false, error: 'The payment did not go through. Please try again or use another method.' }); }
      if (cap.amount.currency_code !== 'USD' || Number(cap.amount.value) !== plan.price) { console.error('amount mismatch', cap.amount); return res.status(400).json({ ok: false, error: 'The amount paid does not match the plan. Please contact us.' }); }
      const c = code();
      const payerEmail = (j.payer && j.payer.email_address) || buyer.email;
      try { await rpc('admin_save_order', { p_token: process.env.INVIKTO_ADMIN_KEY || '', p_code: c, p_client_name: buyer.name || null, p_client_email: buyer.email || payerEmail, p_store_url: buyer.store || null, p_plan: b.plan, p_stage: 0, p_note: 'Payment received. Our team will be in touch within 24 hours.' }); } catch (e) { console.error('order save failed', e.message); }
      try { await saveLead({ kind: 'payment', name: buyer.name || null, email: buyer.email || payerEmail, store_url: buyer.store || null, package: b.plan, message: `PAID $${plan.price} via PayPal. Capture ID: ${cap.id}. Order code: ${c}. PayPal payer: ${payerEmail}. Notes: ${buyer.notes}`, source_page: '/checkout' }); } catch (e) { console.error('lead save failed', e.message); }
      return res.status(200).json({ ok: true, code: c, captureId: cap.id, amount: plan.price, plan: b.plan });
    }
    return res.status(400).json({ ok: false, error: 'Unknown request.' });
  } catch (e) { console.error('paypal error', e.message); return res.status(502).json({ ok: false, error: e.message || 'Payment error. Please try again.' }); }
};
