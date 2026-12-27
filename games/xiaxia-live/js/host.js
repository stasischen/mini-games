// 主播呷呷：一隻穿山甲。鱗片、花布肚兜、藍白拖，害羞會捲成一顆球。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {}), T = THREE, { mix, clamp, ss, rr } = G;
  const HR = [1.16, 1.02, 1.0], BR = [0.96, 1.16, 0.84];
  const lerpC = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), clamp(t)).getHexString();
  // 一片鱗：前端圓尖、中間有一條脊
  const scaleGeo = () => { const g = new T.PlaneGeometry(1, 1.25, 6, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = (0.625 - p.getY(i)) / 1.25, w = v < 0.45 ? 0.86 + 0.14 * Math.sin((v / 0.45) * 1.57) : Math.pow(Math.max(0, 1 - Math.pow((v - 0.45) / 0.55, 2.2)), 0.55); p.setXYZ(i, u * w * 0.5, 0.45 - v * 1.25, 0.2 * (1 - u * u) * (0.4 + 0.6 * Math.sin(Math.min(1, v * 1.1) * 3.1416)) + v * 0.1); } g.computeVertexNormals(); return g; };
  const sg = scaleGeo(), Y = new T.Vector3(0, 1, 0), q = new T.Quaternion(), M = new T.Matrix4(), e = new T.Euler();
  // 在橢圓上鋪一片鱗：n 是方向，f 是尖端朝哪
  G.putScale = (b, C, R, n, f, s, tint) => { n = n.clone().normalize(); const P = new T.Vector3(n.x * R[0] + C[0], n.y * R[1] + C[1], n.z * R[2] + C[2]), N = new T.Vector3(n.x / R[0], n.y / R[1], n.z / R[2]).normalize(), dn = f.clone().addScaledVector(N, -f.dot(N)).normalize().negate(), X = new T.Vector3().crossVectors(dn, N); M.makeBasis(X, dn, N); e.setFromRotationMatrix(M); P.addScaledVector(N, 0.015); b.add(sg, { p: P.toArray(), r: [e.x, e.y, e.z], s, c: (x, y) => lerpC(lerpC('#7a3f22', '#5a2c18', tint), lerpC('#e09a55', '#c97c40', tint), (0.3 - y) * 1.05) }); };
  const rows = (b, C, R, a0, a1, na, lim, s, seed, keep) => { const r = G.seed(seed); for (let i = 0; i < na; i++) { const a = mix(a0, a1, i / (na - 1)), n = Math.round((lim * 2 * R[0]) / (s * 0.78)); for (let j = 0; j <= n; j++) { const l = -lim + (2 * lim * (j + (i % 2) * 0.5)) / n; if (Math.abs(l) > lim + 0.05) continue; const v = new T.Vector3(Math.sin(l), Math.cos(l) * Math.sin(a), Math.cos(l) * Math.cos(a)); if (keep && !keep(v)) continue; G.putScale(b, C, R, v, new T.Vector3(v.x * 0.25, Math.cos(a), -Math.sin(a)), s * (0.94 + r() * 0.12), r()); } } };
  // 貼在橢圓正面的一小片，用來畫眼睛和嘴
  const patch = (C, R, cx, cy, w, h, lift, n = 8) => { const g = new T.PlaneGeometry(w, h, n, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, y = p.getY(i) + cy; p.setXYZ(i, x + C[0], y + C[1], C[2] + R[2] * Math.sqrt(Math.max(0.02, 1 - (x / R[0]) ** 2 - (y / R[1]) ** 2)) + lift); } g.computeVertexNormals(); return g; };
  const cell = (g, i, nx, ny, flip) => { const u = g.attributes.uv, b = g.userData.uv || (g.userData.uv = Float32Array.from(u.array)); for (let k = 0; k < u.count; k++) u.setXY(k, ((i % nx) + (flip ? 1 - b[k * 2] : b[k * 2])) / nx, 1 - (((i / nx) | 0) + 1 - b[k * 2 + 1]) / ny); u.needsUpdate = true; };

  G.Host = class {
    constructor() {
      const g = (this.g = new T.Group()), me = (geo, m, par, sh = 1) => { const o = new T.Mesh(geo, m); if (sh) { o.castShadow = true; o.receiveShadow = true; } par.add(o); return o; }, MM = G.M;
      this.body = new T.Group(); g.add(this.body);
      { const b = new G.Builder(); b.add(G.geo.hi, { p: [0, 1.2, 0], s: BR, c: (x, y, z) => lerpC('#8a4c2a', '#ffe9cb', ss(0.3, 0.5, z - Math.abs(x) * 0.25)) }); rows(b, [0, 1.2, 0], BR, 1.9, 3.7, 7, 1.12, 0.52, 3); me(b.build(), MM.soft, this.body); }
      { const g2 = patch([0, 1.2, 0], [BR[0] * 1.04, BR[1] * 1.04, BR[2] * 1.05], 0, 0.02, 1.3, 1.5, 0.02, 14), p = g2.attributes.position; // 肚兜：上窄下寬
        for (let i = 0; i < p.count; i++) { const v = (p.getY(i) - 0.47) / 1.5, x = p.getX(i) * mix(1.0, 0.52, ss(0.35, 1, v)); p.setX(i, x); p.setZ(i, BR[2] * 1.05 * Math.sqrt(Math.max(0.02, 1 - (x / (BR[0] * 1.04)) ** 2 - ((p.getY(i) - 1.2) / (BR[1] * 1.04)) ** 2)) + 0.03); } g2.computeVertexNormals(); const t = G.tex.cloth(); t.repeat.set(0.95, 1.05); me(g2, new T.MeshStandardMaterial({ map: t, roughness: 0.75, side: T.DoubleSide, envMap: MM.soft.envMap, envMapIntensity: 0.7 }), this.body);
        const s = new G.Builder(); for (const k of [-1, 1]) s.add(G.tube([[k * 0.3, 1.86, 0.7], [k * 0.44, 2.08, 0.5], [k * 0.42, 2.2, 0.1]], 0.045, 12, 6), { c: '#ffd35c' }); me(s.build(), MM.soft, this.body, 0); }
      // 腳和藍白拖
      this.feet = [-1, 1].map((k) => { const b = new G.Builder(), G2 = new T.Group(); b.ball(0.3, 0, 0.2, 0.12, '#f3cfa4', [1, 0.72, 1.25]); b.add(G.rbox(0.62, 0.12, 0.98, 0.06), { p: [0, 0.03, 0.14], c: '#f6f9fc' }); b.add(G.rbox(0.64, 0.05, 1.0, 0.02), { p: [0, -0.04, 0.14], c: '#2b6fd0' }); b.add(G.geo.tor(0.24, 3.1416), { p: [0, 0.06, 0.2], s: [0.31, 0.34, 0.75], c: '#2b6fd0' }); G2.position.set(k * 0.46, 0.08, 0.4); G2.rotation.y = k * 0.22; me(b.build(), MM.plastic, G2); g.add(G2); return G2; });
      // 尾巴
      this.tail = new T.Group(); this.tail.position.set(0, 0.55, -0.6); g.add(this.tail); { const b = new G.Builder(), C = new T.CatmullRomCurve3([[0, 0, 0], [0.55, -0.12, -0.35], [1.25, 0.05, -0.35], [1.75, 0.6, -0.2], [1.8, 1.25, -0.1]].map((p) => new T.Vector3(...p))), n = 13; for (let i = 0; i <= n; i++) { const u = i / n, p = C.getPoint(u), t = C.getTangent(u), r = mix(0.5, 0.13, u); b.add(G.geo.lo, { p: p.toArray(), s: r, c: '#8a4c2a' }); const A = new T.Vector3().crossVectors(t, new T.Vector3(0, 0, 1)).normalize(), B = new T.Vector3().crossVectors(t, A); const m = 6; for (let j = 0; j < m; j++) { const a = ((j + (i % 2) * 0.5) / m) * 6.283, N = A.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); G.putScale(b, p.toArray(), [r, r, r], N, t, mix(0.56, 0.24, u), (i * j * 0.37) % 1); } } me(b.build(), MM.soft, this.tail); }
      // 手
      this.arm = [-1, 1].map((k) => { const a = new T.Group(), b = new G.Builder(); b.add(G.geo.ball, { p: [k * 0.1, -0.36, 0.06], s: [0.23, 0.5, 0.25], r: [0, 0, k * 0.12], c: (x, y, z) => lerpC('#8a4c2a', '#f3cfa4', ss(-0.2, -0.6, y)) }); b.ball(0.24, k * 0.17, -0.82, 0.1, '#f7d6ad'); for (const j of [-1, 0, 1]) b.add(G.geo.cone, { p: [k * 0.17 + j * 0.12, -1.02, 0.18], r: [2.8, 0, j * 0.25], s: [0.055, 0.17, 0.055], c: '#fff6e4' }); for (let i = 0; i < 3; i++) G.putScale(b, [k * 0.1, -0.36, 0.06], [0.23, 0.5, 0.25], new T.Vector3(k * 0.75, 0.6 - i * 0.5, -0.6), new T.Vector3(0, -1, 0), 0.34, i / 3); a.position.set(k * 0.8, 1.86, 0.18); me(b.build(), MM.soft, a); g.add(a); a.sx = new G.Spring(0, 130, 13); a.sz = new G.Spring(0, 130, 13); return a; });
      // 頭
      const h = (this.head = new T.Group()); h.position.set(0, 2.86, 0.06); g.add(h);
      const mask = (x, y, z) => z * 1.15 - 0.22 - Math.max(0, y - 0.12) * 1.25 - Math.max(0, 0.3 - Math.abs(x)) * (y > 0.1 ? 0.75 : 0) + (Math.abs(Math.abs(x) - 0.45) < 0.4 ? 0.06 : 0);
      { const b = new G.Builder(); b.add(new T.SphereGeometry(1, 72, 52), { s: HR, c: (x, y, z) => lerpC('#8a4c2a', '#ffedd4', ss(-0.05, 0.05, mask(x, y, z))) }); for (const k of [-1, 1]) b.ball(0.23, k * 1.1, 0.12, -0.05, (x, y, z) => (z > 0.3 ? '#ffb39a' : '#9a5833'), [0.55, 1, 0.9], [0, k * 0.5, 0]); me(b.build(), MM.soft, h); }
      this.sc = new T.Group(); h.add(this.sc); { const b = new G.Builder(); rows(b, [0, 0, 0], HR, 0.86, 3.5, 10, 1.42, 0.5, 9, (v) => mask(v.x, v.y, v.z) < -0.09); me(b.build(), MM.soft, this.sc); }
      { const b = new G.Builder(); b.ball(0.43, 0, -0.27, 0.82, '#fff5e4', [1, 0.74, 0.86]); this.muz = me(b.build(), MM.soft, h); const n = new G.Builder(); n.ball(0.125, 0, -0.1, 1.17, '#5a2620', [1.25, 0.85, 0.8]); n.ball(0.035, -0.045, -0.055, 1.26, '#ffffff'); me(n.build(), MM.wet, h); }
      const et = G.tex.eyes(), mt = G.tex.mouths(), dm = (map) => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
      this.eye = [-1, 1].map((k) => { const m = me(patch([0, 0, 0], HR, k * 0.47, 0.07, 0.6, 0.6, 0.012), dm(et), h, 0); m.renderOrder = 2; return m; });
      this.mouth = me(patch([0, -0.27, 0.82], [0.43, 0.32, 0.37], 0, -0.1, 0.5, 0.34, 0.03), dm(mt), h, 0); this.mouth.renderOrder = 3;
      { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(255,110,96,.75)'); gr.addColorStop(1, 'rgba(255,120,100,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const m = dm(new T.CanvasTexture(c)); this.cheek = [-1, 1].map((k) => { const q = me(patch([0, 0, 0], HR, k * 0.75, -0.3, 0.42, 0.28, 0.01), m, h, 0); q.renderOrder = 1; return q; }); }
      // 捲成球
      { const b = new G.Builder(); b.ball(1.2, 0, 0, 0, '#8a4c2a'); for (let i = 0; i < 9; i++) { const a = -1.35 + (i / 8) * 2.7, n = Math.max(1, Math.round(Math.cos(a) * 14)); for (let j = 0; j < n; j++) { const t = ((j + (i % 2) * 0.5) / n) * 6.283; const v = new T.Vector3(Math.cos(a) * Math.cos(t), Math.sin(a), Math.cos(a) * Math.sin(t)); G.putScale(b, [0, 0, 0], [1.2, 1.2, 1.2], v, new T.Vector3(-v.z, -0.3, v.x), 0.66, (i * j * 0.31) % 1); } } this.ball = me(b.build(), MM.soft, g); this.ball.position.y = 1.2; this.ball.visible = false; }
      this.bumps = [[-0.75, 0.42], [0.7, 0.5], [0.08, 0.42], [-0.86, -0.3], [0.84, -0.12]].map(([x, y]) => { const m = me(G.geo.lo, new T.MeshStandardMaterial({ color: '#ff6a5a', roughness: 0.35 }), h, 0); m.position.set(x, y, HR[2] * Math.sqrt(Math.max(0, 1 - (x / HR[0]) ** 2 - (y / HR[1]) ** 2))); m.s = new G.Spring(0, 200, 10); m.scale.setScalar(0); return m; });
      this.hats(me); this.t = rr(0, 9); this.eyes = 'ok'; this.mo = 'smile'; this.base = ['ok', 'smile']; this.ft = 0; this.bl = 2; this.lk = new T.Vector3(); this.look = null; this.hy = new G.Spring(0, 150, 9); this.sq = new G.Spring(0, 240, 12); this.tilt = new G.Spring(0, 90, 10); this.talkT = 0; this.zapT = 0; this.ballT = 0; this.pose = 'idle'; this.poseT = 0; this.chew = 0; this.set('ok', 'smile'); this.hat('none');
    }
    hats(me) {
      const H = (this.hatG = {}), add = (k, f, m = G.M.soft) => { const b = new G.Builder(); f(b); const o = me(b.build(), m, this.head); o.visible = false; H[k] = o; };
      add('scarf', (b) => { b.add(G.geo.tor(0.34), { p: [0, -0.96, 0.02], r: [1.62, 0, 0], s: [0.78, 0.7, 0.62], c: '#2f9c8a' }); for (let i = 0; i < 4; i++) b.add(G.rbox(0.3, 0.2, 0.14, 0.05), { p: [0.42, -1.16 - i * 0.19, 0.8 - i * 0.02], r: [0, 0, 0.1], c: i % 2 ? '#fff3dc' : '#2f9c8a' }); });
      add('rain', (b) => { b.add(new T.SphereGeometry(1, 32, 12, 0, 6.283, 0, 1.35), { p: [0, 0.3, -0.04], s: [1.26, 1.0, 1.14], c: '#ffd02e' }); b.add(G.geo.tor(0.12), { p: [0, 0.5, -0.04], r: [1.571, 0, 0], s: [1.3, 1.2, 1], c: '#f0b41a' }); b.ball(0.12, 0, 1.32, -0.04, '#f0b41a'); }, G.M.wet);
      add('pomelo', (b) => { const s = (k) => (x, y) => (k ? '#fff6dc' : lerpC('#9ac63e', '#c8dc5a', y)); b.add(new T.SphereGeometry(1, 32, 12, 0, 6.283, 0, 1.25), { p: [0, 0.4, -0.04], s: [1.12, 0.95, 1.05], c: s(0) }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.3; b.add(G.geo.ball, { p: [Math.sin(a) * 1.18, 0.66, Math.cos(a) * 1.1 - 0.04], r: [0.55, a, 0], s: [0.42, 0.42, 0.07], c: (x, y, z) => (z > 0 ? '#fff6dc' : '#a6cc48') }); } b.cyl(0.07, 0.24, 0, 1.4, -0.04, '#5a7a2e'); b.ball(0.26, 0.2, 1.42, -0.04, '#4a9a3a', [1, 0.16, 0.5], [0, 0, 0.4]); });
      add('band', (b) => { b.add(G.geo.tor(0.11), { p: [0, 0.42, 0], r: [1.35, 0, 0], s: [1.13, 1.04, 1.1], c: '#ffe14a' }); b.add(G.rbox(0.62, 0.4, 0.08, 0.04), { p: [0, 0.62, 0.86], r: [-0.55, 0, 0], c: '#ffe14a' }); b.add(G.rbox(0.44, 0.24, 0.05, 0.02), { p: [0, 0.63, 0.905], r: [-0.55, 0, 0], c: '#d8232f' }); for (const k of [-1, 1]) b.add(G.rbox(0.18, 0.5, 0.05, 0.02), { p: [1.12 + k * 0.08, 0.05, -0.2], r: [0, 0, k * 0.25], c: '#ffe14a' }); });
      add('lamp', (b) => { for (const k of [-1, 1]) { b.add(G.tube([[k * 0.5, 0.85, 0], [k * 0.7, 1.35, 0.1], [k * 1.0, 1.35, 0.2]], 0.03, 10, 5), { c: '#7a4a2a' }); b.ball(0.24, k * 1.02, 1.05, 0.2, '#ff4a2e', [1, 0.85, 1], [0, 0, 0], 1.7); b.cyl(0.13, 0.05, k * 1.02, 1.26, 0.2, '#ffd35c'); b.cyl(0.13, 0.05, k * 1.02, 0.84, 0.2, '#ffd35c'); } });
      add('party', (b) => { b.add(G.geo.cone, { p: [0.12, 1.42, 0], r: [0, 0, -0.12], s: [0.46, 1.0, 0.46], c: (x, y, z) => (Math.sin((y + Math.atan2(x, z) * 0.32) * 12) > 0 ? '#ff5a7a' : '#ffd84a') }); b.ball(0.17, 0.18, 1.94, 0, '#6ad8e8'); });
      add('perm', (b) => { for (let i = 0; i < 46; i++) { const a = i * 2.4, u = i / 46, y = 0.98 - u * 0.75, r = Math.sqrt(1 - y * y * 0.8); b.lo(0.27, Math.cos(a) * r * 1.08, y * 1.02 + 0.06, Math.sin(a) * r * 0.9 - 0.18, i % 3 ? '#8d8792' : '#a39da8'); } }, G.M.matte); add('glass', (b) => { for (const k of [-1, 1]) b.add(G.geo.tor(0.09), { p: [k * 0.45, 0.02, 0.98], r: [0, k * 0.35, 0], s: 0.3, c: '#c0392b' }); b.box(0.3, 0.05, 0.05, 0, 0.05, 1.1, '#c0392b'); }, G.M.plastic);
    }
    hat(k) { for (const n in this.hatG) this.hatG[n].visible = n === k; this.hk = k; }
    set(a, b) { this.eyes = a; this.mo = b; const i = Math.max(0, G.EYES.indexOf(a)); cell(this.eye[0].geometry, i, 4, 3, false); cell(this.eye[1].geometry, i, 4, 3, true); cell(this.mouth.geometry, Math.max(0, G.MOUTH.indexOf(b)), 4, 2); }
    face(a, b, sec = 1.2) { this.set(a, b); this.ft = sec; }
    mood(a, b) { this.base = [a, b]; if (this.ft <= 0) this.set(a, b); }
    hop(k = 1) { this.hy.v += 5.4 * k; this.sq.v -= 3 * k; }
    act(p, sec = 1) { this.pose = p; this.poseT = sec; }
    talk(sec = 1) { this.talkT = sec; }
    zap(sec = 1.1) { this.zapT = sec; this.face('dizzy', 'wavy', sec + 0.7); this.act('up', sec); }
    curl(sec = 1.4) { this.ballT = sec; }
    bite(i) { const b = this.bumps[i % 5]; b.s.t = 0.12; b.s.v = 3; }
    heal() { for (const b of this.bumps) b.s.t = 0; }
    headPos(v = new T.Vector3()) { return this.head.getWorldPosition(v); }
    step(dt) {
      this.t += dt; const t = this.t; const S = Math.sin; this.ft -= dt; this.poseT -= dt; this.talkT -= dt; this.zapT -= dt; this.ballT -= dt; if (this.poseT <= 0) this.pose = 'idle';
      if (this.ft <= 0 && this.ft + dt > 0) this.set(...this.base);
      this.bl -= dt; if (this.ft <= 0 && (this.eyes === this.base[0] || this.eyes === 'blink') && ['ok', 'star', 'tear'].includes(this.base[0])) { if (this.bl < 0) { this.set('blink', this.mo); if (this.bl < -0.12) { this.set(...this.base); this.bl = rr(1.4, 4); } } }
      if (this.talkT > 0) { const m = ((t * 11) | 0) % 3; const k = Math.max(0, G.MOUTH.indexOf(['open', 'smile', 'o'][m])); cell(this.mouth.geometry, k, 4, 2); this.tk = 1; } else if (this.tk) { this.tk = 0; this.set(this.eyes, this.mo); }
      this.hy.step(dt); this.sq.step(dt); if (this.hy.x < 0) { this.hy.x = 0; if (this.hy.v < -2) { this.sq.v += 2.4; } this.hy.v = 0; } const br = S(t * 2.1) * 0.014, sq = this.sq.x + br, sh = this.zapT > 0 ? S(t * 90) * 0.05 : 0;
      this.g.children.forEach((c) => { c.visible = c === this.ball ? this.ballT > 0 : this.ballT <= 0; }); this.ball.rotation.set(S(t * 7) * 0.15, t * 0.8, S(t * 5) * 0.2); this.ball.position.y = 1.2 + this.hy.x;
      this.body.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6); this.body.position.y = this.hy.x; this.body.position.x = sh; const h = this.head;
      let ry = S(t * 0.7) * 0.07, rx = S(t * 0.9) * 0.03; if (this.look) { h.getWorldPosition(this.lk); const s = this.g.scale.x || 1, dx = (this.look.x - this.lk.x) / s, dy = (this.look.y - this.lk.y) / s, dz = Math.max(1.5, (this.look.z - this.lk.z) / s); ry = clamp(Math.atan2(dx, dz), -0.62, 0.62); rx = clamp(-Math.atan2(dy, dz) * 0.7, -0.3, 0.42); }
      const k = G.ease(dt, 9); h.rotation.y += (ry - h.rotation.y) * k; h.rotation.x += (rx - h.rotation.x) * k; h.rotation.z = this.tilt.step(dt) + S(t * 1.3) * 0.02 + sh; h.position.y = 2.86 + this.hy.x * 1.02 + sq * 1.5; h.position.x = sh; h.scale.set(1 - sq * 0.35, 1 + sq * 0.5, 1 - sq * 0.35);
      const pf = this.zapT > 0 ? 1.16 + S(t * 60) * 0.03 : 1; this.sc.scale.setScalar(mix(this.sc.scale.x, pf, 0.35)); const ck = this.chew > 0 ? 1 + 0.14 * Math.abs(S(t * 13)) : 1; this.chew -= dt; this.muz.scale.set(ck, 1, 1); for (const c of this.cheek) c.scale.setScalar(this.chew > 0 ? 1.06 : 1);
      this.tail.rotation.set(0, S(t * 1.8) * 0.12, S(t * 1.8 + 1) * 0.08 + this.hy.x * 0.1); this.tail.position.y = 0.55 + this.hy.x; for (const f of this.feet) f.position.y = 0.08 + this.hy.x * 0.9;
      // 手的姿勢：[往前抬, 往外張]
      const P = { idle: [0.35 + S(t * 2.1) * 0.05, 0.12], up: [2.9 + S(t * 14) * 0.16, 0.42], wave: [2.7, 0.5 + S(t * 12) * 0.35], hold: [1.2, -0.12], cheek: [2.15, -0.42], clap: [1.45, -0.2 + 0.24 * Math.abs(S(t * 11))], spread: [0.9, 1.0 + S(t * 9) * 0.1] }[this.pose];
      this.arm.forEach((a, i) => { const s = i ? 1 : -1, w = this.pose === 'wave' && !i ? [0.35, 0.12] : P; a.sx.t = -w[0]; a.sz.t = s * w[1]; a.rotation.set(a.sx.step(dt), 0, a.sz.step(dt)); a.position.y = 1.86 + this.hy.x + sq; });
      for (const b of this.bumps) b.scale.setScalar(Math.max(0, b.s.step(dt)));
    }
  };
})();
