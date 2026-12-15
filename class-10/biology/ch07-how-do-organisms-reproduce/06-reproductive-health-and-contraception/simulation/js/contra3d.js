/* 3D view for the contraception lab: where each method stops sperm or egg. Shared models with lab 05.
   Male organs: Z-Anatomy (BodyParts3D), CC BY-SA 4.0, data in male-data.js.
   Female organs: modelled here in code (Z-Anatomy has none), styled to match.
   Reads the lab state from window.__contraVal() (sim.js) every frame. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var M = window.MALE;
  if (!window.THREE || !M || !window.__contraVal) return;
  var T = THREE, TP = Math.PI * 2, OVU = 14;

  // ---------- DOM ----------
  var host = document.createElement('div'); host.id = 'rp3';
  host.innerHTML = '<canvas id="c3" aria-label="3D model of the human male and female reproductive systems. Drag to rotate."></canvas>' +
    '<svg id="r3svg" aria-hidden="true"></svg><div id="r3labs"></div><div id="r3tags"><b>Male</b><b>Female</b></div>' +
    '<div id="r3vt"><button class="btn" id="r3zi" aria-label="Zoom in">+</button><button class="btn" id="r3zo" aria-label="Zoom out">−</button></div>' +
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
  // the lining graph moves into its own card on the investigation tab
  var g2 = $('investigation');
  if (g2) {
    var card = document.createElement('section'); card.className = 'card';
    card.innerHTML = '<h2>Risk over the period</h2><div class="graphbox"></div>';
    card.querySelector('.graphbox').appendChild(g2);
    var aside = $('investigate').querySelector('.panel'); aside.insertBefore(card, aside.children[2] || null);
  }

  // ---------- scene ----------
  var sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 40);
  sc.add(new T.HemisphereLight(0xffffff, 0x8794ad, 0.95));
  var d1 = new T.DirectionalLight(0xffffff, 1.05); d1.position.set(1.5, 2.5, 3); sc.add(d1);
  var d2 = new T.DirectionalLight(0xffe7da, 0.45); d2.position.set(-2, 0.5, -1.5); sc.add(d2);
  var male = new T.Group(), female = new T.Group(), MX = -0.95, FX = 0.95;
  male.position.x = MX; female.position.x = FX; sc.add(male); sc.add(female);
  var MAT = {}, CENT = {}, PEN = [], TIPS = [], SPC = [], CUR = 'none';

  function dec(b) { var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
  function pts3(b) { var q = new Int16Array(dec(b)), out = []; for (var i = 0; i < q.length; i += 3) out.push(new T.Vector3(q[i] / 32767, q[i + 2] / 32767, -q[i + 1] / 32767)); return out; }
  function mat(key, col, opt) {
    var m = new T.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.55, metalness: 0, side: T.DoubleSide }, opt || {}));
    (MAT[key] = MAT[key] || []).push(m); return m;
  }
  var SEE = { pelvis: 0.14, penis: 0.5, prostate: 0.6, bladder: 0.55 };
  // male meshes (Blender z-up -> y-up, front = +z)
  M.parts.forEach(function (P) {
    var q = new Int16Array(dec(P.p)), n = P.n, f = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { f[i * 3] = q[i * 3] / 32767; f[i * 3 + 1] = q[i * 3 + 2] / 32767; f[i * 3 + 2] = -q[i * 3 + 1] / 32767; }
    var ib = dec(P.i), g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(f, 3));
    g.setIndex(new T.BufferAttribute(n < 65535 ? new Uint16Array(ib) : new Uint32Array(ib), 1));
    g.computeVertexNormals(); g.computeBoundingBox();
    var op = SEE[P.k], m = mat(P.k, P.c, op ? { transparent: true, opacity: op, depthWrite: false } : null);
    var me = new T.Mesh(g, m); if (op) me.renderOrder = 2; male.add(me); if (P.k === 'penis') PEN.push(g);
    var c = new T.Vector3(); g.boundingBox.getCenter(c); (CENT[P.k] = CENT[P.k] || []).push(c);
    if (P.k === 'pelvis') { var me2 = new T.Mesh(g, mat('fpelvis', P.c, { transparent: true, opacity: 0.12, depthWrite: false })); me2.renderOrder = 2; female.add(me2); }
  });
  var TUBE = {};
  M.tubes.forEach(function (t) {
    var p = pts3(t.p), r = t.k === 'urethra' ? 0.022 : 0.014;
    var g = new T.TubeGeometry(new T.CatmullRomCurve3(p), 80, r, 10, false);
    var tm = new T.Mesh(g, mat(t.k, t.c, { roughness: 0.4, transparent: true, opacity: 0.42, depthWrite: false })); tm.renderOrder = 4; male.add(tm);
    (TUBE[t.k] = TUBE[t.k] || []).push(p);
  });
  function avg(list, pred) { var s = new T.Vector3(), n = 0; list.forEach(function (v) { if (!pred || pred(v)) { s.add(v); n++; } }); return n ? s.multiplyScalar(1 / n) : s; }
  function side(k, sg) { return avg(CENT[k], function (v) { return Math.sign(v.x) === sg; }); }

  // sperm pathway per side: testis -> epididymis -> vas deferens -> ejaculatory duct -> urethra -> out
  function nearestFirst(p, ref) { return p[0].distanceTo(ref) <= p[p.length - 1].distanceTo(ref) ? p.slice() : p.slice().reverse(); }
  var SP = [-1, 1].map(function (sg) {
    var tc = side('testis', sg), ep = side('epididymis', sg);
    var vas = TUBE.vas.filter(function (p) { return Math.sign(avg(p).x) === sg; }).sort(function (a, b) { return b.length - a.length; });
    var dd = nearestFirst(vas[0], ep), ej = vas[1] ? nearestFirst(vas[1], dd[dd.length - 1]) : [];
    var ur = nearestFirst(TUBE.urethra[0], (ej.length ? ej : dd)[(ej.length ? ej : dd).length - 1]);
    var all = [tc, ep].concat(dd, ej, ur), tip = ur[ur.length - 1];
    var allC = all.slice(); allC.push(tip.clone().add(new T.Vector3(0, -0.035, 0.04))); SPC.push(new T.CatmullRomCurve3(allC)); TIPS.push(tip);
    all.push(tip.clone().add(new T.Vector3(0, -0.07, 0.08)), tip.clone().add(new T.Vector3(0, -0.13, 0.2)), tip.clone().add(new T.Vector3(0, -0.17, 0.33)));
    return new T.CatmullRomCurve3(all);
  });

  // ---------- female (modelled) ----------
  var FS = 0.62; // front-back flattening of the uterus
  function R_ut(y) { // outer radius of uterus + cervix
    var P = [[-0.06, 0.07], [0.04, 0.078], [0.12, 0.085], [0.2, 0.14], [0.3, 0.185], [0.38, 0.205], [0.45, 0.185], [0.5, 0.12], [0.52, 0.0]];
    return lerpTab(P, y);
  }
  function R_cav(y) { // cavity: narrow cervical canal, triangular cavity in the body
    var P = [[-0.06, 0.018], [0.12, 0.02], [0.2, 0.05], [0.3, 0.095], [0.38, 0.125], [0.44, 0.11], [0.475, 0.04], [0.49, 0.0]];
    return lerpTab(P, y);
  }
  function lerpTab(P, y) {
    if (y <= P[0][0]) return P[0][1];
    for (var i = 1; i < P.length; i++) if (y <= P[i][0]) { var a = P[i - 1], b = P[i], t = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
    return P[P.length - 1][1];
  }
  // a half shell (front cut away) between rOut(y) and rIn(y), with cut faces, so the inside is visible
  function shell(y0, y1, rows, cols, zs) {
    var nv = (rows + 1) * (cols + 1) * 2, pos = new Float32Array(nv * 3), idx = [];
    var O = function (i, j) { return i * (cols + 1) + j; }, I = function (i, j) { return (rows + 1) * (cols + 1) + O(i, j); };
    for (var i = 0; i < rows; i++) for (var j = 0; j < cols; j++) {
      idx.push(O(i, j), O(i + 1, j), O(i + 1, j + 1), O(i, j), O(i + 1, j + 1), O(i, j + 1));
      idx.push(I(i, j), I(i + 1, j + 1), I(i + 1, j), I(i, j), I(i, j + 1), I(i + 1, j + 1));
    }
    [0, cols].forEach(function (j) { for (var i = 0; i < rows; i++) idx.push(O(i, j), I(i, j), I(i + 1, j), O(i, j), I(i + 1, j), O(i + 1, j)); });
    [0, rows].forEach(function (i) { for (var j = 0; j < cols; j++) idx.push(O(i, j), O(i, j + 1), I(i, j + 1), O(i, j), I(i, j + 1), I(i, j)); });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx);
    g.userData = { y0: y0, y1: y1, rows: rows, cols: cols, zs: zs };
    return g;
  }
  function shape(g, rOut, rIn) {
    var u = g.userData, p = g.attributes.position.array, k = 0, half = (u.rows + 1) * (u.cols + 1) * 3;
    for (var i = 0; i <= u.rows; i++) {
      var y = u.y0 + (u.y1 - u.y0) * i / u.rows, ro = rOut(y), ri = Math.max(0, Math.min(ro - 0.002, rIn(y)));
      for (var j = 0; j <= u.cols; j++) {
        var ph = Math.PI / 2 + Math.PI * j / u.cols, s = Math.sin(ph), c = Math.cos(ph);
        p[k] = ro * s; p[k + 1] = y; p[k + 2] = ro * c * u.zs;
        p[half + k] = ri * s; p[half + k + 1] = y; p[half + k + 2] = ri * c * u.zs; k += 3;
      }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  }
  var ut = new T.Group(); ut.position.y = -0.12; female.add(ut);
  var gWall = shell(-0.06, 0.52, 40, 32, FS); shape(gWall, R_ut, R_cav);
  ut.add(new T.Mesh(gWall, mat('uterus', '#e3a0a0', { roughness: 0.6 })));
  var gLin = shell(0.13, 0.485, 30, 32, FS * 0.97), linMat = mat('lining', '#b8323e', { roughness: 0.7 });
  var linMesh = new T.Mesh(gLin, linMat); ut.add(linMesh);
  var lastL = -1;
  function setLining(Lmm) {
    if (Math.abs(Lmm - lastL) < 0.01) return; lastL = Lmm;
    var th = Lmm * 0.0068;
    shape(gLin, function (y) { return R_cav(y) - 0.001; }, function (y) { var r = R_cav(y); return r - th * Math.min(1, r / 0.05); });
  }
  // vagina (cut open, like the uterus)
  var gVag = shell(-0.46, -0.05, 16, 32, 0.8);
  shape(gVag, function (y) { return 0.085 + (-0.05 - y) * 0.06; }, function (y) { return 0.058 + (-0.05 - y) * 0.05; });
  ut.add(new T.Mesh(gVag, mat('vagina', '#e8aab0', { roughness: 0.6 })));
  // oviducts, funnels with fimbriae, ovaries, ovarian ligaments
  var OVI = [], OVA = [];
  [-1, 1].forEach(function (sg) {
    var c = new T.CatmullRomCurve3([[0.165, 0.43, 0], [0.27, 0.48, -0.01], [0.4, 0.47, -0.03], [0.5, 0.41, -0.04], [0.54, 0.31, -0.02], [0.5, 0.235, 0.025]]
      .map(function (p) { return new T.Vector3(sg * p[0], p[1], p[2]); }));
    OVI.push(c);
    ut.add(new T.Mesh(new T.TubeGeometry(c, 70, 0.019, 10, false), mat('oviduct', '#e8a2a8', { roughness: 0.5 })));
    var end = c.getPoint(1), tg = c.getTangent(1), fun = new T.Group();
    fun.position.copy(end); fun.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tg); ut.add(fun);
    var cone = new T.Mesh(new T.CylinderGeometry(0.055, 0.02, 0.06, 18, 1, true), mat('oviduct', '#e8a2a8')); cone.position.y = 0.03; fun.add(cone);
    for (var i = 0; i < 11; i++) {
      var a = i / 11 * TP, fi = new T.Mesh(new T.ConeGeometry(0.009, 0.05, 6), mat('oviduct', '#e39aa1'));
      fi.position.set(Math.cos(a) * 0.058, 0.075, Math.sin(a) * 0.058); fi.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); fun.add(fi);
    }
    var ov = new T.Mesh(new T.SphereGeometry(1, 28, 20), mat('ovary', '#f0c9b4', { roughness: 0.75 }));
    ov.scale.set(0.085, 0.05, 0.045); ov.position.set(sg * 0.47, 0.125, 0.0); ov.rotation.z = sg * 0.25; ut.add(ov); OVA.push(ov);
    var lg = new T.CatmullRomCurve3([new T.Vector3(sg * 0.39, 0.14, 0.0), new T.Vector3(sg * 0.27, 0.26, -0.02), new T.Vector3(sg * 0.17, 0.37, -0.02)]);
    ut.add(new T.Mesh(new T.TubeGeometry(lg, 16, 0.008, 6, false), mat('ligament', '#e9d2c4')));
  });
  // follicle, corpus luteum, egg, embryo (right ovary: sg=+1 -> OVA[1])
  var foll = new T.Mesh(new T.SphereGeometry(1, 20, 14), mat('follicle', '#fff1c4', { transparent: true, opacity: 0.85, roughness: 0.3 }));
  var lut = new T.Mesh(new T.SphereGeometry(1, 16, 12), mat('luteum', '#f2c230', { roughness: 0.6 }));
  var egg = new T.Mesh(new T.SphereGeometry(0.017, 18, 14), new T.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffc83d, emissiveIntensity: 0.6, roughness: 0.3 }));
  var halo = new T.Mesh(new T.SphereGeometry(0.026, 16, 12), new T.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.25, depthWrite: false }));
  egg.add(halo);
  var emb = new T.Group(), embCells = [];
  for (var i = 0; i < 8; i++) { var cm = new T.Mesh(new T.SphereGeometry(0.015, 12, 10), new T.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffb02e, emissiveIntensity: 0.6 })); emb.add(cm); embCells.push(cm); }
  [foll, lut, egg, emb].forEach(function (o) { ut.add(o); });
  var FOL = new T.Vector3(0.475, 0.165, 0.03); // follicle bulge on the right ovary, towards the funnel
  // sperm and menstrual drops (instanced)
  var spGeo = new T.SphereGeometry(1, 8, 6), spermGeo = (function () {
    var head = new T.SphereGeometry(1, 12, 8); head.scale(0.62, 0.48, 1); head = head.toNonIndexed();
    var mid = new T.CylinderGeometry(0.3, 0.38, 0.9, 6, 1, true); mid.rotateX(-Math.PI / 2); mid.translate(0, 0, -1.3); mid = mid.toNonIndexed();
    var tail = new T.ConeGeometry(0.22, 4.2, 6, 1, true); tail.rotateX(-Math.PI / 2); tail.translate(0, 0, -3.8); tail = tail.toNonIndexed();
    var parts = [head, mid, tail], n = parts.reduce(function (a, g) { return a + g.attributes.position.count; }, 0);
    var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), o = 0;
    parts.forEach(function (g) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; });
    var m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(pos, 3)); m.setAttribute('normal', new T.BufferAttribute(nor, 3)); return m;
  })();
  function swarm(n, col, sx, sy, sz, parent, geo) {
    var im = new T.InstancedMesh(geo || spGeo, new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.4, side: T.DoubleSide }), n);
    im.userData.s = new T.Vector3(sx, sy, sz); im.frustumCulled = false; im.renderOrder = 3; parent.add(im); return im;
  }
  var maleSp = swarm(60, 0xffffff, 0.017, 0.017, 0.017, male, spermGeo), femSp = swarm(40, 0xffffff, 0.015, 0.015, 0.015, ut, spermGeo), drops = swarm(24, 0xa0101e, 0.012, 0.018, 0.012, ut);
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _up = new T.Vector3(0, 0, 1), _v = new T.Vector3();
  function place(im, i, p, dir) { _q.setFromUnitVectors(_up, dir.clone().normalize()); _m.compose(p, _q, im.userData.s); im.setMatrixAt(i, _m); }
  // female sperm route: vagina -> cervix -> uterus -> oviduct (towards the egg)
  var FP = [-1, 1].map(function (sg) {
    var o = OVI[sg < 0 ? 0 : 1], pts = [new T.Vector3(0, -0.4, 0), new T.Vector3(0, -0.06, 0), new T.Vector3(sg * 0.02, 0.15, 0), new T.Vector3(sg * 0.09, 0.33, 0)];
    for (var i = 0; i <= 10; i++) pts.push(o.getPoint(i / 10 * 0.8));
    return new T.CatmullRomCurve3(pts);
  });


  // ---------- contraceptive methods ----------
  var COPPER = new T.MeshStandardMaterial({ color: 0xc87533, metalness: 0.6, roughness: 0.35 }), CLIP = new T.MeshStandardMaterial({ color: 0x8a1022, roughness: 0.4 });
  // condom: a thin see-through sheath over the penis with a reservoir tip
  var condom = new T.Group(), pc = avg(CENT.penis), cMat = mat('condom', '#bfe3ff', { transparent: true, opacity: 0.38, depthWrite: false, roughness: 0.2 });
  condom.position.copy(pc); condom.scale.setScalar(1.12); male.add(condom);
  PEN.forEach(function (g) { var cm = new T.Mesh(g, cMat); cm.position.copy(pc).multiplyScalar(-1); cm.renderOrder = 5; condom.add(cm); });
  var tipC = TIPS[0].clone().lerp(TIPS[1], 0.5), res = new T.Mesh(new T.SphereGeometry(0.03, 16, 12), cMat); res.position.copy(tipC.clone().add(new T.Vector3(0, -0.035, 0.04))); res.renderOrder = 5; male.add(res);
  // vasectomy: each vas deferens cut and tied (two dark clips with a gap)
  var VCUT = 0.31, vasClips = new T.Group(); male.add(vasClips);
  function clipsOn(curve, u0, u1, r, parent) {
    [u0, u1].forEach(function (u) {
      var c = new T.Mesh(new T.TorusGeometry(r, r * 0.32, 8, 18), CLIP); c.position.copy(curve.getPoint(u));
      c.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), curve.getTangent(u)); parent.add(c);
    });
  }
  SP.forEach(function (c) { clipsOn(c, VCUT - 0.012, VCUT + 0.012, 0.022, vasClips); });
  // tubectomy: each oviduct cut and tied
  var tubClips = new T.Group(); ut.add(tubClips);
  OVI.forEach(function (c) { clipsOn(c, 0.42, 0.5, 0.03, tubClips); });
  // Copper-T in the uterus, with its thread through the cervix
  var cuT = new T.Group(); ut.add(cuT); cuT.position.set(0, 0, -0.025);
  var stem = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.2, 10), COPPER); stem.position.y = 0.27; cuT.add(stem);
  var arm = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.19, 10), COPPER); arm.rotation.z = Math.PI / 2; arm.position.y = 0.37; cuT.add(arm);
  for (var ci = 0; ci < 6; ci++) { var coil = new T.Mesh(new T.TorusGeometry(0.012, 0.003, 6, 14), COPPER); coil.rotation.x = Math.PI / 2; coil.position.y = 0.2 + ci * 0.02; cuT.add(coil); }
  var thread = new T.Mesh(new T.CylinderGeometry(0.0025, 0.0025, 0.3, 6), new T.MeshStandardMaterial({ color: 0xf2f2f2 })); thread.position.y = 0.03; cuT.add(thread);
  var EGGP = OVI[1].getPoint(0.82);
  // ---------- labels ----------
  var LB = [
    ['Condom', 'male', 'condom', function () { return res.position.clone(); }, '<b>Condom</b>: a thin sheath worn over the penis. Semen stays in the tip, so sperm never enter the vagina. It is the only method here that also <b>blocks sexually transmitted infections</b> such as HIV-AIDS, because body fluids do not mix.', function () { return CUR === 'condom'; }],
    ['Vas deferens cut & tied', 'male', 'vas', function () { return SP[0].getPoint(VCUT); }, '<b>Vasectomy</b>: both vas deferens are cut and tied, so sperm cannot leave the testes. Semen still forms (from the glands) but has no sperm. Permanent.', function () { return CUR === 'vas'; }],
    ['Testis', 'male', 'testis', function () { return side('testis', -1); }, '<b>Testes</b> make sperm and the hormone testosterone. They hang outside the body in the scrotum because sperm form best at a temperature lower than body temperature.'],
    ['Epididymis', 'male', 'epididymis', function () { return side('epididymis', -1); }, '<b>Epididymis</b>: a coiled tube on each testis where sperm are stored and mature.'],
    ['Vas deferens', 'male', 'vas', function () { return SP[0].getPoint(0.3); }, '<b>Vas deferens (sperm duct)</b> carries sperm from the testis up and over the bladder to join the urethra.'],
    ['Seminal vesicle', 'male', 'seminal', function () { return side('seminal', -1); }, '<b>Seminal vesicles</b> add a sugary fluid that gives sperm energy and makes up most of the semen.'],
    ['Prostate gland', 'male', 'prostate', function () { return avg(CENT.prostate); }, '<b>Prostate gland</b> adds fluid that nourishes sperm and helps them swim. Semen = sperm + these fluids.'],
    ['Urinary bladder', 'male', 'bladder', function () { return avg(CENT.bladder); }, '<b>Urinary bladder</b> stores urine. Urine and semen share the urethra, but never at the same time.'],
    ['Urethra', 'male', 'urethra', function () { return SP[0].getPoint(0.86); }, '<b>Urethra</b>: the common passage for urine and sperm, running through the penis.'],
    ['Penis', 'male', 'penis', function () { return avg(CENT.penis); }, '<b>Penis</b> delivers sperm into the vagina during sexual intercourse.'],
    ['Ovary', 'female', 'ovary', function () { return OVA[1].position.clone().add(ut.position); }, '<b>Ovaries</b> contain thousands of immature eggs from birth. From puberty, one egg matures and is released each month (ovulation). They also make the hormones oestrogen and progesterone.'],
    ['Oviduct (fallopian tube)', 'female', 'oviduct', function () { return OVI[1].getPoint(0.45).add(ut.position); }, '<b>Oviduct (fallopian tube)</b> carries the egg from the ovary to the uterus. Fertilisation happens here when a sperm meets the egg.'],
    ['Uterus', 'female', 'uterus', function () { return new T.Vector3(-0.18, 0.33, -0.04).add(ut.position); }, '<b>Uterus (womb)</b>: a muscular bag where the embryo implants and grows into a baby, fed through the placenta.'],
    ['Uterine lining', 'female', 'lining', function () { return new T.Vector3(0.07, 0.36, -0.06).add(ut.position); }, '<b>Uterine lining (endometrium)</b> thickens every month with blood vessels to receive an embryo. If no egg is fertilised it breaks down and leaves as menstruation.'],
    ['Cervix', 'female', 'uterus', function () { return new T.Vector3(-0.07, 0.0, 0).add(ut.position); }, '<b>Cervix</b>: the narrow neck of the uterus that opens into the vagina.'],
    ['Egg (ovum)', 'female', 'egg', function () { return egg.position.clone().add(ut.position); }, '<b>Egg (ovum)</b> released from the ovary waits in the oviduct, where fertilisation would happen.', function () { return egg.visible; }],
    ['No egg released (pill)', 'female', 'ovary', function () { return OVA[1].position.clone().add(ut.position); }, '<b>Oral pills</b> change the hormone balance so the ovaries <b>do not release an egg</b>. Sperm may still enter, but there is nothing to fertilise. Missing pills lets ovulation restart.', function () { return CUR === 'pill'; }],
    ['Copper-T', 'female', 'copper', function () { return new T.Vector3(0.09, 0.37, -0.025).add(ut.position); }, '<b>Copper-T (IUCD)</b> sits inside the uterus. Copper harms sperm and the device stops an embryo implanting. It works for years without daily effort, but gives no STI protection.', function () { return CUR === 'cut'; }],
    ['Oviduct cut & tied', 'female', 'oviduct', function () { return OVI[1].getPoint(0.46).add(ut.position); }, '<b>Tubectomy</b>: both oviducts are cut and tied in a small operation, so the egg and sperm can never meet. Permanent.', function () { return CUR === 'tub'; }],
    ['Vagina', 'female', 'vagina', function () { return new T.Vector3(-0.09, -0.3, 0).add(ut.position); }, '<b>Vagina</b> receives sperm during intercourse, and is the birth canal and the way out for menstrual flow.']
  ];
  var labsEl = host.querySelector('#r3labs'), info = host.querySelector('#r3info'), sel = -1;
  labsEl.innerHTML = LB.map(function (l, i) { return '<button class="lb" data-i="' + i + '">' + l[0] + '</button>'; }).join('');
  labsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-i]'); if (!b) return; sel = sel === +b.dataset.i ? -1 : +b.dataset.i;
    info.innerHTML = sel < 0 ? 'Tap a label to learn what each part does. Drag to rotate.' : LB[sel][4];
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
  var camX = 0, camD = 0, svg = host.querySelector('#r3svg'), tags = host.querySelector('#r3tags').children;
  function emis(key, r, g, b) { (MAT[key] || []).forEach(function (m) { m.emissive.setRGB(r, g, b); }); }
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!host.offsetParent) return;
    var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (cv._w !== w || cv._h !== h) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cv._w = w; cv._h = h; }
    var v = window.__contraVal(), t = RM ? 0 : ts / 1000, focus = 'female', m = v.m; CUR = m; male.visible = false;
    // camera framing per focus
    var tx = focus === 'male' ? MX + 0.12 : focus === 'female' ? FX - 0.12 : 0, need = 1.5, needH = 1.32;
    var use = Math.max(0.35, (w - (focus === 'both' ? 330 : 180)) / w), fh = cam.fov * Math.PI / 360, dist = Math.max((need / use / 2) / (Math.tan(fh) * cam.aspect), (needH / 2) / Math.tan(fh)) * zoom;
    camX += (tx - camX) * (RM ? 1 : 0.08); camD = camD ? camD + (dist - camD) * (RM ? 1 : 0.08) : dist;
    cam.position.set(camX, 0.02, camD); cam.lookAt(camX, -0.1, 0);
    if (!user && !RM) rotY = Math.sin(t * 0.3) * 0.45;
    male.rotation.y = rotY; female.rotation.y = rotY;
    var showM = focus !== 'female', showF = focus !== 'male';

    // fraction of sperm that get past the method (grows with the yearly pregnancy risk)
    var leak = m === 'none' ? 1 : Math.min(1, v.p * 2.5);
    condom.visible = res.visible = m === 'condom'; vasClips.visible = m === 'vas'; tubClips.visible = m === 'tub'; cuT.visible = m === 'cut';
    // --- male: sperm stream; vasectomy stops it at the clips, a condom collects it in the tip
    for (var i = 0; i < 60; i++) {
      var cu = (m === 'condom' ? SPC : SP)[i % 2], u = ((i / 60) + t * 0.07) % 1;
      if (m === 'vas' && i / 60 >= leak) u = u * (VCUT - 0.03);
      var p = cu.getPoint(u), tg = cu.getTangent(u);
      p.x += Math.sin(t * 9 + i) * 0.004; place(maleSp, i, p, tg);
    }
    maleSp.instanceMatrix.needsUpdate = true;
    // --- female: lining stays ready; the egg waits in the oviduct unless the pill stops ovulation
    setLining(8); linMat.color.setHex(0xb8323e);
    foll.visible = lut.visible = emb.visible = false;
    egg.visible = m !== 'pill' || leak > 0.35; egg.scale.setScalar(1); egg.position.copy(EGGP);
    var reach = m === 'none' || (m !== 'pill' && leak > 0.2);
    egg.children[0].material.opacity = reach ? 0.3 + 0.25 * Math.sin(t * 6) : 0.18 + 0.1 * Math.sin(t * 3);
    var deliver = (m === 'condom' || m === 'vas') ? leak : 1, nF = Math.round(40 * deliver);
    var stopU = m === 'cut' ? 0.34 : m === 'tub' ? 0.6 : 1;
    for (i = 0; i < 40; i++) {
      if (i >= nF) { _m.makeScale(0, 0, 0); femSp.setMatrixAt(i, _m); continue; }
      cu = FP[i % 2]; u = ((i / 40) * 0.9 + t * 0.06) % 1;
      if (stopU < 1 && i / 40 >= leak) u = u * stopU;
      p = cu.getPoint(u); tg = cu.getTangent(u); p.x += Math.sin(t * 8 + i) * 0.006; place(femSp, i, p, tg);
    }
    femSp.instanceMatrix.needsUpdate = true;
    for (i = 0; i < 24; i++) { _m.makeScale(0, 0, 0); drops.setMatrixAt(i, _m); }
    drops.instanceMatrix.needsUpdate = true;
    // highlight the selected part
    Object.keys(MAT).forEach(function (k) { emis(k, 0, 0, 0); });
    if (sel >= 0) { var hk = LB[sel][2], pulse = 0.18 + 0.1 * Math.sin(t * 5); emis(hk, pulse, pulse * 0.6, 0.05); }
    R.render(sc, cam);

    // --- labels (male on the left, female on the right), tags under each model
    var lines = '', L = [], Rr = [];
    LB.forEach(function (l, i) {
      var el = labsEl.children[i], on = (l[1] === 'male' ? showM : showF) && (!l[5] || l[5]());
      el.style.display = on ? '' : 'none'; el.classList.toggle('on', i === sel); if (!on) return;
      var wp = l[3]().clone(); (l[1] === 'male' ? male : female).localToWorld(wp); wp.project(cam);
      var q = { el: el, x: (wp.x + 1) / 2 * w, y: (1 - wp.y) / 2 * h };
      (l[1] === 'male' ? L : Rr).push(q);
    });
    [[L, 'L'], [Rr, 'R']].forEach(function (pair) {
      var arr = pair[0].sort(function (a, b) { return a.y - b.y; }), y = 54;
      arr.forEach(function (q) { q.ty = Math.max(q.y, y); y = q.ty + 28; });
      var over = y - (h - 70); if (over > 0) arr.forEach(function (q) { q.ty -= over; });
      arr.forEach(function (q) {
        var ew = q.el.offsetWidth, left = pair[1] === 'L'; q.el.style.top = (q.ty - 12) + 'px';
        q.el.style.left = left ? '10px' : 'auto'; q.el.style.right = left ? 'auto' : '10px';
        var x0 = left ? 10 + ew : w - 10 - ew;
        lines += '<line x1="' + x0 + '" y1="' + q.ty + '" x2="' + q.x + '" y2="' + q.y + '" stroke="#c7d3e3" stroke-width="1.1" opacity=".85"/><circle cx="' + q.x + '" cy="' + q.y + '" r="3.2" fill="#ffd957" stroke="#002147" stroke-width="1"/>';
      });
    });
    svg.innerHTML = lines;
    [[male, showM, -0.6], [female, showF, -0.66]].forEach(function (g, j) {
      _v.set(g[0].position.x, g[2], 0).project(cam); var el = tags[j];
      el.style.display = g[1] ? '' : 'none'; el.style.left = ((_v.x + 1) / 2 * w) + 'px'; el.style.top = ((1 - _v.y) / 2 * h) + 'px';
    });
  }
  requestAnimationFrame(loop);
})();
