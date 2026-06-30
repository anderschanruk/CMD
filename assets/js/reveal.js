/* Reveal [data-reveal] elements as they enter the viewport.
   Progressive enhancement: if there is no IntersectionObserver,
   or reduced motion is requested, everything is shown immediately
   (the CSS reduced-motion rule already makes them visible). */
(function () {
  var els = document.querySelectorAll('[data-reveal]');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduced || !('IntersectionObserver' in window)) {
    els.forEach(function (el) { el.classList.add('is-visible'); });
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  els.forEach(function (el) { io.observe(el); });
})();
