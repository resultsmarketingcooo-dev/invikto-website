/* Free 15-minute call booking: weekday slots in Lagos business hours (WAT, UTC+1), shown in the visitor's own time. */
(function () {
  var root = document.getElementById('bk'); if (!root) return;
  var OPEN = 9, CLOSE = 17, STEP = 30, DAYS = 14, WAT = 1; // hours in WAT
  var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'your time';
  var booked = new Set(), day = null, slot = null;
  var $ = function (s) { return root.querySelector(s); };
  function watDate(y, m, d, h, mi) { return new Date(Date.UTC(y, m, d, h - WAT, mi)); }
  function days() {
    var out = [], now = new Date(), base = new Date(now.getTime() + WAT * 3600e3);
    for (var i = 0; out.length < 10 && i < DAYS + 6; i++) {
      var d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + i));
      var wd = d.getUTCDay(); if (wd === 0 || wd === 6) continue;
      var slots = [];
      for (var t = OPEN * 60; t < CLOSE * 60; t += STEP) { var s = watDate(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), Math.floor(t / 60), t % 60); if (s.getTime() > Date.now() + 2 * 3600e3) slots.push(s); }
      if (slots.length) out.push({ key: d.toISOString().slice(0, 10), date: slots[0], slots: slots });
    }
    return out;
  }
  var D = days();
  var fmtDay = new Intl.DateTimeFormat(undefined, { weekday: 'short' }), fmtNum = new Intl.DateTimeFormat(undefined, { day: 'numeric' }), fmtMon = new Intl.DateTimeFormat(undefined, { month: 'short' });
  var fmtTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
  var fmtFull = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  function renderDays() {
    $('.bk-days').innerHTML = D.map(function (d, i) {
      var free = d.slots.filter(function (s) { return !booked.has(s.toISOString()); }).length;
      return '<button type="button" class="bk-day' + (day === i ? ' on' : '') + '" data-i="' + i + '" style="--i:' + i + '"' + (free ? '' : ' disabled') + '><small>' + fmtDay.format(d.date) + '</small><b>' + fmtNum.format(d.date) + '</b><small>' + fmtMon.format(d.date) + '</small><i>' + (free ? free + ' free' : 'Full') + '</i></button>';
    }).join('');
    root.querySelectorAll('.bk-day').forEach(function (b) { b.onclick = function () { day = +b.dataset.i; slot = null; renderDays(); renderSlots(); }; });
  }
  function renderSlots() {
    var box = $('.bk-slots');
    if (day === null) { box.innerHTML = '<p class="bk-hint">Pick a day to see available times.</p>'; return; }
    box.innerHTML = D[day].slots.map(function (s, i) {
      var iso = s.toISOString(), taken = booked.has(iso);
      return '<button type="button" class="bk-slot' + (slot === iso ? ' on' : '') + '" data-s="' + iso + '" style="--i:' + i + '"' + (taken ? ' disabled title="Already booked"' : '') + '>' + fmtTime.format(s) + '</button>';
    }).join('');
    root.querySelectorAll('.bk-slot').forEach(function (b) { b.onclick = function () { slot = b.dataset.s; renderSlots(); details(); }; });
  }
  function details() {
    var f = $('.bk-form'); f.classList.add('on');
    $('#bk-when').textContent = fmtFull.format(new Date(slot)) + ' (' + tz + ')';
    setTimeout(function () { f.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); $('#bk-n').focus({ preventScroll: true }); }, 50);
  }
  $('#bk-tz').textContent = tz;
  renderDays(); renderSlots();
  fetch('/api/public?what=slots').then(function (r) { return r.json(); }).then(function (j) { if (j && j.booked) { j.booked.forEach(function (x) { booked.add(new Date(x).toISOString()); }); renderDays(); renderSlots(); } }).catch(function () {});
  $('.bk-form form').onsubmit = async function (e) {
    e.preventDefault();
    var m = $('#bk-m'), b = $('#bk-b'), name = $('#bk-n').value.trim(), email = $('#bk-e').value.trim();
    if (!slot) { m.textContent = 'Please pick a time first.'; return; }
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) { m.textContent = 'Please add your name and a valid email.'; return; }
    b.disabled = true; b.textContent = 'Booking…'; m.textContent = '';
    var when = new Date(slot), watStr = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(when);
    try {
      var r = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'booking', name: name, email: email, store_url: $('#bk-s').value, stage: $('#bk-t').value, slot: slot, message: 'Free 15-minute call booked for ' + watStr + ' (Lagos time). Visitor time zone: ' + tz + '. WhatsApp: ' + $('#bk-w').value + '. Notes: ' + $('#bk-x').value, company_website: $('#bk-hp').value, source_page: '/book' }) });
      var j = await r.json(); if (!j.ok) throw new Error(j.error || 'Could not book');
      booked.add(slot);
      var end = new Date(when.getTime() + 15 * 60e3), g = function (d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
      var gcal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Call with Marketing with Invikto') + '&dates=' + g(when) + '/' + g(end) + '&details=' + encodeURIComponent('Free 15-minute store call. We will confirm and send the call link by email or WhatsApp.');
      root.innerHTML = '<div class="bk-done"><i aria-hidden="true">✓</i><h2>You are booked in, ' + name.split(' ')[0].replace(/[<>&"]/g, '') + '!</h2><p class="lead"><b>' + fmtFull.format(when) + '</b><br>' + tz + '</p><p>We will confirm your call and send you the link by email' + ($('#bk-w').value ? ' or WhatsApp' : '') + '. Bring any questions about your store.</p><div class="bk-acts"><a class="btn b1" target="_blank" rel="noopener" href="' + gcal + '">Add to Google Calendar</a><a class="btn b2" href="/audit">Run the free mini store audit first</a></div></div>';
      window.inviktoTrack && window.inviktoTrack('Schedule');
    } catch (err) { m.textContent = err.message || 'Something went wrong. Please try again.'; b.disabled = false; b.textContent = 'Confirm my call'; if (/just booked/.test(err.message || '')) { booked.add(slot); slot = null; renderDays(); renderSlots(); } }
  };
})();
