/* LabKit: builds a two-tab 3D lab page (Explore + Investigate) from a spec, for the class 7 biology labs.
   LabKit({ eyebrow, title, intro, tab1, tab2, controls:[...], calc(v)->c, readings:[[label, fn(v,c)]], state(v,c), equation(v,c), insight(v,c),
            presets:{key:[name,{id:value}]}, columns:[[head, fn(v,c)]], chart:[label, fn(v,c), max], prompt,
            scene(T, root, K), frame(t, v, c, K) -> {title, size, labels}, hint })
   control: {id, label, min, max, step, value, fmt(v)}  or  {id, label, options:[[value, text]], value} */
(function () {
  'use strict';
  window.LabKit = function (S) {
    var $ = function (id) { return document.getElementById(id); }, esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    function ctl(c, p) {
      var id = p + c.id;
      if (c.options) return '<div class="control"><label for="' + id + '" style="font-weight:700">' + c.label + '</label><select id="' + id + '">' + c.options.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(c.value) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>';
      return '<div class="control"><div class="control-head"><label for="' + id + '">' + c.label + '</label><output id="' + id + 'out"></output></div><input id="' + id + '" type="range" min="' + c.min + '" max="' + c.max + '" step="' + (c.step || 1) + '" value="' + c.value + '"></div>';
    }
    var ctls = function (p) { return S.controls.map(function (c) { return ctl(c, p); }).join(''); };
    var rd = S.readings.map(function (r, i) { return '<div class="reading"><span>' + r[0] + '</span><b id="r' + i + '"></b></div>'; }).join('');
    document.body.insertAdjacentHTML('afterbegin',
      '<header class="hero"><p class="eyebrow">' + S.eyebrow + '</p><h1>' + S.title + '</h1><p>' + S.intro + '</p></header>' +
      '<nav class="tabs" role="tablist" aria-label="Lab activities"><button role="tab" aria-selected="true" aria-controls="explore" data-page="explore"><span class="step">1</span>' + (S.tab1 || 'Explore the model') + '</button><button role="tab" aria-selected="false" aria-controls="investigate" data-page="investigate"><span class="step">2</span>' + (S.tab2 || 'Investigate') + '</button></nav><main>' +
      '<section class="lab" id="explore" role="tabpanel"><div class="visual"></div><aside class="panel"><section class="card"><h2>' + (S.ctlTitle || 'Change the model') + '</h2>' + ctls('') + '<div class="equation" id="equation"></div></section>' +
      '<section class="card"><h2>Live readings</h2><div class="readings">' + rd + '<div class="reading" style="grid-column:1/-1"><span>What this means</span><b id="state"></b></div></div></section><section class="card insight wide"><h2>What to notice</h2><p id="insight"></p></section></aside></section>' +
      '<section class="lab" id="investigate" role="tabpanel" hidden><div class="visual"></div><aside class="panel"><section class="card"><h2>' + (S.tab2 || 'Investigate') + '</h2>' +
      (S.presets ? '<div class="control"><label for="preset" style="font-weight:700">Start from</label><select id="preset"><option value="own">Your own choice</option>' + Object.keys(S.presets).map(function (k) { return '<option value="' + k + '">' + S.presets[k][0] + '</option>'; }).join('') + '</select></div>' : '') +
      ctls('i') + '<div class="action"><button class="btn primary" id="record">Record this</button><button class="btn" id="clear">Clear readings</button></div><p class="feedback" id="feedback" aria-live="polite">' + (S.task || 'Change one thing at a time and record each result.') + '</p></section>' +
      '<section class="card"><h2>' + S.chart[0] + '</h2><div class="graphbox"><canvas id="graph" role="img" aria-label="Bar chart of recorded results"></canvas></div></section>' +
      '<section class="card"><h2>Your observations</h2><div class="table-wrap"><table><thead><tr><th>#</th>' + S.columns.map(function (c) { return '<th>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody id="trials"></tbody></table></div></section>' +
      '<section class="card insight wide"><h2>Investigation prompt</h2><p>' + S.prompt + '</p></section></aside></section></main>');
    var K = { log: [] };
    function read(p) { var v = {}; S.controls.forEach(function (c) { var e = $(p + c.id); v[c.id] = c.options ? (isNaN(+e.value) ? e.value : +e.value) : +e.value; }); return v; }
    function outs(p) { var v = read(p); S.controls.forEach(function (c) { if (!c.options) $(p + c.id + 'out').textContent = c.fmt ? c.fmt(v[c.id], v) : v[c.id]; }); return v; }
    K.read = function () { return read(!$('investigate').hidden ? 'i' : ''); };
    K.calc = function (v) { return S.calc(v); };
    function update() {
      var v = outs(''), c = S.calc(v);
      S.readings.forEach(function (r, i) { $('r' + i).textContent = r[1](v, c); });
      $('state').textContent = S.state(v, c); $('equation').innerHTML = S.equation(v, c); $('insight').innerHTML = S.insight(v, c);
    }
    function render() {
      var b = $('trials'); b.innerHTML = '';
      if (!K.log.length) { var x = b.insertRow().insertCell(); x.colSpan = S.columns.length + 1; x.textContent = 'Nothing recorded yet'; return; }
      K.log.forEach(function (r, i) { var tr = b.insertRow(); tr.insertCell().textContent = i + 1; r.cells.forEach(function (x) { tr.insertCell().textContent = String(x); }); });
    }
    function graph() {
      var cv = $('graph'); if (!cv || !cv.offsetWidth) return; var dpr = window.devicePixelRatio || 1, w = cv.offsetWidth, h = 190; cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
      var g = cv.getContext('2d'); g.scale(dpr, dpr); g.clearRect(0, 0, w, h); g.font = '12px system-ui';
      var rows = K.log.slice(-8), mx = S.chart[2] || Math.max.apply(null, rows.map(function (r) { return r.y; }).concat([1]));
      g.strokeStyle = '#dce4ee'; g.beginPath(); g.moveTo(34, 10); g.lineTo(34, h - 26); g.lineTo(w - 6, h - 26); g.stroke();
      g.fillStyle = '#63758b'; g.fillText(String(Math.round(mx)), 2, 16); g.fillText('0', 20, h - 28);
      if (!rows.length) { g.fillText('Record results to compare them here.', 46, h / 2); return; }
      var bw = Math.min(56, (w - 50) / rows.length - 10);
      rows.forEach(function (r, i) { var x = 44 + i * (bw + 10), bh = Math.max(2, (h - 40) * Math.min(1, r.y / mx)); g.fillStyle = r.y / mx > 0.66 ? '#3fbf6a' : r.y / mx > 0.33 ? '#ffc20e' : '#ff7043'; g.fillRect(x, h - 26 - bh, bw, bh); g.fillStyle = '#182c46'; g.fillText(String(Math.round(r.y)), x + 2, h - 30 - bh); g.fillStyle = '#63758b'; g.fillText('#' + (K.log.length - rows.length + i + 1), x + 2, h - 10); });
    }
    S.controls.forEach(function (c) {
      $(c.id).addEventListener('input', update); $(c.id).addEventListener('change', update);
      var ie = $('i' + c.id); ['input', 'change'].forEach(function (ev) { ie.addEventListener(ev, function () { if ($('preset')) $('preset').value = 'own'; outs('i'); }); });
    });
    if ($('preset')) $('preset').addEventListener('change', function () { var p = S.presets[this.value]; if (!p) return; Object.keys(p[1]).forEach(function (k) { $('i' + k).value = p[1][k]; }); outs('i'); });
    $('record').addEventListener('click', function () {
      var v = outs('i'), c = S.calc(v); K.log.push({ cells: S.columns.map(function (x) { return x[1](v, c); }), y: S.chart[1](v, c) }); render(); graph();
      $('feedback').textContent = S.feedback ? S.feedback(v, c, K.log) : 'Recorded. Change one thing and record again.';
    });
    $('clear').addEventListener('click', function () { K.log = []; render(); graph(); });
    document.querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); }); document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; }); setTimeout(graph, 0); }); });
    addEventListener('resize', graph);
    update(); outs('i'); render();
    K.M = function (c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o || {})); };
    K.V = Viewer3D({ aria: S.aria || S.title, hint: S.hint, scene: function (T, root) { K.T = T; S.scene(T, root, K); }, frame: function (t) { var v = K.read(); return S.frame(t, v, S.calc(v), K); } });
    return K;
  };
})();
