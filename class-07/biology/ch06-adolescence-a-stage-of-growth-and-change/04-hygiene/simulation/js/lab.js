/* 6.4 Hygiene in adolescence: daily habits control germs on the body. Illustrative germ counts. */
(function () {
  'use strict';
  var AREAS = [
    ['hands', 'Hands', 'Germs on unwashed hands reach food and the mouth and cause <b>stomach infections</b>. Wash with soap for 20 seconds, especially before eating and after the toilet.'],
    ['teeth', 'Teeth & mouth', 'Food left on teeth feeds germs that make acid, causing <b>cavities</b> and bad breath. Brush twice a day.'],
    ['scalp', 'Hair & face', 'More active oil glands make hair and skin oily. Washing the face and hair helps prevent <b>pimples</b> and dandruff.'],
    ['arm', 'Underarms', 'Sweat glands become more active in adolescence. Sweat itself has no smell, but germs feeding on it cause <b>body odour</b>. Bathe daily.'],
    ['feet', 'Feet & socks', 'Sweaty feet in the same socks grow germs and fungus. Change socks daily and dry between the toes.']
  ];
  function calc(v) {
    var g = {
      hands: Math.max(0, 1 - v.wash / 6),
      teeth: Math.max(0, 1 - v.brush / 2),
      scalp: Math.max(0, 1 - v.bath * 0.45 - (v.wash >= 3 ? 0.1 : 0)),
      arm: Math.max(0, Math.min(1, 1 - v.bath * 0.55 + (v.clothes - 1) * 0.15)),
      feet: Math.max(0, Math.min(1, 0.85 - v.bath * 0.3 + (v.clothes - 1) * 0.2))
    };
    var avg = AREAS.reduce(function (s, a) { return s + g[a[0]]; }, 0) / AREAS.length, score = Math.round((1 - avg) * 100);
    var worst = AREAS.slice().sort(function (a, b) { return g[b[0]] - g[a[0]]; })[0];
    return { g: g, score: score, worst: worst };
  }
  var P, G = {}, ANCH = {};
  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 6: Adolescence — A Stage of Growth and Change',
    title: 'Hygiene in adolescence',
    intro: 'Sweat and oil glands work harder during adolescence, so <b>personal hygiene</b> matters more. Change daily habits and watch germs grow or disappear on different parts of the body. Germ numbers are illustrative.',
    tab2: 'Test a hygiene routine', ctlTitle: 'Daily habits',
    controls: [
      { id: 'bath', label: 'Baths per day', min: 0, max: 2, step: 0.5, value: 0.5, fmt: function (x) { return x === 0.5 ? 'every 2 days' : x + ' a day'; } },
      { id: 'wash', label: 'Hand washes with soap', min: 0, max: 8, value: 2, fmt: function (x) { return x + ' times'; } },
      { id: 'brush', label: 'Brushing teeth', min: 0, max: 2, value: 1, fmt: function (x) { return x + ' a day'; } },
      { id: 'clothes', label: 'Same clothes and socks worn for', min: 1, max: 4, value: 2, fmt: function (x) { return x + (x > 1 ? ' days' : ' day'); } }
    ],
    calc: calc,
    readings: AREAS.map(function (a) { return [a[1] + ' germs', function (v, c) { return Math.round(c.g[a[0]] * 100) + '%'; }]; }).concat([['Hygiene score', function (v, c) { return c.score + ' / 100'; }]]),
    state: function (v, c) { return c.score >= 85 ? 'Clean and fresh: germs are kept very low.' : 'Most germs on: ' + c.worst[1].toLowerCase() + '. Improve that habit first.'; },
    equation: function (v, c) { return 'Hygiene score = 100 − average germ level = ' + c.score; },
    insight: function (v, c) {
      return c.g.arm > 0.5 ? 'In adolescence <strong>sweat glands become more active</strong>. A daily bath and clean clothes stop germs causing body odour.'
        : c.g.hands > 0.5 ? 'Most infections spread by <strong>hands</strong>. Washing with soap before eating is the single best habit.'
        : c.g.teeth > 0.4 ? 'Brushing <strong>twice a day</strong> removes the food that mouth germs feed on.'
        : 'Good hygiene keeps you healthy <strong>and</strong> confident around others. During periods, girls should change sanitary pads every 4–6 hours.';
    },
    presets: { poor: ['Careless routine', { bath: 0, wash: 0, brush: 0, clothes: 4 }], some: ['Half-hearted routine', { bath: 0.5, wash: 2, brush: 1, clothes: 2 }], good: ['Good routine', { bath: 1, wash: 6, brush: 2, clothes: 1 }] },
    task: 'Start from the careless routine and record. Improve one habit at a time and record each change.',
    columns: [['Bath/day', function (v) { return v.bath; }], ['Hand washes', function (v) { return v.wash; }], ['Brushing', function (v) { return v.brush; }], ['Clothes worn', function (v) { return v.clothes + ' d'; }], ['Score', function (v, c) { return c.score; }]],
    chart: ['Hygiene score', function (v, c) { return c.score; }, 100],
    prompt: 'Which habit made the biggest difference to the score? Why does hygiene matter more once adolescence begins? Write a simple <strong>daily hygiene timetable</strong> for yourself.',
    aria: '3D adolescent with germs on hands, teeth, scalp, underarms and feet',
    scene: function (T, root, K) {
      var M = K.M;
      var fl = new T.Mesh(new T.CylinderGeometry(1.2, 1.2, 0.04, 48), M(0x2b4a6f)); fl.position.y = -1.12; root.add(fl);
      P = Person3D(T, { shirt: 0x5c8fd6 }); P.position.set(0, -1.1, 0); P.scale.setScalar(1.25); root.add(P);
      P.pose({ smile: 0.3, armL: [0, 0.55, -0.3], armR: [0, 0.55, -0.3] });
      var spots = { hands: [P.parts.aL.hand, P.parts.aR.hand], teeth: [P.parts.mouth], scalp: [P.parts.head], arm: [P.parts.aL, P.parts.aR], feet: [P.parts.legs[0], P.parts.legs[1]] };
      var offs = { hands: [0, -0.03, 0.02], teeth: [0, 0.01, 0.02], scalp: [0, 0.28, 0.02], arm: [0, -0.05, 0.06], feet: [0, -0.76, 0.12] };
      var geo = new T.IcosahedronGeometry(0.028, 0), cols = { hands: 0x7cb342, teeth: 0xc0ca33, scalp: 0x9ccc65, arm: 0x8bc34a, feet: 0x689f38 };
      Object.keys(spots).forEach(function (k) {
        G[k] = []; ANCH[k] = new T.Object3D(); spots[k][0].add(ANCH[k]); ANCH[k].position.set(offs[k][0], offs[k][1], offs[k][2]);
        spots[k].forEach(function (host) { for (var i = 0; i < 14; i++) { var m = new T.Mesh(geo, M(cols[k], { emissive: 0x1b3a00, flatShading: true })); var a = i * 2.4, r = 0.02 + (i % 4) * 0.012;
          m.base = [offs[k][0] + Math.cos(a) * r, offs[k][1] + Math.sin(a * 1.7) * r * 0.7, offs[k][2] + Math.sin(a) * r * 0.6]; m.ph = i; host.add(m); G[k].push(m); } });
      });
      // compensate scale of hosts so germs look the same size everywhere
      Object.keys(G).forEach(function (k) { G[k].forEach(function (m) { var s = new T.Vector3(); m.parent.getWorldScale(s); m.userData.k = 1.25 / Math.max(0.05, (s.x + s.y + s.z) / 3); }); });
    },
    frame: function (t, v, c, K) {
      var T = K.T, L = [];
      Object.keys(G).forEach(function (k) { var n = c.g[k] * G[k].length; G[k].forEach(function (m, i) { var on = i < n; var tg = on ? m.userData.k * (0.8 + 0.25 * Math.sin(t * 3 + m.ph)) : 0.0001; m.scale.setScalar(m.scale.x + (tg - m.scale.x) * 0.15); m.visible = m.scale.x > 0.01;
        m.position.set(m.base[0] + 0.004 * Math.sin(t * 2 + i), m.base[1] + 0.004 * Math.cos(t * 2.3 + i), m.base[2]); m.rotation.set(t + i, t * 0.7, 0); }); });
      P.pose({ smile: c.score / 50 - 1, armL: [0, 0.55, -0.3], armR: [0, 0.55, -0.3] });
      AREAS.forEach(function (a, i) { L.push({ text: a[1] + ': ' + Math.round(c.g[a[0]] * 100) + '% germs', obj: ANCH[a[0]], side: i % 2 ? 'R' : 'L', info: a[2] }); });
      return { title: 'Hygiene score ' + c.score + ' / 100', size: 2.5, labels: L };
    }
  });
})();
