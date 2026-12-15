(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BLOOD_L = 5;          // typical adult blood volume
  var O2_PER_L = 200;       // mL O2 carried per litre of oxygenated blood (by haemoglobin)
  var RED = '#c8102e', BLUE = '#2f5fb3', LYMPH = '#d9a400';

  function val() {
    var hr = +$('x').value, sv = +$('y').value;
    var co = hr * sv / 1000;                 // L/min
    var extraction = Math.min(0.75, 0.25 + Math.max(0, hr - 72) * 0.004); // tissues extract more O2 when active
    return {
      hr: hr, sv: sv, co: co,
      beat: 60 / hr,                          // s per cardiac cycle
      circ: BLOOD_L / co * 60,                // s to pump whole blood volume once
      o2: co * O2_PER_L * extraction,         // mL O2/min given to tissues
      focus: $('focus').value
    };
  }
  function stateOf(v) {
    if (v.hr < 60) return 'Slow (bradycardia / sleep)';
    if (v.hr <= 100 && v.co < 7) return 'At rest';
    if (v.hr <= 130) return 'Light exercise';
    return 'Vigorous exercise';
  }
  function f(x, d) { return Number(x.toFixed(d)).toString(); }

  function resize(c) {
    var r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(280, r.width), h = Math.max(280, r.height);
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    var g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    return { g: g, w: w, h: h };
  }

  // ---------- geometry of the double-circulation loop ----------
  function geom(w, h) {
    var cx = w / 2, cy = h * 0.52;
    var a = Math.min(w * 0.075, h * 0.09, 56), b = a * 0.85;
    var lungY = h * 0.2, bodyY = h * 0.86;
    var xPA = cx - 2.3 * a, xVC = cx - 3.4 * a, xPV = cx + 2.3 * a, xAo = cx + 3.4 * a;
    // one closed loop; t-ranges store which part is oxygenated
    var pts = [
      [cx - a, cy - b, 'RA'], [cx - a, cy + b, 'RV'], [xPA, cy + b], [xPA, lungY], [cx - 1.3 * a, lungY, 'lungIn'],
      [cx + 1.3 * a, lungY, 'lungOut'], [xPV, lungY], [xPV, cy - b], [cx + a, cy - b, 'LA'], [cx + a, cy + b, 'LV'],
      [xAo, cy + b], [xAo, bodyY], [cx + 1.3 * a, bodyY, 'bodyIn'], [cx - 1.3 * a, bodyY, 'bodyOut'], [xVC, bodyY], [xVC, cy - b], [cx - a, cy - b]
    ];
    var len = [0];
    for (var i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var tot = len[len.length - 1], mark = {};
    pts.forEach(function (p, i) { if (p[2]) mark[p[2]] = len[i] / tot; });
    var lymph = [[cx - 0.6 * a, bodyY + 0.55 * a], [cx - 2.85 * a, bodyY + 0.55 * a], [cx - 2.85 * a, cy + 1.6 * b], [xVC, cy + 1.6 * b]];
    return { cx: cx, cy: cy, a: a, b: b, lungY: lungY, bodyY: bodyY, pts: pts, len: len, tot: tot, mark: mark, lymph: lymph, xPA: xPA, xVC: xVC, xPV: xPV, xAo: xAo };
  }
  function at(G, s) {
    s = ((s % 1) + 1) % 1; var d = s * G.tot;
    for (var i = 1; i < G.len.length; i++) if (d <= G.len[i]) {
      var k = (d - G.len[i - 1]) / Math.max(1e-6, G.len[i] - G.len[i - 1]);
      return [G.pts[i - 1][0] + k * (G.pts[i][0] - G.pts[i - 1][0]), G.pts[i - 1][1] + k * (G.pts[i][1] - G.pts[i - 1][1])];
    }
    return G.pts[0];
  }
  function oxy(G, s) { // oxygenated between leaving lung capillaries and reaching body capillaries
    var m = G.mark, mid = (m.lungIn + m.lungOut) / 2, bmid = (m.bodyIn + m.bodyOut) / 2;
    return s >= mid && s < bmid;
  }

  // ---------- heart phase ----------
  function phase(p) { // p in [0,1) of cardiac cycle
    if (p < 0.15) return { name: 'Atria contract', atria: 1 - Math.sin(p / 0.15 * Math.PI) * 0.18, vent: 1 };
    if (p < 0.5) return { name: 'Ventricles contract (systole)', atria: 1, vent: 1 - Math.sin((p - 0.15) / 0.35 * Math.PI) * 0.22 };
    return { name: 'Heart relaxes (diastole)', atria: 1, vent: 1 };
  }

  var flowPos = 0, lymphPos = 0, cyc = 0, last = 0, N = 46, lastPhase = '';

  function text(g, s, x, y, col, size, align, bold) {
    g.font = (bold ? '700 ' : '600 ') + size + 'px system-ui'; g.textAlign = align || 'center';
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(s, x, y);
    g.fillStyle = col; g.fillText(s, x, y);
  }
  function arrowHead(g, x, y, ang, col, s) {
    g.fillStyle = col; g.beginPath(); g.moveTo(x, y);
    g.lineTo(x - s * Math.cos(ang - 0.5), y - s * Math.sin(ang - 0.5));
    g.lineTo(x - s * Math.cos(ang + 0.5), y - s * Math.sin(ang + 0.5)); g.fill();
  }

  function drawModel(v) {
    var o = resize($('model')), g = o.g, w = o.w, h = o.h, G = geom(w, h);
    var fs = Math.max(10, Math.min(13, w * 0.022)), ph = phase(cyc);
    g.clearRect(0, 0, w, h);
    var bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#eef3f9'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(19, w * 0.034)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('Double circulation in humans', 16, 28, w - 32);
    g.fillStyle = '#63758b'; g.font = '12px system-ui'; g.fillText('Diagram view: the heart’s right side is on your left', 16, 46, w - 32);

    var dim = function (part) { return v.focus === 'all' || v.focus === part ? 1 : 0.22; };
    // lungs and body capillary beds
    g.globalAlpha = dim('pulmonary');
    g.fillStyle = '#fde3e6'; g.beginPath(); g.ellipse(G.cx, G.lungY, 1.9 * G.a, 0.55 * G.a, 0, 0, Math.PI * 2); g.fill();
    text(g, 'Lungs: CO₂ out, O₂ in', G.cx, G.lungY - 0.7 * G.a, '#8a1022', fs, 'center', true);
    g.globalAlpha = dim('systemic');
    g.fillStyle = '#fbeee0'; g.beginPath(); g.ellipse(G.cx, G.bodyY, 1.9 * G.a, 0.45 * G.a, 0, 0, Math.PI * 2); g.fill();
    text(g, 'Body tissues: O₂ out, CO₂ in', G.cx, G.bodyY - 0.6 * G.a, '#7a4b10', fs, 'center', true);
    g.globalAlpha = 1;

    // vessels
    var P = G.pts, lw = Math.max(5, G.a * 0.16);
    for (var i = 1; i < P.length; i++) {
      var s0 = G.len[i - 1] / G.tot, s1 = G.len[i] / G.tot, sm = (s0 + s1) / 2;
      if (P[i - 1][2] === 'RA' || P[i - 1][2] === 'LA') continue; // inside heart
      var cap = P[i - 1][2] === 'lungIn' || P[i - 1][2] === 'bodyIn';
      var isPulm = sm < G.mark.LA, part = isPulm ? 'pulmonary' : 'systemic';
      g.globalAlpha = dim(part);
      g.strokeStyle = cap ? '#b06090' : (oxy(G, sm) ? RED : BLUE);
      g.lineWidth = cap ? 2 : lw; g.lineCap = 'round';
      if (cap) { for (var k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(P[i - 1][0], P[i - 1][1]); g.quadraticCurveTo((P[i - 1][0] + P[i][0]) / 2, P[i][1] + k * G.a * 0.12, P[i][0], P[i][1]); g.stroke(); } }
      else { g.beginPath(); g.moveTo(P[i - 1][0], P[i - 1][1]); g.lineTo(P[i][0], P[i][1]); g.stroke(); }
    }
    g.globalAlpha = 1;
    // lymph vessel
    g.globalAlpha = v.focus === 'all' || v.focus === 'lymph' ? 1 : 0.25;
    g.strokeStyle = LYMPH; g.lineWidth = 3; g.setLineDash([7, 5]); g.beginPath();
    G.lymph.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); g.setLineDash([]);
    var lp = G.lymph;
    for (var n = 0; n < 5; n++) {
      var q = (lymphPos + n / 5) % 1, segL = [], tl = 0;
      for (var j = 1; j < lp.length; j++) { segL.push(Math.hypot(lp[j][0] - lp[j - 1][0], lp[j][1] - lp[j - 1][1])); tl += segL[j - 1]; }
      var d = q * tl, jj = 0; while (jj < segL.length - 1 && d > segL[jj]) { d -= segL[jj]; jj++; }
      var kk = d / segL[jj], lx = lp[jj][0] + kk * (lp[jj + 1][0] - lp[jj][0]), ly = lp[jj][1] + kk * (lp[jj + 1][1] - lp[jj][1]);
      g.fillStyle = LYMPH; g.beginPath(); g.arc(lx, ly, 3.2, 0, Math.PI * 2); g.fill();
    }
    text(g, 'Lymph vessel', G.cx - 1.7 * G.a, G.bodyY + 0.55 * G.a + fs + 4, '#8a6a00', fs, 'center', true);
    g.globalAlpha = 1;

    // heart chambers
    var ch = [['RA', -1, -1, ph.atria, BLUE, 'Right atrium'], ['RV', -1, 1, ph.vent, BLUE, 'Right ventricle'], ['LA', 1, -1, ph.atria, RED, 'Left atrium'], ['LV', 1, 1, ph.vent, RED, 'Left ventricle']];
    g.fillStyle = '#f6d5d9'; g.beginPath(); g.ellipse(G.cx, G.cy, 2.1 * G.a, 2.05 * G.b, 0, 0, Math.PI * 2); g.fill();
    ch.forEach(function (c) {
      var x = G.cx + c[1] * G.a, y = G.cy + c[2] * G.b, isV = c[2] > 0;
      var rx = G.a * (isV ? 0.82 : 0.72) * c[3], ry = G.b * (isV ? 0.95 : 0.72) * c[3];
      g.globalAlpha = (v.focus === 'pulmonary' && c[1] > 0 && c[2] > 0) || (v.focus === 'systemic' && c[1] < 0 && c[2] > 0) ? 0.45 : 1;
      g.fillStyle = c[4]; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
      g.fillStyle = '#fff'; g.font = '800 ' + Math.max(10, fs) + 'px system-ui'; g.textAlign = 'center'; g.fillText(c[0], x, y + 4);
    });
    // septum
    g.strokeStyle = '#7a1020'; g.lineWidth = 4; g.beginPath(); g.moveTo(G.cx, G.cy - 1.8 * G.b); g.lineTo(G.cx, G.cy + 1.9 * G.b); g.stroke();
    // valves (open when blood moves atria→ventricles: atria contract or diastole)
    var avOpen = cyc < 0.15 || cyc >= 0.5;
    [-1, 1].forEach(function (sd) {
      var x = G.cx + sd * G.a, y = G.cy; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath();
      if (avOpen) { g.moveTo(x - G.a * 0.35, y - 4); g.lineTo(x - G.a * 0.28, y + 8); g.moveTo(x + G.a * 0.35, y - 4); g.lineTo(x + G.a * 0.28, y + 8); }
      else { g.moveTo(x - G.a * 0.35, y); g.lineTo(x + G.a * 0.35, y); }
      g.stroke();
    });

    // particles (blood cells)
    for (var m = 0; m < N; m++) {
      var s = (flowPos + m / N) % 1, p = at(G, s), sm2 = s;
      var pulm = sm2 < G.mark.LA;
      g.globalAlpha = dim(pulm ? 'pulmonary' : 'systemic') === 1 ? 1 : 0.2;
      g.fillStyle = oxy(G, s) ? '#ff5468' : '#7fa4ef'; g.strokeStyle = '#fff'; g.lineWidth = 1;
      g.beginPath(); g.arc(p[0], p[1], 3.6, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    g.globalAlpha = 1;

    // direction arrows and vessel labels
    var la = [
      [G.xPA, (G.cy + G.lungY) / 2, -Math.PI / 2, BLUE, w < 480 ? 'Pulm. artery' : 'Pulmonary artery', 'right'],
      [G.xPV, (G.cy + G.lungY) / 2, Math.PI / 2, RED, w < 480 ? 'Pulm. vein' : 'Pulmonary vein', 'left'],
      [G.xAo, (G.cy + G.bodyY) / 2, Math.PI / 2, RED, w < 480 ? 'Aorta' : 'Aorta (artery)', 'left'],
      [G.xVC, (G.cy + G.bodyY) / 2 - G.a * 0.4, -Math.PI / 2, BLUE, w < 480 ? 'Vena cava' : 'Vena cava (vein)', 'right']
    ];
    la.forEach(function (l) {
      arrowHead(g, l[0] + 8 * Math.cos(l[2]), l[1] + 8 * Math.sin(l[2]), l[2], l[3], 11);
      var off = l[5] === 'right' ? -10 : 10;
      text(g, l[4], l[0] + off, l[1] + 4, l[3], fs, l[5], true);
    });
    text(g, 'Right side: deoxygenated', G.cx - G.a, G.cy + 2.45 * G.b, BLUE, fs - 1, 'center', false);
    text(g, 'Left side: oxygenated', G.cx + G.a, G.cy + 2.45 * G.b, RED, fs - 1, 'center', false);
    if (w > 520) {
      text(g, 'Septum', G.cx, G.cy - 2.15 * G.b, '#7a1020', fs - 1, 'center', false);
      text(g, avOpen ? 'Valves open' : 'Valves shut (no backflow)', G.cx, G.cy + 4, '#002147', fs - 1, 'center', true);
    }
    // beat indicator
    var beat = cyc >= 0.15 && cyc < 0.5;
    g.fillStyle = beat ? '#dc143c' : '#c9d3df'; g.beginPath(); g.arc(w - 22, 24, beat ? 8 : 6, 0, Math.PI * 2); g.fill();
    return ph;
  }

  function drawInvestigation() {
    var o = resize($('investigation')), g = o.g, w = o.w, h = o.h, v = val();
    g.clearRect(0, 0, w, h); var bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#eef3f9'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(18, w * 0.033)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('Cardiac output vs heart rate', 16, 28, w - 32);
    var L = 58, R = w - 22, T = 60, B = h - 52, xmax = 180, xmin = 40, ymax = 22;
    var X = function (hr) { return L + (hr - xmin) / (xmax - xmin) * (R - L); }, Y = function (co) { return B - co / ymax * (B - T); };
    g.strokeStyle = '#dce4ee'; g.lineWidth = 1; g.fillStyle = '#63758b'; g.font = '11px system-ui';
    for (var c = 0; c <= ymax; c += 4) { g.beginPath(); g.moveTo(L, Y(c)); g.lineTo(R, Y(c)); g.stroke(); g.textAlign = 'right'; g.fillText(c, L - 6, Y(c) + 4); }
    for (var r = 40; r <= 180; r += 20) { g.textAlign = 'center'; g.fillText(r, X(r), B + 16); }
    g.fillStyle = '#182c46'; g.font = '600 12px system-ui'; g.textAlign = 'center'; g.fillText('Heart rate (beats/min)', (L + R) / 2, B + 36);
    g.save(); g.translate(16, (T + B) / 2); g.rotate(-Math.PI / 2); g.fillText('Cardiac output (L/min)', 0, 0); g.restore();
    // proportional line for current SV
    g.strokeStyle = '#1f74d6'; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath(); g.moveTo(X(xmin), Y(xmin * v.sv / 1000)); g.lineTo(X(xmax), Y(xmax * v.sv / 1000)); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#1f74d6'; g.textAlign = 'left'; g.font = '11px system-ui'; g.fillText('SV = ' + v.sv + ' mL', X(xmin) + 6, Y(xmin * v.sv / 1000) - 8);
    // rest band
    g.fillStyle = 'rgba(19,135,91,.10)'; g.fillRect(L, Y(6), R - L, Y(4) - Y(6)); g.fillStyle = '#13875b'; g.textAlign = 'right'; g.fillText('typical resting output ≈ 5 L/min', R - 4, Y(6) - 4);
    trials.forEach(function (tr, i) {
      g.fillStyle = '#dc143c'; g.beginPath(); g.arc(X(tr.hr), Y(tr.co), 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#002147'; g.textAlign = 'center'; g.font = '700 11px system-ui'; g.fillText(String(i + 1), X(tr.hr), Y(tr.co) - 10);
    });
    g.strokeStyle = '#002147'; g.lineWidth = 2; g.beginPath(); g.arc(X(v.hr), Y(v.co), 8, 0, Math.PI * 2); g.stroke();
  }

  function update() {
    var v = val();
    $('xout').textContent = v.hr + ' beats/min'; $('yout').textContent = v.sv + ' mL';
    $('ix').value = v.hr; $('iy').value = v.sv; $('ixout').textContent = v.hr + ' beats/min'; $('iyout').textContent = v.sv + ' mL';
    $('r1').textContent = f(v.co, 2) + ' L/min';
    $('r2').textContent = f(v.beat, 2) + ' s';
    $('r3').textContent = f(v.circ, 0) + ' s';
    $('r4').textContent = f(v.o2, 0) + ' mL/min';
    $('state').textContent = stateOf(v);
    $('equation').textContent = 'Cardiac output = ' + v.hr + ' × ' + v.sv + ' mL = ' + f(v.co, 2) + ' L/min';
    $('caption').textContent = 'Blood passes through the heart twice per round: ' + f(v.co, 1) + ' L/min each side';
    var ins = {
      all: 'Each side of the heart pumps <strong>' + f(v.co, 1) + ' L every minute</strong>. Blood goes through the heart <strong>twice</strong> per circuit (double circulation): the right side sends deoxygenated blood to the lungs, the left side sends oxygenated blood to the body. The septum keeps the two kinds of blood apart, giving birds and mammals the efficient oxygen supply their high energy needs (warm body temperature) demand.',
      pulmonary: 'Right ventricle → <strong>pulmonary artery</strong> → lung capillaries, where CO₂ diffuses out and O₂ diffuses in → <strong>pulmonary vein</strong> → left atrium. This is the one artery that carries deoxygenated blood and the one vein that carries oxygenated blood.',
      systemic: 'Left ventricle → <strong>aorta</strong> → arteries → capillaries in tissues, where O₂ and food pass to cells and CO₂ is picked up → veins → <strong>vena cava</strong> → right atrium. The left ventricle has the thickest wall because it pumps blood all round the body.',
      lymph: 'Some plasma, proteins and blood cells leak through capillary pores into tissue spaces as tissue fluid. <strong>Lymph</strong> collects this fluid and drains it into veins, returning it to the blood. Lymph also carries digested fat from the intestine and contains lymphocytes that fight infection.'
    }[v.focus];
    var extra = v.hr > 100 ? ' At ' + v.hr + ' beats/min muscles need more O₂ and glucose, so the heart beats faster and delivers about ' + f(v.o2, 0) + ' mL O₂ per minute.' :
      v.hr < 60 ? ' A slow heart rate means a longer filling time per beat but less blood pumped each minute.' :
      ' Valves between atria and ventricles shut when ventricles contract, so blood cannot flow backwards.';
    $('insight').innerHTML = ins + extra;
    if (reduce) { drawModel(v); }
    drawInvestigation();
  }

  // animation
  function frame(ts) {
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    var v = val();
    cyc = (cyc + dt / v.beat) % 1;
    var surge = cyc >= 0.15 && cyc < 0.5 ? 1.8 : 0.6;               // blood surges in systole
    flowPos = (flowPos + dt * v.co / BLOOD_L * 0.9 * surge) % 1;     // scaled: 5 L/min -> about 1 loop per 1.1 s
    lymphPos = (lymphPos + dt * 0.06) % 1;                           // lymph flows slowly
    if (!$('explore').hidden) {
      var ph = drawModel(v);
      if (ph.name !== lastPhase) { lastPhase = ph.name; $('phase').textContent = ph.name; }
    }
    requestAnimationFrame(frame);
  }

  // controls
  ['x', 'y', 'focus'].forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  $('ix').addEventListener('input', function () { $('x').value = this.value; update(); });
  $('iy').addEventListener('input', function () { $('y').value = this.value; update(); });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      update(); if (reduce) drawModel(val());
    });
  });

  var trials = [];
  function render() {
    var body = $('trials'); body.textContent = '';
    if (!trials.length) { var td = body.insertRow().insertCell(); td.colSpan = 6; td.textContent = 'No readings yet'; return; }
    trials.slice(-8).forEach(function (t, i) {
      var tr = body.insertRow();
      [i + 1, t.hr, t.sv, f(t.co, 2), f(t.circ, 0), f(t.o2, 0)].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    var v = val(); trials.push(v); if (trials.length > 8) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked'), msg = 'Trial recorded: ' + f(v.co, 2) + ' L/min.';
    var a = trials.filter(function (t) { return t.hr === 60; }).pop(), c = trials.filter(function (t) { return t.hr === 120 && a && t.sv === a.sv; }).pop();
    if (a && c) {
      var ratio = c.co / a.co;
      msg = 'At 60 → 120 beats/min, output went from ' + f(a.co, 2) + ' to ' + f(c.co, 2) + ' L/min (×' + f(ratio, 1) + '). ' +
        (pick ? (pick.value === 'double' ? 'Your prediction was correct: output is directly proportional to heart rate.' : 'Check your prediction: doubling the rate doubles the output.') : 'Now choose a prediction to compare.');
    } else if (!pick) msg += ' Choose a prediction too.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });

  window.addEventListener('resize', function () { update(); if (reduce) drawModel(val()); });
  update();
  if (reduce) { cyc = 0.3; flowPos = 0; $('phase').textContent = 'Animation paused (reduced motion)'; drawModel(val()); }
  else requestAnimationFrame(frame);
})();
