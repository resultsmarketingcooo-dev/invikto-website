/* "Request a full store audit" buttons open a choice: chat on WhatsApp or send an email. */
(function () {
  if (window.__faLoaded) return; window.__faLoaded = true;
  var C = function () { return window.INVIKTO_CONTACT || {}; };
  var css = document.createElement('style');
  css.textContent = '.fa-m{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:16px;background:rgba(3,20,27,.62);backdrop-filter:blur(6px);opacity:0;pointer-events:none;transition:opacity .3s}.fa-m.on{opacity:1;pointer-events:auto}' +
    '.fa-b{position:relative;width:min(460px,100%);background:#fff;color:#08222d;border-radius:26px;padding:30px 26px 24px;display:grid;gap:14px;text-align:center;transform:translateY(24px) scale(.95);transition:transform .45s cubic-bezier(.2,1.3,.4,1);box-shadow:0 40px 90px -30px rgba(0,0,0,.7)}.fa-m.on .fa-b{transform:none}' +
    '.fa-x{position:absolute;top:12px;right:12px;width:36px;height:36px;border:0;border-radius:10px;background:#eef7fa;color:#08222d;font-size:20px;cursor:pointer}' +
    '.fa-i{width:62px;height:62px;margin:0 auto;border-radius:20px;display:grid;place-items:center;background:linear-gradient(135deg,#00BBE4,#0a8fb0);color:#fff;box-shadow:0 14px 30px -12px rgba(0,187,228,.8)}.fa-i svg{width:30px;height:30px}' +
    '.fa-b h3{font:700 22px Sora,sans-serif;margin:4px 0 0;letter-spacing:-.02em}.fa-b p{margin:0;color:#4a6470;font:400 15px/1.55 Inter,sans-serif}' +
    '.fa-o{display:grid;gap:10px;margin-top:6px}.fa-o a{display:flex;align-items:center;gap:14px;text-align:left;padding:14px 16px;border-radius:18px;text-decoration:none;color:#fff;font:600 16px Inter,sans-serif;transition:transform .25s,box-shadow .25s}' +
    '.fa-o a:hover{transform:translateY(-2px)}.fa-o a i{width:42px;height:42px;flex:none;border-radius:13px;display:grid;place-items:center;background:rgba(255,255,255,.18)}.fa-o a i svg{width:22px;height:22px}.fa-o small{display:block;font:400 13px Inter,sans-serif;opacity:.85}' +
    '.fa-o .wa{background:#22c35e;box-shadow:0 14px 28px -14px rgba(34,195,94,.9)}.fa-o .em{background:#06303d;box-shadow:0 14px 28px -14px rgba(6,48,61,.9)}' +
    '.fa-n{font:500 13px Inter,sans-serif!important;color:#7a909a!important}.fa-n a{color:#0078a0;font-weight:600}';
  document.head.appendChild(css);
  var m = document.createElement('div'); m.className = 'fa-m'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Request a full store audit');
  document.body.appendChild(m);
  function open() {
    var k = C(), wa = String(k.WHATSAPP || '').replace(/\D/g, ''), em = k.EMAIL || '';
    var d = window.__inviktoAudit, store = d ? d.url.replace(/\/$/, '') : '';
    var text = 'Hi Invikto, I would like a full store audit.' + (store ? '\nMy store: ' + store + (d.score != null ? ' (mini audit score: ' + d.score + '/100)' : '') : '\nMy store: ') + '\nCan you tell me which plan is right for me?';
    var o = '';
    if (wa) o += '<a class="wa" target="_blank" rel="noopener" href="https://wa.me/' + wa + '?text=' + encodeURIComponent(text) + '"><i><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm4.5 12.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4a.5.5 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3Z"/></svg></i><span>Chat on WhatsApp<small>Fastest reply · ' + (k.WHATSAPP_DISPLAY || '+' + wa) + '</small></span></a>';
    if (em) o += '<a class="em" href="mailto:' + em + '?subject=' + encodeURIComponent('Full store audit request' + (store ? ': ' + store : '')) + '&body=' + encodeURIComponent(text) + '"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></i><span>Send an email<small>' + em + '</small></span></a>';
    m.innerHTML = '<div class="fa-b"><button type="button" class="fa-x" aria-label="Close">×</button><span class="fa-i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6M11 8v6"/></svg></span><h3>Let\'s talk about your full store audit</h3><p>Message us and tell us about your store. We will recommend the right plan for your store and budget, then get you started.</p><div class="fa-o">' + o + '</div><p class="fa-n">We reply within 24 hours. Want to see prices first? <a href="/pricing#audit-plans">View audit plans</a></p></div>';
    m.querySelector('.fa-x').onclick = close;
    m.querySelectorAll('.fa-o a').forEach(function (a) { a.addEventListener('click', function () { window.inviktoTrack && window.inviktoTrack('Contact', { content_name: 'Full store audit request' }); setTimeout(close, 300); }); });
    m.classList.add('on'); setTimeout(function () { var f = m.querySelector('.fa-o a'); if (f) f.focus(); }, 200);
  }
  function close() { m.classList.remove('on'); }
  m.addEventListener('click', function (e) { if (e.target === m) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a,button');
    if (!a) return;
    if (a.hasAttribute('data-fa') || /^\s*Request a full store audit\s*$/i.test(a.textContent || '') && a.tagName === 'A') { e.preventDefault(); open(); }
  });
  window.inviktoFullAudit = open;
})();
