/*
  Kontaktformular-Versand ueber EmailJS (kostenloser Free-Plan, siehe emailjs-config.js).
  Gleicher Stand wie bei Schiller Consulting (Sicherheitsanpassungen September 2026).

  Ablauf pro Absenden:
  1. Honeypot, Doppelversand-Sperre, native Validierung, Laengenbegrenzung.
  2. EIN EmailJS-Send an das Haupt-Template (interne Benachrichtigung). Die Dankes-Mail an den Kunden
     laeuft ueber das im Dashboard verlinkte Auto-Reply-Template.
  3. Erfolg/Fehler als Text direkt unter dem Formular.

  Die Felder sind im HTML gesperrt (<fieldset disabled>) und werden erst hier freigeschaltet. Ohne dieses
  Skript kann das Formular nie nativ (mit Daten in URL oder Request) abgeschickt werden.
*/
(function () {
  var SITE = 'Schiller Consulting Group';

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    var cfg = window.EMAILJS_CONFIG;
    var forms = document.querySelectorAll('form.form-card');
    if (!forms.length) return;

    if (typeof emailjs !== 'undefined' && cfg && cfg.publicKey && cfg.publicKey.indexOf('DEIN_') !== 0) {
      emailjs.init({ publicKey: cfg.publicKey });
    }

    forms.forEach(function (form) {
      var statusEl = form.querySelector('.form-status');
      if (!statusEl) {
        statusEl = document.createElement('div');
        statusEl.className = 'form-status';
        statusEl.setAttribute('aria-live', 'polite');
        var submitBtnRef = form.querySelector('.form-submit');
        if (submitBtnRef && submitBtnRef.parentNode) submitBtnRef.insertAdjacentElement('afterend', statusEl);
        else form.appendChild(statusEl);
      }

      var submitBtn = form.querySelector('.form-submit');
      var submitBtnDefaultHTML = submitBtn ? submitBtn.innerHTML : '';
      var sourcePage = form.getAttribute('data-source') || document.title;
      var lastSentAt = 0;

      form.addEventListener('submit', function (e) {
        e.preventDefault();

        // Honeypot: Das unsichtbare Feld "website" fuellen nur Bots aus. Kein Versand, neutrale Rueckmeldung.
        var honeypot = form.querySelector('[name="website"]');
        if (honeypot && honeypot.value) {
          statusEl.textContent = 'Vielen Dank! Ihre Nachricht ist angekommen.';
          statusEl.className = 'form-status is-success';
          form.reset();
          return;
        }

        if (lastSentAt && Date.now() - lastSentAt < 60000) {
          statusEl.textContent = 'Ihre Nachricht wurde bereits gesendet. Wir melden uns bei Ihnen.';
          statusEl.className = 'form-status is-success';
          return;
        }

        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }

        var cfgNow = window.EMAILJS_CONFIG;
        var notConfigured = !cfgNow || !cfgNow.publicKey || cfgNow.publicKey.indexOf('DEIN_') === 0 ||
          !cfgNow.serviceId || !cfgNow.templateNotify;
        if (notConfigured || typeof emailjs === 'undefined') {
          statusEl.textContent = 'Der Versand ist gerade nicht möglich. Bitte schreiben Sie uns direkt an info@schillerconsulting.de.';
          statusEl.className = 'form-status is-error';
          return;
        }

        var clip = function (name, max) {
          var el = form.querySelector('[name="' + name + '"]');
          return el ? el.value.trim().slice(0, max) : '';
        };
        var salutationRaw = clip('salutation', 10);
        var firstName = clip('firstName', 80);
        var lastName = clip('lastName', 80);
        var customerEmail = clip('email', 254);
        var message = clip('message', 3000);
        var siteName = cfgNow.siteName || SITE;

        var greeting = salutationRaw === 'Herr' ? ('Sehr geehrter Herr ' + lastName)
          : salutationRaw === 'Frau' ? ('Sehr geehrte Frau ' + lastName)
          : ('Guten Tag ' + firstName + ' ' + lastName);

        var params = {
          salutation: salutationRaw === 'Herr' || salutationRaw === 'Frau' ? salutationRaw : 'Keine Angabe',
          greeting: greeting,
          first_name: firstName,
          last_name: lastName,
          customer_email: customerEmail,
          email: customerEmail,
          phone: '(nicht abgefragt)',
          message: message,
          source_page: sourcePage,
          to_email: cfgNow.toEmail,
          site_name: siteName,
          email_subject: 'Vielen Dank für Ihre Anfrage bei ' + siteName,
          // Bewusst OHNE Nachricht oder andere Freitexte: sonst liesse sich die Auto-Reply missbrauchen,
          // um beliebigen Text unter unserem Namen an fremde Adressen zu schicken.
          email_body: 'vielen Dank für Ihre Anfrage über unsere Website ' + siteName + '. Wir haben Ihre Nachricht erhalten und melden uns innerhalb von 24 Stunden bei Ihnen.'
            + '\n\nHerzliche Grüße\nIhr Team von ' + siteName
        };

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Wird gesendet …';
        }
        statusEl.textContent = '';
        statusEl.className = 'form-status';

        emailjs.send(cfgNow.serviceId, cfgNow.templateNotify, params)
          .then(function () {
            statusEl.textContent = 'Vielen Dank! Ihre Nachricht ist angekommen. Wir melden uns innerhalb von 24 Stunden.';
            statusEl.className = 'form-status is-success';
            lastSentAt = Date.now();
            form.reset();
          })
          .catch(function (err) {
            console.error('EmailJS Versand fehlgeschlagen:', err);
            statusEl.textContent = 'Der Versand hat nicht geklappt. Bitte versuchen Sie es erneut oder schreiben Sie uns direkt an info@schillerconsulting.de.';
            statusEl.className = 'form-status is-error';
          })
          .finally(function () {
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.innerHTML = submitBtnDefaultHTML;
            }
          });
      });

      var fieldset = form.querySelector('.form-fields');
      if (fieldset) fieldset.disabled = false;
      var fallback = form.querySelector('[data-form-fallback]');
      if (fallback) fallback.hidden = true;
    });
  });
})();
