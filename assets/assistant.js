/* Invikto assistant: a guided helper with quick answers. It is not a live person; it hands real conversations to WhatsApp or email. */
(function () {
  if (window.__iaLoaded || /^\/admin/.test(location.pathname)) return; window.__iaLoaded = true;
  ['chatb', 'chat'].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
  var C = window.INVIKTO_CONTACT || {};
  var wa = String(C.WHATSAPP || '').replace(/\D/g, ''), em = String(C.EMAIL || '').trim();
  var ico = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"/></svg>';
  var fab = document.createElement('button'); fab.className = 'ia-fab'; fab.setAttribute('aria-label', 'Open the Invikto assistant'); fab.setAttribute('aria-expanded', 'false');
  fab.innerHTML = '<span>' + ico + '</span><i></i>';
  var tip = document.createElement('div'); tip.className = 'ia-tip'; tip.textContent = 'Hi! Need help choosing a plan? 👋';
  var box = document.createElement('div'); box.className = 'ia'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Invikto assistant');
  box.innerHTML = '<header><span class="av"><img src="/assets/logo.png" alt=""></span><div><b>Invikto assistant</b><small>Quick answers · team replies within 24h</small></div><button type="button" aria-label="Close">×</button></header><div class="ia-body" aria-live="polite"></div><form><input placeholder="Ask about plans, prices, audits…" aria-label="Type your question" maxlength="300"><button aria-label="Send"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form><div class="ia-foot">Automated helper · for anything else, message our team</div>';
  document.body.append(fab, tip, box);
  var body = box.querySelector('.ia-body'), input = box.querySelector('input'), started = false;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function scroll() { body.scrollTop = body.scrollHeight; }
  function me(t) { var d = document.createElement('div'); d.className = 'ia-m me'; d.textContent = t; body.append(d); scroll(); }
  function bot(html, opts, delay) {
    return new Promise(function (ok) {
      var ty = document.createElement('div'); ty.className = 'ia-typing'; ty.innerHTML = '<i></i><i></i><i></i>'; body.append(ty); scroll();
      setTimeout(function () {
        ty.remove(); var d = document.createElement('div'); d.className = 'ia-m bot'; d.innerHTML = html; body.append(d);
        if (opts) options(opts); scroll(); ok();
      }, delay || Math.min(1300, 450 + html.length * 4));
    });
  }
  function human(topic) {
    var t = 'Hi Invikto, ' + (topic || 'I have a question about my store.') + '\nMy store: ';
    var o = [];
    if (wa) o.push({ label: 'WhatsApp us', href: 'https://wa.me/' + wa + '?text=' + encodeURIComponent(t), cls: 'wa' });
    if (em) o.push({ label: 'Email us', href: 'mailto:' + em + '?subject=' + encodeURIComponent('Question from the website') + '&body=' + encodeURIComponent(t), cls: 'em' });
    o.push({ label: 'Back to menu', go: 'menu' });
    return o;
  }
  function options(list) {
    var w = document.createElement('div'); w.className = 'ia-opts';
    list.forEach(function (o) {
      var el;
      if (o.href) { el = document.createElement('a'); el.href = o.href; if (/^https?:/.test(o.href) && o.href.indexOf(location.host) < 0) { el.target = '_blank'; el.rel = 'noopener'; } }
      else { el = document.createElement('button'); el.type = 'button'; el.onclick = function () { w.remove(); me(o.label); go(o.go); }; }
      if (o.cls) el.className = o.cls; el.textContent = o.label; w.append(el);
    });
    body.append(w);
  }
  var MENU = [
    { label: 'Which plan suits me?', go: 'plan' }, { label: 'Prices', go: 'price' },
    { label: 'Mini vs full audit', go: 'diff' }, { label: 'How do I pay?', go: 'pay' },
    { label: 'Book a free call', go: 'call' }, { label: 'Track my audit', go: 'track' },
    { label: 'Talk to the team', go: 'human' }];
  var A = {
    menu: function () { return bot('What can I help you with?', MENU, 500); },
    plan: function () { return bot('Our <b>plan finder</b> asks 4 quick questions about your store and budget, then recommends the right audit and fix plan.', [{ label: 'Open the plan finder', href: '/pricing#finder' }, { label: 'Back to menu', go: 'menu' }]); },
    price: function () { return bot('Here is a quick overview:<ul><li><b>Free mini store audit</b>: free</li><li><b>Full store audit & analytics</b>: $150, $280, $350 or $560</li><li><b>Store fix plans</b>: $690 to $4,300</li></ul>All prices are one-time, in US dollars.', [{ label: 'See all plans', href: '/pricing' }, { label: 'Which plan suits me?', go: 'plan' }, { label: 'Back to menu', go: 'menu' }]); },
    diff: function () { return bot('The <b>free mini store audit</b> is an automatic check of your homepage. It gives you a score and a preview of your top 2 issues, but it cannot show everything that is wrong or what to fix.<br><br>The <b>full store audit</b> is done by our team. We review your whole store and show you everything that is wrong, the improvements you need next and exactly what to fix, in order.', [{ label: 'Run the free mini store audit', href: '/audit' }, { label: 'Request a full store audit', href: '/pricing#audit-plans' }, { label: 'Back to menu', go: 'menu' }]); },
    pay: function () { return bot('Pick a plan on the pricing page and press <b>Buy on WhatsApp</b> or <b>Buy by email</b>. We confirm the plan with you and send payment details before any work starts. Once paid, you get an order code to track your audit.', [{ label: 'Go to pricing', href: '/pricing' }].concat(human('I would like to buy a plan.'))); },
    call: function () { return bot('You can book a free 15-minute call. Pick a time that suits you and we will confirm it.', [{ label: 'Book a call', href: '/book' }, { label: 'Back to menu', go: 'menu' }]); },
    track: function () { return bot('Enter the order code we sent you on the tracking page to see exactly where your audit is.', [{ label: 'Track my audit', href: '/track' }, { label: 'Back to menu', go: 'menu' }]); },
    human: function () { return bot('Our team usually replies within 24 hours. Choose how you would like to reach us:', human()); },
    services: function () { return bot('We help eCommerce stores grow with store audits, store fixes and redesigns, Shopify migrations, Meta, Google and TikTok ads, email marketing, SEO and more.', [{ label: 'See all services', href: '/services' }, { label: 'Back to menu', go: 'menu' }]); },
    results: function () { return bot('You can see real results from ad accounts we manage, plus client video reviews, on our results page.', [{ label: 'See results', href: '/results' }, { label: 'Back to menu', go: 'menu' }]); },
    time: function () { return bot('Timing depends on the plan and your store. We confirm a delivery date with you before you pay.', human('how long would my audit take?')); },
    unknown: function (q) { return bot('Good question. I can answer the basics, but our team can give you a proper answer for your store.', human(q)); }
  };
  var KEYS = [[/price|cost|how much|\$|fee|charge|expensive|cheap/i, 'price'], [/pay|payment|paypal|card|transfer|invoice/i, 'pay'], [/mini|full|difference|free audit|what.*audit|include/i, 'diff'],
    [/plan|which|recommend|suit|budget|choose/i, 'plan'], [/call|book|meet|zoom|talk to|speak/i, 'call'], [/track|status|order|progress|code/i, 'track'],
    [/service|ads|shopify|seo|email marketing|migrat|tiktok|meta|google|design|website/i, 'services'], [/result|review|proof|case|testimonial/i, 'results'],
    [/how long|days|deliver|when|time/i, 'time'], [/human|person|agent|whatsapp|contact|email/i, 'human'], [/^(hi|hello|hey|good (morning|afternoon|evening))\b/i, 'menu']];
  function go(k, q) { return (A[k] || A.unknown)(q); }
  box.querySelector('form').onsubmit = function (e) {
    e.preventDefault(); var q = input.value.trim(); if (!q) return; input.value = ''; me(q);
    var k = 'unknown'; for (var i = 0; i < KEYS.length; i++) if (KEYS[i][0].test(q)) { k = KEYS[i][1]; break; }
    go(k, q);
  };
  function open(o) {
    box.classList.toggle('on', o); fab.classList.toggle('on', o); fab.setAttribute('aria-expanded', o); tip.classList.remove('on');
    fab.querySelector('span').innerHTML = o ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>' : ico;
    if (o && !started) { started = true; bot('Hi 👋 I am the Invikto assistant. I can answer quick questions about our audits, plans and prices.', null, 600).then(function () { A.menu(); }); }
    if (o) setTimeout(function () { if (matchMedia('(min-width:700px)').matches) input.focus(); }, 400);
    try { sessionStorage.setItem('ia-seen', '1'); } catch (e) {}
  }
  fab.onclick = function () { open(!box.classList.contains('on')); };
  tip.onclick = function () { open(true); };
  box.querySelector('header button').onclick = function () { open(false); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('on')) open(false); });
  var seen = false; try { seen = sessionStorage.getItem('ia-seen'); } catch (e) {}
  if (!seen) setTimeout(function () { if (!box.classList.contains('on')) { tip.classList.add('on'); setTimeout(function () { tip.classList.remove('on'); }, 7000); } }, 9000);
})();
