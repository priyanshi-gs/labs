/* Minimal WebGL1 mesh viewer: orbit camera, two-sided lighting, per-group colour/alpha/glow, colour-ID picking. */
(function (global) {
  'use strict';
  function m4mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function persp(fy, asp, n, f) { var t = 1 / Math.tan(fy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
  function look(e, c, u) {
    var z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], l = Math.hypot(z[0], z[1], z[2]); z = z.map(function (v) { return v / l; });
    var x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]]; l = Math.hypot(x[0], x[1], x[2]); x = x.map(function (v) { return v / l; });
    var y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]);
  }
  var VS = 'attribute vec3 aP;attribute vec3 aN;uniform mat4 uVP;uniform mat4 uV;varying vec3 vN;void main(){gl_Position=uVP*vec4(aP,1.);vN=mat3(uV)*aN;}';
  var FS = 'precision mediump float;varying vec3 vN;uniform vec3 uC;uniform float uA;uniform float uGlow;uniform float uId;' +
    'void main(){if(uId>0.5){gl_FragColor=vec4(uC,1.);return;}vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;' +
    'vec3 L=normalize(vec3(.35,.65,.75));float d=max(dot(n,L),0.);float hemi=.5+.5*n.y;' +
    'float sp=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),28.)*.28;float rim=pow(1.-abs(n.z),2.6)*.28;' +
    'vec3 c=uC*(.32+.34*hemi+.62*d)+sp+rim*mix(uC,vec3(1.),.5)+uGlow*vec3(.35,.3,.1);gl_FragColor=vec4(c,uA);}';

  function Viewer(canvas, data) {
    var gl = canvas.getContext('webgl', { antialias: true, alpha: true }) || canvas.getContext('experimental-webgl');
    if (!gl) throw new Error('no webgl');
    this.gl = gl; this.canvas = canvas; this.groups = {}; this.order = [];
    this.cam = { yaw: 0.6, pitch: 0.75, dist: 3.8, tx: 0, ty: -0.3, tz: 0 };
    this.bg = [0, 0, 0, 0]; this.fbo = null;
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var p = this.prog = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    this.loc = { aP: gl.getAttribLocation(p, 'aP'), aN: gl.getAttribLocation(p, 'aN') };
    var self = this; ['uVP', 'uV', 'uC', 'uA', 'uGlow', 'uId'].forEach(function (n) { self.loc[n] = gl.getUniformLocation(p, n); });
    gl.enableVertexAttribArray(this.loc.aP); gl.enableVertexAttribArray(this.loc.aN);
    // decode
    var bin = atob(data.data), buf = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    var ab = buf.buffer;
    data.parts.forEach(function (m) {
      var q = new Uint16Array(ab, m.po, m.nv * 3), P = new Float32Array(m.nv * 3), N = new Int8Array(ab, m.no, m.nv * 3), Nf = new Float32Array(m.nv * 3);
      for (var v = 0; v < m.nv; v++) for (var k = 0; k < 3; k++) { P[v * 3 + k] = m.mn[k] + q[v * 3 + k] / 65535 * m.sc[k]; Nf[v * 3 + k] = N[v * 3 + k] / 127; }
      var I = m.i32 ? new Uint32Array(ab, m.io, m.nf * 3) : new Uint16Array(ab, m.io, m.nf * 3);
      var g = self.groups[m.group]; if (!g) { g = self.groups[m.group] = { name: m.group, meshes: [], color: [m.col[0], m.col[1], m.col[2]], alpha: 1, glow: 0, visible: true, c: [0, 0, 0], n: 0, bmin: [9, 9, 9], bmax: [-9, -9, -9], verts: [] }; self.order.push(m.group); }
      var pb = gl.createBuffer(), nb = gl.createBuffer(), ib = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, Nf, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
      g.verts.push(P); g.meshes.push({ pb: pb, nb: nb, ib: ib, n: m.nf * 3, t: m.i32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT });
      for (v = 0; v < m.nv; v++) { for (k = 0; k < 3; k++) { g.c[k] += P[v * 3 + k]; g.bmin[k] = Math.min(g.bmin[k], P[v * 3 + k]); g.bmax[k] = Math.max(g.bmax[k], P[v * 3 + k]); } g.n++; }
    });
    for (var key in this.groups) { var G = this.groups[key]; G.c = G.c.map(function (v) { return v / G.n; }); }
    gl.getExtension('OES_element_index_uint');
    gl.enable(gl.DEPTH_TEST);
  }
  Viewer.prototype.nearest = function (key, t) {
    var best = null, bd = 1e9; this.groups[key].verts.forEach(function (P) { for (var i = 0; i < P.length; i += 3) { var d = (P[i] - t[0]) * (P[i] - t[0]) + (P[i + 1] - t[1]) * (P[i + 1] - t[1]) * 0.25 + (P[i + 2] - t[2]) * (P[i + 2] - t[2]); if (d < bd) { bd = d; best = [P[i], P[i + 1], P[i + 2]]; } } });
    return best;
  };
  Viewer.prototype.resize = function () {
    var c = this.canvas, r = c.getBoundingClientRect(); if (!r.width || !r.height) return false;
    var d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.fbo = null; }
    return true;
  };
  Viewer.prototype.matrices = function () {
    var c = this.cam, cp = Math.cos(c.pitch), e = [c.tx + c.dist * cp * Math.sin(c.yaw), c.ty + c.dist * Math.sin(c.pitch), c.tz + c.dist * cp * Math.cos(c.yaw)];
    this.V = look(e, [c.tx, c.ty, c.tz], [0, 1, 0]);
    this.VP = m4mul(persp(0.7, this.canvas.width / this.canvas.height, 0.1, 20), this.V);
  };
  Viewer.prototype.project = function (p) {
    var m = this.VP, x = p[0], y = p[1], z = p[2], cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    var r = this.canvas.getBoundingClientRect(); return [(cx / cw * 0.5 + 0.5) * r.width, (1 - (cy / cw * 0.5 + 0.5)) * r.height, cw];
  };
  Viewer.prototype.drawGroup = function (g, idMode, col, alpha) {
    var gl = this.gl, L = this.loc;
    gl.uniform3fv(L.uC, col); gl.uniform1f(L.uA, alpha); gl.uniform1f(L.uGlow, idMode ? 0 : g.glow); gl.uniform1f(L.uId, idMode ? 1 : 0);
    g.meshes.forEach(function (m) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.pb); gl.vertexAttribPointer(L.aP, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.nb); gl.vertexAttribPointer(L.aN, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.drawElements(gl.TRIANGLES, m.n, m.t, 0);
    });
  };
  Viewer.prototype.render = function () {
    if (!this.resize()) return; var gl = this.gl, self = this; this.matrices();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(this.bg[0], this.bg[1], this.bg[2], this.bg[3]); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.prog); gl.uniformMatrix4fv(this.loc.uVP, false, this.VP); gl.uniformMatrix4fv(this.loc.uV, false, this.V);
    var vis = this.order.map(function (k) { return self.groups[k]; }).filter(function (g) { return g.visible; });
    gl.disable(gl.BLEND); gl.depthMask(true);
    vis.filter(function (g) { return g.alpha >= 0.99; }).forEach(function (g) { self.drawGroup(g, false, g.color, 1); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    vis.filter(function (g) { return g.alpha < 0.99; }).forEach(function (g) { self.drawGroup(g, false, g.color, g.alpha); });
    gl.depthMask(true); gl.disable(gl.BLEND);
  };
  Viewer.prototype.pick = function (px, py, radius, deprior) {
    var gl = this.gl, c = this.canvas, self = this, w = c.width, h = c.height;
    if (!this.fbo) {
      var f = gl.createFramebuffer(), t = gl.createTexture(), d = gl.createRenderbuffer();
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      this.fbo = f;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND); gl.useProgram(this.prog); gl.uniformMatrix4fv(this.loc.uVP, false, this.VP); gl.uniformMatrix4fv(this.loc.uV, false, this.V);
    this.order.forEach(function (k, i) { var g = self.groups[k]; if (g.visible && g.alpha > 0.5) self.drawGroup(g, true, [(i + 1) / 255, 0, 0], 1); });
    var d = Math.min(window.devicePixelRatio || 1, 2), r = Math.round((radius || 0) * d), S = 2 * r + 1;
    var x0 = Math.max(0, Math.min(w - S, Math.round(px * d) - r)), y0 = Math.max(0, Math.min(h - S, Math.round(h - py * d) - r)), out = new Uint8Array(S * S * 4);
    gl.readPixels(x0, y0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, out); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    var cx = Math.round(px * d) - r - x0 + r, cy = Math.round(h - py * d) - r - y0 + r, best = null, bd = 1e9, fall = null, fd = 1e9;
    for (var j = 0; j < S; j++) for (var i = 0; i < S; i++) {
      var o = (j * S + i) * 4; if (!out[o + 3]) continue; var name = self.order[out[o] - 1]; if (!name) continue;
      var dd = (i - cx) * (i - cx) + (j - cy) * (j - cy);
      if (name === deprior) { if (dd < fd) { fd = dd; fall = name; } } else if (dd < bd) { bd = dd; best = name; }
    }
    return best || fall;
  };
  global.GLViewer = Viewer;
})(window);
