(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Pea traits studied by Mendel (NCERT)
  var TRAITS = {
    height: { L: 'T', dom: 'Tall', rec: 'Dwarf', cd: '#2e8b3e', cr: '#9bbf6a' },
    shape:  { L: 'R', dom: 'Round', rec: 'Wrinkled', cd: '#c58b2a', cr: '#8a6a3a' },
    colour: { L: 'V', dom: 'Violet', rec: 'White', cd: '#7b3fa8', cr: '#e9e5f0' }
  };
  var SHAPE = TRAITS.shape, SEEDCOL = { L: 'Y', dom: 'Yellow', rec: 'Green', cd: '#e6c21a', cr: '#5fa83a' };

  // parents: one [allele, allele] pair per gene (1 = dominant, 0 = recessive)
  var CROSSES = {
    p:    { name: 'P cross: pure dominant × pure recessive → F1', p1: [[1, 1]], p2: [[0, 0]], di: false },
    f2:   { name: 'F1 self-pollinated → F2 (monohybrid)', p1: [[1, 0]], p2: [[1, 0]], di: false },
    test: { name: 'Test cross: F1 × pure recessive', p1: [[1, 0]], p2: [[0, 0]], di: false },
    dip:  { name: 'Dihybrid P cross: RRYY × rryy → F1', p1: [[1, 1], [1, 1]], p2: [[0, 0], [0, 0]], di: true },
    dif2: { name: 'Dihybrid F1 self-pollinated: RrYy × RrYy → F2', p1: [[1, 0], [1, 0]], p2: [[1, 0], [1, 0]], di: true }
  };

  function genes(c, trait) { return c.di ? [SHAPE, SEEDCOL] : [TRAITS[trait]]; }
  function gstr(gen, G) {
    return gen.map(function (p, i) { var l = G[i].L; return [p[0], p[1]].sort().reverse().map(function (x) { return x ? l : l.toLowerCase(); }).join(''); }).join('');
  }
  function gametes(par) { // one allele of each gene per gamete, all combinations (independent assortment)
    var out = [[]];
    par.forEach(function (pair) { var n = []; out.forEach(function (g) { n.push(g.concat(pair[0])); n.push(g.concat(pair[1])); }); out = n; });
    return out;
  }
  function gamStr(g, G) { return g.map(function (x, i) { return x ? G[i].L : G[i].L.toLowerCase(); }).join(''); }
  function pheno(gen) { return gen.map(function (p) { return p[0] || p[1] ? 1 : 0; }); }
  function phKey(ph) { return ph.join(''); }
  function phName(ph, G) { return ph.map(function (d, i) { return d ? G[i].dom : G[i].rec; }).join('-'); }

  function expected(c) {
    var g1 = gametes(c.p1), g2 = gametes(c.p2), ph = {}, gt = {}, n = g1.length * g2.length;
    g1.forEach(function (a) { g2.forEach(function (b) {
      var gen = a.map(function (x, i) { return [x, b[i]]; });
      var k = phKey(pheno(gen)); ph[k] = (ph[k] || 0) + 1 / n;
      var s = gen.map(function (p) { return p[0] + p[1]; }).join(''); gt[s] = (gt[s] || 0) + 1 / n;
    }); });
    return { ph: ph, gt: gt, g1: g1, g2: g2 };
  }
  function phOrder(di) { return di ? ['11', '10', '01', '00'] : ['1', '0']; }
  function ratioStr(obj, keys) {
    var vals = keys.map(function (k) { return obj[k] || 0; }).filter(function (x) { return x > 0; });
    var mn = Math.min.apply(null, vals);
    return vals.map(function (x) { return Math.round(x / mn); }).join(' : ');
  }
  function f(x, d) { return Number(x.toFixed(d)).toString(); }

  function breed(c, n) { // each parent passes one randomly chosen allele of each gene
    var out = [];
    for (var i = 0; i < n; i++) out.push(c.p1.map(function (p, j) { return [p[Math.random() < 0.5 ? 0 : 1], c.p2[j][Math.random() < 0.5 ? 0 : 1]]; }));
    return out;
  }
  function count(list, di) {
    var o = {}; phOrder(di).forEach(function (k) { o[k] = 0; });
    list.forEach(function (k) { o[phKey(pheno(k))]++; });
    return o;
  }

  var kids = [], kidsKey = '', shown = 0;
  function val() {
    var id = $('cross').value, c = CROSSES[id], trait = $('trait').value, n = +$('y').value, G = genes(c, trait);
    var key = id + '|' + n;
    if (key !== kidsKey) { kids = breed(c, n); kidsKey = key; shown = reduce ? n : 0; }
    var E = expected(c), obs = count(kids, c.di), keys = phOrder(c.di);
    var dev = 0; keys.forEach(function (k) { dev += Math.abs(obs[k] / n - (E.ph[k] || 0)); }); dev = dev / 2 * 100;
    return { c: c, id: id, trait: trait, n: n, G: G, E: E, obs: obs, keys: keys, dev: dev };
  }

  function resize(c) {
    var r = c.getBoundingClientRect(); if (!r.width || !r.height) return null;
    var d = Math.min(window.devicePixelRatio || 1, 2), w = r.width, h = r.height;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    var g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    return { g: g, w: w, h: h };
  }
  function text(g, s, x, y, col, size, align, bold) {
    g.font = (bold ? '700 ' : '600 ') + size + 'px system-ui'; g.textAlign = align || 'center';
    g.fillStyle = col; g.fillText(s, x, y);
  }
  function seed(g, x, y, r, round, yellow) {
    g.fillStyle = yellow ? SEEDCOL.cd : SEEDCOL.cr; g.strokeStyle = '#4a3a1a'; g.lineWidth = 1; g.beginPath();
    if (round) g.arc(x, y, r, 0, Math.PI * 2);
    else for (var i = 0; i <= 14; i++) { var t = i / 14 * Math.PI * 2, rr = r * (i % 2 ? 0.72 : 1); g[i ? 'lineTo' : 'moveTo'](x + rr * Math.cos(t), y + rr * Math.sin(t)); }
    g.closePath(); g.fill(); g.stroke();
  }
  function drawOrganism(g, x, y, r, ph, G) {
    if (G.length === 2) { seed(g, x, y, r, ph[0], ph[1]); return; }
    if (G[0] === SHAPE) { seed(g, x, y, r, ph[0], 1); return; }
    if (G[0] === TRAITS.height) {
      var hh = ph[0] ? r * 2.2 : r * 0.9; g.strokeStyle = '#2e6b2e'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y + r); g.lineTo(x, y + r - hh); g.stroke();
      g.fillStyle = ph[0] ? G[0].cd : G[0].cr;
      g.beginPath(); g.ellipse(x + r * 0.3, y + r - hh * 0.7, r * 0.35, r * 0.18, -0.5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(x - r * 0.3, y + r - hh * 0.35, r * 0.35, r * 0.18, 0.5, 0, Math.PI * 2); g.fill();
      return;
    }
    g.fillStyle = ph[0] ? G[0].cd : G[0].cr; g.strokeStyle = '#6a5a80'; g.lineWidth = 1;
    for (var p = 0; p < 5; p++) { var an = p / 5 * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(an) * r * 0.5, y + Math.sin(an) * r * 0.5, r * 0.45, r * 0.3, an, 0, Math.PI * 2); g.fill(); g.stroke(); }
    g.fillStyle = '#ffc20e'; g.beginPath(); g.arc(x, y, r * 0.2, 0, Math.PI * 2); g.fill();
  }
  function dotColour(ph, G) {
    if (G.length === 2) return ph[1] ? (ph[0] ? '#e6c21a' : '#a88a10') : (ph[0] ? '#5fa83a' : '#2f6b1f');
    return ph[0] ? G[0].cd : (G[0] === TRAITS.colour ? '#b9b0cc' : G[0].cr);
  }

  function drawModel(v) {
    var o = resize($('model')); if (!o) return; var g = o.g, w = o.w, h = o.h, G = v.G;
    g.clearRect(0, 0, w, h);
    var bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#eef3f9'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.textAlign = 'left'; g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(19, w * 0.034)) + 'px system-ui';
    g.fillText('Punnett square: ' + gstr(v.c.p1, G) + ' × ' + gstr(v.c.p2, G), 16, 28, w - 32);
    g.fillStyle = '#63758b'; g.font = '12px system-ui'; g.fillText('Each gamete carries ONE allele of each gene', 16, 46, w - 32);

    var uniq = function (arr) { var s = {}, out = []; arr.forEach(function (x) { var k = gamStr(x, G); if (!s[k]) { s[k] = 1; out.push(x); } }); return out; };
    var g1 = uniq(v.E.g1), g2 = uniq(v.E.g2);
    var wide = w > 620, areaW = wide ? w * 0.52 : w - 32, areaH = wide ? h - 110 : h * 0.45;
    var cell = Math.max(18, Math.min((areaW - 50) / g2.length, (areaH - 40) / g1.length, 90));
    var x0 = 66, y0 = 100, fs = Math.max(10, Math.min(15, cell * 0.24));
    text(g, 'Gametes of parent 2', x0 + cell * g2.length / 2, y0 - 26, '#1f74d6', 11, 'center', true);
    g2.forEach(function (gm, j) { text(g, gamStr(gm, G), x0 + cell * (j + 0.5), y0 - 8, '#1f74d6', fs, 'center', true); });
    g1.forEach(function (gm, i) { text(g, gamStr(gm, G), x0 - 8, y0 + cell * (i + 0.55), '#dc143c', fs, 'right', true); });
    g.save(); g.translate(x0 - 40, y0 + cell * g1.length / 2); g.rotate(-Math.PI / 2); text(g, 'Gametes of parent 1', 0, 0, '#dc143c', 11, 'center', true); g.restore();
    g1.forEach(function (a, i) { g2.forEach(function (b, j) {
      var gen = a.map(function (x, k) { return [x, b[k]]; }), ph = pheno(gen), cx = x0 + cell * j, cy = y0 + cell * i;
      var allRec = ph.every(function (d) { return !d; }), allDom = ph.every(function (d) { return d; });
      g.fillStyle = allRec ? '#fde8ec' : (allDom ? '#e8f3ea' : '#fff7dc');
      g.fillRect(cx, cy, cell, cell); g.strokeStyle = '#9fb2c8'; g.lineWidth = 1; g.strokeRect(cx, cy, cell, cell);
      text(g, gstr(gen, G), cx + cell / 2, cy + Math.min(cell * 0.3, 18), '#182c46', Math.max(9, fs * 0.85), 'center', true);
      if (cell > 34) drawOrganism(g, cx + cell / 2, cy + cell * 0.66, cell * 0.17, ph, G);
    }); });

    var fx = wide ? x0 + cell * g2.length + 30 : 16, fy = wide ? 66 : y0 + cell * g1.length + 18;
    var fw = w - fx - 16, fh = h - fy - 12; if (fw < 80 || fh < 80) return;
    var done = Math.min(shown, v.n);
    text(g, 'Offspring grown: ' + done + ' / ' + v.n, fx, fy + 4, '#002147', 13, 'left', true);
    var barsH = 24 * v.keys.length + 22, gridH = Math.max(30, fh - barsH - 20);
    var cols = Math.max(1, Math.ceil(Math.sqrt(v.n * fw / gridH))), rows = Math.ceil(v.n / cols), sz = Math.min(fw / cols, gridH / rows);
    for (var i = 0; i < done; i++) {
      var ph = pheno(kids[i]), px = fx + (i % cols + 0.5) * sz, py = fy + 12 + (Math.floor(i / cols) + 0.5) * sz;
      if (sz >= 14) drawOrganism(g, px, py, sz * 0.34, ph, G);
      else { g.fillStyle = dotColour(ph, G); g.fillRect(px - sz * 0.4, py - sz * 0.4, sz * 0.8, sz * 0.8); }
    }
    var by = fy + 16 + gridH, part = count(kids.slice(0, done), v.c.di), lw = Math.min(130, fw * 0.42), bw = fw - lw - 4;
    v.keys.forEach(function (k, idx) {
      var y = by + idx * 24, ex = v.E.ph[k] || 0, ob = done ? part[k] / done : 0, ph = k.split('').map(Number);
      text(g, phName(ph, G) + ' ' + part[k], fx, y + 13, '#182c46', 11, 'left', false);
      g.fillStyle = '#e4ebf3'; g.fillRect(fx + lw, y + 2, bw, 14);
      g.fillStyle = dotColour(ph, G); g.fillRect(fx + lw, y + 2, bw * ob, 14);
      g.strokeStyle = '#dc143c'; g.lineWidth = 2; g.beginPath(); g.moveTo(fx + lw + bw * ex, y); g.lineTo(fx + lw + bw * ex, y + 18); g.stroke();
    });
    text(g, 'bar = observed share · red line = expected share', fx, by + v.keys.length * 24 + 10, '#63758b', 10, 'left', false);
  }

  var trials = [];
  function drawInvestigation() {
    var o = resize($('investigation')); if (!o) return; var g = o.g, w = o.w, h = o.h;
    g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    text(g, 'Tall share in F2 (Tt × Tt) vs number of plants', 16, 28, '#002147', Math.max(13, Math.min(17, w * 0.03)), 'left', true);
    var L = 56, R = w - 20, T = 50, B = h - 48; if (R - L < 40 || B - T < 40) return;
    g.strokeStyle = '#9fb2c8'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, T); g.lineTo(L, B); g.lineTo(R, B); g.stroke();
    var X = function (n) { return L + (Math.log10(n) - 0.6) / (3 - 0.6) * (R - L); }, Y = function (p) { return B - (Math.max(0.3, p) - 0.3) / 0.7 * (B - T); };
    [0.3, 0.5, 0.75, 1].forEach(function (p) { text(g, Math.round(p * 100) + '%', L - 6, Y(p) + 4, '#63758b', 11, 'right'); });
    [4, 10, 40, 100, 400, 1000].forEach(function (n) { text(g, String(n), X(n), B + 16, '#63758b', 11, 'center'); });
    text(g, 'Number of F2 plants (log scale)', (L + R) / 2, B + 34, '#63758b', 11, 'center', true);
    g.strokeStyle = '#dc143c'; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(L, Y(0.75)); g.lineTo(R, Y(0.75)); g.stroke(); g.setLineDash([]);
    text(g, 'Expected 75 % tall (3 : 1)', R, Y(0.75) - 6, '#dc143c', 11, 'right', true);
    trials.forEach(function (t, i) {
      var px = X(t.n), py = Y(t.dom / t.n);
      g.fillStyle = '#1f74d6'; g.beginPath(); g.arc(px, py, 6, 0, Math.PI * 2); g.fill();
      text(g, String(i + 1), px, py - 9, '#002147', 10, 'center', true);
    });
    if (!trials.length) text(g, 'Record trials to plot them here', (L + R) / 2, (T + B) / 2, '#63758b', 13, 'center');
  }

  function update() {
    var v = val(), G = v.G, nz = v.keys.filter(function (k) { return v.E.ph[k]; });
    $('yout').textContent = v.n + ' plants';
    $('trait').disabled = v.c.di;
    $('equation').textContent = gstr(v.c.p1, G) + ' × ' + gstr(v.c.p2, G) + ' → ' +
      nz.map(function (k) { return phName(k.split('').map(Number), G) + ' ' + f(v.E.ph[k] * 100, 2) + ' %'; }).join(', ') +
      ' → expected of ' + v.n + ': ' + nz.map(function (k) { return f(v.E.ph[k] * v.n, 1); }).join(' : ');
    $('r1').textContent = ratioStr(v.E.ph, v.keys) + ' (' + nz.map(function (k) { return phName(k.split('').map(Number), G); }).join(' : ') + ')';
    var gk = Object.keys(v.E.gt).sort().reverse();
    $('r2').textContent = v.c.di ? (v.id === 'dif2' ? '9 genotypes: 1 RRYY : 2 RRYy : 2 RrYY : 4 RrYy : 1 RRyy : 2 Rryy : 1 rrYY : 2 rrYy : 1 rryy' : 'All RrYy')
      : gk.map(function (k) { return f(v.E.gt[k] * 4, 0) + ' ' + gstr([k.split('').map(Number)], G); }).join(' : ');
    $('r3').textContent = v.keys.map(function (k) { return v.obs[k]; }).join(' : ');
    var lastK = nz[nz.length - 1];
    $('r4').textContent = nz.length > 1 ? (v.obs[lastK] ? nz.map(function (k) { return f(v.obs[k] / v.obs[lastK], 2); }).join(' : ') : 'No ' + phName(lastK.split('').map(Number), G).toLowerCase() + ' plants yet') : 'All one type (' + v.obs[nz[0]] + ')';
    $('state').textContent = f(v.dev, 1) + ' %';
    $('caption').textContent = v.c.name;
    var t = G[0], d = t.L, r = t.L.toLowerCase(), ins;
    if (v.id === 'p') ins = 'All F1 plants are <strong>' + t.dom + '</strong> (genotype ' + d + r + '). The ' + t.rec.toLowerCase() + ' trait is not seen but is not lost: it is carried as the recessive allele <strong>' + r + '</strong>. The trait that shows is the <strong>dominant</strong> one.';
    else if (v.id === 'f2') ins = 'Self-pollinating the F1 brings back the ' + t.rec.toLowerCase() + ' trait in about <strong>one quarter</strong> of plants: phenotype ratio <strong>3 : 1</strong>, genotype ratio <strong>1 ' + d + d + ' : 2 ' + d + r + ' : 1 ' + r + r + '</strong>. Both alleles of ' + r + r + ' must be recessive for the recessive trait to show.';
    else if (v.id === 'test') ins = 'Crossing a ' + t.dom.toLowerCase() + ' plant with a pure recessive reveals its genotype: about <strong>1 : 1</strong> means the parent was heterozygous (' + d + r + '); if every offspring were ' + t.dom.toLowerCase() + ', it would have been ' + d + d + '.';
    else if (v.id === 'dip') ins = 'All F1 seeds are <strong>round and yellow</strong> (RrYy): round is dominant over wrinkled and yellow over green.';
    else ins = 'F2 gives <strong>9 round-yellow : 3 round-green : 3 wrinkled-yellow : 1 wrinkled-green</strong>. New combinations (round-green, wrinkled-yellow) appear, so the seed-shape and seed-colour genes are <strong>inherited independently</strong>. Each trait alone still shows 3 : 1 (12 : 4).';
    ins += v.n < 40 ? ' With only ' + v.n + ' plants, chance makes the counts wobble a lot.' : ' With ' + v.n + ' plants the counts lie closer to the expected ratio; Mendel counted hundreds of plants.';
    $('insight').innerHTML = ins;
    drawModel(v);
  }

  var lastTs = 0, acc = 0;
  function frame(ts) {
    var dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000); lastTs = ts;
    var v = val();
    if (shown < v.n) { acc += dt * Math.max(8, v.n / 2.5); var add = Math.floor(acc); acc -= add; shown = Math.min(v.n, shown + add); if (!$('explore').hidden) drawModel(v); }
    requestAnimationFrame(frame);
  }

  ['cross', 'trait', 'y'].forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  $('regrow').addEventListener('click', function () { kidsKey = ''; update(); });
  $('iy').addEventListener('input', function () { $('iyout').textContent = this.value + ' plants'; });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      update(); drawInvestigation();
    });
  });

  function render() {
    var body = $('trials'); body.textContent = '';
    if (!trials.length) { var td = body.insertRow().insertCell(); td.colSpan = 6; td.textContent = 'No readings yet'; return; }
    trials.forEach(function (t, i) {
      var tr = body.insertRow();
      [i + 1, t.n, t.dom, t.rec, t.rec ? f(t.dom / t.rec, 2) + ' : 1' : '—', f(Math.abs(t.dom / t.n - 0.75) * 100, 1)].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    var n = +$('iy').value, dom = 0;
    breed(CROSSES.f2, n).forEach(function (x) { if (x[0][0] || x[0][1]) dom++; });
    var t = { n: n, dom: dom, rec: n - dom }; trials.push(t); if (trials.length > 8) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked'), msg = 'Trial: ' + dom + ' tall, ' + t.rec + ' dwarf (' + f(Math.abs(dom / n - 0.75) * 100, 1) + ' % away from 75 %).';
    var small = trials.filter(function (x) { return x.n <= 20; }), big = trials.filter(function (x) { return x.n >= 400; });
    var miss = function (arr) { return arr.reduce(function (s, x) { return s + Math.abs(x.dom / x.n - 0.75); }, 0) / arr.length * 100; };
    if (small.length && big.length) {
      msg += ' Average miss: small samples ' + f(miss(small), 1) + ' %, large samples ' + f(miss(big), 1) + ' %. ' +
        (pick ? (pick.value === 'large' ? 'Your prediction fits: large samples sit closer to 3 : 1.' : 'Check your prediction: each seed is a chance event, so only large numbers reliably show 3 : 1.') : 'Choose a prediction to compare.');
    } else msg += ' Record both small (20 or fewer) and large (400 or more) samples to compare.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });

  window.addEventListener('resize', function () { drawModel(val()); drawInvestigation(); });
  update(); drawInvestigation();
  if (!reduce) requestAnimationFrame(frame);
})();
