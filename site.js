/* Tradeworks Digital — shared behaviour (redesign, Oct 2026). No libraries. */
(function () {
  var doc = document.documentElement;
  doc.classList.remove('no-js');
  doc.classList.add('js');

  // iPhones only show :active (the button press effect) when a touch listener exists.
  document.addEventListener('touchstart', function () {}, { passive: true });

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Mobile menu ---------- */
  var menuBtn = document.querySelector('.sh-menu');
  var menu = document.getElementById('site-menu');
  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('is-open', open);
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuBtn.focus();
      }
    });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll('.reveal, .reveal-stagger');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    // Anything already on screen shows straight away (no flicker), the rest rises in.
    revealEls.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.9) el.classList.add('is-in');
    });
    doc.classList.add('reveal-ready');
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          ro.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    revealEls.forEach(function (el) { if (!el.classList.contains('is-in')) ro.observe(el); });
  }

  /* ---------- Pause looping animations while their section is off screen (saves battery) ---------- */
  if ('IntersectionObserver' in window) {
    var po = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { entry.target.classList.toggle('is-offscreen', !entry.isIntersecting); });
    });
    document.querySelectorAll('[data-pause-offscreen]').forEach(function (el) { po.observe(el); });
  }

  /* ---------- Count-up numbers: <span data-count="397" data-prefix="£">£397</span> ---------- */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var from = parseFloat(el.getAttribute('data-from') || '0');
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    var start = null, dur = 1600;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = prefix + Math.round(from + (target - from) * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll('[data-count]');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    counters.forEach(function (el) {
      el.textContent = (el.getAttribute('data-prefix') || '') + (el.getAttribute('data-from') || '0') + (el.getAttribute('data-suffix') || '');
    });
    function startWhenShown(el) {
      var card = el.closest('.reveal, .reveal-stagger');
      if (card && document.documentElement.classList.contains('reveal-ready') && !card.classList.contains('is-in')) {
        return setTimeout(function () { startWhenShown(el); }, 150);
      }
      setTimeout(function () { countUp(el); }, card ? 350 : 0); /* let the fade-in finish first */
    }
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { co.unobserve(entry.target); startWhenShown(entry.target); }
      });
    }, { threshold: 1, rootMargin: '-10% 0px -25% 0px' });
    counters.forEach(function (el) { co.observe(el); });
  }

  /* ---------- Mobile booking bar: appears after the first screen, hides near the booking section ---------- */
  var bar = document.querySelector('.m-cta');
  if (bar) {
    var book = document.getElementById('book');
    var bookVisible = false;
    // Shown once you're past the first screen; hidden while the booking section is on screen
    // or while a form field has focus (on iPhone the keyboard would otherwise leave the bar floating mid-screen).
    // A short lock stops it flickering while the iPhone toolbar grows and shrinks.
    var shown = false, lockedUntil = 0, ticking = false, retry = 0, LOCK_MS = 200;
    function typing() {
      var a = document.activeElement;
      return !!(a && a.matches && a.matches('input, textarea, select'));
    }
    function update() {
      ticking = false;
      var vh = document.documentElement.clientHeight;
      var y = Math.max(window.scrollY, 0);
      var want = y > vh * 0.6 && !bookVisible && !typing();
      if (want === shown) return;
      var now = Date.now();
      if (now < lockedUntil) {
        if (!retry) retry = setTimeout(function () { retry = 0; onScroll(); }, lockedUntil - now);
        return;
      }
      shown = want; lockedUntil = now + LOCK_MS;
      bar.classList.toggle('is-shown', shown);
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    document.addEventListener('focusin', onScroll);
    document.addEventListener('focusout', onScroll);
    if (book && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        // Hidden once the booking section is reached and for the rest of the page below it (footer, bottom bounce)
        bookVisible = entries[0].isIntersecting || entries[0].boundingClientRect.top < 0;
        update();
      }, { rootMargin: '0px 0px -20% 0px' }).observe(book);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  /* ---------- Enquiry form -> your CRM (Twenty webhook or relay), sent as JSON ---------- */
  var form = document.querySelector('form[data-enquiry]');
  var formShownAt = Date.now();
  if (form && window.fetch) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('[data-form-status]');
      var btn = form.querySelector('button[type="submit"]');
      status.hidden = true;
      var fields = form.querySelectorAll('input:not([type=hidden]):not([name=website]), select, textarea');
      Array.prototype.forEach.call(fields, function (el) { el.removeAttribute('aria-invalid'); if (el.getAttribute('aria-describedby') === 'form-error') el.removeAttribute('aria-describedby'); });
      if (!form.checkValidity()) {
        var bad = form.querySelector(':invalid:not(fieldset)');
        var em = form.querySelector('[name=email]');
        var msg = 'Please add your name, email and a few lines about what you need.';
        if (bad === em && em.value.trim()) msg = 'That email address doesn\u2019t look right. Please check it.';
        else if (bad && bad.name === 'service') msg = 'Please choose what we can help with.';
        Array.prototype.forEach.call(form.querySelectorAll(':invalid:not(fieldset)'), function (el) { el.setAttribute('aria-invalid', 'true'); if (status.id && !el.hasAttribute('aria-describedby')) el.setAttribute('aria-describedby', status.id); });
        status.textContent = msg;
        status.hidden = false;
        if (bad) bad.focus();
        return;
      }
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
      if (data.website) return; // spam trap: real people never see or fill this field
      delete data.website;
      if (data.service) { data.message = 'Service: ' + data.service + '\n\n' + (data.message || ''); delete data.service; } // the CRM relay keeps the message, so the choice travels inside it
      data.elapsed_ms = Date.now() - formShownAt; // the relay ignores forms filled in under 3 seconds (bots)
      if (form.getAttribute('action').indexOf('CRM_ENQUIRY_URL') !== -1) {
        status.textContent = 'This form isn\u2019t connected yet. Please email mosa@tradeworksdigital.co.uk instead.';
        status.hidden = false;
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Sending\u2026';
      fetch(form.getAttribute('action'), { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' } })
        .then(function (res) {
          if (!res.ok) throw new Error('bad');
          form.hidden = true;
          try { window.dispatchEvent(new Event('twd:lead')); } catch (err) {} // consent.js counts it in Analytics (only if cookies were accepted)
          var done = document.querySelector('[data-form-done]');
          if (done) { done.hidden = false; done.focus(); }
        })
        .catch(function () {
          btn.disabled = false;
          btn.textContent = 'Send Message';
          status.textContent = 'Something went wrong sending that. Please try again, or email mosa@tradeworksdigital.co.uk.';
          status.hidden = false;
        });
    });
  }
  /* ---------- Newsletter sign-up (footer) -> relay -> listmonk (sends the confirm email) + Twenty ---------- */
  var subShownAt = Date.now();
  Array.prototype.forEach.call(document.querySelectorAll('form[data-subscribe]'), function (sub) {
    if (!window.fetch) return;
    sub.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = sub.querySelector('[data-subscribe-status]');
      var btn = sub.querySelector('button[type="submit"]');
      var email = sub.querySelector('input[type="email"]');
      if (!email.checkValidity() || !email.value.trim()) {
        status.textContent = 'Please enter your email address.';
        status.hidden = false;
        email.focus();
        return;
      }
      var data = {};
      new FormData(sub).forEach(function (v, k) { data[k] = String(v).trim(); });
      if (data.website) return; // spam trap
      delete data.website;
      data.elapsed_ms = Date.now() - subShownAt;
      btn.disabled = true;
      btn.textContent = 'Signing you up\u2026';
      fetch(sub.getAttribute('action'), { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' } })
        .then(function (res) {
          if (!res.ok) throw new Error('bad');
          email.hidden = true;
          btn.hidden = true;
          status.textContent = 'Nearly done: check your inbox and click the link to confirm.';
          status.hidden = false;
        })
        .catch(function () {
          btn.disabled = false;
          btn.textContent = 'Sign Me Up';
          status.textContent = 'That didn\u2019t go through. Please try again in a minute.';
          status.hidden = false;
        });
    });
  });

  // Work tabs (homepage: Case studies / Blog). Arrow keys move between tabs.
  var tablists = document.querySelectorAll('[role="tablist"]');
  Array.prototype.forEach.call(tablists, function (list) {
    var tabs = list.querySelectorAll('[role="tab"]');
    function select(tab, focus) {
      Array.prototype.forEach.call(tabs, function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }
    Array.prototype.forEach.call(tabs, function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') n = tabs[0];
        if (e.key === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
    // work.html#blog (footer "Blog" link) opens the Blog tab.
    if (location.hash) {
      var want = document.getElementById('tab-' + location.hash.slice(1));
      if (want && list.contains(want)) select(want, false);
    }
  });
})();
