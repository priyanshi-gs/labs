/* 3D view for "Why the sexual mode of reproduction", used on both tabs.
   Top: how the offspring's DNA is made (two parents -> gametes -> zygote, or one parent copied).
   Bottom: a tank of 60 offspring fish coloured by heat tolerance; when the water is warmer than a
   fish can stand it turns grey and floats up. Reads window.__sexVal() (sim.js) every frame. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.THREE || !window.__sexVal) return;
  var T = THREE, TAU = Math.PI * 2;

  // ---------- DOM ----------
  var host = document.createElement('div'); host.id = 'rp3';
  host.innerHTML = '<canvas id="c3" aria-label="3D model: how offspring DNA is made, and a tank of offspring fish showing which survive warmer water. Drag to rotate."></canvas>' +
    '<svg id="r3svg" aria-hidden="true"></svg><div id="r3labs"></div>' +
    '<div id="r3vt"><button class="btn" id="r3zi" aria-label="Zoom in">+</button><button class="btn" id="r3zo" aria-label="Zoom out">−</button></div>' +
    '<div id="r3title"></div><div id="r3count"></div><div id="r3scale"><span>Heat tolerance</span><i></i><span class="a">low</span><span class="b">high</span></div>' +
    '<div id="r3info">Tap a label to learn what each part does. Drag to rotate.</div>';
  var cv = host.querySelector('canvas'), R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { console.warn('3D unavailable', e); return; }
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  window.__r3ok = true;
  function dock() {
    var p = !$('investigate').hidden ? 'investigate' : 'explore', vis = $(p).querySelector('.visual');
    if (host.parentNode !== vis) vis.appendChild(host);
  }
  dock();
  document.querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { setTimeout(dock, 0); }); });
  var g2 = $('investigation');
  if (g2) {
    var card = document.createElement('section'); card.className = 'card';
    card.innerHTML = '<h2>Survival in each trial</h2><div class="graphbox"></div>';
    card.querySelector('.graphbox').appendChild(g2);
    var aside = $('investigate').querySelector('.panel'); aside.insertBefore(card, aside.children[2] || null);
  }

  // ---------- scene ----------
  var sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 40);
  sc.add(new T.HemisphereLight(0xffffff, 0x6f7f9c, 1.0));
  var d1 = new T.DirectionalLight(0xffffff, 1.0); d1.position.set(1.5, 2.5, 3); sc.add(d1);
  var d2 = new T.DirectionalLight(0xcfe0ff, 0.4); d2.position.set(-2, 0.5, -1.5); sc.add(d2);
  var root = new T.Group(); sc.add(root);
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function mat(col, o) { return new T.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.45, metalness: 0 }, o || {})); }
  function mesh(geo, m, parent) { var x = new T.Mesh(geo, m); (parent || root).add(x); return x; }
  function V(x, y, z) { return new T.Vector3(x, y, z || 0); }
  function wp(o) { return o.getWorldPosition(new T.Vector3()); }
  var SPH = new T.SphereGeometry(1, 28, 20), HALF = new T.SphereGeometry(1, 28, 20, 0, Math.PI);
  var BLUE = 0x7fb2f0, PINK = 0xf39ab0;
  function tolCol(t, c) { var k = Math.max(0, Math.min(1, (t - 24) / 14)); return (c || new T.Color()).setHSL((210 - 200 * k) / 360, 0.7, 0.58); }

  // ---------- top: making the offspring ----------
  var top = new T.Group(); top.position.y = 0.66; root.add(top);
  function cellM(col) { return mat(col, { transparent: true, opacity: 0.85, roughness: 0.3 }); }
  function nucleus(parent, r, col) { var n = mesh(SPH, mat(col), parent); n.scale.setScalar(r); return n; }
  // sexual parts
  var sx = new T.Group(); top.add(sx);
  var p1 = mesh(SPH, cellM(BLUE), sx), p2 = mesh(SPH, cellM(PINK), sx);
  p1.position.set(-0.95, 0.14, 0); p2.position.set(-0.95, -0.14, 0); p1.scale.setScalar(0.11); p2.scale.setScalar(0.11);
  nucleus(p1, 0.4, 0x2b5fa8); nucleus(p2, 0.4, 0xb03658);
  var gm1 = mesh(SPH, cellM(BLUE), sx), gm2 = mesh(SPH, cellM(PINK), sx); gm1.scale.setScalar(0.065); gm2.scale.setScalar(0.065);
  nucleus(gm1, 0.4, 0x2b5fa8); nucleus(gm2, 0.4, 0xb03658);
  var zy = new T.Group(); sx.add(zy); zy.position.set(0.05, 0, 0);
  var zA = mesh(HALF, cellM(BLUE), zy), zB = mesh(HALF, cellM(PINK), zy); zB.rotation.y = Math.PI; zy.scale.setScalar(0.13); zy.rotation.y = -Math.PI / 2;
  var off = [];
  for (var i = 0; i < 3; i++) { var o = mesh(SPH, mat(0xffffff, { roughness: 0.35 }), sx); o.position.set(0.72 + (i - 1) * 0.13, (i - 1) * 0.12, 0); o.scale.setScalar(0.055); off.push(o); }
  // asexual parts
  var ax = new T.Group(); top.add(ax);
  var ap = mesh(SPH, cellM(BLUE), ax); ap.position.set(-0.9, 0, 0); ap.scale.setScalar(0.12); nucleus(ap, 0.4, 0x2b5fa8);
  var ac = [0, 1].map(function () { var c = mesh(SPH, cellM(BLUE), ax); c.scale.setScalar(0.09); nucleus(c, 0.4, 0x2b5fa8); return c; });
  var aoff = [];
  for (i = 0; i < 3; i++) { o = mesh(SPH, mat(0xffffff, { roughness: 0.35 }), ax); o.position.set(0.72 + (i - 1) * 0.13, (i - 1) * 0.12, 0); o.scale.setScalar(0.055); aoff.push(o); }
  // arrows between the steps
  var arM = mat(0xc7d3e3, { transparent: true, opacity: 0.7 }), cone = new T.ConeGeometry(0.025, 0.06, 12), shaft = new T.CylinderGeometry(0.006, 0.006, 1, 8);
  function arrow(a, b, parent) {
    var g = new T.Group(); parent.add(g);
    var d = b.clone().sub(a), L = d.length(), s = mesh(shaft, arM, g), c = mesh(cone, arM, g);
    s.scale.y = L - 0.06; s.position.y = (L - 0.06) / 2; c.position.y = L - 0.03;
    g.position.copy(a); g.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return g;
  }
  arrow(V(-0.4, 0, 0), V(-0.12, 0, 0), sx); arrow(V(0.22, 0, 0), V(0.5, 0, 0), sx);
  arrow(V(-0.74, 0, 0), V(-0.36, 0, 0), ax); arrow(V(0.22, 0, 0), V(0.5, 0, 0), ax);

  // ---------- bottom: the tank ----------
  var TW = 2.0, TH = 0.82, TD = 0.7, TY = -0.42;
  var tank = new T.Group(); tank.position.y = TY; root.add(tank);
  var water = mesh(new T.BoxGeometry(TW, TH, TD), mat(0x3a8fd6, { transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.1 }), tank); water.renderOrder = 1;
  var edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(TW, TH, TD)), new T.LineBasicMaterial({ color: 0xbfd6ee, transparent: true, opacity: 0.6 })); tank.add(edges);
  var sand = mesh(new T.BoxGeometry(TW, 0.05, TD), mat(0xd8c08a, { roughness: 1 }), tank); sand.position.y = -TH / 2 + 0.025;
  var surf = mesh(new T.PlaneGeometry(TW, TD), mat(0x9fd0ff, { transparent: true, opacity: 0.25, depthWrite: false, side: T.DoubleSide }), tank); surf.rotation.x = -Math.PI / 2; surf.position.y = TH / 2 - 0.02;
  // thermometer
  var th = new T.Group(); th.position.set(TW / 2 + 0.12, 0, 0); tank.add(th);
  mesh(new T.CylinderGeometry(0.03, 0.03, TH * 0.9, 16), mat(0xffffff, { transparent: true, opacity: 0.35, depthWrite: false }), th);
  var bulb = mesh(SPH, mat(0xdc143c), th); bulb.scale.setScalar(0.05); bulb.position.y = -TH * 0.45;
  var fill = mesh(new T.CylinderGeometry(0.016, 0.016, 1, 12), mat(0xdc143c), th);
  // fish
  var bodyG = new T.SphereGeometry(1, 16, 12), tailG = new T.ConeGeometry(1, 1, 3), eyeG = new T.SphereGeometry(1, 8, 6), eyeM = mat(0x111111), F = [];
  var rs = 99; function r() { rs = (rs * 16807) % 2147483647; return rs / 2147483647; }
  for (i = 0; i < 60; i++) {
    var fg = new T.Group(); tank.add(fg);
    var m = mat(0xffffff, { roughness: 0.4 });
    var b = mesh(bodyG, m, fg); b.scale.set(0.055, 0.03, 0.02);
    var tl = mesh(tailG, m, fg); tl.scale.set(0.028, 0.04, 0.01); tl.rotation.z = Math.PI / 2; tl.position.x = -0.068;
    var ey = mesh(eyeG, eyeM, fg); ey.scale.setScalar(0.006); ey.position.set(0.035, 0.008, 0.016);
    F.push({ g: fg, m: m, tl: tl, hx: -TW / 2 + 0.15 + r() * (TW - 0.3), hy: -TH / 2 + 0.1 + r() * (TH - 0.25), hz: -TD / 2 + 0.1 + r() * (TD - 0.2), ph: r() * TAU, sp: 0.4 + r() * 0.5, d: 0 });
  }
  var GREY = new T.Color(0x9aa6b5), _c = new T.Color(), WATER0 = new T.Color(0x3a8fd6), WATER1 = new T.Color(0xd6703a);

  // ---------- labels ----------
  var S = {};
  var LB = [
    ['Parent 1 (2n = 46)', 'L', function () { return wp(p1); }, '<b>Parent 1</b>: a body cell has <b>46 chromosomes</b> (2n) in humans.', function () { return S.sex; }],
    ['Parent 2 (2n = 46)', 'L', function () { return wp(p2); }, '<b>Parent 2</b>: a second individual with its own, slightly different DNA.', function () { return S.sex; }],
    ['Gametes (n = 23)', 'R', function () { return wp(gm1); }, '<b>Gametes</b> (egg and sperm) carry only <b>half</b> the chromosomes: 23. Otherwise the number would double every generation.', function () { return S.sex && gm1.visible; }],
    ['Zygote (2n = 46)', 'R', function () { return wp(zy).add(V(0, 0.1, 0)); }, '<b>Zygote</b>: two gametes fuse, so 23 + 23 = <b>46</b>. Half its DNA comes from each parent — a <b>new combination</b>.', function () { return S.sex && zy.visible; }],
    ['One parent', 'L', function () { return wp(ap); }, '<b>Asexual reproduction</b> needs just one parent.', function () { return !S.sex; }],
    ['DNA copied', 'R', function () { return wp(ac[1]); }, 'The parent <b>copies its DNA</b> and divides. Copying is very accurate, so the copies are almost identical.', function () { return !S.sex; }],
    ['Offspring', 'R', function () { return wp(S.sex ? off[2] : aoff[2]); }, 'The colour of each offspring shows how much heat it can stand. Sexual offspring differ much more from each other.', function () { return (S.sex ? off : aoff)[0].visible; }],
    ['Offspring that survive', 'L', function () { return S.alive ? wp(S.alive.g) : null; }, 'Fish whose <b>heat tolerance</b> is above the water temperature survive and carry the population forward.', function () { return !!S.alive; }],
    ['Offspring that die', 'L', function () { return S.dead ? wp(S.dead.g) : null; }, 'Fish that cannot tolerate the warmer water die (grey, floating). With little variation, nearly all of them can fail at once.', function () { return !!S.dead; }],
    ['Water temperature', 'R', function () { return wp(fill).add(V(0, fill.scale.y / 2, 0)); }, 'Raise the water temperature with the slider. The usual temperature is <b>30 °C</b>.']
  ];
  var labsEl = host.querySelector('#r3labs'), info = host.querySelector('#r3info'), sel = -1, DEF = 'Tap a label to learn what each part does. Drag to rotate.';
  labsEl.innerHTML = LB.map(function (l, i) { return '<button class="lb" data-i="' + i + '">' + l[0] + '</button>'; }).join('');
  labsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-i]'); if (!b) return; sel = sel === +b.dataset.i ? -1 : +b.dataset.i;
    info.innerHTML = sel < 0 ? DEF : LB[sel][3];
  });

  // ---------- interaction ----------
  var rotY = 0, user = false, drag = null, zoom = 1;
  cv.addEventListener('pointerdown', function (e) { drag = e.clientX; user = true; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', function (e) { if (drag !== null) { rotY += (e.clientX - drag) * 0.01; drag = e.clientX; } });
  ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { drag = null; }); });
  cv.addEventListener('wheel', function (e) { e.preventDefault(); zoom = Math.max(0.5, Math.min(2.2, zoom * (1 + e.deltaY * 0.001))); }, { passive: false });
  host.querySelector('#r3zi').onclick = function () { zoom = Math.max(0.5, zoom * 0.82); };
  host.querySelector('#r3zo').onclick = function () { zoom = Math.min(2.2, zoom * 1.22); };

  // ---------- frame ----------
  var svg = host.querySelector('#r3svg'), ttl = host.querySelector('#r3title'), cnt = host.querySelector('#r3count'), lastT = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!host.offsetParent) return;
    var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (cv._w !== w || cv._h !== h) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cv._w = w; cv._h = h; }
    var v = window.__sexVal(), t = RM ? 0 : ts / 1000, dt = RM ? 1 : Math.min(0.1, t - lastT); lastT = t;
    var sex = v.mode === 'sexual'; S.sex = sex;
    var use = Math.max(0.5, (w - 300) / w), fh = cam.fov * Math.PI / 360;
    var dist = Math.max((2.35 / use / 2) / (Math.tan(fh) * cam.aspect), (2.0 / 2) / Math.tan(fh)) * zoom;
    cam.position.set(0, 0.45, dist); cam.lookAt(0, 0.0, 0);
    if (!user && !RM) rotY = Math.sin(t * 0.25) * 0.3;
    root.rotation.y = rotY;

    // --- top diagram (loops every 4 s)
    sx.visible = sex; ax.visible = !sex;
    var u = RM ? 0.85 : (t * 0.25) % 1, k = ease((u - 0.1) / 0.3), fuse = ease((u - 0.4) / 0.15), kid = ease((u - 0.6) / 0.2);
    var pulse = 1 + 0.04 * Math.sin(t * 3);
    if (sex) {
      p1.scale.setScalar(0.11 * pulse); p2.scale.setScalar(0.11 * pulse);
      gm1.visible = gm2.visible = u > 0.1 && fuse < 1;
      gm1.position.copy(V(-0.95, 0.14, 0).lerp(V(-0.25, 0.1, 0), k).lerp(V(0.05, 0, 0), fuse));
      gm2.position.copy(V(-0.95, -0.14, 0).lerp(V(-0.25, -0.1, 0), k).lerp(V(0.05, 0, 0), fuse));
      zy.visible = fuse > 0.5; zy.scale.setScalar(0.13 * ease((fuse - 0.5) / 0.5)); zy.rotation.y = -Math.PI / 2 + Math.sin(t) * 0.3;
      off.forEach(function (o, i) { o.visible = kid > 0; o.scale.setScalar(0.055 * kid); tolCol(30 + v.sd * v.z[i * 7], o.material.color); });
    } else {
      ap.scale.setScalar(0.12 * pulse);
      ac.forEach(function (c, i) { c.position.set(0, (i ? 1 : -1) * 0.085 * (0.3 + 0.7 * ease((u - 0.2) / 0.4)), 0); c.scale.setScalar(0.08); });
      aoff.forEach(function (o, i) { o.visible = kid > 0; o.scale.setScalar(0.055 * kid); tolCol(30 + v.sd * v.z[i * 7], o.material.color); });
    }

    // --- tank
    var heat = Math.max(0, Math.min(1, (v.temp - 30) / 10));
    water.material.color.copy(WATER0).lerp(WATER1, heat * 0.7); water.material.opacity = 0.2 + heat * 0.1;
    var lvl = Math.max(0.02, (v.temp - 22) / 18) * TH * 0.82; fill.scale.y = lvl; fill.position.y = -TH * 0.45 + lvl / 2;
    var alive = null, dead = null;
    F.forEach(function (f, i) {
      var tv = v.tol[i], isDead = tv < v.temp;
      f.d += ((isDead ? 1 : 0) - f.d) * Math.min(1, dt * 2);
      tolCol(tv, _c); f.m.color.copy(_c).lerp(GREY, f.d);
      var sw = RM ? 0 : Math.sin(t * f.sp + f.ph), dir = RM ? 1 : (Math.cos(t * f.sp + f.ph) >= 0 ? 1 : -1);
      var x = f.hx + sw * 0.18 * (1 - f.d), y = f.hy + (TH / 2 - 0.05 - f.hy) * f.d + (RM ? 0 : Math.sin(t * 1.3 + i) * 0.01);
      f.g.position.set(Math.max(-TW / 2 + 0.08, Math.min(TW / 2 - 0.08, x)), y, f.hz);
      f.g.rotation.set(0, dir > 0 ? 0 : Math.PI, Math.PI * f.d);
      f.tl.rotation.y = RM ? 0 : Math.sin(t * 8 + i) * 0.4 * (1 - f.d);
      if (!isDead && (!alive || f.hx > alive.hx)) alive = f;
      if (isDead && f.d > 0.6 && (!dead || f.hx < dead.hx)) dead = f;
    });
    S.alive = alive; S.dead = dead;
    R.render(sc, cam);

    ttl.textContent = sex ? 'Sexual reproduction: DNA from two parents' : 'Asexual reproduction: copies of one parent';
    cnt.innerHTML = 'Water ' + v.temp + ' °C · <b class="ok">' + v.alive + ' survive</b> · <b class="bad">' + (60 - v.alive) + ' die</b>';

    // --- labels
    var lines = '', Ls = [], Rs = [];
    LB.forEach(function (l, i) {
      var el = labsEl.children[i], on = !l[4] || l[4](), p = on && l[2](); if (!p) on = false;
      el.style.display = on ? '' : 'none'; el.classList.toggle('on', i === sel); if (!on) return;
      p.project(cam); (l[1] === 'L' ? Ls : Rs).push({ el: el, x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h });
    });
    [[Ls, 'L'], [Rs, 'R']].forEach(function (pair) {
      var arr = pair[0].sort(function (a, b) { return a.y - b.y; }), y = 58;
      arr.forEach(function (q) { q.ty = Math.max(q.y, y); y = q.ty + 30; });
      var over = y - (h - 70); if (over > 0) arr.forEach(function (q) { q.ty -= over; });
      arr.forEach(function (q) {
        var ew = q.el.offsetWidth, left = pair[1] === 'L'; q.el.style.top = (q.ty - 12) + 'px';
        q.el.style.left = left ? '10px' : 'auto'; q.el.style.right = left ? 'auto' : '10px';
        var x0 = left ? 10 + ew : w - 10 - ew;
        lines += '<line x1="' + x0 + '" y1="' + q.ty + '" x2="' + q.x + '" y2="' + q.y + '" stroke="#c7d3e3" stroke-width="1.1" opacity=".85"/><circle cx="' + q.x + '" cy="' + q.y + '" r="3.2" fill="#ffd957" stroke="#002147" stroke-width="1"/>';
      });
    });
    svg.innerHTML = lines;
  }
  requestAnimationFrame(loop);
})();
