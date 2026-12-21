/* AutoVox/ShopDesk deterministic landing analytics — talks to the existing Verna CTA tracker.
   No cookies, no fingerprinting, no external SaaS. Events: page_view, cta_signup,
   cta_checkout, cta_more_info, cta_call, scroll(50%). */
(function () {
  var ENDPOINT = 'https://vernallc.com/api/track';
  var page = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '') || 'index';
  var slug = 'av-' + page;
  var seen = {};
  function send(payload) {
    try {
      payload.slug = slug;
      payload.page = location.pathname;
      payload.source = 'autovox-local';
      payload.ts = new Date().toISOString();
      payload.utm_source = new URLSearchParams(location.search).get('utm_source') || '';
      payload.utm_campaign = new URLSearchParams(location.search).get('utm_campaign') || '';
      var body = JSON.stringify(payload);
      if (navigator.sendBeacon) navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }));
      else fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  send({ event: 'page_view', title: document.title, referrer: document.referrer || '' });
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var label = (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    var ev = '';
    if (a.hasAttribute('data-signup') || /\/signup(\?|$)/.test(href)) ev = 'cta_signup';
    else if (/buy\.stripe\.com/.test(href)) ev = 'cta_checkout';
    else if (/annual\.html|founding-setup\.html/.test(href)) ev = 'cta_more_info';
    else if (/^tel:/.test(href)) ev = 'cta_call';
    if (ev) send({ event: ev, label: label, href: href.slice(0, 500) });
  }, true);
  window.addEventListener('scroll', function () {
    if (seen.scroll50) return;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (h > 0 && window.scrollY / h >= 0.5) { seen.scroll50 = true; send({ event: 'scroll', depth: 50 }); }
  }, { passive: true });
})();
