/* Stylised 3D person built from simple shapes, shared by the class 8 health labs.
   Person3D(THREE, {shirt, pants, skin, hair, scale}) -> Group with .parts and .pose(o) */
(function () {
  'use strict';
  window.Person3D = function (T, o) {
    o = o || {};
    var M = function (c) { return new T.MeshStandardMaterial({ color: c, roughness: 0.6 }); };
    var S = new T.SphereGeometry(1, 24, 16), C = new T.CylinderGeometry(1, 1, 1, 16);
    var skin = M(o.skin || 0xe0ac84), shirt = M(o.shirt || 0x3f7fd0), pants = M(o.pants || 0x2d3a55), hair = M(o.hair || 0x2b1d14), shoe = M(0x222831), dark = M(0x1a1a1a);
    var g = new T.Group(), body = new T.Group(); g.add(body);
    function add(p, geo, m) { var x = new T.Mesh(geo, m); p.add(x); return x; }
    var legs = [-1, 1].map(function (s) {
      var hip = new T.Group(); hip.position.set(s * 0.1, 0.8, 0); g.add(hip);
      var l = add(hip, C, pants); l.scale.set(0.075, 0.78, 0.075); l.position.y = -0.39;
      var sh = add(hip, S, shoe); sh.scale.set(0.08, 0.045, 0.13); sh.position.set(0, -0.765, 0.04);
      return hip;
    });
    var torso = add(body, S, shirt); torso.scale.set(0.21, 0.33, 0.13); torso.position.y = 1.08;
    add(body, S, pants).scale.set(0.2, 0.12, 0.12); body.children[1].position.y = 0.82;
    var neck = add(body, C, skin); neck.scale.set(0.05, 0.1, 0.05); neck.position.y = 1.42;
    var head = new T.Group(); head.position.y = 1.47; body.add(head);
    var face = M(o.skin || 0xe0ac84), skull = add(head, S, face); skull.scale.set(0.135, 0.155, 0.14); skull.position.y = 0.12;
    var hr = add(head, new T.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), hair); hr.scale.set(0.142, 0.165, 0.148); hr.position.y = 0.13;
    [-1, 1].forEach(function (s) { var e = add(head, S, M(0xffffff)); e.scale.setScalar(0.02); e.position.set(s * 0.048, 0.14, 0.122); var p = add(head, S, dark); p.scale.setScalar(0.01); p.position.set(s * 0.048, 0.14, 0.14); });
    var mouth = add(head, new T.TorusGeometry(0.03, 0.007, 6, 16, Math.PI), M(0x7a2a2a)); mouth.position.set(0, 0.07, 0.13);
    function arm(s) {
      var sh = new T.Group(); sh.position.set(s * 0.235, 1.32, 0); body.add(sh);
      var up = add(sh, C, shirt); up.scale.set(0.05, 0.3, 0.05); up.position.y = -0.15;
      var el = new T.Group(); el.position.y = -0.3; sh.add(el);
      add(el, C, skin).scale.set(0.042, 0.28, 0.042); el.children[0].position.y = -0.14;
      var hd = add(el, S, skin); hd.scale.set(0.045, 0.06, 0.03); hd.position.y = -0.31;
      sh.s = s; sh.el = el; sh.hand = hd; return sh;
    }
    var aL = arm(1), aR = arm(-1);
    g.parts = { body: body, head: head, face: face, mouth: mouth, torso: torso, aL: aL, aR: aR, legs: legs, shirt: shirt };
    // pose: {slump 0..1, smile -1..1, armL:[x,z,elbow], armR:[...], walk: phase}
    g.pose = function (p) {
      p = p || {};
      var sl = p.slump || 0;
      body.rotation.x = 0.12 * sl; head.rotation.x = 0.35 * sl + (p.nod || 0);
      mouth.rotation.z = (p.smile || 0) >= 0 ? Math.PI : 0; mouth.position.y = (p.smile || 0) >= 0 ? 0.075 : 0.05;
      mouth.scale.setScalar(0.6 + 0.5 * Math.abs(p.smile || 0));
      [[aL, p.armL], [aR, p.armR]].forEach(function (q) { var a = q[0], v = q[1] || [0, 0.08, -0.1]; a.rotation.set(v[0], 0, a.s * (0.08 + v[1])); a.el.rotation.x = v[2]; });
      var w = p.walk; legs.forEach(function (h, i) { h.rotation.x = w === undefined ? 0 : Math.sin(w + i * Math.PI) * 0.45; });
      if (w !== undefined) { aL.rotation.x = Math.sin(w + Math.PI) * 0.4; aR.rotation.x = Math.sin(w) * 0.4; }
    };
    g.pose({});
    if (o.scale) g.scale.setScalar(o.scale);
    return g;
  };
})();
