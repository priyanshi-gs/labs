/* 3D view for "Recognising illness", used on both tabs: a stylised person built in code who shows
   the observable signs for the chosen day (fever, cough, runny nose, rash, tiredness, stomach ache,
   headache), with a thermometer and a 10-day strip. Reads window.__illVal() (lab.js) every frame. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.THREE || !window.__illVal) return;
  var T = THREE, NAME = window.__illNames;

  // ---------- DOM ----------
  var host = document.createElement('div'); host.id = 'rp3';
  host.innerHTML = '<canvas id="c3" aria-label="3D person showing signs of illness for the chosen day. Drag to rotate."></canvas>' +
    '<svg id="r3svg" aria-hidden="true"></svg><div id="r3labs"></div>' +
    '<div id="r3vt"><button class="btn" id="r3zi" aria-label="Zoom in">+</button><button class="btn" id="r3zo" aria-label="Zoom out">−</button></div>' +
    '<div id="r3title"></div><div id="r3days"></div>' +
    '<div id="r3info">Tap a label to read what to look for. This model shows <b>signs</b>, not a diagnosis.</div>';
  var cv = host.querySelector('canvas'), R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { console.warn('3D unavailable', e); return; }
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  function dock() {
    var p = !$('investigate').hidden ? 'investigate' : 'explore', vis = $(p).querySelector('.visual');
    if (host.parentNode !== vis) vis.appendChild(host);
  }
  dock();
  document.querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { setTimeout(dock, 0); }); });

  // ---------- scene ----------
  var sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 40);
  sc.add(new T.HemisphereLight(0xffffff, 0x6f7f9c, 1.0));
  var d1 = new T.DirectionalLight(0xffffff, 1.0); d1.position.set(1.5, 2.5, 3); sc.add(d1);
  var d2 = new T.DirectionalLight(0xcfe0ff, 0.45); d2.position.set(-2, 1, -1.5); sc.add(d2);
  var root = new T.Group(); sc.add(root);
  function mat(col, o) { return new T.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.55, metalness: 0 }, o || {})); }
  function mesh(geo, m, parent) { var x = new T.Mesh(geo, m); parent.add(x); return x; }
  function V(x, y, z) { return new T.Vector3(x, y, z || 0); }
  function wp(o, off) { var p = o.getWorldPosition(new T.Vector3()); return off ? p.add(off) : p; }
  var SPH = new T.SphereGeometry(1, 28, 20), CYL = new T.CylinderGeometry(1, 1, 1, 20);
  var SKIN = 0xe0ac84, skinM = mat(SKIN), shirtM = mat(0x3f7fd0), pantsM = mat(0x2d3a55), shoeM = mat(0x222831), hairM = mat(0x2b1d14), darkM = mat(0x1a1a1a);

  var floor = mesh(new T.CylinderGeometry(0.75, 0.75, 0.03, 48), mat(0x2a4a72, { roughness: 0.9 }), root); floor.position.y = -0.015;
  var body = new T.Group(); root.add(body); // leans for cough / slumps when tired
  // legs
  [-1, 1].forEach(function (s) {
    var l = mesh(CYL, pantsM, root); l.scale.set(0.075, 0.78, 0.075); l.position.set(s * 0.1, 0.41, 0);
    var sh = mesh(SPH, shoeM, root); sh.scale.set(0.08, 0.045, 0.13); sh.position.set(s * 0.1, 0.035, 0.04);
  });
  var torso = mesh(SPH, shirtM, body); torso.scale.set(0.21, 0.33, 0.13); torso.position.y = 1.08;
  var hips = mesh(SPH, pantsM, body); hips.scale.set(0.2, 0.12, 0.12); hips.position.y = 0.82;
  var neck = mesh(CYL, skinM, body); neck.scale.set(0.05, 0.1, 0.05); neck.position.y = 1.42;
  // head
  var head = new T.Group(); head.position.y = 1.47; body.add(head);
  var faceM = mat(SKIN), skull = mesh(SPH, faceM, head); skull.scale.set(0.135, 0.155, 0.14); skull.position.y = 0.12;
  var hair = mesh(new T.SphereGeometry(1, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.45), hairM, head); hair.scale.set(0.142, 0.165, 0.148); hair.position.y = 0.13;
  var eyes = [], lids = [];
  [-1, 1].forEach(function (s) {
    var e = mesh(SPH, mat(0xffffff), head); e.scale.setScalar(0.022); e.position.set(s * 0.048, 0.14, 0.122);
    var pu = mesh(SPH, darkM, head); pu.scale.setScalar(0.011); pu.position.set(s * 0.048, 0.14, 0.141);
    var lid = mesh(new T.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), faceM, head); lid.scale.setScalar(0.025); lid.position.set(s * 0.048, 0.14, 0.123); lid.rotation.x = -0.3;
    eyes.push(e); lids.push(lid);
  });
  var nose = mesh(SPH, faceM, head); nose.scale.set(0.018, 0.025, 0.02); nose.position.set(0, 0.105, 0.14);
  var mouth = mesh(SPH, mat(0x7a2a2a), head); mouth.scale.set(0.032, 0.008, 0.012); mouth.position.set(0, 0.055, 0.128);
  var cheekM = mat(0xff3b3b, { transparent: true, opacity: 0, depthWrite: false }), cheeks = [-1, 1].map(function (s) { var c = mesh(SPH, cheekM, head); c.scale.set(0.03, 0.02, 0.012); c.position.set(s * 0.075, 0.09, 0.113); return c; });
  // arms: shoulder -> upper arm -> elbow -> forearm -> hand
  function arm(s) {
    var sh = new T.Group(); sh.position.set(s * 0.235, 1.32, 0); body.add(sh);
    var up = mesh(CYL, shirtM, sh); up.scale.set(0.05, 0.3, 0.05); up.position.y = -0.15;
    var el = new T.Group(); el.position.y = -0.3; sh.add(el);
    var fo = mesh(CYL, skinM, el); fo.scale.set(0.042, 0.28, 0.042); fo.position.y = -0.14;
    var hd = mesh(SPH, skinM, el); hd.scale.set(0.045, 0.06, 0.03); hd.position.y = -0.31;
    return { s: s, sh: sh, el: el, fo: fo, hd: hd, rx: 0, rz: 0, ex: 0 };
  }
  var RA = arm(-1), LA = arm(1);
  // rash spots on both forearms and the neck
  var rashM = mat(0xd02a3a, { roughness: 0.7 }), RASH = [];
  [RA, LA].forEach(function (a, j) {
    for (var i = 0; i < 9; i++) { var ang = i * 2.3 + j, y = -0.04 - i * 0.026; var sp = mesh(SPH, rashM, a.el); sp.scale.set(0.011, 0.011, 0.005); sp.position.set(Math.cos(ang) * 0.043, y, Math.sin(ang) * 0.043); sp.lookAt(a.el.localToWorld(V(Math.cos(ang), y, Math.sin(ang)))); RASH.push(sp); }
  });
  for (var i = 0; i < 6; i++) { var sp = mesh(SPH, rashM, body); sp.scale.set(0.012, 0.012, 0.005); sp.position.set(-0.06 + (i % 3) * 0.05, 1.27 - Math.floor(i / 3) * 0.06, 0.125); RASH.push(sp); }
  // sweat drops, heat rings, headache ring, tummy glow
  var sweatM = mat(0x9fd8ff, { roughness: 0.1, transparent: true, opacity: 0.9 }), SWEAT = [0, 1, 2].map(function (i) { return mesh(SPH, sweatM, head); });
  SWEAT.forEach(function (s) { s.scale.set(0.009, 0.013, 0.009); });
  var ringM = mat(0xff6b4a, { transparent: true, opacity: 0.5, depthWrite: false, emissive: 0x551100 }), RINGS = [0, 1, 2].map(function () { var r = mesh(new T.TorusGeometry(0.2, 0.006, 8, 40), ringM, body); r.rotation.x = Math.PI / 2; return r; });
  var achM = mat(0xff3355, { transparent: true, opacity: 0.6, depthWrite: false, emissive: 0x660010 }), ache = mesh(new T.TorusGeometry(0.17, 0.008, 8, 40), achM, head); ache.rotation.x = Math.PI / 2; ache.position.y = 0.2;
  var tumM = mat(0xffa040, { transparent: true, opacity: 0.35, depthWrite: false, emissive: 0x663300 }), tum = mesh(SPH, tumM, body); tum.position.set(0, 0.97, 0.07); tum.scale.set(0.12, 0.09, 0.07);
  // droplets for cough and sneeze
  var dropM = mat(0xdff3ff, { transparent: true, opacity: 0.75, depthWrite: false }), DROPS = new T.InstancedMesh(SPH, dropM, 40); root.add(DROPS);
  var _m = new T.Matrix4(), _v = new T.Vector3(), DIR = []; for (i = 0; i < 40; i++) DIR.push(V(Math.sin(i * 2.1) * 0.35, Math.cos(i * 1.7) * 0.25 - 0.05, 1).normalize());
  // thermometer beside the person
  var th = new T.Group(); th.position.set(0.55, 0.95, 0.1); root.add(th);
  mesh(new T.CylinderGeometry(0.03, 0.03, 0.62, 16), mat(0xffffff, { transparent: true, opacity: 0.35, depthWrite: false }), th);
  var bulb = mesh(SPH, mat(0xdc143c), th); bulb.scale.setScalar(0.05); bulb.position.y = -0.33;
  var fill = mesh(new T.CylinderGeometry(0.015, 0.015, 1, 12), mat(0xdc143c), th);
  var mark = mesh(new T.CylinderGeometry(0.045, 0.045, 0.004, 16), mat(0xffc20e, { emissive: 0x332200 }), th); // 37.5 °C line
  function tempY(t) { return -0.3 + (Math.max(35, Math.min(41, t)) - 35) / 6 * 0.6; }
  mark.position.y = tempY(37.5);

  // ---------- labels ----------
  var S = { v: null };
  function on(k) { return S.v && S.v.today.indexOf(k) >= 0; }
  function since(k) { var h = S.v.h[k]; return h ? ' · day ' + (S.v.day - h.first + 1) + (S.v.day - h.first ? ' (since day ' + h.first + ')' : ' (new today)') : ''; }
  var LB = [
    ['fever', 'R', function () { return wp(cheeks[1]); }, '<b>Fever</b>: body temperature of 37.5 °C or more (normal is about 37 °C). Look for flushed cheeks and sweating, and <b>measure it with a thermometer</b>.'],
    ['cough', 'L', function () { return wp(mouth, V(0, 0, 0.03)); }, '<b>Cough</b>: count how often and note whether it is dry or brings up mucus. Cover coughs with an elbow so germs do not spread.'],
    ['nose', 'L', function () { return wp(nose, V(0, 0, 0.02)); }, '<b>Runny nose / sneezing</b>: note when it started. Sneezes spray tiny droplets that can carry germs.'],
    ['rash', 'R', function () { return wp(RASH[4]); }, '<b>Rash</b>: red spots or patches on the skin. Note where they are and whether they spread or change.'],
    ['tired', 'L', function () { return wp(eyes[0], V(-0.02, 0.03, 0)); }, '<b>Tiredness</b>: the person wants to rest, moves slowly, eyes droop. Note how many days it lasts.'],
    ['tummy', 'L', function () { return wp(tum, V(0, 0, 0.05)); }, '<b>Stomach ache</b>: the person holds their tummy. Note when it hurts, e.g. before or after eating.'],
    ['head', 'R', function () { return wp(ache, V(0.15, 0.02, 0)); }, '<b>Headache</b>: the person holds or rubs their head. Note how long it lasts.'],
    ['therm', 'R', function () { return wp(fill, V(0.02, fill.scale.y / 2, 0)); }, '<b>Thermometer</b>: the yellow mark is <b>37.5 °C</b>. Above it is a fever. Write down the reading each day.']
  ];
  var labsEl = host.querySelector('#r3labs'), info = host.querySelector('#r3info'), sel = -1, DEF = info.innerHTML;
  labsEl.innerHTML = LB.map(function (l, i) { return '<button class="lb" data-i="' + i + '"></button>'; }).join('');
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

  // ---------- poses ----------
  var POSE = { rest: [0, 0.12, -0.15], mouth: [-0.55, -0.35, -2.3], brow: [-1.25, -0.15, -2.1], belly: [-0.35, -0.45, -1.35] };
  function aim(a, p, k) { a.rx += (p[0] - a.rx) * k; a.rz += (a.s * -p[1] - a.rz) * k; a.ex += (p[2] - a.ex) * k; a.sh.rotation.set(a.rx, 0, -a.s * 0.12 + a.rz); a.el.rotation.x = a.ex; }

  // ---------- frame ----------
  var svg = host.querySelector('#r3svg'), ttl = host.querySelector('#r3title'), days = host.querySelector('#r3days'), lastKey = '';
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!host.offsetParent) return;
    var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (cv._w !== w || cv._h !== h) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cv._w = w; cv._h = h; }
    var v = window.__illVal(), t = RM ? 0 : ts / 1000; S.v = v;
    var use = Math.max(0.5, (w - 320) / w), fh = cam.fov * Math.PI / 360;
    var dist = Math.max((1.5 / use / 2) / (Math.tan(fh) * cam.aspect), (2.0 / 2) / Math.tan(fh)) * zoom;
    cam.position.set(0, 1.1, dist); cam.lookAt(0, 0.92, 0);
    if (!user && !RM) rotY = Math.sin(t * 0.25) * 0.35;
    root.rotation.y = rotY;
    var k = RM ? 1 : 0.12;

    // cough: a sharp jerk every 2.4 s; sneeze: every 4 s
    var cu = on('cough') && !RM ? Math.max(0, 1 - ((t % 2.4) / 0.35)) : 0, sn = on('nose') && !RM ? Math.max(0, 1 - (((t + 1.2) % 4) / 0.3)) : 0;
    var tired = on('tired');
    body.rotation.x = (tired ? 0.06 : 0) + 0.18 * Math.max(cu, sn);
    head.rotation.x = (tired ? 0.28 + 0.04 * Math.sin(t * 0.8) : 0.02 * Math.sin(t * 1.2)) + 0.15 * sn;
    body.position.y = tired ? -0.015 : 0;
    lids.forEach(function (l) { l.rotation.x = tired ? 0.55 : -0.3 + (Math.sin(t * 0.7) > 0.985 ? 0.9 : 0); });
    mouth.scale.y = 0.008 + 0.02 * Math.max(cu, tired ? 0.15 * Math.max(0, Math.sin(t * 0.5)) : 0);
    // arms
    var rightPose = on('cough') ? 'mouth' : on('head') ? 'brow' : 'rest', leftPose = on('tummy') ? 'belly' : on('head') && rightPose !== 'brow' ? 'brow' : 'rest';
    aim(RA, POSE[rightPose], k); aim(LA, POSE[leftPose], k);
    // fever
    var fev = Math.max(0, Math.min(1, (v.temp - 37.2) / 1.6));
    cheekM.opacity = 0.75 * fev; faceM.color.setHex(SKIN).lerp(new T.Color(0xf08a70), 0.45 * fev);
    SWEAT.forEach(function (s, i) { s.visible = fev > 0.3; var u = RM ? 0.3 : (t * 0.4 + i / 3) % 1; s.position.set(-0.06 + i * 0.06, 0.24 - u * 0.12, 0.1 + 0.03 * (1 - u)); });
    RINGS.forEach(function (r, i) { r.visible = fev > 0.3; var u = RM ? i / 3 : (t * 0.35 + i / 3) % 1; r.position.y = 1.55 + u * 0.35; r.scale.setScalar(0.8 + u * 0.4); });
    ringM.opacity = 0.45 * fev;
    // others
    RASH.forEach(function (s) { s.visible = on('rash'); });
    ache.visible = on('head'); ache.scale.setScalar(1 + 0.08 * Math.sin(t * 6)); achM.opacity = 0.4 + 0.3 * Math.sin(t * 6);
    tum.visible = on('tummy'); tumM.opacity = 0.25 + 0.15 * Math.sin(t * 4);
    // droplets from mouth (cough) or nose (sneeze)
    var src = sn > cu ? nose : mouth, puff = Math.max(cu, sn); root.updateMatrixWorld();
    var o0 = root.worldToLocal(wp(src)), age = 1 - puff;
    for (i = 0; i < 40; i++) {
      if (puff <= 0.01) { _m.makeScale(0, 0, 0); DROPS.setMatrixAt(i, _m); continue; }
      var dd = (0.05 + age * (sn > cu ? 0.55 : 0.4)) * (0.6 + (i % 5) * 0.12), s0 = (sn > cu ? 0.009 : 0.012) * puff;
      _v.copy(DIR[i]).multiplyScalar(dd).add(o0); _m.makeScale(s0, s0, s0); _m.setPosition(_v.x, _v.y, _v.z); DROPS.setMatrixAt(i, _m);
    }
    DROPS.instanceMatrix.needsUpdate = true;
    // thermometer
    var ty = tempY(v.temp), L0 = ty + 0.3; fill.scale.y = Math.max(0.01, L0); fill.position.y = -0.3 + L0 / 2;
    fill.material.color.setHex(v.temp >= v.FEVER ? 0xff2a3a : 0x4f9bff); bulb.material.color.copy(fill.material.color);
    R.render(sc, cam);

    // overlays
    ttl.textContent = v.p.label + ' · Day ' + v.day + ' · ' + v.temp.toFixed(1) + ' °C' + (v.today.length ? ' · ' + v.today.length + ' sign' + (v.today.length > 1 ? 's' : '') + ' seen' : ' · no signs');
    var key = v.p.id + v.day;
    if (key !== lastKey) {
      lastKey = key; var html = '';
      for (var d = 1; d <= 10; d++) { var ill = d <= 10 && window.__illVal && (function () { var n = 0; ['fever', 'cough', 'nose', 'rash', 'tired', 'tummy', 'head'].forEach(function (s) { if (s === 'fever' ? v.p.temp[d - 1] >= v.FEVER : v.p.s[s] && d >= v.p.s[s][0] && d <= v.p.s[s][1]) n++; }); return n > 0; })(); html += '<span class="' + (d === v.day ? 'on ' : '') + (ill && d <= v.day ? 'ill' : '') + '">Day ' + d + '<i></i></span>'; }
      days.innerHTML = html;
    }
    var lines = '', Ls = [], Rs = [];
    LB.forEach(function (l, i) {
      var el = labsEl.children[i], show = l[0] === 'therm' || on(l[0]);
      el.style.display = show ? '' : 'none'; el.classList.toggle('on', i === sel); if (!show) return;
      el.textContent = l[0] === 'therm' ? 'Thermometer: ' + v.temp.toFixed(1) + ' °C' : NAME[l[0]].replace(/ \(.*\)/, '') + since(l[0]);
      var p = l[2]().project(cam); (l[1] === 'L' ? Ls : Rs).push({ el: el, x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h });
    });
    [[Ls, 'L'], [Rs, 'R']].forEach(function (pair) {
      var arr = pair[0].sort(function (a, b) { return a.y - b.y; }), y = 90;
      arr.forEach(function (q) { q.ty = Math.max(q.y, y); y = q.ty + 32; });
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
