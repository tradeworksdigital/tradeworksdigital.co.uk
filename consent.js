/* Tradeworks Digital: cookie choice + Google Analytics (GA4).
   Analytics only loads after the visitor taps Accept. Reject (or no answer) = nothing loads, no cookies set.
   The choice is kept in localStorage for 6 months. "Cookie settings" in the footer reopens the banner. */
(function () {
  var GA_ID = 'G-H2EWT163MS';
  var KEY = 'twd-cookie-choice';
  var MAX_AGE = 1000 * 60 * 60 * 24 * 182; // ask again after ~6 months

  function readChoice() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && (saved.v === 'accept' || saved.v === 'reject') && Date.now() - saved.t < MAX_AGE) return saved.v;
    } catch (e) {}
    return null;
  }
  function saveChoice(v) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: v, t: Date.now() })); } catch (e) {}
  }

  /* ---------- Google Analytics, loaded only after Accept ---------- */
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  var gaLoaded = false;

  function loadAnalytics() {
    if (gaLoaded) return;
    gaLoaded = true;
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  function removeAnalyticsCookies() {
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (/^_ga/.test(name)) {
        ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
          document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
        });
      }
    });
  }

  /* Lead events: sent only when Analytics is on. Mark these as key events in GA. */
  function track(name, params) { if (gaLoaded) window.gtag('event', name, params || {}); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href], [data-cal-link]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var where = { link_text: (a.textContent || '').trim().slice(0, 60), page: location.pathname };
    if (href.indexOf('tel:') === 0) track('call_click', where);
    else if (href.indexOf('mailto:') === 0) track('email_click', where);
    else if (href.indexOf('cal.com') !== -1 || a.hasAttribute('data-cal-link')) track('book_call_click', where);
    else if (href.indexOf('g.page/r/') !== -1) track('review_link_click', where);
  });
  window.addEventListener('twd:lead', function () { track('generate_lead', { form: 'enquiry', page: location.pathname }); });

  /* ---------- Banner ---------- */
  var banner;
  function buildBanner() {
    banner = document.createElement('div');
    banner.className = 'cookie-banner on-dark';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie choice');
    banner.innerHTML =
      '<p class="cookie-text">Can we use Google Analytics cookies to see how people use this site? ' +
      'They stay off unless you accept. <a href="privacy-policy.html#cookies">More about cookies</a></p>' +
      '<div class="cookie-actions">' +
      '<button type="button" class="cookie-btn btn btn-ghost" data-choice="reject">Reject</button>' +
      '<button type="button" class="cookie-btn btn btn-ghost" data-choice="accept">Accept</button>' +
      '</div>';
    banner.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-choice]');
      if (!btn) return;
      var v = btn.getAttribute('data-choice');
      saveChoice(v);
      if (v === 'accept') loadAnalytics();
      else if (gaLoaded) { removeAnalyticsCookies(); location.reload(); return; } // switch it off properly
      else removeAnalyticsCookies();
      hideBanner();
    });
    document.body.appendChild(banner);
  }
  function showBanner() {
    if (!banner) buildBanner();
    banner.hidden = false;
    document.documentElement.classList.add('has-cookie-banner');
  }
  function hideBanner() {
    if (banner) banner.hidden = true;
    document.documentElement.classList.remove('has-cookie-banner');
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('[data-cookie-settings]');
    if (!link) return;
    e.preventDefault();
    showBanner();
    var first = banner.querySelector('[data-choice="reject"]');
    if (first) first.focus();
  });

  function start() {
    var choice = readChoice();
    if (choice === 'accept') loadAnalytics();
    else if (choice === null) showBanner();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
