(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Approximate % of couples with a pregnancy in one year: typical use vs perfect (correct, consistent) use.
  var M = {
    none:   { name: 'No contraception', short: 'None', typ: 85, perf: 85, sti: false, block: -1, how: 'Nothing stops fertilisation',
      text: 'Without contraception sperm swim through the cervix and uterus to the <strong>oviduct</strong>, where one fuses with the egg. About 85 in 100 sexually active couples have a pregnancy within a year.' },
    condom: { name: 'Condom', short: 'Condom', typ: 13, perf: 2, sti: true, block: 0.06, how: 'Barrier: sperm never enter',
      text: 'A <strong>condom</strong> is a mechanical barrier: semen is held in the sheath, so sperm cannot reach the egg. Because there is no contact of body fluids it is also the method that <strong>protects against STIs</strong> such as gonorrhoea, syphilis, warts and HIV-AIDS.' },
    pill:   { name: 'Oral pill', short: 'Pill', typ: 7, perf: 0.3, sti: false, block: 2, how: 'Hormones stop ovulation',
      text: 'Oral pills change the <strong>hormonal balance</strong> of the body so that <strong>eggs are not released</strong>. Sperm may still enter, but there is no egg to fertilise. Pills must be taken regularly and can have side-effects; they give no STI protection.' },
    cut:    { name: 'Copper-T', short: 'Copper-T', typ: 0.8, perf: 0.6, sti: false, block: 0.5, how: 'Device in uterus stops pregnancy',
      text: 'A loop or <strong>Copper-T</strong> placed in the uterus prevents pregnancy (copper harms sperm and stops implantation). Once fitted it works without daily effort, so use barely matters, but it can irritate the uterus and gives <strong>no STI protection</strong>.' },
    vas:    { name: 'Vasectomy', short: 'Vasectomy', typ: 0.15, perf: 0.1, sti: false, block: 0, how: 'Vas deferens cut: no sperm in semen',
      text: 'In <strong>vasectomy</strong> the vas deferens of the male is blocked, so sperm cannot be transferred: semen contains no sperm. Surgical methods are very effective but hard to reverse, and surgery done badly can cause infection. No STI protection.' },
    tub:    { name: 'Tubectomy', short: 'Tubectomy', typ: 0.5, perf: 0.5, sti: false, block: 0.8, how: 'Oviduct cut: egg and sperm cannot meet',
      text: 'In <strong>tubectomy</strong> the fallopian tube (oviduct) of the female is blocked, so the egg cannot reach the site of fertilisation and sperm cannot reach the egg. Very effective and permanent. No STI protection.' }
  };
  function f(x, d) { return Number(x.toFixed(d)).toString(); }
  function calc(m, use, yrs) {
    var k = M[m], p = (k.typ + (k.perf - k.typ) * use / 100) / 100;
    return { m: m, k: k, use: use, yrs: yrs, p: p, cum: 1 - Math.pow(1 - p, yrs) };
  }
  function val() { return calc($('method').value, +$('x').value, +$('y').value); }
  window.__contraVal = val;   // read by the 3D view (contra3d.js)

  function resize(c) {
    var r = c.getBoundingClientRect(); if (!r.width || !r.height) return null;
    var d = Math.min(window.devicePixelRatio || 1, 2), w = r.width, h = r.height;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    var g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return { g: g, w: w, h: h };
  }
  function text(g, s, x, y, col, size, align, bold) {
    g.font = (bold ? '700 ' : '600 ') + size + 'px system-ui'; g.textAlign = align || 'center';
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
  }
  function bgFill(g, w, h) { var bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#eef3f9'); g.fillStyle = bg; g.fillRect(0, 0, w, h); }

  function geom(w, h) {
    var cx = w / 2, s = Math.min(w / 7, h / 6.2, 90), top = h * 0.36;
    var fert = [cx - 2.2 * s, top - 0.15 * s];
    var path = [[cx, h - 18], [cx, top + 2.3 * s], [cx, top + 1.5 * s], [cx, top + 0.25 * s], [cx - 0.9 * s, top + 0.05 * s], [cx - 1.6 * s, top - 0.25 * s], fert];
    var len = [0]; for (var i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    return { cx: cx, s: s, top: top, fert: fert, path: path, len: len, tot: len[len.length - 1], ovL: [cx - 2.75 * s, top + 0.55 * s], ovR: [cx + 2.75 * s, top + 0.55 * s] };
  }
  function at(G, t) {
    var d = Math.max(0, Math.min(1, t)) * G.tot;
    for (var i = 1; i < G.len.length; i++) if (d <= G.len[i]) { var k = (d - G.len[i - 1]) / Math.max(1e-6, G.len[i] - G.len[i - 1]); return [G.path[i - 1][0] + k * (G.path[i][0] - G.path[i - 1][0]), G.path[i - 1][1] + k * (G.path[i][1] - G.path[i - 1][1])]; }
    return G.fert;
  }
  function hash(i) { var x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }

  var clock = 0, last = 0, N = 18;
  function drawModel(v) {
    var o = resize($('model')); if (!o) return; var g = o.g, w = o.w, h = o.h, G = geom(w, h), s = G.s, cx = G.cx, T = G.top;
    var fs = Math.max(10, Math.min(13, w * 0.022));
    g.clearRect(0, 0, w, h); bgFill(g, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(19, w * 0.034)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('Where does ' + (v.m === 'none' ? 'fertilisation happen' : v.k.name + ' act') + '?', 16, 28, w - 32);
    g.fillStyle = '#63758b'; g.font = '12px system-ui'; g.fillText('Female reproductive system (front view)', 16, 46, w - 32);
    // oviducts
    g.strokeStyle = '#e59aa8'; g.lineWidth = Math.max(6, s * 0.14); g.lineCap = 'round';
    [-1, 1].forEach(function (d) { g.beginPath(); g.moveTo(cx + d * 0.8 * s, T + 0.1 * s); g.quadraticCurveTo(cx + d * 1.7 * s, T - 0.4 * s, cx + d * 2.4 * s, T - 0.05 * s); g.stroke(); });
    // ovaries
    [G.ovL, G.ovR].forEach(function (p) { g.fillStyle = '#f2c46d'; g.beginPath(); g.ellipse(p[0], p[1], 0.38 * s, 0.24 * s, 0, 0, Math.PI * 2); g.fill(); });
    // uterus, cervix, vagina
    g.fillStyle = '#f3b8c2'; g.beginPath(); g.moveTo(cx - 0.95 * s, T); g.quadraticCurveTo(cx, T - 0.35 * s, cx + 0.95 * s, T);
    g.quadraticCurveTo(cx + 0.9 * s, T + 1.2 * s, cx + 0.25 * s, T + 1.55 * s); g.lineTo(cx - 0.25 * s, T + 1.55 * s); g.quadraticCurveTo(cx - 0.9 * s, T + 1.2 * s, cx - 0.95 * s, T); g.fill();
    g.fillStyle = '#fbe3e7'; g.beginPath(); g.moveTo(cx - 0.55 * s, T + 0.15 * s); g.lineTo(cx + 0.55 * s, T + 0.15 * s); g.lineTo(cx + 0.08 * s, T + 1.4 * s); g.lineTo(cx - 0.08 * s, T + 1.4 * s); g.fill();
    var vh = Math.max(0, h - 18 - (T + 1.5 * s));
    g.fillStyle = '#eaa3b0'; g.fillRect(cx - 0.22 * s, T + 1.5 * s, 0.44 * s, vh);
    g.fillStyle = '#fbe3e7'; g.fillRect(cx - 0.1 * s, T + 1.6 * s, 0.2 * s, Math.max(0, vh - 0.1 * s));
    text(g, 'Uterus', cx + 1.05 * s, T + 0.9 * s, '#8a1022', fs, 'left', true);
    text(g, 'Cervix', cx + 0.35 * s, T + 1.62 * s, '#8a1022', fs, 'left', false);
    text(g, 'Vagina', cx + 0.35 * s, h - 30, '#8a1022', fs, 'left', false);
    text(g, 'Oviduct', cx - 1.75 * s, T - 0.5 * s, '#8a1022', fs, 'center', true);
    text(g, 'Ovary', G.ovL[0], G.ovL[1] + 0.45 * s + 4, '#7a4b10', fs, 'center', false);
    text(g, 'Ovary', G.ovR[0], G.ovR[1] + 0.45 * s + 4, '#7a4b10', fs, 'center', false);
    // method marks
    var m = v.m, stopAt = v.k.block, ph = (clock % 4) / 4;
    if (m === 'condom') { var cy0 = h - 18 - 0.75 * s; g.strokeStyle = '#1f74d6'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 0.18 * s, h - 18); g.lineTo(cx - 0.18 * s, cy0); g.arc(cx, cy0, 0.18 * s, Math.PI, 0); g.lineTo(cx + 0.18 * s, h - 18); g.stroke(); text(g, 'Condom: sperm held here', cx - 0.3 * s, cy0 + 0.2 * s, '#1f74d6', fs, 'right', true); }
    if (m === 'cut') { g.strokeStyle = '#b87333'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 0.4 * s, T + 0.4 * s); g.lineTo(cx + 0.4 * s, T + 0.4 * s); g.moveTo(cx, T + 0.4 * s); g.lineTo(cx, T + 1.25 * s); g.stroke(); text(g, 'Copper-T', cx - 1.05 * s, T + 0.9 * s, '#8a5a1f', fs, 'right', true); }
    if (m === 'tub') {
      [-1, 1].forEach(function (d) { var x = cx + d * 1.45 * s, y = T - 0.2 * s; g.strokeStyle = '#002147'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 6, y - 10); g.lineTo(x + 6, y + 10); g.moveTo(x + 6, y - 10); g.lineTo(x - 6, y + 10); g.stroke(); });
      text(g, 'Tubes cut and tied', cx, T - 0.75 * s, '#002147', fs, 'center', true);
    }
    if (m === 'vas') { // inset: male vas deferens
      var bw = Math.min(170, w * 0.36), bx = w - bw - 12, by = 60, bh = 74;
      g.fillStyle = '#fff'; g.strokeStyle = '#dce4ee'; g.lineWidth = 1; g.fillRect(bx, by, bw, bh); g.strokeRect(bx, by, bw, bh);
      g.fillStyle = '#f2c46d'; g.beginPath(); g.ellipse(bx + 22, by + 48, 12, 16, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#7fa4ef'; g.lineWidth = 4; g.beginPath(); g.moveTo(bx + 30, by + 38); g.lineTo(bx + bw / 2 - 6, by + 30); g.moveTo(bx + bw / 2 + 6, by + 30); g.lineTo(bx + bw - 12, by + 30); g.stroke();
      g.strokeStyle = '#dc143c'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + bw / 2 - 5, by + 22); g.lineTo(bx + bw / 2 + 5, by + 38); g.stroke();
      text(g, 'Male: vas deferens cut', bx + bw / 2, by + 15, '#002147', 11, 'center', true); text(g, 'Testis', bx + 22, by + 72, '#7a4b10', 10, 'center', false);
      text(g, 'Semen contains no sperm', cx - 0.3 * s, h - 40, '#1f74d6', fs, 'right', true);
    }
    // egg
    var eggReleased = m !== 'pill', ep = eggReleased ? Math.min(1, ph * 2) : 0;
    var eggEnd = m === 'tub' ? [cx - 2.0 * s, T - 0.2 * s] : G.fert;
    if (eggReleased) { var ex = G.ovL[0] + (eggEnd[0] - G.ovL[0]) * ep, ey = G.ovL[1] + (eggEnd[1] - G.ovL[1]) * ep; g.fillStyle = '#ffe9a8'; g.strokeStyle = '#c99a00'; g.lineWidth = 2; g.beginPath(); g.arc(ex, ey, Math.max(5, s * 0.1), 0, Math.PI * 2); g.fill(); g.stroke(); }
    else { g.strokeStyle = '#7a4b10'; g.lineWidth = 2; g.beginPath(); g.moveTo(G.ovL[0] - 10, G.ovL[1] - 10); g.lineTo(G.ovL[0] + 10, G.ovL[1] + 10); g.stroke(); text(g, 'No egg released', G.ovL[0], G.ovL[1] - 0.4 * s, '#7a4b10', fs, 'center', true); }
    // sperm (fraction that gets past the block reflects the yearly failure rate)
    var leak = Math.min(1, v.p / 0.85), reached = false;
    if (m !== 'vas') for (var i = 0; i < N; i++) {
      var t = (ph * 1.3 + i / N * 0.6) % 1.3, pass = hash(i) < leak, blocked = stopAt > 0 && stopAt < 1 && !pass;
      if (blocked) t = Math.min(t, stopAt + hash(i + 9) * 0.03);
      if (t > 1) t = 1; if (t >= 0.999) reached = true;
      var p = at(G, t), jx = p[0] + (hash(i + 3) - 0.5) * 6;
      g.globalAlpha = blocked && t >= stopAt ? 0.35 : 1; g.fillStyle = '#1f74d6'; g.strokeStyle = '#1f74d6'; g.lineWidth = 1;
      g.beginPath(); g.arc(jx, p[1], 2.6, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(jx, p[1]); g.lineTo(jx + Math.sin(clock * 12 + i) * 3, p[1] + 8); g.stroke();
    }
    g.globalAlpha = 1;
    if (reached && eggReleased && m !== 'tub' && ep >= 1) { g.strokeStyle = '#dc143c'; g.lineWidth = 3; g.beginPath(); g.arc(G.fert[0], G.fert[1], s * 0.22, 0, Math.PI * 2); g.stroke(); text(g, 'Fertilisation possible', G.fert[0], G.fert[1] - 0.32 * s, '#dc143c', fs, 'center', true); }
    else text(g, 'Site of fertilisation', G.fert[0], G.fert[1] - 0.32 * s, '#63758b', fs, 'center', false);
  }

  function drawInvestigation() {
    var o = resize($('investigation')); if (!o) return; var g = o.g, w = o.w, h = o.h, cur = val();
    g.clearRect(0, 0, w, h); bgFill(g, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(18, w * 0.033)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('Chance of pregnancy over the period (%)', 16, 28, w - 32);
    var L = 46, R = w - 16, Tp = 56, B = h - 66, list = trials.concat([cur]), bw = (R - L) / list.length;
    var Y = function (pc) { return B - pc / 100 * (B - Tp); };
    g.strokeStyle = '#dce4ee'; g.lineWidth = 1; g.fillStyle = '#63758b'; g.font = '11px system-ui';
    for (var c = 0; c <= 100; c += 20) { g.beginPath(); g.moveTo(L, Y(c)); g.lineTo(R, Y(c)); g.stroke(); g.textAlign = 'right'; g.fillText(c, L - 6, Y(c) + 4); }
    list.forEach(function (t, i) {
      var x = L + i * bw + bw * 0.18, bwid = bw * 0.64, isCur = i === list.length - 1, pc = t.cum * 100;
      g.fillStyle = isCur ? 'rgba(0,33,71,.25)' : (t.k.sti ? '#13875b' : '#dc143c');
      g.fillRect(x, Y(pc), bwid, Math.max(1, B - Y(pc)));
      g.fillStyle = '#002147'; g.textAlign = 'center'; g.font = '700 11px system-ui';
      g.fillText(f(pc, pc < 1 ? 2 : 1), x + bwid / 2, Y(pc) - 5);
      g.font = '11px system-ui'; g.fillText(isCur ? 'Now' : String(i + 1), x + bwid / 2, B + 14);
      g.fillText(t.k.short, x + bwid / 2, B + 28, Math.max(10, bw - 2)); g.fillText(t.yrs + ' yr', x + bwid / 2, B + 42);
    });
    g.textAlign = 'left'; g.font = '11px system-ui'; g.fillStyle = '#13875b'; g.fillText('■ protects from STIs', L, h - 8); g.fillStyle = '#dc143c'; g.fillText('■ no STI protection', L + 130, h - 8);
  }

  function pct(p) { var x = p * 100; return f(x, x < 1 ? 2 : 1) + ' %'; }
  function update() {
    var v = val();
    $('xout').textContent = v.use + ' %'; $('yout').textContent = v.yrs + (v.yrs > 1 ? ' years' : ' year');
    $('imethod').value = v.m; $('ix').value = v.use; $('iy').value = v.yrs; $('ixout').textContent = $('xout').textContent; $('iyout').textContent = $('yout').textContent;
    $('r1').textContent = pct(v.p); $('r2').textContent = pct(v.cum);
    $('r3').textContent = v.k.sti ? 'Yes (barrier)' : 'None'; $('state').textContent = v.k.how;
    $('equation').textContent = 'Risk over ' + v.yrs + ' yr = 1 − (1 − ' + f(v.p, 4) + ')^' + v.yrs + ' = ' + pct(v.cum);
    $('caption').textContent = v.k.name + ': about ' + f(v.p * 1000, 0) + ' in 1000 couples per year';
    var extra = v.m === 'none' ? '' : (v.k.typ - v.k.perf > 3 ? ' This method depends on the user: at ' + v.use + '% correct use the yearly risk is ' + pct(v.p) + ' (perfect use ' + v.k.perf + '%, typical use ' + v.k.typ + '%).' : ' Its success hardly depends on daily behaviour.');
    if (v.yrs > 1 && v.p > 0.01) extra += ' Over ' + v.yrs + ' years a yearly risk of ' + pct(v.p) + ' grows to ' + pct(v.cum) + '.';
    $('insight').innerHTML = v.k.text + extra;
    if (reduce) drawModel(v);
    drawInvestigation();
  }
  function frame(ts) {
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; clock += dt;
    if (!$('explore').hidden && !window.__r3ok) drawModel(val());
    requestAnimationFrame(frame);
  }
  ['x', 'y', 'method'].forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  $('imethod').addEventListener('change', function () { $('method').value = this.value; update(); });
  $('ix').addEventListener('input', function () { $('x').value = this.value; update(); });
  $('iy').addEventListener('input', function () { $('y').value = this.value; update(); });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      update();
    });
  });
  var trials = [];
  function render() {
    var body = $('trials'); body.textContent = '';
    if (!trials.length) { var td = body.insertRow().insertCell(); td.colSpan = 7; td.textContent = 'No readings yet'; return; }
    trials.forEach(function (t, i) {
      var tr = body.insertRow();
      [i + 1, t.k.name, t.use, t.yrs, f(t.p * 100, 2), f(t.cum * 100, 2), t.k.sti ? 'Yes' : 'No'].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    var v = val(); trials.push(v); if (trials.length > 8) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked'), msg = 'Trial recorded: ' + v.k.name + ', ' + f(v.cum * 100, 2) + '% over ' + v.yrs + ' yr.', ms = {};
    trials.forEach(function (t) { if (t.yrs === 5) ms[t.m] = t; });
    if (ms.condom && (ms.pill || ms.cut)) {
      var other = ms.cut || ms.pill;
      msg = 'Over 5 years: condom ' + f(ms.condom.cum * 100, 1) + '% vs ' + other.k.name + ' ' + f(other.cum * 100, 1) + '%. ' +
        (other.cum < ms.condom.cum ? other.k.name + ' prevents pregnancy better, but only the condom blocks STIs. ' : 'Only the condom blocks STIs. ') +
        (pick ? (pick.value === 'condom' ? 'Your prediction was correct: only the condom meets both needs, and it works best with correct, consistent use.' : 'Check your prediction: ' + M[pick.value].name + ' gives no STI protection.') : 'Choose a prediction to compare.');
    } else if (!pick) msg += ' Choose a prediction too.';
    else msg += ' Record the condom and another method at 5 years.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });
  window.addEventListener('resize', update);
  update();
  if (reduce) { clock = 1.9; drawModel(val()); } else requestAnimationFrame(frame);
})();
