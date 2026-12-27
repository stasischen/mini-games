// 把規則的狀態變成畫面：鏡頭、天燈的表情、火星、煙、閃電。
(function () {
  const G = (globalThis.G = globalThis.G || {}), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, rnd = Math.random, rr = (a, b) => a + (b - a) * rnd(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), F = G.FACE;
  G.View = class {
    constructor(canvas, opt) {
      this.opt = opt; const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false })); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0x05080c); r.info.autoReset = false;
      this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(58, 1, 0.4, 900); this.post = new G.Post(r); this.tier = opt.tier; this.T = G.TIERS[this.tier]; this.hp = V(0, 5, 0); this.cy = 5; this.cz = 0; this.reset();
    }
    reset() { this.trauma = 0; this.fl = 0; this.ab = 0; this.red = 0; this.bl = 0; this.punch = 0; this.faceT = 0; this.faceK = 0; this.ep = 0; this.pvy = 0; this.zoom = 0; this.first = true; this.wt = 0; this.sp = 0; this.lampOff = 0; this.warm = 0; }
    *load() {
      let last; for (const p of G.makeTex()) { last = p; yield p * 0.6; } const t = G.TEX; G.U.uNoise.value = t.noise; G.U.uAtlas.value = t.atlas; G.U.uGlow.value = t.glow; G.U.uLeaf.value = t.leaves;
      this.hero = new G.Lantern(); this.hero.add(this.scene); this.world = new G.World(this.scene); this.smoke = new G.Smoke(420); this.sparks = new G.Sparks(700); this.bits = new G.Bits(260); this.rain = new G.Rain(900); this.scene.add(this.smoke.mesh, this.sparks.mesh, this.bits.mesh, this.rain.mesh); this.quality(this.tier); yield 0.7;
    }
    quality(i) { this.tier = i; this.T = G.TIERS[i]; this.size(); if (this.world.M) this.world.swarm.count(this.world.M.sw[0] * this.T.swarm); this.rain.mesh.geometry.instanceCount = Math.round(900 * this.T.rain); }
    size(w, h) { if (w) { this.w = w; this.h = h; } if (!this.w) return; const pr = Math.min(this.T.pr, Math.max(1, globalThis.devicePixelRatio || 1)) * (this.T.pr < 1 ? this.T.pr : 1); this.r.setPixelRatio(1); const W = Math.max(2, Math.round(this.w * pr)), H = Math.max(2, Math.round(this.h * pr)); this.r.setSize(W, H, false); this.cam.aspect = this.w / this.h; this.port = this.w < this.h * 1.05; this.post.size(W, H, this.T); }
    project(p, o = {}) { const v = V().copy(p).project(this.cam); o.x = (v.x * 0.5 + 0.5) * this.w; o.y = (-v.y * 0.5 + 0.5) * this.h; o.front = v.z < 1; return o; }
    get calm() { return this.opt.calm; }
    shake(a) { this.trauma = Math.min(1, this.trauma + a * (this.calm ? 0.1 : 1)); }
    flash(a) { this.bl = Math.max(this.bl, this.calm ? a * 0.12 : a * 0.6); }
    // 閃電：雲裡面亮一下
    bolt(x, y, z, k) { const T = G.U.uTime.value; if (T - (this.bT || -9) < 1.3) return; this.bT = T; this.bk = 2.1 * k * (this.calm ? 0.25 : 1); if (this.world.pf) this.world.pf.u.uBolt.value.set(x, y, z, 0); this.flash(0.3 * k); this.onBolt && this.onBolt(k); }
    glint(p, n, c, v0 = 3, size = 0.03) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, b = rnd() * 6.283, v = rr(v0 * 0.4, v0 * 1.4); this.sparks.add(p.x, p.y, p.z, Math.cos(a) * v, Math.sin(b) * v, Math.sin(a) * v, rr(0.3, 0.8), c[0], c[1], c[2], size, 2.6, 2, 0.05, 0); } this.sparks.add(p.x, p.y, p.z, 0, 0, 0, 0.3, c[0], c[1], c[2], 1.1, 1, 0, 0, 3); }
    scraps(n) { const p = this.hp; for (let i = 0; i < n; i++) this.bits.add(p.x + rr(-0.6, 0.6), p.y + rr(-0.8, 0.8), p.z + rr(-0.6, 0.6), rr(-3, 3), rr(1, 5), rr(-2, 3), rr(1.2, 2.4), rnd() < 0.7 ? [0.9, 0.6, 0.32] : [0.12, 0.08, 0.06], rr(0.1, 0.24)); }
    face(k, t) { this.faceK = k; this.faceT = t; }
    setup(n, sim) { this.reset(); this.world.build(n, sim, this.T); this.n = n; this.hero.sq = this.hero.sv = 0; for (const t of this.hero.tails) t.q = null; this.dropOffice(); const M = this.world.M; this.rain.u.uK.value = M.rain; }
    on(e, s) {
      if (e.type === 'near' && e.o.k === 'storm') this.bolt(-2, s.y + 4, -e.o.s, 0.8); const p = this.hp, H = this.hero, at = (i) => V(0, i.y, -i.s);
      switch (e.type) {
        case 'hit': H.hurt = 1; H.kick(-4); this.scraps(e.why === 'floor' ? 6 : 16); this.glint(p, 14, [2, 0.7, 0.15], 5); this.shake(0.55); this.red = 0.55; this.face(F.shock, 1.0); break;
        case 'pack': this.glint(at(e.i), 22, [2, 1.3, 0.35], 4); H.kick(3); this.face(F.happy, 1.1); this.warm = 1; break;
        case 'wish': this.glint(at(e.i), 26, [2, 0.6, 1.1], 4.5); H.kick(3); this.face(F.happy, 1.3); this.warm = 0.7; break;
        case 'bug': { const q = at(e.i); this.sparks.add(q.x, q.y, q.z, 0, 0, 0, 0.35, 0.5, 1.5, 0.4, 0.5, 1, 0, 0, 3); for (let i = 0; i < 4; i++) this.sparks.add(q.x, q.y, q.z, rr(-2, 2), rr(-1, 3), rr(-2, 0), 0.5, 0.4, 1.3, 0.3, 0.025, 2, 0, 0.04, 0); break; }
        case 'wind': this.zoom = 1; this.face(F.happy, 1.4); break;
        case 'steam': case 'warm': H.kick(5); this.face(F.happy, 1.2); break;
        case 'aim': case 'lock': this.face(F.shock, 0.7); break;
        case 'swing': this.shake(0.12); break;
        case 'dodge': this.face(F.happy, 0.9); if (e.o && (e.o.k === 'net' || e.o.k === 'drone')) this.glint(p, 12, [0.6, 2, 1], 4); break;
        case 'train': case 'tunnel': this.shake(0.16); break;
        case 'dronedown': this.shake(0.5); this.face(F.happy, 2); this.glint(V(0, e.o.py, -e.o.px), 30, [2, 0.9, 0.2], 7); break;
        case 'wet': this.face(F.cry, 1.6); break;
        case 'low': this.face(F.cry, 1.4); break;
        case 'down': H.kick(-3); this.scraps(26); this.face(F.cry, 99); this.red = 0.3; break;
        case 'clear': this.glint(p, 30, [2, 1.4, 0.5], 6); this.face(F.happy, 99); break;
        case 'out': this.face(F.cry, 3); this.lampOff = 1; for (let i = 0; i < 12; i++) this.smoke.add(p.x, p.y - 0.8, p.z, rr(-0.5, 0.5), rr(1, 3), 0, 1.6, 0.3, 1.4, 0.35, [0.6, 0.6, 0.65]); break;
        case 'soar': this.glint(p, 40, [2.2, 1.4, 0.5], 9); this.face(F.happy, 99); this.shake(0.25); this.mkOffice(s); break;
      }
    }
    // 天上收件處：一張櫃台、一塊招牌、一隻戴帽子的夜鷺
    mkOffice(s) { const b = new G.Builder(), P = G.P; P.block(b, -2.6, 2.6, 0, 1.5, -0.9, 0.5, 'wood', 0xd8a070); b.box(5.8, 0.16, 1.8, 0, 1.56, -0.2, 0x7a2014); for (const x of [-2.7, 2.7]) b.box(0.3, 5.4, 0.3, x, 2.7, -0.7, 0x8a2416); P.fz(b, -0.4, 3.9, 5.7, -2.6, 2.6, 'office', 0xffffff, 1.3); b.box(5.4, 2, 0.12, 0, 4.8, -0.48, 0x2a0c06); P.gableX(b, -3, 3, -1.6, 0.6, 5.7, 1, 0xffffff, 0.5); P.fz(b, 0.52, 0.2, 1.3, 0.9, 2.1, 'ticket', 0xffffff, 0.7); b.box(0.9, 0.24, 0.7, -1.4, 1.75, 0, 0xf0e4c8); b.cyl(0.13, 0.4, -0.5, 1.85, 0.1, 0x7a2014); b.cyl(0.2, 0.08, -0.5, 1.68, 0.1, 0xc83020); const gl = []; P.lampRow({ glow: (...a) => gl.push(a) }, b, [-2.8, 5.3, 0.9], [2.8, 5.3, 0.9], 6, 0.26, 0.1); const g = (this.office = new THREE.Group()); g.add(new THREE.Mesh(b.build(), this.world.mat)); const h = P.heron({ hat: 1 }), m = new THREE.Mesh(h.b.build(), this.world.mat); m.position.set(0.3, 2.4, -0.55); m.rotation.y = -1.15; m.scale.setScalar(1.15); g.add(m); this.clerk = m;
      const pf = []; for (let i = 0; i < 60; i++) pf.push([rr(-9, 9), rr(-4.6, -2.2), rr(-3.5, 3), rr(1.6, 2.9), rnd(), 0.8, 0, 0.95]); const y = s.y + 25.5, z = -s.s - 13; pf.forEach((q) => { q[0] -= 3.6; q[1] += y; q[2] += z; }); const pm = (this.offP = new G.Puffs(pf)); this.scene.add(pm.mesh); const G2 = new G.Glow(12); gl.forEach((a) => G2.add(a[0] - 3.6, a[1] + y, a[2] + z, ...a.slice(3))); G2.tick(); this.offG = G2; this.scene.add(G2.mesh); g.position.set(-3.6, y, z); this.offT = V(-3.6, y + 3, z); this.scene.add(g); const w = this; const rm = () => { w.scene.remove(pm.mesh, G2.mesh); pm.mesh.geometry.dispose(); }; const old = this.scene.remove.bind(this.scene); g.userData.rm = rm; }
    dropOffice() { if (this.office) { this.office.userData.rm(); this.scene.remove(this.office); this.office = null; } }
    // dt 是畫面的時間；s 是規則；o.mode 是 title / play / pause / over
    frame(dt, s, o) {
      const U = G.U, t = (U.uTime.value += dt), e = (r) => 1 - Math.exp(-r * dt), H = this.hero, title = o.mode === 'title', L = !this.port; this.trauma = Math.max(0, this.trauma - dt * 1.7); this.red = Math.max(0, this.red - dt * 1.6); this.bl *= Math.exp(-dt * 7); this.zoom = Math.max(0, this.zoom - dt * 0.9); this.warm = Math.max(0, this.warm - dt * 1.8); if (this.world.pf) { const q = t - (this.bT == null ? -9 : this.bT); this.world.pf.u.uBolt.value.w = (this.bk || 0) * Math.min(1, q / 0.09) * Math.exp(-Math.max(0, q - 0.09) * 4.5); }
      const yb = s.y + (title || o.mode === 'wait' ? (title ? 0.35 : 0.22) * Math.sin(t * (title ? 0.8 : 1.7)) : 0); this.hp.set(0, yb, -s.s); if (this.office) { const k = this.ep, z = k * k * (3 - 2 * k); this.hp.lerp(V(this.offT.x + (L ? 5.6 : 3.4), this.offT.y - 0.9 + 0.25 * Math.sin(t * 1.3), this.offT.z + 3), z); } const hp = this.hp; const wait = o.mode === 'wait', heat = title || wait ? 0.45 + 0.15 * Math.sin(t * 1.6) : s.heat, ay = (s.vy - this.pvy) / Math.max(dt, 0.008); this.pvy = s.vy;
      // 臉
      this.faceT -= dt; const danger = s.mode === 'fly' && s.obs.some((q) => (q.k === 'net' || q.k === 'drone') && q.lock != null && !q.fired && Math.abs(s.y - q.lock) < 2); H.set(title ? (Math.sin(t * 0.5) > 0.86 ? F.happy : F.stub) : this.faceT > 0 ? this.faceK : danger ? F.shock : s.rain || s.paper < 22 ? F.cry : s.hold ? F.push : s.vy < -1.2 ? F.calm : F.stub);
      const beta = title ? (L ? 0.35 : 0.2) : L ? 0.94 : 0.4, camA = title ? beta : Math.atan2(Math.sin(beta) * 15 + (L ? 0.5 : 1.4), Math.cos(beta) * 15); H.tick(Math.min(dt, 0.034), { x: hp.x, y: hp.y, z: hp.z, heat, wet: title ? 0 : s.wet, burn: title ? 0 : clamp(1 - s.paper / 100, 0, 1) * 0.9, inv: s.inv, vy: title ? 0 : s.vy, vs: s.vs, wind: s.wind || s.lift ? 1 : 0, ay: clamp(ay, -40, 40), yaw: camA - (title ? 0.42 : 0.52), roll: title ? 0 : clamp((s.vs - 6.3) * -0.02, -0.12, 0.12) });
      const hk = (0.5 + 1.25 * heat) * H.u.uFl.value; U.uHero.value.set(hp.x, hp.y - 0.2, hp.z); U.uHeroC.value.set(...[2.3, 0.92, 0.26].map((v) => v * hk * (L ? 0.55 : 1))); U.uWind.value = s.wind ? 1.4 : 0.5; const bf = this.bl; U.uFlash.value.set(bf * 0.55, bf * 0.6, bf * 0.95);
      // 鏡頭：在天燈右後方，跟高度但慢一拍，往前進的方向看
      const D = title ? (L ? 9.5 : 11.5) : (L ? 15.5 : 15.2) + 1.6 * ss(0, 1, this.zoom) - (s.mode === 'down' ? 3 : 0), a = beta; const ty = yb + clamp(s.vy * 0.16, -0.7, 0.9) * (title ? 0 : 1); if (this.first) { this.cy = ty; this.a = a; this.d = D; this.first = false; this.kx = 1.4; } this.cy += (ty - this.cy) * e(s.mode === 'soar' ? 5 : 3.1); this.a += (a - this.a) * e(1.8); this.d += (D - this.d) * e(2); this.wt += dt;
      const off = title ? (L ? 3.1 : 0) : L ? 0.6 : 1.45, up = title ? (L ? 0.1 : -1.5) : 0.55, sn = Math.sin(this.a), cs = Math.cos(this.a), c = this.cam; this.kx += (off - this.kx) * e(2.5); const sh = this.trauma * this.trauma, q = (k) => (Math.sin(t * 41 + k * 9) + Math.sin(t * 57 + k * 5)) * 0.5 * sh; let cx = sn * this.d + cs * this.kx + q(1) * 0.45, cyy = Math.max(1.1, this.cy + up) + q(2) * 0.45, cz = -s.s + cs * this.d - sn * this.kx;
      c.position.set(cx, cyy, cz); const pit = title ? (L ? 0.02 : 0.03) : -0.035; let look = V(cx - sn * 10, cyy + pit * 10, cz - cs * 10);
      if (this.office && (s.mode === 'soar' || s.mode === 'end')) { const k = (this.ep = Math.min(1, this.ep + dt * 0.55)), z = k * k * (3 - 2 * k); const T0 = this.offT; c.position.lerp(V(T0.x + (L ? 7 : 6), T0.y + 0.4, T0.z + (L ? 14.5 : 20)), z); look.lerp(V(T0.x + (L ? 3.6 : 0.8), T0.y - (L ? 0.3 : 4.2), T0.z), z); if (this.clerk) this.clerk.rotation.z = 0.05 * Math.sin(t * 2); }
      c.lookAt(look); c.rotation.z += q(3) * 0.03; const f0 = title ? (L ? 44 : 50) : L ? 47 : this.w / this.h > 0.68 ? 56 : 60; c.fov = f0 + 5 * ss(0, 1, this.zoom) * (this.calm ? 0.3 : 1); c.updateProjectionMatrix(); c.updateMatrixWorld(true); U.uCam.value.copy(c.position);
      if (s.mode === 'out' || s.mode === 'soar' || s.mode === 'end') { const w = this.world.swarm.u; w.uIn.value += ((s.mode === 'out' ? ss(0.4, 1, s.mt / 2.4) * (0.55 + 0.45 * s.push) : 1) - w.uIn.value) * e(2.2); w.uB.value = 1 + 0.5 * s.push; U.uHeroC.value.set(3 * (0.4 + s.push), 1.4 * (0.4 + s.push), 0.45).multiplyScalar(1 - 0.72 * this.ep); w.uB.value *= 1 - 0.45 * this.ep; }
      this.world.tick(dt, s, this, c.position); this.rain.u.uC.value.copy(c.position).add(V(-sn * 11, 0, -cs * 11)); const rk = this.world.M.rain + (s.rain ? 1 : 0); this.rain.u.uK.value += (rk - this.rain.u.uK.value) * e(3); this.rain.mesh.visible = this.rain.u.uK.value > 0.03; if (s.wind) this.rain.u.uW.value.set(0.05, -0.8, 0.7).normalize(); else this.rain.u.uW.value.set(0.12, -1, 0.15).normalize();
      // 火星和黑煙
      this.sp += dt * (heat * 26 + 2); const p = this.hp; while (this.sp > 1) { this.sp -= 1; if (s.mode !== 'end' && heat > 0.05) this.sparks.add(p.x + rr(-0.25, 0.25), p.y - 1.05, p.z + rr(-0.25, 0.25), rr(-0.7, 0.7), rr(-2.6, -0.4) + s.vy * 0.4, rr(0.2, 2) - s.vs * 0.55, rr(0.4, 1.1), 2, 0.75, 0.15, 0.022, 1.2, 1.5, 0.05, 0); if (s.paper < 30 && !title && rnd() < 0.3) this.smoke.add(p.x, p.y + 0.6, p.z, rr(-0.4, 0.4), rr(0.6, 1.8), -s.vs * 0.6, 1.3, 0.25, 1.1, 0.35, [0.25, 0.22, 0.2]); }
      if (s.wind && rnd() < dt * 40) this.sparks.add(p.x + rr(-3, 1.5), p.y + rr(-3, 3), p.z - rr(6, 16), 0, 0, 22, 0.8, 0.3, 1.1, 0.9, 0.02, 0.1, 0, 0.09, 0); if (s.mode === 'soar' && rnd() < dt * 40) this.sparks.add(p.x + rr(-5, 5), p.y + 9, p.z + rr(-6, 4), 0, -14, 0, 1.1, 1.6, 0.9, 0.35, 0.03, 0.1, 0, 0.12, 0);
      this.smoke.tick(); this.sparks.tick(); this.bits.tick();
      const r = this.r; r.info.reset(); r.setRenderTarget(this.post.rt.main); r.clear(); r.render(this.scene, c); const pr = this.project(this.hp); this.scr = pr; const calm = this.calm; this.post.fin.uniforms.vg.value = 0.42; this.post.run({ ray: 0.35 + heat * 0.35, rayAt: new THREE.Vector2(pr.x / this.w, 1 - pr.y / this.h), ex: this.world.M.ex, ab: calm ? 0 : 0.002 + this.trauma * 0.008, sat: 1.12, fl: 0, red: this.red * (calm ? 0.35 : 0.8), tint: V(1, 1, 1) });
    }
  };
})();
