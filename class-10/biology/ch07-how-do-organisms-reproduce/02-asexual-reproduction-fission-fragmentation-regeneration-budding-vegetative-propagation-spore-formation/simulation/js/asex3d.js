/* 3D view for the asexual reproduction lab, used on both tabs: one animated 3D model per method
   (Amoeba, Plasmodium, Spirogyra, Planaria, Hydra, Bryophyllum, Rhizopus), driven by the lab's
   own animation phase. Reads the lab state from window.__asexVal() (sim.js) every frame. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.THREE || !window.__asexVal) return;
  var T = THREE, TAU = Math.PI * 2;

  // ---------- DOM ----------
  var host = document.createElement('div'); host.id = 'rp3';
  host.innerHTML = '<canvas id="c3" aria-label="3D model of the chosen kind of asexual reproduction. Drag to rotate."></canvas>' +
    '<svg id="r3svg" aria-hidden="true"></svg><div id="r3labs"></div>' +
    '<div id="r3vt"><button class="btn" id="r3zi" aria-label="Zoom in">+</button><button class="btn" id="r3zo" aria-label="Zoom out">−</button></div>' +
    '<div id="r3title"></div><div id="r3stages"></div><div id="r3pop"></div>' +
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
    card.innerHTML = '<h2>Individuals vs time</h2><div class="graphbox"></div>';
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
  function mat(col, o) { return new T.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.5, metalness: 0 }, o || {})); }
  function glass(col, op) { return mat(col, { transparent: true, opacity: op || 0.45, depthWrite: false, roughness: 0.3, side: T.DoubleSide }); }
  function mesh(geo, m, parent) { var x = new T.Mesh(geo, m); if (parent) parent.add(x); return x; }
  var SPH = new T.SphereGeometry(1, 32, 22), SPHs = new T.SphereGeometry(1, 14, 10), CYL = new T.CylinderGeometry(1, 1, 1, 18);
  function tube(pts, r, m, parent) { return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, r, 8), m, parent); }
  function V(x, y, z) { return new T.Vector3(x, y, z || 0); }
  function wp(o) { return o.getWorldPosition(new T.Vector3()); }
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  // Each builder returns { labels: [[name, side, () => world point, info, visible?]], up(p, t) }
  var B = {};

  B.binary = function (g) { // Amoeba
    var cyt = glass(0x9fe0b4, 0.55), nm = mat(0x7a3fc0), cells = [], nucs = [], pods = [];
    for (var i = 0; i < 2; i++) {
      var c = mesh(SPH, cyt, g); cells.push(c); c.renderOrder = 2;
      var n = mesh(SPH, nm, g); nucs.push(n);
      for (var j = 0; j < 4; j++) { var pd = mesh(SPH, cyt, g); pd.renderOrder = 2; pods.push(pd); }
    }
    return {
      labels: [
        ['Nucleus', 'L', function () { return wp(nucs[0]); }, '<b>Nucleus</b>: carries the DNA. In binary fission it divides <b>first</b>, so each daughter cell gets a copy.'],
        ['Cytoplasm', 'R', function () { return wp(cells[1]).add(V(0.1, 0.22, 0.3)); }, '<b>Cytoplasm</b> pinches in the middle and splits into two roughly equal halves.'],
        ['Pseudopodia', 'R', function () { return wp(pods[5]); }, '<b>Pseudopodia</b> (“false feet”): finger-like bulges Amoeba uses to move and catch food. They keep changing shape.'],
        ['Daughter cells', 'L', function () { return wp(cells[0]).add(V(-0.1, 0.3, 0.2)); }, '<b>Two daughter cells</b>, each a complete Amoeba, similar to the parent. Leishmania splits the same way but in a definite plane.', function () { return S.p > 0.62; }]
      ],
      up: function (p, t) {
        var nd = ease(p / 0.3) * 0.28, sep = ease((p - 0.3) / 0.55) * 0.62, r = 0.62 - 0.2 * ease((p - 0.3) / 0.5);
        cells.forEach(function (c, i) {
          var s = i ? 1 : -1; c.position.set(s * sep, 0, 0); c.scale.set(r * (1 + 0.05 * Math.sin(t * 2 + i)), r * 0.72, r * 0.85);
          nucs[i].position.set(s * Math.max(nd, sep), 0.02, 0.05); nucs[i].scale.setScalar(0.12);
          for (var j = 0; j < 4; j++) {
            var a = j * 1.7 + i * 2 + Math.sin(t * 0.8 + j) * 0.4, pd = pods[i * 4 + j], ext = 0.85 + 0.12 * Math.sin(t * 1.3 + j * 2);
            pd.position.set(c.position.x + Math.cos(a) * r * ext * (j % 2 ? 1 : 0.8) * (s * Math.cos(a) > -0.3 ? 1 : 0.3), Math.sin(a) * r * 0.62 * ext, Math.sin(a * 2) * r * 0.3);
            pd.scale.setScalar(r * 0.24);
          }
        });
      }
    };
  };

  B.multiple = function (g, k) { // Plasmodium
    var wall = mesh(SPH, glass(0xf2a7b8, 0.35), g); wall.renderOrder = 3;
    var nm = mat(0x7a3fc0), cm = glass(0xb9c8ff, 0.6), D = [];
    for (var i = 0; i < k; i++) {
      var y = 1 - 2 * (i + 0.5) / k, rr = Math.sqrt(1 - y * y), a = i * 2.39996;
      var dir = V(rr * Math.cos(a), y, rr * Math.sin(a));
      var grp = new T.Group(); g.add(grp);
      var n = mesh(SPH, nm, grp), c = mesh(SPH, cm, grp); c.renderOrder = 2; n.scale.setScalar(0.045);
      D.push({ g: grp, n: n, c: c, d: dir });
    }
    return {
      labels: [
        ['Parent cell', 'L', function () { return wp(wall).add(V(-0.45, 0.35, 0.3)); }, '<b>Parent cell</b>: Plasmodium, the malaria parasite, inside a red blood cell. Its outer layer holds everything in until it bursts.', function () { return S.p < 0.68; }],
        ['Nuclei', 'R', function () { return wp(D[0].n); }, '<b>Nucleus divides many times</b> without the cell splitting, giving many nuclei in one cell.'],
        ['Cytoplasm around each nucleus', 'R', function () { return wp(D[Math.min(2, D.length - 1)].c); }, 'Each new nucleus gets a little <b>cytoplasm</b> around it, forming a small cell inside the parent.', function () { return S.p > 0.33; }],
        ['Daughter cells', 'L', function () { return wp(D[D.length - 1].g); }, '<b>Many daughter cells</b> are released at once when the parent bursts — ' + k + ' from one parent here.', function () { return S.p > 0.68; }]
      ],
      up: function (p, t) {
        var shown = Math.max(1, Math.round(k * ease(p / 0.33))), burst = ease((p - 0.66) / 0.3);
        wall.visible = burst < 0.98; wall.scale.setScalar(0.62 * (1 + burst * 0.5)); wall.material.opacity = 0.35 * (1 - burst);
        D.forEach(function (o, i) {
          o.g.visible = i < shown;
          var rad = shown > 1 ? 0.36 + burst * 0.55 : 0;
          o.g.position.copy(o.d).multiplyScalar(rad); o.g.position.y += Math.sin(t + i) * 0.01;
          o.c.visible = p > 0.33; o.c.scale.setScalar(0.1 * ease((p - 0.33) / 0.15));
        });
      }
    };
  };

  B.frag = function (g, k) { // Spirogyra
    var nf = Math.min(k, 8), per = 3, wallM = glass(0xc8f0b0, 0.4), chlM = mat(0x2e9a30, { roughness: 0.6 }), C = [];
    var hel = []; for (var i = 0; i <= 60; i++) { var a = i / 60 * TAU * 2; hel.push(V(i / 60 - 0.5, 0.75 * Math.cos(a), 0.75 * Math.sin(a))); }
    var helG = new T.TubeGeometry(new T.CatmullRomCurve3(hel), 80, 0.07, 6);
    for (i = 0; i < nf * per; i++) {
      var cg = new T.Group(); g.add(cg);
      var w = mesh(CYL, wallM, cg); w.rotation.z = Math.PI / 2; w.renderOrder = 2;
      var ch = mesh(helG, chlM, cg);
      C.push({ g: cg, w: w, ch: ch, f: Math.floor(i / per) });
    }
    return {
      labels: [
        ['Filament of cells', 'L', function () { return wp(C[0].g).add(V(0, 0.1, 0)); }, '<b>Spirogyra</b> is a simple multicellular alga: a long thread (filament) of similar cells joined end to end.'],
        ['Spiral chloroplast', 'R', function () { return wp(C[C.length - 2].ch); }, 'Each cell has a ribbon-like <b>spiral chloroplast</b> for photosynthesis. Every cell can do all life processes on its own.'],
        ['Fragment', 'L', function () { return wp(C[per].g); }, 'The mature filament simply <b>breaks into fragments</b> (' + nf + ' here). No special cells are needed.', function () { return S.p > 0.36; }],
        ['New filament grows', 'R', function () { return wp(C[C.length - 1].g); }, 'Each fragment’s cells divide and it <b>grows into a new filament</b>, like the parent.', function () { return S.p > 0.68; }]
      ],
      up: function (p, t) {
        var gap = ease((p - 0.33) / 0.3) * 0.16, grow = ease((p - 0.66) / 0.3);
        var cl = Math.min(2.2 / (nf * per), 0.26) * (1 + grow * 0.6), r = Math.min(0.09, cl * 0.42), fragW = per * cl;
        var total = nf * fragW + (nf - 1) * gap, x0 = -total / 2;
        C.forEach(function (c, i) {
          c.g.position.set(x0 + c.f * (fragW + gap) + (i % per + 0.5) * cl, Math.sin(t * 0.8 + c.f) * 0.01 * (gap > 0 ? 1 : 0), 0);
          c.w.scale.set(r, cl * 0.98, r); c.ch.scale.set(cl * 0.92, r, r); c.ch.rotation.x = t * 0.3;
        });
      }
    };
  };

  B.regen = function (g, k) { // Planaria
    var res = regen0(g, k); res.tilt = 0.75; return res;
  };
  function regen0(g, k) {
    var np = Math.min(k, 6), body = mat(0xe3c39a, { roughness: 0.65 }), eyeM = mat(0x111111), newM = mat(0xffd34a, { emissive: 0x4a3600 }), cutM = new T.LineDashedMaterial({ color: 0xff4d6a, dashSize: 0.03, gapSize: 0.025 }), P = [];
    for (var i = 0; i < np; i++) {
      var pg = new T.Group(); g.add(pg);
      var b = mesh(SPH, body, pg), head = new T.Group(); pg.add(head);
      var hb = mesh(SPH, body, head); hb.scale.set(0.09, 0.045, 0.12);
      var au = [-1, 1].map(function (s) { var a = mesh(SPH, body, head); a.scale.set(0.05, 0.03, 0.05); a.position.set(-0.02, 0, s * 0.11); return a; });
      var eyes = [-1, 1].map(function (s) { var e = mesh(SPHs, eyeM, head); e.scale.setScalar(0.026); e.position.set(0.01, 0.045, s * 0.045); return e; });
      var n1 = mesh(SPH, newM, pg), n2 = mesh(SPH, newM, pg);
      P.push({ g: pg, b: b, head: head, n1: n1, n2: n2, eyes: eyes });
    }
    var cuts = [];
    for (i = 1; i < np; i++) { var lg = new T.BufferGeometry().setFromPoints([V(0, 0.02, -0.3), V(0, 0.02, 0.3)]); var ln = new T.Line(lg, cutM); ln.computeLineDistances(); g.add(ln); cuts.push(ln); }
    return {
      labels: [
        ['Eye spots (head end)', 'L', function () { return wp(P[0].eyes[0]); }, '<b>Planaria</b>, a flatworm, has light-sensitive <b>eye spots</b> at its head end.'],
        ['Cut', 'R', function () { return cuts.length ? wp(cuts[0]).add(V(0, 0.02, 0.3)) : wp(P[0].g); }, 'The body is <b>cut into ' + np + ' pieces</b>. Regeneration happens only when the body is broken.', function () { return S.p > 0.25 && S.p < 0.6 && cuts.length; }],
        ['New cells form missing parts', 'R', function () { return wp(P[np - 1].n1); }, 'Special cells near the cut <b>divide and differentiate</b> to rebuild the missing head or tail (yellow).', function () { return S.p > 0.62 && S.p < 0.97; }],
        ['New Planaria', 'L', function () { return wp(P[np - 1].b).add(V(0, 0.05, 0)); }, 'Each piece becomes a <b>complete new Planaria</b>, so one worm gave ' + np + '.', function () { return S.p > 0.9; }]
      ],
      up: function (p, t) {
        var cut = ease((p - 0.3) / 0.25), reg = ease((p - 0.62) / 0.33), W = 1.45, gp = cut * 0.2;
        var segW = W / np, full = segW + (W - segW) * reg * 0.45, total = np * full + (np - 1) * gp, x0 = -total / 2;
        P.forEach(function (o, i) {
          var cx = x0 + i * (full + gp) + full / 2;
          o.g.position.set(cx, Math.sin(t * 1.5 + i) * 0.008, 0);
          o.b.scale.set(full / 2, 0.05, 0.16);
          var hasHead = i === 0 || reg > 0.5; o.head.visible = hasHead; o.head.position.set(-full / 2 + 0.02, 0.005, 0);
          if (i) o.head.scale.setScalar(Math.max(0.01, ease((reg - 0.5) / 0.5)));
          var s = reg > 0 && reg < 1 ? 0.07 * Math.sin(reg * Math.PI) : 0;
          o.n1.visible = o.n2.visible = s > 0.002;
          o.n1.position.set(-full / 2, 0, 0); o.n2.position.set(full / 2, 0, 0); o.n1.scale.set(s, s * 0.5, s * 1.4); o.n2.scale.set(s, s * 0.5, s * 1.4);
          if (i === 0) o.n1.visible = false; if (i === np - 1) o.n2.visible = false;
        });
        cuts.forEach(function (c, i) { c.visible = p > 0.22 && cut < 1; c.position.x = x0 + (i + 1) * (full + gp) - gp / 2; });
      }
    };
  }

  function hydraBody(parent, m, tm, n) {
    var prof = [V(0, -0.55), V(0.11, -0.55), V(0.13, -0.5), V(0.09, -0.3), V(0.1, 0), V(0.13, 0.3), V(0.14, 0.45), V(0.09, 0.53), V(0.03, 0.57), V(0, 0.575)];
    var gr = new T.Group(); parent.add(gr);
    mesh(new T.LatheGeometry(prof.map(function (q) { return new T.Vector2(q.x, q.y); }), 28), m, gr);
    var tents = [];
    for (var i = 0; i < n; i++) {
      var a = i / n * TAU, c = Math.cos(a), s = Math.sin(a);
      var tg = tube([V(0.08 * c, 0.52, 0.08 * s), V(0.2 * c, 0.68, 0.2 * s), V(0.36 * c, 0.74, 0.36 * s), V(0.48 * c, 0.62, 0.48 * s)], 0.014, tm, gr);
      tents.push(tg);
    }
    return { g: gr, tents: tents };
  }
  B.bud = function (g) { // Hydra
    var bm = mat(0x7fd1bb, { roughness: 0.55 }), tm = mat(0x5fbca5), ground = mesh(new T.CylinderGeometry(1.2, 1.2, 0.04, 40), mat(0x8a7656, { roughness: 0.9 }), g);
    ground.position.y = -0.62;
    var par = hydraBody(g, bm, tm, 6); par.g.position.set(-0.3, -0.04, 0);
    var bud = hydraBody(g, mat(0x9fe2cf), tm, 5);
    return {
      labels: [
        ['Parent Hydra', 'L', function () { return wp(par.g).add(V(-0.05, -0.15, 0.1)); }, '<b>Hydra</b>: a small multicellular animal of fresh water. The parent <b>survives</b> budding.'],
        ['Tentacles', 'L', function () { return wp(par.tents[1]).add(V(0.05, 0.7, 0.2)); }, '<b>Tentacles</b> catch food. The bud grows its own once it is big enough.'],
        ['Bud', 'R', function () { return wp(bud.g).add(V(0, 0.08, 0.05)); }, 'Regenerative cells at one spot <b>divide repeatedly</b> to form an outgrowth, the <b>bud</b>.', function () { return S.p < 0.72; }],
        ['Bud detaches', 'R', function () { return wp(bud.g).add(V(0, 0.15, 0.05)); }, 'The mature bud is a tiny Hydra. It <b>detaches</b> and lives on its own. Yeast also reproduces by budding.', function () { return S.p >= 0.72; }],
        ['Basal disc', 'L', function () { return wp(par.g).add(V(0, -0.53, 0.05)); }, 'The <b>basal disc</b> sticks Hydra to a surface.']
      ],
      up: function (p, t) {
        var bs = 0.15 + 0.85 * ease(p / 0.6), det = ease((p - 0.7) / 0.28);
        par.g.rotation.z = Math.sin(t * 0.7) * 0.04;
        bud.g.scale.setScalar(0.45 * bs);
        var attach = V(-0.3 + 0.12, -0.05, 0), off = V(0.22 * 0.45 * bs, 0.12 * 0.45 * bs, 0);
        var free = V(0.55, -0.62 + 0.55 * 0.45, 0);
        bud.g.position.copy(attach.clone().add(off).lerp(free, det));
        bud.g.rotation.z = -1.1 * (1 - det) + Math.sin(t) * 0.03;
        bud.tents.forEach(function (x) { x.visible = p > 0.33; x.scale.setScalar(Math.max(0.01, ease((p - 0.33) / 0.25))); });
      }
    };
  };

  B.veg = function (g, k) { // Bryophyllum
    g.position.y = 0.18;
    var soil = mesh(new T.BoxGeometry(2.5, 0.16, 1.3), mat(0x7a5434, { roughness: 1 }), g); soil.position.y = -0.58;
    var shp = new T.Shape(), N = 200;
    for (var i = 0; i <= N; i++) { var a = i / N * TAU, r = 0.92 + 0.08 * Math.abs(Math.sin(k * a / 2)); var x = 0.95 * r * Math.cos(a), y = 0.42 * r * Math.sin(a); if (i) shp.lineTo(x, y); else shp.moveTo(x, y); }
    var leafG = new T.Group(); g.add(leafG);
    var leaf = mesh(new T.ExtrudeGeometry(shp, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 1 }), mat(0x5eae4a, { roughness: 0.55 }), leafG);
    leaf.position.z = -0.015;
    var vein = tube([V(-0.9, 0, 0.03), V(0, 0.02, 0.035), V(0.9, 0, 0.03)], 0.012, mat(0x8fd07a), leafG);
    var budM = mat(0x1d4d16), stM = mat(0x3c8a2a), lfM = mat(0x86cf6e), rtM = mat(0xe9dcc0), Bd = [];
    for (i = 0; i < k; i++) {
      var a2 = i / k * TAU, bx = 0.95 * 0.92 * Math.cos(a2), by = 0.42 * 0.92 * Math.sin(a2);
      var bg = new T.Group(); bg.position.set(bx, by, 0.02); leafG.add(bg);
      var bd = mesh(SPHs, budM, bg); bd.scale.setScalar(0.035);
      var pl = new T.Group(); bg.add(pl);
      var st = mesh(CYL, stM, pl); st.rotation.x = Math.PI / 2; st.scale.set(0.012, 0.22, 0.012); st.position.z = 0.11;
      [-1, 1].forEach(function (s) { var l = mesh(SPH, lfM, pl); l.scale.set(0.07, 0.025, 0.012); l.position.set(s * 0.06, 0, 0.22); l.rotation.z = s * 0.3; });
      [-1, 0, 1].forEach(function (s) { var rt = mesh(CYL, rtM, pl); rt.rotation.x = Math.PI / 2 + s * 0.5; rt.scale.set(0.006, 0.1, 0.006); rt.position.set(0, s * 0.02, -0.05); });
      Bd.push({ g: bg, pl: pl });
    }
    return {
      labels: [
        ['Leaf', 'L', function () { return leafG.localToWorld(V(-0.4, 0.15, 0.05)); }, 'A <b>Bryophyllum</b> leaf: a plant part that is not a seed can still make new plants. This is <b>vegetative propagation</b>.'],
        ['Buds in leaf notches', 'R', function () { return wp(Bd[0].g); }, '<b>Buds</b> sit in the notches along the leaf margin (' + k + ' here). Each one can grow into a plant.', function () { return S.p < 0.7; }],
        ['Moist soil', 'L', function () { return wp(soil).add(V(-0.8, 0.05, 0.4)); }, 'When the leaf falls on <b>moist soil</b>, its buds start to grow.'],
        ['New plantlets', 'R', function () { return wp(Bd[Math.floor(k / 4)].pl).add(V(0, 0.22, 0)); }, 'Each bud grows <b>roots and leaves</b> and becomes a new plant like the parent. Gardeners use cuttings, layering and grafting the same way.', function () { return S.p > 0.7; }]
      ],
      up: function (p, t) {
        var fall = ease((p - 0.33) / 0.3), grow = ease((p - 0.66) / 0.2) * 1.7;
        leafG.position.set(0, 0.25 + (-0.48 - 0.25) * fall, 0);
        leafG.rotation.set(-0.35 + (-Math.PI / 2 + 0.35) * fall, Math.sin(t * 0.5) * 0.05 * (1 - fall), 0);
        Bd.forEach(function (b) { b.pl.visible = grow > 0.01; b.pl.scale.setScalar(Math.max(0.01, grow)); });
      }
    };
  };

  B.spore = function (g, k) { // Rhizopus
    var bread = mesh(new T.BoxGeometry(2.4, 0.26, 1.1), mat(0xe8c48a, { roughness: 0.9 }), g); bread.position.y = -0.55;
    var crust = mesh(new T.BoxGeometry(2.42, 0.05, 1.12), mat(0xb7793a, { roughness: 0.9 }), g); crust.position.y = -0.69;
    var hy = mat(0xd9d9d9, { roughness: 0.6 }), r = rnd(7), top = -0.415, hyphae = [];
    for (var i = 0; i < 14; i++) {
      var x = -1.05 + r() * 2.1, z = -0.45 + r() * 0.9, pts = [];
      for (var j = 0; j < 5; j++) pts.push(V(x + j * 0.12 * (r() - 0.3), top + 0.01 + r() * 0.015, z + (r() - 0.5) * 0.16));
      hyphae.push(tube(pts, 0.007, hy, g));
    }
    var SX = [-0.75, -0.3, 0.15, 0.6, 0.95].map(function (x, i) { return V(x, top, (i % 2 ? 0.2 : -0.15)); });
    var stM = mat(0xbdbdbd), spM = mat(0x2b2b2b, { roughness: 0.4 }), St = [];
    var nsp = SX.length * k, spores = new T.InstancedMesh(SPHs, mat(0x3a3a3a), nsp); g.add(spores);
    SX.forEach(function (b) {
      var s = mesh(CYL, stM, g), sp = mesh(SPH, spM, g), col = mesh(SPH, mat(0x9a9a9a), g);
      St.push({ b: b, s: s, sp: sp, col: col });
    });
    var _m = new T.Matrix4(), dirs = []; for (i = 0; i < nsp; i++) { var yy = 1 - 2 * ((i % k) + 0.5) / k, rr = Math.sqrt(1 - yy * yy), a = i * 2.4; dirs.push(V(rr * Math.cos(a), yy, rr * Math.sin(a))); }
    return {
      labels: [
        ['Bread', 'L', function () { return wp(bread).add(V(-0.9, 0, 0.4)); }, '<b>Bread</b> gives the mould food and moisture.'],
        ['Hyphae', 'L', function () { return g.localToWorld(SX[1].clone().add(V(-0.2, 0.02, 0.2))); }, '<b>Hyphae</b>: thin threads of the fungus <b>Rhizopus</b> that spread over and into the bread.'],
        ['Sporangium', 'R', function () { return wp(St[3].sp); }, '<b>Sporangium</b>: the knob on top of a stalk. It holds the spores.', function () { return S.p > 0.3 && S.p < 0.72; }],
        ['Stalk', 'R', function () { return wp(St[4].s); }, 'Thin upright <b>stalks</b> lift the sporangia into the air.', function () { return S.p > 0.2; }],
        ['Spores', 'R', function () { return wp(St[2].sp).add(V(0.15, 0.1, 0)); }, '<b>Spores</b> have thick walls that protect them. When one lands on a moist surface it grows into new hyphae. A real sporangium releases thousands.', function () { return S.p > 0.68; }]
      ],
      up: function (p, t) {
        var stalk = ease((p - 0.1) / 0.3), rel = ease((p - 0.66) / 0.3), H = 0.55 * stalk;
        St.forEach(function (o, i) {
          var hh = H * (0.85 + 0.15 * ((i * 7) % 3) / 2);
          o.s.visible = stalk > 0.01; o.s.scale.set(0.012, Math.max(0.001, hh), 0.012); o.s.position.set(o.b.x, top + hh / 2, o.b.z);
          var on = stalk > 0.6 && rel < 0.25; o.sp.visible = on; o.sp.scale.setScalar(0.075 * ease((stalk - 0.6) / 0.4) * (1 - rel * 2)); o.sp.position.set(o.b.x, top + hh + 0.06, o.b.z);
          o.col.visible = rel > 0; o.col.scale.setScalar(0.03); o.col.position.set(o.b.x, top + hh + 0.02, o.b.z);
          o.top = V(o.b.x, top + hh + 0.06, o.b.z);
        });
        for (var i2 = 0; i2 < nsp; i2++) {
          var o2 = St[Math.floor(i2 / k)], d = dirs[i2], show = rel > 0;
          var rd = 0.02 + rel * 0.4, fallY = rel * rel * 0.35;
          if (!show) { _m.makeScale(0, 0, 0); } else { _m.makeScale(0.014, 0.014, 0.014); _m.setPosition(o2.top.x + d.x * rd, o2.top.y + d.y * rd * 0.6 - fallY + Math.sin(t * 2 + i2) * 0.005, o2.top.z + d.z * rd); }
          spores.setMatrixAt(i2, _m);
        }
        spores.instanceMatrix.needsUpdate = true;
      }
    };
  };

  // ---------- labels / state ----------
  var S = { p: 0 }, cur = null, curKey = '', LB = [], sel = -1;
  var labsEl = host.querySelector('#r3labs'), info = host.querySelector('#r3info'), DEF = 'Tap a label to learn what each part does. Drag to rotate.';
  labsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-i]'); if (!b) return; sel = sel === +b.dataset.i ? -1 : +b.dataset.i;
    info.innerHTML = sel < 0 ? DEF : LB[sel][3];
  });
  function build(m, k) {
    while (root.children.length) root.remove(root.children[0]);
    var g = new T.Group(); root.add(g);
    cur = B[m](g, k); g.rotation.x = cur.tilt || 0; LB = cur.labels; sel = -1; info.innerHTML = DEF;
    labsEl.innerHTML = LB.map(function (l, i) { return '<button class="lb" data-i="' + i + '">' + l[0] + '</button>'; }).join('');
  }

  // ---------- interaction ----------
  var rotY = 0, user = false, drag = null, zoom = 1;
  cv.addEventListener('pointerdown', function (e) { drag = e.clientX; user = true; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', function (e) { if (drag !== null) { rotY += (e.clientX - drag) * 0.01; drag = e.clientX; } });
  ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { drag = null; }); });
  cv.addEventListener('wheel', function (e) { e.preventDefault(); zoom = Math.max(0.5, Math.min(2.2, zoom * (1 + e.deltaY * 0.001))); }, { passive: false });
  host.querySelector('#r3zi').onclick = function () { zoom = Math.max(0.5, zoom * 0.82); };
  host.querySelector('#r3zo').onclick = function () { zoom = Math.min(2.2, zoom * 1.22); };

  // ---------- frame ----------
  var svg = host.querySelector('#r3svg'), ttl = host.querySelector('#r3title'), stg = host.querySelector('#r3stages'), pop = host.querySelector('#r3pop'), lastStg = '';
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!host.offsetParent) return;
    var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (cv._w !== w || cv._h !== h) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cv._w = w; cv._h = h; }
    var D = window.__asexVal(), v = D.v, t = RM ? 0 : ts / 1000, p = D.p;
    var key = v.m + '|' + v.k; if (key !== curKey) { curKey = key; build(v.m, v.k); }
    S.p = p; cur.up(p, t);
    var use = Math.max(0.5, (w - 220) / w), fh = cam.fov * Math.PI / 360;
    var dist = Math.max((2.15 / use / 2) / (Math.tan(fh) * cam.aspect), (1.75 / 2) / Math.tan(fh)) * zoom;
    cam.position.set(0, 0.55, dist); cam.lookAt(0, -0.08, 0);
    if (!user && !RM) rotY = Math.sin(t * 0.3) * 0.35;
    root.rotation.y = rotY;
    R.render(sc, cam);

    // overlay text: title, the three stages, population
    ttl.textContent = v.d.name + ' in ' + v.d.org;
    var st = p < 0.33 ? 0 : p < 0.66 ? 1 : 2, sk = v.m + st;
    if (sk !== lastStg) { lastStg = sk; stg.innerHTML = v.d.stages.map(function (s, i) { return '<span' + (i === st ? ' class="on"' : '') + '>' + (i + 1) + '. ' + s + '</span>'; }).join(''); }
    pop.textContent = 'One parent → ' + v.k + ' per cycle · after ' + v.t + ' h: ' + D.fmt + ' individuals';

    // labels with leader lines
    var lines = '', Ls = [], Rs = [];
    LB.forEach(function (l, i) {
      var el = labsEl.children[i], on = !l[4] || l[4]();
      el.style.display = on ? '' : 'none'; el.classList.toggle('on', i === sel); if (!on) return;
      var q = l[2]().project(cam);
      (l[1] === 'L' ? Ls : Rs).push({ el: el, x: (q.x + 1) / 2 * w, y: (1 - q.y) / 2 * h });
    });
    [[Ls, 'L'], [Rs, 'R']].forEach(function (pair) {
      var arr = pair[0].sort(function (a, b) { return a.y - b.y; }), y = 96;
      arr.forEach(function (q) { q.ty = Math.max(q.y, y); y = q.ty + 30; });
      var over = y - (h - 100); if (over > 0) arr.forEach(function (q) { q.ty -= over; });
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
