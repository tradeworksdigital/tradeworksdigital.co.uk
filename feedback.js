/* Call feedback form (feedback.html) -> CRM relay at /enquiry/feedback.
   Link to send a client, filled in for them:
   https://www.tradeworksdigital.co.uk/feedback.html?name=Sonil&business=Elite%20Spotless%20Solutions&email=them@example.com&call=Site%20review%20call%206%20Dec
   Every parameter is optional; anything left out they type in themselves. */
(function () {
  var form = document.querySelector('form[data-feedback]');
  if (!form || !window.fetch) return;
  var shownAt = Date.now();

  // Pre-fill from the link
  try {
    var q = new URLSearchParams(location.search);
    ['name', 'business', 'email', 'call'].forEach(function (k) {
      var v = q.get(k), el = form.querySelector('[name=' + k + ']');
      if (v && el) el.value = v.slice(0, 160);
    });
    var call = q.get('call'), about = document.querySelector('[data-call-label]');
    if (call && about) { about.textContent = 'About: ' + call.slice(0, 160); about.hidden = false; }
  } catch (e) {}

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var status = form.querySelector('[data-form-status]');
    var btn = form.querySelector('button[type="submit"]');
    status.hidden = true;
    Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (el) { el.removeAttribute('aria-invalid'); });

    var missing = null, msg = '';
    if (!form.querySelector('[name=rating_call]:checked')) { missing = form.querySelector('[name=rating_call]'); msg = 'Please pick a score for how useful the call was.'; }
    else if (!form.querySelector('[name=rating_clarity]:checked')) { missing = form.querySelector('[name=rating_clarity]'); msg = 'Please pick a score for how clearly things were explained.'; }
    else if (!form.checkValidity()) {
      missing = form.querySelector(':invalid:not(fieldset)');
      var em = form.querySelector('[name=email]');
      msg = (missing === em && em.value.trim()) ? 'That email address doesn’t look right. Please check it.' : 'Please add your name and email so we know who the feedback is from.';
    }
    if (missing) {
      if (missing.type !== 'radio') missing.setAttribute('aria-invalid', 'true');
      status.textContent = msg;
      status.hidden = false;
      missing.focus();
      return;
    }

    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
    if (data.website) return; // spam trap
    delete data.website;
    data.elapsed_ms = Date.now() - shownAt;

    btn.disabled = true;
    btn.textContent = 'Sending…';
    fetch(form.getAttribute('action'), { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('bad');
        form.hidden = true;
        var done = document.querySelector('[data-form-done]');
        if (done) { done.hidden = false; done.focus(); }
      })
      .catch(function () {
        btn.disabled = false;
        btn.textContent = 'Send Feedback';
        status.textContent = 'Something went wrong sending that. Please try again, or email mosa@tradeworksdigital.co.uk.';
        status.hidden = false;
      });
  });
})();
