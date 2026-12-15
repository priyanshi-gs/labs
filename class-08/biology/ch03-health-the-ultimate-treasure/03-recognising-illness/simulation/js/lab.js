/* Recognising illness: observe signs over 10 days and record them with their duration.
   The people here are made-up examples; the lab never names an illness. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var FEVER = 37.5, HIGH = 39;
  var SIGNS = [
    { k: 'fever', name: 'Fever (high temperature)' },
    { k: 'cough', name: 'Cough' },
    { k: 'nose', name: 'Runny nose / sneezing' },
    { k: 'rash', name: 'Rash (red spots)' },
    { k: 'tired', name: 'Tiredness' },
    { k: 'tummy', name: 'Stomach ache' },
    { k: 'head', name: 'Headache' }
  ];
  var NAME = {}; SIGNS.forEach(function (s) { NAME[s.k] = s.name; });
  // each person: temperature on days 1-10 and [first day, last day] of each other sign
  var PEOPLE = [
    { id: 'A', label: 'Person A', temp: [38.4, 38.8, 38.3, 37.6, 37.0, 36.9, 36.8, 36.8, 36.8, 36.8], s: { cough: [2, 7], nose: [1, 5], tired: [1, 4] } },
    { id: 'B', label: 'Person B', temp: [37.9, 37.3, 36.9, 36.8, 36.8, 36.7, 36.8, 36.8, 36.7, 36.8], s: { tummy: [1, 2], tired: [1, 3], head: [1, 2] } },
    { id: 'C', label: 'Person C', temp: [38.1, 38.3, 37.4, 36.9, 36.8, 36.8, 36.8, 36.9, 36.8, 36.8], s: { rash: [2, 6], tired: [1, 3], head: [1, 1] } },
    { id: 'D', label: 'Person D', temp: [36.9, 37.1, 37.0, 37.2, 37.1, 36.9, 37.2, 37.1, 37.0, 37.1], s: { cough: [1, 10], tired: [4, 10] } },
    { id: 'E', label: 'Person E', temp: [37.8, 38.6, 39.2, 39.4, 39.0, 38.7, 38.2, 37.6, 37.0, 36.9], s: { head: [1, 6], tired: [1, 8] } }
  ];
  function person(id) { return PEOPLE.filter(function (p) { return p.id === id; })[0]; }
  function signsOn(p, d) {
    var out = [];
    if (p.temp[d - 1] >= FEVER) out.push('fever');
    SIGNS.forEach(function (s) { var r = p.s[s.k]; if (r && d >= r[0] && d <= r[1]) out.push(s.k); });
    return out;
  }
  // first day and days so far for each sign seen up to day d
  function history(p, d) {
    var h = {};
    for (var i = 1; i <= d; i++) signsOn(p, i).forEach(function (k) { if (!h[k]) h[k] = { first: i, last: i, days: 0 }; h[k].last = i; h[k].days++; });
    return h;
  }
  function state(id, d) {
    var p = person(id), today = signsOn(p, d), h = history(p, d), maxT = 0, feverRun = 0;
    for (var i = 1; i <= d; i++) maxT = Math.max(maxT, p.temp[i - 1]);
    for (i = d; i >= 1 && p.temp[i - 1] >= FEVER; i--) feverRun++;
    var longest = null; Object.keys(h).forEach(function (k) { if (!longest || h[k].days > h[longest].days) longest = k; });
    var anyEver = Object.keys(h).length > 0, worry = maxT >= HIGH || feverRun > 3 || (longest && h[longest].days > 7 && today.indexOf(longest) >= 0);
    var advice = !anyEver ? 'No signs seen' : worry ? 'Tell an adult now; see a doctor' : today.length ? 'Tell a trusted adult; keep watching' : 'Signs have stopped; keep the record';
    return { p: p, day: d, temp: p.temp[d - 1], today: today, h: h, maxT: maxT, feverRun: feverRun, feverDays: h.fever ? h.fever.days : 0, longest: longest, worry: worry, advice: advice, signs: SIGNS, FEVER: FEVER };
  }
  function f(x) { return x.toFixed(1); }

  // fill selects and the tick boxes
  ['person', 'iperson'].forEach(function (id) { $(id).innerHTML = PEOPLE.map(function (p) { return '<option value="' + p.id + '">' + p.label + ' (made-up example)</option>'; }).join(''); });
  $('ticks').innerHTML = SIGNS.map(function (s) { return '<label><input type="checkbox" value="' + s.k + '"> ' + s.name + '</label>'; }).join('');

  function activeTab() { return $('investigate').hidden ? 'explore' : 'investigate'; }
  window.__illVal = function () {
    return activeTab() === 'explore' ? state($('person').value, +$('day').value) : state($('iperson').value, +$('iday').value);
  };
  window.__illNames = NAME;

  function update() {
    var v = state($('person').value, +$('day').value);
    $('dayout').textContent = 'Day ' + v.day; $('idayout').textContent = 'Day ' + $('iday').value;
    $('r1').textContent = f(v.temp) + ' °C' + (v.temp >= FEVER ? ' (fever)' : ' (normal)');
    $('r2').textContent = v.today.length ? v.today.length + ': ' + v.today.map(function (k) { return NAME[k].replace(/ \(.*\)/, ''); }).join(', ') : 'none';
    $('r3').textContent = v.longest ? NAME[v.longest].replace(/ \(.*\)/, '') + ' — ' + v.h[v.longest].days + ' day' + (v.h[v.longest].days > 1 ? 's' : '') : '—';
    $('r4').textContent = String(v.feverDays);
    $('state').textContent = v.advice;
    $('equation').textContent = 'Duration = last day seen − first day seen + 1' + (v.longest ? ' → ' + NAME[v.longest].replace(/ \(.*\)/, '') + ': ' + v.h[v.longest].last + ' − ' + v.h[v.longest].first + ' + 1 = ' + v.h[v.longest].days + ' days' : '');
    var ins = 'Normal body temperature is about <strong>37 °C</strong>; 37.5 °C or more is a fever. ';
    if (!v.today.length && !Object.keys(v.h).length) ins += 'No signs yet. Keep watching and keep a record day by day.';
    else if (!v.today.length) ins += 'No signs today. Keeping the record of what happened (and for how long) is still useful.';
    else ins += 'Today you can observe: <strong>' + v.today.map(function (k) { return NAME[k].replace(/ \(.*\)/, '').toLowerCase(); }).join(', ') + '</strong>. ';
    if (v.worry) ins += ' A temperature of 39 °C or more, a fever lasting more than 3 days, or a sign that lasts more than a week are reasons to <strong>see a doctor</strong>.';
    ins += ' Different illnesses can show the same signs, so signs alone cannot tell which illness it is — that is the doctor’s job.';
    $('insight').innerHTML = ins;
    drawGraph();
  }

  // ---------- observation log ----------
  var log = [];
  function render() {
    var body = $('trials'); body.textContent = '';
    if (!log.length) { body.insertRow().insertCell().textContent = 'No days recorded yet'; body.rows[0].cells[0].colSpan = 3; $('summary').innerHTML = '<li>Record a few days to see durations.</li>'; return; }
    log.slice().sort(function (a, b) { return a.day - b.day; }).forEach(function (r) {
      var tr = body.insertRow();
      [r.day, f(r.temp), r.seen.length ? r.seen.map(function (k) { return NAME[k].replace(/ \(.*\)/, ''); }).join(', ') : 'none'].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
    var d = {};
    log.forEach(function (r) { r.seen.forEach(function (k) { if (!d[k]) d[k] = { first: r.day, last: r.day }; d[k].first = Math.min(d[k].first, r.day); d[k].last = Math.max(d[k].last, r.day); }); });
    var keys = Object.keys(d);
    $('summary').innerHTML = keys.length ? keys.map(function (k) { var n = d[k].last - d[k].first + 1; return '<li><b>' + NAME[k] + '</b>: day ' + d[k].first + (n > 1 ? '–' + d[k].last : '') + ' (' + n + ' day' + (n > 1 ? 's' : '') + ')</li>'; }).join('') : '<li>No signs recorded.</li>';
  }
  $('record').addEventListener('click', function () {
    var id = $('iperson').value, day = +$('iday').value, v = state(id, day);
    if (log.length && log[0].id !== id) log = [];
    var seen = Array.prototype.slice.call(document.querySelectorAll('#ticks input:checked')).map(function (x) { return x.value; });
    log = log.filter(function (r) { return r.day !== day; }); log.push({ id: id, day: day, temp: v.temp, seen: seen });
    var missed = v.today.filter(function (k) { return seen.indexOf(k) < 0; }), extra = seen.filter(function (k) { return v.today.indexOf(k) < 0; });
    var msg = 'Day ' + day + ' recorded. ' + (missed.length || extra.length
      ? (missed.length ? 'Look again — you missed: ' + missed.map(function (k) { return NAME[k]; }).join(', ') + '. ' : '') + (extra.length ? 'Not visible today: ' + extra.map(function (k) { return NAME[k]; }).join(', ') + '. ' : '')
      : 'You recorded every sign correctly. ');
    var pick = document.querySelector('input[name=pred]:checked');
    if (log.length >= 5) msg += pick ? (pick.value === 'log' ? 'Your prediction is right: signs, start day and duration help the doctor most.' : 'Check your prediction: a guessed name can be wrong; the doctor needs what you saw and for how long.') : 'Now answer the prediction question.';
    $('feedback').textContent = msg;
    render(); drawGraph();
    if (day < 10) { $('iday').value = day + 1; document.querySelectorAll('#ticks input').forEach(function (x) { x.checked = false; }); update(); }
  });
  $('clear').addEventListener('click', function () { log = []; render(); drawGraph(); $('feedback').textContent = 'Log cleared. Start again at day 1.'; });

  // ---------- temperature graph ----------
  function drawGraph() {
    var c = $('investigation'), r = c.getBoundingClientRect(); if (!r.width || !r.height) return;
    var dp = Math.min(window.devicePixelRatio || 1, 2), w = r.width, h = r.height;
    if (c.width !== Math.round(w * dp)) { c.width = Math.round(w * dp); c.height = Math.round(h * dp); }
    var g = c.getContext('2d'); g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, w, h);
    var p = person($('iperson').value), L = 40, R = w - 12, T = 12, B = h - 34, lo = 36, hi = 40;
    var X = function (d) { return L + (d - 1) / 9 * (R - L); }, Y = function (t) { return B - (t - lo) / (hi - lo) * (B - T); };
    g.font = '11px system-ui'; g.fillStyle = '#63758b'; g.strokeStyle = '#dce4ee'; g.lineWidth = 1;
    for (var t = lo; t <= hi; t++) { g.beginPath(); g.moveTo(L, Y(t)); g.lineTo(R, Y(t)); g.stroke(); g.textAlign = 'right'; g.fillText(t + '°', L - 5, Y(t) + 4); }
    for (var d = 1; d <= 10; d++) { g.textAlign = 'center'; g.fillText(d, X(d), B + 14); }
    g.fillText('Day', (L + R) / 2, B + 28);
    g.strokeStyle = '#f0a020'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(L, Y(FEVER)); g.lineTo(R, Y(FEVER)); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#b06d00'; g.textAlign = 'left'; g.fillText('fever line 37.5 °C', L + 4, Y(FEVER) - 4);
    var mine = log.filter(function (x) { return x.id === p.id; }).sort(function (a, b) { return a.day - b.day; });
    if (mine.length) {
      g.strokeStyle = '#dc143c'; g.lineWidth = 2; g.beginPath(); mine.forEach(function (x, i) { if (i) g.lineTo(X(x.day), Y(x.temp)); else g.moveTo(X(x.day), Y(x.temp)); }); g.stroke();
      mine.forEach(function (x) { g.fillStyle = x.temp >= FEVER ? '#dc143c' : '#1f74d6'; g.beginPath(); g.arc(X(x.day), Y(x.temp), 4.5, 0, Math.PI * 2); g.fill(); });
    } else { g.fillStyle = '#63758b'; g.textAlign = 'center'; g.fillText('Record days to plot the temperature', (L + R) / 2, (T + B) / 2); }
    var cd = +$('iday').value; g.strokeStyle = '#002147'; g.lineWidth = 1; g.strokeRect(X(cd) - 6, T, 12, B - T);
  }

  ['person', 'day', 'iday'].forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  $('iperson').addEventListener('change', function () { log = []; render(); $('iday').value = 1; $('feedback').textContent = 'New person: start again at day 1.'; update(); });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      update();
    });
  });
  window.addEventListener('resize', update);
  render(); update();
})();
