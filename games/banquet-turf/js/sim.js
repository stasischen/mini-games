// 規則。不碰畫面，可以在 node 裡單獨跑。座標：x 往右，z 往下（靠近鏡頭），公尺。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {}), C = G.CFG, N = C.N, c = C.cell, H = (N * c) / 2, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
  const ix = (x) => clamp(Math.floor((x + H) / c), 0, N - 1), at = (x, z) => ix(z) * N + ix(x), cx = (i) => ((i % N) + 0.5) * c - H, cz = (i) => (((i / N) | 0) + 0.5) * c - H;
  G.grid = { at, cx, cz, H };
  // 圓角長方形的場地：小於 0 在裡面
  const sdf = (v, x, z) => { const a = Math.abs(x) - v.hx + v.r, b = Math.abs(z) - v.hz + v.r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - v.r; };
  G.sdf = sdf;
  const segD = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1e-9, t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / l, 0, 1); return [Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t), t]; };

  class Sim {
    static layoutTrials = true;
    constructor(venue, level, seed = 1, o = {}) {
      this.v = o.layout ? {...G.VENUES[venue],...o.layout} : G.VENUES[venue]; this.venue = venue; this.level = level; this.L = Object.assign({}, G.LEVELS[level]); { const e = this.v.soft || 1; this.L.greed *= e; this.L.mean *= e; this.L.react /= e; } this.seed = seed * 7919 + 13; this.o = o;
      this.t = 0; this.left = o.time || this.v.time; this.ev = []; this.done = null; this.rain = false; this.items = []; this.itemT = 3; this.shy = !!o.shy; this.sirens = 0;
      this.own = new Uint8Array(N * N); this.n = [0, 0, 0, 0, 0, 0, 0]; this.tables = [0, 0, 0, 0, 0, 0, 0]; this.mark = new Uint8Array(N * N); this.q = new Int32Array(N * N); this.area = 0;
      for (let i = 0; i < N * N; i++) { if (sdf(this.v, cx(i), cz(i)) > 0) this.own[i] = 255; else this.area++; }
      // 桌子的位置：先排好，誰的地就是誰的桌
      this.slots = []; const s = C.slot, rz = s * 0.866; let k = 0; for (let z = -this.v.hz; z < this.v.hz; z += rz, k++) for (let x = -this.v.hx + (k % 2) * s * 0.5; x < this.v.hx; x += s) if (sdf(this.v, x, z) < -1.15) this.slots.push({ x: x + this.rnd() * 0.24 - 0.12, z: z + this.rnd() * 0.24 - 0.12, i: at(x, z), r: this.rnd() });
      const ids = [0, ...this.v.foes]; this.run = ids.map((f, j) => { const a = Math.PI / 2 + (j / ids.length) * TAU, k = 0.62; return this.make(f, j, Math.cos(a) * this.v.hx * k, Math.sin(a) * this.v.hz * k); });
      for (const r of this.run) this.plot(r, r.x, r.z, C.start); this.count(); this.ev.length = 0;
    }
    rnd() { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; }
    make(f, j, x, z) { const F = G.FOES[f]; return { f, j, id: j + 1, F, x, z, px: x, pz: z, a: Math.atan2(-z, -x), want: Math.atan2(-z, -x), v: 0, home: true, trail: [], len: 0, fire: null, out: 0, fast: 0, slow: 0, wet: 0, safe: 1.5, touch: {}, kills: 0, falls: 0, best: 0, loops: 0, ai: { m: 'home', t: 0.6 + this.rnd() * 1.4, tick: this.rnd() * 0.2 }, bump: 0 }; }
    emit(type, o) { this.ev.push({ type, ...o }); }
    plot(r, x, z, R) { const g = []; for (let i = 0; i < N * N; i++) if (this.own[i] !== 255 && Math.hypot(cx(i) - x, cz(i) - z) < R) { if (this.own[i] !== r.id) g.push(i); this.own[i] = r.id; } this.emit('paint', { r, cells: g, x, z, v: 14 }); return g; }
    count() { const n = (this.n = [0, 0, 0, 0, 0, 0, 0]), t = (this.tables = [0, 0, 0, 0, 0, 0, 0]); for (let i = 0; i < N * N; i++) { const o = this.own[i]; if (o < 7) n[o]++; } for (const s of this.slots) { const o = this.own[s.i]; if (o < 7) t[o]++; } for (const r of this.run) r.best = Math.max(r.best, t[r.id]); }
    get me() { return this.run[0]; }
    rank() { return [...this.run].sort((a, b) => this.tables[b.id] - this.tables[a.id] || this.n[b.id] - this.n[a.id]); }
    dry(r) { return !this.rain && r.wet <= 0; }

    step(dt) {
      if (this.done) { this.after(dt); return; } this.t += dt; if (!this.o.free) this.left -= dt;
      const rn = this.v.rain; if (rn) { const T = this.t % (rn[0] + rn[1] + rn[2]), on = T > rn[0] && T < rn[0] + rn[1]; if (on !== this.rain) { this.rain = on; this.emit('rain', { on }); if (on) for (const r of this.run) if (r.fire) { r.fire = null; this.emit('fizz', { r }); } } this.rainIn = on ? 0 : T <= rn[0] ? rn[0] - T : rn[0] + rn[1] + rn[2] - T + rn[0]; }
      for (const r of this.run) { if (r.out > 0) { r.out -= dt; if (r.out <= 0) this.back(r); continue; } if (r.j || this.o.auto) this.think(r, dt); this.move(r, dt); }
      this.cross(); for (const r of this.run) if (r.fire) this.burn(r, dt); this.bumps(dt); this.stuff(dt);
      if (this.left <= 0 || this.n[1] > this.area * C.win) { this.left = Math.max(0, this.left); this.done = { full: this.n[1] > this.area * C.win, rank: this.rank().indexOf(this.me) + 1 }; for (const r of this.run) { r.fire = null; r.trail = []; r.len = 0; } this.emit('end', { ...this.done }); }
    }
    after(dt) { for (const r of this.run) r.v = 0; }

    move(r, dt) {
      r.fast -= dt; r.slow -= dt; r.wet -= dt; r.safe -= dt; r.bump -= dt; r.px = r.x; r.pz = r.z;
      const d = wrap(r.want - r.a); r.a = wrap(r.a + clamp(d, -C.turn * dt, C.turn * dt));
      const top = C.speed * (r.j || this.o.auto ? r.F.v || 1 : 1) * (r.j ? this.L.foe : 1) * (r.fast > 0 ? C.fast : 1) * (r.slow > 0 ? C.slow : 1); r.v += (top - r.v) * Math.min(1, dt * 7);
      r.x += Math.cos(r.a) * r.v * dt; r.z += Math.sin(r.a) * r.v * dt;
      // 牆：貼著滑過去，不會死
      const e = sdf(this.v, r.x, r.z) + 0.45; if (e > 0) { const h = 0.05, gx = sdf(this.v, r.x + h, r.z) - sdf(this.v, r.x - h, r.z), gz = sdf(this.v, r.x, r.z + h) - sdf(this.v, r.x, r.z - h), l = Math.hypot(gx, gz) || 1; r.x -= (gx / l) * e; r.z -= (gz / l) * e; r.wall = 0.15; } else r.wall = Math.max(0, (r.wall || 0) - dt);
      const home = this.own[at(r.x, r.z)] === r.id;
      if (home) { if (r.trail.length) this.close(r); r.home = true; return; }
      if (r.home || !r.trail.length) { r.trail = [{ x: r.px, z: r.pz, s: 0 }]; r.len = 0; r.home = false; r.touch = {}; this.emit('leave', { r }); }
      const l = r.trail[r.trail.length - 1], q = Math.hypot(r.x - l.x, r.z - l.z); r.len = l.s + q; if (q > 0.32) r.trail.push({ x: r.x, z: r.z, s: r.len });
    }
    // 有沒有人踩到誰的鞭炮
    cross() {
      for (const a of this.run) { if (a.out > 0 || a.trail.length < 2) continue; const T = a.trail;
        for (const b of this.run) { if (b.out > 0) continue; const self = a === b, end = self ? a.len - C.selfSafe : a.len; let on = false, s = 0; for (let i = 0; i < T.length - 1; i++) { if (T[i].s > end) break; if (Math.abs(T[i].x - b.x) > 1.6 || Math.abs(T[i].z - b.z) > 1.6) continue; const [d, t] = segD(b, T[i], T[i + 1]); if (d < C.hit && T[i].s < end) { on = true; s = Math.max(s, T[i].s + (T[i + 1].s - T[i].s) * t); } }
          if (on && !a.touch[b.id] && !(self && a.len < 4)) { if (!this.dry(a)) this.emit('damp', { r: a, by: b, x: b.x, z: b.z }); else if (!a.fire || s > a.fire.s + 0.3) { const first = !a.fire; a.fire = { s, back: a.fire ? a.fire.back : s, by: b, t: 0, s0: s }; if (first) this.emit('light', { r: a, by: b, x: b.x, z: b.z }); } } a.touch[b.id] = on; } }
    }
    burn(r, dt) { const f = r.fire; f.t += dt; const v = C.speed * this.L.fuse * (r.fast > 0 ? 1.15 : 1); f.s += v * dt; f.back = Math.max(0, f.back - v * dt); if (!r.trail.length) { r.fire = null; return; } if (f.s >= r.len - 0.25) this.boom(r, f.by); }
    pos(r, s) { const T = r.trail; if (!T.length) return { x: r.x, z: r.z }; for (let i = 1; i < T.length; i++) if (T[i].s >= s) { const a = T[i - 1], b = T[i], u = (s - a.s) / (b.s - a.s || 1); return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }; } return { x: r.x, z: r.z }; }

    close(r) {
      const T = r.trail, hot = r.fire, len = r.len; T.push({ x: r.x, z: r.z, s: len }); r.trail = []; r.len = 0; r.fire = null; r.touch = {}; if (len < 0.8) return;
      const g = [], o = this.own, b = C.brush, set = (i) => { if (o[i] !== r.id && o[i] !== 255) { g.push(i, o[i]); o[i] = r.id; } };
      for (const p of T) for (let z = ix(p.z - b); z <= ix(p.z + b); z++) for (let x = ix(p.x - b); x <= ix(p.x + b); x++) { const i = z * N + x; if (Math.hypot(cx(i) - p.x, cz(i) - p.z) < b) set(i); }
      // 從場外往裡灌水，灌不到的就是圈住的
      const m = this.mark, q = this.q; m.fill(0); let h = 0, e = 0; for (let i = 0; i < N; i++) for (const k of [i, (N - 1) * N + i, i * N, i * N + N - 1]) if (!m[k]) { m[k] = 1; q[e++] = k; }
      while (h < e) { const i = q[h++], x = i % N; for (const k of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (k >= 0 && k < N * N && !m[k] && o[k] !== r.id) { m[k] = 1; q[e++] = k; } }
      for (let i = 0; i < N * N; i++) if (!m[i]) set(i);
      const cells = [], from = {}; for (let i = 0; i < g.length; i += 2) { cells.push(g[i]); if (g[i + 1]) from[g[i + 1]] = (from[g[i + 1]] || 0) + 1; }
      const t0 = this.tables[r.id]; this.count(); r.loops++; this.emit('paint', { r, cells, x: r.x, z: r.z, v: 30 }); this.emit('close', { r, x: r.x, z: r.z, trail: T, len, gain: this.tables[r.id] - t0, hot: !!hot, from, cells: cells.length }); if (!r.j) this.shy = false;
      this.wipe(r); this.take(r);
    }
    wipe(by) { for (const k of this.run) if (k !== by && k.out <= 0 && !this.n[k.id]) this.boom(k, by, true); }
    boom(r, by, gone) {
      const x = r.x, z = r.z, mine = [], good = by && by !== r && by.out <= 0; r.fire = null; r.trail = []; r.len = 0; r.out = C.down; r.falls++; r.home = true; r.touch = {}; r.fast = r.wet = r.slow = 0;
      for (let i = 0; i < N * N; i++) if (this.own[i] === r.id) mine.push(i); const all = gone || mine.length * 0.5 < C.small; const by0 = good ? by : null;
      // 離爆炸近的一半：點火的人接收。剩下的留著，剩太少就全部散掉
      mine.sort((a, b) => Math.hypot(cx(a) - x, cz(a) - z) - Math.hypot(cx(b) - x, cz(b) - z)); const cut = all ? mine.length : mine.length >> 1, lost = mine.slice(0, cut); for (const i of lost) this.own[i] = by0 ? by0.id : 0;
      const t0 = this.tables[r.id], tb = by0 ? this.tables[by0.id] : 0; this.count(); if (good) { by.kills++; by.fast = Math.max(by.fast, 2.5); } this.emit('boom', { r, by, x, z, all, gone, lost: t0 - this.tables[r.id], gain: by0 ? this.tables[by0.id] - tb : 0 }); if (lost.length) this.emit('paint', { r: by0, cells: lost, x, z, v: 26 });
      for (const k of this.run) if (k !== r && k.out <= 0 && k.trail.length > 1 && !k.fire && this.dry(k)) { let s = -1; for (const p of k.trail) if (Math.hypot(p.x - x, p.z - z) < C.chain) s = p.s; if (s >= 0 && k.len > 3) { k.fire = { s, back: s, by: good && by !== k ? by : r, t: 0, s0: s }; this.emit('light', { r: k, by: k.fire.by, x, z, chain: true }); } }
      if (by0) this.take(by0);
    }
    back(r) {
      r.out = 0; let b = null, bd = 1e9; if (this.n[r.id] >= 20) { let sx = 0, sz = 0, n = 0; for (let i = 0; i < N * N; i++) if (this.own[i] === r.id) { sx += cx(i); sz += cz(i); n++; } sx /= n; sz /= n; for (let i = 0; i < N * N; i += 1) if (this.own[i] === r.id) { let w = 0; for (const [a, d] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (this.own[i + a + d * N] !== r.id) w += 6; const d = Math.hypot(cx(i) - sx, cz(i) - sz) + w; if (d < bd) { bd = d; b = [cx(i), cz(i)]; } } }
      else { bd = -1e9; for (let k = 0; k < 160; k++) { const x = (this.rnd() * 2 - 1) * this.v.hx, z = (this.rnd() * 2 - 1) * this.v.hz; if (sdf(this.v, x, z) > -C.start - 0.6) continue; let s = 0; for (const o of this.run) if (o !== r && o.out <= 0) s -= 26 / (3 + Math.hypot(o.x - x, o.z - z)); for (let a = 0; a < 8; a++) if (this.own[at(x + Math.cos(a) * 4, z + Math.sin(a) * 4)]) s -= 1; if (s > bd) { bd = s; b = [x, z]; } } b = b || [0, 0]; }
      [r.x, r.z] = b; r.px = r.x; r.pz = r.z; r.v = 0; r.safe = 1.5; r.home = true; r.a = r.want = Math.atan2(-r.z, -r.x + 0.01); r.ai = { m: 'home', t: 0.8 + this.rnd(), tick: 0 }; if (this.n[r.id] < 20) { this.plot(r, r.x, r.z, C.start - 0.5); this.count(); for (const k of this.run) if (k !== r) this.wipe(r); } this.emit('back', { r });
    }
    bumps() { const R = this.run; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j]; if (a.out > 0 || b.out > 0) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < 1.5 && d > 0.001) { const p = (1.5 - d) / 2 / d; a.x -= dx * p; a.z -= dz * p; b.x += dx * p; b.z += dz * p; if (a.bump <= 0) { a.bump = b.bump = 0.7; a.v *= 0.3; b.v *= 0.3; if (b.j) b.want = Math.atan2(dz, dx) + this.rnd() - 0.5; if (a.j) a.want = Math.atan2(-dz, -dx) + this.rnd() - 0.5; this.emit('bump', { a, b, x: a.x + dx / 2, z: a.z + dz / 2 }); } } } }

    // 街上圈得到的東西
    stuff(dt) {
      if (this.o.noItems) return; this.itemT -= dt; if (this.itemT <= 0 && this.items.length < C.itemMax) { this.itemT = C.itemEvery; const have = this.items.map((e) => e.k), L = G.ITEMS.filter((k) => !have.includes(k) && !(k === 'water' && this.v.rain)), k = this.items.length || this.t > 9 ? L[(this.rnd() * L.length) | 0] : 'truck'; for (let i = 0; i < 60; i++) { const x = (this.rnd() * 2 - 1) * this.v.hx, z = (this.rnd() * 2 - 1) * this.v.hz; if (sdf(this.v, x, z) > -4.2 || this.own[at(x, z)] || this.own[at(x + 1.5, z)] || this.own[at(x - 1.5, z)]) continue; if (this.run.some((r) => Math.hypot(r.x - x, r.z - z) < 5) || this.items.some((r) => Math.hypot(r.x - x, r.z - z) < 9)) continue; const e = { k, x, z, id: ++this.sirens }; this.items.push(e); this.emit('item', { e }); break; } }
    }
    take(r) { for (const e of this.items.slice()) if (this.own[at(e.x, e.z)] === r.id && !e.off) { e.off = true; this.items.splice(this.items.indexOf(e), 1); this.emit('take', { r, e }); if (e.k === 'truck') r.fast = C.fastT; else if (e.k === 'water') r.wet = C.wetT; else if (e.k === 'ice') { for (const k of this.run) if (k !== r) k.slow = C.slowT; } else { const g = this.plot(r, e.x, e.z, C.bus); this.count(); this.wipe(r); if (g.length) this.take(r); } } }

    // ── 對手怎麼想
    near(r, x, z, max = 26) { let best = null, bd = max; for (let k = 0; k < 20; k++) { const a = (k / 20) * TAU, dx = Math.cos(a), dz = Math.sin(a); for (let d = 0.6; d < bd; d += 0.6) if (this.own[at(x + dx * d, z + dz * d)] === r.id) { bd = d; best = { x: x + dx * (d + 0.7), z: z + dz * (d + 0.7), d }; break; } } return best; }
    threat(r) { let m = 1e9; for (const o of this.run) { if (o === r || o.out > 0) continue; for (let i = 0; i < r.trail.length; i += 5) { const d = Math.hypot(r.trail[i].x - o.x, r.trail[i].z - o.z); if (d < m) m = d; } const d = Math.hypot(r.x - o.x, r.z - o.z); if (d < m) m = d; } return m; }
    prey(r, range) { let b = null, bd = range; for (const o of this.run) { if (o === r || o.out > 0 || o.fire || o.trail.length < 6 || !this.dry(o)) continue; if (!o.j && !this.o.auto && this.shy) continue; for (let i = 0; i < o.trail.length; i += 3) { const p = o.trail[i], d = Math.hypot(p.x - r.x, p.z - r.z); if (d < bd) { bd = d; b = { o, x: p.x, z: p.z, d }; } } } return b; }
    // 對手地太大就會懶（吃太飽），才不會有一家滾雪球到追不上
    lazy(r) { if (!r.j) return 1; const fair = this.slots.length / this.run.length, q = this.tables[r.id] / fair; return clamp(1.12 - (q - 0.55) * this.L.full, 0.42, 1.12); }
    think(r, dt) {
      const A = r.ai, F = r.j ? r.F : { far: 10, wide: 8, bite: this.o.auto.bite, care: this.o.auto.care, v: 1 }, L = r.j ? this.L : { mean: 1, react: this.o.auto.react, greed: this.o.auto.greed || 1 }; A.t -= dt; A.tick -= dt; if (A.tick > 0) { this.steer(r); return; } A.tick = L.react * (0.7 + this.rnd() * 0.6);
      const go = (x, z) => { A.x = x; A.z = z; }, h = r.home ? null : this.near(r, r.x, r.z), hd = h ? h.d : 0;
      if (r.fire && h) { A.m = 'flee'; go(h.x, h.z); this.steer(r); return; } if (A.m === 'flee' && r.home) { A.m = 'home'; A.t = 0.4; }
      if (!r.home) {
        const th = this.threat(r), care = F.care * (this.rain || r.wet > 0 ? 0 : 1); if (A.m !== 'back' && (th < hd * 0.75 * care + 1.2 * care || r.len > A.max || (this.left < 7 && !this.o.free && hd > this.left * 4))) A.m = 'back';
        if (A.m === 'back') { if (h) go(h.x, h.z); }
        else if (A.m === 'hunt') { const p = this.prey(r, 9 * F.bite * L.mean + 3); if (p && r.len < A.max) go(p.x, p.z); else A.m = 'back'; }
        else if (A.m === 'loop') { const w = A.way[0]; if (w && Math.hypot(w.x - r.x, w.z - r.z) < 1.6) { A.way.shift(); } if (A.way.length) go(A.way[0].x, A.way[0].z); else A.m = 'back'; if (F.bite * L.mean > 0.8 && this.rnd() < 0.3) { const p = this.prey(r, 5 * F.bite * L.mean); if (p && p.d < 9) A.m = 'hunt'; } }
        else { A.m = 'back'; if (h) go(h.x, h.z); }
        this.steer(r); return;
      }
      if (A.m === 'back') { A.m = 'home'; A.t = (0.15 + this.rnd() * 0.7) / L.greed / this.lazy(r) ** 3; }
      const p = this.rnd() < 0.55 * F.bite * L.mean ? this.prey(r, 7.5 * F.bite * L.mean + 2) : null; if (p) { A.m = 'hunt'; A.max = 16 + 8 * F.bite; go(p.x, p.z); this.steer(r); return; } if (A.m === 'hunt') A.m = 'home';
      if (A.m === 'loop') { if (A.t < -5) A.m = 'home'; else { const w = A.way[0]; if (w && Math.hypot(w.x - r.x, w.z - r.z) < 1.6) A.way.shift(); if (A.way.length) go(A.way[0].x, A.way[0].z); else { A.m = 'home'; A.t = 0.2; } } this.steer(r); return; }
      if (A.t <= 0) this.plan(r, F, L); else if (A.x == null || Math.hypot(A.x - r.x, A.z - r.z) < 1.5) { for (let i = 0; i < 12; i++) { const a = this.rnd() * TAU, d = 2 + this.rnd() * 5, x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d; if (this.own[at(x, z)] === r.id) { go(x, z); break; } } } this.steer(r);
    }
    // 選一塊好的地：試幾個方向，哪邊空地多、東西多、別人少就去哪
    plan(r, F, L) {
      const A = r.ai; let best = null, bs = -1e9; const lead = this.rank()[0].id, wet = (this.rain || r.wet > 0 ? 1.7 : 1) * this.lazy(r);
      for (let k = 0; k < 14; k++) { const a = this.rnd() * TAU, dx = Math.cos(a), dz = Math.sin(a); let d = 0; while (d < 40 && this.own[at(r.x + dx * d, r.z + dz * d)] === r.id) d += 0.6; const ex = r.x + dx * d, ez = r.z + dz * d; if (sdf(this.v, ex, ez) > -1.5) continue; const far = F.far * L.greed * wet * (0.6 + this.rnd() * 0.7), wide = F.wide * L.greed * (0.6 + this.rnd() * 0.7) * (this.rnd() < 0.5 ? -1 : 1), nx = -dz, nz = dx, P = (u, v) => ({ x: ex + dx * u + nx * v, z: ez + dz * u + nz * v });
        let s = 0; for (let u = 1; u < far; u += 2) for (let v = 0; Math.abs(v) < Math.abs(wide); v += Math.sign(wide) * 2) { const p = P(u, v), o = this.own[at(p.x, p.z)]; s += o === 255 || o === r.id ? 0 : o ? (o === lead ? 1.6 : 1.15) : 1; } for (const e of this.items) { const ux = (e.x - ex) * dx + (e.z - ez) * dz, vx = ((e.x - ex) * nx + (e.z - ez) * nz) * Math.sign(wide); if (ux > 0 && ux < far && vx > 0 && vx < Math.abs(wide)) s += 9; } for (const o of this.run) if (o !== r && o.out <= 0) s -= (16 * F.care) / (2 + Math.hypot(o.x - P(far / 2, wide / 2).x, o.z - P(far / 2, wide / 2).z)); s -= d * 0.25; if (this.left < 14 && !this.o.free) s -= far; if (s > bs) { bs = s; best = [P(-0.5, 0), P(far, 0), P(far, wide), P(far * 0.35, wide)]; A.max = (far * 2 + Math.abs(wide)) * 1.35 + 3; } }
      if (best) { for (const p of best) { const e = sdf(this.v, p.x, p.z) + 1; if (e > 0) { const l = Math.hypot(p.x, p.z) || 1; p.x -= (p.x / l) * e * 1.2; p.z -= (p.z / l) * e * 1.2; } } A.way = best; A.m = 'loop'; A.t = 0; A.x = best[0].x; A.z = best[0].z; } else A.t = 0.4;
    }
    steer(r) {
      const A = r.ai; if (A.x == null) return; let a = Math.atan2(A.z - r.z, A.x - r.x); if (r.trail.length > 12) { const free = (q) => { for (const d of [1, 2, 3]) { const p = { x: r.x + Math.cos(q) * d, z: r.z + Math.sin(q) * d }; for (let i = 0; i < r.trail.length - 1; i += 1) { const s = r.trail[i]; if (s.s > r.len - C.selfSafe) break; if (Math.abs(s.x - p.x) < 1 && Math.abs(s.z - p.z) < 1 && Math.hypot(s.x - p.x, s.z - p.z) < 0.95) return false; } } return true; }; if (!free(a)) for (const o of [0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2]) if (free(a + o)) { a += o; break; } }
      r.want = a;
    }
  }
  G.Sim = Sim; G.wrap = wrap; G.clamp = clamp;
})();
