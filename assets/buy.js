/* Builds the animated Pay, WhatsApp and email buttons from contact.js.
   Any element with class "buys" and data-plan="Plan name ($price)" gets buttons. */
(function () {
  var C = window.INVIKTO_CONTACT || {};
  var wa = String(C.WHATSAPP || '').replace(/\D/g, ''), em = String(C.EMAIL || '').trim();
  var pp = String(C.PAYPAL_ME || '').trim().replace(/^https?:\/\/(www\.)?paypal\.me\//i, '').replace(/\/.*$/, ''), ps = String(C.PAYSTACK_LINK || '').trim();
  var waShow = C.WHATSAPP_DISPLAY || (wa ? '+' + wa : '');
  var waIco = '<span class="ci"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4a.5.5 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3Z"/></svg></span>';
  var mIco = '<span class="ci"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></span>';
  var pIco = '<span class="ci"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg></span>';
  var arrow = '<span class="ca" aria-hidden="true">→</span>';
  function waUrl(t) { return 'https://wa.me/' + wa + '?text=' + encodeURIComponent(t); }
  function mailUrl(s, t) { return 'mailto:' + em + '?subject=' + encodeURIComponent(s) + '&body=' + encodeURIComponent(t); }
  function track(a, name, ev) { a.addEventListener('click', function () { window.inviktoTrack && window.inviktoTrack(ev || 'Contact', { content_name: name }); }); }
  function payUrl(plan) {
    var m = /\$([\d,]+)/.exec(plan), amt = m ? m[1].replace(/,/g, '') : '';
    if (pp) return 'https://paypal.me/' + encodeURIComponent(pp) + (amt ? '/' + amt + 'USD' : '');
    if (ps) return ps;
    return '';
  }
  function render(root) {
    (root || document).querySelectorAll('.buys[data-plan]').forEach(function (b) {
      if (b.dataset.done) return;
      var plan = b.getAttribute('data-plan');
      var text = 'Hi Invikto, I would like to buy the ' + plan + '.\nMy store: \nPlease send me the next steps' + (payUrl(plan) ? '.' : ' and payment details.');
      var h = '', pu = payUrl(plan);
      if (pu) h += '<a class="cpill pay" target="_blank" rel="noopener" href="' + pu + '">' + pIco + '<b>Pay now</b>' + arrow + '</a>';
      if (wa) h += '<a class="cpill wa" target="_blank" rel="noopener" href="' + waUrl(text) + '">' + waIco + '<b>Buy on WhatsApp</b>' + arrow + '</a>';
      if (em) h += '<a class="cpill em" href="' + mailUrl('Purchase: ' + plan, text) + '">' + mIco + '<b>Buy by email</b>' + arrow + '</a>';
      if (!h) return;
      if (pu) h += '<small class="paynote">After paying, message us your store link so we can start.</small>';
      b.innerHTML = h; b.dataset.done = '1';
      b.querySelectorAll('a').forEach(function (a) { track(a, plan, a.classList.contains('pay') ? 'InitiateCheckout' : 'Contact'); });
      observe(b);
    });
    (root || document).querySelectorAll('[data-talk]').forEach(function (t) {
      if (t.dataset.done) return;
      var text = 'Hi Invikto, I have a question about your audit and fix plans.\nMy store: ';
      var h = '';
      if (wa) h += '<a class="cpill wa big" target="_blank" rel="noopener" href="' + waUrl(text) + '">' + waIco + '<b>Chat on WhatsApp</b><span class="cn">' + waShow + '</span></a>';
      if (em) h += '<a class="cpill em big" href="' + mailUrl('Question about your plans', text) + '">' + mIco + '<b>Email us</b><span class="cn">' + em + '</span></a>';
      if (!h) return;
      t.innerHTML = h + '<p class="cnote">Available for international clients · Replies within 24 hours</p>'; t.dataset.done = '1';
      t.querySelectorAll('a').forEach(function (a) { track(a, 'Talk to us'); });
      observe(t);
    });
  }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .3 }) : null;
  function observe(root) { root.querySelectorAll('.cpill').forEach(function (p, i) { p.style.setProperty('--d', (i % 4) * 90 + 'ms'); if (io) io.observe(p); else p.classList.add('in'); }); }
  window.inviktoRenderBuys = render;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { render(); }); else render();
})();
