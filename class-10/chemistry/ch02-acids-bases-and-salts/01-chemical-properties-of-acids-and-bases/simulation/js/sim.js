(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var VM = 24000; // mL of gas per mole at room temperature and pressure

  // k = moles of H+ (or OH-) used per mole of solid; each mole of reacting solid gives 1 mol gas (if any)
  var RX = {
    zn: { solid: 'Zn', name: 'zinc granules', M: 65.4, k: 2, gas: 'H₂', base: false, excessPH: 7, solidCol: '#8e98a4',
      eq: { HCl: 'Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g)↑', H2SO4: 'Zn(s) + H₂SO₄(aq) → ZnSO₄(aq) + H₂(g)↑' },
      word: 'Acid + metal → salt + hydrogen gas', obs: 'Bubbles; gas burns with a pop',
      salt: { HCl: 'zinc chloride', H2SO4: 'zinc sulphate' } },
    carb: { solid: 'Na₂CO₃', name: 'sodium carbonate', M: 106, k: 2, gas: 'CO₂', base: false, excessPH: 11, solidCol: '#f4f4f4',
      eq: { HCl: 'Na₂CO₃(s) + 2HCl(aq) → 2NaCl(aq) + H₂O(l) + CO₂(g)↑', H2SO4: 'Na₂CO₃(s) + H₂SO₄(aq) → Na₂SO₄(aq) + H₂O(l) + CO₂(g)↑' },
      word: 'Metal carbonate + acid → salt + CO₂ + water', obs: 'Brisk effervescence; limewater turns milky',
      salt: { HCl: 'sodium chloride', H2SO4: 'sodium sulphate' } },
    hcarb: { solid: 'NaHCO₃', name: 'sodium hydrogencarbonate', M: 84, k: 1, gas: 'CO₂', base: false, excessPH: 8.3, solidCol: '#fbfbfb',
      eq: { HCl: 'NaHCO₃(s) + HCl(aq) → NaCl(aq) + H₂O(l) + CO₂(g)↑', H2SO4: '2NaHCO₃(s) + H₂SO₄(aq) → Na₂SO₄(aq) + 2H₂O(l) + 2CO₂(g)↑' },
      word: 'Metal hydrogencarbonate + acid → salt + CO₂ + water', obs: 'Brisk effervescence; limewater turns milky',
      salt: { HCl: 'sodium chloride', H2SO4: 'sodium sulphate' } },
    naoh: { solid: 'NaOH', name: 'sodium hydroxide pellets', M: 40, k: 1, gas: null, base: false, excessPH: null, solidCol: '#ffffff',
      eq: { HCl: 'NaOH + HCl(aq) → NaCl(aq) + H₂O(l)', H2SO4: '2NaOH + H₂SO₄(aq) → Na₂SO₄(aq) + 2H₂O(l)' },
      word: 'Base + acid → salt + water (neutralisation)', obs: 'No gas; tube warms; indicator moves towards green',
      salt: { HCl: 'sodium chloride', H2SO4: 'sodium sulphate' } },
    cuo: { solid: 'CuO', name: 'copper(II) oxide', M: 79.5, k: 2, gas: null, base: false, excessPH: 6, solidCol: '#1d1d1d',
      eq: { HCl: 'CuO(s) + 2HCl(aq) → CuCl₂(aq) + H₂O(l)', H2SO4: 'CuO(s) + H₂SO₄(aq) → CuSO₄(aq) + H₂O(l)' },
      word: 'Metal oxide + acid → salt + water', obs: 'Black solid dissolves; solution turns blue-green',
      salt: { HCl: 'copper(II) chloride', H2SO4: 'copper(II) sulphate' } },
    basezn: { solid: 'Zn', name: 'zinc granules', M: 65.4, k: 2, gas: 'H₂', base: true, excessPH: 8, solidCol: '#8e98a4',
      eq: { HCl: '2NaOH(aq) + Zn(s) → Na₂ZnO₂(aq) + H₂(g)↑', H2SO4: '2NaOH(aq) + Zn(s) → Na₂ZnO₂(aq) + H₂(g)↑' },
      word: 'Base + metal → salt (sodium zincate) + hydrogen', obs: 'Bubbles on warming; gas burns with a pop',
      salt: { HCl: 'sodium zincate', H2SO4: 'sodium zincate' } }
  };
  // universal indicator colours for pH 0..14
  var UI = ['#d7191c', '#e8352b', '#f0592a', '#f6812b', '#f9a72d', '#f6d132', '#d9e23a', '#7cc242', '#27a94a', '#1b9a8a', '#2470b8', '#2b4fa3', '#3b3690', '#4e2a84', '#5b1f78'];
  function uiCol(pH) {
    pH = Math.max(0, Math.min(14, pH)); var i = Math.floor(pH), fr = pH - i, a = UI[i], b = UI[Math.min(14, i + 1)];
    function c(hx, o) { return parseInt(hx.substr(o, 2), 16); }
    var mix = function (o) { return Math.round(c(a, o) + (c(b, o) - c(a, o)) * fr); };
    return 'rgb(' + mix(1) + ',' + mix(3) + ',' + mix(5) + ')';
  }

  function model(rx, acid, c, vol, m) {
    var R = RX[rx], VL = vol / 1000, ns = m / R.M;
    var basicity = R.base ? 1 : (acid === 'H2SO4' ? 2 : 1);
    var nI = c * VL * basicity;                  // mol H+ (or OH- for base + metal)
    var cap = nI / R.k, react = Math.min(ns, cap);
    var solName = R.base ? 'NaOH' : (acid === 'H2SO4' ? 'H₂SO₄' : 'HCl');
    var limiting = ns <= 0 ? 'No solid added' : (Math.abs(ns - cap) < 1e-6 ? 'Exactly balanced' : (ns < cap ? R.solid + ' (used up)' : solName + ' (used up)'));
    function pHat(p) {
      var r = react * p, conc = (nI - R.k * r) / VL;
      if (rx === 'naoh') {
        if (p >= 1 && ns > nI) return 14 + Math.log10((ns - nI) / VL);
        return conc > 1e-7 ? -Math.log10(conc) : 7;
      }
      if (R.base) return conc > 1e-7 ? 14 + Math.log10(conc) : R.excessPH;
      return conc > 1e-7 ? -Math.log10(conc) : R.excessPH;
    }
    var clamp = function (x) { return Math.max(0, Math.min(14, x)); };
    return { R: R, rx: rx, acid: acid, c: c, vol: vol, m: m, ns: ns, nI: nI, react: react, limiting: limiting,
      gasML: R.gas ? react * VM : 0, pH0: clamp(pHat(0)), pH: clamp(pHat(1)), pHat: function (p) { return clamp(pHat(p)); },
      leftSolid: Math.max(0, ns - react) * R.M, heat: rx === 'naoh' ? react * 57 : 0 };
  }
  function val() { return model($('rx').value, $('acid').value, +$('c').value, +$('v').value, +$('m').value); }
  function ival() { return model($('irx').value, 'HCl', +$('ic').value, 25, +$('im').value); }
  function f(x, d) { return Number(x.toFixed(d)).toString(); }
  function sci(x) { return x === 0 ? '0' : x < 0.001 ? x.toExponential(1) : f(x, 4); }

  function resize(cv) {
    var r = cv.getBoundingClientRect(); if (!r.width || !r.height) return null;
    var d = Math.min(window.devicePixelRatio || 1, 2), w = r.width, h = r.height;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    var g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return { g: g, w: w, h: h };
  }
  function text(g, s, x, y, col, size, align, bold) {
    g.font = (bold ? '700 ' : '600 ') + size + 'px system-ui'; g.textAlign = align || 'center';
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
  }
  function bg(g, w, h) { g.clearRect(0, 0, w, h); var b = g.createLinearGradient(0, 0, w, h); b.addColorStop(0, '#fff'); b.addColorStop(1, '#eef3f9'); g.fillStyle = b; g.fillRect(0, 0, w, h); }
  function niceMax(x) { var s = [50, 100, 250, 500, 1000, 1500, 2500]; for (var i = 0; i < s.length; i++) if (x <= s[i]) return s[i]; return 2500; }
  function tubeGeom(w, h, vol) {
    var tx = w * 0.24, tw = Math.min(90, w * 0.14), top = h * 0.22, bot = h * 0.68;
    return { tx: tx, tw: tw, top: top, bot: bot, liqTop: top + (bot - top) * (0.62 - vol / 50 * 0.4) };
  }

  var prog = 0, last = 0, bubbles = [], t = 0;

  function drawModel(v) {
    var o = resize($('model')); if (!o) return; var g = o.g, w = o.w, h = o.h, R = v.R, T = tubeGeom(w, h, v.vol);
    bg(g, w, h); var fs = Math.max(10, Math.min(13, w * 0.022));
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(19, w * 0.034)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText(R.word, 16, 28, w - 32);
    var pHnow = v.pHat(prog), col = uiCol(pHnow);
    if (v.rx === 'cuo' && v.react > 0 && prog > 0.05) col = v.acid === 'H2SO4' ? '#3a8fd6' : '#2fa58c';
    // liquid
    g.save(); g.beginPath(); g.moveTo(T.tx - T.tw / 2, T.liqTop); g.lineTo(T.tx - T.tw / 2, T.bot - T.tw / 2); g.arc(T.tx, T.bot - T.tw / 2, T.tw / 2, Math.PI, 0, true); g.lineTo(T.tx + T.tw / 2, T.liqTop); g.closePath();
    g.globalAlpha = 0.75; g.fillStyle = col; g.fill(); g.restore();
    // solid pieces shrink as they react
    var remainFrac = v.ns > 0 ? Math.max(0, 1 - (v.react / v.ns) * prog) : 0, pieces = Math.min(12, Math.ceil(v.m / 0.25));
    for (var i = 0; i < pieces; i++) {
      var px = T.tx - T.tw * 0.3 + (i % 4) * T.tw * 0.2, py = T.bot - T.tw * 0.25 - Math.floor(i / 4) * T.tw * 0.13, rr = T.tw * 0.07 * Math.sqrt(remainFrac);
      if (rr < 0.4) continue;
      g.fillStyle = R.solidCol; g.strokeStyle = '#555'; g.lineWidth = 1; g.beginPath(); g.arc(px, py, rr, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    bubbles.forEach(function (b) { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.5; g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.stroke(); });
    // tube outline and cork
    g.strokeStyle = '#4a5d73'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(T.tx - T.tw / 2, T.top); g.lineTo(T.tx - T.tw / 2, T.bot - T.tw / 2); g.arc(T.tx, T.bot - T.tw / 2, T.tw / 2, Math.PI, 0, true); g.lineTo(T.tx + T.tw / 2, T.top); g.stroke();
    g.fillStyle = '#8b5a2b'; g.fillRect(T.tx - T.tw / 2 - 3, T.top - 14, T.tw + 6, 16);
    var solLabel = (R.base ? 'NaOH(aq)' : (v.acid === 'H2SO4' ? 'H₂SO₄(aq)' : 'HCl(aq)')) + ' ' + v.c + ' mol/L, ' + v.vol + ' mL';
    text(g, solLabel, T.tx, T.bot + fs + 8, '#182c46', fs, 'center', true);
    text(g, '+ ' + v.m + ' g ' + R.solid, T.tx, T.bot + 2 * fs + 12, '#63758b', fs, 'center', false);
    // delivery tube to gas syringe
    var sx = w * 0.5, sw = Math.min(w * 0.44, 300), sh = Math.max(22, h * 0.06), sy = Math.max(52, h * 0.12);
    g.strokeStyle = '#4a5d73'; g.lineWidth = 3; g.beginPath(); g.moveTo(T.tx, T.top - 14); g.lineTo(T.tx, sy + sh / 2); g.lineTo(sx, sy + sh / 2); g.stroke();
    var gasNow = v.gasML * prog, scale = niceMax(Math.max(v.gasML, 1)), fill = Math.min(1, gasNow / scale);
    g.fillStyle = '#e9f1fa'; g.fillRect(sx, sy, sw, sh); g.strokeStyle = '#4a5d73'; g.lineWidth = 2; g.strokeRect(sx, sy, sw, sh);
    if (R.gas) { g.fillStyle = R.gas === 'H₂' ? 'rgba(31,116,214,.25)' : 'rgba(120,120,120,.28)'; g.fillRect(sx, sy, sw * fill, sh); }
    g.fillStyle = '#4a5d73'; g.fillRect(sx + sw * fill, sy - 4, 5, sh + 8);
    g.font = '10px system-ui'; g.fillStyle = '#63758b'; g.textAlign = 'center';
    for (var k = 0; k <= 5; k++) { var xx = sx + sw * k / 5; g.fillRect(xx, sy + sh, 1, 5); g.fillText(f(scale * k / 5, 0), xx, sy + sh + 16); }
    text(g, 'Gas syringe: ' + (R.gas ? f(gasNow, 0) + ' mL ' + R.gas : 'no gas'), sx + sw / 2, sy - 8, '#002147', fs, 'center', true);
    // gas test panel
    var gx = sx, gy = sy + sh + 32, gw = sw, gh = Math.max(70, Math.min(h * 0.28, 120));
    g.fillStyle = '#fff'; g.strokeStyle = '#dce4ee'; g.lineWidth = 1; g.fillRect(gx, gy, gw, gh); g.strokeRect(gx, gy, gw, gh);
    text(g, 'Test for the gas', gx + gw / 2, gy + 18, '#002147', fs, 'center', true);
    var cx2 = gx + gw / 2, cy2 = gy + gh * 0.55;
    if (R.gas === 'H₂') {
      g.strokeStyle = '#8b5a2b'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx2 - 50, cy2 + 14); g.lineTo(cx2 - 8, cy2); g.stroke();
      if (gasNow > 1) {
        var fl = 7 + (reduce ? 0 : 3 * Math.sin(t * 20)); g.fillStyle = '#ffb020'; g.beginPath(); g.arc(cx2 - 4, cy2 - 4, fl, 0, Math.PI * 2); g.fill();
        text(g, 'POP!', cx2 + 30, cy2, '#dc143c', fs + 3, 'center', true);
      }
      text(g, 'Burning splint: H₂ burns with a pop', cx2, gy + gh - 8, '#182c46', fs - 1, 'center', false);
    } else if (R.gas === 'CO₂') {
      var milk = Math.min(1, gasNow / 40);
      g.fillStyle = 'rgba(' + Math.round(200 + 50 * milk) + ',' + Math.round(225 + 25 * milk) + ',245,' + (0.45 + 0.55 * milk) + ')';
      g.fillRect(cx2 - 14, cy2 - 18, 28, 30); g.strokeStyle = '#4a5d73'; g.lineWidth = 2; g.strokeRect(cx2 - 14, cy2 - 24, 28, 36);
      text(g, milk > 0.5 ? 'Limewater turns milky (CaCO₃ forms)' : 'Limewater, Ca(OH)₂(aq)', cx2, gy + gh - 8, '#182c46', fs - 1, 'center', false);
    } else {
      text(g, v.rx === 'naoh' ? 'No gas. Heat is released: tube warms' : 'No gas. Solid dissolves, colour changes', cx2, cy2, '#63758b', fs - 1, 'center', false);
    }
    // universal indicator pH scale
    var py0 = h - 34, pl = 16, pr = w - 16;
    for (var p = 0; p < 14; p++) { g.fillStyle = uiCol(p + 0.5); g.fillRect(pl + (pr - pl) * p / 14, py0, (pr - pl) / 14 + 1, 12); }
    g.fillStyle = '#63758b'; g.font = '10px system-ui'; g.textAlign = 'center';
    for (p = 0; p <= 14; p += 2) g.fillText(p, pl + (pr - pl) * p / 14, py0 + 24);
    text(g, 'acidic', pl + 24, py0 - 4, '#d7191c', 10, 'center', true); text(g, 'basic', pr - 22, py0 - 4, '#4e2a84', 10, 'center', true);
    var mx = pl + (pr - pl) * pHnow / 14; g.fillStyle = '#002147'; g.beginPath(); g.moveTo(mx, py0 - 2); g.lineTo(mx - 6, py0 - 12); g.lineTo(mx + 6, py0 - 12); g.fill();
    text(g, 'pH ' + f(pHnow, 1), mx, py0 - 15, '#002147', fs, 'center', true);
  }

  function drawInvestigation() {
    var o = resize($('investigation')); if (!o) return; var g = o.g, w = o.w, h = o.h, iv = ival();
    bg(g, w, h); g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(18, w * 0.033)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('Gas volume vs mass of ' + iv.R.name + ' (25 mL HCl)', 16, 28, w - 32);
    var L = 58, Rr = w - 22, T = 60, B = h - 52, xmax = 3, ymax = 1250;
    var X = function (m) { return L + m / xmax * (Rr - L); }, Y = function (y) { return B - Math.min(y, ymax) / ymax * (B - T); };
    g.strokeStyle = '#dce4ee'; g.lineWidth = 1; g.fillStyle = '#63758b'; g.font = '11px system-ui';
    for (var c = 0; c <= ymax; c += 250) { g.beginPath(); g.moveTo(L, Y(c)); g.lineTo(Rr, Y(c)); g.stroke(); g.textAlign = 'right'; g.fillText(c, L - 6, Y(c) + 4); }
    for (var m = 0; m <= 3; m += 0.5) { g.textAlign = 'center'; g.fillText(m, X(m), B + 16); }
    g.fillStyle = '#182c46'; g.font = '600 12px system-ui'; g.fillText('Mass of solid (g)', (L + Rr) / 2, B + 36);
    g.save(); g.translate(14, (T + B) / 2); g.rotate(-Math.PI / 2); g.fillText('Gas collected (mL)', 0, 0); g.restore();
    g.strokeStyle = '#1f74d6'; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath();
    for (var j = 0; j <= 60; j++) { var mm = j * 0.05, gm = model(iv.rx, 'HCl', iv.c, 25, mm).gasML; if (j === 0) g.moveTo(X(mm), Y(gm)); else g.lineTo(X(mm), Y(gm)); }
    g.stroke(); g.setLineDash([]);
    var cap = iv.c * 0.025 / iv.R.k * VM, mEq = iv.c * 0.025 / iv.R.k * iv.R.M;
    g.fillStyle = '#1f74d6'; g.textAlign = 'left'; g.font = '11px system-ui';
    if (mEq < 3) g.fillText('HCl used up at ' + f(mEq, 2) + ' g → max ' + f(cap, 0) + ' mL', Math.max(L + 4, Math.min(X(mEq) + 6, Rr - 200)), Y(cap) - 8);
    trials.forEach(function (tr, i) {
      g.fillStyle = tr.rx === 'zn' ? '#dc143c' : '#13875b'; g.beginPath(); g.arc(X(tr.m), Y(tr.gasML), 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#002147'; g.textAlign = 'center'; g.font = '700 11px system-ui'; g.fillText(String(i + 1), X(tr.m), Y(tr.gasML) - 10);
    });
    g.strokeStyle = '#002147'; g.lineWidth = 2; g.beginPath(); g.arc(X(iv.m), Y(iv.gasML), 8, 0, Math.PI * 2); g.stroke();
  }

  function update(restart) {
    var v = val(), R = v.R;
    $('acid').disabled = R.base;
    $('cout').textContent = v.c + ' mol/L'; $('vout').textContent = v.vol + ' mL'; $('mout').textContent = v.m + ' g';
    $('icout').textContent = $('ic').value + ' mol/L'; $('imout').textContent = $('im').value + ' g';
    $('r1').textContent = sci(v.ns) + ' mol ' + R.solid;
    $('r2').textContent = sci(v.nI) + ' mol ' + (R.base ? 'OH⁻' : 'H⁺');
    $('r3').textContent = R.gas ? f(v.gasML, 0) + ' mL ' + R.gas : 'None';
    $('r4').textContent = v.limiting;
    $('r5').textContent = f(v.pH0, 1) + ' → ' + f(v.pH, 1);
    $('state').textContent = R.obs;
    $('equation').innerHTML = R.eq[v.acid] + '<small>moles ' + R.solid + ' = ' + v.m + ' ÷ ' + R.M + ' = ' + sci(v.ns) + '; reacting = min(' + sci(v.ns) + ', ' + sci(v.nI) + ' ÷ ' + R.k + ') = ' + sci(v.react) + ' mol' +
      (R.gas ? '; ' + R.gas + ' = ' + sci(v.react) + ' × 24 000 mL = ' + f(v.gasML, 0) + ' mL' : '') + '</small>';
    $('caption').textContent = 'Salt formed: ' + R.salt[v.acid] + (v.leftSolid > 0.005 ? '; ' + f(v.leftSolid, 2) + ' g ' + R.solid + ' left over' : '');
    var ins;
    if (v.rx === 'zn') ins = 'Zinc displaces hydrogen from the acid. H₂ is identified because it <strong>burns with a pop</strong>. All acids give H⁺ ions, so HCl and H₂SO₄ behave alike; H₂SO₄ gives 2 H⁺ per formula unit, so at the same concentration it can make twice the gas.';
    else if (v.rx === 'carb' || v.rx === 'hcarb') ins = 'Every metal carbonate and hydrogencarbonate gives <strong>salt + carbon dioxide + water</strong> with an acid. CO₂ turns limewater milky (CaCO₃ forms); excess CO₂ clears it again as soluble Ca(HCO₃)₂ forms. ' + (v.rx === 'carb' ? 'One Na₂CO₃ uses 2 H⁺.' : 'One NaHCO₃ uses only 1 H⁺, so the same acid releases twice as much CO₂.');
    else if (v.rx === 'naoh') ins = 'In <strong>neutralisation</strong> H⁺ + OH⁻ → H₂O. The pH moves towards 7 and heat is given out (about ' + f(v.heat, 2) + ' kJ here). ' + (v.pH > 7.5 ? 'Excess NaOH now makes the solution basic.' : v.pH < 6.5 ? 'Acid is still in excess: add more base to reach pH 7.' : 'You are close to the exact neutral point.');
    else if (v.rx === 'cuo') ins = 'Metal oxides react with acids just as bases do, giving <strong>salt + water</strong>, so metal oxides are <strong>basic oxides</strong>. Black copper(II) oxide dissolves to give a blue-green copper salt solution.';
    else ins = 'Some metals also react with bases: zinc and sodium hydroxide give <strong>sodium zincate</strong> and hydrogen. Not every metal does this. (Bases also react with non-metal oxides such as CO₂, so non-metal oxides are acidic.)';
    $('insight').innerHTML = ins + (v.leftSolid > 0.005 && v.react > 0 ? ' Here the solution is the limiting reactant, so extra solid is left over.' : '');
    if (restart) { prog = 0; bubbles = []; }
    if (reduce) { prog = 1; drawModel(v); }
    drawInvestigation();
  }

  function frame(ts) {
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; t += dt;
    var v = val();
    if (prog < 1) prog = Math.min(1, prog + dt * (0.12 + 0.12 * v.c));
    if (!$('explore').hidden) {
      var r = $('model').getBoundingClientRect();
      if (r.width && r.height) {
        var T = tubeGeom(r.width, r.height, v.vol);
        if (v.R.gas && v.react > 0 && prog < 1) for (var n = 0; n < 2; n++) bubbles.push({ x: T.tx + (Math.random() - 0.5) * T.tw * 0.7, y: T.bot - T.tw * 0.3, r: 2 + Math.random() * 3 });
        bubbles = bubbles.filter(function (b) { b.y -= dt * 90; return b.y > T.liqTop; });
        drawModel(v);
      }
    }
    requestAnimationFrame(frame);
  }

  ['rx', 'acid', 'c', 'v', 'm'].forEach(function (id) { $(id).addEventListener('input', function () { update(true); }); $(id).addEventListener('change', function () { update(true); }); });
  $('rerun').addEventListener('click', function () { update(true); });
  ['irx', 'ic', 'im'].forEach(function (id) { $(id).addEventListener('input', function () { update(false); }); $(id).addEventListener('change', function () { update(false); }); });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      update(false);
    });
  });

  var trials = [];
  function render() {
    var body = $('trials'); body.textContent = '';
    if (!trials.length) { var td = body.insertRow().insertCell(); td.colSpan = 7; td.textContent = 'No readings yet'; return; }
    trials.forEach(function (x, i) {
      var tr = body.insertRow();
      [i + 1, x.R.solid, x.c, x.m, f(x.gasML, 0), x.limiting, f(x.pH, 1)].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    var v = ival(); trials.push(v); if (trials.length > 8) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked');
    var same = trials.filter(function (x) { return x.rx === v.rx && x.c === v.c; }).sort(function (a, b) { return a.m - b.m; });
    var msg = 'Trial recorded: ' + f(v.gasML, 0) + ' mL of gas; limiting reactant: ' + v.limiting + '.';
    if (same.length >= 3) {
      var lo = same[0], hi = same[same.length - 1];
      var levelled = same.some(function (x) { return x.limiting.indexOf('HCl') === 0; });
      msg = 'From ' + lo.m + ' g to ' + hi.m + ' g, gas went from ' + f(lo.gasML, 0) + ' to ' + f(hi.gasML, 0) + ' mL. ' +
        (levelled ? 'The volume levelled off once the HCl was used up. ' : 'So far the solid was always limiting: add more solid to see the levelling off. ') +
        (pick ? (pick.value === 'level' ? 'Your prediction matches.' : 'Compare with your prediction: gas rises only until the acid runs out.') : 'Choose a prediction to compare.');
    } else if (!pick) msg += ' Choose a prediction too.';
    else msg += ' Record ' + (3 - same.length) + ' more mass(es) at this concentration.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });

  window.addEventListener('resize', function () { update(false); });
  update(true);
  if (!reduce) requestAnimationFrame(frame);
})();
