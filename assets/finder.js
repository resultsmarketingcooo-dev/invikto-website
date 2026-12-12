/* Plan finder: 4 questions, then a recommended audit plan and fix plan. */
(function () {
  var root = document.getElementById('pf-card'); if (!root || !window.INVIKTO_PLANS) return;
  var P = window.INVIKTO_PLANS;
  var Q = [
    { k: 'stage', q: 'Where is your store right now?', o: [['🌱', 'Just launched', 'Live for under 3 months'], ['📦', 'Getting some sales', 'But not consistent yet'], ['📈', 'Steady sales', 'Ready to grow more'], ['🚀', 'Established brand', 'Looking to scale']] },
    { k: 'rev', q: 'Roughly how much does your store sell each month?', o: [['💵', 'Under $1,000', ''], ['💰', '$1,000 – $5,000', ''], ['🏦', '$5,000 – $20,000', ''], ['💎', 'Over $20,000', '']] },
    { k: 'prob', q: 'What is your biggest problem right now?', o: [['👀', 'Visitors but few sales', 'People come but do not buy'], ['📉', 'Not enough visitors', 'Too little traffic'], ['💸', 'Ads are not profitable', 'Spending more than earning'], ['🛠️', 'Store looks outdated or slow', 'Needs a refresh'], ['🤔', 'Not sure what is wrong', 'I just know sales are low']] },
    { k: 'bud', q: 'What budget can you set aside for the audit and fixes?', o: [['🙂', 'Under $1,000', ''], ['👍', '$1,000 – $2,500', ''], ['💪', '$2,500 – $4,500', ''], ['🔥', 'Over $4,500', '']] }
  ];
  var A = {}, step = 0;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bar() { return '<div class="pf-top">' + (step ? '<button class="pf-back" type="button">← Back</button>' : '') + '<div class="pf-bar"><i style="width:' + (step / Q.length * 100) + '%"></i></div><span class="pf-step">' + (step < Q.length ? 'Question ' + (step + 1) + ' of ' + Q.length : 'Your plan') + '</span></div>'; }
  function show() {
    if (step >= Q.length) return result();
    var q = Q[step];
    root.innerHTML = bar() + '<div class="pf-q"><h3>' + q.q + '</h3><div class="pf-opts">' + q.o.map(function (o, i) {
      return '<button type="button" class="pf-opt' + (A[q.k] === i ? ' sel' : '') + '" style="--i:' + i + '" data-i="' + i + '"><span class="e" aria-hidden="true">' + o[0] + '</span>' + esc(o[1]) + (o[2] ? '<small>' + esc(o[2]) + '</small>' : '') + '</button>';
    }).join('') + '</div></div>';
    requestAnimationFrame(function () { var b = root.querySelector('.pf-bar i'); if (b) b.style.width = ((step + .35) / Q.length * 100) + '%'; });
    root.querySelectorAll('.pf-opt').forEach(function (b) { b.onclick = function () { A[q.k] = +b.dataset.i; b.classList.add('sel'); setTimeout(function () { step++; show(); }, 260); }; });
    var bk = root.querySelector('.pf-back'); if (bk) bk.onclick = function () { step--; show(); };
  }
  function pick() {
    var rev = A.rev, prob = A.prob, bud = A.bud, stage = A.stage;
    var a = Math.max(rev, stage >= 3 ? 2 : 0);
    if (prob === 2) a = Math.max(a, 3);          // ads problem: the plan with the ad account review
    if (prob === 4) a = Math.max(a, 1);          // not sure: review every key page
    var aCap = [1, 2, 3, 3][bud]; a = Math.min(a, aCap);
    if (bud === 0) a = Math.min(a, rev >= 1 ? 1 : 0);
    var f;
    if (bud === 0) f = 0;
    else if (bud === 1) f = (prob === 0 || prob === 2) && rev >= 1 ? 2 : 1;
    else if (bud === 2) f = prob === 3 ? 3 : (rev >= 2 ? 3 : 2);
    else f = prob === 3 ? 5 : (rev >= 2 ? 4 : 3);
    var why = {
      0: 'Your visitors are there, so the fastest win is fixing what stops them from buying.',
      1: 'Before spending more on traffic, make sure your store converts the visitors you already get.',
      2: 'We need to see your ad account and your store together to find where the money is leaking.',
      3: 'A store that looks outdated or loads slowly loses trust fast, so design and speed come first.',
      4: 'A full review of every key page will show you exactly what is holding sales back.'
    }[prob];
    return { a: P.audit[a], f: P.fix[f], why: why };
  }
  function card(kind, p) {
    var label = p.name + ' ($' + p.price.toLocaleString('en-US') + ')';
    return '<div class="pf-pick"><span class="k">' + kind + '</span><b>' + esc(p.name) + '</b><span class="p">$' + p.price.toLocaleString('en-US') + '</span><ul>' + p.feats.slice(0, 3).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><div class="buys" data-plan="' + esc(label) + '"><a class="btn b1" href="/get-started?plan=' + encodeURIComponent(label) + '">Choose this plan</a></div></div>';
  }
  function result() {
    var r = pick();
    root.innerHTML = bar() + '<div class="pf-res"><h3>Your recommended plan</h3><p class="why">' + esc(r.why) + '</p><div class="pf-pair">' + card('Step 1 · Full store audit', r.a) + card('Step 2 · Fix plan', r.f) + '</div><div class="pf-total"><span>Total for both: <b>$' + (r.a.price + r.f.price).toLocaleString('en-US') + '</b> · start with the audit and decide on fixes after.</span><button type="button" class="pf-again">Start again</button></div></div>';
    requestAnimationFrame(function () { var b = root.querySelector('.pf-bar i'); if (b) b.style.width = '100%'; });
    root.querySelector('.pf-again').onclick = function () { A = {}; step = 0; show(); };
    var bk = root.querySelector('.pf-back'); if (bk) bk.onclick = function () { step = Q.length - 1; show(); };
    if (window.inviktoRenderBuys) window.inviktoRenderBuys(root);
    window.inviktoTrack && window.inviktoTrack('ViewContent', { content_name: 'Plan finder result' });
  }
  show();
})();
