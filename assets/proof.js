/* Proof Explorer: pick a result, see the real Ads Manager screenshot with the number spotlighted. */
(function () {
  var P = [
    { n: '4,650', k: 'purchases from one Meta campaign', s: 'EUR ad account', d: '<strong>€20.92</strong> per purchase, with 2,836,650 people reached.', img: 'eur-4650.jpg', ar: '1024/800', spots: [[21.7, 58, '4,650 purchases'], [79.9, 58, '€20.92 each']] },
    { n: '1,573', k: 'purchases at $14.72 each', s: 'Single campaign', d: '<strong>$14.72</strong> cost per purchase, reaching 424,408 people.', img: 'usd-1573.jpg', ar: '1024/800', spots: [[27.5, 40.8, '1,573 purchases'], [68.4, 40.8, '$14.72 each']] },
    { n: '7.06', k: 'ROAS on one ad set', s: 'Return on ad spend', d: 'Every <strong>$1</strong> spent returned about <strong>$7.06</strong> in sales on this ad set.', img: 'roas-706.jpg', ar: '864/630', spots: [[68.4, 45.7, '7.06 ROAS'], [92.4, 46, '$113.24 spent']] },
    { n: '163', k: 'purchases in June 2026', s: 'Three campaigns', d: 'The best campaign returned <strong>2.81 ROAS</strong> at <strong>$15.43</strong> per purchase.', img: 'june-2026.jpg', ar: '1000/386', spots: [[12.3, 46, '97 purchases'], [71, 46, '2.81 ROAS']] },
    { n: '134', k: 'purchases in 30 days', s: 'May 22 – Jun 20, 2026', d: '<strong>$16.97</strong> per purchase and <strong>2.57 ROAS</strong> across the account, with 361 adds to cart.', img: '30-days-2026.jpg', ar: '928/576', spots: [[15.1, 85.8, '134 purchases'], [76.2, 85.8, '2.57 ROAS']] },
    { n: '106', k: 'purchases on one campaign', s: 'Apr 1 – May 18, 2026', d: '<strong>2.11 ROAS</strong>, 375 adds to cart and <strong>$22.63</strong> per purchase.', img: 'apr-may-2026.jpg', ar: '1400/426', spots: [[40.9, 45.7, '106 purchases'], [48.9, 45.7, '2.11 ROAS']] },
    { n: '127', k: 'purchases from two ad sets', s: 'May 28 – Aug 12, 2025', d: '<strong>$17.47</strong> per purchase on <strong>$2,219</strong> spend, reaching 60,407 people.', img: 'may-aug-2025.jpg', ar: '1270/210', spots: [[59.5, 88.6, '127 purchases'], [81, 88.6, '$17.47 each']] }
  ];
  var rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var shot = function (p, lb) {
    return '<div class="px-shot" style="aspect-ratio:' + p.ar + '"' + (lb ? '' : ' role="button" tabindex="0" aria-label="Open screenshot full size"') + '><img src="/assets/proof/' + p.img + '" alt="Meta Ads Manager screenshot: ' + esc(p.n + ' ' + p.k) + '" width="1000" height="600">' +
      p.spots.map(function (s, i) { return '<span class="px-spot' + (i ? '' : ' main') + '" style="left:' + s[0] + '%;top:' + s[1] + '%"></span><span class="px-tag" style="left:' + s[0] + '%;top:' + s[1] + '%;animation-delay:' + (0.6 + i * 0.25) + 's">' + esc(s[2]) + '</span>'; }).join('') + '</div>';
  };
  function count(el, raw) {
    if (rm) { el.textContent = raw; return; }
    var dec = (raw.split('.')[1] || '').length, end = parseFloat(raw.replace(/,/g, '')), t0 = performance.now();
    (function f(t) { var p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3); el.textContent = (end * e).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }); if (p < 1) requestAnimationFrame(f); else el.textContent = raw; })(t0);
  }
  function lightbox(start) {
    var lb = document.getElementById('px-lb');
    if (!lb) { lb = document.createElement('div'); lb.id = 'px-lb'; lb.className = 'px-lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Ads Manager screenshot'); document.body.appendChild(lb); }
    var i = start;
    var draw = function () { var p = P[i]; lb.innerHTML = '<button class="lbx" aria-label="Close">✕</button><button class="nav p" aria-label="Previous">‹</button><button class="nav n" aria-label="Next">›</button>' + shot(p, true) + '<p><b style="color:#fff">' + esc(p.n) + ' ' + esc(p.k) + '.</b> ' + p.d + ' Source: Meta Ads Manager (' + esc(p.s) + '). Client names hidden.</p>'; };
    var close = function () { lb.classList.remove('on'); document.body.style.overflow = ''; document.removeEventListener('keydown', key); };
    var key = function (e) { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') { i = (i + 1) % P.length; draw(); } if (e.key === 'ArrowLeft') { i = (i - 1 + P.length) % P.length; draw(); } };
    lb.onclick = function (e) { if (e.target === lb || e.target.closest('.lbx')) close(); else if (e.target.closest('.nav.n')) { i = (i + 1) % P.length; draw(); } else if (e.target.closest('.nav.p')) { i = (i - 1 + P.length) % P.length; draw(); } };
    draw(); lb.classList.add('on'); document.body.style.overflow = 'hidden'; document.addEventListener('keydown', key); lb.querySelector('.lbx').focus();
  }
  document.querySelectorAll('[data-proof]').forEach(function (root) {
    root.classList.add('px');
    root.innerHTML = '<div class="px-rail" role="tablist" aria-label="Client results">' + P.map(function (p, i) { return '<button class="px-item" role="tab" aria-selected="false" data-i="' + i + '"><b>' + esc(p.n) + '</b><span>' + esc(p.k) + '</span><small>' + esc(p.s) + '</small><i></i></button>'; }).join('') + '</div>' +
      '<div class="px-stage"><div class="px-dev"><div class="px-bar"><i></i><i></i><i></i><span>Meta Ads Manager</span><em>Real screenshot</em></div><div class="px-view"></div></div>' +
      '<div class="px-cap"><div><b class="px-n"></b><p class="px-d"></p></div><div class="px-ctl"><button class="pv" aria-label="Previous result">←</button><button class="nx" aria-label="Next result">→</button><button class="zoom" aria-label="View screenshot full size">⤢ Full size</button></div></div>' +
      '<p class="px-note">Figures shown exactly as reported in Meta Ads Manager for eCommerce clients we manage. Client and campaign names are kept private.</p></div>';
    var items = root.querySelectorAll('.px-item'), cur = 0, timer, raf, auto = !rm, t0;
    var show = function (i, user) {
      cur = i; var p = P[i];
      items.forEach(function (b, j) { b.setAttribute('aria-selected', j === i); b.querySelector('i').style.width = '0'; });
      root.querySelector('.px-view').innerHTML = shot(p);
      count(root.querySelector('.px-n'), p.n);
      root.querySelector('.px-d').innerHTML = esc(p.k.charAt(0).toUpperCase() + p.k.slice(1)) + ' · ' + p.d;
      if (user) auto = false;
      t0 = performance.now();
    };
    var tick = function (t) {
      if (auto && root.dataset.vis === '1') {
        var p = Math.min(1, (t - t0) / 6500); items[cur].querySelector('i').style.width = (p * 100) + '%';
        if (p >= 1) show((cur + 1) % P.length);
      } else t0 = t - (parseFloat(items[cur].querySelector('i').style.width) || 0) / 100 * 6500;
      raf = requestAnimationFrame(tick);
    };
    items.forEach(function (b) { b.addEventListener('click', function () { show(+b.dataset.i, true); }); });
    root.querySelector('.nx').onclick = function () { show((cur + 1) % P.length, true); };
    root.querySelector('.pv').onclick = function () { show((cur - 1 + P.length) % P.length, true); };
    root.querySelector('.zoom').onclick = function () { lightbox(cur); };
    root.querySelector('.px-view').addEventListener('click', function () { lightbox(cur); });
    root.querySelector('.px-view').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lightbox(cur); } });
    root.addEventListener('mouseenter', function () { root.dataset.hover = 1; });
    new IntersectionObserver(function (es) { es.forEach(function (e) { root.dataset.vis = e.isIntersecting ? '1' : '0'; }); }, { threshold: .3 }).observe(root);
    show(0); raf = requestAnimationFrame(tick);
  });
})();

/* Proof reel player */
(function () {
  document.querySelectorAll('.preel-v').forEach(function (box) {
    var v = box.querySelector('video'), b = box.querySelector('.preel-play');
    if (!v || !b) return;
    b.addEventListener('click', function () { box.classList.add('on'); v.controls = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); window.inviktoTrack && window.inviktoTrack('ViewContent', { content_name: 'Proof reel' }); });
    v.addEventListener('ended', function () { box.classList.remove('on'); v.controls = false; v.currentTime = 0; });
  });
})();
