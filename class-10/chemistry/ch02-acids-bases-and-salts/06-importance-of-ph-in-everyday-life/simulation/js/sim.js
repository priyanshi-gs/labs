(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KW = 1e-14;
  // Simplified model: the extra acid is treated as fully ionised H+ in volume V (litres);
  // the base supplies OH- (or HCO3-/CO3 2- equivalents). cap = pH of the base itself (a weak or
  // sparingly soluble base cannot push pH above this).
  var S = {
    stomach: { name: 'Stomach', short: 'Stomach', V: 0.1, p: [0.8, 2.5, 1.2], unit: 'mmol', k: 1e-3, max: 20, step: 0.1,
      safe: [2, 4], cap: 10.5, base: 'milk of magnesia, Mg(OH)₂', eq: 'Mg(OH)₂ + 2HCl → MgCl₂ + 2H₂O',
      why: 'The stomach makes hydrochloric acid to help digest food without harming the stomach. During indigestion it makes <strong>too much</strong> acid, causing pain and irritation. A mild base (antacid) such as milk of magnesia neutralises the excess acid.',
      over: 'Too much antacid makes the stomach contents neutral or basic, which stops the acid-dependent digestion of food.' },
    mouth: { name: 'Mouth (on teeth)', short: 'Mouth', V: 0.002, p: [4.0, 6.0, 4.5], unit: 'µmol', k: 1e-6, max: 0.4, step: 0.005,
      safe: [5.5, 8], cap: 9.5, base: 'basic toothpaste', eq: 'H⁺ (from sugar breakdown) + OH⁻ (toothpaste) → H₂O',
      why: 'Bacteria in the mouth break down sugar and food particles left after eating and produce acids. Tooth decay starts when the pH in the mouth falls <strong>below 5.5</strong>: tooth enamel (calcium hydroxyapatite, the hardest substance in the body) does not dissolve in water but is corroded by acid.',
      over: 'Toothpastes are generally basic; brushing after eating neutralises the excess acid and prevents decay.' },
    soil: { name: 'Soil water (per litre)', short: 'Soil', V: 1, p: [4.0, 6.0, 4.5], unit: 'mmol', k: 1e-3, max: 0.2, step: 0.001,
      safe: [6, 7.5], cap: 12.4, base: 'slaked lime, Ca(OH)₂', eq: 'Ca(OH)₂ + 2H⁺ → Ca²⁺ + 2H₂O',
      why: 'Plants need a specific pH range of soil for healthy growth; most crops grow best close to neutral. Farmers test the soil pH and treat over-acidic soil with a base such as <strong>quicklime (CaO), slaked lime (Ca(OH)₂) or chalk (CaCO₃)</strong>.',
      over: 'Too much lime makes the soil basic, which is also bad for most crops.' },
    sting: { name: 'Skin at a bee sting', short: 'Bee sting', V: 0.0001, p: [2.5, 4.5, 3.0], unit: 'µmol', k: 1e-6, max: 0.6, step: 0.005,
      safe: [5.5, 8], cap: 8.3, base: 'baking soda, NaHCO₃', eq: 'HCOOH + NaHCO₃ → HCOONa + H₂O + CO₂',
      why: 'A bee sting leaves <strong>methanoic acid (formic acid)</strong> in the skin, causing pain and irritation. Rubbing a mild base such as baking soda on the stung area gives relief by neutralising the acid. (Nettle stings also inject methanoic acid; the traditional remedy is rubbing with a dock leaf.)',
      over: 'Baking soda is a weak base, so even an excess keeps the skin only mildly basic (about pH 8.3), which is why it is safe to use.' },
    lake: { name: 'Lake water (per m³)', short: 'Lake', V: 1000, p: [4.0, 5.6, 4.5], unit: 'mmol', k: 1e-3, max: 200, step: 1,
      safe: [6.5, 8.5], cap: 8.3, base: 'powdered limestone, CaCO₃', eq: 'CaCO₃ + 2H⁺ → Ca²⁺ + H₂O + CO₂',
      why: 'When the pH of rain water is <strong>less than 5.6</strong> it is called acid rain. When acid rain flows into rivers and lakes it lowers their pH, and aquatic animals survive only in a narrow pH range, so their survival becomes difficult. Our own body also works only within a narrow pH range of about 7.0 to 7.8.',
      over: 'Limestone is only slightly soluble, so excess limestone settles out and keeps the water near pH 8.3.' }
  };
  var COL = ['#e8262a', '#ee4a24', '#f26b22', '#f7931e', '#fbb21b', '#f8d01c', '#cde03a', '#7cc242', '#36a84a', '#13a08c', '#1a8fc4', '#2a67b2', '#3b4a9f', '#4b3792', '#5a2a82'];
  var CNAME = ['red', 'red', 'red-orange', 'orange', 'orange-yellow', 'yellow', 'yellow-green', 'green', 'green', 'blue-green', 'blue', 'blue', 'indigo', 'violet', 'violet'];

  function f(x, d) { return Number(x.toFixed(d)).toString(); }
  function sci(x) {
    if (x <= 0) return '0';
    var e = Math.floor(Math.log10(x)), m = x / Math.pow(10, e);
    if (m >= 9.95) { m = 1; e++; }
    return m.toFixed(1) + ' × 10' + sup(e);
  }
  function sup(n) { var m = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' }; return String(n).split('').map(function (c) { return m[c]; }).join(''); }
  function hFrom(netMol, V) { var c = netMol / V; return (c + Math.sqrt(c * c + 4 * KW)) / 2; }
  function phCalc(s, p0, doseMol) {
    var h0 = Math.pow(10, -p0), n0 = h0 * s.V, ph = -Math.log10(hFrom(n0 - doseMol, s.V));
    return Math.min(ph, Math.max(s.cap, p0));
  }
  function needFor(s, p0, pT) { var hT = Math.pow(10, -pT); return Math.max(0, (Math.pow(10, -p0) - (hT - KW / hT)) * s.V); }
  function colorAt(ph) {
    var x = Math.max(0, Math.min(14, ph)), i = Math.min(13, Math.floor(x)), t = x - i;
    var a = hex(COL[i]), b = hex(COL[i + 1]);
    return 'rgb(' + [0, 1, 2].map(function (k) { return Math.round(a[k] + (b[k] - a[k]) * t); }).join(',') + ')';
  }
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function kind(ph) { return ph < 6.95 ? 'acidic' : ph > 7.05 ? 'basic' : 'neutral'; }
  function fmtDose(s, mol) { return f(mol / s.k, s.k === 1e-6 ? 3 : (s.step < 0.01 ? 3 : 1)) + ' ' + s.unit; }

  function val(pre) {
    pre = pre || '';
    var key = $(pre ? 'isit' : 'sit').value, s = S[key];
    var p0 = +$(pre ? 'ix' : 'x').value, dose = +$(pre ? 'iy' : 'y').value * s.k;
    var ph = phCalc(s, p0, dose), h = Math.pow(10, -ph);
    var need = needFor(s, p0, s.safe[0]), neut = needFor(s, p0, 7);
    return { key: key, s: s, p0: p0, dose: dose, ph: ph, h: h, h0: Math.pow(10, -p0), need: Math.max(0, need - dose), neut: neut,
      safe: ph >= s.safe[0] && ph <= s.safe[1] };
  }

  function setRanges(pre) {
    var s = S[$(pre ? 'isit' : 'sit').value], x = $(pre ? 'ix' : 'x'), y = $(pre ? 'iy' : 'y');
    x.min = s.p[0]; x.max = s.p[1]; x.step = 0.1; x.value = s.p[2];
    y.min = 0; y.max = s.max; y.step = s.step; y.value = 0;
    $(pre ? 'iylab' : 'ylab').textContent = 'Base added: ' + s.base.split(',')[0] + ' (' + s.unit + ' OH⁻ equiv.)';
  }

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
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(s, x, y);
    g.fillStyle = col; g.fillText(s, x, y);
  }

  // animation state
  var shownPH = null, t = 0, last = 0, drops = [];
  var ions = []; for (var i = 0; i < 60; i++) ions.push({ x: Math.random(), y: Math.random(), vx: Math.random() * 2 - 1, vy: Math.random() * 2 - 1 });

  function drawModel(v) {
    var o = resize($('model')); if (!o) return;
    var g = o.g, w = o.w, h = o.h, s = v.s, fs = Math.max(10, Math.min(13, w * 0.022));
    if (shownPH === null || reduce) shownPH = v.ph;
    var ph = shownPH;
    g.clearRect(0, 0, w, h);
    var bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#eef3f9'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(19, w * 0.034)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText(s.name + ' + ' + s.base.split(',')[0], 16, 28, w - 32);
    g.fillStyle = '#63758b'; g.font = '12px system-ui'; g.fillText('Colour shown is universal indicator at the current pH', 16, 46, w - 32);

    // container
    var scaleY = h - 70, cw = Math.min(w * 0.5, 300), ch = Math.max(60, scaleY - 130), cx = w * 0.42, top = 90;
    var x0 = cx - cw / 2;
    // dropper
    var dx = cx + cw * 0.28;
    g.fillStyle = '#d7dee8'; g.fillRect(dx - 6, top - 40, 12, 30); g.fillStyle = '#9aa9bb'; g.beginPath(); g.ellipse(dx, top - 44, 10, 8, 0, 0, Math.PI * 2); g.fill();
    text(g, s.base.split(',')[0], dx + 16, top - 30, '#2a67b2', fs, 'left', true);
    drops.forEach(function (d) { g.fillStyle = '#7aa6d8'; g.beginPath(); g.arc(dx, top - 8 + d * (ch * 0.4), 4, 0, Math.PI * 2); g.fill(); });
    // liquid
    g.save(); g.beginPath(); g.moveTo(x0, top); g.lineTo(x0, top + ch - 16); g.quadraticCurveTo(x0, top + ch, x0 + 16, top + ch); g.lineTo(x0 + cw - 16, top + ch); g.quadraticCurveTo(x0 + cw, top + ch, x0 + cw, top + ch - 16); g.lineTo(x0 + cw, top); g.closePath();
    g.clip(); g.globalAlpha = 0.75; g.fillStyle = colorAt(ph); g.fillRect(x0, top + ch * 0.15, cw, ch); g.globalAlpha = 1;
    // ions: number shown grows by a fixed amount per pH unit (each unit = 10x concentration)
    var nH = Math.max(0, Math.min(40, Math.round((7 - ph) * 7))), nOH = Math.max(0, Math.min(40, Math.round((ph - 7) * 7)));
    var lw = cw - 30, lh = ch * 0.85 - 30;
    ions.forEach(function (p, i) {
      var type = i < nH ? 'H' : (i < nH + nOH ? 'O' : null); if (!type) return;
      var px = x0 + 15 + p.x * lw, py = top + ch * 0.15 + 15 + p.y * lh;
      g.fillStyle = type === 'H' ? '#b0101f' : '#1d3f8f'; g.beginPath(); g.arc(px, py, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.font = '700 9px system-ui'; g.textAlign = 'center'; g.fillText(type === 'H' ? 'H⁺' : 'OH⁻', px, py + 3);
    });
    g.restore();
    g.strokeStyle = '#41556e'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, top); g.lineTo(x0, top + ch - 16); g.quadraticCurveTo(x0, top + ch, x0 + 16, top + ch); g.lineTo(x0 + cw - 16, top + ch); g.quadraticCurveTo(x0 + cw, top + ch, x0 + cw, top + ch - 16); g.lineTo(x0 + cw, top); g.stroke();
    text(g, 'pH ' + f(ph, 2) + ' · ' + kind(ph), cx, top + ch + 20, '#002147', fs + 2, 'center', true);
    // side legend
    var lx = Math.min(w - 12, x0 + cw + 18);
    g.textAlign = 'left';
    if (lx < w - 90) {
      text(g, 'H⁺ shown: ' + nH, lx, top + 30, '#b0101f', fs, 'left', true);
      text(g, 'OH⁻ shown: ' + nOH, lx, top + 50, '#1d3f8f', fs, 'left', true);
      text(g, '(+7 symbols', lx, top + 74, '#63758b', fs - 1, 'left');
      text(g, ' per pH unit =', lx, top + 90, '#63758b', fs - 1, 'left');
      text(g, ' 10× [H⁺])', lx, top + 106, '#63758b', fs - 1, 'left');
    }

    // pH scale
    var sx = 20, sw = w - 40, seg = sw / 15, sy = scaleY;
    for (var k = 0; k < 15; k++) { g.fillStyle = COL[k]; g.fillRect(sx + k * seg, sy, seg + 0.5, 22); }
    var px = function (p) { return sx + (p + 0.5) * seg; };
    g.strokeStyle = '#002147'; g.lineWidth = 2; g.setLineDash([5, 3]);
    g.strokeRect(px(s.safe[0]), sy - 4, px(s.safe[1]) - px(s.safe[0]), 30); g.setLineDash([]);
    text(g, 'safe range ' + s.safe[0] + '–' + s.safe[1], (px(s.safe[0]) + px(s.safe[1])) / 2, sy - 8, '#002147', fs - 1, 'center', true);
    g.font = '600 ' + (fs - 1) + 'px system-ui'; g.textAlign = 'center';
    for (k = 0; k <= 14; k++) { g.fillStyle = '#182c46'; g.fillText(String(k), px(k), sy + 38); }
    text(g, '← more acidic', sx, sy + 56, '#b0101f', fs - 1, 'left', true);
    text(g, 'neutral 7', px(7), sy + 56, '#36a84a', fs - 1, 'center', true);
    text(g, 'more basic →', sx + sw, sy + 56, '#1d3f8f', fs - 1, 'right', true);
    // markers
    g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.moveTo(px(v.p0), sy - 2); g.lineTo(px(v.p0) - 6, sy - 12); g.lineTo(px(v.p0) + 6, sy - 12); g.closePath(); g.stroke();
    g.fillStyle = '#002147'; g.beginPath(); g.moveTo(px(ph), sy + 24); g.lineTo(px(ph) - 7, sy + 34); g.lineTo(px(ph) + 7, sy + 34); g.closePath(); g.fill();
  }

  function drawInvestigation() {
    var o = resize($('investigation')); if (!o) return;
    var g = o.g, w = o.w, h = o.h, v = val('i'), s = v.s, fs = Math.max(10, Math.min(13, w * 0.022));
    g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(18, w * 0.032)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('pH vs base added — ' + s.short + ', start pH ' + f(v.p0, 1), 16, 28, w - 32);
    var L = 54, R = w - 20, T = 50, B = h - 50, X = function (d) { return L + d / (s.max * s.k) * (R - L); }, Y = function (p) { return B - p / 14 * (B - T); };
    g.fillStyle = 'rgba(54,168,74,.13)'; g.fillRect(L, Y(s.safe[1]), R - L, Y(s.safe[0]) - Y(s.safe[1]));
    g.strokeStyle = '#dce4ee'; g.lineWidth = 1; g.font = '11px system-ui'; g.fillStyle = '#63758b';
    for (var p = 0; p <= 14; p += 2) { g.beginPath(); g.moveTo(L, Y(p)); g.lineTo(R, Y(p)); g.stroke(); g.textAlign = 'right'; g.fillText(String(p), L - 6, Y(p) + 4); }
    for (var i = 0; i <= 4; i++) { var d = s.max * s.k * i / 4; g.textAlign = 'center'; g.fillText(f(s.max * i / 4, 3), X(d), B + 16); }
    g.fillStyle = '#002147'; g.font = '700 12px system-ui'; g.fillText('Base added (' + s.unit + ' OH⁻ equiv.)', (L + R) / 2, B + 34);
    g.save(); g.translate(14, (T + B) / 2); g.rotate(-Math.PI / 2); g.fillText('pH', 0, 0); g.restore();
    g.strokeStyle = '#1f74d6'; g.lineWidth = 2.5; g.beginPath();
    for (i = 0; i <= 200; i++) { var dd = s.max * s.k * i / 200, yy = Y(phCalc(s, v.p0, dd)); if (i) g.lineTo(X(dd), yy); else g.moveTo(X(dd), yy); }
    g.stroke();
    if (v.neut <= s.max * s.k) { g.setLineDash([4, 4]); g.strokeStyle = '#63758b'; g.beginPath(); g.moveTo(X(v.neut), T); g.lineTo(X(v.neut), B); g.stroke(); g.setLineDash([]); text(g, 'neutralised (pH 7)', X(v.neut) + 4, T + 14, '#63758b', fs - 1, 'left', true); }
    text(g, 'safe range', R - 4, Y(s.safe[1]) + 14, '#1f7a34', fs - 1, 'right', true);
    trials.forEach(function (tr, n) {
      if (tr.key !== v.key || tr.p0 !== v.p0) return;
      g.fillStyle = colorAt(tr.ph); g.strokeStyle = '#002147'; g.lineWidth = 1.5; g.beginPath(); g.arc(X(tr.dose), Y(tr.ph), 7, 0, Math.PI * 2); g.fill(); g.stroke();
      text(g, String(n + 1), X(tr.dose), Y(tr.ph) - 11, '#002147', 11, 'center', true);
    });
    g.strokeStyle = '#dc143c'; g.lineWidth = 2; g.beginPath(); g.arc(X(v.dose), Y(v.ph), 5, 0, Math.PI * 2); g.stroke();
  }

  function update() {
    var v = val(), s = v.s;
    $('xout').textContent = 'pH ' + f(v.p0, 1);
    $('yout').textContent = fmtDose(s, v.dose);
    $('r1').textContent = f(v.ph, 2) + ' (' + kind(v.ph) + ')';
    $('r2').textContent = sci(v.h) + ' mol/L';
    $('r3').textContent = v.h < v.h0 ? '÷ ' + (v.h0 / v.h >= 100 ? sci(v.h0 / v.h).replace('.0 × ', ' × ') : f(v.h0 / v.h, 1)) : 'unchanged';
    $('r4').textContent = v.ph >= s.safe[0] ? 'none' : fmtDose(s, v.need);
    var ci = Math.max(0, Math.min(14, Math.round(v.ph)));
    $('r5').textContent = CNAME[ci];
    $('state').textContent = v.safe ? 'In safe range' : (v.ph < s.safe[0] ? 'Too acidic' : 'Too basic');
    $('equation').innerHTML = s.eq + '<br>pH = −log₁₀[H⁺] = −log₁₀(' + sci(v.h) + ') = ' + f(v.ph, 2);
    $('caption').textContent = 'Simplified model: extra acid treated as fully ionised in ' + (s.V >= 1 ? s.V + ' L' : s.V * 1000 + ' mL') + '; neutralising needs ' + fmtDose(s, v.neut) + '.';
    var extra = v.ph < s.safe[0] ? ' Right now the pH is ' + f(v.ph, 2) + ', below the safe range — add about ' + fmtDose(s, v.need) + ' more base.' :
      v.safe ? ' The pH is now ' + f(v.ph, 2) + ', inside the safe range ' + s.safe[0] + '–' + s.safe[1] + ': [H⁺] has fallen ' + (v.h0 / v.h >= 10 ? 'about ' + sci(v.h0 / v.h) + ' times' : 'by a factor of ' + f(v.h0 / v.h, 1)) + '.' :
      ' Overshoot! ' + s.over;
    $('insight').innerHTML = s.why + extra;
    $('ixout').textContent = 'pH ' + f(+$('ix').value, 1);
    $('iyout').textContent = fmtDose(S[$('isit').value], +$('iy').value * S[$('isit').value].k);
    if (reduce) drawModel(v);
    drawInvestigation();
  }

  var prevDose = null;
  function frame(ts) {
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; t += dt;
    var v = val();
    if (prevDose !== null && v.dose > prevDose && drops.length < 4) drops.push(0);
    prevDose = v.dose;
    drops = drops.map(function (d) { return d + dt * 1.6; }).filter(function (d) { return d < 1; });
    if (shownPH === null) shownPH = v.ph;
    shownPH += (v.ph - shownPH) * Math.min(1, dt * 4);
    ions.forEach(function (p) {
      p.x += p.vx * dt * 0.08; p.y += p.vy * dt * 0.08;
      if (p.x < 0 || p.x > 1) { p.vx *= -1; p.x = Math.max(0, Math.min(1, p.x)); }
      if (p.y < 0 || p.y > 1) { p.vy *= -1; p.y = Math.max(0, Math.min(1, p.y)); }
    });
    if (!$('explore').hidden) drawModel(v);
    requestAnimationFrame(frame);
  }

  $('sit').addEventListener('change', function () { setRanges(''); shownPH = null; update(); });
  $('isit').addEventListener('change', function () { setRanges('i'); update(); });
  ['x', 'y'].forEach(function (id) { $(id).addEventListener('input', update); });
  ['ix', 'iy'].forEach(function (id) { $(id).addEventListener('input', update); });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (q) { q.setAttribute('aria-selected', q === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      update(); if (reduce) drawModel(val());
    });
  });

  var trials = [];
  function render() {
    var body = $('trials'); body.textContent = '';
    if (!trials.length) { var td = body.insertRow().insertCell(); td.colSpan = 7; td.textContent = 'No readings yet'; return; }
    trials.forEach(function (q, i) {
      var tr = body.insertRow();
      [i + 1, q.s.short, f(q.p0, 1), fmtDose(q.s, q.dose), f(q.ph, 2), sci(q.h), q.safe ? 'yes' : (q.ph < q.s.safe[0] ? 'no – too acidic' : 'no – too basic')].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    var v = val('i'); trials.push(v); if (trials.length > 8) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked'), msg = 'Trial recorded: pH ' + f(v.ph, 2) + '.';
    var same = trials.filter(function (q) { return q.key === v.key && q.p0 === v.p0 && q.dose > 0 && q.dose < q.neut; });
    var a = null, b = null;
    for (var i = 0; i < same.length; i++) for (var j = 0; j < same.length; j++) if (same[j].dose >= 1.8 * same[i].dose) { a = same[i]; b = same[j]; }
    if (a && b) {
      msg = 'Dose ×' + f(b.dose / a.dose, 1) + ': pH went from ' + f(a.ph, 2) + ' to ' + f(b.ph, 2) + ' (×' + f(b.ph / a.ph, 2) + ', not ×2). ' +
        (pick ? (pick.value === 'log' ? 'Your prediction was correct: pH is logarithmic, so it barely moves until most acid is used, then jumps near neutralisation.' : 'Check your prediction: pH rises far less than the dose, because each pH unit needs ten times less H⁺.') : 'Now choose a prediction to compare.');
    } else if (v.dose > v.neut) msg += ' You passed the neutralising amount (' + fmtDose(v.s, v.neut) + ') — see how sharply pH jumped' + (v.ph >= v.s.cap - 0.01 ? ' until it levelled at the pH of the base itself.' : '.');
    else msg += ' Now record another trial with about double this amount of base (still below ' + fmtDose(v.s, v.neut) + ').';
    if (!pick) msg += ' Choose a prediction too.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });

  window.addEventListener('resize', function () { update(); if (reduce) drawModel(val()); });
  setRanges(''); setRanges('i');
  update();
  if (reduce) drawModel(val()); else requestAnimationFrame(frame);
})();
