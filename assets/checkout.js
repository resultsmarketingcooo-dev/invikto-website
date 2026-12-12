/* Checkout: plan summary, buyer details and PayPal / card buttons. Falls back to WhatsApp and email until PayPal is connected. */
(function () {
  var root = document.getElementById('co'); if (!root || !window.INVIKTO_PLANS) return;
  var P = window.INVIKTO_PLANS, all = P.audit.map(function (p) { return Object.assign({ kind: 'Full store audit' }, p); }).concat(P.fix.map(function (p) { return Object.assign({ kind: 'Store fix plan' }, p); }));
  var label = function (p) { return p.name + ' ($' + p.price.toLocaleString('en-US') + ')'; };
  var q = new URLSearchParams(location.search).get('plan'), cur = all.find(function (p) { return label(p) === q; }) || all[1];
  var $ = function (s) { return root.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var sel = $('#co-plan');
  sel.innerHTML = '<optgroup label="Full store audit">' + P.audit.map(function (p) { return '<option>' + esc(label(p)) + '</option>'; }).join('') + '</optgroup><optgroup label="Store fix plans">' + P.fix.map(function (p) { return '<option>' + esc(label(p)) + '</option>'; }).join('') + '</optgroup>';
  sel.value = label(cur);
  function summary() {
    $('#co-sum').innerHTML = '<span class="co-kind">' + esc(cur.kind) + '</span><h2>' + esc(cur.name) + '</h2><div class="co-price"><b>$' + cur.price.toLocaleString('en-US') + '</b><span>USD · one-time payment</span></div><ul>' + cur.feats.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>';
    $('#co-total').textContent = '$' + cur.price.toLocaleString('en-US') + '.00';
    history.replaceState(null, '', '/checkout?plan=' + encodeURIComponent(label(cur)));
    renderFallback();
  }
  sel.onchange = function () { cur = all.find(function (p) { return label(p) === sel.value; }); summary(); };
  function buyer() { return { name: $('#co-n').value.trim(), email: $('#co-e').value.trim(), store: $('#co-s').value.trim(), notes: $('#co-x').value.trim() }; }
  function valid(show) {
    var b = buyer(), ok = b.name && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email);
    if (show) $('#co-m').textContent = ok ? '' : 'Please add your name and a valid email first.';
    root.classList.toggle('ready', !!ok); return ok;
  }
  ['#co-n', '#co-e'].forEach(function (s) { $(s).addEventListener('input', function () { valid(false); }); });
  function renderFallback() {
    var C = window.INVIKTO_CONTACT || {}, wa = String(C.WHATSAPP || '').replace(/\D/g, ''), em = C.EMAIL;
    var t = 'Hi Invikto, I would like to buy the ' + label(cur) + '.\nMy store: ';
    var h = '';
    if (wa) h += '<a class="co-alt wa" target="_blank" rel="noopener" href="https://wa.me/' + wa + '?text=' + encodeURIComponent(t) + '">WhatsApp</a>';
    if (em) h += '<a class="co-alt em" href="mailto:' + em + '?subject=' + encodeURIComponent('Purchase: ' + label(cur)) + '&body=' + encodeURIComponent(t) + '">Email</a>';
    $('#co-alts').innerHTML = h;
  }
  async function api(body) {
    var r = await fetch('/api/paypal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ plan: label(cur) }, buyer(), body)) });
    var j = await r.json().catch(function () { return { ok: false, error: 'Unexpected response' }; });
    if (!j.ok) throw new Error(j.error || 'Payment error'); return j;
  }
  function done(j) {
    root.innerHTML = '<div class="co-done"><i aria-hidden="true">✓</i><span class="co-kind">Payment received</span><h2>Thank you, ' + esc(buyer().name.split(' ')[0] || 'and welcome') + '!</h2><p class="lead">Your <b>' + esc(j.plan) + '</b> is confirmed. PayPal will email you a receipt, and our team will contact you within 24 hours to get started.</p><div class="co-code"><small>Your order code</small><b>' + esc(j.code) + '</b><span>Keep this code to follow your order step by step.</span></div><div class="bk-acts"><a class="btn b1" href="/track?code=' + encodeURIComponent(j.code) + '">Track my order</a><a class="btn b2" href="/">Back to home</a></div><p class="co-ref">Payment reference: ' + esc(j.captureId) + '</p></div>';
    window.scrollTo({ top: root.getBoundingClientRect().top + scrollY - 120, behavior: 'smooth' });
    window.inviktoTrack && window.inviktoTrack('Purchase', { value: j.amount, currency: 'USD', content_name: j.plan });
  }
  summary();
  fetch('/api/paypal').then(function (r) { return r.json(); }).then(function (cfg) {
    if (!cfg || !cfg.enabled) { root.classList.add('off'); return; }
    var s = document.createElement('script');
    s.src = 'https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(cfg.clientId) + '&currency=USD&intent=capture&enable-funding=card&disable-funding=paylater,venmo';
    s.onload = function () {
      root.classList.add('on');
      window.paypal.Buttons({
        style: { layout: 'vertical', shape: 'pill', label: 'pay', height: 48 },
        onClick: function (data, actions) { return valid(true) ? actions.resolve() : actions.reject(); },
        createOrder: function () { $('#co-m').textContent = ''; return api({ action: 'create' }).then(function (j) { return j.id; }); },
        onApprove: function (data) { $('#co-m').textContent = 'Confirming your payment…'; return api({ action: 'capture', orderID: data.orderID }).then(done).catch(function (e) { $('#co-m').textContent = e.message; }); },
        onCancel: function () { $('#co-m').textContent = 'Payment cancelled. You can try again whenever you are ready.'; },
        onError: function (e) { $('#co-m').textContent = (e && e.message) || 'Something went wrong with PayPal. Please try again.'; }
      }).render('#co-pp');
    };
    s.onerror = function () { root.classList.add('off'); };
    document.head.appendChild(s);
  }).catch(function () { root.classList.add('off'); });
})();
