(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;
  // T: typical cycle time (h), k: individuals from one parent after one cycle
  var M = {
    binary: { name: 'Binary fission', org: 'Amoeba', type: 'Unicellular protozoan', T: 4, k: 2,
      stages: ['Nucleus divides', 'Cytoplasm constricts', 'Two daughter cells'],
      info: 'The single cell first divides its <strong>nucleus</strong>, then the cytoplasm pinches into <strong>two equal daughter cells</strong>. In Amoeba the split can happen in any plane; in Leishmania (which has a flagellum) it happens in a definite plane.' },
    multiple: { name: 'Multiple fission', org: 'Plasmodium', type: 'Unicellular protozoan (malarial parasite)', T: 48, k: 16,
      stages: ['Nucleus divides many times', 'Each nucleus gets cytoplasm', 'Many daughter cells released'],
      info: 'The nucleus divides <strong>repeatedly</strong> inside the cell, each nucleus is surrounded by some cytoplasm, and the cell then bursts to release <strong>many daughter cells at once</strong>. Plasmodium does this inside red blood cells about every 48 h.' },
    frag: { name: 'Fragmentation', org: 'Spirogyra', type: 'Simple multicellular alga', T: 24, k: 4,
      stages: ['Mature filament', 'Breaks into fragments', 'Each fragment grows'],
      info: 'A mature filament simply <strong>breaks into pieces</strong>, and every fragment grows into a new filament. This works only because Spirogyra has little cell specialisation: every cell can carry out all life processes.' },
    regen: { name: 'Regeneration', org: 'Planaria', type: 'Multicellular flatworm', T: 48, k: 3,
      stages: ['Whole Planaria', 'Body cut into pieces', 'Pieces regenerate missing parts'],
      info: 'If Planaria is cut, each piece <strong>regenerates</strong> the missing parts using specialised cells that proliferate and <strong>differentiate</strong> into different tissues. It happens only when the body is broken, so regeneration is not the normal way most multicellular organisms reproduce.' },
    bud: { name: 'Budding', org: 'Hydra', type: 'Multicellular cnidarian', T: 48, k: 2,
      stages: ['Bud forms by repeated cell division', 'Bud grows tentacles', 'Mature bud detaches'],
      info: 'Regenerative cells at one spot divide repeatedly to form an outgrowth, the <strong>bud</strong>. It develops into a tiny Hydra and <strong>detaches</strong> when mature; the parent survives. Yeast also reproduces by budding.' },
    veg: { name: 'Vegetative propagation', org: 'Bryophyllum', type: 'Flowering plant', T: 48, k: 6,
      stages: ['Buds in leaf-margin notches', 'Leaf falls on moist soil', 'Each bud grows into a plant'],
      info: 'New plants grow from <strong>roots, stems or leaves</strong>, not seeds. Buds in the notches of a Bryophyllum leaf margin each become a plant. Layering, cutting and grafting (rose, sugarcane, grapes, banana, orange) give plants like the parent, flower and fruit sooner, and let seedless plants be grown.' },
    spore: { name: 'Spore formation', org: 'Rhizopus (bread mould)', type: 'Fungus', T: 24, k: 20,
      stages: ['Hyphae grow on bread', 'Sporangia form on stalks', 'Sporangium bursts, spores spread'],
      info: 'Knob-like <strong>sporangia</strong> on thin stalks contain cells called <strong>spores</strong>. Spores have thick walls that protect them until they land on a moist surface, where they germinate into new hyphae. A real sporangium releases thousands of spores; the slider is capped at 20.' }
  };
  function f(x, d) { return Number(x.toFixed(d)).toString(); }
  function fmtN(n) { return n >= 1e9 ? n.toExponential(2).replace('e+', ' × 10^') : Math.round(n).toLocaleString('en-IN'); }

  function val() {
    var m = $('method').value, T = +$('x').value, k = +$('y').value, t = +$('z').value;
    var c = Math.floor(t / T), N = Math.pow(k, c);
    return { m: m, d: M[m], T: T, k: k, t: t, c: c, N: N, frac: (t % T) / T };
  }

  // read by the 3D view (asex3d.js)
  window.__asexVal = function () { var v = val(); return { v: v, p: reduce ? 0.8 : anim, fmt: fmtN(v.N) }; };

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
  function blob(g, x, y, r, fill, stroke, wob, t) {
    g.beginPath();
    for (var i = 0; i <= 40; i++) {
      var a = i / 40 * TAU, rr = r * (1 + (wob || 0) * Math.sin(a * 5 + (t || 0)));
      if (i) g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); else g.moveTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
    }
    g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = 2; g.stroke();
  }
  function nuc(g, x, y, r) { g.fillStyle = '#6b3fa0'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function stageOf(p) { return p < 0.33 ? 0 : p < 0.66 ? 1 : 2; }

  var anim = 0, last = 0;

  function drawMethod(g, v, cx, cy, S, p, fs) {
    var k = v.k, i, a, x, y;
    switch (v.m) {
      case 'binary': {
        var sep = ease((p - 0.55) / 0.35) * S * 0.6, pinch = ease((p - 0.3) / 0.3);
        if (p < 0.6) {
          blob(g, cx, cy, S * 0.6, '#cfe8d6', '#2f7d4a', 0.06, p * 6);
          var nd = ease(p / 0.3) * S * 0.28; nuc(g, cx - nd, cy, S * 0.12); nuc(g, cx + nd, cy, S * 0.12);
          if (pinch > 0) { g.strokeStyle = '#2f7d4a'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy - S * 0.6); g.lineTo(cx, cy - S * 0.6 + pinch * S * 0.55); g.moveTo(cx, cy + S * 0.6); g.lineTo(cx, cy + S * 0.6 - pinch * S * 0.55); g.stroke(); }
          text(g, 'Nucleus', cx, cy - S * 0.75, '#6b3fa0', fs, 'center', true);
        } else for (i = -1; i <= 1; i += 2) { blob(g, cx + i * (S * 0.42 + sep), cy, S * 0.4, '#cfe8d6', '#2f7d4a', 0.07, p * 6 + i); nuc(g, cx + i * (S * 0.42 + sep), cy, S * 0.11); text(g, 'Daughter cell', cx + i * (S * 0.42 + sep), cy - S * 0.55, '#2f7d4a', fs, 'center', true); }
        break;
      }
      case 'multiple': {
        var burst = ease((p - 0.66) / 0.3);
        if (burst <= 0) {
          blob(g, cx, cy, S * 0.65, '#f3dbe0', '#a33b52', 0.02, 0);
          text(g, p < 0.33 ? 'Nucleus divides repeatedly' : 'Cytoplasm surrounds each nucleus', cx, cy - S * 0.8, '#a33b52', fs, 'center', true);
          var shown = Math.max(1, Math.round(k * ease(p / 0.33)));
          for (i = 0; i < shown; i++) { a = i / shown * TAU; var rr = shown > 1 ? S * 0.4 : 0; x = cx + rr * Math.cos(a); y = cy + rr * Math.sin(a); if (p > 0.33) blob(g, x, y, S * 0.12, '#e9eefc', '#5872b8', 0, 0); nuc(g, x, y, S * 0.06); }
        } else {
          for (i = 0; i < k; i++) { a = i / k * TAU; var rd = S * (0.4 + burst * 0.45); x = cx + rd * Math.cos(a); y = cy + rd * Math.sin(a); blob(g, x, y, S * 0.12, '#e9eefc', '#5872b8', 0.05, p * 9 + i); nuc(g, x, y, S * 0.05); }
          text(g, k + ' daughter cells', cx, cy, '#5872b8', fs, 'center', true);
        }
        break;
      }
      case 'frag': {
        var per = 3, cells = k * per, gap = ease((p - 0.33) / 0.3) * S * 0.3, grow = ease((p - 0.66) / 0.3);
        var cw = Math.min(S * 2.8 / cells, S * 0.4) * (1 - grow * 0.35), sc = 1 + grow * 0.7, fragW = per * cw * sc;
        var total = k * fragW + (k - 1) * gap, x0 = cx - total / 2;
        for (i = 0; i < cells; i++) {
          var fi = Math.floor(i / per);
          x = x0 + fi * (fragW + gap) + (i % per) * cw * sc;
          g.fillStyle = '#d6f0c8'; g.strokeStyle = '#3c8a2a'; g.lineWidth = 1.5; g.fillRect(x, cy - S * 0.13, cw * sc, S * 0.26); g.strokeRect(x, cy - S * 0.13, cw * sc, S * 0.26);
          g.strokeStyle = '#2b9a3a'; g.beginPath(); g.moveTo(x + 2, cy - S * 0.08); g.quadraticCurveTo(x + cw * sc / 2, cy + S * 0.2, x + cw * sc - 2, cy - S * 0.08); g.stroke();
        }
        text(g, p < 0.33 ? 'Filament of cells (spiral chloroplasts)' : p < 0.66 ? k + ' fragments' : 'Fragments grow into new filaments', cx, cy - S * 0.35, '#2d6b22', fs, 'center', true);
        break;
      }
      case 'regen': {
        var cut = ease((p - 0.3) / 0.25), reg = ease((p - 0.62) / 0.33), W = S * 2.2, gp = cut * S * 0.35;
        var segW = W / k, full = segW + (W - segW) * reg * 0.5, totalW = k * full + (k - 1) * gp, sx0 = cx - totalW / 2;
        for (i = 0; i < k; i++) {
          var sx = sx0 + i * (full + gp);
          g.fillStyle = '#e8cfa9'; g.strokeStyle = '#8a5a22'; g.lineWidth = 2; g.beginPath(); g.ellipse(sx + full / 2, cy, full / 2, S * 0.2, 0, 0, TAU); g.fill(); g.stroke();
          if (i === 0 || reg > 0.5) { g.fillStyle = '#222'; g.beginPath(); g.arc(sx + full * 0.18, cy - S * 0.06, S * 0.03, 0, TAU); g.fill(); g.beginPath(); g.arc(sx + full * 0.18, cy + S * 0.06, S * 0.03, 0, TAU); g.fill(); }
          if (reg > 0 && reg < 1) { g.fillStyle = 'rgba(255,194,14,.7)'; g.beginPath(); g.arc(sx + full * 0.08, cy, S * 0.08 * reg, 0, TAU); g.fill(); g.beginPath(); g.arc(sx + full * 0.92, cy, S * 0.08 * reg, 0, TAU); g.fill(); }
        }
        if (p > 0.25 && cut < 1) { g.strokeStyle = '#c8102e'; g.setLineDash([4, 4]); for (i = 1; i < k; i++) { x = sx0 + i * (full + gp) - gp / 2; g.beginPath(); g.moveTo(x, cy - S * 0.35); g.lineTo(x, cy + S * 0.35); g.stroke(); } g.setLineDash([]); }
        text(g, p < 0.3 ? 'Eye spots at head end' : p < 0.62 ? 'Cut into ' + k + ' pieces' : 'New cells (yellow) form missing head/tail', cx, cy - S * 0.4, '#8a5a22', fs, 'center', true);
        break;
      }
      case 'bud': {
        var by = cy + S * 0.62, hx = cx - S * 0.35;
        g.strokeStyle = '#7a6a4a'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - S * 1.3, by); g.lineTo(cx + S * 1.3, by); g.stroke();
        g.fillStyle = '#9ad1c4'; g.strokeStyle = '#1f6f5c';
        g.beginPath(); g.ellipse(hx, cy, S * 0.16, S * 0.6, 0, 0, TAU); g.fill(); g.stroke();
        for (i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(hx, cy - S * 0.58); g.quadraticCurveTo(hx + i * S * 0.2, cy - S * 0.9, hx + i * S * 0.3, cy - S * 1.0); g.stroke(); }
        text(g, 'Parent Hydra', hx, by + fs + 6, '#1f6f5c', fs, 'center', true);
        var bs = 0.15 + 0.85 * ease(p / 0.6), det = ease((p - 0.7) / 0.28), bx = hx + S * 0.14 + det * S * 0.9, byy = cy + S * 0.15 + det * S * 0.45;
        g.save(); g.translate(bx, byy); g.rotate(-1.0 * (1 - det));
        g.fillStyle = '#b6e2d7'; g.beginPath(); g.ellipse(0, -S * 0.25 * bs, S * 0.1 * bs, S * 0.27 * bs, 0, 0, TAU); g.fill(); g.stroke();
        if (p > 0.33) for (i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(0, -S * 0.5 * bs); g.lineTo(i * S * 0.15, -S * 0.72 * bs); g.stroke(); }
        g.restore();
        text(g, det > 0 ? 'Bud detaches' : 'Bud', bx + S * 0.35, byy - S * 0.2, '#1f6f5c', fs, 'center', true);
        break;
      }
      case 'veg': {
        var fall = ease((p - 0.33) / 0.3), grow2 = ease((p - 0.66) / 0.3), soil = cy + S * 0.55;
        g.fillStyle = '#b88b5a'; g.fillRect(cx - S * 1.5, soil, S * 3, S * 0.25);
        var ry = S * 0.32 * (1 - fall * 0.6), ly = cy - S * 0.4 + fall * (soil - ry - (cy - S * 0.4));
        g.fillStyle = '#5fae4c'; g.strokeStyle = '#2d6b22'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, ly, S * 1.1, ry, 0, 0, TAU); g.fill(); g.stroke();
        for (i = 0; i < k; i++) {
          a = Math.PI + (i + 0.5) / k * Math.PI;
          x = cx + S * 1.1 * Math.cos(a); y = ly + ry * Math.sin(a);
          g.fillStyle = '#1d4d16'; g.beginPath(); g.arc(x, y, S * 0.05, 0, TAU); g.fill();
          if (grow2 > 0) {
            var hgt = grow2 * S * 0.45; g.strokeStyle = '#3c8a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - hgt); g.stroke();
            g.fillStyle = '#7cc56a'; g.beginPath(); g.ellipse(x - S * 0.07, y - hgt, S * 0.08 * grow2, S * 0.04 * grow2, -0.5, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x + S * 0.07, y - hgt, S * 0.08 * grow2, S * 0.04 * grow2, 0.5, 0, TAU); g.fill();
          }
        }
        text(g, p < 0.33 ? 'Buds in leaf notches' : p < 0.66 ? 'Leaf on moist soil' : k + ' new plantlets', cx, ly - S * 0.5, '#2d6b22', fs, 'center', true);
        break;
      }
      case 'spore': {
        var base = cy + S * 0.6; g.fillStyle = '#f0d9a8'; g.fillRect(cx - S * 1.4, base, S * 2.8, S * 0.3);
        text(g, 'Bread', cx + S * 1.1, base + S * 0.22, '#7a5a20', fs, 'center', true);
        g.strokeStyle = '#7a7a7a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - S * 1.3, base); for (i = 1; i <= 12; i++) g.lineTo(cx - S * 1.3 + i * S * 0.217, base - (i % 2 ? 6 : 0)); g.stroke();
        var stalk = ease((p - 0.1) / 0.3), rel = ease((p - 0.66) / 0.3), pos = [-0.8, 0, 0.8];
        for (var s = 0; s < 3; s++) {
          x = cx + pos[s] * S; var top = base - stalk * S * 0.9;
          g.strokeStyle = '#6d6d6d'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, base); g.lineTo(x, top); g.stroke();
          if (stalk > 0.6 && rel < 0.15) { g.fillStyle = '#333'; g.beginPath(); g.arc(x, top - S * 0.1, S * 0.12, 0, TAU); g.fill(); }
          if (rel > 0) for (i = 0; i < k; i++) { a = i / k * TAU + s; var rd2 = S * (0.1 + rel * 0.5); g.fillStyle = '#444'; g.beginPath(); g.arc(x + rd2 * Math.cos(a), top - S * 0.1 + rd2 * Math.sin(a) + rel * S * 0.2, S * 0.025, 0, TAU); g.fill(); }
        }
        text(g, p < 0.33 ? 'Hyphae' : p < 0.66 ? 'Sporangia (contain spores)' : 'Spores dispersed', cx, base - S * 1.3, '#333', fs, 'center', true);
        break;
      }
    }
  }

  function drawModel(v) {
    var o = resize($('model')); if (!o) return 0;
    var g = o.g, w = o.w, h = o.h, fs = Math.max(10, Math.min(13, w * 0.022));
    var p = reduce ? 0.8 : anim, st = stageOf(p);
    g.clearRect(0, 0, w, h);
    var bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#eef3f9'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(19, w * 0.034)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText(v.d.name + ' in ' + v.d.org, 16, 28, w - 32);
    g.fillStyle = '#63758b'; g.font = '12px system-ui'; g.fillText('One parent → ' + v.k + ' individuals per cycle (not to scale)', 16, 46, w - 32);
    var S = Math.max(20, Math.min(w * 0.17, h * 0.17, 110)), cx = w / 2, cy = h * 0.4;
    drawMethod(g, v, cx, cy, S, p, fs);
    var sy = h * 0.7, bw = (w - 32) / 3;
    v.d.stages.forEach(function (s, i) {
      g.fillStyle = i === st ? '#002147' : '#e8eef6'; g.fillRect(16 + i * bw + 2, sy, bw - 4, 26);
      g.fillStyle = i === st ? '#fff' : '#002147'; g.font = '700 ' + Math.max(9, fs - 2) + 'px system-ui'; g.textAlign = 'center';
      g.fillText((i + 1) + '. ' + s, 16 + i * bw + bw / 2, sy + 17, bw - 10);
    });
    var py = sy + 46, shown = Math.min(v.N, 200), per = Math.max(1, Math.floor((w - 32) / 11));
    text(g, 'Population after ' + v.t + ' h: ' + fmtN(v.N) + (v.N > 200 ? ' (first 200 shown)' : ''), 16, py, '#002147', fs, 'left', true);
    g.fillStyle = '#2f7d4a';
    for (var i = 0; i < shown; i++) { var r = Math.floor(i / per); if (py + 16 + r * 11 > h - 4) break; g.beginPath(); g.arc(21 + (i % per) * 11, py + 12 + r * 11, 4, 0, TAU); g.fill(); }
    return st;
  }

  var trials = [];
  function drawInvestigation() {
    var o = resize($('investigation')); if (!o) return;
    var g = o.g, w = o.w, h = o.h, L = 56, R = w - 18, Tp = 46, B = h - 44;
    g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#002147'; g.font = '700 15px system-ui'; g.textAlign = 'left'; g.fillText('Individuals vs time (log scale)', 16, 26);
    var cur = val(), maxN = 10;
    trials.concat([cur]).forEach(function (t) { maxN = Math.max(maxN, Math.pow(t.k, Math.floor(96 / t.T))); });
    var top = Math.ceil(Math.log10(maxN)), X = function (t) { return L + t / 96 * (R - L); }, Y = function (n) { return B - Math.log10(Math.max(1, n)) / top * (B - Tp); };
    var stepE = Math.max(1, Math.ceil(top / 8));
    g.strokeStyle = '#dce4ee'; g.fillStyle = '#63758b'; g.font = '11px system-ui'; g.lineWidth = 1;
    for (var e = 0; e <= top; e += stepE) { var yy = Y(Math.pow(10, e)); g.beginPath(); g.moveTo(L, yy); g.lineTo(R, yy); g.stroke(); g.textAlign = 'right'; g.fillText(e === 0 ? '1' : '10^' + e, L - 6, yy + 4); }
    g.textAlign = 'center';
    for (var t = 0; t <= 96; t += 24) g.fillText(t + ' h', X(t), B + 16);
    g.fillText('Time elapsed', (L + R) / 2, B + 34);
    var cols = ['#c8102e', '#1f74d6', '#2f7d4a', '#d9a400', '#6b3fa0', '#0c8a8a', '#a35a00', '#555'];
    function curve(tr, col, dash) {
      g.strokeStyle = col; g.lineWidth = 2; g.setLineDash(dash ? [5, 4] : []); g.beginPath();
      for (var tt = 0; tt <= 96; tt += 0.5) { var n = Math.pow(tr.k, Math.floor(tt / tr.T)), y2 = Y(n); if (tt) g.lineTo(X(tt), y2); else g.moveTo(X(tt), y2); }
      g.stroke(); g.setLineDash([]); g.fillStyle = col; g.beginPath(); g.arc(X(tr.t), Y(tr.N), 5, 0, TAU); g.fill();
    }
    trials.forEach(function (tr, i) { curve(tr, cols[i % cols.length]); });
    curve(cur, '#002147', true);
  }

  function update() {
    var v = val();
    ['x', 'y', 'z'].forEach(function (id) { $('i' + id).value = $(id).value; });
    $('imethod').value = v.m;
    $('xout').textContent = $('ixout').textContent = v.T + ' h';
    $('yout').textContent = $('iyout').textContent = v.k + (v.m === 'bud' ? ' (parent + bud)' : '');
    $('zout').textContent = $('izout').textContent = v.t + ' h';
    $('r1').textContent = v.c + ' (' + f(v.frac * 100, 0) + '% into next)';
    $('r2').textContent = fmtN(v.N);
    $('r3').textContent = '1 (no gametes)';
    $('r4').textContent = 'Genetically similar to parent';
    $('state').textContent = v.d.type;
    $('equation').textContent = 'N = k^(t ÷ T) = ' + v.k + '^(' + v.t + ' ÷ ' + v.T + ') = ' + v.k + '^' + v.c + ' = ' + fmtN(v.N);
    $('caption').textContent = v.d.org + ': ' + v.c + ' cycles in ' + v.t + ' h → ' + fmtN(v.N) + ' individuals';
    var extra = v.c === 0 ? ' No cycle is complete yet, so there is still just the one parent.' :
      v.N > 1e6 ? ' In only ' + v.t + ' h one parent has become ' + fmtN(v.N) + ' individuals. Real growth slows when food and space run out, but this speed is why moulds and microbes spread so fast.' :
      ' Every cycle multiplies the number by ' + v.k + ', so growth is exponential, not linear. DNA copying is not perfectly accurate, so offspring are similar to, but not exactly identical with, the parent.';
    $('insight').innerHTML = v.d.info + extra;
    if (reduce) { var st = window.__r3ok ? stageOf(0.8) : drawModel(v); $('phase').textContent = v.d.stages[st]; }
    drawInvestigation();
  }

  function frame(ts) {
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    anim = (anim + dt / 4.5) % 1;
    if (!$('explore').hidden) { var v = val(), st = window.__r3ok ? stageOf(anim) : drawModel(v), s = v.d.stages[st]; if ($('phase').textContent !== s) $('phase').textContent = s; }
    requestAnimationFrame(frame);
  }

  $('imethod').innerHTML = $('method').innerHTML;
  function setMethod(m) { $('method').value = m; $('x').value = M[m].T; $('y').value = M[m].k; anim = 0; update(); }
  $('method').addEventListener('change', function () { setMethod(this.value); });
  $('imethod').addEventListener('change', function () { setMethod(this.value); });
  ['x', 'y', 'z'].forEach(function (id) {
    $(id).addEventListener('input', update);
    $('i' + id).addEventListener('input', function () { $(id).value = this.value; update(); });
  });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      update();
    });
  });

  function render() {
    var body = $('trials'); body.textContent = '';
    if (!trials.length) { var td = body.insertRow().insertCell(); td.colSpan = 7; td.textContent = 'No readings yet'; return; }
    trials.forEach(function (t, i) {
      var tr = body.insertRow();
      [i + 1, t.d.name, t.T, t.k, t.t, t.c, fmtN(t.N)].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    var v = val(); trials.push(v); if (trials.length > 8) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked'), msg = 'Trial recorded: ' + v.d.name + ', ' + fmtN(v.N) + ' individuals after ' + v.t + ' h.';
    var isB = function (t) { return t.m === 'binary' && t.T === 4 && t.k === 2; };
    var a = trials.filter(function (t) { return isB(t) && t.t === 12; }).pop(), c = trials.filter(function (t) { return isB(t) && t.t === 24; }).pop();
    if (a && c) {
      msg = 'Binary fission every 4 h: ' + fmtN(a.N) + ' cells at 12 h but ' + fmtN(c.N) + ' at 24 h (×' + f(c.N / a.N, 0) + '). ' +
        (pick ? (pick.value === 'square' ? 'Your prediction was correct: 3 more doublings multiply the number by 2³ = 8.' : 'Check your prediction: doubling the time adds 3 more doublings, so the number grows 8 times.') : 'Now choose a prediction to compare.');
    } else if (trials.length > 1) {
      var p = trials[trials.length - 2];
      msg += ' Previous trial (' + p.d.name + '): ' + fmtN(p.N) + '. This one has ' + (v.N > p.N ? 'more' : v.N < p.N ? 'fewer' : 'the same number') + ': more offspring per cycle or a shorter cycle time gives faster growth.';
    } else if (!pick) msg += ' Choose a prediction too.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });

  window.addEventListener('resize', update);
  update();
  if (reduce) $('phase').textContent += ' (animation paused)';
  else requestAnimationFrame(frame);
})();
