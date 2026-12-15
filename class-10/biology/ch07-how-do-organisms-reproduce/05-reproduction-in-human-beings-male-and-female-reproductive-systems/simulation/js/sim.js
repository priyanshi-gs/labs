(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SEMEN_ML = 3;            // typical volume of one ejaculate
  var REACH = 2e-6;            // fraction of sperm that reach the oviduct (a few hundred of ~200 million)
  var NORMAL = 15;             // million/mL: lower limit of normal sperm count
  var OVU = 14;                // ovulation day in a 28-day cycle

  function lining(d, fert) {   // thickness of uterine lining (endometrium) in mm
    if (d <= 5) return 4 - (d - 1) * 0.75;               // shed during menstruation: 4 -> 1 mm
    if (d <= OVU) return 1 + (d - 5) / 9 * 7;            // rebuilt: 1 -> 8 mm
    return Math.min(10, 8 + (d - OVU) / 7 * 2);          // thick, spongy, blood-rich (also if fertilised)
  }
  function val() {
    var d = +$('x').value, c = +$('y').value, s = +$('z').value;
    var total = c * SEMEN_ML;                            // million sperm released
    var reach = Math.round(total * 1e6 * REACH);         // sperm reaching oviduct
    var timed = s >= OVU - 3 && s <= OVU + 1;            // sperm live ~3 days, egg ~1 day
    var enough = c >= NORMAL && reach > 0;
    var fertile = s > 0 && timed && enough;
    var fert = fertile && d > OVU;                       // fertilisation happens in the oviduct after ovulation
    var egg;
    if (d < OVU) egg = 'Maturing in ovary';
    else if (d === OVU) egg = 'Released (ovulation)';
    else if (fert) egg = d < 21 ? 'Embryo moving down oviduct' : 'Embryo implanted in uterus';
    else egg = d === OVU + 1 ? 'Unfertilised egg in oviduct' : 'Egg has died';
    var phaseName = d <= 5 ? 'Menstruation' : d < OVU ? 'Lining rebuilding' : d === OVU ? 'Ovulation' : fert ? 'Pregnancy begins' : 'Lining ready, waiting';
    var next = fert ? 'No menstruation; placenta forms' : d >= OVU + 1 ? 'Lining shed as menstruation (day 1)' : d <= 5 ? 'Lining rebuilds' : 'Ovulation on day 14';
    return { d: d, c: c, s: s, total: total, reach: reach, timed: timed, enough: enough, fertile: fertile, fert: fert,
      L: lining(d, fert), egg: egg, phase: phaseName, next: next, focus: $('focus').value };
  }
  window.__reproVal = val;   // read by the 3D view (repro3d.js)
  function f(x, d) { return Number(x.toFixed(d)).toString(); }

  function resize(c) {
    var r = c.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    var d = Math.min(window.devicePixelRatio || 1, 2), w = r.width, h = r.height;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    var g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    return { g: g, w: w, h: h };
  }
  function text(g, s, x, y, col, size, align, bold) {
    g.font = (bold ? '700 ' : '600 ') + size + 'px system-ui'; g.textAlign = align || 'center';
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.92)'; g.strokeText(s, x, y);
    g.fillStyle = col; g.fillText(s, x, y);
  }
  function polyAt(pts, t) {
    var len = [0];
    for (var i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var d = Math.max(0, Math.min(1, t)) * len[len.length - 1];
    for (i = 1; i < pts.length; i++) if (d <= len[i]) {
      var k = (d - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]);
      return [pts[i - 1][0] + k * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + k * (pts[i][1] - pts[i - 1][1])];
    }
    return pts[pts.length - 1];
  }
  function line(g, pts, col, w) {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
  }
  function sperm(g, x, y, ang, sz) {
    g.fillStyle = '#1f74d6'; g.beginPath(); g.ellipse(x, y, sz, sz * 0.65, ang, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#1f74d6'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - Math.cos(ang) * sz, y - Math.sin(ang) * sz);
    g.lineTo(x - Math.cos(ang) * sz * 3.2, y - Math.sin(ang) * sz * 3.2 + Math.sin(t * 20 + x) * sz * 0.6); g.stroke();
  }

  var t = 0, last = 0, playing = false, playAcc = 0;

  function drawMale(g, mx, my, s, fs, v, alpha) {
    g.globalAlpha = alpha;
    text(g, 'Male', mx, my - 0.62 * s, '#002147', fs + 2, 'center', true);
    // bladder
    g.fillStyle = '#fff4c9'; g.strokeStyle = '#c9a227'; g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(mx, my - 0.25 * s, 0.2 * s, 0.17 * s, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    text(g, 'Bladder', mx, my - 0.22 * s, '#7a5a00', fs - 1);
    // urethra through penis
    var ure = [[mx, my - 0.08 * s], [mx, my + 0.15 * s], [mx - 0.12 * s, my + 0.32 * s], [mx - 0.45 * s, my + 0.38 * s]];
    g.fillStyle = '#f4d3c4'; g.beginPath(); g.moveTo(mx - 0.06 * s, my + 0.22 * s); g.lineTo(mx - 0.48 * s, my + 0.31 * s);
    g.lineTo(mx - 0.48 * s, my + 0.45 * s); g.lineTo(mx - 0.06 * s, my + 0.42 * s); g.closePath(); g.fill();
    line(g, ure, '#c8a000', 3.5);
    text(g, 'Penis', mx - 0.3 * s, my + 0.56 * s, '#7a4b30', fs);
    text(g, 'Urethra', mx - 0.3 * s, my + 0.28 * s, '#7a5a00', fs - 1);
    // scrotum + testis
    g.fillStyle = '#f4d3c4'; g.beginPath(); g.ellipse(mx + 0.05 * s, my + 0.62 * s, 0.2 * s, 0.17 * s, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e2909a'; g.beginPath(); g.ellipse(mx + 0.05 * s, my + 0.62 * s, 0.12 * s, 0.09 * s, 0, 0, Math.PI * 2); g.fill();
    text(g, 'Testis (in scrotum)', mx + 0.05 * s, my + 0.86 * s, '#8a1022', fs, 'center', true);
    // vas deferens loop over bladder to urethra
    var vas = [[mx + 0.1 * s, my + 0.56 * s], [mx + 0.3 * s, my + 0.4 * s], [mx + 0.32 * s, my - 0.2 * s], [mx + 0.2 * s, my - 0.42 * s],
      [mx + 0.05 * s, my - 0.42 * s], [mx + 0.12 * s, my - 0.08 * s], [mx + 0.05 * s, my + 0.05 * s], [mx, my + 0.08 * s]];
    line(g, vas, '#1f74d6', 2.5);
    text(g, 'Vas deferens', mx + 0.36 * s, my + 0.2 * s, '#164f94', fs - 1, 'left');
    // glands
    g.fillStyle = '#b7d7a8'; g.beginPath(); g.ellipse(mx + 0.2 * s, my - 0.02 * s, 0.06 * s, 0.035 * s, 0.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#9cc58a'; g.beginPath(); g.arc(mx, my + 0.08 * s, 0.055 * s, 0, Math.PI * 2); g.fill();
    text(g, 'Seminal vesicle', mx + 0.27 * s, my - 0.05 * s, '#2d6b1c', fs - 2, 'left');
    text(g, 'Prostate', mx + 0.09 * s, my + 0.14 * s, '#2d6b1c', fs - 2, 'left');
    // sperm travelling
    var path = vas.concat(ure.slice(1)), n = v.c === 0 ? 0 : Math.max(2, Math.round(v.c / 12));
    for (var i = 0; i < n; i++) {
      var p = ((reduce ? 0.5 : t * 0.08) + i / n) % 1, a = polyAt(path, p), b = polyAt(path, Math.min(1, p + 0.01));
      sperm(g, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), Math.max(2, s * 0.012));
    }
    g.globalAlpha = 1;
  }

  function drawFemale(g, fx, fy, s, fs, v, alpha) {
    g.globalAlpha = alpha;
    text(g, 'Female', fx, fy - 0.62 * s, '#002147', fs + 2, 'center', true);
    var L = v.L, lin = 0.012 * s * L;   // lining drawn in proportion to its thickness
    // uterus outline
    g.fillStyle = '#f6c6cf'; g.beginPath();
    g.moveTo(fx - 0.3 * s, fy - 0.3 * s); g.lineTo(fx + 0.3 * s, fy - 0.3 * s);
    g.quadraticCurveTo(fx + 0.3 * s, fy + 0.1 * s, fx + 0.09 * s, fy + 0.25 * s); g.lineTo(fx - 0.09 * s, fy + 0.25 * s);
    g.quadraticCurveTo(fx - 0.3 * s, fy + 0.1 * s, fx - 0.3 * s, fy - 0.3 * s); g.fill();
    // lining (endometrium)
    g.fillStyle = v.d <= 5 ? '#b5122e' : '#d64a68';
    g.beginPath(); g.moveTo(fx - 0.24 * s, fy - 0.24 * s); g.lineTo(fx + 0.24 * s, fy - 0.24 * s);
    g.quadraticCurveTo(fx + 0.22 * s, fy + 0.06 * s, fx + 0.05 * s, fy + 0.2 * s); g.lineTo(fx - 0.05 * s, fy + 0.2 * s);
    g.quadraticCurveTo(fx - 0.22 * s, fy + 0.06 * s, fx - 0.24 * s, fy - 0.24 * s); g.fill();
    // cavity shrinks as lining thickens
    var cw = Math.max(0.02 * s, 0.22 * s - lin);
    g.fillStyle = '#fff3f5'; g.beginPath(); g.moveTo(fx - cw, fy - 0.24 * s + lin * 0.6); g.lineTo(fx + cw, fy - 0.24 * s + lin * 0.6);
    g.lineTo(fx + 0.03 * s, fy + 0.18 * s); g.lineTo(fx - 0.03 * s, fy + 0.18 * s); g.closePath(); g.fill();
    text(g, 'Uterus', fx, fy - 0.05 * s, '#8a1022', fs, 'center', true);
    text(g, 'lining ' + f(L, 1) + ' mm', fx, fy + 0.07 * s, '#8a1022', fs - 1);
    // cervix + vagina
    g.fillStyle = '#f6c6cf'; g.fillRect(fx - 0.09 * s, fy + 0.25 * s, 0.18 * s, 0.45 * s);
    g.fillStyle = '#fff3f5'; g.fillRect(fx - 0.035 * s, fy + 0.25 * s, 0.07 * s, 0.45 * s);
    text(g, 'Cervix', fx + 0.12 * s, fy + 0.3 * s, '#8a1022', fs - 1, 'left');
    text(g, 'Vagina', fx + 0.12 * s, fy + 0.55 * s, '#8a1022', fs - 1, 'left');
    // menstrual flow
    if (v.d <= 5) {
      g.fillStyle = '#b5122e';
      for (var k = 0; k < 4; k++) { var yy = fy + 0.27 * s + ((reduce ? k * 0.25 : t * 0.3 + k * 0.25) % 1) * 0.4 * s; g.beginPath(); g.arc(fx, yy, 0.012 * s, 0, Math.PI * 2); g.fill(); }
      text(g, 'Menstrual flow', fx - 0.12 * s, fy + 0.62 * s, '#b5122e', fs - 1, 'right', true);
    }
    // oviducts and ovaries (both sides)
    var right = [[fx + 0.3 * s, fy - 0.27 * s], [fx + 0.55 * s, fy - 0.42 * s], [fx + 0.75 * s, fy - 0.38 * s], [fx + 0.78 * s, fy - 0.18 * s]];
    var left = right.map(function (p) { return [2 * fx - p[0], p[1]]; });
    line(g, right, '#e58aa0', 0.035 * s); line(g, left, '#e58aa0', 0.035 * s);
    [1, -1].forEach(function (sg) {
      g.fillStyle = '#f2a65a'; g.beginPath(); g.ellipse(fx + sg * 0.58 * s, fy - 0.08 * s, 0.1 * s, 0.065 * s, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff2d6'; g.beginPath(); g.arc(fx + sg * 0.6 * s, fy - 0.08 * s, 0.02 * s * (v.d < OVU ? 0.6 + v.d / OVU : v.d === OVU ? 1.6 : 0.6), 0, Math.PI * 2); g.fill();
    });
    text(g, 'Ovary', fx + 0.58 * s, fy + 0.05 * s, '#9a5a12', fs, 'center', true);
    text(g, 'Oviduct (fallopian tube)', fx + 0.52 * s, fy - 0.48 * s, '#8a1022', fs - 1);
    // egg / embryo path: ovary -> oviduct -> uterus wall
    var epath = [[fx + 0.6 * s, fy - 0.08 * s]].concat(right.slice().reverse()).concat([[fx + 0.1 * s, fy - 0.15 * s]]);
    var pos = null;
    if (v.d === OVU) pos = 0.12;
    else if (v.d > OVU && (v.fert || v.d === OVU + 1)) pos = v.fert ? Math.min(1, 0.3 + (v.d - OVU - 1) / 6 * 0.7) : 0.3;
    if (pos !== null) {
      var e = polyAt(epath, pos), r = 0.03 * s;
      g.fillStyle = v.fert ? '#13875b' : '#ffd957'; g.strokeStyle = '#7a5a00'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(e[0], e[1], r, 0, Math.PI * 2); g.fill(); g.stroke();
      if (v.fert) { g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(e[0] - r, e[1]); g.lineTo(e[0] + r, e[1]); g.moveTo(e[0], e[1] - r); g.lineTo(e[0], e[1] + r); g.stroke(); }
      text(g, v.fert ? (v.d >= 21 ? 'Embryo implanted' : 'Zygote → embryo') : 'Egg', e[0] + r + 4, e[1] - r - 2, v.fert ? '#0d5e3f' : '#7a5a00', fs - 1, 'left', true);
    }
    // sperm in female tract around the day they were deposited
    if (v.s > 0 && v.c > 0 && v.d >= v.s && v.d <= v.s + 2 && !(v.fert && v.d > OVU + 1)) {
      var spath = [[fx, fy + 0.7 * s], [fx, fy + 0.25 * s], [fx + 0.2 * s, fy - 0.2 * s]].concat(right.slice(1));
      var n = Math.max(2, Math.min(10, Math.round(Math.log10(v.reach + 1) * 3)));
      for (var i = 0; i < n; i++) {
        var p = ((reduce ? 0.3 : t * 0.12) + i / n) % 1 * (v.enough ? 1 : 0.6), a = polyAt(spath, p), b = polyAt(spath, Math.min(1, p + 0.01));
        sperm(g, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), Math.max(2, s * 0.012));
      }
    }
    g.globalAlpha = 1;
  }

  function drawModel(v) {
    var o = resize($('model')); if (!o) return;
    var g = o.g, w = o.w, h = o.h;
    g.clearRect(0, 0, w, h);
    var bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#eef3f9'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(19, w * 0.034)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('Human reproductive systems', 16, 28, w - 32);
    g.fillStyle = '#63758b'; g.font = '12px system-ui'; g.fillText('Schematic, not to scale · Day ' + v.d + ' of 28', 16, 46, w - 32);
    var fs = Math.max(9, Math.min(12, w * 0.02));
    var stack = w < 560, s;
    if (v.focus === 'both') {
      if (stack) { s = Math.min(w * 0.55, (h - 70) * 0.3); drawMale(g, w * 0.5, 70 + 0.7 * s, s, fs, v, 1); drawFemale(g, w * 0.5, 70 + 2.25 * s, s, fs, v, 1); }
      else { s = Math.min(w * 0.26, (h - 70) / 1.65); drawMale(g, w * 0.25, 70 + 0.68 * s, s, fs, v, 1); drawFemale(g, w * 0.68, 70 + 0.68 * s, s, fs, v, 1); }
    } else {
      s = Math.min(w * 0.55, (h - 70) / 1.65);
      if (v.focus === 'male') drawMale(g, w * 0.48, 70 + 0.68 * s, s, fs, v, 1); else drawFemale(g, w * 0.5, 70 + 0.68 * s, s, fs, v, 1);
    }
    // cycle strip
    var L0 = 16, R0 = w - 16, Y0 = h - 22, cw = (R0 - L0) / 28;
    for (var d = 1; d <= 28; d++) {
      g.fillStyle = d <= 5 ? '#e7a0ad' : d === OVU ? '#ffd957' : d < OVU ? '#f6d9df' : '#f3c1cc';
      g.fillRect(L0 + (d - 1) * cw + 1, Y0, cw - 2, 10);
    }
    g.strokeStyle = '#002147'; g.lineWidth = 2; g.strokeRect(L0 + (v.d - 1) * cw, Y0 - 2, cw, 14);
    g.fillStyle = '#63758b'; g.font = '10px system-ui'; g.textAlign = 'left'; g.fillText('Day 1', L0, Y0 - 4); g.textAlign = 'right'; g.fillText('Day 28', R0, Y0 - 4);
    g.textAlign = 'center'; g.fillText('ovulation', L0 + (OVU - 0.5) * cw, Y0 - 4);
  }

  function drawInvestigation() {
    var o = resize($('investigation')); if (!o) return;
    var g = o.g, w = o.w, h = o.h, v = val();
    g.clearRect(0, 0, w, h); var bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#eef3f9'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(18, w * 0.033)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('Uterine lining through the cycle', 16, 28, w - 32);
    var Lx = 52, R = w - 22, T = 60, B = h - 52, ymax = 12;
    var X = function (d) { return Lx + (d - 1) / 27 * (R - Lx); }, Y = function (mm) { return B - mm / ymax * (B - T); };
    g.fillStyle = 'rgba(181,18,46,.08)'; g.fillRect(X(1), T, X(5) - X(1), B - T);
    g.fillStyle = 'rgba(255,194,14,.2)'; g.fillRect(X(13.6), T, X(14.4) - X(13.6), B - T);
    g.strokeStyle = '#dce4ee'; g.lineWidth = 1; g.fillStyle = '#63758b'; g.font = '11px system-ui';
    for (var c = 0; c <= ymax; c += 2) { g.beginPath(); g.moveTo(Lx, Y(c)); g.lineTo(R, Y(c)); g.stroke(); g.textAlign = 'right'; g.fillText(c, Lx - 6, Y(c) + 4); }
    for (var d = 1; d <= 28; d += 3) { g.textAlign = 'center'; g.fillText(d, X(d), B + 16); }
    g.fillStyle = '#182c46'; g.font = '600 12px system-ui'; g.fillText('Day of cycle', (Lx + R) / 2, B + 36);
    g.save(); g.translate(14, (T + B) / 2); g.rotate(-Math.PI / 2); g.fillText('Lining (mm)', 0, 0); g.restore();
    g.fillStyle = '#b5122e'; g.textAlign = 'left'; g.font = '11px system-ui'; g.fillText('menstruation', X(1) + 3, T + 12);
    g.fillStyle = '#7a5a00'; g.fillText('ovulation', X(14) + 4, T + 12);
    g.strokeStyle = '#d64a68'; g.lineWidth = 2.5; g.beginPath();
    for (d = 1; d <= 28; d++) { var yv = Y(lining(d)); if (d === 1) g.moveTo(X(d), yv); else g.lineTo(X(d), yv); } g.stroke();
    // what follows day 28
    g.setLineDash([6, 5]); g.lineWidth = 2;
    g.strokeStyle = '#13875b'; g.beginPath(); g.moveTo(X(28), Y(10)); g.lineTo(R, Y(10)); g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#13875b'; g.textAlign = 'right'; g.fillText('fertilised: stays thick', X(27), Y(10) - 8);
    g.fillStyle = '#b5122e'; g.fillText('not fertilised: shed → day 1', X(27), Y(10) + 18);
    trials.forEach(function (tr, i) {
      g.fillStyle = tr.fert ? '#13875b' : '#dc143c'; g.beginPath(); g.arc(X(tr.d), Y(tr.L), 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#002147'; g.textAlign = 'center'; g.font = '700 11px system-ui'; g.fillText(String(i + 1), X(tr.d), Y(tr.L) - 10);
    });
    g.strokeStyle = '#002147'; g.lineWidth = 2; g.beginPath(); g.arc(X(v.d), Y(v.L), 8, 0, Math.PI * 2); g.stroke();
  }

  function update() {
    var v = val();
    $('xout').textContent = 'Day ' + v.d; $('yout').textContent = v.c + ' million/mL'; $('zout').textContent = v.s ? 'Day ' + v.s : 'None';
    $('ix').value = v.d; $('iy').value = v.c; $('iz').value = v.s;
    $('ixout').textContent = 'Day ' + v.d; $('iyout').textContent = v.c + ' million/mL'; $('izout').textContent = v.s ? 'Day ' + v.s : 'None';
    $('r1').textContent = f(v.total, 0) + ' million';
    $('r2').textContent = '≈ ' + v.reach;
    $('r3').textContent = f(v.L, 1) + ' mm';
    $('r4').textContent = v.egg;
    $('r5').textContent = v.fert ? 'Yes (in oviduct)' : v.d <= OVU && v.fertile ? 'Possible after ovulation' : v.s === 0 ? 'No sperm' : !v.enough ? 'No: too few sperm' : !v.timed ? 'No: wrong timing' : 'No';
    $('state').textContent = v.phase;
    $('equation').textContent = 'Sperm released = ' + v.c + ' million/mL × ' + SEMEN_ML + ' mL = ' + f(v.total, 0) + ' million; ≈ ' + v.reach + ' reach the oviduct';
    $('caption').textContent = 'Day ' + v.d + ': ' + v.phase + ' · ' + v.next;
    var ins;
    if (v.focus === 'male') ins = 'Sperm form in the <strong>testes</strong>, which lie outside the body in the scrotum because sperm need a temperature lower than body temperature. Testes also make the hormone <strong>testosterone</strong>. Sperm travel through the <strong>vas deferens</strong>, which joins a tube from the bladder to form the <strong>urethra</strong>; the seminal vesicles and prostate add fluid that nourishes sperm and helps them swim.';
    else if (v.d <= 5) ins = 'The egg of the last cycle was not fertilised, so the thick, blood-rich lining is not needed. It <strong>breaks down and leaves through the vagina as blood and mucus</strong> — menstruation, lasting about 2–8 days.';
    else if (v.d < OVU) ins = 'An egg matures in one ovary while the <strong>uterine lining thickens</strong> again (now ' + f(v.L, 1) + ' mm), ready to nourish an embryo if fertilisation happens.';
    else if (v.d === OVU) ins = '<strong>Ovulation:</strong> one ovary releases one egg each month. It is carried into the thin <strong>oviduct (fallopian tube)</strong>, where it can meet sperm.';
    else if (v.fert) ins = 'A sperm met the egg in the oviduct: <strong>fertilisation</strong> forms a zygote, which divides into an embryo and ' + (v.d >= 21 ? '<strong>implants in the thick uterine lining</strong>. A placenta will form to supply glucose and oxygen from the mother’s blood and remove wastes; menstruation stops.' : 'moves down to the uterus, where it will implant in the thick lining.');
    else ins = (v.s > 0 && !v.enough ? 'Only about ' + v.reach + ' sperm reach the oviduct — too few for fertilisation (counts below about 15 million/mL reduce fertility). ' : v.s > 0 && !v.timed ? 'Sperm survive about 3 days and the egg about 1 day, so sperm entering on day ' + v.s + ' miss the egg. ' : '') + 'The egg was not fertilised and dies within about a day. The lining stays thick for a while, then <strong>breaks down as menstruation</strong> to start the next cycle.';
    $('insight').innerHTML = ins;
    if (reduce || !playing) drawModel(v);
    drawInvestigation();
  }

  function frame(ts) {
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; t += dt;
    if (playing) {
      playAcc += dt;
      if (playAcc > 0.7) { playAcc = 0; $('x').value = (+$('x').value % 28) + 1; update(); }
    }
    if (!$('explore').hidden && !window.__r3ok) drawModel(val());
    requestAnimationFrame(frame);
  }

  ['x', 'y', 'z', 'focus'].forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  $('ix').addEventListener('input', function () { $('x').value = this.value; update(); });
  $('iy').addEventListener('input', function () { $('y').value = this.value; update(); });
  $('iz').addEventListener('input', function () { $('z').value = this.value; update(); });
  $('play').addEventListener('click', function () {
    playing = !playing; this.setAttribute('aria-pressed', String(playing)); this.textContent = playing ? 'Pause cycle' : 'Play cycle';
    if (reduce && playing) { $('x').value = (+$('x').value % 28) + 1; playing = false; this.setAttribute('aria-pressed', 'false'); this.textContent = 'Next day'; update(); }
  });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      update();
    });
  });

  var trials = [];
  function render() {
    var body = $('trials'); body.textContent = '';
    if (!trials.length) { var td = body.insertRow().insertCell(); td.colSpan = 8; td.textContent = 'No readings yet'; return; }
    trials.forEach(function (x, i) {
      var tr = body.insertRow();
      [i + 1, x.d, x.s || 'none', x.c, x.fert ? 'Yes' : 'No', f(x.L, 1), x.egg, x.next].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    var v = val(); trials.push(v); if (trials.length > 8) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked'), msg = 'Trial recorded: day ' + v.d + ', lining ' + f(v.L, 1) + ' mm, ' + (v.fert ? 'fertilised.' : 'not fertilised.');
    var a = trials.filter(function (x) { return x.d > OVU && !x.fert; }).pop(), b = trials.filter(function (x) { return x.d > OVU && x.fert; }).pop();
    if (a && b) msg = 'Compare: without fertilisation (trial ' + (trials.indexOf(a) + 1) + ') the lining is shed as menstruation; with an embryo (trial ' + (trials.indexOf(b) + 1) + ') it stays ' + f(b.L, 1) + ' mm thick and menstruation stops. ';
    else if (a) msg += ' Now record a trial where fertilisation happens (sperm on day 11–15, normal count) to compare.';
    else if (b) msg += ' Now set sperm day to 0 and record the same day to compare.';
    if (pick && a) msg += pick.value === 'shed' ? ' Your prediction was correct.' : ' Check your prediction: an unused lining breaks down and leaves as menstrual flow.';
    else if (!pick) msg += ' Choose a prediction too.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });

  window.addEventListener('resize', update);
  update();
  if (!reduce) requestAnimationFrame(frame);
})();
