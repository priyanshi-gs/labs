(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Simple timing model (ms) with typical textbook-scale delays.
  var RECEPTOR = 1, SYN = 0.5, MUSCLE = 15, CORD_TO_BRAIN = 0.5 /* m */, THINK = 150, PERCEIVE = 50, THRESH = 45; // °C pain threshold
  var SLOW = 16; // animation slow-motion factor
  var SENS = '#1f74d6', MOTOR = '#c8102e', RELAY = '#7a3fb0', BRAIN = '#d9a400';

  function f(x, d) { return Number(x.toFixed(d)).toString(); }
  function model(v, L, temp, cut) {
    var leg = L / v * 1000, up = CORD_TO_BRAIN / v * 1000;
    var m = { v: v, L: L, temp: temp, cut: !!cut, leg: leg, up: up, trig: temp >= THRESH };
    m.tSens = RECEPTOR + leg;                       // impulse reaches spinal cord
    m.tRelay = m.tSens + 2 * SYN;                   // two synapses: sensory -> relay -> motor
    m.tMotor = m.tRelay + leg;                      // impulse reaches muscle
    m.reflex = m.tMotor + MUSCLE;                   // hand starts to withdraw
    m.brainArr = m.tSens + SYN + up;                // message arrives at brain
    m.pain = m.brainArr + PERCEIVE;                 // pain is felt
    m.vol = m.brainArr + THINK + up + SYN + leg + SYN + MUSCLE; // brain decides, command travels down
    m.withdraw = m.cut ? m.vol : m.reflex;
    m.saved = m.vol - m.reflex;
    return m;
  }
  function val() { return model(+$('x').value, +$('y').value, +$('temp').value, $('cut').checked); }

  function resize(c) {
    var r = c.getBoundingClientRect(); if (!r.width || !r.height) return null;
    var d = Math.min(window.devicePixelRatio || 1, 2), w = r.width, h = r.height;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    var g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return { g: g, w: w, h: h };
  }
  function text(g, s, x, y, col, size, align, bold) {
    g.font = (bold ? '700 ' : '600 ') + size + 'px system-ui'; g.textAlign = align || 'center';
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.92)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
  }
  function lerpPath(pts, k) {
    k = Math.max(0, Math.min(1, k)); var L = [0], i;
    for (i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var d = k * L[L.length - 1];
    for (i = 1; i < pts.length; i++) if (d <= L[i]) { var q = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [pts[i - 1][0] + q * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + q * (pts[i][1] - pts[i - 1][1])]; }
    return pts[pts.length - 1];
  }
  function line(g, pts, col, w, dash) { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); g.setLineDash([]); }

  var t = 0, last = 0, lastLoc = '';
  function locate(m, t) {
    if (!m.trig) return 'No impulse (below pain threshold)';
    if (t < RECEPTOR) return 'Receptor in skin';
    if (t < m.tSens) return 'Sensory neuron';
    if (m.cut && t < m.brainArr) return 'Spinal cord → brain';
    if (!m.cut && t < m.tRelay) return 'Relay neuron (spinal cord)';
    if (!m.cut && t < m.tMotor) return 'Motor neuron';
    if (!m.cut && t < m.reflex) return 'Muscle contracting';
    if (t < m.vol) return m.cut ? 'Brain deciding / command down' : 'Hand withdrawn; brain informed';
    return 'Response complete';
  }

  function drawModel(m) {
    var o = resize($('model')); if (!o) return; var g = o.g, w = o.w, h = o.h, route = $('route').value;
    var fs = Math.max(10, Math.min(13, w * 0.022));
    g.clearRect(0, 0, w, h); var bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#eef3f9'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(19, w * 0.034)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('Reflex arc: withdrawing the hand from heat', 16, 28, w - 32);
    g.fillStyle = '#63758b'; g.font = '12px system-ui'; g.fillText('Slow motion ×' + SLOW + '   t = ' + f(Math.min(t, m.vol), 0) + ' ms after touch', 16, 46, w - 32);

    var s = Math.min(w, h * 1.3);
    var cordX = w * 0.74, cordY = h * 0.56, cr = s * 0.085;
    var brainX = cordX, brainY = h * 0.2;
    var withdrawK = !m.trig ? 0 : Math.max(0, Math.min(1, (t - m.withdraw) / 60));
    var plateX = w * 0.17, plateY = h * 0.84;
    var hand = [plateX, plateY - 14 - withdrawK * h * 0.12];
    var elbow = [w * 0.33, h * 0.62 - withdrawK * h * 0.05], shoulder = [w * 0.5, h * 0.42];
    var muscle = [(elbow[0] + shoulder[0]) / 2, (elbow[1] + shoulder[1]) / 2];

    // hot plate
    var hot = Math.max(0, Math.min(1, (m.temp - 25) / 65));
    g.fillStyle = 'rgb(' + Math.round(120 + 135 * hot) + ',' + Math.round(120 - 60 * hot) + ',' + Math.round(130 - 100 * hot) + ')';
    g.fillRect(plateX - s * 0.12, plateY, s * 0.24, 10);
    if (m.trig) for (var k = 0; k < 3; k++) { g.strokeStyle = 'rgba(220,60,20,.5)'; g.lineWidth = 2; g.beginPath(); var hx = plateX - 30 + k * 30; g.moveTo(hx, plateY - 4); g.quadraticCurveTo(hx + 6 * Math.sin(t / 8 + k), plateY - 16, hx, plateY - 28); g.stroke(); }
    text(g, 'Hot plate ' + m.temp + ' °C', plateX, plateY + 26, '#7a2a10', fs, 'center', true);

    // arm
    line(g, [hand, elbow, shoulder], '#f1cfb4', s * 0.06);
    g.fillStyle = '#e8b896'; g.beginPath(); g.ellipse(hand[0], hand[1], s * 0.05, s * 0.032, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = withdrawK > 0 ? '#d8737f' : '#e9a3a8'; g.beginPath(); g.ellipse(muscle[0], muscle[1], s * 0.05 * (1 - 0.15 * withdrawK), s * 0.026 * (1 + 0.4 * withdrawK), Math.atan2(shoulder[1] - elbow[1], shoulder[0] - elbow[0]), 0, Math.PI * 2); g.fill();
    text(g, 'Effector: arm muscle', muscle[0] - s * 0.02, muscle[1] - s * 0.05, MOTOR, fs, 'center', true);
    text(g, 'Receptor (skin)', hand[0] + s * 0.07, hand[1] - s * 0.03, SENS, fs, 'left', true);

    // spinal cord cross-section and brain
    var arcA = route === 'brain' ? 0.25 : 1, brA = route === 'arc' ? 0.3 : 1;
    g.fillStyle = '#f4f0e6'; g.strokeStyle = '#9a8f78'; g.lineWidth = 2; g.beginPath(); g.ellipse(cordX, cordY, cr * 1.25, cr, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#c9b8a8'; g.beginPath(); g.ellipse(cordX - cr * 0.35, cordY, cr * 0.38, cr * 0.7, 0.3, 0, Math.PI * 2); g.ellipse(cordX + cr * 0.35, cordY, cr * 0.38, cr * 0.7, -0.3, 0, Math.PI * 2); g.fill();
    text(g, 'Spinal cord (grey matter)', cordX, cordY + cr + fs + 6, '#5a4f3a', fs, 'center', true);
    g.globalAlpha = brA;
    g.fillStyle = '#f3d9e0'; g.strokeStyle = '#b07a8a'; g.beginPath(); g.ellipse(brainX, brainY, s * 0.13, s * 0.075, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    text(g, 'Brain', brainX, brainY + 4, '#6a2a40', fs, 'center', true);
    g.globalAlpha = 1;

    var relay = [cordX - cr * 0.1, cordY];
    var sensPath = [hand, elbow, shoulder, [cordX - cr * 1.8, cordY - cr * 0.6], [cordX - cr * 0.5, cordY - cr * 0.45], relay];
    var motorPath = [relay, [cordX + cr * 0.4, cordY + cr * 0.4], [cordX - cr * 1.6, cordY + cr * 0.9], [shoulder[0] + 8, shoulder[1] + 10], muscle];
    var brainPath = [[cordX - cr * 0.5, cordY - cr * 0.45], [cordX - cr * 0.2, cordY - cr * 1.1], [brainX, brainY + s * 0.075]];

    g.globalAlpha = arcA; line(g, sensPath, SENS, 3); line(g, motorPath, MOTOR, 3);
    g.fillStyle = m.cut ? '#555' : RELAY; g.beginPath(); g.arc(relay[0], relay[1], 6, 0, Math.PI * 2); g.fill();
    if (m.cut) { g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.moveTo(relay[0] - 9, relay[1] - 9); g.lineTo(relay[0] + 9, relay[1] + 9); g.moveTo(relay[0] + 9, relay[1] - 9); g.lineTo(relay[0] - 9, relay[1] + 9); g.stroke(); }
    if (w > 460) {
      text(g, 'Sensory neuron', (shoulder[0] + cordX - cr * 1.8) / 2, (shoulder[1] + cordY - cr * 0.6) / 2 - 10, SENS, fs, 'center', true);
      text(g, 'Motor neuron', (shoulder[0] + cordX - cr * 1.6) / 2 + 10, (shoulder[1] + cordY + cr * 0.9) / 2 + 22, MOTOR, fs, 'center', true);
      text(g, m.cut ? 'Relay blocked' : 'Relay neuron', cordX + cr * 1.4, cordY - 4, RELAY, fs, 'left', true);
    }
    g.globalAlpha = brA; line(g, brainPath, BRAIN, 3, [6, 4]);
    if (w > 460) text(g, 'To brain (awareness)', cordX + 10, (cordY + brainY) / 2, '#8a6a00', fs, 'left', true);
    g.globalAlpha = 1;

    function dot(p, col) { g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], 7, 0, Math.PI * 2); g.fill(); g.stroke(); }
    if (m.trig) {
      if (t >= RECEPTOR && t < m.tSens) dot(lerpPath(sensPath, (t - RECEPTOR) / m.leg), SENS);
      if (!m.cut && t >= m.tSens && t < m.tRelay) dot(relay, RELAY);
      if (!m.cut && t >= m.tRelay && t < m.tMotor) dot(lerpPath(motorPath, (t - m.tRelay) / m.leg), MOTOR);
      if (t >= m.tSens + SYN && t < m.brainArr) dot(lerpPath(brainPath, (t - m.tSens - SYN) / m.up), BRAIN);
      if (m.cut && t >= m.brainArr + THINK && t < m.vol - MUSCLE) dot(lerpPath(motorPath.slice().reverse().concat([]).reverse(), (t - m.brainArr - THINK) / (m.vol - MUSCLE - m.brainArr - THINK)), MOTOR);
      if (t >= m.pain) text(g, '"Ouch!" pain felt at ' + f(m.pain, 0) + ' ms', brainX, brainY - s * 0.09, '#6a2a40', fs, 'center', true);
      if (t >= m.withdraw) text(g, 'Hand withdrawn at ' + f(m.withdraw, 0) + ' ms', plateX + s * 0.05, hand[1] - s * 0.08, '#13875b', fs, 'center', true);
    } else text(g, 'Below ' + THRESH + ' °C: pain receptors not triggered', 16, plateY - s * 0.22, '#63758b', fs, 'left', true);
  }

  var trials = [];
  function drawInvestigation() {
    var o = resize($('investigation')); if (!o) return; var g = o.g, w = o.w, h = o.h, cur = model(+$('x').value, +$('y').value, 70, false);
    g.clearRect(0, 0, w, h); var bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#eef3f9'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(18, w * 0.033)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('Reflex time vs voluntary response time', 16, 28, w - 32);
    var rows = trials.concat([cur]), L = 60, R = w - 20, T = 62, B = h - 56, ymax = 400;
    var Y = function (ms) { return B - Math.min(ms, ymax) / ymax * (B - T); };
    g.strokeStyle = '#dce4ee'; g.lineWidth = 1; g.fillStyle = '#63758b'; g.font = '11px system-ui';
    for (var c = 0; c <= ymax; c += 100) { g.beginPath(); g.moveTo(L, Y(c)); g.lineTo(R, Y(c)); g.stroke(); g.textAlign = 'right'; g.fillText(c, L - 6, Y(c) + 4); }
    g.save(); g.translate(16, (T + B) / 2); g.rotate(-Math.PI / 2); g.fillStyle = '#182c46'; g.font = '600 12px system-ui'; g.textAlign = 'center'; g.fillText('Time after touch (ms)', 0, 0); g.restore();
    var slot = (R - L) / rows.length, bw = Math.min(24, slot * 0.32);
    rows.forEach(function (r, i) {
      var x = L + slot * (i + 0.5);
      g.fillStyle = MOTOR; g.fillRect(x - bw - 2, Y(r.reflex), bw, B - Y(r.reflex));
      g.fillStyle = BRAIN; g.fillRect(x + 2, Y(r.vol), bw, B - Y(r.vol));
      g.fillStyle = '#002147'; g.textAlign = 'center'; g.font = '700 11px system-ui';
      g.fillText(i === rows.length - 1 ? 'now' : 'T' + (i + 1), x, B + 15);
      g.font = '10px system-ui'; g.fillText(r.v + ' m/s', x, B + 28);
    });
    g.font = '11px system-ui'; g.textAlign = 'left';
    g.fillStyle = MOTOR; g.fillRect(L, h - 18, 10, 10); g.fillStyle = '#182c46'; g.fillText('Reflex (spinal cord)', L + 14, h - 9);
    g.fillStyle = BRAIN; g.fillRect(L + 150, h - 18, 10, 10); g.fillStyle = '#182c46'; g.fillText('Voluntary (via brain)', L + 164, h - 9);
  }

  function update() {
    var m = val();
    $('tempout').textContent = m.temp + ' °C'; $('xout').textContent = m.v + ' m/s'; $('yout').textContent = f(m.L, 2) + ' m';
    $('ix').value = m.v; $('iy').value = m.L; $('ixout').textContent = m.v + ' m/s'; $('iyout').textContent = f(m.L, 2) + ' m';
    if (!m.trig) {
      ['r1', 'r2', 'r3', 'r4'].forEach(function (id) { $(id).textContent = '—'; });
      $('state').textContent = 'No reflex (only warm)';
      $('equation').textContent = 'Stimulus ' + m.temp + ' °C < ' + THRESH + ' °C threshold → no impulse';
      $('insight').innerHTML = 'At ' + m.temp + ' °C the plate is only warm. Pain receptors in the skin are not stimulated, so <strong>no impulse starts</strong> and no reflex is needed. Raise the temperature above ' + THRESH + ' °C.';
    } else {
      $('r1').textContent = m.cut ? 'none (blocked)' : f(m.reflex, 1) + ' ms';
      $('r2').textContent = f(m.pain, 0) + ' ms';
      $('r3').textContent = f(m.vol, 0) + ' ms';
      $('r4').textContent = m.cut ? '0 ms' : f(m.saved, 0) + ' ms';
      $('state').textContent = m.cut ? 'Slow voluntary pull-away' : 'Hand jerks away (reflex)';
      $('equation').textContent = 't(reflex) = ' + RECEPTOR + ' + 2 × (' + f(m.L, 2) + ' m ÷ ' + m.v + ' m/s) + 2 × ' + SYN + ' + ' + MUSCLE + ' = ' + f(m.reflex, 1) + ' ms';
      $('insight').innerHTML = m.cut
        ? 'With the relay in the spinal cord blocked there is <strong>no reflex</strong>. The hand moves only after the brain feels pain and decides to act, at <strong>' + f(m.vol, 0) + ' ms</strong>, so the skin stays on the hot plate much longer and may be burnt.'
        : 'Receptor → sensory neuron → <strong>relay neuron in the spinal cord</strong> → motor neuron → muscle. The hand moves at <strong>' + f(m.reflex, 0) + ' ms</strong>, before you even feel pain at ' + f(m.pain, 0) + ' ms. The brain still gets the message, but thinking would take ' + f(m.vol, 0) + ' ms, so the reflex saves <strong>' + f(m.saved, 0) + ' ms</strong>. ' + (m.temp >= 75 ? 'A hotter plate does not make the impulse faster; it triggers more receptors and a stronger pull.' : 'Reflexes are automatic and involuntary: we do not think about them.');
    }
    $('caption').textContent = m.trig ? (m.cut ? 'Relay blocked: brain route only' : 'Reflex at ' + f(m.reflex, 0) + ' ms vs thinking at ' + f(m.vol, 0) + ' ms') : 'Stimulus below threshold';
    if (reduce) { t = m.trig ? m.vol : 0; drawModel(m); $('phase').textContent = 'Animation paused (reduced motion)'; }
    drawInvestigation();
  }

  function frame(ts) {
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    var m = val();
    t += dt * 1000 / SLOW; if (t > (m.trig ? m.vol : 60) + 120) t = 0;
    if (!$('explore').hidden) {
      drawModel(m); var loc = locate(m, t);
      if (loc !== lastLoc) { lastLoc = loc; $('phase').textContent = loc; }
    }
    requestAnimationFrame(frame);
  }

  ['temp', 'x', 'y', 'route', 'cut'].forEach(function (id) { $(id).addEventListener('input', function () { t = 0; update(); }); $(id).addEventListener('change', update); });
  $('ix').addEventListener('input', function () { $('x').value = this.value; update(); });
  $('iy').addEventListener('input', function () { $('y').value = this.value; update(); });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      update();
    });
  });

  function render() {
    var body = $('trials'); body.textContent = '';
    if (!trials.length) { var td = body.insertRow().insertCell(); td.colSpan = 6; td.textContent = 'No readings yet'; return; }
    trials.forEach(function (r, i) {
      var tr = body.insertRow();
      [i + 1, r.v, f(r.L, 2), f(r.reflex, 1), f(r.vol, 0), f(r.saved, 0)].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    var r = model(+$('x').value, +$('y').value, 70, false); trials.push(r); if (trials.length > 8) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked'), msg = 'Trial recorded: reflex ' + f(r.reflex, 1) + ' ms, voluntary ' + f(r.vol, 0) + ' ms.';
    var a = trials.filter(function (x) { return x.v === 60; }).pop(), b = a && trials.filter(function (x) { return x.v === 30 && x.L === a.L; }).pop();
    if (a && b) {
      msg = 'Halving speed (60 → 30 m/s) changed reflex time from ' + f(a.reflex, 1) + ' to ' + f(b.reflex, 1) + ' ms (×' + f(b.reflex / a.reflex, 2) + '). Only the travel time doubles; synapse and muscle delays stay fixed. ' +
        (pick ? (pick.value === 'less' ? 'Your prediction was correct.' : 'Check your prediction: it increases, but by less than double.') : 'Now choose a prediction to compare.');
    } else if (trials.length > 1) {
      var p = trials[trials.length - 2];
      msg += ' Compared with the previous trial the reflex is ' + (r.reflex < p.reflex ? 'faster' : r.reflex > p.reflex ? 'slower' : 'the same') + '. The reflex is always faster than the brain route.';
    } else if (!pick) msg += ' Choose a prediction too.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });

  window.addEventListener('resize', update);
  update();
  if (!reduce) requestAnimationFrame(frame);
})();
