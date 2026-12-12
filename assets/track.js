/* Audit progress tracker: clients enter their order code to see where their audit is. */
(function () {
  var f = document.getElementById('tk-f'), out = document.getElementById('tk-out'); if (!f) return;
  var STAGES = [['Payment confirmed', 'We have received your payment and your audit is booked in.'], ['Store review in progress', 'Our team is going through your store page by page.'], ['Data and analytics review', 'We are checking your tracking, traffic and where visitors drop off.'], ['Report being prepared', 'We are writing up everything we found and your fix plan.'], ['Report delivered', 'Your full store audit is ready. Check your email or WhatsApp.']];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var fmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  async function look(code) {
    var b = document.getElementById('tk-b'), m = document.getElementById('tk-m');
    b.disabled = true; b.textContent = 'Checking…'; m.textContent = ''; out.innerHTML = '';
    try {
      var r = await fetch('/api/public?what=track&code=' + encodeURIComponent(code)), j = await r.json();
      if (!j.ok) throw new Error(j.error);
      var o = j.order, pct = o.stage / (STAGES.length - 1) * 100;
      out.innerHTML = '<div class="tk-card"><div class="tk-head"><div><small>Order ' + esc(o.code) + '</small><h2>' + (o.first_name ? 'Hi ' + esc(o.first_name) + ', ' : '') + (o.stage >= 4 ? 'your audit is ready' : 'your audit is in progress') + '</h2><p>' + esc(o.plan || 'Full store audit') + ' · Last update ' + fmt.format(new Date(o.updated_at)) + '</p></div><div class="tk-pct" style="--p:' + pct + '%"><b>' + Math.round(pct) + '%</b><small>complete</small></div></div>' +
        '<ol class="tk-steps" style="--p:' + pct + '%">' + STAGES.map(function (s, i) { return '<li class="' + (i < o.stage ? 'done' : i === o.stage ? 'now' : '') + '" style="--i:' + i + '"><span class="dot">' + (i < o.stage || (i === o.stage && o.stage >= 4) ? '✓' : i + 1) + '</span><div><b>' + s[0] + '</b><p>' + s[1] + '</p></div></li>'; }).join('') + '</ol>' +
        (o.note ? '<div class="tk-note"><b>Note from our team</b><p>' + esc(o.note) + '</p></div>' : '') + '</div>';
      requestAnimationFrame(function () { setTimeout(function () { var s = out.querySelector('.tk-steps'); if (s) s.classList.add('go'); }, 60); });
      history.replaceState(null, '', '/track?code=' + encodeURIComponent(o.code));
    } catch (e) { m.textContent = e.message || 'Something went wrong. Please try again.'; }
    b.disabled = false; b.textContent = 'Track my audit';
  }
  f.onsubmit = function (e) { e.preventDefault(); var c = document.getElementById('tk-c').value.trim(); if (c) look(c); };
  var q = new URLSearchParams(location.search).get('code'); if (q) { document.getElementById('tk-c').value = q; look(q); }
})();
