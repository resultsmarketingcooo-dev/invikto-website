// Public data with no personal details: audit counter, booked call slots, and order tracking by code.
const { rpc } = require('./_sb');
module.exports = async (req, res) => {
  const what = String((req.query && req.query.what) || '');
  try {
    if (what === 'stats') {
      res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
      return res.status(200).json({ ok: true, ...(await rpc('audit_stats')) });
    }
    if (what === 'slots') {
      res.setHeader('Cache-Control', 'no-store');
      const s = await rpc('booked_slots');
      return res.status(200).json({ ok: true, booked: (s || []).map(x => new Date(x).toISOString()) });
    }
    if (what === 'track') {
      res.setHeader('Cache-Control', 'no-store');
      const code = String(req.query.code || '').trim().toUpperCase();
      if (!/^[A-Z0-9-]{6,40}$/.test(code)) return res.status(400).json({ ok: false, error: 'Please enter the order code we sent you.' });
      const o = await rpc('track_order', { p_code: code });
      if (!o) return res.status(404).json({ ok: false, error: 'We could not find that order code. Check it and try again.' });
      return res.status(200).json({ ok: true, order: o });
    }
    return res.status(400).json({ ok: false, error: 'Unknown request.' });
  } catch (e) {
    console.error('public api error', e.message);
    return res.status(502).json({ ok: false, error: 'Something went wrong. Please try again.' });
  }
};
