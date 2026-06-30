/* Hero 3D scene: a heart-shaped point cloud pulsing to a cardiac beat,
   inside a sparse "metabolic network" shell with outward messenger points.
   Ported verbatim (geometry + motion) from the design handoff, with the
   prototype's React/runtime wrapper removed.

   Progressive enhancement: if THREE is unavailable, or reduced motion is
   set, the gradient background + headline stand alone. We never block
   content on the canvas; on reduced motion we draw a single still frame. */
(function () {
  var CONFIG = { motion: true, density: 3600, accent: 'Ice' };

  var canvas = document.getElementById('heroCanvas');
  if (!canvas) return;

  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var still = reduced || (CONFIG.motion === false);

  var sceneObj = null, raf = null, last = 0, t = 0, tries = 0;

  function disc(THREE) {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d');
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.28, 'rgba(255,255,255,0.85)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    var tex = new THREE.Texture(c); tex.needsUpdate = true; return tex;
  }

  function buildScene() {
    var THREE = window.THREE;
    var accents = {
      Ice:  { a: '#7fe9ff', b: '#d6f6ff', n1: '#3aa6cc', n2: '#ffb15c', glow: 0x2fa6d8, msg: 0xffc070 },
      Teal: { a: '#5ef0d6', b: '#d2fff4', n1: '#2bbfa6', n2: '#ffd27a', glow: 0x1fb89a, msg: 0xffd27a },
      Sky:  { a: '#9ab8ff', b: '#dfe9ff', n1: '#5f78d8', n2: '#ffc070', glow: 0x4f6fd0, msg: 0xffc070 }
    };
    var acc = accents[CONFIG.accent] || accents.Ice;
    var count = Math.max(1200, Math.min(5200, CONFIG.density || 3600));

    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 15);
    var group = new THREE.Group(); scene.add(group);

    var tex = disc(THREE);
    var glowMat = new THREE.SpriteMaterial({ map: tex, color: acc.glow, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    var glow = new THREE.Sprite(glowMat); glow.scale.set(13, 13, 1); glow.position.set(0, -2, -2); group.add(glow);

    // Heart point cloud (parametric heart curve, area-filled)
    var hp = [], hc = [];
    var cA = new THREE.Color(acc.a), cB = new THREE.Color(acc.b);
    for (var i = 0; i < count; i++) {
      var th = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
      var x = 16 * Math.pow(Math.sin(th), 3);
      var y = 13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th);
      x *= r; y *= r;
      var z = (Math.random() - 0.5) * (2.4 * (1 - r) + 0.6);
      hp.push(x * 0.34, y * 0.34, z);
      var col = cA.clone().lerp(cB, Math.random() * 0.7); hc.push(col.r, col.g, col.b);
    }
    var hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3));
    hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3));
    var hm = new THREE.PointsMaterial({ size: 0.15, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    var heart = new THREE.Points(hg, hm); group.add(heart);

    // Metabolic network shell
    var np = [], nc = [];
    var n1 = new THREE.Color(acc.n1), n2 = new THREE.Color(acc.n2);
    var N = 300;
    for (var j = 0; j < N; j++) {
      var th2 = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), rad = 5 + Math.random() * 4.2;
      np.push(rad * Math.sin(ph) * Math.cos(th2), rad * Math.sin(ph) * Math.sin(th2) * 0.78, rad * Math.cos(ph));
      var col2 = n1.clone().lerp(n2, Math.pow(Math.random(), 2) * 0.9); nc.push(col2.r, col2.g, col2.b);
    }
    var ng = new THREE.BufferGeometry();
    ng.setAttribute('position', new THREE.Float32BufferAttribute(np, 3));
    ng.setAttribute('color', new THREE.Float32BufferAttribute(nc, 3));
    var nm = new THREE.PointsMaterial({ size: 0.09, map: tex, vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
    group.add(new THREE.Points(ng, nm));

    // Faint connecting lines
    var lp = [];
    for (var k = 0; k < N; k += 3) { lp.push(0, 0.2, 0, np[k * 3], np[k * 3 + 1], np[k * 3 + 2]); }
    var lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    var lm = new THREE.LineBasicMaterial({ color: 0x357898, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false });
    group.add(new THREE.LineSegments(lg, lm));

    // Amber messenger points travelling outward on each beat
    var M = 80, md = [], mph = [];
    var mp = new Float32Array(M * 3);
    for (var m = 0; m < M; m++) {
      var th3 = Math.random() * Math.PI * 2, ph3 = Math.acos(2 * Math.random() - 1);
      md.push(Math.sin(ph3) * Math.cos(th3), Math.sin(ph3) * Math.sin(th3) * 0.78, Math.cos(ph3));
      mph.push(Math.random());
    }
    var mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    var mm = new THREE.PointsMaterial({ size: 0.22, map: tex, color: acc.msg, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
    group.add(new THREE.Points(mg, mm));

    function beat(tt) {
      var p = (tt % 0.95) / 0.95;
      return Math.exp(-Math.pow((p - 0.12) / 0.045, 2)) + 0.45 * Math.exp(-Math.pow((p - 0.34) / 0.07, 2));
    }

    return {
      renderer: renderer, scene: scene, camera: camera, narrow: false,
      visible: true, px: 0, py: 0, tpx: 0, tpy: 0,
      update: function (dt, tt) {
        var b = beat(tt);
        group.rotation.y = 0.12 * Math.sin(tt * 0.3) + this.tpx * 0.15;
        group.rotation.x = -0.04 + this.tpy * 0.2;
        group.position.x = (this.narrow ? 0 : 3.4) + this.tpx * 1.2;
        group.position.y = this.narrow ? 3.0 : 2.2;
        hm.size = 0.14 + 0.06 * b;
        heart.scale.setScalar(1 + 0.05 * b);
        glowMat.opacity = 0.52 + 0.3 * b; glow.scale.setScalar(13 + 1.5 * b);
        lm.opacity = 0.06 + 0.09 * b;
        for (var i = 0; i < M; i++) {
          var ph = (mph[i] + (tt * 4.6) / 14) % 1; var d = ph * 8.5;
          mp[i * 3] = md[i * 3] * d; mp[i * 3 + 1] = md[i * 3 + 1] * d; mp[i * 3 + 2] = md[i * 3 + 2] * d;
        }
        mg.attributes.position.needsUpdate = true; mm.opacity = 0.45 + 0.5 * b;
      },
      render: function () { renderer.render(scene, camera); },
      resize: function () {
        var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
        this.narrow = w < 760;
        camera.position.z = this.narrow ? 18.5 : 15;
        renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      }
    };
  }

  function loop(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    var s = sceneObj;
    if (s && s.visible) {
      try {
        s.tpx += (s.px - s.tpx) * 0.06; s.tpy += (s.py - s.tpy) * 0.06;
        s.update(dt, t); s.render();
      } catch (e) { /* swallow per-frame errors */ }
    }
    raf = requestAnimationFrame(loop);
  }

  function init() {
    try {
      var s = buildScene();
      sceneObj = s;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          es.forEach(function (e) { s.visible = e.isIntersecting; });
        }, { threshold: 0.02 }).observe(canvas);
      }
      if ('ResizeObserver' in window) { new ResizeObserver(function () { s.resize(); }).observe(canvas); }
      canvas.addEventListener('pointermove', function (ev) {
        var b = canvas.getBoundingClientRect();
        s.px = (ev.clientX - b.left) / b.width - 0.5;
        s.py = (ev.clientY - b.top) / b.height - 0.5;
      });
      canvas.addEventListener('pointerleave', function () { s.px = 0; s.py = 0; });
      s.resize();
      last = performance.now();
      if (still) { s.update(0, 0.42); s.render(); }
      else { raf = requestAnimationFrame(loop); }
    } catch (e) { console.warn('CMD hero init failed', e); }
  }

  // Wait for THREE (CDN) to be ready, then start.
  (function tick() {
    if (window.THREE) { init(); return; }
    if (tries++ > 80) return;
    setTimeout(tick, 120);
  })();
})();
