/* 3D view for the DNA copying lab, used on both tabs: a DNA double helix being copied base by base
   (errors glow), and the family of cells it produces over the chosen generations.
   Reads the lab state from window.__dnaVal() (sim.js) every frame. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.THREE || !window.__dnaVal) return;
  var T = THREE;

  // ---------- DOM ----------
  var host = document.createElement('div'); host.id = 'rp3';
  host.innerHTML = '<canvas id="c3" aria-label="3D model of a DNA double helix being copied and the cells produced over generations. Drag to rotate."></canvas>' +
    '<svg id="r3svg" aria-hidden="true"></svg><div id="r3labs"></div>' +
    '<div id="r3vt"><button class="btn" id="r3zi" aria-label="Zoom in">+</button><button class="btn" id="r3zo" aria-label="Zoom out">−</button></div>' +
    '<div id="r3key"><span><i style="background:#3ccf7a"></i>A</span><span><i style="background:#ff4d6a"></i>T</span><span><i style="background:#ffc93c"></i>G</span><span><i style="background:#4f9bff"></i>C</span>' +
    '<span class="sep"></span><span><i class="o" style="background:#3ccf7a"></i>exact</span><span><i class="o" style="background:#f5a623"></i>1 change</span><span><i class="o" style="background:#ff7a3d"></i>2</span><span><i class="o" style="background:#ff4060"></i>3+</span></div>' +
    '<div id="r3st"></div>' +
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
  // the graph moves into its own card on the investigation tab
  var g2 = $('investigation');
  if (g2) {
    var card = document.createElement('section'); card.className = 'card';
    card.innerHTML = '<h2>Exact copies vs generations</h2><div class="graphbox"></div>';
    card.querySelector('.graphbox').appendChild(g2);
    var aside = $('investigate').querySelector('.panel'); aside.insertBefore(card, aside.children[2] || null);
  }

  // ---------- scene ----------
  var sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 40);
  sc.add(new T.HemisphereLight(0xffffff, 0x6f7f9c, 1.0));
  var d1 = new T.DirectionalLight(0xffffff, 1.0); d1.position.set(1.5, 2.5, 3); sc.add(d1);
  var d2 = new T.DirectionalLight(0xcfe0ff, 0.4); d2.position.set(-2, 0.5, -1.5); sc.add(d2);
  var helix = new T.Group(), fam = new T.Group();
  helix.position.y = 0.5; fam.position.y = -0.02; sc.add(helix); sc.add(fam);
  var BC = { A: 0x3ccf7a, T: 0xff4d6a, G: 0xffc93c, C: 0x4f9bff }, PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' };
  function M(col, o) { return new T.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.45, metalness: 0.05 }, o || {})); }
  var HL = {}; function reg(k, m) { (HL[k] = HL[k] || []).push(m); return m; }

  // ---------- helix: 40 base pairs along x ----------
  var NB = 40, X0 = -0.86, DX = 1.72 / (NB - 1), RAD = 0.11, TW = 0.6;
  var bbG = new T.SphereGeometry(0.022, 14, 10), baseG = new T.CylinderGeometry(0.014, 0.014, 1, 10), ringG = new T.TorusGeometry(0.034, 0.006, 8, 24);
  var mTpl = reg('tpl', M(0xb7c6da)), mOld = reg('old', M(0x6f86a3, { transparent: true, opacity: 0.55 })), mNew = reg('new', M(0xffe08a, { emissive: 0x332400 }));
  var baseMat = {}; ['A', 'T', 'G', 'C'].forEach(function (k) { baseMat[k] = M(BC[k]); baseMat[k + 'd'] = M(BC[k], { transparent: true, opacity: 0.45 }); baseMat[k + 'e'] = M(BC[k], { emissive: 0x661010 }); });
  var mErr = reg('err', M(0xff2a4a, { emissive: 0xaa0018 }));
  var up = new T.Vector3(0, 1, 0);
  function bar(mesh, a, b) {
    var d = b.clone().sub(a), L = d.length(); mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.scale.set(1, L, 1); mesh.quaternion.setFromUnitVectors(up, d.normalize());
  }
  var BP = [];
  // two backbone ribbons as tubes
  function ribbon(sign, mat) {
    var pts = []; for (var i = -1; i <= NB; i++) { var a = i * TW; pts.push(new T.Vector3(X0 + i * DX, sign * RAD * Math.cos(a), sign * RAD * Math.sin(a))); }
    var cu = new T.CatmullRomCurve3(pts), m = new T.Mesh(new T.TubeGeometry(cu, 240, 0.007, 6), mat); helix.add(m); return m;
  }
  ribbon(1, mTpl);
  for (var i = 0; i < NB; i++) {
    var a = i * TW, x = X0 + i * DX, P1 = new T.Vector3(x, RAD * Math.cos(a), RAD * Math.sin(a)), P2 = P1.clone().setX(0).multiplyScalar(-1).setX(x), C = new T.Vector3(x, 0, 0);
    var o = { p1: P1, p2: P2, c: C };
    o.b1 = new T.Mesh(bbG, mTpl); o.b1.position.copy(P1);
    o.t = new T.Mesh(baseG, baseMat.A); bar(o.t, P1, C);
    o.b2 = new T.Mesh(bbG, mOld); o.b2.position.copy(P2);
    o.n = new T.Mesh(baseG, baseMat.T); bar(o.n, C, P2);
    o.ring = new T.Mesh(ringG, mErr); o.ring.position.copy(C.clone().lerp(P2, 0.5)); o.ring.lookAt(o.ring.position.clone().add(P2.clone().sub(C))); o.ring.rotateX(Math.PI / 2);
    [o.b1, o.t, o.b2, o.n, o.ring].forEach(function (m) { helix.add(m); });
    BP.push(o);
  }
  // enzyme that does the copying
  var enzM = reg('enz', M(0xa98bff, { transparent: true, opacity: 0.38, depthWrite: false })), enz = new T.Mesh(new T.SphereGeometry(0.075, 24, 16), enzM);
  enz.scale.set(0.8, 1.45, 1.45); enz.renderOrder = 3; helix.add(enz);

  // ---------- family of cells ----------
  var MAXC = 127, cellG = new T.SphereGeometry(1, 20, 14), cellM = M(0xffffff, { roughness: 0.35, transparent: true, opacity: 0.92 });
  var cells = new T.InstancedMesh(cellG, cellM, MAXC); cells.instanceMatrix.setUsage(T.DynamicDrawUsage); fam.add(cells);
  var nucM = M(0x1c2f4d, { transparent: true, opacity: 0.55 }), nucs = new T.InstancedMesh(cellG, nucM, MAXC); fam.add(nucs);
  var linkM = new T.LineBasicMaterial({ color: 0x8fa6c4, transparent: true, opacity: 0.55 }), links = new T.LineSegments(new T.BufferGeometry(), linkM); fam.add(links);
  var parM = [M(0xff6b8b), M(0x5aa8ff)], par = parM.map(function (m) { var s = new T.Mesh(new T.SphereGeometry(1, 20, 14), m); fam.add(s); return s; });
  var CC = [0x3ccf7a, 0xf5a623, 0xff7a3d, 0xff4060], ZY = 0xb06ad9, _m = new T.Matrix4(), _c = new T.Color(), _v = new T.Vector3();
  var FTOP = 0.0, FBOT = -0.78, FW = 1.72, treeKey = '', POS = [], ROWS = [], showGen = 0, genT = 0;
  function layout(gens) {
    POS = []; ROWS = [];
    var n = gens.length - 1, gh = (FTOP - FBOT) / Math.max(1, n), seg = [];
    gens.forEach(function (row, gi) {
      var y = n ? FTOP - gi * gh : (FTOP + FBOT) / 2, step = FW / row.length, r = Math.max(0.011, Math.min(0.05, step * 0.36, gh * 0.28));
      var R = []; row.forEach(function (m, k) { R.push({ x: -FW / 2 + step * (k + 0.5), y: y, r: r, m: m }); }); ROWS.push(R);
      if (gi) R.forEach(function (c, k) { var p = ROWS[gi - 1][k >> 1]; seg.push(p.x, p.y, 0, c.x, c.y, 0); });
    });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(seg, 3)); links.geometry.dispose(); links.geometry = g;
  }

  // ---------- labels ----------
  var S = {};
  var LB = [ // name, side, highlight key, world point, info, visible?
    ['Template strand', 'L', 'tpl', function () { return helix.localToWorld(BP[3].p1.clone()); }, '<b>Template strand</b>: one strand of the parent DNA. Its order of bases (A, T, G, C) is the instruction that is copied.'],
    ['New strand', 'L', 'new', function () { return helix.localToWorld(BP[Math.max(0, Math.min(S.done - 1, 6))].p2.clone()); }, '<b>New strand</b>: built by pairing each base with its partner — <b>A with T</b> and <b>G with C</b>. Each daughter cell gets one copy of the DNA.', function () { return S.done > 0; }],
    ['Base pair (A–T, G–C)', 'L', null, function () { return helix.localToWorld(BP[NB - 4].c.clone()); }, '<b>Base pairs</b>: the “rungs” of the DNA ladder. A always pairs with T and G with C, which is why DNA can be copied so accurately.'],
    ['DNA-copying enzyme', 'R', 'enz', function () { return enz.getWorldPosition(new T.Vector3()); }, '<b>DNA-copying enzyme</b>: a cell machine that moves along the DNA reading the template and adding matching bases. These chemical reactions are very accurate, but never perfect.', function () { return enz.visible; }],
    ['Copying error', 'R', 'err', function () { return helix.localToWorld(S.errPt.clone()); }, '<b>Copying error</b>: a wrong base was added. The change is now part of the new DNA and is passed on to every cell that comes from it — this is the source of <b>variation</b>.', function () { return !!S.errPt; }],
    ['Original cell', 'L', null, function () { return fam.localToWorld(_v.set(ROWS[0][0].x, ROWS[0][0].y, 0).clone()); }, '<b>Original (parent) cell</b>: it copies its DNA, then divides into two daughter cells. Each division needs one DNA copy.', function () { return S.mode !== 'sexual'; }],
    ['Zygote', 'L', null, function () { return fam.localToWorld(_v.set(ROWS[0][0].x, ROWS[0][0].y, 0).clone()); }, '<b>Zygote</b>: formed when gametes from <b>two parents</b> fuse. It has a new mix of DNA from both, so it already differs from each parent before any copying errors.', function () { return S.mode === 'sexual'; }],
    ['Parent cells', 'R', null, function () { return fam.localToWorld(par[1].position.clone()); }, '<b>Two parents</b> each give a gamete with half of their DNA. The parents here differ at 10 sites, so offspring get new combinations.', function () { return S.mode === 'sexual'; }],
    ['Exact copy', 'R', null, function () { return S.exactPt && fam.localToWorld(S.exactPt.clone()); }, '<b>Exact copy</b> (green): this cell’s DNA still matches the original exactly.', function () { return !!S.exactPt; }],
    ['Changed cell', 'R', null, function () { return S.chPt && fam.localToWorld(S.chPt.clone()); }, '<b>Changed cell</b> (orange/red): it carries one or more copying errors inherited from earlier divisions. Offspring are <b>similar but not identical</b>.', function () { return !!S.chPt; }]
  ];
  var labsEl = host.querySelector('#r3labs'), info = host.querySelector('#r3info'), st = host.querySelector('#r3st'), sel = -1;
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
  var svg = host.querySelector('#r3svg'), lastT = 0;
  function emis(k, r, g, b) { (HL[k] || []).forEach(function (m) { if (!m._e) m._e = m.emissive.clone(); m.emissive.setRGB(m._e.r + r, m._e.g + g, m._e.b + b); }); }
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!host.offsetParent) return;
    var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (cv._w !== w || cv._h !== h) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cv._w = w; cv._h = h; }
    var D = window.__dnaVal(), v = D.v, t = RM ? 0 : ts / 1000, dt = Math.min(0.1, t - lastT); lastT = t;
    var prog = RM ? 1 : Math.min(1, D.prog), done = Math.min(NB, Math.floor(prog * NB));
    S.done = done; S.mode = v.mode;
    // camera: fit the 1.9-wide model between the label columns
    var use = Math.max(0.45, (w - 250) / w), fh = cam.fov * Math.PI / 360;
    var dist = Math.max((1.82 / use / 2) / (Math.tan(fh) * cam.aspect), (1.55 / 2) / Math.tan(fh)) * zoom;
    cam.position.set(0, 0, dist); cam.lookAt(0, -0.1, 0);
    if (!user && !RM) rotY = Math.sin(t * 0.3) * 0.3;
    helix.rotation.y = rotY * 0.6; fam.rotation.y = rotY;
    helix.rotation.x = RM ? 0 : t * 0.25; // the helix turns on its own axis

    // --- helix
    S.errPt = null; var nErr = 0;
    for (var i = 0; i < NB; i++) {
      var o = BP[i], b = D.src[i], copied = i < done;
      o.t.material = baseMat[b];
      if (copied) {
        var e = D.err[i] && D.err[i] !== PAIR[b] ? D.err[i] : null, nb = e || PAIR[b];
        o.n.material = e ? baseMat[nb + 'e'] : baseMat[nb]; o.b2.material = mNew; o.ring.visible = !!e;
        if (e) { nErr++; if (!S.errPt) S.errPt = o.ring.position.clone(); o.ring.scale.setScalar(1 + 0.15 * Math.sin(t * 6)); }
        // just-made bases snap into place
        var k = Math.min(1, (prog * NB - i) * 1.5); o.n.scale.x = o.n.scale.z = k; o.b2.scale.setScalar(k);
      } else {
        o.n.material = baseMat[PAIR[b] + 'd']; o.b2.material = mOld; o.ring.visible = false; o.n.scale.x = o.n.scale.z = 1; o.b2.scale.setScalar(1);
      }
      // sexual mode: the sites that came from the other parent get a purple backbone bead
      o.b1.material = v.mode === 'sexual' && i % 4 === 2 && i < 42 ? parM[1] : mTpl;
    }
    enz.visible = prog < 1; if (enz.visible) enz.position.set(X0 + Math.min(done, NB - 1) * DX, 0, 0);
    st.innerHTML = prog >= 1 ? (nErr ? '<b class="bad">Copy finished: ' + nErr + ' base' + (nErr > 1 ? 's' : '') + ' changed</b>' : '<b class="ok">Copy finished: exact copy</b>') : 'Copying… base ' + (done + 1) + ' of ' + NB;

    // --- family tree (reveals one generation at a time, then holds)
    var key = v.rate + '|' + v.n + '|' + v.mode;
    if (key !== treeKey) { treeKey = key; layout(D.tree); showGen = RM ? v.n : 0; genT = 0; }
    if (!RM) { genT += dt; if (genT > (showGen >= v.n ? 3.5 : 0.9)) { genT = 0; showGen = showGen >= v.n ? 0 : showGen + 1; } }
    var idx = 0, exactPt = null, chPt = null;
    ROWS.forEach(function (row, gi) {
      row.forEach(function (c, k) {
        if (idx >= MAXC) return;
        var vis = gi <= showGen, grow = gi === showGen ? Math.min(1, genT * 3) : 1, s = vis ? c.r * grow : 0;
        _m.makeScale(s, s, s); _m.setPosition(c.x, c.y, 0); cells.setMatrixAt(idx, _m);
        _m.makeScale(s * 0.45, s * 0.45, s * 0.45); _m.setPosition(c.x, c.y, c.r * 0.35); nucs.setMatrixAt(idx, _m);
        _c.setHex(c.m < 0 ? ZY : CC[Math.min(3, c.m)]); cells.setColorAt(idx, _c);
        if (vis && gi === showGen && gi > 0) { if (c.m === 0 && (!exactPt || k < row.length / 2)) exactPt = exactPt || new T.Vector3(c.x, c.y, 0); if (c.m > 0) chPt = new T.Vector3(c.x, c.y, 0); }
        idx++;
      });
    });
    for (var j = idx; j < MAXC; j++) { _m.makeScale(0, 0, 0); cells.setMatrixAt(j, _m); nucs.setMatrixAt(j, _m); }
    cells.count = nucs.count = MAXC; cells.instanceMatrix.needsUpdate = nucs.instanceMatrix.needsUpdate = true; if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
    var lp = links.geometry.attributes.position; links.geometry.setDrawRange(0, lp ? Math.max(0, (Math.pow(2, showGen + 1) - 2)) * 2 : 0);
    S.exactPt = exactPt; S.chPt = chPt;
    // parents fusing into the zygote (sexual mode)
    var r0 = ROWS[0][0], sx = v.mode === 'sexual';
    par.forEach(function (p, q) {
      p.visible = sx; if (!sx) return;
      var f = RM ? 0 : (Math.sin(t * 1.2) + 1) / 2;
      p.scale.setScalar(Math.max(0.02, r0.r * 0.75)); p.position.set(r0.x + (q ? 1 : -1) * (0.09 + 0.05 * f), r0.y + 0.06 + 0.02 * f, 0);
    });

    // highlight the selected part
    Object.keys(HL).forEach(function (k2) { emis(k2, 0, 0, 0); });
    if (sel >= 0 && LB[sel][2]) { var pl = 0.25 + 0.15 * Math.sin(t * 5); emis(LB[sel][2], pl, pl * 0.6, 0.05); }
    R.render(sc, cam);

    // --- labels: left column and right column with leader lines
    var lines = '', Ls = [], Rs = [];
    LB.forEach(function (l, i2) {
      var el = labsEl.children[i2], on = !l[5] || l[5]();
      var wp = on && l[3](); if (!wp) on = false;
      el.style.display = on ? '' : 'none'; el.classList.toggle('on', i2 === sel); if (!on) return;
      wp.project(cam);
      (l[1] === 'L' ? Ls : Rs).push({ el: el, x: (wp.x + 1) / 2 * w, y: (1 - wp.y) / 2 * h });
    });
    [[Ls, 'L'], [Rs, 'R']].forEach(function (pair) {
      var arr = pair[0].sort(function (a, b2) { return a.y - b2.y; }), y = 58;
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
