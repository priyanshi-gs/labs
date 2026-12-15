/* What health means: physical, mental and social well-being from a daily routine. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var IDS = ['sleep', 'play', 'food', 'friends', 'screen'];
  function clamp(x) { return Math.max(0, Math.min(100, x)); }
  function score(v) {
    var sleepS = clamp(100 - Math.abs(v.sleep - 9) * 22), playS = clamp(v.play / 60 * 100), foodS = [20, 60, 100][v.food], frS = clamp(v.friends / 2 * 100), scrS = clamp(100 - Math.max(0, v.screen - 2) * 22);
    var phys = Math.round(0.35 * sleepS + 0.35 * playS + 0.3 * foodS), ment = Math.round(0.4 * sleepS + 0.3 * scrS + 0.3 * frS), soc = Math.round(0.65 * frS + 0.35 * scrS);
    return { phys: phys, ment: ment, soc: soc, all: Math.round((phys + ment + soc) / 3), weakest: [['physical', phys], ['mental', ment], ['social', soc]].sort(function (a, b) { return a[1] - b[1]; })[0] };
  }
  function read(p) { var v = {}; IDS.forEach(function (k) { v[k] = +$(p + k).value; }); return v; }
  function word(s) { return s >= 75 ? 'Good' : s >= 50 ? 'Fair' : 'Needs care'; }
  var FOOD = ['Mostly junk food', 'Mixed', 'Balanced meals'];
  function outs(p) { var v = read(p); $(p + 'sleepout').textContent = v.sleep + ' h'; $(p + 'playout').textContent = v.play + ' min'; $(p + 'foodout').textContent = FOOD[v.food]; $(p + 'friendsout').textContent = v.friends + ' h'; $(p + 'screenout').textContent = v.screen + ' h'; return v; }
  var TIPS = { physical: 'More active play, about 9–10 hours of sleep and balanced meals build <strong>physical</strong> health.', mental: 'Enough sleep, less screen time and time to relax or talk with people help <strong>mental</strong> health.', social: 'Spending time with family and friends, and getting along with others, builds <strong>social</strong> well-being.' };
  function update() {
    var v = outs(''), s = score(v);
    $('r1').textContent = s.phys + ' / 100 · ' + word(s.phys); $('r2').textContent = s.ment + ' / 100 · ' + word(s.ment); $('r3').textContent = s.soc + ' / 100 · ' + word(s.soc); $('r4').textContent = s.all + ' / 100';
    $('state').textContent = s.all >= 75 ? 'Healthy routine overall' : 'Weakest area: ' + s.weakest[0] + ' well-being';
    $('equation').textContent = 'Health = physical + mental + social well-being';
    $('insight').innerHTML = 'Health is not just "not being ill". It means feeling well in <strong>body</strong>, <strong>mind</strong> and in your <strong>relationships</strong>. ' + (s.all >= 75 ? 'This routine supports all three.' : TIPS[s.weakest[0]]) + ' Note: these scores are a model to help you think, not a medical test.';
  }
  var log = [];
  function render() {
    var b = $('trials'); b.textContent = '';
    if (!log.length) { var c = b.insertRow().insertCell(); c.colSpan = 6; c.textContent = 'No routines recorded yet'; return; }
    log.forEach(function (r, i) { var tr = b.insertRow(); [r.name || 'Routine ' + (i + 1), r.v.sleep + ' h', r.v.play + ' min', r.s.phys, r.s.ment, r.s.soc].forEach(function (x) { tr.insertCell().textContent = String(x); }); });
  }
  function drawGraph() {
    var cv = $('investigation'), r = cv.getBoundingClientRect(); if (!r.width || !r.height) return;
    var dp = Math.min(devicePixelRatio || 1, 2), w = r.width, h = r.height; cv.width = w * dp; cv.height = h * dp;
    var g = cv.getContext('2d'); g.setTransform(dp, 0, 0, dp, 0, 0); g.font = '11px system-ui';
    var L = 30, B = h - 26, T0 = 10, cols = ['#dc143c', '#1f74d6', '#138a4b'];
    g.strokeStyle = '#dce4ee'; g.fillStyle = '#63758b';
    for (var y = 0; y <= 100; y += 25) { var yy = B - y / 100 * (B - T0); g.beginPath(); g.moveTo(L, yy); g.lineTo(w - 8, yy); g.stroke(); g.textAlign = 'right'; g.fillText(y, L - 4, yy + 4); }
    if (!log.length) { g.textAlign = 'center'; g.fillText('Record routines to compare them', (L + w) / 2, (T0 + B) / 2); return; }
    var bw = (w - L - 12) / log.length;
    log.forEach(function (rw, i) { [rw.s.phys, rw.s.ment, rw.s.soc].forEach(function (v, j) { g.fillStyle = cols[j]; var x = L + 6 + i * bw + j * (bw - 12) / 3; g.fillRect(x, B - v / 100 * (B - T0), (bw - 12) / 3 - 2, v / 100 * (B - T0)); }); g.fillStyle = '#63758b'; g.textAlign = 'center'; g.fillText('R' + (i + 1), L + 6 + i * bw + (bw - 12) / 2, B + 14); });
    ['Physical', 'Mental', 'Social'].forEach(function (n, j) { g.fillStyle = cols[j]; g.fillRect(L + 6 + j * 80, h - 9, 10, 8); g.fillStyle = '#44566c'; g.textAlign = 'left'; g.fillText(n, L + 20 + j * 80, h - 2); });
  }
  var PRE = { maya: { sleep: 6, play: 10, food: 0, friends: 0.5, screen: 6 }, arjun: { sleep: 9, play: 60, food: 2, friends: 2, screen: 1 }, zoya: { sleep: 9, play: 75, food: 2, friends: 0, screen: 5 } };
  $('preset').addEventListener('change', function () { var p = PRE[this.value]; if (!p) return; IDS.forEach(function (k) { $('i' + k).value = p[k]; }); outs('i'); });
  $('record').addEventListener('click', function () {
    var v = outs('i'), s = score(v), sel = $('preset'), nm = sel.value !== 'own' ? sel.options[sel.selectedIndex].text.split(' (')[0] : 'Own routine';
    log.push({ name: nm, v: v, s: s }); render(); drawGraph();
    $('feedback').textContent = nm + ': physical ' + s.phys + ', mental ' + s.ment + ', social ' + s.soc + '. ' + (s.all >= 75 ? 'Well balanced.' : 'Weakest: ' + s.weakest[0] + '. ' + TIPS[s.weakest[0]].replace(/<[^>]+>/g, ''));
  });
  $('clear').addEventListener('click', function () { log = []; render(); drawGraph(); });
  IDS.forEach(function (k) { $(k).addEventListener('input', update); $('i' + k).addEventListener('input', function () { $('preset').value = 'own'; outs('i'); }); });
  document.querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); }); document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; }); drawGraph(); }); });
  addEventListener('resize', drawGraph);
  update(); outs('i'); render();

  // ================= 3D =================
  var T, P, F = [], bars = [], icons = {}, cloud, sun, ball, phone, ring;
  Viewer3D({
    aria: '3D person whose posture, mood and friends change with physical, mental and social well-being',
    scene: function (TH, root) {
      T = TH; var M = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o || {})); };
      var floor = new T.Mesh(new T.CylinderGeometry(1.7, 1.7, 0.04, 48), M(0x2a4a72)); floor.position.y = -1.02; root.add(floor);
      P = Person3D(T, { shirt: 0xe0763a }); P.position.set(-0.15, -1, 0); root.add(P);
      [0x3fae6a, 0xa65fd0].forEach(function (c, i) { var f = Person3D(T, { shirt: c, scale: 0.88, hair: i ? 0x111111 : 0x5a3a1a, skin: i ? 0xc68a5c : 0xf0c8a0 }); root.add(f); F.push(f); });
      var cols = [0xdc143c, 0x1f74d6, 0x2fae5a];
      cols.forEach(function (c, i) {
        var g = new T.Group(); g.position.set(1.05 + i * 0.28, -1, -0.2); root.add(g);
        var base = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1.6, 20, 1, true), M(0xffffff, { transparent: true, opacity: 0.15, depthWrite: false, side: T.DoubleSide })); base.position.y = 0.8; g.add(base);
        var fill = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 1, 20), M(c, { emissive: c, emissiveIntensity: 0.25 })); g.add(fill); bars.push(fill);
        var top = new T.Mesh(i === 0 ? new T.SphereGeometry(0.1, 16, 12) : i === 1 ? new T.IcosahedronGeometry(0.1, 1) : new T.TorusGeometry(0.08, 0.03, 8, 20), M(c)); top.position.y = 1.75; g.add(top); icons[i] = top;
      });
      cloud = new T.Group(); [[-0.12, 0, 0.12], [0, 0.05, 0.15], [0.13, 0, 0.11]].forEach(function (p) { var s = new T.Mesh(new T.SphereGeometry(p[2], 16, 12), M(0x8d97a8)); s.position.set(p[0], p[1], 0); cloud.add(s); }); root.add(cloud);
      sun = new T.Mesh(new T.SphereGeometry(0.12, 20, 14), M(0xffd24a, { emissive: 0xffb000, emissiveIntensity: 0.6 })); root.add(sun);
      ball = new T.Mesh(new T.SphereGeometry(0.09, 20, 14), M(0xff7a2a)); root.add(ball);
      phone = new T.Mesh(new T.BoxGeometry(0.07, 0.13, 0.015), M(0x111111, { emissive: 0x2244aa, emissiveIntensity: 0.5 })); P.parts.aR.el.add(phone); phone.position.set(0, -0.36, 0.04);
      ring = new T.Mesh(new T.TorusGeometry(0.55, 0.01, 8, 48), M(0x2fae5a, { transparent: true, opacity: 0.5 })); ring.rotation.x = Math.PI / 2; root.add(ring);
    },
    frame: function (t) {
      var inv = !$('investigate').hidden, v = read(inv ? 'i' : ''), s = score(v), k = 0.08;
      [s.phys, s.ment, s.soc].forEach(function (x, i) { var b = bars[i], hh = Math.max(0.02, x / 100 * 1.6); b.scale.y += (hh - b.scale.y) * k; b.position.y = b.scale.y / 2; icons[i].position.y = 1.75 + 0.03 * Math.sin(t * 2 + i); icons[i].rotation.y = t; });
      var phys = s.phys / 100, ment = s.ment / 100, soc = s.soc / 100;
      var playing = v.play >= 30 && phys > 0.4, scr = v.screen >= 4;
      P.pose({ slump: Math.max(0, 0.7 - phys) * 1.3, smile: (ment - 0.5) * 2, armR: scr ? [-1.0, 0.25, -1.2] : playing ? [-0.4 - 0.4 * Math.abs(Math.sin(t * 3)), 0.1, -0.4] : null, armL: soc > 0.5 ? [0, 0.5, -0.2] : null });
      P.parts.face.color.setHSL(0.07, 0.5 - 0.2 * (1 - phys), 0.68 - 0.08 * (1 - phys));
      phone.visible = scr;
      ball.visible = playing; ball.position.set(-0.6, -0.9 + Math.abs(Math.sin(t * 3)) * 0.7, 0.3);
      // friends come close when social is high
      F.forEach(function (f, i) { var x = (i ? 1 : -1) * (0.45 + (1 - soc) * 1.4) - 0.15, op = soc > 0.15; f.visible = op; f.position.set(x, -1, -0.1 - (1 - soc) * 0.5); f.rotation.y = (i ? -1 : 1) * 0.5; f.pose({ smile: 0.6, armR: i ? [0, 0.6 * soc, -0.2] : null, armL: i ? null : [0, 0.6 * soc, -0.2] }); });
      ring.visible = soc > 0.6; ring.position.set(-0.15, -0.98, 0); ring.scale.setScalar(1 + 0.05 * Math.sin(t * 2));
      cloud.visible = ment < 0.55; cloud.position.set(-0.15 + 0.05 * Math.sin(t), 0.95, 0); sun.visible = ment >= 0.75; sun.position.set(-0.6, 1.0, -0.3); sun.rotation.y = t;
      var labels = [
        { text: 'Physical ' + s.phys, obj: icons[0], side: 'R', info: '<b>Physical health</b>: a fit, strong body — from sleep, active play and balanced food.' },
        { text: 'Mental ' + s.ment, obj: icons[1], side: 'R', info: '<b>Mental health</b>: feeling calm and able to cope — helped by sleep, less screen time and talking to people.' },
        { text: 'Social ' + s.soc, obj: icons[2], side: 'R', info: '<b>Social health</b>: good relationships with family, friends and others.' },
        { text: phys < 0.5 ? 'Tired, low energy' : 'Active and energetic', obj: P.parts.torso, side: 'L', info: 'Posture shows <b>physical</b> well-being in this model.' },
        { text: ment < 0.55 ? 'Worried / low mood' : 'Calm and happy', obj: P.parts.head, off: new T.Vector3(0, 0.2, 0), side: 'L', info: 'Face and the cloud or sun show <b>mental</b> well-being.' }
      ];
      if (scr) labels.push({ text: 'Long screen time', obj: phone, side: 'L', info: 'More than about 2 hours of screen time a day can cut sleep, play and time with people.' });
      if (soc > 0.15) labels.push({ text: 'Family & friends', obj: F[1].parts.head, side: 'R', info: 'Time with others builds <b>social</b> well-being.' });
      return { title: 'Health score ' + s.all + ' / 100 · sleep ' + v.sleep + ' h · play ' + v.play + ' min · screen ' + v.screen + ' h', size: 3.1, labels: labels };
    }
  });
})();
