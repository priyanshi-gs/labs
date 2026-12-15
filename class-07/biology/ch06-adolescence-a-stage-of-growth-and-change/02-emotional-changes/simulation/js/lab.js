/* 6.2 Emotional changes: situations stir strong feelings; healthy ways of coping help the mood settle. Illustrative model. */
(function () {
  'use strict';
  var SIT = {
    exam: ['Exam tomorrow', 55, 'worried', 0x8e6bd8], fight: ['Argument with a friend', 60, 'angry', 0xe0453a], left: ['Left out of a group', 65, 'sad', 0x3f7fd0],
    body: ['Worried about body changes', 50, 'confused', 0x2fb7a8], praise: ['Praised by a teacher', -30, 'proud', 0xffc20e]
  };
  var P, A, ring, bubbles = [], heart;
  function calc(v) {
    var s = SIT[v.sit], stress = s[1];
    var cope = Math.min(40, v.talk * 0.7) + Math.max(0, 18 - Math.abs(v.sleep - 9) * 9) + Math.min(20, v.play * 0.4) - v.screen * 9;
    var mood = Math.max(0, Math.min(100, 50 - stress * 0.6 + cope));
    return { s: s, mood: mood, cope: cope, label: mood >= 70 ? 'calm and positive' : mood >= 45 ? 'managing' : mood >= 25 ? 'upset' : 'very upset' };
  }
  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 6: Adolescence — A Stage of Growth and Change',
    title: 'Emotional changes',
    intro: 'During adolescence feelings can change quickly and feel very strong. Choose a situation, then try different ways of coping and watch how the mood changes. This is an illustrative model: real feelings are more complicated.',
    tab2: 'Compare ways of coping', ctlTitle: 'Situation and coping',
    controls: [
      { id: 'sit', label: 'Situation', options: Object.keys(SIT).map(function (k) { return [k, SIT[k][0]]; }), value: 'exam' },
      { id: 'talk', label: 'Talking to someone you trust', min: 0, max: 60, step: 5, value: 0, fmt: function (x) { return x + ' min'; } },
      { id: 'sleep', label: 'Sleep last night', min: 4, max: 11, step: 0.5, value: 7, fmt: function (x) { return x + ' h'; } },
      { id: 'play', label: 'Play, sport or a hobby', min: 0, max: 60, step: 5, value: 10, fmt: function (x) { return x + ' min'; } },
      { id: 'screen', label: 'Screens late at night', min: 0, max: 3, step: 0.5, value: 1, fmt: function (x) { return x + ' h'; } }
    ],
    calc: calc,
    readings: [
      ['Mood', function (v, c) { return Math.round(c.mood) + ' / 100'; }], ['Main feeling', function (v, c) { return c.mood >= 60 && v.sit !== 'praise' ? 'calmer' : c.s[2]; }],
      ['Help from coping', function (v, c) { return (c.cope >= 0 ? '+' : '') + Math.round(c.cope); }], ['Situation', function (v, c) { return c.s[0]; }]
    ],
    state: function (v, c) { return 'Feeling ' + c.label + '. ' + (c.mood < 45 ? 'Try talking to someone you trust, resting and moving your body.' : 'Healthy coping is helping.'); },
    equation: function (v, c) { return 'Mood = 50 − situation (' + Math.round(c.s[1] * 0.6) + ') + coping (' + Math.round(c.cope) + ') = ' + Math.round(c.mood); },
    insight: function (v, c) {
      return v.screen >= 2 ? 'Late-night screens cut into rest. <strong>Tired brains find feelings harder to manage.</strong>'
        : v.talk >= 20 ? 'Sharing a problem with a <strong>parent, teacher or friend you trust</strong> is one of the strongest ways to feel better.'
        : 'Hormones and new situations can make moods swing. <strong>Feelings are normal</strong>; what matters is handling them in healthy ways.';
    },
    presets: { none: ['No coping at all', { talk: 0, sleep: 5.5, play: 0, screen: 3 }], talk: ['Only talking', { talk: 40, sleep: 7, play: 0, screen: 1 }], all: ['Talk, rest and play', { talk: 30, sleep: 9, play: 40, screen: 0 }] },
    task: 'Keep the same situation. Record with no coping, then add one coping step at a time.',
    columns: [['Situation', function (v, c) { return c.s[0]; }], ['Talk', function (v) { return v.talk + ' min'; }], ['Sleep', function (v) { return v.sleep + ' h'; }], ['Play', function (v) { return v.play + ' min'; }], ['Screens', function (v) { return v.screen + ' h'; }], ['Mood', function (v, c) { return Math.round(c.mood); }]],
    chart: ['Mood recorded (out of 100)', function (v, c) { return c.mood; }, 100],
    prompt: 'Which single coping step raised the mood the most? Why do adolescents sometimes feel strong emotions quickly? Name <strong>two trusted people</strong> you could talk to.',
    aria: '3D adolescent with feeling bubbles and a mood ring',
    scene: function (T, root, K) {
      var M = K.M;
      var fl = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, 0.04, 48), M(0x2b4a6f)); fl.position.y = -1.12; root.add(fl);
      P = Person3D(T, { shirt: 0x2fa36b }); P.position.set(-0.15, -1.1, 0); root.add(P);
      A = Person3D(T, { shirt: 0x8a5a3c, pants: 0x3a3a3a, hair: 0x555555 }); A.position.set(0.75, -1.1, 0.1); A.rotation.y = -1.2; A.scale.setScalar(1.05); root.add(A);
      ring = new T.Mesh(new T.TorusGeometry(0.45, 0.03, 12, 64), M(0xffffff, { emissive: 0x222222 })); ring.rotation.x = Math.PI / 2; ring.position.set(-0.15, -1.05, 0); root.add(ring);
      for (var i = 0; i < 8; i++) { var b = new T.Mesh(new T.SphereGeometry(0.07, 18, 14), M(0xffffff, { transparent: true, opacity: 0.85, emissive: 0x111111 })); b.ph = i * 0.8; root.add(b); bubbles.push(b); }
      heart = new T.Object3D(); P.parts.body.add(heart); heart.position.set(0, 1.12, 0.1);
    },
    frame: function (t, v, c, K) {
      var T = K.T, m = c.mood / 100, neg = v.sit !== 'praise';
      P.pose({ smile: (m - 0.5) * 2, slump: Math.max(0, 0.6 - m) * 1.4, armL: m < 0.3 ? [-0.6, 0.1, -1.6] : [0, 0.08, -0.1], armR: m < 0.3 ? [-0.6, 0.1, -1.6] : [0, 0.08, -0.1] });
      A.visible = v.talk > 0; if (A.visible) A.pose({ smile: 0.5, armR: [-0.7, 0.2, -0.4] });
      ring.material.color.setHSL(0.33 * m, 0.75, 0.5); ring.material.emissive.setHSL(0.33 * m, 0.8, 0.18); ring.scale.setScalar(1 + 0.04 * Math.sin(t * 3));
      var nBad = neg ? Math.round((1 - m) * 8) : 0, nGood = Math.round(m * 8) - (neg ? 0 : 0);
      bubbles.forEach(function (b, i) {
        var bad = i < nBad, show = bad || i >= 8 - nGood; b.visible = show;
        b.material.color.setHex(bad ? c.s[3] : 0xffd54f); b.material.emissive.setHex(bad ? 0x220000 : 0x332200);
        var a = b.ph + t * (bad ? 1.4 : 0.6), r = bad ? 0.38 : 0.55;
        b.position.set(-0.15 + Math.cos(a) * r, 0.62 + 0.25 * Math.sin(a * 1.3 + i) + (bad ? 0 : 0.15), Math.sin(a) * r * 0.6);
        b.scale.setScalar(bad ? 0.8 + 0.3 * Math.sin(t * 4 + i) : 0.9);
      });
      var L = [{ text: 'Feeling: ' + (m >= 0.6 && neg ? 'calmer' : c.s[2]), obj: P.parts.head, off: new T.Vector3(0, 0.25, 0), side: 'L', info: 'Changing <b>hormones</b> and new situations can make feelings stronger and moods change quickly. This is a normal part of growing up.' },
        { text: 'Mood: ' + Math.round(c.mood), obj: ring, off: new T.Vector3(-0.45, 0, 0), side: 'L', info: 'The ring glows <b>green</b> when the mood is calm and <b>red</b> when the person is very upset.' }];
      if (nBad) L.push({ text: nBad + ' troubling thoughts', obj: bubbles[0], side: 'R', info: 'Coloured bubbles are worried, angry or sad thoughts. Healthy coping makes them fewer and slower.' });
      if (A.visible) L.push({ text: 'Trusted adult listening', obj: A.parts.head, side: 'R', info: 'A <b>parent, teacher, counsellor or older family member</b> can listen and help you see the problem differently.' });
      return { title: c.s[0] + ' · feeling ' + c.label, size: 2.6, labels: L };
    }
  });
})();
