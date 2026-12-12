# Marketing with Invikto website

Static multi-page site with Vercel Functions, deployed on Vercel.

- `index.html` and the other `.html` files: pages (clean URLs via `vercel.json`)
- `api/lead.js`: saves form submissions to the Supabase `leads` table
- `api/audit.js`: instant store audit (homepage checks + Google PageSpeed)
- `assets/common.js`: cookie consent, menu, and the slot for Meta Pixel / GA4 / TikTok Pixel IDs

Environment variables (set in Vercel): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, optional `PAGESPEED_API_KEY`.
