/* Tabs, guided flow and a single animation loop that only runs the visible activity.
   Shared by every lab (kit). Adds, without any change to a lab's HTML:
   - "Activity n of N" progress in the header, and a tick on tabs already visited
   - a "Next activity" button at the end of each activity's panel
   - arrow-key navigation between tabs, and a shadow under the tab bar once it sticks
   - filled slider tracks (CSS --pct) and a hint that fades after the first touch */
(function () {
  var acts = LAB.activities, current = null, last = 0, seen = {};
  var bar = document.querySelector('.tabs');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tabs [data-tab]'));
  var titleOf = function (t) { return t.textContent.replace(/^\s*\d+\s*/, '').trim(); };

  // ── progress in the header ──
  var progress = document.createElement('div');
  progress.className = 'progress';
  progress.innerHTML = '<span class="label"></span><span class="dots">' + tabs.map(function () { return '<i></i>'; }).join('') + '</span>';
  var top = document.querySelector('.top');
  if (top && tabs.length > 1) top.appendChild(progress);

  // ── "Next activity" buttons ──
  tabs.forEach(function (t, i) {
    var panel = document.querySelector('#act-' + t.dataset.tab + ' .panel');
    if (!panel || tabs.length < 2) return;
    var nxt = tabs[(i + 1) % tabs.length], lastOne = i === tabs.length - 1;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'next';
    b.innerHTML = '<div><small>' + (lastOne ? 'All done? Start again' : 'Next activity') + '</small><span>' + titleOf(nxt) + '</span></div><i aria-hidden="true">' + (lastOne ? '↺' : '→') + '</i>';
    b.addEventListener('click', function () { show(nxt.dataset.tab); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    panel.appendChild(b);
  });

  // Panels must be visible before an activity measures its canvas, so init each one on first show.
  var ready = {};
  function show(id) {
    current = id; seen[id] = true;
    var idx = 0;
    tabs.forEach(function (t, i) {
      var on = t.dataset.tab === id;
      if (on) idx = i;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      t.classList.toggle('seen', !!seen[t.dataset.tab] && !on);
      if (on && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    });
    progress.querySelector('.label').textContent = 'Activity ' + (idx + 1) + ' of ' + tabs.length;
    progress.querySelectorAll('.dots i').forEach(function (d, i) { d.className = i === idx ? 'now' : seen[tabs[i].dataset.tab] ? 'seen' : ''; });
    document.querySelectorAll('.act').forEach(function (s) { s.hidden = s.id !== 'act-' + id; });
    if (!acts[id]) return;
    if (!ready[id]) { acts[id].init(); ready[id] = true; }
    acts[id].show && acts[id].show();
    syncRanges();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(t.dataset.tab); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      var n = tabs[(i + d + tabs.length) % tabs.length]; show(n.dataset.tab); n.focus();
    });
  });

  // ── filled slider tracks (also catches values changed from code) ──
  function syncRanges() {
    var sel = current ? '#act-' + current + ' input[type="range"]' : 'input[type="range"]';
    document.querySelectorAll(sel).forEach(function (r) {
      var min = +r.min || 0, max = r.max === '' ? 100 : +r.max, pct = max > min ? (r.value - min) / (max - min) * 100 : 0;
      r.style.setProperty('--pct', pct.toFixed(1) + '%');
    });
  }
  document.addEventListener('input', function (e) { if (e.target.type === 'range') syncRanges(); }, true);
  setInterval(syncRanges, 250);

  // ── hint fades once the canvas has been used ──
  document.addEventListener('pointerdown', function (e) {
    var stage = e.target.closest && e.target.closest('.stage');
    if (stage) stage.classList.add('used');
  }, true);

  // ── shadow under the tab bar when it sticks ──
  function onScroll() { if (bar) bar.classList.toggle('stuck', bar.getBoundingClientRect().top <= 0 && window.scrollY > 4); }
  window.addEventListener('scroll', onScroll, { passive: true });

  function loop(ts) {
    var dt = last ? Math.min((ts - last) / 1000, 0.05) : 0.016;
    last = ts;
    if (current && ready[current]) acts[current].frame(dt);
    requestAnimationFrame(loop);
  }
  show(tabs[0].dataset.tab);
  requestAnimationFrame(loop);
})();
