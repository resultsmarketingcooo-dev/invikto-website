/* Mini audit PDF report: asks for name and email, saves the lead, then builds a branded PDF in the browser. */
(function () {
  var C = function () { return window.INVIKTO_CONTACT || {}; };
  var modal;
  function $(s, r) { return (r || document).querySelector(s); }
  function load(src) { return new Promise(function (ok, no) { if (window.jspdf) return ok(); var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function img(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { var c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); try { ok({ data: c.toDataURL('image/png'), w: i.naturalWidth, h: i.naturalHeight }); } catch (e) { ok(null); } }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function contactJs() { return new Promise(function (ok) { if (window.INVIKTO_CONTACT) return ok(); var s = document.createElement('script'); s.src = '/assets/contact.js'; s.onload = ok; s.onerror = ok; document.head.appendChild(s); }); }
  function build() {
    modal = document.createElement('div'); modal.className = 'rm'; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', 'Download your report');
    modal.innerHTML = '<div class="rm-box"><button class="rm-x" type="button" aria-label="Close">×</button>' +
      '<div class="rm-form" style="display:grid;gap:14px"><div class="rm-prev"><span class="rm-doc" aria-hidden="true"></span><div><h3>Get your report as a PDF</h3><p>Your score, area scores and top issues in a branded report you can keep or share with your team.</p></div></div>' +
      '<form style="display:grid;gap:12px"><label>Your name<input id="rm-n" autocomplete="name" required></label><label>Email<input id="rm-e" type="email" autocomplete="email" required></label>' +
      '<input id="rm-hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">' +
      '<button class="btn b1" id="rm-b" type="submit">Download my report</button><p id="rm-m" role="status" style="font-size:14px"></p>' +
      '<p style="font-size:12.5px">We may follow up by email about your report. No spam, ever.</p></form></div>' +
      '<div class="rm-ok"><i>✓</i><h3>Your report is downloading</h3><p>Want the full picture? The full store audit shows everything that is wrong and exactly what to fix.</p><a class="btn b1" href="/pricing#audit-plans">Request a full store audit</a></div></div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    $('.rm-x', modal).onclick = close;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    $('form', modal).onsubmit = submit;
  }
  function open() { if (!modal) build(); $('.rm-form', modal).style.display = 'grid'; $('.rm-ok', modal).classList.remove('on'); modal.classList.add('on'); setTimeout(function () { $('#rm-n').focus(); }, 200); }
  function close() { if (modal) modal.classList.remove('on'); }
  async function submit(e) {
    e.preventDefault();
    var d = window.__inviktoAudit, m = $('#rm-m'), b = $('#rm-b');
    var name = $('#rm-n').value.trim(), email = $('#rm-e').value.trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) { m.textContent = 'Please add your name and a valid email.'; return; }
    b.disabled = true; b.textContent = 'Preparing your report…'; m.textContent = '';
    try {
      var r = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'report', name: name, email: email, store_url: d.url, platform: d.platform, audit_score: d.score, message: 'Downloaded the mini audit PDF. Issues found: ' + d.issueCount + '. Top issues: ' + d.preview.map(function (f) { return f.label; }).join('; '), company_website: $('#rm-hp').value, source_page: '/audit' }) });
      var j = await r.json(); if (!j.ok) throw new Error(j.error || 'Could not save');
      await pdf(d, name);
      $('.rm-form', modal).style.display = 'none'; $('.rm-ok', modal).classList.add('on');
      window.inviktoTrack && window.inviktoTrack('Lead', { content_name: 'Mini audit PDF' });
    } catch (err) { m.textContent = err.message || 'Something went wrong. Please try again.'; }
    b.disabled = false; b.textContent = 'Download my report';
  }
  async function pdf(d, name) {
    await Promise.all([load('/assets/vendor/jspdf.umd.min.js'), contactJs()]);
    var logo = await img('/assets/logo-white.png');
    var J = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' }), W = 595.28, H = 841.89, M = 44, y;
    var host = d.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    var date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    var teal = [6, 48, 61], cyan = [0, 187, 228], amber = [251, 183, 22], ink = [8, 34, 45], mute = [74, 100, 112], line = [211, 233, 240], soft = [233, 248, 252];
    var col = function (s) { return s >= 75 ? [34, 170, 90] : s >= 45 ? [251, 183, 22] : [226, 80, 70]; };
    function fill(c) { J.setFillColor(c[0], c[1], c[2]); } function draw(c) { J.setDrawColor(c[0], c[1], c[2]); } function tc(c) { J.setTextColor(c[0], c[1], c[2]); }
    function font(w, s) { J.setFont('helvetica', w); J.setFontSize(s); }
    // header band
    fill(teal); J.rect(0, 0, W, 128, 'F');
    fill(cyan); J.rect(0, 128, W, 4, 'F');
    if (logo) { var lw = 112, lh = lw * logo.h / logo.w; J.addImage(logo.data, 'PNG', M, 24, lw, lh); }
    font('bold', 11); tc([166, 215, 228]); J.text('FREE MINI STORE AUDIT', W - M, 38, { align: 'right' });
    font('bold', 24); tc([255, 255, 255]); J.text('Store report', M, 90);
    font('normal', 12); tc([166, 215, 228]); J.text(host + '  ·  ' + date + (name ? '  ·  Prepared for ' + name : ''), M, 110, { maxWidth: W - 2 * M });
    // score block
    y = 150;
    var cx = M + 56, cy = y + 56, R = 50, sc = d.score, c = col(sc);
    J.setLineWidth(10); draw(line); J.circle(cx, cy, R, 'S');
    draw(c); var steps = Math.max(1, Math.round(sc * 1.2)), a0 = -Math.PI / 2;
    for (var i = 0; i < steps; i++) { var a1 = a0 + (2 * Math.PI) * (sc / 100) * (i / steps), a2 = a0 + (2 * Math.PI) * (sc / 100) * ((i + 1) / steps); J.line(cx + R * Math.cos(a1), cy + R * Math.sin(a1), cx + R * Math.cos(a2), cy + R * Math.sin(a2)); }
    font('bold', 32); tc(ink); J.text(String(sc), cx, cy + 11, { align: 'center' });
    font('normal', 9); tc(mute); J.text('out of 100', cx, cy + 26, { align: 'center' });
    var verdict = sc >= 80 ? 'Strong foundations, with room to grow.' : sc >= 55 ? 'A solid base, but your store is leaving sales on the table.' : 'Your store is likely losing sales it could be winning.';
    font('bold', 17); tc(ink); var vl = J.splitTextToSize(verdict, W - M - (cx + R + 30)); J.text(vl, cx + R + 30, y + 30);
    font('normal', 11); tc(mute);
    var meta = 'Platform: ' + d.platform + (d.speed ? '   ·   Mobile speed: ' + d.speed.score + '/100' : '') + '   ·   ' + d.issueCount + ' issue' + (d.issueCount === 1 ? '' : 's') + ' found';
    J.text(meta, cx + R + 30, y + 34 + vl.length * 20);
    // area scores
    y = 282; font('bold', 14); tc(ink); J.text('How your store scores', M, y); y += 20;
    Object.keys(d.groups).forEach(function (g) {
      var s = d.groups[g].score; font('normal', 11); tc(ink); J.text(g, M, y + 9);
      var bx = M + 150, bw = W - M - bx - 40; fill(soft); J.roundedRect(bx, y, bw, 11, 5, 5, 'F');
      fill(col(s)); if (s > 0) J.roundedRect(bx, y, Math.max(11, bw * s / 100), 11, 5, 5, 'F');
      font('bold', 11); J.text(String(s), W - M, y + 9, { align: 'right' }); y += 20;
    });
    // top issues
    y += 14; font('bold', 14); tc(ink); J.text('Your top ' + d.preview.length + ' issue' + (d.preview.length === 1 ? '' : 's'), M, y); y += 16;
    if (!d.preview.length) { font('normal', 11); tc(mute); J.text('No obvious issues were found on your homepage.', M, y + 10); y += 24; }
    d.preview.forEach(function (f, i) {
      font('normal', 10.5); var fl = J.splitTextToSize(f.fix, W - 2 * M - 52); var h = 40 + fl.length * 13;
      fill(soft); J.roundedRect(M, y, W - 2 * M, h, 8, 8, 'F');
      fill(amber); J.circle(M + 22, y + 22, 11, 'F'); font('bold', 11); tc(ink); J.text(String(i + 1), M + 22, y + 26, { align: 'center' });
      font('bold', 8.5); tc([0, 120, 160]); J.text(f.group.toUpperCase(), M + 44, y + 17);
      font('bold', 12); tc(ink); J.text(f.label, M + 44, y + 31, { maxWidth: W - 2 * M - 52 });
      font('normal', 10.5); tc(mute); J.text(fl, M + 44, y + 47);
      y += h + 8;
    });
    // locked
    if (d.locked.length) {
      var lh2 = 26 + d.locked.length * 12; draw(line); J.setLineWidth(1); J.setLineDashPattern([4, 3], 0); J.roundedRect(M, y, W - 2 * M, lh2, 8, 8, 'S'); J.setLineDashPattern([], 0);
      font('bold', 11.5); tc(ink); J.text(d.locked.length + ' more issue' + (d.locked.length === 1 ? '' : 's') + ' found, included in your full store audit', M + 16, y + 19);
      d.locked.forEach(function (f, i) { fill(line); J.roundedRect(M + 16, y + 27 + i * 12, 120 + ((i * 53) % 140), 6, 3, 3, 'F'); font('normal', 8); tc(mute); J.text(f.group, W - M - 16, y + 33 + i * 12, { align: 'right' }); });
      y += lh2 + 12;
    }
    // full audit box
    var bh = 160; if (y + bh > H - 36) { J.addPage(); y = M; }
    fill(teal); J.roundedRect(M, y, W - 2 * M, bh, 12, 12, 'F');
    font('bold', 15); tc([255, 255, 255]); J.text('This mini audit is only a first look', M + 20, y + 28);
    font('normal', 10.5); tc([207, 233, 241]);
    J.text(J.splitTextToSize('It checks your homepage only. It cannot show you everything that is wrong, why it costs you sales, or exactly what to fix. The full store audit, done by our team, gives you:', W - 2 * M - 40), M + 20, y + 46);
    var pts = ['Everything that is wrong with your store', 'The improvements your store needs next', 'Exactly what to fix, and in what order'];
    pts.forEach(function (p, i) { fill(cyan); J.circle(M + 26, y + 88 + i * 17, 3, 'F'); font('normal', 10.5); tc([255, 255, 255]); J.text(p, M + 36, y + 91 + i * 17); });
    fill(amber); J.roundedRect(W - M - 190, y + 84, 170, 34, 8, 8, 'F'); font('bold', 11); tc(ink); var ct = 'See full audit plans from $150'; J.textWithLink(ct, W - M - 105 - J.getTextWidth(ct) / 2, y + 105, { url: location.origin + '/pricing#audit-plans' });
    var k = C(), cl = []; draw([40, 90, 105]); J.setLineWidth(.6); J.line(M + 20, y + 134, W - M - 20, y + 134);
    font('normal', 9.5); tc([166, 215, 228]); var cxp = M + 20;
    if (k.WHATSAPP) cl.push(['WhatsApp ' + (k.WHATSAPP_DISPLAY || '+' + k.WHATSAPP), 'https://wa.me/' + String(k.WHATSAPP).replace(/\D/g, '')]);
    if (k.EMAIL) cl.push([k.EMAIL, 'mailto:' + k.EMAIL]);
    cl.push([location.host, location.origin]);
    cl.forEach(function (x) { J.textWithLink(x[0], cxp, y + 150, { url: x[1] }); cxp += J.getTextWidth(x[0]) + 24; });
    y += bh + 16;
    // footer
    font('normal', 8.5); tc(mute);
    J.text('Generated by the Marketing with Invikto free mini store audit on ' + date + '. This is an automated check of your homepage and a preview only, not a full review of your store.', W / 2, H - 26, { align: 'center', maxWidth: W - 2 * M });
    J.save('invikto-mini-audit-' + host.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() + '.pdf');
  }
  window.inviktoReportReady = function () { var b = document.getElementById('dlr'); if (b) b.onclick = open; };
  if (window.__inviktoAudit) window.inviktoReportReady();
})();
