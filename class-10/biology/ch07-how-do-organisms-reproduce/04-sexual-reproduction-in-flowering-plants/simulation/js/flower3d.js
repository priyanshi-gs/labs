/* 3D view for "Sexual reproduction in flowering plants", used on both tabs.
   Flower model: "Anatomy of a Flower" by arloopa (CC BY 4.0), data in flower-data.js.
   Shows pollination, pollen grains on the stigma, pollen tubes growing down the style to the
   ovules, fertilisation, and the ovary ripening into a fruit with seeds.
   Reads the lab state from window.__flowerVal() (sim.js) every frame. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FD = window.FLOWER;
  if (!window.THREE || !FD || !window.__flowerVal) return;
  var T = THREE;

  // ---------- DOM ----------
  var host = document.createElement('div'); host.id = 'rp3';
  host.innerHTML = '<canvas id="c3" aria-label="3D model of a flower showing pollination, pollen tubes, fertilisation and fruit formation. Drag to rotate."></canvas>' +
    '<svg id="r3svg" aria-hidden="true"></svg><div id="r3labs"></div>' +
    '<div id="r3vt"><button class="btn" id="r3zi" aria-label="Zoom in">+</button><button class="btn" id="r3zo" aria-label="Zoom out">−</button></div>' +
    '<div id="r3title"></div><div id="r3key"><span><i style="background:#fff3c4"></i>egg cell</span><span><i style="background:#ff4d6a"></i>zygote</span><span><i style="background:#ffc93c"></i>pollen</span><span><i style="background:#ff9a2e"></i>pollen tube</span></div>' +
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
    card.innerHTML = '<h2>Seeds vs pollen grains</h2><div class="graphbox"></div>';
    card.querySelector('.graphbox').appendChild(g2);
    var aside = $('investigate').querySelector('.panel'); aside.insertBefore(card, aside.children[2] || null);
  }

  // ---------- scene ----------
  var sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 40);
  sc.add(new T.HemisphereLight(0xffffff, 0x6f7f9c, 1.05));
  var d1 = new T.DirectionalLight(0xffffff, 0.95); d1.position.set(1.5, 2.5, 3); sc.add(d1);
  var d2 = new T.DirectionalLight(0xcfe0ff, 0.4); d2.position.set(-2, 0.5, -1.5); sc.add(d2);
  var root = new T.Group(); root.position.y = -0.72; sc.add(root);
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function V(x, y, z) { return new T.Vector3(x, y, z || 0); }
  function dec(b) { var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }

  // ---------- flower parts ----------
  var PARTS = {}, E = FD.ext;
  FD.parts.forEach(function (P) {
    var q = new Int16Array(dec(P.p)), nm = new Int8Array(dec(P.nm)), cl = new Uint8Array(dec(P.col)), n = P.n;
    var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (var i = 0; i < n * 3; i++) { pos[i] = q[i] / 32767 * E; nor[i] = nm[i] / 127; col[i] = Math.pow(cl[i] / 255, 2.2); }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setIndex(new T.BufferAttribute(new Uint16Array(dec(P.i)), 1));
    var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: T.DoubleSide, transparent: true, opacity: 1 });
    var me = new T.Mesh(g, m); root.add(me);
    me.userData.c = V(P.c[0], P.c[1], P.c[2]);
    (PARTS[P.k] = PARTS[P.k] || []).push(me);
  });
  var pistil = PARTS.pistil[0], stigma = PARTS.stigma[0];
  pistil.material.opacity = 0.42; pistil.material.depthWrite = false; pistil.renderOrder = 3;
  // ovules, lowest first; each gets its own material so it can change colour
  var OV = PARTS.ovule.slice().sort(function (a, b) { return a.userData.c.y - b.userData.c.y || a.userData.c.x - b.userData.c.x; });
  OV.forEach(function (o) { o.material = new T.MeshStandardMaterial({ color: 0xfff3c4, roughness: 0.4 }); });
  // spread the chosen ovules through the ovary: pick evenly from the sorted list
  function pickOv(n) { var out = []; for (var i = 0; i < n; i++) out.push(OV[Math.round(i * (OV.length - 1) / Math.max(1, n - 1))]); return n === 1 ? [OV[Math.floor(OV.length / 2)]] : out; }
  var stigC = stigma.userData.c, styleTop = V(0.0, stigC.y - 0.06, 0), ovTop = V(0, 0.62, 0);
  ['petal', 'sepal', 'filament', 'anther', 'receptacle', 'funicle'].forEach(function (k) { (PARTS[k] || []).forEach(function (m) { m.material.depthWrite = true; }); });

  // fruit (ripened ovary) and seeds
  var fruit = new T.Mesh(new T.SphereGeometry(1, 32, 22), new T.MeshStandardMaterial({ color: 0xf28c28, roughness: 0.35, transparent: true, opacity: 0.5, depthWrite: false }));
  fruit.position.set(0, 0.44, 0); fruit.renderOrder = 4; root.add(fruit);
  var seedM = new T.MeshStandardMaterial({ color: 0x6b3f1d, roughness: 0.5 }), deadM = new T.MeshStandardMaterial({ color: 0xa89b7a, roughness: 0.8 });

  // pollen grains on the stigma (up to 30) and flying grains
  var grainG = new T.IcosahedronGeometry(1, 1), grainM = new T.MeshStandardMaterial({ color: 0xffc93c, roughness: 0.6 });
  var grains = new T.InstancedMesh(grainG, grainM, 30); grains.instanceMatrix.setUsage(T.DynamicDrawUsage); root.add(grains);
  var fly = new T.InstancedMesh(grainG, grainM, 9); root.add(fly);
  var _m = new T.Matrix4(), _c = new T.Color(), GOOD = new T.Color(0xffc93c), BAD = new T.Color(0x9c8b5a);
  var GP = []; for (var i = 0; i < 30; i++) { var a = i * 2.4, r = 0.012 + 0.05 * Math.sqrt((i + 0.5) / 30); GP.push(V(stigC.x + Math.cos(a) * r, stigC.y + 0.035 + 0.008 * Math.sin(i * 3), stigC.z + Math.sin(a) * r)); }
  // pollen tubes: one per germinated grain, built on demand when the targets change
  var tubeM = new T.MeshStandardMaterial({ color: 0xff9a2e, roughness: 0.4, emissive: 0x331800 }), tipM = new T.MeshBasicMaterial({ color: 0xff4d6a });
  var TUBES = [], tubeKey = '';
  function buildTubes(v, ovs) {
    TUBES.forEach(function (t) { root.remove(t.m); root.remove(t.tip); t.m.geometry.dispose(); }); TUBES = [];
    for (var i = 0; i < v.tubes; i++) {
      var g0 = GP[i], s = V(((i % 5) - 2) * 0.008, 0, ((i % 3) - 1) * 0.008);
      var tgt = i < ovs.length ? ovs[i].userData.c : V(((i % 3) - 1) * 0.03, 0.6, 0);
      var path = new T.CurvePath();
      path.add(new T.LineCurve3(g0.clone(), styleTop.clone().add(s)));
      path.add(new T.LineCurve3(styleTop.clone().add(s), ovTop.clone().add(s)));
      path.add(new T.LineCurve3(ovTop.clone().add(s), tgt.clone()));
      var geo = new T.TubeGeometry(path, 90, 0.0045, 5, false), m = new T.Mesh(geo, tubeM); m.renderOrder = 5; root.add(m);
      var tip = new T.Mesh(new T.SphereGeometry(0.011, 10, 8), tipM); root.add(tip);
      TUBES.push({ m: m, tip: tip, path: path, n: geo.index.count });
    }
  }

  // ---------- labels ----------
  var S = {};
  function W(p) { return root.localToWorld(p.clone()); }
  var LB = [
    ['Stigma', 'R', function () { return W(stigC.clone().add(V(0.02, 0.02, 0))); }, '<b>Stigma</b>: the sticky top of the carpel that catches pollen grains.', function () { return !S.fruit; }],
    ['Style', 'R', function () { return W(V(0.03, 1.1, 0)); }, '<b>Style</b>: the stalk that pollen tubes grow down to reach the ovary. A longer style means a longer wait.', function () { return !S.fruit; }],
    ['Ovary', 'R', function () { return W(V(0.1, 0.42, 0)); }, '<b>Ovary</b>: the swollen base of the carpel. It contains the <b>ovules</b>. Stigma + style + ovary = <b>carpel (pistil)</b>, the female part.', function () { return !S.fruit; }],
    ['Ovule (egg cell)', 'L', function () { return S.ovs[S.ovs.length - 1] ? W(S.ovs[S.ovs.length - 1].userData.c) : null; }, '<b>Ovules</b> each contain an <b>egg cell</b>, the female germ cell (' + '' + 'cream).', function () { return !S.fruit && !S.reached; }],
    ['Zygote (fertilised ovule)', 'L', function () { return S.ovs[0] ? W(S.ovs[0].userData.c) : null; }, '<b>Fertilisation</b>: the male germ cell from a pollen tube fuses with the egg in the ovule, forming a <b>zygote</b> (red). Each ovule takes only one pollen tube.', function () { return !S.fruit && S.reached && S.seeds > 0; }],
    ['Anther (pollen)', 'L', function () { return W(PARTS.anther[0].userData.c); }, '<b>Anther</b>: makes <b>pollen grains</b>, which carry the male germ cells. Anther + filament = <b>stamen</b>, the male part.', function () { return !S.fruit; }],
    ['Filament', 'L', function () { return W(PARTS.filament[0].userData.c); }, '<b>Filament</b>: the stalk that holds the anther up.', function () { return !S.fruit; }],
    ['Petal', 'R', function () { return W(PARTS.petal[0].userData.c); }, '<b>Petals</b>: brightly coloured to attract insects that carry pollen between flowers.', function () { return !S.fruit; }],
    ['Sepal', 'L', function () { return W(PARTS.sepal[1].userData.c); }, '<b>Sepals</b>: green leaf-like parts that protect the flower bud.'],
    ['Pollen grains', 'R', function () { return S.pollen ? W(GP[0]).add(V(0, 0.02, 0)) : null; }, '<b>Pollination</b>: pollen moves from an anther to a stigma. Yellow grains germinated; dull ones did not.', function () { return !S.fruit && S.pollen > 0; }],
    ['Pollen tube', 'R', function () { var t = TUBES[0]; return t && t.tip.visible ? t.tip.getWorldPosition(new T.Vector3()) : null; }, 'Each germinated grain grows a <b>pollen tube</b> down through the style to an ovule, carrying the male germ cell.', function () { return !S.fruit && S.growing; }],
    ['Fruit (ripened ovary)', 'R', function () { return W(fruit.position.clone().add(V(fruit.scale.x * 0.8, 0.05, 0))); }, 'After fertilisation the <b>ovary grows and ripens into a fruit</b>. Petals, stamens, style and stigma wither and fall off.', function () { return S.fruit; }],
    ['Seed', 'L', function () { return S.seedOv ? W(S.seedOv.userData.c) : null; }, 'Each fertilised ovule becomes a <b>seed</b>: the zygote divides into an <b>embryo</b> and a tough coat forms around it. Unfertilised ovules shrivel.', function () { return S.fruit && S.seedOv; }]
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
  var svg = host.querySelector('#r3svg'), ttl = host.querySelector('#r3title'), fade = 0;
  function show(k, on, op) { (PARTS[k] || []).forEach(function (m) { m.visible = on; if (op !== undefined) m.material.opacity = op; }); }
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!host.offsetParent) return;
    var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (cv._w !== w || cv._h !== h) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cv._w = w; cv._h = h; }
    var v = window.__flowerVal(), t = RM ? 0 : ts / 1000;
    var isFruit = v.after && v.reached && v.seeds > 0;
    S.fruit = isFruit; S.reached = v.reached; S.seeds = v.seeds; S.pollen = v.pollen; S.growing = v.t > 0 && v.tubes > 0 && !v.reached;
    var use = Math.max(0.5, (w - 300) / w), fh = cam.fov * Math.PI / 360;
    var dist = Math.max((1.9 / use / 2) / (Math.tan(fh) * cam.aspect), (1.95 / 2) / Math.tan(fh)) * zoom;
    cam.position.set(0, 0.35, dist); cam.lookAt(0, 0.02, 0);
    if (!user && !RM) rotY = Math.sin(t * 0.25) * 0.5;
    root.rotation.y = rotY;

    // fruit transition: the other parts fade away
    fade += ((isFruit ? 1 : 0) - fade) * (RM ? 1 : 0.06);
    var keep = 1 - fade;
    ['petal', 'filament', 'anther', 'stigma'].forEach(function (k) { show(k, keep > 0.02, keep); });
    pistil.visible = keep > 0.02; pistil.material.opacity = 0.42 * keep;
    show('sepal', true, 1); show('receptacle', true, 1);
    fruit.visible = fade > 0.02; fruit.scale.set(0.13 + 0.07 * fade, 0.2 + 0.08 * fade, 0.13 + 0.07 * fade).multiplyScalar(Math.max(0.01, fade)); fruit.material.opacity = 0.5 * fade;

    // ovules: only the chosen number; colour by state
    var ovs = pickOv(v.ovules); S.ovs = ovs; S.seedOv = null;
    OV.forEach(function (o) { o.visible = false; o.scale.setScalar(1); });
    ovs.forEach(function (o, i) {
      o.visible = true; var fert = v.reached && i < v.seeds;
      if (isFruit) { o.material = fert ? seedM : deadM; o.scale.setScalar(fert ? 1 + 0.6 * fade : 1 - 0.5 * fade); if (fert && !S.seedOv) S.seedOv = o; }
      else { if (o.material === seedM || o.material === deadM) o.material = new T.MeshStandardMaterial({ roughness: 0.4 }); o.material.color.setHex(fert ? 0xff4d6a : 0xfff3c4); o.material.emissive.setHex(fert ? 0x400010 : 0); }
    });

    // pollen grains
    for (var i = 0; i < 30; i++) {
      if (i >= v.pollen || isFruit) { _m.makeScale(0, 0, 0); grains.setMatrixAt(i, _m); continue; }
      _m.makeScale(0.011, 0.011, 0.011); _m.setPosition(GP[i].x, GP[i].y, GP[i].z); grains.setMatrixAt(i, _m);
      grains.setColorAt(i, i < v.tubes ? GOOD : BAD);
    }
    grains.instanceMatrix.needsUpdate = true; if (grains.instanceColor) grains.instanceColor.needsUpdate = true;
    // grains flying in (pollination): from the anthers (self) or from far away (cross)
    var flying = v.pollen > 0 && v.t < 2 && !isFruit;
    for (i = 0; i < 9; i++) {
      if (!flying) { _m.makeScale(0, 0, 0); fly.setMatrixAt(i, _m); continue; }
      var src = v.type === 'self' ? PARTS.anther[i % 6].userData.c : V(i % 2 ? 1.6 : -1.6, 1.9, 0.3);
      var u = RM ? (i + 1) / 10 : (t * 0.35 + i / 9) % 1, mid = src.clone().lerp(stigC, 0.5).add(V(0, 0.35, 0)), p = new T.Vector3();
      p.copy(src).multiplyScalar((1 - u) * (1 - u)).add(mid.clone().multiplyScalar(2 * (1 - u) * u)).add(stigC.clone().multiplyScalar(u * u));
      _m.makeScale(0.013, 0.013, 0.013); _m.setPosition(p.x, p.y, p.z); fly.setMatrixAt(i, _m);
    }
    fly.instanceMatrix.needsUpdate = true;

    // pollen tubes
    var key = v.tubes + '|' + v.ovules;
    if (key !== tubeKey) { tubeKey = key; buildTubes(v, ovs); }
    var frac = v.dist ? v.grown / v.dist : 0;
    TUBES.forEach(function (tb, i) {
      var on = v.t > 0 && !isFruit && frac > 0.001; tb.m.visible = on;
      var f = i < ovs.length ? frac : Math.min(frac, 0.9); // extra tubes stop at the ovary: no ovule left
      tb.m.geometry.setDrawRange(0, Math.floor(tb.n * f / 6) * 6);
      tb.tip.visible = on && !v.reached; if (tb.tip.visible) { tb.tip.position.copy(tb.path.getPointAt(Math.min(0.999, f))); tb.tip.scale.setScalar(0.8 + 0.3 * Math.sin(t * 6 + i)); }
    });
    R.render(sc, cam);

    ttl.textContent = isFruit ? 'After fertilisation: fruit and seeds' : v.pollen === 0 ? 'No pollen on the stigma' : v.t === 0 || flying ? (v.type === 'self' ? 'Self-pollination: pollen from the same flower' : 'Cross-pollination: pollen from another flower') : v.reached ? 'Fertilisation: ' + v.seeds + ' of ' + v.ovules + ' ovules' : 'Pollen tubes growing: ' + (Math.round(v.grown * 10) / 10) + ' of ' + v.dist + ' mm';

    // labels
    var lines = '', Ls = [], Rs = [];
    LB.forEach(function (l, i) {
      var el = labsEl.children[i], on = !l[4] || l[4](), p = on && l[2](); if (!p) on = false;
      el.style.display = on ? '' : 'none'; el.classList.toggle('on', i === sel); if (!on) return;
      p.project(cam); (l[1] === 'L' ? Ls : Rs).push({ el: el, x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h });
    });
    [[Ls, 'L'], [Rs, 'R']].forEach(function (pair) {
      var arr = pair[0].sort(function (a, b) { return a.y - b.y; }), y = 80;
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
