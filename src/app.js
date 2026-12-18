// Contact form: sends without a page reload and shows a clear result.
(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = form.querySelector('.form-status');
  var btn = form.querySelector('button[type="submit"]');
  var FALLBACK = ' You can also use the email address or WhatsApp number on this page.';

  function say(msg, isError) {
    status.textContent = msg;
    status.className = 'form-status' + (isError ? ' error' : '');
  }

  var q = new URLSearchParams(location.search);
  if (q.get('sent')) say('Thank you. Your message has been sent, and we will reply by email.', false);
  if (q.get('error')) say('Your message could not be sent. Check the fields and try again.' + FALLBACK, true);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    btn.disabled = true;
    say('Sending...', false);
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, body: j }; }); })
      .then(function (res) {
        if (res.ok) {
          form.reset();
          say('Thank you. Your message has been sent, and we will reply by email.', false);
        } else {
          say((res.body.error || 'Your message could not be sent.') + (res.status >= 500 && !/this page/.test(res.body.error || '') ? FALLBACK : ''), true);
        }
      })
      .catch(function () { say('No connection. Check your internet and try again.' + FALLBACK, true); })
      .then(function () { btn.disabled = false; });
  });
})();
