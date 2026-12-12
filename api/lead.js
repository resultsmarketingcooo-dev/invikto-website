// Saves website leads (enquiries, audit requests, checklist sign-ups, chat) to Supabase.
const KINDS = ['enquiry', 'audit', 'checklist', 'chat', 'onboarding'];
const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : null) || null;

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }

  // Honeypot: real visitors never fill this hidden field.
  if (b.company_website) return res.status(200).json({ ok: true });

  const kind = KINDS.includes(b.kind) ? b.kind : 'enquiry';
  const email = clip(b.email, 320);
  if ((kind === 'enquiry' || kind === 'checklist' || kind === 'onboarding') && (!email || !/^\S+@\S+\.\S+$/.test(email))) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  }
  if ((kind === 'enquiry' || kind === 'onboarding') && !clip(b.name, 200)) {
    return res.status(400).json({ ok: false, error: 'Please enter your name.' });
  }

  const row = {
    kind,
    name: clip(b.name, 200),
    email,
    store_url: clip(b.store_url, 500),
    platform: clip(b.platform, 100),
    stage: clip(b.stage, 100),
    needs: Array.isArray(b.needs) ? b.needs.filter(x => typeof x === 'string').slice(0, 20).map(x => x.slice(0, 60)) : null,
    budget: clip(b.budget, 100),
    package: clip(b.package, 100),
    message: clip(b.message, 5000),
    audit_score: Number.isFinite(+b.audit_score) && b.audit_score !== null && b.audit_score !== '' ? Math.max(0, Math.min(100, Math.round(+b.audit_score))) : null,
    source_page: clip(b.source_page, 300),
  };

  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return res.status(500).json({ ok: false, error: 'Lead storage is not configured.' });

  try {
    const r = await fetch(`${url}/rest/v1/leads`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
    if (!r.ok) {
      console.error('Supabase insert failed', r.status, await r.text());
      return res.status(502).json({ ok: false, error: 'We could not save your request. Please try again.' });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('Lead error', e);
    return res.status(502).json({ ok: false, error: 'We could not save your request. Please try again.' });
  }
};
