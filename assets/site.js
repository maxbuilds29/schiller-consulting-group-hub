/* Schiller Consulting Group, Hub, Redesign 2026
   Bewusst klein: keine Scroll-Listener, nur IntersectionObserver. Ohne JavaScript bleibt alles lesbar. */
(function () {
  var doc = document;
  doc.documentElement.classList.add('js');
  var hasIO = 'IntersectionObserver' in window;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header bekommt Linie und festeren Hintergrund, sobald gescrollt wurde
  var header = doc.querySelector('[data-header]');
  var sentinel = doc.querySelector('.header-sentinel');
  if (header && sentinel && hasIO) {
    new IntersectionObserver(function (entries) {
      header.classList.toggle('is-scrolled', !entries[0].isIntersecting);
    }).observe(sentinel);
  }

  // Mobile Navigation
  var toggle = doc.querySelector('.nav-toggle');
  var panel = doc.getElementById('mobileNav');
  if (toggle && panel) {
    var closeTimer = null;
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      if (open) {
        panel.hidden = false;
        void panel.offsetHeight;
        panel.classList.add('is-open');
      } else {
        panel.classList.remove('is-open');
        closeTimer = setTimeout(function () { panel.hidden = true; closeTimer = null; }, 220);
      }
    };
    toggle.addEventListener('click', function () { setOpen(panel.hidden); });
    panel.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) { setOpen(false); toggle.focus(); }
    });
    var desktop = window.matchMedia('(min-width: 1001px)');
    if (desktop.addEventListener) desktop.addEventListener('change', function (m) { if (m.matches) setOpen(false); });
  }

  // Werte: immer genau eine Karte geöffnet
  var values = Array.prototype.slice.call(doc.querySelectorAll('[data-values] .value'));
  values.forEach(function (item) {
    item.querySelector('.value-toggle').addEventListener('click', function () {
      values.forEach(function (other) {
        var open = other === item;
        other.classList.toggle('is-open', open);
        other.querySelector('.value-toggle').setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  });

  // Formular: Ist das Versandskript nicht geladen (Netzwerkfehler, Blocker), bleiben die Felder
  // gesperrt. Dann nach dem Laden die Alternative per E-Mail einblenden.
  window.addEventListener('load', function () {
    doc.querySelectorAll('.form-fields[disabled]').forEach(function (fieldset) {
      var fallback = fieldset.parentNode.querySelector('[data-form-fallback]');
      if (fallback) fallback.hidden = false;
    });
  });

  // Inhalte erscheinen einmalig, sobald sie ins Bild kommen
  var reveals = Array.prototype.slice.call(doc.querySelectorAll('.reveal'));
  if (reduceMotion || !hasIO) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
    return;
  }
  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      revealObserver.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
  reveals.forEach(function (el) { revealObserver.observe(el); });

  // Die kreisenden Bögen im Hero pausieren, solange der Hero nicht sichtbar ist
  var orbits = doc.querySelector('.hero-orbits svg');
  if (orbits) {
    new IntersectionObserver(function (entries) {
      orbits.style.animationPlayState = entries[0].isIntersecting ? '' : 'paused';
      orbits.querySelectorAll('.orbit-spin, .orbit-core').forEach(function (el) {
        el.style.animationPlayState = entries[0].isIntersecting ? '' : 'paused';
      });
    }).observe(orbits);
  }
})();
