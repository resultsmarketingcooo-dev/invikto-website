/* Live audit counter from real data. Stays hidden until enough stores have been scanned to be meaningful. */
(function () {
  var els = document.querySelectorAll('[data-stats]'); if (!els.length) return;
  fetch('/api/public?what=stats').then(function (r) { return r.json(); }).then(function (j) {
    if (!j || !j.ok || j.total < 20) return;
    var n = j.week >= 5 ? j.week : j.total, label = j.week >= 5 ? 'stores scanned with our free mini store audit this week' : 'stores scanned with our free mini store audit so far';
    els.forEach(function (el) {
      el.innerHTML = '<span class="lc-dot" aria-hidden="true"></span><b class="lc-n">0</b> ' + label; el.hidden = false; el.classList.add('lc');
      var b = el.querySelector('.lc-n'), t0 = performance.now();
      (function f(t) { var p = Math.min(1, (t - t0) / 1200); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))).toLocaleString(); if (p < 1) requestAnimationFrame(f); })(t0);
    });
  }).catch(function () {});
})();
