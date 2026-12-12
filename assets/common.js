/* Marketing with Invikto: cookie consent + analytics loader.
   To turn on tracking, paste your IDs below. Nothing loads until a visitor accepts cookies. */
(function () {
  var CONFIG = {
    META_PIXEL_ID: '',      // e.g. '123456789012345'
    GA4_ID: '',             // e.g. 'G-XXXXXXXXXX'
    TIKTOK_PIXEL_ID: ''     // e.g. 'C1ABCDEF...'
  };
  var KEY = 'invikto-consent';
  var get = function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  var set = function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} };

  function loadTracking() {
    if (window.__inviktoTracking) return; window.__inviktoTracking = true;
    if (CONFIG.GA4_ID) {
      var g = document.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + CONFIG.GA4_ID; document.head.appendChild(g);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', CONFIG.GA4_ID);
    }
    if (CONFIG.META_PIXEL_ID) {
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', CONFIG.META_PIXEL_ID); fbq('track', 'PageView');
    }
    if (CONFIG.TIKTOK_PIXEL_ID) {
      !function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var n="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._u=n;var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=n+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load(CONFIG.TIKTOK_PIXEL_ID);ttq.page()}(window,document,'ttq');
    }
  }
  // Call window.inviktoTrack('Lead') after a successful form submission.
  window.inviktoTrack = function (ev) {
    if (get() !== 'yes') return;
    try { window.fbq && fbq('track', ev); window.gtag && gtag('event', ev === 'Lead' ? 'generate_lead' : ev); window.ttq && ttq.track(ev === 'Lead' ? 'SubmitForm' : ev); } catch (e) {}
  };

  function banner() {
    if (document.getElementById('ckb')) return;
    var d = document.createElement('div'); d.id = 'ckb'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Cookie consent');
    d.innerHTML = '<p><b>We use cookies</b> to understand how visitors use this site and to measure our ads. You can accept or decline analytics cookies. <a href="/privacy#cookies">Learn more</a></p><div><button data-c="no">Decline</button><button data-c="yes">Accept</button></div>';
    var st = document.createElement('style');
    st.textContent = '#ckb{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:90;width:min(620px,calc(100% - 24px));background:#06303d;color:#e8f6fa;border-radius:20px;padding:16px 18px;display:flex;gap:14px;align-items:center;flex-wrap:wrap;box-shadow:0 24px 50px -20px rgba(0,0,0,.5);font:15px/1.5 Inter,system-ui,sans-serif;animation:ckin .5s cubic-bezier(.2,.8,.2,1) both}#ckb p{margin:0;flex:1;min-width:240px}#ckb a{color:#5fd6f2}#ckb div{display:flex;gap:8px}#ckb button{min-height:44px;padding:0 18px;border-radius:999px;border:1.5px solid #5fd6f2;background:none;color:#fff;font:600 15px Inter,sans-serif;cursor:pointer}#ckb button[data-c=yes]{background:#FBB716;border-color:#FBB716;color:#08222d}@keyframes ckin{from{opacity:0;transform:translate(-50%,20px)}}@media(prefers-reduced-motion:reduce){#ckb{animation:none}}';
    document.head.appendChild(st); document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      var c = e.target.getAttribute && e.target.getAttribute('data-c'); if (!c) return;
      set(c); d.remove(); if (c === 'yes') loadTracking();
    });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-cookie-settings]'); if (!t) return;
    e.preventDefault(); banner();
  });
  function navInit() {
    var mt = document.getElementById('mt'), nav = document.getElementById('nav'), hdr = document.getElementById('hdr');
    if (!mt || !nav || mt.__b) return; mt.__b = 1;
    var setH = function () { if (hdr) document.documentElement.style.setProperty('--hh', Math.round(hdr.getBoundingClientRect().bottom) + 'px'); };
    var close = function () { nav.classList.remove('open'); mt.setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-open'); };
    mt.addEventListener('click', function () { setH(); var o = nav.classList.toggle('open'); mt.setAttribute('aria-expanded', o); document.body.classList.toggle('menu-open', o); });
    nav.querySelectorAll('.dd>button').forEach(function (b) {
      b.addEventListener('click', function () {
        var dd = b.parentElement, o = !dd.classList.contains('open');
        nav.querySelectorAll('.dd.open').forEach(function (x) { if (x !== dd) { x.classList.remove('open'); x.firstElementChild.setAttribute('aria-expanded', 'false'); } });
        dd.classList.toggle('open', o); b.setAttribute('aria-expanded', o);
      });
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.dd')) nav.querySelectorAll('.dd.open').forEach(function (x) { x.classList.remove('open'); x.firstElementChild.setAttribute('aria-expanded', 'false'); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); nav.querySelectorAll('.dd.open').forEach(function (x) { x.classList.remove('open'); }); } });
    addEventListener('resize', setH); setH();
  }
  var start = function () {
    navInit(); var y = document.getElementById('yr'); if (y) y.textContent = new Date().getFullYear();
    var c = get(); if (c === 'yes') loadTracking(); else if (!c) setTimeout(banner, 1200);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* Loads the contact settings and the Invikto assistant on every page. */
(function () {
  var IAV = '3ad4f534';
  if (/^\/admin/.test(location.pathname)) return;
  function css(h) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; document.head.appendChild(l); }
  function js(s, cb) { var e = document.createElement('script'); e.src = s; e.defer = true; e.onload = cb || null; document.head.appendChild(e); }
  function go() {
    css('/assets/assistant.css?v=' + IAV);
    var run = function () { js('/assets/assistant.js?v=' + IAV); js('/assets/fullaudit.js?v=' + IAV); };
    if (window.INVIKTO_CONTACT) run(); else js('/assets/contact.js?v=' + IAV, run);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
