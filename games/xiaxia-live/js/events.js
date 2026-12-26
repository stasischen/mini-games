// 突發狀況：垃圾車來了、阿嬤擋鏡頭、跳電、地震。做完就回到剛剛的題材
(function init() {
  if (globalThis.mgLoadBlocked) return;
  // Any one parser-blocking script can be the first new file on a cached page.
  // mg-recovery begin
  function mgLoadFailed() {
    if (window.mgLoadBlocked) return;
    window.mgLoadBlocked = true;
    const box = document.createElement('dialog');
    box.id = 'mgLoadError';
    box.textContent = "遊戲尚未載入完成，請連上網路後重新整理。";
    box.oncancel = e => e.preventDefault();
    (document.body || document.documentElement).append(box);
    box.showModal();
    window.addEventListener('online', () => location.reload(), {once:true});
  }
  // mg-recovery end
  if (!globalThis.MGI18N?.has('xiaxia-live') || (!MGI18N.has('score') && !location.pathname.endsWith('/tools/peek.html'))) {
    if (window.resumeGame || document.readyState !== 'loading') return mgLoadFailed();
    window.resumeGame = init;
    const root = document.currentScript.getAttribute('src').startsWith('../') ? '../' : '';
    document.write('<script src="' + root + 'js/legacy.js" onerror="window.resumeGame()"><\/script>');
    return;
  }
  const G = (globalThis.G = globalThis.G || {}), T = THREE, { mix, clamp, rr, ease, lin, pick } = G;
  class Ev {
    constructor(L, name, tip) { this.L = L; this.t = 0; this.n = 0; this.out = 0; const V = G.view; this.g = new T.Group(); V.scene.add(this.g); V.camTo('event', 0, 7); G.ui.big(name); G.ui.tip(tip); this.tip = tip; this.p = V.port; const H = V.host; H.look = null; H.g.scale.setScalar(1); H.g.rotation.y = 0; }
    host(x, z, s = 1, y = 0) { const g = G.view.host.g; g.position.set(x, y, z); g.scale.setScalar(s); }
    end() { G.view.scene.remove(this.g); const H = G.view.host; H.g.rotation.set(0, H.g.rotation.y, 0); H.look = null; G.view.lights(1); G.ui.dark(0); G.snd.loop('rumble', 0); G.ui.tip(''); }
    fin(ok, x, y, txt, pts) { if (this.out) return; this.out = 0.01; const L = this.L, V = G.view; if (ok) { L.hit(1, { x, y, pts, txt, big: 1, say: 'evok', h: 0.7, ev: 1 }); L.say('evok'); V.host.act('up', 1.3); V.host.hop(1.1); V.host.mood('star', 'big'); G.snd.play('clap'); V.ringFx(0, 2.6, 1.5, [1, 0.9, 0.5], 2.3); } else { L.miss({ x, y, txt, say: 'evbad', soft: 1 }); V.host.act('cheek', 1.3); V.host.mood('tear', 'wavy'); } G.ui.tip(''); }
    step(dt, P) { this.t += dt; if (this.out) { this.out += dt; if (this.out > 1.5) this.done = 1; } this.run(dt, P); }
    down() {} move() {} up() {} hide() {} safe() { return false; }
  }
  const C1 = ['#ff9ab8', '#8fd0ff', '#ffe08a', '#b8e8a0', '#d8b0ff'];
  // ── 垃圾車：把垃圾袋往上甩進車斗
  class Truck extends Ev {
    constructor(L) { super(L, MGI18N.t('events1'), MGI18N.t('events2')); G.music.truck = 1; G.music.ei = 0; const V = G.view; this.tr = G.mdl.truck(); this.tr.scale.setScalar(1.12); this.tr.rotation.y = -1.22; this.g.add(this.tr); this.host(this.p ? -1.62 : -3.3, 0.5, 0.7); V.host.mood('shock', 'open'); this.B = []; this.total = 5; for (let i = 0; i < 5; i++) { const b = G.mdl.bag(C1[i]); b.scale.setScalar(this.p ? 0.98 : 1.05); this.g.add(b); this.B.push({ m: b, s: 0, i }); } this.in = 0; this.T = 12; this.lay(1); L.say('truck'); }
    lay(now) { let k = 0; for (const b of this.B) if (!b.s) { const x = k === 0 ? 0 : (k % 2 ? -1 : 1) * (0.34 + Math.ceil(k / 2) * 0.68); b.x = k ? x : 0; b.y = k ? 0.5 : 0.72; b.z = k ? 2.0 : 2.6; if (now) b.m.position.set(b.x, b.y, b.z); k++; } }
    get cur() { return this.B.find((b) => !b.s); }
    hop() { const a = this.tr.rotation.y, s = 1.12; return [this.tr.position.x + Math.cos(a) * 2.45 * s, 1.95, this.tr.position.z - Math.sin(a) * 2.45 * s]; }
    down(p) { this.x0 = p.x; this.y0 = p.y; this.q = [[p.x, p.y, performance.now()]]; this.t0 = this.t; }
    move(p) { this.lx = p.x; this.ly = p.y; const b = this.cur; if (b && this.x0 != null) { b.dx = clamp((p.x - this.x0) / 160, -0.7, 0.7); b.dy = clamp((this.y0 - p.y) / 160, -0.3, 0.6); } }
    up(p, quiet) { const b = this.cur; if (this.x0 == null) return; const dx = p.x - this.x0, dy = this.y0 - p.y; this.x0 = null; if (!b) return; b.dx = b.dy = 0; if (quiet || this.out) return; if (dy < 34) { G.ui.pop(p.x, p.y - 30, MGI18N.t('events3'), 0, 'bad'); return; } const V = G.view, h = this.hop(), a = V.px(b.m.position.x, b.m.position.y, b.m.position.z), t = V.px(h[0] + this.vx * 0.5, h[1] + 0.4, h[2]), k = (a[1] - t[1]) / dy, x = a[0] + dx * k, w = V.at(x, t[1], h[2]).x; b.s = 1; b.t = 0; b.f = b.m.position.clone(); b.to = new T.Vector3(w, h[1] + 0.3, h[2] - 0.2); b.ok = Math.abs(w - h[0] - this.vx * 0.5) < 0.95; if (b.ok) b.to.x = mix(w, h[0] + this.vx * 0.5, 0.7); G.snd.play('throw'); this.lay(); }
    run(dt, P) { const V = G.view, H = V.host, L = this.L, u = this.t / this.T; const x0 = this.p ? 1.5 : 2.6; let x = u < 0.1 ? mix(7, x0, 1 - Math.pow(1 - u * 10, 3)) : u < 1 ? x0 - (u - 0.1) * (this.p ? 2.6 : 4.2) - Math.sin(this.t * 1.7) * 0.25 : this.lastx - (this.gone = (this.gone || 0) + dt) * 7; if (u < 1) this.lastx = x; this.vx = this.px0 == null ? 0 : (x - this.px0) / dt; if (Math.abs(this.vx) > 3) this.vx = 0; this.px0 = x; this.tr.position.set(x, Math.abs(Math.sin(this.t * 16)) * 0.02, -1.6); this.tr.scale.y = 1.12 * (1 + 0.02 * Math.sin(this.t * 13) - (this.sq = (this.sq || 0) * (1 - ease(dt, 8))) * 0.12);
      if (Math.random() < dt * 5) V.puff.add(x + 1, 0.6, 0.2, rr(0, 0.6), 0.5, 0.2, 0.9, [0.8, 0.8, 0.82], 0.24, 2, -0.3);
      for (const b of this.B) { if (!b.s) { b.m.position.x += (b.x + (b.dx || 0) - b.m.position.x) * ease(dt, 14); b.m.position.y += (b.y + (b.dy || 0) + 0.03 * Math.sin(this.t * 6 + b.i) - b.m.position.y) * ease(dt, 14); b.m.position.z += (b.z - b.m.position.z) * ease(dt, 12); b.m.rotation.z = -(b.dx || 0) * 0.5; } else if (b.s === 1) { b.t += dt / 0.5; const k = Math.min(1, b.t); b.m.position.lerpVectors(b.f, b.to, k); b.m.position.y += Math.sin(k * 3.1416) * 1.6; b.m.rotation.set(k * 5, 0, k * 4); if (k >= 1) { const p = V.px(b.to.x, b.to.y, b.to.z); if (b.ok) { b.s = 3; b.m.visible = false; this.in++; this.sq = 1; G.snd.play('thud'); V.shake(0.16); V.pop(b.to.x, b.to.y, b.to.z + 0.3, 12, [1, 1, 0.9], 3, 0.16, 1, 0.6, 4); L.hit(0.9, { x: p[0], y: p[1], pts: 14, txt: pick([MGI18N.t('events4'), MGI18N.t('events5'), MGI18N.t('events6'), MGI18N.t('events7')]), h: 0.2, ev: 1 }); if (this.in === this.total) { this.fin(1, V.w / 2, V.h * 0.42, MGI18N.t('events8'), 40); this.T = Math.min(this.T, this.t); } } else { b.s = 2; b.v = [rr(-2, 2), 4]; G.snd.play('plop'); G.ui.pop(p[0], p[1], MGI18N.t('events9'), 0, 'bad'); L.miss1++; } } } else if (b.s === 2) { b.v[1] -= 14 * dt; b.m.position.x += b.v[0] * dt; b.m.position.y += b.v[1] * dt; b.m.position.z += 3 * dt; b.m.rotation.z += dt * 6; if (b.m.position.y < 0.5) { b.s = 0; b.v = null; b.dx = b.dy = 0; b.m.rotation.set(0, 0, 0); this.lay(); } } }
      H.look = this.tr.position; if (!this.out && u >= 1) { this.fin(this.in >= 4, V.w / 2, V.h * 0.42, this.in >= 4 ? MGI18N.t('events10') : MGI18N.t('events11'), 26); } if (H.pt <= 0 && Math.random() < dt) H.hop(0.6); }
    hint() { const V = G.view, b = this.cur; if (!b) return null; const h = this.hop(), a = V.px(b.m.position.x, b.m.position.y, b.m.position.z), c = V.px(h[0], h[1], h[2]); return { kind: 'drag', pts: [a, c] }; }
  }
  // ── 阿嬤：整個人擋在鏡頭前，輕輕把她推到旁邊
  let GM = null;
  class Grandma extends Ev {
    constructor(L) { super(L, MGI18N.t('events12'), MGI18N.t('events13')); const V = G.view; this.host(this.p ? 0 : 0, -1.4, 1); V.host.mood('shock', 'wavy'); if (!GM) { GM = new G.Host(); GM.hat('perm'); if (GM.hatG.glass) GM.hatG.glass.visible = true; } this.m = GM; this.g.add(GM.g); GM.g.visible = true; GM.look = null; GM.mood('happy', 'smile'); this.k = 0; this.x = 0; this.side = -1; this.y = -5; this.hold = 0; this.fr = G.mdl.fruit(); this.fr.visible = false; this.g.add(this.fr); this.wait = 0; this.T = 13; L.say('grandma'); this.line(0); }
    line(i) { G.ui.say(['pang', MGI18N.t('fan.grandma')], [[MGI18N.t('events14'), MGI18N.t('events15')], [MGI18N.t('events16'), MGI18N.t('events17')], [MGI18N.t('events18'), MGI18N.t('events19')]][i][(Math.random() * 2) | 0], 'vip'); G.snd.play('talk', { n: 6, p: 0.7 }); this.m.talk(0.9); }
    down(p) { if (this.k > 2) { this.tap = 1; return; } this.hx = p.x; this.x1 = this.x; this.hold = 1; }
    move(p) { if (this.hold) this.want = this.x1 + ((p.x - this.hx) / G.view.w) * (this.p ? 5.2 : 9) * 1.15; }
    up() { this.hold = 0; this.want = null; }
    run(dt) { const V = G.view, H = V.host, L = this.L, lim = this.p ? 1.7 : 2.9, m = this.m; if (this.k < 3) { if (this.away) { this.x += this.away * dt * 9; this.wait -= dt; if (this.wait < 0) { this.away = 0; this.k++; if (this.k < 3) { this.x = 0; this.y = this.k === 1 ? -5 : 0; if (this.k === 2) this.x = -5 * (this.dir || 1); this.line(this.k); } } } else { this.y += (0 - this.y) * ease(dt, 7); const w = this.want != null ? this.want : 0; const x0 = this.x; this.x += (w - this.x) * ease(dt, this.want != null ? 13 : 3.5); m.tilt.v += (this.x - x0) * 3; if (this.want != null && Math.abs(this.x) > lim) { this.away = this.dir = Math.sign(this.x); this.wait = 0.65; this.hold = 0; this.want = null; const p = V.px(this.away * lim * 0.6, 3, 1); L.hit(0.9, { x: p[0], y: p[1], pts: 16, txt: [MGI18N.t('events20'), MGI18N.t('events21'), MGI18N.t('events22')][this.k], h: 0.2, ev: 1 }); G.snd.play('whoosh', { p: 0.7 }); m.sq.v -= 3; } }
        m.g.position.set(this.x, this.y - (this.p ? 1.15 : 0.9), 3.0); m.g.rotation.y = -this.x * 0.16; m.g.scale.setScalar(this.p ? 1.12 : 1.2); H.look = m.g.position; }
      else { if (!this.f) { this.f = 1; this.ft = 0; m.g.visible = false; G.ui.tip(MGI18N.t('events23')); this.fr.visible = true; } this.ft += dt; const k = ease(this.ft, 6); if (this.f === 1) { this.fr.position.set(0, mix(-2, 2.0, k), 2.6); this.fr.rotation.set(0.5, this.t * 0.6, 0); this.fr.scale.setScalar(1.25); if (this.tap && this.ft > 0.3) { this.f = 2; this.ft = 0; G.snd.play('crack', { p: 1.2, q: 0.5 }); V.pop(0, 2.2, 2.7, 24, [1, 0.35, 0.3], 5, 0.16, 1, 0.8, 7); this.fr.visible = false; H.chew = 1.2; this.fin(1, V.w / 2, V.h * 0.42, MGI18N.t('events24'), 34); } } }
      m.step(dt); if (!this.out && this.t > this.T) this.fin(0, V.w / 2, V.h * 0.42, MGI18N.t('events25')); }
    end() { super.end(); this.g.remove(GM.g); }
    hint() { const V = G.view; if (this.k > 2) return { kind: 'hold', pts: [[V.w / 2, V.h * 0.55]] }; const a = V.px(this.x, 2, 3); return { kind: 'drag', pts: [[a[0], a[1]], [a[0] + V.w * 0.42, a[1]]] }; }
  }
  // ── 跳電：把開關一個一個往上推，總有一個會再跳一次
  class Fuse extends Ev {
    constructor(L) { super(L, MGI18N.t('events26'), MGI18N.t('events27')); const V = G.view; V.lights(0.07); G.ui.dark(0.3); G.snd.play('off'); G.music.stop(); this.f = G.mdl.fuse(); const s = this.p ? 1.12 : 1.25; this.f.scale.setScalar(s); this.f.position.set(0, this.p ? 1.85 : 2.0, 2.4); this.f.rotation.x = -0.05; this.g.add(this.f); this.lamp = new T.PointLight('#ffe2a8', 9, 4.6, 1.2); this.lamp.position.set(0, 2.6, 5.4); this.g.add(this.lamp); this.sw = this.f.sw.map((q) => ({ q, v: 0, on: 0, y: 0 })); this.trip = 2 + (L.n > 4 ? 1 : 0); this.T = 12; this.host(0, -1.0, 1, 0.9); V.host.mood('shock', 'wavy'); L.say('fuse'); }
    pos(s) { const q = s.q, f = this.f, k = f.scale.x; return G.view.px(q.position.x * k, f.position.y + (q.position.y + s.y) * k, f.position.z + 0.6); }
    down(p) { let b = null, bd = 90; for (const s of this.sw) { const q = this.pos(s), d = Math.abs(q[0] - p.x) + Math.max(0, Math.abs(q[1] - p.y) - 60) * 0.6; if (d < bd) { bd = d; b = s; } } this.c = b && !b.on ? b : null; this.y0 = p.y; }
    move(p) { const s = this.c; if (!s || s.on || this.out) return; const d = (this.y0 - p.y) / 44; s.v = clamp(d); if (d >= 1) { s.on = 1; this.c = null; const q = this.pos(s), V = G.view, all = this.sw.every((k) => k.on); G.snd.play('lever'); V.shake(0.08); if (all && this.trip > 0) { this.trip--; this.tr = 0.4; } else if (all) { V.lights(1); G.ui.dark(0); G.snd.play('power'); G.music.start('live', G.music.key); G.ui.flash(0.5); this.fin(1, V.w / 2, V.h * 0.36, MGI18N.t('events28'), 44); } else this.L.hit(0.7, { x: q[0], y: q[1] - 40, pts: 8, txt: MGI18N.t('events29'), h: 0.1, ev: 1 }); } }
    up(p, quiet) { if (this.c) { if (p && !quiet) { const q = this.pos(this.c); G.ui.pop(q[0], q[1] - 50, MGI18N.t('events30'), 0, 'bad'); } this.c.v = 0; this.c = null; } }
    run(dt) { const V = G.view; if (this.tr) { this.tr -= dt; if (this.tr <= 0) { this.tr = 0; const s = pick(this.sw); s.on = 0; s.v = 0; G.snd.play('off'); V.shake(0.2); const q = this.pos(s); G.ui.pop(q[0], q[1] - 60, this.trip ? MGI18N.t('events31') : MGI18N.t('events32'), 0, 'bad'); this.L.say(null, pick([MGI18N.t('events33'), MGI18N.t('events34'), MGI18N.t('events35')])); } } for (const s of this.sw) { const y = s.on ? 0.38 : -0.32 + s.v * 0.5; s.y += (y - s.y) * ease(dt, 24); s.q.k.position.y = s.y; s.q.k.rotation.x = -s.y * 0.6; s.q.l.material.color.set(s.on ? '#4aff6a' : Math.sin(this.t * 9) > 0 ? '#ff3a2a' : '#5a1410'); } this.lamp.intensity = 8 + Math.sin(this.t * 23) * 0.6; if (!this.out && this.t > this.T) { V.lights(1); G.ui.dark(0); G.snd.play('power'); G.music.start('live', G.music.key); this.fin(0, V.w / 2, V.h * 0.36, MGI18N.t('events36')); } if (this.out) this.f.position.y -= dt * this.out * 9; }
    hint() { const s = this.sw.find((k) => !k.on); if (!s) return null; const q = this.pos(s); return { kind: 'drag', pts: [q, [q[0], q[1] - 95]] }; }
  }
  // ── 地震：碗往哪邊倒，手指就往哪邊拉
  class Quake extends Ev {
    constructor(L) { super(L, MGI18N.t('events37'), MGI18N.t('events38')); const V = G.view; this.nb = 8; this.b = G.mdl.bowls(this.nb); this.g.add(this.b); this.a = rr(-0.05, 0.05); this.w = 0; this.x = 0; this.T = 8.5; this.k = this.p ? 0.86 : 0.62; this.host(0, 0, this.k); V.host.mood('shock', 'wavy'); V.host.act('up', 12); this.nx = 0; L.say('quake'); this.tk = 0; }
    down(p) { this.px = p.x; } move(p) { if (this.px == null) return; const d = p.x - this.px; this.px = p.x; const s = this.L.n > 5 ? 0.014 : 0.017; this.w -= d * s; this.x = clamp(this.x + (d / G.view.w) * 2.4, -1.1, 1.1); } up() { this.px = null; }
    run(dt) { const V = G.view, H = V.host, L = this.L; if (!this.out) { V.shake(0.2); G.snd.loop('rumble', 0.7); const lv = Math.min(1, 0.15 + this.t / 1.8) * 0.8 + this.t * 0.06 + L.n * 0.06; this.f = (Math.sin(this.t * 2.1 + 1) + Math.sin(this.t * 3.7)) * 0.55 * lv; this.w += (this.a * 5.5 * lv + this.f) * dt; this.w *= Math.exp(-dt * 0.7); this.a += this.w * dt; if (Math.abs(this.a) < 0.07) this.w += Math.sign(this.a || 1) * 0.25 * dt; this.tk += dt; if (this.tk > 1.7) { this.tk = 0; const p = V.px(this.x + 1, 4, 0.8); L.hit(0.8, { x: p[0], y: p[1], pts: 9, txt: Math.abs(this.a) < 0.22 ? MGI18N.t('events39') : MGI18N.t('events40'), h: 0.12, ev: 1 }); } if (Math.abs(this.a) > 0.62) { this.fall = 1; G.snd.play('crash'); V.shake(0.6); this.v = this.b.b.map((_, i) => [Math.sign(this.a) * rr(1, 3) + rr(-1, 1), rr(1, 4), rr(0.5, 3), rr(-5, 5)]); const p = V.px(this.x, 2, 1); this.fin(0, p[0], p[1], MGI18N.t('events41')); } else if (this.t > this.T) { const p = V.px(this.x, 3.4, 1); this.fin(1, p[0], p[1], MGI18N.t('events42'), 44); } else if (this.t % 1.2 < dt) G.snd.play('clink'); } else G.snd.loop('rumble', 0);
      if (!this.fall && this.out) { this.a *= 1 - ease(dt, 6); } H.g.position.x += (this.x - H.g.position.x) * ease(dt, 14); if (!this.fall) H.g.rotation.z = -this.a * 0.25; H.look = null; let px = H.g.position.x, q = this.k / 0.86, py = (2.86 * 0.86 + 0.62) * q, a = 0; const st = this.a / this.nb; this.b.b.forEach((m, i) => { if (this.fall) { const v = this.v[i]; v[1] -= 13 * dt; m.position.x += v[0] * dt; m.position.y = Math.max(0.1, m.position.y + v[1] * dt); m.position.z += v[2] * dt; m.rotation.z += v[3] * dt; return; } a += st * 1.7; m.position.set(px + Math.sin(this.t * 31 + i) * 0.012, py, 0.05); m.rotation.z = -a; m.scale.setScalar(0.92 * q); px += Math.sin(a) * 0.3 * q; py += Math.cos(a) * 0.3 * q; }); }
    hint() { const V = G.view, s = this.a >= 0 ? 1 : -1, y = V.h * 0.72; return { kind: 'drag', pts: [[V.w / 2, y], [V.w / 2 + s * 110, y]] }; }
  }
  G.Events = { truck: Truck, grandma: Grandma, fuse: Fuse, quake: Quake };
})();
