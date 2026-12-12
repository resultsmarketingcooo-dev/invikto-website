/* Invikto private dashboard: leads, call bookings and audit orders. Needs the admin key. */
(function () {
  var KEY = 'inv-admin-key', SEEN = 'inv-admin-seen', key = '', data = { leads: [], orders: [] }, tab = 'leads', filter = 'all', q = '', timer = null, firstLoad = true;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var fmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  var fmtWat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  var KINDS = { enquiry: ['Enquiry', '#00BBE4'], audit: ['Mini audit', '#7aa6b4'], report: ['PDF report', '#8b5cf6'], booking: ['Call booking', '#22c35e'], checklist: ['Checklist', '#FBB716'], onboarding: ['Onboarding', '#f97316'], chat: ['Chat', '#0ea5e9'] };
  var STAGES = ['Payment confirmed', 'Store review', 'Data review', 'Report prep', 'Delivered'];
  try { key = sessionStorage.getItem(KEY) || ''; } catch (e) {}
  async function api(body) {
    var r = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: key }, body || {})) });
    var j = await r.json().catch(function () { return { ok: false, error: 'Unexpected response' }; });
    if (!j.ok) { var e = new Error(j.error || 'Failed'); e.status = r.status; throw e; }
    return j;
  }
  function phone(l) { var m = /(?:WhatsApp|Phone\/WhatsApp)\s*:\s*([+\d][\d\s()+-]{6,})/i.exec(l.message || ''); return m ? m[1].replace(/[^\d]/g, '') : ''; }
  function toast(t) { var d = document.createElement('div'); d.className = 'ad-toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.classList.add('on'); }, 20); setTimeout(function () { d.classList.remove('on'); setTimeout(function () { d.remove(); }, 400); }, 4200); }
  function beep() { try { var a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.setValueAtTime(.12, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .5); o.start(); o.stop(a.currentTime + .5); } catch (e) {} }
  // ---------- login ----------
  function login(msg) {
    clearInterval(timer);
    $('#ad').innerHTML = '<div class="ad-login"><img src="/assets/logo.png" alt="Invikto" width="150"><h1>Dashboard</h1><p>Enter your private access key to see your leads, bookings and orders.</p><form><input id="ad-k" type="password" placeholder="Access key" autocomplete="current-password" required><button class="btn b1" type="submit">Open dashboard</button><p class="ad-err">' + esc(msg || '') + '</p></form></div>';
    $('#ad form').onsubmit = function (e) { e.preventDefault(); key = $('#ad-k').value.trim(); load(true); };
    $('#ad-k').focus();
  }
  async function load(fromLogin) {
    try {
      var j = await api();
      var prev = new Set(data.leads.map(function (l) { return l.id; }));
      data = { leads: j.leads || [], orders: j.orders || [] };
      try { sessionStorage.setItem(KEY, key); } catch (e) {}
      if (fromLogin || !$('.ad-app')) shell();
      if (!firstLoad) {
        var fresh = data.leads.filter(function (l) { return !prev.has(l.id) && l.kind !== 'audit'; });
        if (fresh.length) {
          var t = fresh.length === 1 ? 'New ' + (KINDS[fresh[0].kind] || ['lead'])[0].toLowerCase() + (fresh[0].name ? ' from ' + fresh[0].name : '') : fresh.length + ' new leads';
          toast(t); beep();
          if ('Notification' in window && Notification.permission === 'granted') try { new Notification('Invikto: ' + t); } catch (e) {}
        }
      }
      firstLoad = false; draw();
      clearInterval(timer); timer = setInterval(function () { if (!document.hidden) load(); }, 60000);
    } catch (e) {
      if (e.status === 401 || e.status === 429) { try { sessionStorage.removeItem(KEY); } catch (x) {} login(e.message); }
      else if (fromLogin || !$('.ad-app')) login(e.message); else toast('Could not refresh: ' + e.message);
    }
  }
  // ---------- layout ----------
  function shell() {
    $('#ad').innerHTML = '<div class="ad-app"><header class="ad-top"><img src="/assets/logo.png" alt="Invikto" height="30"><span class="ad-live"><i></i>Live · refreshes every minute</span><div class="ad-tools"><button type="button" class="ad-btn" id="ad-notify">Turn on alerts</button><button type="button" class="ad-btn" id="ad-refresh">Refresh</button><button type="button" class="ad-btn" id="ad-out">Log out</button></div></header>' +
      '<section class="ad-stats" id="ad-stats"></section><nav class="ad-tabs" id="ad-tabs"></nav><section id="ad-body"></section></div>';
    $('#ad-refresh').onclick = function () { load(); toast('Refreshed'); };
    $('#ad-out').onclick = function () { try { sessionStorage.removeItem(KEY); } catch (e) {} key = ''; login(); };
    var nb = $('#ad-notify');
    if (!('Notification' in window)) nb.remove(); else if (Notification.permission === 'granted') nb.textContent = 'Alerts on ✓';
    nb.onclick = function () { Notification.requestPermission().then(function (p) { nb.textContent = p === 'granted' ? 'Alerts on ✓' : 'Alerts blocked'; if (p === 'granted') toast('You will get a pop-up alert for new leads while this tab is open.'); }); };
  }
  function draw() {
    var L = data.leads, now = Date.now(), wk = now - 7 * 864e5;
    var seen = +(localStorage.getItem(SEEN) || 0);
    var real = L.filter(function (l) { return l.kind !== 'audit'; });
    var unseen = real.filter(function (l) { return new Date(l.created_at).getTime() > seen; }).length;
    document.title = (unseen ? '(' + unseen + ') ' : '') + 'Invikto dashboard';
    var upcoming = L.filter(function (l) { return l.kind === 'booking' && l.slot && new Date(l.slot).getTime() > now - 3600e3; });
    var S = [['New since last visit', unseen, unseen ? 'hot' : ''], ['Leads this week', real.filter(function (l) { return new Date(l.created_at).getTime() > wk; }).length], ['Upcoming calls', upcoming.length], ['Mini audits run (7 days)', L.filter(function (l) { return l.kind === 'audit' && new Date(l.created_at).getTime() > wk; }).length], ['Open orders', data.orders.filter(function (o) { return o.stage < 4; }).length]];
    $('#ad-stats').innerHTML = S.map(function (s, i) { return '<div class="ad-stat ' + (s[2] || '') + '" style="--i:' + i + '"><b data-n="' + s[1] + '">0</b><span>' + s[0] + '</span></div>'; }).join('');
    $('#ad-stats').querySelectorAll('b[data-n]').forEach(function (b) { var n = +b.dataset.n, t0 = performance.now(); (function f(t) { var p = Math.min(1, (t - t0) / 700); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0); });
    var T = [['leads', 'Leads', real.length], ['bookings', 'Call bookings', upcoming.length], ['orders', 'Audit orders', data.orders.length], ['audits', 'Mini audits', L.length - real.length]];
    $('#ad-tabs').innerHTML = T.map(function (t) { return '<button type="button" class="' + (tab === t[0] ? 'on' : '') + '" data-t="' + t[0] + '">' + t[1] + '<i>' + t[2] + '</i></button>'; }).join('');
    $('#ad-tabs').querySelectorAll('button').forEach(function (b) { b.onclick = function () { tab = b.dataset.t; if (tab === 'leads') { try { localStorage.setItem(SEEN, Date.now()); } catch (e) {} } draw(); }; });
    ({ leads: drawLeads, bookings: drawBookings, orders: drawOrders, audits: drawAudits })[tab]();
  }
  function leadRow(l, i) {
    var k = KINDS[l.kind] || [l.kind, '#999'], wa = phone(l), seen = +(localStorage.getItem(SEEN) || 0), isNew = new Date(l.created_at).getTime() > seen;
    var acts = (l.email ? '<a class="ad-act em" href="mailto:' + esc(l.email) + '?subject=' + encodeURIComponent('Re: your store' + (l.store_url ? ' ' + l.store_url : '')) + '">Email</a>' : '') + (wa ? '<a class="ad-act wa" target="_blank" rel="noopener" href="https://wa.me/' + wa + '">WhatsApp</a>' : '') + '<button type="button" class="ad-act" data-order="' + l.id + '">Create order</button>';
    var det = ['store_url', 'platform', 'package', 'budget', 'stage', 'audit_score', 'source_page'].filter(function (f) { return l[f] != null && l[f] !== ''; }).map(function (f) { return '<div><small>' + f.replace('_', ' ') + '</small><span>' + (f === 'store_url' ? '<a target="_blank" rel="noopener" href="' + esc(/^https?:/.test(l[f]) ? l[f] : 'https://' + l[f]) + '">' + esc(l[f]) + '</a>' : esc(l[f])) + '</span></div>'; }).join('') + (l.needs && l.needs.length ? '<div><small>needs</small><span>' + esc(l.needs.join(', ')) + '</span></div>' : '') + (l.slot ? '<div><small>call time (Lagos)</small><span>' + fmtWat.format(new Date(l.slot)) + '</span></div>' : '');
    return '<details class="ad-row" style="--i:' + Math.min(i, 20) + '"><summary><span class="ad-kind" style="--k:' + k[1] + '">' + k[0] + '</span><span class="ad-who"><b>' + esc(l.name || l.email || l.store_url || 'Anonymous') + '</b>' + (isNew ? '<em>New</em>' : '') + '<small>' + esc([l.email, l.store_url].filter(Boolean).join(' · ')) + '</small></span><time>' + fmt.format(new Date(l.created_at)) + '</time></summary><div class="ad-det"><div class="ad-grid">' + det + '</div>' + (l.message ? '<p class="ad-msg">' + esc(l.message) + '</p>' : '') + '<div class="ad-acts">' + acts + '</div></div></details>';
  }
  function bindOrderButtons(root) { root.querySelectorAll('[data-order]').forEach(function (b) { b.onclick = function () { var l = data.leads.find(function (x) { return String(x.id) === b.dataset.order; }); tab = 'orders'; draw(); orderForm({ client_name: l.name, client_email: l.email, store_url: l.store_url, plan: (/Plan: ([^.\n]+)/.exec(l.message || '') || [])[1] || l.package || '' }); }; }); }
  function drawLeads() {
    var L = data.leads.filter(function (l) { return l.kind !== 'audit'; });
    var kinds = ['all'].concat(Object.keys(KINDS).filter(function (k) { return k !== 'audit' && L.some(function (l) { return l.kind === k; }); }));
    var rows = L.filter(function (l) { return (filter === 'all' || l.kind === filter) && (!q || JSON.stringify(l).toLowerCase().indexOf(q) >= 0); });
    $('#ad-body').innerHTML = '<div class="ad-bar"><div class="ad-chips">' + kinds.map(function (k) { return '<button type="button" class="' + (filter === k ? 'on' : '') + '" data-k="' + k + '">' + (k === 'all' ? 'All' : KINDS[k][0]) + '</button>'; }).join('') + '</div><input id="ad-q" type="search" placeholder="Search name, email, store…" value="' + esc(q) + '"><button type="button" class="ad-btn" id="ad-csv">Export CSV</button></div>' +
      (rows.length ? '<div class="ad-list">' + rows.map(leadRow).join('') + '</div>' : '<div class="ad-empty">No leads yet. They will appear here as soon as someone fills in a form.</div>');
    $('#ad-body').querySelectorAll('.ad-chips button').forEach(function (b) { b.onclick = function () { filter = b.dataset.k; drawLeads(); }; });
    var qi = $('#ad-q'); qi.oninput = function () { q = qi.value.trim().toLowerCase(); var pos = qi.selectionStart; drawLeads(); var n = $('#ad-q'); n.focus(); n.setSelectionRange(pos, pos); };
    $('#ad-csv').onclick = function () { csv(rows); };
    bindOrderButtons($('#ad-body'));
  }
  function drawBookings() {
    var now = Date.now(), B = data.leads.filter(function (l) { return l.kind === 'booking' && l.slot; }).sort(function (a, b) { return new Date(a.slot) - new Date(b.slot); });
    var up = B.filter(function (l) { return new Date(l.slot).getTime() > now - 3600e3; }), past = B.filter(function (l) { return new Date(l.slot).getTime() <= now - 3600e3; }).reverse();
    function card(l) { var wa = phone(l); return '<div class="ad-call"><div class="ad-when"><b>' + fmtWat.format(new Date(l.slot)) + '</b><small>Lagos time</small></div><div class="ad-who"><b>' + esc(l.name) + '</b><small>' + esc([l.email, l.store_url, l.stage].filter(Boolean).join(' · ')) + '</small></div><div class="ad-acts">' + (wa ? '<a class="ad-act wa" target="_blank" rel="noopener" href="https://wa.me/' + wa + '?text=' + encodeURIComponent('Hi ' + (l.name || '').split(' ')[0] + ', this is Invikto. Confirming our call on ' + fmtWat.format(new Date(l.slot)) + ' (Lagos time). Here is the call link: ') + '">Confirm on WhatsApp</a>' : '') + (l.email ? '<a class="ad-act em" href="mailto:' + esc(l.email) + '?subject=' + encodeURIComponent('Your call with Invikto') + '&body=' + encodeURIComponent('Hi ' + (l.name || '').split(' ')[0] + ',\n\nConfirming our call on ' + fmtWat.format(new Date(l.slot)) + ' (Lagos time).\nCall link: \n\nSpeak soon,\nInvikto') + '">Confirm by email</a>' : '') + '</div></div>'; }
    $('#ad-body').innerHTML = '<h3 class="ad-h">Upcoming calls</h3>' + (up.length ? up.map(card).join('') : '<div class="ad-empty">No upcoming calls yet. Bookings from the /book page appear here.</div>') + (past.length ? '<h3 class="ad-h">Past calls</h3>' + past.slice(0, 30).map(card).join('') : '');
  }
  function drawAudits() {
    var A = data.leads.filter(function (l) { return l.kind === 'audit'; });
    $('#ad-body').innerHTML = '<p class="ad-note">Every store scanned with the free mini store audit. These visitors did not leave contact details, but you can see which stores are interested.</p>' + (A.length ? '<div class="ad-list">' + A.map(function (l, i) { return '<div class="ad-mini" style="--i:' + Math.min(i, 20) + '"><span class="ad-score s' + (l.audit_score >= 75 ? 'g' : l.audit_score >= 45 ? 'm' : 'b') + '">' + (l.audit_score == null ? '–' : l.audit_score) + '</span><a target="_blank" rel="noopener" href="' + esc(/^https?:/.test(l.store_url || '') ? l.store_url : 'https://' + (l.store_url || '')) + '">' + esc((l.store_url || '').replace(/^https?:\/\//, '')) + '</a><small>' + esc(l.platform || '') + '</small><time>' + fmt.format(new Date(l.created_at)) + '</time></div>'; }).join('') + '</div>' : '<div class="ad-empty">No mini audits yet.</div>');
  }
  function code() { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = 'INV-'; var r = crypto.getRandomValues(new Uint32Array(8)); for (var i = 0; i < 8; i++) { s += a[r[i] % a.length]; if (i === 3) s += '-'; } return s; }
  function trackMsg(o) { return 'Hi ' + ((o.client_name || '').split(' ')[0] || 'there') + ', thank you for your order. You can follow your audit here: ' + location.origin + '/track?code=' + o.code; }
  function drawOrders() {
    var O = data.orders;
    $('#ad-body').innerHTML = '<div class="ad-bar"><p class="ad-note" style="margin:0">Create an order when a client pays, then move it forward. Clients see each step at /track with their code.</p><button type="button" class="btn b1" id="ad-new">+ New order</button></div><div id="ad-form"></div>' +
      (O.length ? O.map(function (o) {
        var wa = '', link = location.origin + '/track?code=' + o.code;
        return '<div class="ad-order"><div class="ad-oh"><div><b>' + esc(o.client_name || 'Client') + '</b> <code>' + esc(o.code) + '</code><small>' + esc([o.plan, o.client_email, o.store_url].filter(Boolean).join(' · ')) + '</small></div><div class="ad-acts"><button type="button" class="ad-act" data-copy="' + esc(link) + '">Copy tracking link</button>' + (o.client_email ? '<a class="ad-act em" href="mailto:' + esc(o.client_email) + '?subject=' + encodeURIComponent('Your Invikto audit: ' + o.code) + '&body=' + encodeURIComponent(trackMsg(o)) + '">Email link</a>' : '') + '<a class="ad-act wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(trackMsg(o)) + '">Share on WhatsApp</a><button type="button" class="ad-act" data-edit="' + esc(o.code) + '">Edit</button></div></div>' +
          '<ol class="ad-stages">' + STAGES.map(function (s, i) { return '<li><button type="button" class="' + (i < o.stage ? 'done' : i === o.stage ? 'now' : '') + '" data-code="' + esc(o.code) + '" data-stage="' + i + '"><span>' + (i <= o.stage ? '✓' : i + 1) + '</span>' + s + '</button></li>'; }).join('') + '</ol>' + (o.note ? '<p class="ad-msg">Note to client: ' + esc(o.note) + '</p>' : '') + '</div>';
      }).join('') : '<div class="ad-empty">No orders yet. Press "New order" when a client pays.</div>');
    $('#ad-new').onclick = function () { orderForm({}); };
    $('#ad-body').querySelectorAll('[data-copy]').forEach(function (b) { b.onclick = function () { navigator.clipboard.writeText(b.dataset.copy).then(function () { toast('Tracking link copied'); }); }; });
    $('#ad-body').querySelectorAll('[data-edit]').forEach(function (b) { b.onclick = function () { orderForm(data.orders.find(function (o) { return o.code === b.dataset.edit; })); }; });
    $('#ad-body').querySelectorAll('[data-stage]').forEach(function (b) { b.onclick = async function () { var o = data.orders.find(function (x) { return x.code === b.dataset.code; }); var n = Object.assign({}, o, { stage: +b.dataset.stage }); b.classList.add('busy'); try { await api({ action: 'save_order', order: n }); toast('Moved to: ' + STAGES[n.stage]); load(); } catch (e) { toast(e.message); b.classList.remove('busy'); } }; });
  }
  function orderForm(o) {
    o = o || {}; var isNew = !o.code; var c = o.code || code();
    var plans = (window.INVIKTO_PLANS ? window.INVIKTO_PLANS.audit.concat(window.INVIKTO_PLANS.fix) : []).map(function (p) { return p.name + ' ($' + p.price.toLocaleString('en-US') + ')'; });
    $('#ad-form').innerHTML = '<form class="ad-of"><h3>' + (isNew ? 'New order' : 'Edit order') + ' <code>' + c + '</code></h3><div class="ad-g2"><label>Client name<input name="client_name" value="' + esc(o.client_name) + '" required></label><label>Client email<input name="client_email" type="email" value="' + esc(o.client_email) + '"></label><label>Store link<input name="store_url" value="' + esc(o.store_url) + '"></label><label>Plan<input name="plan" list="ad-plans" value="' + esc(o.plan) + '"><datalist id="ad-plans">' + plans.map(function (p) { return '<option value="' + esc(p) + '">'; }).join('') + '</datalist></label><label>Step<select name="stage">' + STAGES.map(function (s, i) { return '<option value="' + i + '"' + ((o.stage || 0) === i ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label><label>Note to client (shown on their tracking page)<input name="note" value="' + esc(o.note) + '" maxlength="300"></label></div><div class="ad-acts"><button class="btn b1" type="submit">Save order</button><button class="btn b2" type="button" id="ad-cancel">Cancel</button></div></form>';
    var f = $('#ad-form form'); f.scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('#ad-cancel').onclick = function () { $('#ad-form').innerHTML = ''; };
    f.onsubmit = async function (e) { e.preventDefault(); var fd = new FormData(f), n = { code: c }; fd.forEach(function (v, k) { n[k] = v; }); n.stage = +n.stage; try { await api({ action: 'save_order', order: n }); toast('Order saved'); $('#ad-form').innerHTML = ''; load(); } catch (er) { toast(er.message); } };
  }
  function csv(rows) {
    var cols = ['created_at', 'kind', 'name', 'email', 'store_url', 'platform', 'package', 'budget', 'stage', 'audit_score', 'slot', 'needs', 'message', 'source_page'];
    var s = cols.join(',') + '\n' + rows.map(function (l) { return cols.map(function (c) { var v = l[c]; if (Array.isArray(v)) v = v.join('; '); v = v == null ? '' : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv' })); a.download = 'invikto-leads-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
  }
  if (key) load(true); else login();
})();
