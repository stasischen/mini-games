// 模擬玩家（在瀏覽器裡跑，只送真的手指事件）。sk：0 亂玩 0.5 普通 1 熟練
globalThis.Bot = class {
  constructor(sk, seed = 1) { this.sk = sk; this.d = false; this.x = this.y = 0; this.wait = 0.4; let a = seed * 7919 + 13; this.r = () => ((a = (a * 16807) % 2147483647) / 2147483647); }
  g(s) { return (this.r() + this.r() + this.r() - 1.5) * s * (1.6 - this.sk * 1.2); }
  dn(x, y) { if (this.d) return; this.d = true; this.x = x; this.y = y; fire('pointerdown', x, y); }
  mv(x, y) { this.x = x; this.y = y; if (this.d) fire('pointermove', x, y); }
  up() { if (!this.d) return; this.d = false; fire('pointerup', this.x, this.y); }
  // 往目標移動，速度 v 像素／秒；到了回傳 true
  to(x, y, v, dt) { const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy), s = v * dt; if (d <= s) { this.mv(x, y); return true; } this.mv(this.x + (dx / d) * s, this.y + (dy / d) * s); return false; }
  step(dt) { if (G.api.on() !== 'live') { this.up(); return; } const L = G.api.live(); this.wait -= dt; const c = L.ev || L.s; if (c !== this.c) { this.c = c; this.up(); this.st = 0; this.wait = 0.5; } const k = L.ev ? L.ev.id : L.sub; const d = document.querySelector('.dona'); if (d && this.sk >= 0.5 && !this.d && this.r() < dt * 0.8) d.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); if (this[k]) this[k](c, dt, G.view, L); }
  candy(s, dt, V) {
    const sp = 500 + this.sk * 900; if (s.ph !== this.lp) { this.lp = s.ph; this.st = 0; if (s.ph !== 'coat') this.up(); this.wait = 0.35 - this.sk * 0.2; }
    if (s.ph === 'pierce') { if (this.st === 0) { if (this.wait > 0) return; const wrong = this.r() < 0.12 * (1 - this.sk), t = wrong ? s.slots[(this.r() * s.slots.length) | 0] : s.slots.find((q) => q.k === s.want[s.on.length + (s.held ? 1 : 0)]); if (!t) return; const p = V.px(t.x, t.y, t.z); this.dn(p[0], p[1]); this.n0 = s.on.length; this.st = 1; this.ex = this.g(34); } else if (this.st === 1) { const p = V.px(-0.12, 5.15, 1); if (this.to(p[0] + this.ex, p[1] + 46, sp, dt)) this.st = 2; } else if (this.st === 2) { const p = V.px(-0.12, s.topY() + 0.3, 1); if (this.to(p[0] + this.ex, p[1] + 46, sp, dt) || s.on.length > this.n0) { this.up(); this.st = 0; this.wait = 0.3 - this.sk * 0.22; } } }
    else if (s.ph === 'coat') { const c = V.px(0, 1.3, 0); if (this.st === 0) { this.a = 0; this.dn(c[0] + 80, c[1]); this.st = 1; this.goal = s.zone()[0] + 0.06 + Math.max(-0.4, 0.12 + this.g(0.35)); } else if (this.st === 1) { this.a += dt * (4 + this.sk * 5); this.mv(c[0] + Math.cos(this.a) * 80, c[1] + Math.sin(this.a) * 62); if (s.av > this.goal) { this.up(); this.st = 2; } } }
    else if (s.ph === 'bite') { if (s.cd > 0) { this.wait = 0.25 - this.sk * 0.17; return; } if (this.wait > 0) return; const c = V.px(0, 1.9, 0.9); if (!this.d) { this.dn(c[0], c[1]); const z = s.bz(); this.goal = (z[0] + z[1]) / 2 + this.g(0.16); } else if (s.p >= this.goal) { this.up(); this.wait = 0.2; } }
  }
  tea(s, dt, V) {
    if (s.ph !== this.lp) { this.lp = s.ph; this.st = 0; this.up(); this.wait = 0.3 - this.sk * 0.2; }
    if (this.wait > 0) return; const w = V.w / 2, h = V.h;
    if (s.ph === 'pour') { if (s.wait) { this.up(); return; } if (!this.d) { this.dn(w, h * 0.7); this.goal = s.lines[s.i] + this.g(0.42) + 0.02; } else if (s.h >= this.goal || !s.hold) { this.up(); this.wait = 0.36 - this.sk * 0.1; } }
    else if (s.ph === 'shake') { if (!this.d) { this.dn(w, h * 0.55); this.a = 0; } this.a += dt * (9 + this.sk * 12); this.mv(w, h * 0.55 + Math.sin(this.a) * (45 + this.sk * 40)); }
    else if (s.ph === 'poke') { if (s.stab) { this.up(); return; } if (this.st === 0) { if (Math.abs(s.sx + this.g(0.75)) < 0.2) { this.dn(w + 60, h * 0.45); this.st = 1; } } else { if (this.to(w + 60, h * 0.45 + 120, 1500, dt)) { this.up(); this.st = 0; this.wait = 0.4; } } }
    else if (s.ph === 'slurp') { if (this.d) { this.up(); this.wait = 0.17 - this.sk * 0.09; } else this.dn(w, h * 0.6); }
  }
  zap(s, dt, V) {
    const o = V.port ? 58 : 44; if (this.st === 0) { if (this.wait > 0) return; const l = s.lm; if (l && l.lt > 0.7 - this.sk * 0.4) { const p = V.px(l.x, l.y, l.z); this.dn(p[0] + this.g(26), p[1] + this.g(26)); this.up(); this.wait = 0.3; return; } const m = s.M.filter((q) => !q.dead && !q.land && q.x > s.B[0] - 0.2 && q.x < s.B[1] + 0.2); if (!m.length) return; const t = m[(this.r() * m.length) | 0], ld = 0.1 * this.sk, p = V.px(t.x + t.vx * ld, t.y + t.vy * ld, 0.9), a = this.r() * 6.283, R = 110; if (this.sk > 0.4 && s.F.some((f) => Math.hypot(f.x - t.x, f.y - t.y) < 1.6)) return; if (this.sk > 0.6 && s.lm) return; const ex = this.g(60), ey = this.g(60); this.a = [p[0] - Math.cos(a) * R + ex, p[1] + o - Math.sin(a) * R + ey]; this.b = [p[0] + Math.cos(a) * R + ex, p[1] + o + Math.sin(a) * R + ey]; this.dn(...this.a); this.st = 1; }
    else if (this.to(...this.b, 500 + this.sk * 1100, dt)) { this.up(); this.st = 0; this.wait = 0.75 - this.sk * 0.45; }
  }
  lion(s, dt, V) {
    if (s.ph !== 'wash') { this.up(); this.st = 0; return; } const S = s.stk.find((q) => !q.off && s.face(q.n) > 0.4);
    if (this.st === 0) { if (this.wait > 0) return; if (S && (this.sk > 0.2 || this.r() < 0.4)) { const p = s.wp(S); this.dn(p[0], p[1]); this.st = 2; this.b = [p[0] + (p[0] > V.w / 2 ? -200 : 200), p[1] + 30]; return; } this.st = 1; this.n = 0; this.pick(s, V); this.dn(...this.b); }
    else if (this.st === 1) { if (this.to(...this.b, 260 + this.sk * 420, dt)) { this.pick(s, V); if (++this.n > 14 || S) { this.up(); this.st = 0; this.wait = 0.12; } } }
    else if (this.st === 2) { const v = this.sk > 0.3 || this.r() > 0.01 ? 300 : 1800; if (this.to(...this.b, v, dt) || !s.pl) { this.up(); this.st = 0; this.wait = 0.2; } }
  }
  pick(s, V) { if (s.tk && this.sk > 0.3) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), q = s.tk.p; this.b = V.px(q.x * c + q.z * n + s.o.position.x, q.y, -q.x * n + q.z * c); this.b[0] += this.g(30); return; } let b = 0, bs = -1; for (let i = 0; i < 60 + this.sk * 200; i++) { const j = (this.r() * s.D.length) | 0, f = s.N[j * 3 + 2] * Math.cos(s.yaw) - s.N[j * 3] * Math.sin(s.yaw), q = f > 0.2 ? s.D[j] + this.r() * 0.3 : -1; if (q > bs) { bs = q; b = j; } } const c = Math.cos(s.yaw), n = Math.sin(s.yaw), x = s.P[b * 3] * s.S, z = s.P[b * 3 + 2] * s.S; this.b = V.px(x * c + z * n + s.o.position.x, s.P[b * 3 + 1] * s.S + s.m.position.y, -x * n + z * c); }
  truck(s, dt, V) { if (this.st === 0) { const b = s.cur; if (!b || this.wait > 0 || s.t < 1.4 - this.sk * 0.5 || s.out) return; const h = s.hop(), a = V.px(b.m.position.x, b.m.position.y, b.m.position.z), c = V.px(h[0] + s.vx * 0.5, h[1], h[2]); this.b = [mix2(a[0], c[0], 0.6) + this.g(60), a[1] - (a[1] - c[1]) * 0.6]; this.dn(a[0], a[1]); this.st = 1; } else if (this.to(...this.b, 700 + this.sk * 500, dt)) { this.up(); this.st = 0; this.wait = 0.9 - this.sk * 0.5; } }
  grandma(s, dt, V) { if (s.k > 2) { if (this.wait <= 0) { this.dn(V.w / 2, V.h / 2); this.up(); this.st = 0; this.wait = 0.5; } return; } if (this.st === 0) { if (this.wait > 0 || s.away) return; this.dn(V.w * 0.35, V.h * 0.5); this.st = 1; } else if (this.to(V.w * 0.98, V.h * 0.5, 300 + this.sk * 500, dt) || s.away) { this.up(); this.st = 0; this.wait = 0.5 - this.sk * 0.3; } }
  fuse(s, dt, V) { if (this.st === 0) { if (this.wait > 0 || s.t < 0.8) return; const k = s.sw.find((q) => !q.on); if (!k) return; const p = s.pos(k); this.b = [p[0], p[1] - 90 + this.g(20)]; this.dn(p[0] + this.g(16), p[1]); this.st = 1; } else if (this.to(...this.b, 350 + this.sk * 400, dt)) { this.up(); this.st = 0; this.wait = 0.45 - this.sk * 0.3; } }
  quake(s, dt, V) { if (this.st === 0) { this.dn(V.w / 2, V.h * 0.7); this.st = 1; return; } if (this.wait > 0) return; const want = s.a * (6 + this.sk * 6) + s.w * (0.6 + this.sk * 1.4); this.x = Math.max(5, Math.min(V.w - 5, this.x + Math.max(-1, Math.min(1, want)) * (260 + 500 * this.sk) * dt)); this.mv(this.x, this.y); if (this.r() < 0.02 * (1 - this.sk)) this.wait = 0.35; if (this.x < 12 || this.x > V.w - 12) { this.up(); this.st = 0; this.wait = 0.12; } }
};
const mix2 = (a, b, t) => a + (b - a) * t;
