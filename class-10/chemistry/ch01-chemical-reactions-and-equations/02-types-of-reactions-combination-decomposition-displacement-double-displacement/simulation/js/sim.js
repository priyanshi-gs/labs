(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Species: f formula, n coefficient, M molar mass (g/mol), c bar colour, st state symbol
  function S(f, n, M, c, st) { return { f: f, n: n, M: M, c: c, st: st }; }
  var TYPES = { comb: 'Combination', dec: 'Decomposition', disp: 'Displacement', dd: 'Double displacement' };
  var RX = [
    { t: 'comb', name: 'Quicklime + water (slaking)', r: [S('CaO', 1, 56, '#e8e4d8', 's'), S('H₂O', 1, 18, '#9cc9f0', 'l')], p: [S('Ca(OH)₂', 1, 74, '#f4f4f4', 'aq')],
      cond: 'none', energy: 'Exothermic – beaker becomes hot', obs: 'Hissing, much heat; slaked lime forms', v: { sol: ['#d7ebfb', '#eef0f2'], solid: ['#e8e4d8', null], heat: 1 } },
    { t: 'comb', name: 'Burning magnesium ribbon', r: [S('Mg', 2, 24, '#b8bec6', 's'), S('O₂', 1, 32, '#cfe6ff', 'g')], p: [S('MgO', 2, 40, '#fafafa', 's')],
      cond: 'burn', energy: 'Exothermic – dazzling white flame', obs: 'Dazzling white light; white powder (MgO)', v: { strip: ['#b8bec6', '#ffffff'], flame: 1 } },
    { t: 'comb', name: 'Burning coal (carbon)', r: [S('C', 1, 12, '#333333', 's'), S('O₂', 1, 32, '#cfe6ff', 'g')], p: [S('CO₂', 1, 44, '#c9d3dd', 'g')],
      cond: 'burn', energy: 'Exothermic – heat and light', obs: 'Coal glows red and burns away; CO₂ gas', v: { solid: ['#333333', null], glow: 1, gas: '#c9d3dd' } },
    { t: 'dec', name: 'Heating ferrous sulphate crystals', r: [S('FeSO₄', 2, 152, '#a8d5a2', 's')], p: [S('Fe₂O₃', 1, 160, '#8b3a1e', 's'), S('SO₂', 1, 64, '#e9e3b4', 'g'), S('SO₃', 1, 80, '#ddd6a6', 'g')],
      cond: 'heat', energy: 'Endothermic – thermal decomposition', obs: 'Green crystals turn reddish-brown; smell of burning sulphur', v: { solid: ['#a8d5a2', '#8b3a1e'], gas: '#efe9c0', tube: 1 } },
    { t: 'dec', name: 'Heating limestone (CaCO₃)', r: [S('CaCO₃', 1, 100, '#f0ede4', 's')], p: [S('CaO', 1, 56, '#e8e4d8', 's'), S('CO₂', 1, 44, '#c9d3dd', 'g')],
      cond: 'heat', energy: 'Endothermic – thermal decomposition', obs: 'White solid stays white; CO₂ given off (quicklime made)', v: { solid: ['#f0ede4', '#e2ddd0'], gas: '#d5dde6', tube: 1 } },
    { t: 'dec', name: 'Heating lead nitrate', r: [S('Pb(NO₃)₂', 2, 331, '#f6f6f6', 's')], p: [S('PbO', 2, 223, '#e8c35a', 's'), S('NO₂', 4, 46, '#b5531f', 'g'), S('O₂', 1, 32, '#cfe6ff', 'g')],
      cond: 'heat', energy: 'Endothermic – thermal decomposition', obs: 'Brown fumes of NO₂; yellow lead oxide left', v: { solid: ['#f6f6f6', '#e8c35a'], gas: '#b5531f', tube: 1 } },
    { t: 'dec', name: 'Silver chloride in sunlight', r: [S('AgCl', 2, 143.5, '#f7f7f7', 's')], p: [S('Ag', 2, 108, '#6e6e6e', 's'), S('Cl₂', 1, 71, '#d6e88a', 'g')],
      cond: 'light', energy: 'Endothermic – photolytic decomposition', obs: 'White AgCl turns grey (used in B/W photography)', v: { dish: ['#f7f7f7', '#6e6e6e'] } },
    { t: 'dec', name: 'Electrolysis of water', r: [S('H₂O', 2, 18, '#9cc9f0', 'l')], p: [S('H₂', 2, 2, '#ffd3d3', 'g'), S('O₂', 1, 32, '#cfe6ff', 'g')],
      cond: 'electric', energy: 'Endothermic – electrolytic decomposition', obs: 'Gas at cathode (H₂) is twice the volume at anode (O₂)', v: { electro: 1 } },
    { t: 'disp', name: 'Iron nail in copper sulphate', r: [S('Fe', 1, 56, '#7d848c', 's'), S('CuSO₄', 1, 159.5, '#2f7fd0', 'aq')], p: [S('FeSO₄', 1, 152, '#b9dcae', 'aq'), S('Cu', 1, 63.5, '#b5652b', 's')],
      cond: 'none', energy: 'Fe is more reactive than Cu', obs: 'Nail gets brown coating; blue solution fades to pale green', v: { sol: ['#3d8fdc', '#cfe7c4'], strip: ['#7d848c', '#b5652b'] } },
    { t: 'disp', name: 'Zinc in copper sulphate', r: [S('Zn', 1, 65, '#a9b3bb', 's'), S('CuSO₄', 1, 159.5, '#2f7fd0', 'aq')], p: [S('ZnSO₄', 1, 161, '#eef3f6', 'aq'), S('Cu', 1, 63.5, '#b5652b', 's')],
      cond: 'none', energy: 'Zn is more reactive than Cu', obs: 'Red-brown copper deposits; blue colour disappears', v: { sol: ['#3d8fdc', '#eef4f8'], strip: ['#a9b3bb', '#b5652b'] } },
    { t: 'dd', name: 'Sodium sulphate + barium chloride', r: [S('Na₂SO₄', 1, 142, '#e5eef6', 'aq'), S('BaCl₂', 1, 208, '#dfe8f0', 'aq')], p: [S('BaSO₄', 1, 233, '#ffffff', 's'), S('NaCl', 2, 58.5, '#d8e4ee', 'aq')],
      cond: 'none', energy: 'Ions exchanged – precipitation', obs: 'White precipitate of BaSO₄ settles', v: { sol: ['#e3eef8', '#e3eef8'], ppt: '#ffffff', milky: '#f4f6f8' } },
    { t: 'dd', name: 'Lead nitrate + potassium iodide', r: [S('Pb(NO₃)₂', 1, 331, '#e5eef6', 'aq'), S('KI', 2, 166, '#dfe8f0', 'aq')], p: [S('PbI₂', 1, 461, '#f2c40f', 's'), S('KNO₃', 2, 101, '#d8e4ee', 'aq')],
      cond: 'none', energy: 'Ions exchanged – precipitation', obs: 'Bright yellow precipitate of PbI₂', v: { sol: ['#e3eef8', '#e3eef8'], ppt: '#f2c40f', milky: '#f7e58a' } }
  ];
  var sel = $('rx');
  Object.keys(TYPES).forEach(function (k) {
    var og = document.createElement('optgroup'); og.label = TYPES[k];
    RX.forEach(function (r, i) { if (r.t === k) { var o = document.createElement('option'); o.value = i; o.textContent = r.name; og.appendChild(o); } });
    sel.appendChild(og);
  });

  function f(x, d) { return Number(x.toFixed(d)).toString(); }
  function coef(n) { return n === 1 ? '' : n; }
  function side(a) { return a.map(function (s) { return coef(s.n) + s.f + '(' + s.st + ')'; }).join(' + '); }
  var COND = { heat: 'Heat', light: 'Sunlight', electric: 'Electricity', burn: 'Burn', none: '' };

  var prog = 0, playing = false, T = 0;
  function val() {
    var r = RX[+sel.value], m = +$('x').value, p = +$('y').value / 100;
    var xi = m / (r.r[0].n * r.r[0].M);           // extent of reaction (mol)
    var ms = function (s) { return xi * s.n * s.M; };
    var rm = r.r.reduce(function (a, s) { return a + ms(s); }, 0), pm = r.p.reduce(function (a, s) { return a + ms(s); }, 0);
    return { r: r, m: m, p: p, xi: xi, ms: ms, rm: rm, pm: pm };
  }

  function resize(c) {
    var r = c.getBoundingClientRect(); if (!r.width || !r.height) return null;
    var d = Math.min(window.devicePixelRatio || 1, 2), w = r.width, h = r.height;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    var g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return { g: g, w: w, h: h };
  }
  function hex(c) { var n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) { var x = hex(a), y = hex(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join(',') + ')'; }
  function rr(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function label(g, t, x, y, col, size, align) { g.fillStyle = col || '#182c46'; g.font = '700 ' + (size || 12) + 'px system-ui'; g.textAlign = align || 'center'; g.fillText(t, x, y); }

  function bubbles(g, x0, x1, yb, yt, col, n, rate) {
    g.fillStyle = col; g.strokeStyle = 'rgba(0,33,71,.25)'; g.lineWidth = 1;
    for (var i = 0; i < n; i++) {
      var ph = ((T * rate * 0.6 + i * 0.37) % 1), x = x0 + ((i * 53) % 97) / 97 * (x1 - x0) + Math.sin(T * 3 + i) * 3;
      var y = yb - ph * (yb - yt); g.beginPath(); g.arc(x, y, 2 + (i % 3), 0, 7); g.fill(); g.stroke();
    }
  }
  function flame(g, x, y, s, col) {
    var fl = 1 + (reduce ? 0 : Math.sin(T * 14) * 0.08);
    g.fillStyle = col || '#ff9d2e'; g.beginPath(); g.moveTo(x - s * 0.5, y); g.quadraticCurveTo(x - s * 0.6, y - s * fl, x, y - s * 1.8 * fl); g.quadraticCurveTo(x + s * 0.6, y - s * fl, x + s * 0.5, y); g.fill();
    g.fillStyle = '#5aa0ff'; g.beginPath(); g.ellipse(x, y - s * 0.35, s * 0.22, s * 0.4, 0, 0, 7); g.fill();
  }

  function drawVessel(g, x, y, w, h, v) {
    var r = v.r, V = r.v, p = v.p, act = (playing || (p > 0 && p < 1)) && !reduce;
    var cx = x + w / 2, bw = Math.min(w * 0.42, 150), bh = Math.min(h * 0.6, 190), bx = cx - bw / 2, by = y + h * 0.18;
    g.lineWidth = 2; g.strokeStyle = '#7c8ea3';
    if (V.tube) { // boiling tube held over a burner
      var tw = bw * 0.38, th = bh * 0.8, tx = cx - tw / 2;
      g.fillStyle = 'rgba(255,255,255,.7)'; rr(g, tx, by, tw, th, tw / 2); g.fill(); g.stroke();
      g.fillStyle = mix(V.solid[0], V.solid[1], p); rr(g, tx + 3, by + th * 0.72, tw - 6, th * 0.26, tw / 2 - 3); g.fill();
      if (act) bubbles(g, tx + 6, tx + tw - 6, by + th * 0.7, by - 30, V.gas, 7, 1);
      if (p > 0.05) { g.fillStyle = V.gas; g.globalAlpha = 0.5 * Math.min(1, p * 2); g.beginPath(); g.ellipse(cx, by - 16, tw * 0.9, 12, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
      g.fillStyle = '#556'; g.fillRect(cx - 9, by + th + 30, 18, 26); flame(g, cx, by + th + 30, 15);
      g.fillStyle = '#8a6d4b'; g.fillRect(tx + tw, by + 10, 40, 6); label(g, 'tongs', tx + tw + 44, by + 16, '#63758b', 11, 'left');
      label(g, 'burner', cx + 16, by + th + 50, '#63758b', 11, 'left');
    } else if (V.dish) { // china dish in sunlight
      var sunx = x + Math.max(30, w * 0.16), suny = y + 30;
      g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(sunx, suny, 16, 0, 7); g.fill();
      g.strokeStyle = 'rgba(241,184,36,.55)'; for (var k = 0; k < 5; k++) { g.beginPath(); g.moveTo(sunx + 18, suny + 8 + k * 4); g.lineTo(cx - 30 + k * 15, by + bh * 0.68); g.stroke(); }
      g.fillStyle = '#e7ecf2'; g.strokeStyle = '#7c8ea3'; g.beginPath(); g.ellipse(cx, by + bh * 0.75, bw * 0.6, 22, 0, 0, Math.PI); g.fill(); g.stroke();
      g.fillStyle = mix(V.dish[0], V.dish[1], p); g.beginPath(); g.ellipse(cx, by + bh * 0.75, bw * 0.5, 9, 0, 0, 7); g.fill(); g.strokeStyle = '#bbb'; g.lineWidth = 1; g.stroke();
      label(g, 'Sunlight', sunx, suny + 32, '#a77a00', 12); label(g, 'AgCl in china dish', cx, by + bh * 0.75 + 40, '#63758b', 11);
    } else if (V.electro) { // electrolysis: two inverted tubes
      g.fillStyle = '#d7ebfb'; rr(g, bx, by + bh * 0.35, bw, bh * 0.65, 8); g.fill(); g.stroke();
      var tw2 = bw * 0.22, th2 = bh * 0.7;
      [[-1, 'H₂ (cathode −)', 2], [1, 'O₂ (anode +)', 1]].forEach(function (q) {
        var tx2 = cx + q[0] * bw * 0.24 - tw2 / 2, gas = th2 * 0.45 * p * q[2] / 2;
        g.fillStyle = '#d7ebfb'; g.strokeStyle = '#7c8ea3'; g.lineWidth = 2; rr(g, tx2, by, tw2, th2, 6); g.fill(); g.stroke();
        g.fillStyle = '#ffffff'; g.fillRect(tx2 + 2, by + 2, tw2 - 4, gas);
        if (act) bubbles(g, tx2 + 4, tx2 + tw2 - 4, by + th2, by + gas + 4, '#ffffff', 4 * q[2], 1.2);
        g.strokeStyle = '#333'; g.beginPath(); g.moveTo(tx2 + tw2 / 2, by + th2); g.lineTo(tx2 + tw2 / 2, by + bh + 30); g.lineTo(cx + q[0] * 18, by + bh + 30); g.stroke();
        label(g, q[1], tx2 + tw2 / 2, by - 8, '#182c46', 11);
      });
      g.fillStyle = '#334'; g.fillRect(cx - 18, by + bh + 22, 36, 16); label(g, 'battery', cx, by + bh + 54, '#63758b', 11);
      label(g, 'Volume ratio H₂ : O₂ = 2 : 1', cx, by + bh + 70, '#1f74d6', 11);
    } else if (V.flame) { // magnesium ribbon held in tongs over watch-glass
      var sLen = bh * 0.45 * (1 - p * 0.85), tipY = by + bh * 0.65 - sLen;
      g.fillStyle = '#8a6d4b'; g.fillRect(cx - 3, by + bh * 0.65, 6, bh * 0.3);
      g.fillStyle = V.strip[0]; g.fillRect(cx - 3, tipY, 6, sLen);
      if (p > 0 && p < 1 || playing) { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(cx, tipY, 16 + (reduce ? 0 : Math.sin(T * 20) * 3), 0, 7); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.stroke(); }
      g.fillStyle = '#e7ecf2'; g.strokeStyle = '#7c8ea3'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, by + bh + 8, bw * 0.5, 9, 0, 0, Math.PI); g.fill(); g.stroke();
      g.fillStyle = '#fafafa'; g.strokeStyle = '#bbb'; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, by + bh + 8, 4 + bw * 0.4 * p, 4, 0, 0, 7); g.fill(); g.stroke();
      label(g, 'Mg ribbon in tongs → MgO on watch-glass', cx, by + bh + 34, '#63758b', 11);
    } else if (V.solid && !V.sol) { // coal on a deflagrating spoon
      var sz = 16 * (1 - p * 0.9) + 2, cy0 = by + bh * 0.6;
      g.fillStyle = (p > 0 && p < 1) ? mix('#333333', '#ff5a1f', 0.5 + 0.4 * Math.sin(T * 6)) : '#333333';
      g.beginPath(); g.arc(cx, cy0, sz, 0, 7); g.fill();
      g.strokeStyle = '#666'; g.beginPath(); g.moveTo(cx, cy0 + sz); g.lineTo(cx, by + bh + 20); g.stroke();
      if (p > 0 && p < 1 || playing) { flame(g, cx, cy0 - sz + 6, 12, '#ff7a2e'); if (act) bubbles(g, cx - 20, cx + 20, cy0 - 20, by, V.gas, 6, 0.8); }
      label(g, 'Coal burning in air (O₂)', cx, by + bh + 40, '#63758b', 11);
    } else { // beaker with solution
      var ly = by + bh * 0.3;
      g.fillStyle = mix(V.sol[0], V.sol[1], p); g.fillRect(bx + 2, ly, bw - 4, by + bh - ly - 2);
      if (V.milky) { g.globalAlpha = 0.6 * Math.sin(Math.PI * Math.min(1, p * 1.3)); g.fillStyle = V.milky; g.fillRect(bx + 2, ly, bw - 4, by + bh - ly - 2); g.globalAlpha = 1; }
      if (V.ppt && p > 0) { g.fillStyle = V.ppt; g.strokeStyle = 'rgba(120,120,120,.4)'; g.lineWidth = 1; var ph2 = p * bh * 0.16; rr(g, bx + 3, by + bh - ph2 - 2, bw - 6, ph2, 3); g.fill(); g.stroke(); label(g, 'precipitate', bx + bw + 6, by + bh - 4, '#63758b', 11, 'left'); }
      if (V.solid) { // CaO lumps
        g.fillStyle = V.solid[0]; var lumps = Math.round(6 * (1 - p)); for (var i = 0; i < lumps; i++) { g.beginPath(); g.arc(bx + bw * (0.18 + i * 0.13), by + bh - 12, 8, 0, 7); g.fill(); }
        if (act) bubbles(g, bx + 10, bx + bw - 10, by + bh - 10, ly, '#ffffff', 10, 1.5);
        if (V.heat && p > 0.1) { g.strokeStyle = '#dc143c'; g.lineWidth = 2; for (var j = 0; j < 3; j++) { var hx = bx + bw * (0.3 + j * 0.2); g.beginPath(); g.moveTo(hx, by - 4); g.bezierCurveTo(hx - 8, by - 14, hx + 8, by - 22, hx, by - 32); g.stroke(); } label(g, 'HOT', cx, by - 38, '#dc143c', 12); }
      }
      if (V.strip) {
        var sx = cx - 7, sTop = by - 26, sL = bh * 0.9;
        g.fillStyle = V.strip[0]; g.fillRect(sx, sTop, 14, sL);
        g.globalAlpha = p; g.fillStyle = V.strip[1]; g.fillRect(sx - 1, ly, 16, sTop + sL - ly); g.globalAlpha = 1;
        g.strokeStyle = '#555'; g.lineWidth = 1; g.strokeRect(sx, sTop, 14, sL);
        label(g, r.r[0].f + ' strip', sx - 6, sTop + 12, '#1f74d6', 11, 'right');
      }
      g.strokeStyle = '#7c8ea3'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by + bh); g.lineTo(bx + bw, by + bh); g.lineTo(bx + bw, by); g.stroke();
    }
    label(g, TYPES[r.t] + ' reaction', cx, y + 4, '#dc143c', 14);
  }

  function drawBars(g, x, y, w, h, v) {
    var all = v.r.r.map(function (s) { return { s: s, m: v.ms(s) * (1 - v.p), R: 1 }; }).concat(v.r.p.map(function (s) { return { s: s, m: v.ms(s) * v.p, R: 0 }; }));
    var max = Math.max(v.rm, 1), n = all.length, gap = 8, bw = Math.max(10, Math.min(46, (w - 30 - gap * (n + 1)) / n)), base = y + h - 34, top = y + 22;
    label(g, 'Mass of each substance (g) · total ' + f(v.rm, 2) + ' g', x + w / 2, y + 12, '#002147', 12);
    g.strokeStyle = '#c3cfdc'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 10, base); g.lineTo(x + w - 10, base); g.stroke();
    var tot = n * bw + (n - 1) * gap, x0 = x + (w - tot) / 2;
    all.forEach(function (o, i) {
      var bx = x0 + i * (bw + gap), bh = Math.max(0, (base - top - 14) * o.m / max);
      g.fillStyle = o.s.c; g.strokeStyle = o.R ? '#1f74d6' : '#dc143c'; g.lineWidth = 1.5;
      g.fillRect(bx, base - bh, bw, bh); g.strokeRect(bx, base - bh, bw, bh);
      label(g, f(o.m, 1), bx + bw / 2, base - bh - 4, '#182c46', 10);
      label(g, o.s.f, bx + bw / 2, base + 14, o.R ? '#1f74d6' : '#dc143c', 11);
      label(g, o.R ? 'reactant' : 'product', bx + bw / 2, base + 27, '#63758b', 9);
    });
  }

  function drawModel(v) {
    var c = resize($('model')); if (!c) return; var g = c.g, w = c.w, h = c.h;
    g.clearRect(0, 0, w, h);
    if (w > 640) { drawVessel(g, 0, 30, w * 0.55, h - 60, v); drawBars(g, w * 0.55, h * 0.24, w * 0.43, h * 0.68, v); }
    else { drawVessel(g, 0, 26, w, h * 0.58, v); drawBars(g, 0, h * 0.6, w, h * 0.4, v); }
  }

  function update() {
    var v = val(), r = v.r;
    $('xout').textContent = f(v.m, 1) + ' g ' + r.r[0].f;
    $('yout').textContent = Math.round(v.p * 100) + ' %';
    var cond = COND[r.cond] ? ' —[' + COND[r.cond] + ']→ ' : ' → ';
    $('equation').innerHTML = side(r.r) + cond + side(r.p) + '<br><span style="font-weight:600">' +
      r.r.map(function (s) { return f(v.ms(s), 2) + ' g'; }).join(' + ') + ' → ' + r.p.map(function (s) { return f(v.ms(s), 2) + ' g'; }).join(' + ') + '</span>';
    $('r1').textContent = TYPES[r.t];
    $('r2').textContent = r.energy;
    $('r3').textContent = f(v.rm * (1 - v.p), 2) + ' g';
    $('r4').textContent = f(v.pm * v.p, 2) + ' g';
    $('r5').textContent = f(v.rm, 2) + ' g (conserved)';
    $('state').textContent = v.p === 0 ? 'Not started' : (v.p < 1 ? 'Reacting… ' : '') + r.obs;
    $('caption').textContent = r.name + ' · ' + f(v.xi, 3) + ' mol of reaction';
    var ins = {
      comb: 'Two or more reactants join to form a <strong>single product</strong> (A + B → AB).',
      dec: 'A single reactant breaks down into <strong>two or more simpler products</strong> (AB → A + B), using energy as ' + (COND[r.cond] || '').toLowerCase() + '.',
      disp: 'A <strong>more reactive metal</strong> pushes a less reactive metal out of its salt solution (A + BC → AC + B).',
      dd: 'Two compounds <strong>exchange ions</strong> (AB + CD → AD + CB); an insoluble <strong>precipitate</strong> forms.'
    }[r.t];
    var stage = v.p === 0 ? ' Press <strong>Run reaction</strong> or drag the progress slider.' : v.p < 1 ? ' Reactant bars shrink exactly as product bars grow.' : ' Reaction complete: all ' + f(v.rm, 2) + ' g of reactants became ' + f(v.pm, 2) + ' g of products.';
    $('insight').innerHTML = ins + stage + ' Mass is conserved because atoms are only rearranged; doubling the starting mass doubles every product mass.';
    if (reduce || !playing) drawModel(v);
  }
  function stopPlay() { playing = false; $('play').textContent = 'Run reaction'; }
  $('play').addEventListener('click', function () {
    if (playing) { stopPlay(); return; }
    if (+$('y').value >= 100) $('y').value = 0;
    if (reduce) { $('y').value = 100; update(); return; }
    playing = true; $('play').textContent = 'Pause'; prog = +$('y').value;
  });
  ['x', 'y'].forEach(function (id) { $(id).addEventListener('input', function () { if (id === 'y') stopPlay(); update(); }); });
  sel.addEventListener('change', function () { stopPlay(); $('y').value = 0; update(); });

  // ---------------- Investigate: reactivity series & displacement ----------------
  var SERIES = ['K', 'Na', 'Ca', 'Mg', 'Al', 'Zn', 'Fe', 'Pb', 'H', 'Cu', 'Hg', 'Ag', 'Au'];
  var METAL = { Zn: { n: 'Zinc', c: '#a9b3bb' }, Fe: { n: 'Iron', c: '#7d848c' }, Pb: { n: 'Lead', c: '#6f7682' }, Cu: { n: 'Copper', c: '#b5652b' }, Ag: { n: 'Silver', c: '#8f949a' } };
  var SALT = { Cu: { f: 'CuSO₄', c: '#3d8fdc', a: 'SO4' }, Fe: { f: 'FeSO₄', c: '#cfe7c4', a: 'SO4' }, Zn: { f: 'ZnSO₄', c: '#eef4f8', a: 'SO4' }, Ag: { f: 'AgNO₃', c: '#eef4f8', a: 'NO3' } };
  var NEWCOL = { Zn: '#eef4f8', Fe: '#cfe7c4', Pb: '#eef4f8', Cu: '#3d8fdc' };
  function test(m, s) {
    var go = SERIES.indexOf(m) < SERIES.indexOf(s), salt = SALT[s];
    var o = { m: m, s: s, go: go, sf: salt.f };
    if (!go) { o.eq = 'No reaction'; o.obs = m === s ? 'Same metal – nothing to displace' : METAL[m].n + ' is below ' + METAL[s].n + ' – no change'; o.col = salt.c; return o; }
    if (salt.a === 'SO4') { o.prod = m + 'SO₄ + ' + s; o.eq = m + '(s) + ' + salt.f + '(aq) → ' + m + 'SO₄' + (m === 'Pb' ? '(s)' : '(aq)') + ' + ' + s + '(s)'; }
    else { o.prod = m + '(NO₃)₂ + 2Ag'; o.eq = m + '(s) + 2AgNO₃(aq) → ' + m + '(NO₃)₂(aq) + 2Ag(s)'; }
    o.col = NEWCOL[m];
    var coat = { Cu: 'red-brown copper', Fe: 'dark grey iron', Ag: 'shiny grey silver' }[s];
    var colTxt = { Cu: 'turns blue', Fe: 'turns pale green', Zn: 'becomes colourless', Pb: 'becomes colourless' }[m];
    o.obs = 'Coating of ' + coat + '; solution ' + (salt.c === o.col ? 'stays colourless' : colTxt) + (m === 'Pb' && s !== 'Ag' ? ' (insoluble PbSO₄ coats the strip, so it soon stops)' : '');
    o.coat = METAL[s].c;
    return o;
  }
  var trials = [], iT = 0;
  function drawInvestigation() {
    var c = resize($('investigation')); if (!c) return; var g = c.g, w = c.w, h = c.h;
    g.clearRect(0, 0, w, h);
    var o = test($('im').value, $('is').value);
    var n = SERIES.length, cw = Math.min(46, (w - 24) / n), sx = (w - cw * n) / 2;
    label(g, 'Reactivity series (most → least reactive)', w / 2, 22, '#002147', 12);
    SERIES.forEach(function (e, i) {
      var hl = e === o.m ? '#1f74d6' : e === o.s ? '#dc143c' : null;
      g.fillStyle = hl || (e === 'H' ? '#fff4c8' : '#edf3fa'); rr(g, sx + i * cw + 1, 32, cw - 2, 28, 5); g.fill();
      label(g, e, sx + i * cw + cw / 2, 51, hl ? '#fff' : '#182c46', cw < 26 ? 10 : 12);
    });
    var im = SERIES.indexOf(o.m), is = SERIES.indexOf(o.s), ay = 72;
    if (im !== is) { g.strokeStyle = o.go ? '#1a8a3a' : '#dc143c'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx + im * cw + cw / 2, 62); g.lineTo(sx + im * cw + cw / 2, ay); g.lineTo(sx + is * cw + cw / 2, ay); g.lineTo(sx + is * cw + cw / 2, 62); g.stroke(); }
    label(g, o.go ? 'metal is higher → it displaces' : 'metal is not higher → no displacement', w / 2, ay + 18, o.go ? '#1a8a3a' : '#dc143c', 12);
    var bw = Math.min(w * 0.4, 170), bh = Math.min(h * 0.42, 200), bx = w / 2 - bw / 2, by = Math.max(130, h * 0.3), ly = by + bh * 0.25;
    var p = o.go ? (reduce ? 1 : Math.min(1, iT / 4)) : 0;
    g.fillStyle = mix(SALT[o.s].c, o.col, p); g.fillRect(bx + 2, ly, bw - 4, by + bh - ly - 2);
    var stx = w / 2 - 9, sTop = by - 30, sLen = bh * 0.92;
    g.fillStyle = METAL[o.m].c; g.fillRect(stx, sTop, 18, sLen);
    if (o.go) { g.globalAlpha = p; g.fillStyle = o.coat; g.fillRect(stx - 2, ly, 22, sTop + sLen - ly); g.globalAlpha = 1; }
    g.strokeStyle = '#444'; g.lineWidth = 1; g.strokeRect(stx, sTop, 18, sLen);
    g.strokeStyle = '#7c8ea3'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by + bh); g.lineTo(bx + bw, by + bh); g.lineTo(bx + bw, by); g.stroke();
    label(g, METAL[o.m].n + ' strip', stx - 8, sTop + 12, '#1f74d6', 12, 'right');
    label(g, o.sf, bx + bw + 6, ly + 20, '#dc143c', 12, 'left');
    label(g, o.eq, w / 2, by + bh + 26, '#002147', w < 420 ? 10 : 13);
    label(g, o.obs, w / 2, by + bh + 46, '#63758b', w < 520 ? 9 : 12);
    if (trials.length) label(g, 'Trials recorded: ' + trials.length + ' (' + trials.filter(function (t) { return t.go; }).length + ' showed displacement)', w / 2, h - 12, '#182c46', 11);
  }
  function render() {
    var tb = $('trials'); tb.innerHTML = '';
    if (!trials.length) { tb.innerHTML = '<tr><td colspan="6">No readings yet</td></tr>'; return; }
    trials.forEach(function (t, i) { var tr = tb.insertRow(); [i + 1, METAL[t.m].n, t.sf, t.go ? 'Yes' : 'No', t.go ? t.prod : '—', t.obs].forEach(function (c) { tr.insertCell().textContent = String(c); }); });
  }
  $('record').addEventListener('click', function () {
    var o = test($('im').value, $('is').value); trials.push(o); if (trials.length > 10) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked');
    var msg = 'Trial recorded: ' + METAL[o.m].n + ' in ' + o.sf + ' — ' + (o.go ? 'displacement occurs.' : 'no reaction.');
    var a = trials.filter(function (t) { return t.m === 'Fe' && t.s === 'Cu'; }).pop(), b = trials.filter(function (t) { return t.m === 'Cu' && t.s === 'Fe'; }).pop();
    if (a && b) msg = 'Fe displaces Cu from CuSO₄, but Cu cannot displace Fe from FeSO₄, so iron is more reactive than copper. ' +
      (pick ? (pick.value === 'no' ? 'Your prediction was correct.' : 'Your prediction was not supported: copper is lower in the series.') : 'Choose a prediction to compare.');
    else if (o.m === 'Cu' && o.s === 'Fe' && pick) msg += pick.value === 'no' ? ' This matches your prediction. Now try Fe in CuSO₄.' : ' This does not match your prediction. Now try Fe in CuSO₄.';
    else if (!pick) msg += ' Choose a prediction too.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });
  ['im', 'is'].forEach(function (id) { $(id).addEventListener('change', function () { iT = 0; drawInvestigation(); }); });

  document.querySelectorAll('.tabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.tabs button').forEach(function (x) { var on = x === b; x.setAttribute('aria-selected', on ? 'true' : 'false'); $(x.dataset.page).hidden = !on; });
      iT = 0; update(); drawInvestigation();
    });
  });
  window.addEventListener('resize', function () { update(); drawInvestigation(); });

  var last = 0;
  function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; T += dt; iT += dt;
    if (playing) { prog = Math.min(100, prog + dt * 22); $('y').value = Math.round(prog); if (prog >= 100) stopPlay(); update(); }
    if (!$('explore').hidden) drawModel(val());
    if (!$('investigate').hidden && iT < 4.5) drawInvestigation();
    requestAnimationFrame(frame);
  }
  update(); drawInvestigation();
  if (!reduce) requestAnimationFrame(frame);
})();
