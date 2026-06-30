/* Scrollytelling system-map reveal + the "Half" dot grid.
   Ported from the design handoff (CMD Homepage).
   Progressive enhancement: without JS the SVG shows everything lit
   (a complete, correct diagram); this only adds the staged reveal. */
(function () {
  function setupScrolly() {
    var steps = Array.prototype.slice.call(document.querySelectorAll('[data-step]'));
    if (!steps.length) return;
    var svg = document.querySelector('#cmd-map');
    var groups = Array.prototype.slice.call(document.querySelectorAll('[data-min-step]'));
    var cur = -1;

    function apply(n) {
      if (n === cur) return;
      cur = n;
      groups.forEach(function (g) {
        var m = +g.getAttribute('data-min-step');
        g.style.opacity = (n >= m) ? '1' : '0.1';
      });
      if (svg) {
        if (n >= 3) svg.classList.add('cmd-pulse');
        else svg.classList.remove('cmd-pulse');
      }
    }

    apply(0);

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var mid = window.innerHeight * 0.42;
        var best = 0, bestD = Infinity;
        steps.forEach(function (s) {
          var b = s.getBoundingClientRect();
          var c = b.top + b.height / 2;
          var d = Math.abs(c - mid);
          if (d < bestD) { bestD = d; best = +s.getAttribute('data-step'); }
        });
        apply(best);
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function buildDotGrid() {
    var dg = document.getElementById('dotGrid');
    if (!dg) return;
    for (var i = 0; i < 50; i++) {
      var s = document.createElement('span');
      s.style.cssText = 'aspect-ratio:1;border-radius:50%;background:' +
        (i < 22 ? '#ffb15c' : 'rgba(255,255,255,.13)');
      dg.appendChild(s);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setupScrolly(); buildDotGrid(); });
  } else {
    setupScrolly();
    buildDotGrid();
  }
})();
