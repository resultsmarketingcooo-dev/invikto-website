/* Builds the animated WhatsApp and email buttons from contact.js. */
(function () {
  var C = window.INVIKTO_CONTACT || {};
  var wa = String(C.WHATSAPP || '').replace(/\D/g, ''), em = String(C.EMAIL || '').trim();
  var waShow = C.WHATSAPP_DISPLAY || (wa ? '+' + wa : '');
  if (!wa && !em) return;
  var waIco = '<span class="ci"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4a.5.5 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3Z"/></svg></span>';
  var mIco = '<span class="ci"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></span>';
  var arrow = '<span class="ca" aria-hidden="true">→</span>';
  function waUrl(t) { return 'https://wa.me/' + wa + '?text=' + encodeURIComponent(t); }
  function mailUrl(s, t) { return 'mailto:' + em + '?subject=' + encodeURIComponent(s) + '&body=' + encodeURIComponent(t); }
  function track(a, name) { a.addEventListener('click', function () { window.inviktoTrack && window.inviktoTrack('Contact', { content_name: name }); }); }
  /* buttons on each plan */
  document.querySelectorAll('.buys[data-plan]').forEach(function (b) {
    var plan = b.getAttribute('data-plan');
    var text = 'Hi Invikto, I would like to buy the ' + plan + '.\nMy store: \nPlease send me the next steps and payment details.';
    var h = '';
    if (wa) h += '<a class="cpill wa" target="_blank" rel="noopener" href="' + waUrl(text) + '">' + waIco + '<b>Buy on WhatsApp</b>' + arrow + '</a>';
    if (em) h += '<a class="cpill em" href="' + mailUrl('Purchase: ' + plan, text) + '">' + mIco + '<b>Buy by email</b>' + arrow + '</a>';
    b.innerHTML = h;
    b.querySelectorAll('a').forEach(function (a) { track(a, plan); });
  });
  /* big "talk to us" buttons, like the contact block */
  document.querySelectorAll('[data-talk]').forEach(function (t) {
    var text = 'Hi Invikto, I have a question about your audit and fix plans.\nMy store: ';
    var h = '';
    if (wa) h += '<a class="cpill wa big" target="_blank" rel="noopener" href="' + waUrl(text) + '">' + waIco + '<b>Chat on WhatsApp</b><span class="cn">' + waShow + '</span></a>';
    if (em) h += '<a class="cpill em big" href="' + mailUrl('Question about your plans', text) + '">' + mIco + '<b>Email us</b><span class="cn">' + em + '</span></a>';
    t.innerHTML = h + '<p class="cnote">Available for international clients · Replies within 24 hours</p>';
    t.querySelectorAll('a').forEach(function (a) { track(a, 'Talk to us'); });
  });
  /* reveal-on-scroll pop for the pills */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .4 });
    document.querySelectorAll('.cpill').forEach(function (p, i) { p.style.setProperty('--d', (i % 4) * 90 + 'ms'); io.observe(p); });
  } else document.querySelectorAll('.cpill').forEach(function (p) { p.classList.add('in'); });
})();
