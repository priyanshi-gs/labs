/* 6.5 Physical activity: how much and how hard a teenager moves changes heart rate now and fitness over weeks. Illustrative. */
(function () {
  'use strict';
  var ACT = { sit: ['Sitting with a phone', 1.0, 0], walk: ['Brisk walking', 3.5, 0.45], cycle: ['Cycling', 6, 0.6], skip: ['Skipping rope', 9, 0.85], run: ['Running / football', 8, 0.8], yoga: ['Yoga and stretching', 2.5, 0.35] };
  var BEN = [['Heart & lungs', 'Exercise makes the <b>heart and lungs</b> stronger, so you get less tired.'], ['Muscles & bones', 'Running and jumping build <b>stronger muscles and denser bones</b> while you are still growing.'],
    ['Mood & sleep', 'Being active releases chemicals that lift <b>mood</b>, lower stress and help you <b>sleep</b> better.'], ['Healthy weight', 'Moving uses up energy and helps keep a <b>healthy body weight</b>.']];
  function calc(v) {
    var a = ACT[v.act], inten = a[2], mins = v.act === 'sit' ? 0 : v.min, dose = mins * inten / 60; // "active hours" per day
    var weeks = v.weeks, build = 1 - Math.exp(-weeks / 4);
    var hr = Math.round(78 + inten * 95);
    var b = [Math.min(100, 30 + dose * 70 * build), Math.min(100, 30 + dose * (v.act === 'skip' || v.act === 'run' ? 75 : v.act === 'yoga' ? 35 : 50) * build), Math.min(100, 40 + dose * 55 * build + (v.act === 'yoga' ? 15 * build : 0) - v.screen * 5), Math.min(100, 45 + dose * 50 * build - v.screen * 6)].map(function (x) { return Math.max(5, Math.round(x)); });
    var fit = Math.round(b.reduce(function (s, x) { return s + x; }, 0) / 4);
    return { a: a, hr: hr, mins: mins, b: b, fit: fit, enough: mins >= 60 && inten >= 0.45, kcal: Math.round(a[1] * 45 * mins / 60) };
  }
  var P, heart, rope, bars = [], tips = [];
  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 6: Adolescence — A Stage of Growth and Change',
    title: 'Physical activity',
    intro: 'Adolescents should be active for about <b>60 minutes a day</b>. Choose an activity, how long you do it and for how many weeks, and see the effect on the heart now and on fitness later. Numbers are illustrative.',
    tab2: 'Build a fitness habit', ctlTitle: 'Your activity',
    controls: [
      { id: 'act', label: 'Activity', options: Object.keys(ACT).map(function (k) { return [k, ACT[k][0]]; }), value: 'walk' },
      { id: 'min', label: 'Minutes a day', min: 0, max: 120, step: 10, value: 30, fmt: function (x) { return x + ' min'; } },
      { id: 'weeks', label: 'Kept up for', min: 0, max: 16, value: 4, fmt: function (x) { return x + ' weeks'; } },
      { id: 'screen', label: 'Screen time for fun', min: 0, max: 6, step: 0.5, value: 3, fmt: function (x) { return x + ' h a day'; } }
    ],
    calc: calc,
    readings: [['Heart rate now', function (v, c) { return c.hr + ' beats/min'; }], ['Energy used', function (v, c) { return c.kcal + ' kcal'; }]].concat(BEN.map(function (q, i) { return [q[0], function (v, c) { return c.b[i] + ' / 100'; }]; })),
    state: function (v, c) { return c.enough ? 'Great: about an hour of active play a day.' : c.mins < 60 ? 'Try to reach 60 active minutes a day.' : 'Choose something that makes you breathe faster.'; },
    equation: function (v, c) { return 'Fitness = average of the four benefits = ' + c.fit + ' / 100'; },
    insight: function (v, c) {
      return v.act === 'sit' ? 'Sitting still keeps the heart near its <strong>resting rate</strong> and builds no fitness.'
        : v.weeks < 2 ? 'One day helps, but fitness builds slowly: <strong>keep it up for weeks</strong> to see big changes.'
        : v.screen >= 4 ? 'Long screen time takes time away from play and sleep. <strong>Balance screens with active time.</strong>'
        : 'Activities that make you <strong>breathe fast and sweat</strong> (running, skipping, cycling) build heart, lung and bone strength fastest.';
    },
    presets: { couch: ['Mostly sitting', { act: 'sit', min: 0, weeks: 8, screen: 5 }], some: ['A short walk', { act: 'walk', min: 20, weeks: 8, screen: 3 }], active: ['An hour of play', { act: 'run', min: 60, weeks: 8, screen: 1 }] },
    task: 'Keep “weeks” at 8. Record mostly sitting, then a short walk, then an hour of play.',
    columns: [['Activity', function (v, c) { return c.a[0]; }], ['Min/day', function (v) { return v.min; }], ['Weeks', function (v) { return v.weeks; }], ['Screens', function (v) { return v.screen + ' h'; }], ['Heart rate', function (v, c) { return c.hr; }], ['Fitness', function (v, c) { return c.fit; }]],
    chart: ['Fitness after the weeks chosen', function (v, c) { return c.fit; }, 100],
    prompt: 'Which activity raised the heart rate most? Why does fitness keep rising over several weeks? Suggest <strong>three ways</strong> to add 60 active minutes to a school day.',
    aria: '3D adolescent exercising with a beating heart and fitness bars',
    scene: function (T, root, K) {
      var M = K.M;
      var fl = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 0.04, 48), M(0x2f6b3a)); fl.position.y = -1.12; root.add(fl);
      P = Person3D(T, { shirt: 0xff7043, pants: 0x263238 }); P.position.set(-0.55, -1.1, 0); root.add(P);
      heart = new T.Mesh(new T.SphereGeometry(0.045, 16, 12), M(0xe53935, { emissive: 0x550000 })); heart.position.set(0.05, 1.18, 0.13); P.parts.body.add(heart);
      rope = new T.Mesh(new T.TorusGeometry(0.42, 0.008, 6, 48, Math.PI * 1.1), M(0xffffff)); rope.position.set(-0.55, -0.35, 0); root.add(rope);
      var cols = [0xe53935, 0x8d6e63, 0xffc20e, 0x26a69a];
      BEN.forEach(function (q, i) { var b = new T.Mesh(new T.BoxGeometry(0.18, 1, 0.18), M(cols[i])); b.position.set(0.45 + i * 0.3, -1, 0); root.add(b); bars.push(b); var o = new T.Object3D(); root.add(o); tips.push(o); });
      var base = new T.Mesh(new T.BoxGeometry(1.25, 0.03, 0.3), M(0x263c5a)); base.position.set(0.9, -1.015, 0); root.add(base);
    },
    frame: function (t, v, c, K) {
      var T = K.T, L = [], ph = t * (2 + c.a[2] * 9);
      rope.visible = v.act === 'skip';
      if (v.act === 'sit') { P.pose({ slump: 0.6, smile: -0.1, armL: [-1.0, 0.05, -1.4], armR: [-1.0, 0.05, -1.4] }); P.position.y = -1.1; P.parts.legs.forEach(function (l) { l.rotation.x = -1.4; }); P.position.y = -1.45; }
      else if (v.act === 'yoga') { var s = 0.5 + 0.5 * Math.sin(t * 0.8); P.pose({ smile: 0.6, armL: [0, 2.6 * s + 0.1, 0], armR: [0, 2.6 * s + 0.1, 0] }); P.position.y = -1.1; }
      else if (v.act === 'skip') { P.pose({ smile: 0.7, armL: [0, 0.3, -0.6], armR: [0, 0.3, -0.6] }); P.position.y = -1.1 + Math.abs(Math.sin(ph)) * 0.12; rope.rotation.x = ph; }
      else { P.pose({ walk: ph, smile: 0.6 }); P.position.y = -1.1 + (v.act === 'run' ? Math.abs(Math.sin(ph)) * 0.05 : 0); P.rotation.z = 0; }
      P.rotation.x = v.act === 'run' ? 0.12 : v.act === 'cycle' ? 0.25 : 0;
      heart.scale.setScalar(1 + 0.35 * Math.max(0, Math.sin(t * c.hr / 60 * Math.PI * 2)));
      bars.forEach(function (b, i) { var h = c.b[i] / 100 * 1.6; b.scale.y += (h - b.scale.y) * 0.1; b.position.y = -1 + b.scale.y / 2; tips[i].position.set(b.position.x, -1 + b.scale.y, 0);
        L.push({ text: BEN[i][0] + ' ' + c.b[i], obj: tips[i], side: 'R', info: BEN[i][1] }); });
      L.push({ text: 'Heart: ' + c.hr + ' beats/min', obj: heart, side: 'L', info: 'During exercise the heart beats faster to send more <b>oxygen</b> to the muscles. A resting heart beats about 70–90 times a minute.' });
      L.push({ text: c.a[0] + ' · ' + c.mins + ' min', obj: P.parts.head, off: new T.Vector3(0, 0.25, 0), side: 'L', info: 'Aim for at least <b>60 minutes</b> of activity that makes you breathe faster every day.' });
      return { title: 'Fitness ' + c.fit + ' / 100 after ' + v.weeks + ' weeks', size: 2.8, labels: L };
    }
  });
})();
