// 規則。不碰畫面，可以單獨用 node 跑。
// 手指位置用「半個畫面高 = 1」的座標：x 往右、y 往上，中心是 0。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {}), C = G.CFG, K = G.KINDS;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (t) => t * t * (3 - 2 * t);
  const inGap = (s) => G.STAGES.some((q) => q.id !== 'dock' && s > q.s + 53 && s < q.s + 66); // 橫的那條路

  // ── 蓋一條街：房子和屋頂上的東西
  G.challengeSimVersion = 'street-1';
  G.town = function (seed, challengeSeed = null) {
    const stages = challengeSeed == null ? G.STAGES : G.challengeStages(challengeSeed);
    const R = G.rng(seed), rr = (a, b) => a + (b - a) * R(), lots = [[], []], props = []; let id = 0; const ST = C.street;
    const zone = (s) => G.ZONES.find((z) => s < z.e) || G.ZONES[2];
    const put = (k, side, x, s, y, o = {}) => { const p = { id: id++, k, side, x, s, s0: s, y: y + K[k].h / 2, base: y, r: K[k].r, yaw: rr(-0.15, 0.15), tint: R(), st: 0, ...o }; props.push(p); return p; };
    for (let side = 0; side < 2; side++) {
      const sg = side ? 1 : -1; let s = -70, i = 0;
      while (s < 694) {
        const z = zone(s), harbor = z === G.ZONES[2]; let w = harbor ? rr(10, 15) : rr(6.4, 9.6); const h = harbor ? rr(7.5, 10.5) : rr(8.4, 13.2), g = G.STAGES.find((q) => q.id !== 'dock' && s + w > q.s + 50 && s < q.s + 66);
        if (g) { w = g.s + 53 - s; if (w < 3) { s = g.s + 66; continue; } }
        lots[side].push({ side, i, s0: s, s1: Math.min(698, s + w), h, z: G.ZONES.indexOf(z), style: Math.floor(R() * 6), seed: R() }); s = g ? g.s + 66 : s + w; i++; }
      for (const L of lots[side]) {
        const z = G.ZONES[L.z], w = L.s1 - L.s0, mid = (L.s0 + L.s1) / 2; if (mid < 0 || w < 4.6) continue;
        const keys = Object.keys(z.mix), tot = keys.reduce((a, k) => a + z.mix[k], 0), pick = () => { let v = R() * tot; for (const k of keys) if ((v -= z.mix[k]) < 0) return k; return keys[0]; };
        for (const f of w > 9 ? [-0.25, 0.25] : [0]) for (const near of [1, 0]) { if (R() > (near ? 0.6 : 0.5)) continue; put(pick(), side, sg * (near ? rr(ST + 2.4, ST + 3.4) : rr(ST + 7.4, ST + 8.6)), mid + f * w, L.h); }
        if (L.z < 2 ? R() < 0.55 : R() < 0.2) put('sign', side, sg * (ST - 0.75), mid + rr(-1.5, 1.5), L.h - 5.2 + rr(-0.8, 1.2));
      }
    }
    // 橫過大街的燈籠串，掛在路口後面才不會擋住立牌
    for (const q of G.STAGES) if (q.s < 450) for (let i = 0, n = 9; i < n; i++) { const u = (i / (n - 1)) * 2 - 1; put('lantern', 2, u * (ST - 1.6), q.s + 63, 8.75 - (1 - u * u) * 1.6, { yaw: 0 }); }
    // 路口裡的大東西
    const T = R; // 每個路口的東西位置固定，只有房子會變
    stages.forEach((q, n) => {
      const add = (k, x, s, o) => put(k, 3, x, q.s + s, 0, { n, x0: x, sq: 0, lean: 0, yaw: 0, ...o }), D = C.shed;
      // 兩邊的鐵皮屋，水塔和手搖飲大杯站在屋頂上；小貨車停在馬路上。這些貓掌構得到
      q.roof.forEach((k, i) => { const sg = i ? 1 : -1; add('shed', sg * (ST + D.x) / 2, (D.s0 + D.s1) / 2, { sg, visual:(n+i)%2===0&&k&&['tower','blue','big'].includes(k)?'shedOpen':null, tint: (n * 0.27 + i * 0.4) % 1 }); if (k) { const p = add(k, sg * 6.4, 14.6, { ammo: true, yaw: (T() - 0.5) * 0.5, tint: T() }); p.base = D.h; p.y = D.h + K[k].h / 2; } });
      (q.road || []).forEach(([x, s], i) => add('truck', x, s, { ammo: true, yaw: 0.35 - (x > 0 ? 0.7 : 0), tint: (i * 0.5 + n * 0.3) % 1 }));
      for (const k of ['gas', 'box', 'cuke', 'pin', 'van', 'winch']) (q[k] || []).forEach(([x, s], i) => add(k, x, s, { goal: k === 'pin' || k === 'van' || k === 'winch', yaw: k === 'pin' ? (T() - 0.5) * 0.2 : k === 'box' ? 0 : (T() - 0.5) * 0.6, tint: k === 'pin' ? ((i * 0.34) % 1) + 0.01 : T() }));
      for (let i = 0; i < 13; i++) add('pearl', 0, 0, { spare: 1, st: 2 });
      if (q.id !== 'dock') for (const sg of [-1, 1]) add('arm', sg * (ST - 0.4), 52, { base: 0, y: 0, sg });
    });
    props.sort((a, b) => a.s0 - b.s0);
    const map = [0, 1].map((sd) => { const a = []; for (let m = -70; m < 720; m++) a.push(inGap(m + 0.5) ? null : lots[sd].find((q) => m + 0.5 >= q.s0 && m + 0.5 < q.s1) || null); return a; });
    return { lots, props, map, seed, stages };
  };

  // 鏡頭：z 是 0（散步）到 1（路口）
  G.camAt = (cat, aspect, q) => { const c = aspect < 0.9 ? G.CAMS.port : G.CAMS.land, z = ss(clamp(cat.zoom, 0, 1)), a = c.walk, b = c.aim, o = q || {}; o.x = cat.x * 0.35; o.y = mix(a.up, b.up, z); o.s = cat.s - mix(a.back, b.back, z); o.pitch = mix(a.pitch, b.pitch, z); o.fov = mix(a.fov, b.fov, z); if (aspect < 0.44) o.fov = 2 * Math.atan(Math.tan((o.fov * Math.PI) / 360) * Math.min(1.12, 0.462 / aspect)) * 57.29578; o.sp = Math.sin(o.pitch); o.cp = Math.cos(o.pitch); o.T = Math.tan((o.fov * Math.PI) / 360); o.a = aspect; o.sink = c.sink * z; o.size = mix(1, c.size, z); return o; };

  G.Sim = class {
    constructor(level = 'normal', from = 0, seed = 1, aspect = 390 / 844, challengeSeed = null) {
      this.challenge = challengeSeed != null; this.level = this.challenge ? 'normal' : level; this.lv = this.challenge ? { ...G.LEVELS.normal, lives: 5 } : G.LEVELS[level]; this.R = G.rng(seed * 7919 + 13); this.town = G.town(seed, challengeSeed); this.stages = this.town.stages; this.props = this.town.props; this.aspect = aspect; for (const p of this.props) p.o = { x: p.x, y: p.y, s: p.s, st: p.st, yaw: p.yaw };
      this.t = 0; this.mt = 0; this.x = 0; this.v = 0; this.y = 0; this.zoom = 1; this.ev = []; this.bodies = []; this.bill = {}; this.cost = 0; this.lives = this.lv.lives; this.fish = []; this.fails = 0; this.tries = 0; this.best = 0; this.hold = null; this.grab = null; this.acts = []; this.lo = 0; this.shots = 0; this.uses = {};
      this.paws = [0, 1].map((i) => ({ i, dn: false, on: false, g: [0, 0], o: [0, 0], tr: [], w: [i ? 6 : -6, 1, 0], k: 0, end: 0, read: null, rk: 0, turn: 0, len: 0 }));
      this.enter(from); this.cam = G.camAt(this, aspect); while (this.lo < this.props.length && this.props[this.lo].s0 < this.s - 30) this.lo++;
    }
    say(type, o = {}) { this.ev.push({ type, ...o }); } take() { const e = this.ev; this.ev = []; return e; }
    set(m) { this.mode = m; this.mt = 0; }
    lot(x, s) { const i = Math.floor(s + 70), a = this.town.map[x > 0 ? 1 : 0]; return i >= 0 && i < a.length && s < 698 ? a[i] : null; }
    H(x, s) { const a = Math.abs(x), D = C.shed; if (s > 742) return -1.5; if (a > D.x && a < C.street && s > this.q.s + D.s0 && s < this.q.s + D.s1 && !this.crushed) return D.h; if (a < C.street || a > C.row + 13) return 0; const L = this.lot(x, s); return !L ? 0 : a > C.row ? L.h * 0.72 : L.h; }
    get free() { return this.mode === 'aim' && !this.hold; }
    can(m) { return this.challenge || G.MOVES.indexOf(m) <= this.n; } // 還沒教的打法先不開
    get progress() { return clamp(this.s / G.LENGTH, 0, 1); }

    // ── 一個路口
    enter(n) { this.n = n; this.q = this.stages[n]; this.s = this.q.s; this.v = 0; this.fails = 0; this.reset(true); }
    reset(first) {
      this.items = this.props.filter((p) => p.n === this.n); this.bodies = this.bodies.filter((b) => b.n !== this.n && b.st === 1);
      for (const p of this.items) Object.assign(p, p.o, { q: null, sq: 0, lean: 0, w: null, down: false, fuse: 0, life: 0, hitT: 0, held: 0, air: null, shot: 0 });
      // 給的掌數不會比能打的東西多，所以永遠有東西可以打
      this.paw = Math.max(1, Math.min(this.items.filter((p) => p.ammo).length, this.q.paws + this.lv.paws + (!this.challenge && this.fails >= 3 && this.level !== 'hard' ? 1 : 0))); this.paw0 = this.paw; this.goals = this.items.filter((p) => p.goal).length; this.left = this.goals; this.chain = 0; this.idle = 0; this.open = 0; this.hold = null; this.grab = null; this.acts = []; this.seenBad = false; this.crushed = false; this.lastT = this.t; this.set('aim'); this.say('stage', { n: this.n, first });
      for (const w of this.paws) { w.on = false; w.end = 0; w.tr.length = 0; w.slam = null; w.read = null; }
    }

    // 世界 → 畫面，畫面 → 某個高度的平面
    proj(x, y, s, o = [0, 0, 0]) { const c = this.cam, dy = y - c.y, ds = s - c.s, d = ds * c.cp - dy * c.sp; o[0] = (x - c.x) / (d * c.T); o[1] = (ds * c.sp + dy * c.cp) / (d * c.T); o[2] = d; return o; }
    ground(x, y, h, o = [0, 0]) { const c = this.cam, u = y * c.T, dy = -c.sp + u * c.cp, ds = c.cp + u * c.sp, t = dy < -0.02 ? (h - c.y) / dy : 300; o[0] = c.x + x * c.T * t; o[1] = c.s + ds * t; return o; }

    // ── 手指。四種手勢：劃過去＝揮；按住不動再放＝重踩；從東西上往下拉再放＝抓起來丟；畫圈＝甩尾巴
    down(i, x, y) { const p = this.paws[i]; p.dn = true; p.g = [x, y]; p.sy = y; p.moved = 0; p.far = 0; p.slam = null; this.fresh(p); if (this.mode === 'fail' && this.mt > 0.25) this.mt = 9; }
    // 一筆的開頭：記住從哪裡開始、是不是按在東西上
    fresh(p) { const [x, y] = p.g; p.o = [x, y]; p.tr = [[this.t, x, y]]; p.len = 0; p.disp = 0; p.t0 = this.t; p.used = 0; p.turn = 0; p.hd = null; p.hp = [x, y]; p.box = [x, y, x, y]; p.read = null; p.rk = 0; p.near = null; p.kc = 0; p.slid = false; p.on0 = this.mode === 'aim' ? this.under(x, y) : null; p.on1 = p.on0 && this.under(x, y, 0.62) === p.on0; }
    // 手指底下是哪一個可以打的東西
    under(x, y, f = 1.05) { const q = [0, 0, 0]; let best = null, bd = 1; for (const e of this.items) { if (!e.ammo || e.st !== 0 || e.held) continue; this.proj(e.x, e.y, e.s, q); const z = q[2] * this.cam.T, d = Math.hypot((q[0] - x) / ((e.r * f) / z + 0.02), (q[1] - y) / ((K[e.k].h * 0.5 * f) / z + 0.02)); if (d < bd) { bd = d; best = e; } } return best; }
    span(p, d, x, y) { p.len += d; p.disp = Math.max(p.disp, Math.hypot(x - p.o[0], y - p.o[1])); const b = p.box; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
    move(i, x, y) {
      const p = this.paws[i]; if (!p.dn) return; const a = p.g, d = Math.hypot(x - a[0], y - a[1]); p.moved += d; p.g = [x, y]; p.tr.push([this.t, x, y]); if (p.tr.length > 60) p.tr.shift();
      if (this.mode === 'ready') { if (y - p.sy > 0.16) this.leap(); return; }
      const own = this.grab && this.grab.p === p; if (own) { this.span(p, d, x, y); if (this.circle(p)) return; this.pull(); if (p.kc > 0.5) { p.read = 'tail'; p.rk = p.kc; } return; }
      if (p.slam && !this.leave(p)) return this.spot(p);
      if (p.used) { if (this.t - p.used < 0.6) return; this.fresh(p); return; } // 一劃只算一掌
      this.span(p, d, x, y);
      if (this.hold || this.mode !== 'aim' || this.paw <= 0) return; if (p.slam) return; if (this.circle(p)) return; if (p.on0 && p.disp < 0.045) return; this.touch(p, a, p.g);
    }
    // 按在水塔上按到變成重踩了，才往下拉或是快快劃走：還是當作抓起來、揮出去
    leave(p) {
      const e = p.on0; if (!e || p.slid || e.st !== 0 || e.held || this.mode !== 'aim') return false; const dx = p.g[0] - p.o[0], dy = p.g[1] - p.o[1], l = Math.hypot(dx, dy); if (l < 0.05) return false;
      if (dy < 0 && -dy > Math.abs(dx) * 0.75 && this.can('toss')) { p.slam = null; this.take1(e, p, true); return true; }
      const tr = p.tr, n = tr[tr.length - 1]; let k = tr.length - 1; while (k > 0 && n[0] - tr[k - 1][0] < 0.07) k--; const o = tr[Math.max(0, Math.min(k, tr.length - 2))]; if (Math.hypot(n[1] - o[1], n[2] - o[2]) / Math.max(0.012, n[0] - o[0]) > C.swipe * 1.9 && l > 0.08) { p.slam = null; p.len = Math.max(p.len, 0.2); return true; }
      if (l > 0.12) p.slid = true; return false;
    }
    up(i) {
      const p = this.paws[i]; if (!p.dn) return; p.dn = false; const g = this.grab;
      if (g && g.p === p) { this.grab = null; g.e.held = 0; if (g.ok && this.mode === 'aim') this.toss(g.e, g.tx, g.ts, p); else { Object.assign(g.e, g.home); g.e.sq = 0.5; this.say('putback', { e: g.e }); } }
      else if (p.slam) { const m = p.slam; p.slam = null; if (this.mode === 'aim' && this.paw > 0) this.slam(m.x, m.s, m.R, p); }
      else if (p.read === 'slam' && p.disp < 0.05 && this.t - p.t0 > 0.2 && this.mode === 'aim' && this.paw > 0) { p.slam = {}; this.spot(p); const m = p.slam; p.slam = null; this.slam(m.x, m.s, C.slam[0], p); } // 按得差一點點也算
      else if (p.near && !p.used && !this.hold && this.mode === 'aim' && this.paw > 0 && p.len > 0.09 && p.disp > 0.09 && p.kc < 0.45) this.touch(p, p.g, p.g, true);
      else if (this.free && p.disp < 0.035 && this.t - p.t0 < 0.45 && !p.used) this.say('tap', { x: p.g[0], y: p.g[1], e: p.on0 }); p.read = null; p.rk = 0;
    }
    // 手指被系統收走，或是暫停：什麼都不做
    cancel(i) { const p = this.paws[i], g = this.grab; p.dn = false; p.slam = null; p.read = null; if (g && g.p === p) { this.grab = null; g.e.held = 0; Object.assign(g.e, g.home); } }
    // 畫圈：一路往同一邊轉，轉滿一圈就算。來回亂刷會一直回頭，不算
    circle(p) {
      if (!this.can('tail')) return false; const [x, y] = p.g, dx = x - p.hp[0], dy = y - p.hp[1]; if (Math.hypot(dx, dy) < 0.024) return false; const a = Math.atan2(dy, dx); p.hp = [x, y];
      if (p.hd != null) { let d = a - p.hd; d -= Math.round(d / 6.28318) * 6.28318; if (Math.abs(d) > 1.9 || (d * p.turn < 0 && Math.abs(d) > 1.1)) p.turn = 0; else p.turn += d; } p.hd = a;
      const b = p.box, w = b[2] - b[0], h = b[3] - b[1], lo = Math.min(w, h), hi = Math.max(w, h), k = Math.abs(p.turn) / 4.9; p.kc = 0; if (lo < 0.075 || hi > lo * 3.2) { if (p.read === 'tail') p.read = null; return false; } p.kc = Math.min(1, k);
      if (k > 0.42) { p.read = 'tail'; p.rk = Math.min(1, k); } if (k >= 1) { const g = this.grab; if (g && g.p === p) { this.grab = null; g.e.held = 0; Object.assign(g.e, g.home); } p.used = this.t; p.read = null; this.tail(p.turn > 0 ? -1 : 1, p); return true; } return false;
    }
    // 最近這一段彎了幾度：畫圈的時候手會經過水塔，那不算揮
    bend(p, L = 0.26) { const T = p.tr; let j = T.length - 1, l = 0; while (j > 0 && l < L) { l += Math.hypot(T[j][1] - T[j - 1][1], T[j][2] - T[j - 1][2]); j--; } if (l < 0.1) return 0; const n = T.length - 1, cut = (from, dir) => { let k = from, m = 0; while (k + dir >= j && k + dir <= n && m < l * 0.34) { m += Math.hypot(T[k][1] - T[k + dir][1], T[k][2] - T[k + dir][2]); k += dir; } return Math.atan2((T[k][2] - T[from][2]) * dir, (T[k][1] - T[from][1]) * dir); }; let d = cut(n, -1) - cut(j, 1); d -= Math.round(d / 6.28318) * 6.28318; return Math.abs(d); }
    // 這一小段手指有沒有掃到東西
    touch(p, a, b, end) {
      const ax = b[0] - a[0], ay = b[1] - a[1], aa = ax * ax + ay * ay, q = [0, 0, 0]; let best = p.on0 && p.on0.st === 0 && !p.on0.held ? p.on0 : p.near, bu = best ? -1 : 2;
      if (!best) for (const e of this.items) { if (e.st !== 0 || e.held || e.k === 'arm' || e.k === 'shed') continue; this.proj(e.x, e.y, e.s, q); const z = q[2] * this.cam.T, rr = (e.r * 0.95) / z + 0.02, hh = (K[e.k].h * 0.5) / z + 0.02, u = aa > 1e-9 ? clamp(((q[0] - a[0]) * ax + (q[1] - a[1]) * ay) / aa, 0, 1) : 1, ex = (q[0] - a[0] - ax * u) / rr, ey = (q[1] - a[1] - ay * u) / hh; if (ex * ex + ey * ey > 1) continue; if (!e.ammo) { if (e.goal) p.far = 1; continue; } if (u < bu) { bu = u; best = e; } }
      if (!best) { if (p.far && p.len > 0.16 && this.t > (this.farT || 0)) { this.farT = this.t + 5; this.say('far'); } return; }
      const own = best === p.on0, T = this.can('tail'); p.near = best; if (own ? p.disp < 0.045 : p.len < 0.09) return; const pull = p.g[1] - p.o[1] < 0 && p.o[1] - p.g[1] > Math.abs(p.g[0] - p.o[0]) * 0.75;
      if (T && !end && !(own && pull) && (p.len < 0.14 || this.bend(p, 0.14) > (p.len < 0.27 ? 0.2 : 0.38) || (p.len >= 0.27 && this.bend(p) > 0.5) || p.kc > 0.3)) return;
      const tr = p.tr, now = tr[tr.length - 1]; let k = tr.length - 1; while (k > 0 && now[0] - tr[k - 1][0] < 0.07) k--; let o = tr[Math.max(0, Math.min(k, tr.length - 2))]; if (own && p.len < 0.12) o = [o[0], p.o[0], p.o[1]]; if (end) o = [p.tr[0][0], p.o[0], p.o[1]]; const dx = now[1] - o[1], dy = now[2] - o[2], dt = Math.max(0.012, now[0] - o[0]), len = Math.hypot(dx, dy); if (len < 0.02) return;
      if (dy < 0 && -dy > Math.abs(dx) * 0.75) { if (end) return; p.near = null; if (this.can('toss')) this.take1(best, p, own); else { p.used = this.t; this.say('down1'); } return; } // 往下：抓起來
      if (len / dt < C.swipe) return; p.near = null; p.read = 'swipe'; p.rk = 1;
      this.hold = { e: best, p, t: 0, from: [o[1], o[2]], max: C.hold * (best.k === 'big' || best.k === 'tea' ? 1.15 : 1) }; p.used = this.t; best.sq = 1; this.say('smack', { e: best, dir: this.aim(best, dx, dy), left: this.paw - 1 });
    }

    // ── 抓起來丟：往下拉多長就丟多遠，往左拉就往右丟，像彈弓
    take1(e, p, own) { if (this.grab) return; const a = own ? p.o : p.g; this.grab = { e, p, a: [a[0], a[1]], home: { x: e.x, y: e.y, s: e.s, yaw: e.yaw }, t: 0, u: 0, tx: e.x, ts: this.s + C.toss[0], ok: false }; e.held = 1; p.read = 'toss'; this.say('grab', { e }); this.pull(); }
    pull() { const g = this.grab, d = g.a[1] - g.p.g[1], dx = g.p.g[0] - g.a[0], u = clamp((d - 0.07) / 0.34, 0, 1); g.ok = d > 0.055; g.u = u; g.tx = clamp(g.home.x - dx * 42, -9.6, 9.6); g.ts = this.s + C.toss[0] + C.toss[1] * u; g.p.read = 'toss'; g.p.rk = g.ok ? 1 : 0.4; }
    toss(e, tx, ts, p) { const T = 0.82, y0 = e.y; e.held = 0; this.spend('toss'); this.launch(e, (tx - e.x) / T, (2.2 - y0) / T + (C.grav * T) / 2, (ts - e.s) / T); e.air = { x: tx, s: ts }; e.shot = 1; e.w = [-7, 1.5, -(tx - e.x) * 0.3]; this.count(e); if (p) { p.used = this.t; p.end = 0.2; p.fx = e.x; p.fs = e.s; p.fy = y0; p.ux = 0; p.us = 1; } this.say('toss', { e, x: tx, s: ts, T }); }
    // 砸下來
    crash(b) { const x = b.x, s = b.s; b.air = null; if (b.k === 'tea') { this.say('crash', { e: b, x, s, R: C.crash }); this.burst(b, 0, 1, true); this.area(x, s, 4.4, 'crash'); return; } this.say('crash', { e: b, x, s, R: C.crash }); this.end(b, 'break'); this.area(x, s, C.crash, 'crash'); }

    // ── 重踩：踩下去，旁邊站著的全部倒
    spot(p) { const o = this._s || (this._s = [0, 0]), m = p.slam; this.ground(p.g[0], p.g[1], 3, o); m.x = clamp(o[0], -10, 10); m.s = clamp(o[1], this.s + 12, this.s + C.near - 1); }
    slam(x, s, R, p) { this.spend('slam'); if (p) p.used = this.t; this.acts.push({ k: 'slam', t: 0, x, s, R, p: p || this.paws[x > 0 ? 1 : 0] }); this.say('drop', { x, s, R }); }
    // 一塊地方震一下
    area(x, s, R, by) {
      for (const q of this.items) { if (q.st !== 0 || q.k === 'arm' || q.k === 'shed' || q.held) continue; const dx = q.x - x, ds = q.s - s, d = Math.hypot(dx, ds) || 0.1; if (d > R + q.r * 0.3) { if (d < R * 2.2) q.sq = Math.max(q.sq, 0.4); continue; } if (q.ammo || q.k === 'box') { q.sq = 0.8; continue; } if (q.k === 'gas') { q.fuse = q.fuse || 0.1; continue; } if (q.k === 'cuke') { this.launch(q, (dx / d) * 14, 15, (ds / d) * 14); this.startle(q); continue; }
        const f = 9 + 11 * (1 - d / (R * 1.4)); this.count(q); this.launch(q, (dx / d) * f, 13 + this.R() * 4, (ds / d) * f); this.fell(q, by); }
      this.shed(x, s, 20, by === 'slam' ? 5 : 3);
    }

    // ── 甩尾巴：貓轉一圈，尾巴貼著地從一邊掃到另一邊。輕的掃走，重的掃不動
    tail(dir, p) { this.spend('tail'); this.acts.push({ k: 'tail', t: 0, dir, a: -dir * 0.95, r: C.near, on: true }); this.say('spin', { dir }); }
    spend(m) { this.paw--; this.shots++; this.uses[m] = (this.uses[m] || 0) + 1; this.chain = 0; this.idle = 0; this.lastT = this.t; }
    act(dt) {
      for (const a of this.acts) { a.t += dt;
        if (a.k === 'slam') { if (!a.hit && a.t >= 0.13) { a.hit = 1; this.say('slam', { x: a.x, s: a.s, R: a.R }); this.area(a.x, a.s, a.R, 'slam'); } if (a.t > 0.5) a.end = 1; }
        else { const u = clamp((a.t - 0.12) / C.tail, 0, 1), was = a.a; if (a.on) { a.a = a.dir * (-0.95 + 1.9 * (u * u * (3 - 2 * u)));
            for (const q of this.items) { if (q.st !== 0 || q.ammo || q.k === 'arm' || q.k === 'shed') continue; const dx = q.x - this.x, ds = q.s - this.s, an = Math.atan2(dx, ds), d = Math.hypot(dx, ds); if (ds < 8 || d > C.near || (an - was) * a.dir < 0 || (an - a.a) * a.dir > 0) continue; if (q.k === 'box' || q.k === 'winch' || q.k === 'gas') { a.on = false; q.sq = 0.7; this.say('clunk', { e: q }); break; } const tx = Math.cos(an) * a.dir, ts = -Math.sin(an) * a.dir; if (q.k === 'cuke') { this.launch(q, tx * 18, 14, 6); this.startle(q); a.on = false; break; } this.count(q); this.launch(q, tx * 25 + Math.sin(an) * 7, 9 + this.R() * 3, ts * 25 + Math.cos(an) * 9); this.say('swept', { e: q }); this.fell(q, 'tail'); } }
          if (a.t > C.tail + 0.34) a.end = 1; } }
      if (this.acts.some((a) => a.end)) this.acts = this.acts.filter((a) => !a.end);
    }
    // 手指在畫面上往哪邊劃，東西就沿著那條線飛
    aim(e, dx, dy) { const l = Math.hypot(dx, dy) || 1, q = this.proj(e.x, 3, e.s), A = this.ground(q[0], q[1], 3), y1 = q[1] + (dy / l) * 0.04, B = this.ground(q[0] + (dx / l) * 0.04, y1, 3), vx = B[0] - A[0], vs = B[1] - A[1], n = Math.hypot(vx, vs) || 1; return [vx / n, vs / n]; }
    release() {
      const h = this.hold, e = h.e, g = h.p.g; this.hold = null; let [ux, us] = this.aim(e, g[0] - h.from[0], g[1] - h.from[1]);
      // 差一點點的時候幫忙對準
      const lim = (this.lv.aim * Math.PI) / 180; if (lim && us > 0.2) { const a = Math.atan2(ux, us); let bd = 9; for (const q of this.items) if (q.goal && q.st === 0 && !q.down) { const d = Math.atan2(q.x - e.x, q.s - e.s) - a; if (Math.abs(d) < Math.abs(bd)) bd = d; } if (Math.abs(bd) < lim * 2) { const n = a + clamp(bd, -lim, lim); ux = Math.sin(n); us = Math.cos(n); } }
      this.shoot(e, ux, us, h.p);
    }
    shoot(e, ux, us, p) {
      const k = K[e.k];
      if (this.can('swipe')) this.spend('swipe'); const sp = C.speed * (e.k === 'gas' ? 0.95 : 1); this.launch(e, ux * sp, e.k === 'truck' ? 4 : 2, us * sp); e.shot = 1; this.count(e); if (p) { p.fy = 0; p.end = 0.22; p.fx = e.x; p.fs = e.s; p.ux = ux; p.us = us; } this.say('fly', { e, ux, us });
    }
    count(e) { const k = K[e.k]; if (k.cost && !e.paid) { e.paid = 1; const item = k.bill ?? k.n; this.bill[item] = (this.bill[item] || 0) + 1; this.cost += k.cost; } }
    launch(p, vx, vy, vs) { p.st = 1; p.vx = vx; p.vy = vy; p.vs = vs; p.life = 0; p.bn = 0; p.slow = 0; if (!p.q) p.q = [0, Math.sin(p.yaw / 2), 0, Math.cos(p.yaw / 2)]; const j = p.k === 'pin' ? 0.3 : 0.16; if (K[p.k].slide) p.w = [0, (this.R() < 0.5 ? -1 : 1) * 9, 0]; else p.w = [-vs * j * 0.7 + (this.R() - 0.5) * 2, (this.R() - 0.5) * 4, -vx * j * 0.7 + (this.R() - 0.5) * 2]; if (!this.bodies.includes(p)) this.bodies.push(p); }
    // 黃瓜：碰到就少一掌
    startle(p) { if (this.seenBad || this.mode !== 'aim') return; this.seenBad = true; this.paw = Math.max(0, this.paw - 1); this.say('startle', { p, left: this.paw }); this.y = 0.01; this.jt = 0; for (const w of this.paws) this.cancel(w.i); }
    // 一個目標倒了
    fell(e, by) { if (!e.goal || e.down) return; e.down = true; this.left--; this.chain++; this.best = Math.max(this.best, this.chain); this.say('down', { e, left: this.left, chain: this.chain, by }); if (e.k === 'winch') this.say('rope', { p: e, left: this.left }); if (this.left <= 0 && this.mode === 'fail') { this.lives++; this.fails--; this.tries--; this.mode = 'aim'; } if (this.left <= 0 && this.mode === 'aim') { for (const w of this.paws) this.cancel(w.i); this.set('clear'); this.fish[this.n] = clamp(3 - (this.paw0 - this.paw - (this.q.par || 1)), 1, 3); this.say('clear', { fish: this.fish[this.n], n: this.n, first: this.shots }); } }

    boom(e) {
      if (e.st === 2) return; e.st = 2; this.count(e); this.say('boom', { e });
      for (const q of this.items) { if (q === e || q.st === 2 || q.k === 'arm' || q.k === 'shed' || q.held || q.air || q.spare && q.st !== 1) continue; const dx = q.x - e.x, ds = q.s - e.s, d = Math.hypot(dx, ds) || 0.1; if (d > C.boom + q.r * 0.5) continue; const f = (q.k === 'box' ? 14 : 38) * (1 - d / (C.boom * 1.7)); if (q.k === 'gas') { q.fuse = q.fuse || 0.14; continue; } if (q.ammo && q.st === 0) { q.sq = 0.6; continue; } if (q.k === 'cuke' && q.st === 0) { this.launch(q, (dx / d) * f, 15, (ds / d) * f); this.startle(q); continue; } this.count(q); this.launch(q, (dx / d) * f, q.k === 'box' ? 9 : 13 + this.R() * 5, (ds / d) * f); this.fell(q, 'boom'); }
      this.shed(e.x, e.s, 26, 5);
    }
    burst(e, vx, vs, all) {
      if (e.st === 2) return; e.st = 2; this.say('burst', { e }); const a = Math.atan2(vx, vs), L = this.items.filter((p) => p.k === 'pearl' && p.st === 2).slice(0, 12);
      L.forEach((p, i) => { const b = all ? (i / L.length) * 6.283 : a + ((i / (L.length - 1)) * 2 - 1) * 1.05, v = (all ? 21 : 27) + (i % 3) * 4; p.x = e.x + Math.sin(b) * 1.6; p.s = e.s + Math.cos(b) * 1.6; p.y = 2.4 + (i % 3) * 1.6; p.q = null; this.launch(p, Math.sin(b) * v, 3 + (i % 3) * 2, Math.cos(b) * v); });
    }
    // 屋頂上的小東西被震下來
    shed(x, s, r, n) { for (let i = this.lo; i < this.props.length && n > 0; i++) { const p = this.props[i]; if (p.s0 > s + r) break; if (p.st || p.side === 3 || p.side === 2 && r < 20 || Math.hypot(p.x - x, p.s - s) > r) continue; n--; const a = Math.sign(-p.x); this.launch(p, a * (6 + this.R() * 6), 9 + this.R() * 5, (this.R() - 0.5) * 9); this.count(p); this.say('shed', { p }); } }

    step1(dt) {
      this.t += dt; this.mt += dt; this.cam = G.camAt(this, this.aspect, this.cam); const lv = this.lv;
      if (this.hold) { const h = this.hold; h.t += dt; this.arms(dt); if (h.t >= h.max) this.release(); return; }
      if (this.y > 0) { this.jt += dt; this.y = this.jt < 0.7 ? Math.sin((this.jt / 0.7) * Math.PI) * 6 : 0; }
      if (this.mode === 'aim' || this.mode === 'clear' || this.mode === 'fail') for (const e of this.items) { if (e.k === 'van' && e.st === 0 && !e.down) { const a = this.t * 0.95; e.x = Math.sin(a) * 7.6; e.dir = Math.cos(a) > 0 ? 1 : -1; } if (e.sq > 0) e.sq = Math.max(0, e.sq - dt * 3.4); if (e.fuse > 0 && (e.fuse -= dt) <= 0) this.boom(e); }
      if (this.mode === 'aim' && this.paw > 0 && !this.hold) for (const p of this.paws) { if (!p.dn || p.used || this.grab && this.grab.p === p) continue; const o = this.t - p.t0;
        if (p.slam) { p.slam.k = Math.min(1, p.slam.k + dt / C.slamK); p.slam.R = mix(C.slam[0], C.slam[1], p.slam.k); p.rk = 0.5 + p.slam.k / 2; }
        else if (p.disp < 0.05 && o > 0.1) { const w = p.on1 && this.can('toss') ? 0.22 : 0; if (w && o < C.slamT + w) { if (o > 0.2) { p.read = 'toss'; p.rk = 0.3; } } else if (this.can('slam')) { p.read = 'slam'; p.rk = 0.5 * Math.min(1, o / C.slamT); if (o >= C.slamT) { p.slam = { k: 0, R: C.slam[0] }; this.spot(p); this.say('charge', { p }); } } }
        else if (p.read === 'slam' || p.read === 'toss') p.read = null; }
      if (this.acts.length) this.act(dt);
      this.fly(dt);
      if (this.mode === 'aim') {
        this.zoom = Math.min(1, this.zoom + dt / 0.8); this.v += (0 - this.v) * Math.min(1, dt * 6);
        const since = this.t - this.lastT, busy = this.acts.length || this.grab || this.items.some((e) => e.fuse > 0) || this.bodies.some((b) => b.n === this.n && b.st === 1 && (b.air || b.life < 1.8 && Math.hypot(b.vx, b.vs) > 7 && b.s < this.s + 54)); this.idle = busy ? 0 : this.idle + dt;
        if (this.paw <= 0 && (this.idle > 0.2 || since > 2 && !this.bodies.some((b) => b.air))) this.fail();
      } else if (this.mode === 'ready') this.zoom = Math.max(0, this.zoom - dt / 1.3);
      else if (this.mode === 'clear') { this.open = clamp((this.mt - 0.3) / 0.4, 0, 1); if (this.mt > (this.q.id === 'dock' ? 1.4 : 1.15)) { if (this.q.id === 'dock') { this.set('ready'); this.say('ready'); for (const w of this.paws) w.dn = false; } else { this.set('walk'); this.say('walk'); } } }
      else if (this.mode === 'fail') { if (this.mt > 0.65) this.reset(); }
      else if (this.mode === 'walk') {
        const to = this.stages[this.n + 1].s, d = to - this.s; this.zoom = clamp(this.zoom + (d < 24 ? 1 : -1) * dt / 0.7, 0, 1); const want = Math.min(C.walk, 3 + d * 1.5); this.v += (want - this.v) * Math.min(1, dt * 4); this.s = Math.min(to, this.s + this.v * dt);
        for (const e of this.items) if (e.st === 0 && e.k === 'shed') { if (e.s < this.s + 9) { this.crushed = true; this.count(e); this.end(e, 'break'); this.say('crush', { e }); } } else if (e.st === 0 && e.k !== 'arm' && e.s < this.s + 9) { this.launch(e, (e.x >= 0 ? 1 : -1) * 20, 9, 8); this.count(e); this.say('kick', { e }); }
        if (d < 0.06) { this.enter(this.n + 1); }
      }
      this.arms(dt); while (this.lo < this.props.length && this.props[this.lo].s0 < this.s - 40) this.lo++;
    }
    fail() { this.fails++; this.tries++; this.lives--; if (this.lives <= 0) { this.set('over'); this.say('over', { left: this.left }); } else { this.set('fail'); this.say('fail', { left: this.left, lives: this.lives }); } }
    leap() { if (this.mode !== 'ready') return; this.set('win'); this.say('leap'); }

    // 貓掌畫在哪裡：跟著手指，拍到就黏住，打完順勢甩出去
    arms(dt) {
      for (const p of this.paws) { const h = this.hold && this.hold.p === p ? this.hold : null, act = this.mode === 'aim' || this.mode === 'clear'; p.end = Math.max(0, p.end - dt); const sl = this.acts.find((a) => a.k === 'slam' && a.p === p); p.fat = p.slam || sl ? 1 : 0; p.on = act && (p.dn || p.end > 0 || !!h || !!sl); if (!p.on) continue;
        const o = this._g || (this._g = [0, 0]); let x, y, s;
        if (h) { const d = this.aim(h.e, p.g[0] - h.from[0], p.g[1] - h.from[1]); x = h.e.x - d[0] * h.e.r * 0.7; s = h.e.s - Math.max(0.5, d[1]) * h.e.r * 0.8; y = h.e.y; }
        else if (this.grab && this.grab.p === p) { const g = this.grab, e = g.e, k = 1 - Math.exp(-dt * 16); g.t += dt; const hx = g.home.x * 0.82 + clamp(p.g[0] - g.a[0], -0.3, 0.3) * 14, hy = 15.5 - g.u * 3, hs = this.s + 12.5 - g.u * 4; e.x += (hx - e.x) * k; e.y += (hy - e.y) * k; e.s += (hs - e.s) * k; e.yaw += (0.5 * Math.sin(this.t * 9) * g.u - e.yaw) * k; x = e.x; y = e.y - 1; s = e.s - e.r * 0.75; }
        else if (p.slam) { const m = p.slam; x = m.x; s = m.s - 2; y = 13 + m.k * 9 + Math.sin(this.t * 26) * 0.35 * m.k; }
        else if (sl) { const u = clamp(sl.t / 0.13, 0, 1); x = sl.x; s = sl.s - 1; y = sl.t < 0.13 ? 22 - 20 * u * u : 2 + Math.max(0, sl.t - 0.32) * 40; }
        else if (p.end > 0) { const u = 1 - p.end / 0.22; x = p.fx + p.ux * u * 9; s = Math.min(this.s + 27, p.fs + p.us * u * 9); y = (p.fy ? p.fy : p.fx && Math.abs(p.fx) > 3.3 ? 9 : 5) + Math.sin(u * 3.1) * 4; }
        else { this.ground(p.g[0], p.g[1], 5, o); s = clamp(o[1], this.s + 7, this.s + 21); const k = clamp((s - this.cam.s) / Math.max(1, o[1] - this.cam.s), 0.2, 1); x = clamp(this.cam.x + (o[0] - this.cam.x) * k, -13, 13); y = 6; }
        p.w[0] = x; p.w[1] = y; p.w[2] = s; }
    }

    // ── 飛、反彈、撞倒別人
    fly(dt) {
      const B = this.bodies; for (let j = 0; j < B.length; j++) { const b = B[j], k = K[b.k]; if (b.st !== 1) continue; b.life += dt; b.vy -= C.grav * dt;
        if (b.air) { b.x += b.vx * dt; b.y += b.vy * dt; b.s += b.vs * dt; this.turn(b, dt); if (b.vy < 0 && b.y < 2.6) this.crash(b); continue; } const big = k.big, r = b.r, half = k.roll ? r : big ? r * 0.8 : r * 0.7; let nx = b.x + b.vx * dt, ns = b.s + b.vs * dt; const wall = C.street - r * 0.75;
        // 房子的牆：像撞球一樣彈回來
        if (big && b.y < 12 && Math.abs(nx) > wall && Math.abs(b.x) <= wall + 0.6 && b.vx * nx > 0 && this.lot(nx, ns)) { const v = Math.abs(b.vx); b.vx *= -0.74; nx = Math.sign(nx) * wall; if (v > 7) { this.say('wall', { b, v, x: nx, s: ns }); this.shed(nx, ns, 9, 2); if (b.k === 'gas' && b.shot) { b.x = nx; b.s = ns; this.boom(b); continue; } if (b.k === 'tea' && b.shot) { b.x = nx; b.s = ns; this.burst(b, b.vx, b.vs); continue; } if (b.k === 'pin') { this.end(b, 'break'); continue; } } }
        // 鐵皮屋的牆：從馬路那邊撞上去就彈開
        if (big && !this.crushed && b.y - half < C.shed.h - 1 && this.H(nx, ns) === C.shed.h) { if (this.H(b.x, ns) !== C.shed.h) { b.vx *= -0.6; nx = b.x; } else { b.vs *= -0.6; ns = b.s; } }
        const h = this.H(nx, ns); if (!big && h > b.y && h > this.H(b.x, b.s) + 0.5) { b.vx *= -0.4; b.vs *= -0.4; } else { b.x = nx; b.s = ns; } b.y += b.vy * dt;
        if (h < 0 && b.y < 0) { this.end(b, 'splash'); continue; }
        if (b.y - half < h && b.vy < 0) { const im = -b.vy; b.y = h + half; b.bn++; if ((k.frag || b.k === 'pin' || b.k === 'van' || b.k === 'winch' || b.k === 'cuke') && b.life > 0.16) { this.end(b, 'break'); continue; } if (im > 5) this.say('land', { b, im, h }); b.vy = im > 5 ? im * 0.36 : 0;
          if (b.k === 'box') { const d = Math.exp(-dt * 5); b.vx *= d; b.vs *= d; if (im > 5) { b.vx *= 0.5; b.vs *= 0.5; } } else { const d = Math.exp(-dt * (k.roll ? 0.32 : 2.6)); b.vx *= d; b.vs *= d; } const T = Math.min(1, im > 5 ? 0.6 : dt * 10); if (k.slide) b.w[1] *= Math.exp(-dt * 1.2); else if (b.k !== 'box') { b.w[0] += (-b.vs / half - b.w[0]) * T; b.w[2] += (-b.vx / half - b.w[2]) * T; b.w[1] *= 1 - T * 0.4; } else { b.w[0] = b.w[1] = b.w[2] = 0; } }
        if (b.k === 'box') { b.q[0] *= 1 - dt * 6; b.q[2] *= 1 - dt * 6; }
        this.turn(b, dt);
        const sp = Math.hypot(b.vx, b.vs), all = sp + Math.abs(b.vy); if (b.k === 'box') { if (all < 1.2 && b.life > 0.3) { b.st = 0; b.vx = b.vs = 0; b.y = k.h / 2; b.q = null; b.yaw = 0; continue; } } else if (b.life > (b.k === 'pearl' ? 3.2 : 5) || (all < 2.2 && b.life > 0.8) || b.s < this.s - 34 || Math.abs(b.x) > 60) { this.end(b, 'fade'); continue; }
        if (big && b.n === this.n && b.k !== 'cuke' && all > 4) this.bump(b, sp);
      }
      if (B.length && B.some((b) => b.st !== 1)) this.bodies = B.filter((b) => b.st === 1);
    }
    turn(b, dt) { const q = b.q, w = b.w, hx = w[0] * dt / 2, hy = w[1] * dt / 2, hz = w[2] * dt / 2, [x, y, z, a] = q; q[0] += hx * a + hy * z - hz * y; q[1] += hy * a + hz * x - hx * z; q[2] += hz * a + hx * y - hy * x; q[3] += -hx * x - hy * y - hz * z; const n = 1 / Math.hypot(q[0], q[1], q[2], q[3]); q[0] *= n; q[1] *= n; q[2] *= n; q[3] *= n; }
    bump(b, sp) {
      const kb = K[b.k]; for (const e of this.items) { if (e === b || e.st !== 0 || e.k === 'arm' || e.k === 'pearl' || e.k === 'shed' || e.held) continue; if (e.ammo && b.life < 0.6) continue; const ke = K[e.k], dx = e.x - b.x, ds = e.s - b.s, R = (e.r + b.r) * 0.92, d2 = dx * dx + ds * ds; if (d2 > R * R || b.y - b.r > (e.base || 0) + ke.h || b.y + b.r < (e.base || 0)) continue;
        const d = Math.sqrt(d2) || 0.01, nx = dx / d, ns = ds / d, vn = b.vx * nx + b.vs * ns; if (vn < (e.k === 'winch' ? 12 : 4)) { if (vn > 0) { b.vx -= 1.4 * vn * nx; b.vs -= 1.4 * vn * ns; } continue; }
        if (e.ammo) { b.vx -= 1.5 * vn * nx; b.vs -= 1.5 * vn * ns; e.sq = 0.6; this.say('wall', { b, v: vn, x: e.x, s: e.s }); continue; } // 還沒用到的東西只會晃，不會不見
        if (b.k === 'gas' && b.shot || e.k === 'gas') { const g = e.k === 'gas' ? e : b; this.boom(g); if (g === b) return; continue; }
        if (b.k === 'tea' && b.shot) { this.burst(b, b.vx, b.vs); if (e.k === 'cuke') { this.launch(e, nx * 20, 12, ns * 20); this.startle(e); } else if (e.k !== 'box') { this.launch(e, nx * vn * 0.8, 9, ns * vn * 0.8); this.count(e); this.fell(e, 'tea'); this.say('hit', { e, b, v: vn }); } return; }
        const J = (1.32 * vn) / (1 / kb.m + 1 / ke.m); b.vx -= (J / kb.m) * nx; b.vs -= (J / kb.m) * ns; b.sq = Math.max(b.sq || 0, 0.6); this.say('hit', { e, b, v: vn, x: b.x + nx * b.r, s: b.s + ns * b.r });
        if (e.k === 'cuke') { this.launch(e, nx * 16, 14, ns * 8 - 14); this.startle(e); continue; }
        this.count(e); const ev = J / ke.m; this.launch(e, nx * ev, e.k === 'box' ? 0 : clamp(ev * 0.26, 4, 9), ns * ev); this.fell(e, b.k);
      }
    }
    end(b, how) { b.st = 2; this.say(how, { b }); }
    get fishes() { return this.fish.reduce((a, v) => a + (v || 0), 0); }
    grade() { const f = this.fishes; return f >= 27 ? 3 : f >= 21 ? 2 : f >= 15 ? 1 : 0; }
  };
})();
