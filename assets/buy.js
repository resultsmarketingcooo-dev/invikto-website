/* Turns each plan's buy area into WhatsApp and email buttons, using the details in contact.js. */
(function () {
  var C = window.INVIKTO_CONTACT || {};
  var wa = String(C.WHATSAPP || '').replace(/\D/g, ''), em = String(C.EMAIL || '').trim();
  if (!wa && !em) return;
  var waIco = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4a.5.5 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3Z"/></svg>';
  var mIco = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
  document.querySelectorAll('.buys[data-plan]').forEach(function (b) {
    var plan = b.getAttribute('data-plan'), kind = b.getAttribute('data-kind') || 'plan';
    var text = 'Hi Invikto, I would like to buy the ' + plan + '.\nMy store: \nPlease send me the next steps and payment details.';
    var h = '';
    if (wa) h += '<a class="btn bwa" target="_blank" rel="noopener" href="https://wa.me/' + wa + '?text=' + encodeURIComponent(text) + '">' + waIco + 'Buy on WhatsApp</a>';
    if (em) h += '<a class="btn bem" href="mailto:' + em + '?subject=' + encodeURIComponent('Purchase: ' + plan) + '&body=' + encodeURIComponent(text) + '">' + mIco + 'Buy by email</a>';
    b.innerHTML = h;
    b.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { window.inviktoTrack && window.inviktoTrack('InitiateCheckout', { content_name: plan }); }); });
  });
})();
