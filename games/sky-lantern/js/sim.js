// 規則：天燈怎麼飛、撞到什麼、紙燒多快。不碰畫面，測試用的模擬玩家跑的是同一份。
(function () {
  const G = (globalThis.G = globalThis.G || {}), C = G.CFG, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), HALF = 1.25;
  G.Sim = class {
    static flightMissions = true;
    constructor(level, n, help = 0, mission = null) {
      this.lv = G.LEVELS[level]; this.level = level; this.n = n; this.c = G.COURSE[n]; this.help = help; this.t = 0; this.ev = []; this.hold = false; this.mode = 'fly'; this.mt = 0;
      this.s = 0; this.y = G.curve(this.c.guide, 0); this.vs = C.fwd * this.lv.speed * 0.6; this.vy = 0; this.heat = 0.45; this.paper = 100; this.wet = 0; this.inv = 0; this.rain = 0; this.wind = 0; this.lift = 0; this.ride = 0; this.push = 0; this.goalY = this.y; this.why = 'burn';
      this.stat = { wish: 0, hit: 0, bug: 0, bugs: 0, dodge: 0, time: 0, pack: 0 };
      const g = this.lv.gap; this.obs = this.c.obs.map((o) => { const q = { ...o, t: 0, on: false, hitD: false }; if (q.top != null) q.top -= g; if (q.bot != null) q.bot += g; if (q.k === 'warm' || q.k === 'steam') q.top = o.top; return q; });
      this.items = this.c.items.map((o, i) => ({ ...o, i, got: false }));
      // 螢火蟲：沿著路線每兩公尺多一隻，五隻一群
      if (!this.c.live) for (let s = 12; s < this.c.len - 14; s += 2.1) { if ((s % 21) > 12.6) continue; const sh = this.c.obs.find((o) => o.k === 'shelter' && s > o.s - 4 && s < o.end + 2); if (!sh) this.items.push({ k: 'bug', s, y: G.curve(this.c.guide, s), got: false }); }
      this.stat.bugs = this.items.filter((i) => i.k === 'bug').length;
      if (mission) {
        this.mission = mission;
        const center = mission.center, y = G.curve(this.c.guide, center);
        if (mission.weather === 'rain') {
          this.obs.push({ k: 'cloud', s: center, w: 14, y0: y + 2, y1: y + 7, t: 0, on: false, hitD: false });
        } else {
          const pts = [-12, -6, 0, 6, 12].map((d) => [center + d, G.curve(this.c.guide, center + d)]);
          this.obs.push({ k: 'wind', s: center, pts, hw: 2.5, t: 0, on: false, hitD: false });
        }
      }
    }
    take() { const e = this.ev; this.ev = []; return e; }
    emit(type, o) { this.ev.push({ type, ...o }); }
    // 一個東西現在佔住的範圍 [s0, s1, y0, y1]，可能不只一塊
    boxes(o) {
      const d = o.s - this.s, h = (o.w || 0) / 2;
      switch (o.k) {
        case 'roof': case 'hill': return [[o.s - h, o.s + h, -9, o.top]];
        case 'sign': case 'over': return [[o.s - h, o.s + h, o.bot, 60]];
        case 'arch': case 'rock': return [[o.s - h, o.s + h, -9, o.top], [o.s - h, o.s + h, o.bot, 60]];
        case 'storm': { const r = []; if (o.top != null) r.push([o.s - h, o.s + h, -9, o.top]); if (o.bot != null) r.push([o.s - h, o.s + h, o.bot, 60]); return r; }
        case 'bridge': case 'banner': return [[o.s - h, o.s + h, o.y0, o.y1]];
        case 'laundry': o.py = o.y + o.a * Math.sin((d * o.f) / 6.3); return [[o.s - 0.5, o.s + 0.5, o.py - 1.1, o.py + 1.1]];
        case 'heron': o.px = o.s + d * (o.slow ? 0.25 : 0.75); o.py = o.y + 0.5 * Math.sin(d * 0.35); return [[o.px - 1, o.px + 1, o.py - 0.6, o.py + 0.6]];
        case 'gondola': o.px = o.s + d * 0.55; o.py = o.y; return [[o.px - 1.3, o.px + 1.3, o.py - 1.3, o.py + 1.5]];
        case 'plane': o.px = o.s + d * 2.1; o.py = o.y; return [[o.px - 11, o.px + 11, o.py - 1.7, o.py + 1.7]];
        case 'shelter': return [[o.px - 2.6, o.px + 2.6, o.py - 1.1, o.py + 1.4]];
        case 'train': return o.on && !o.off ? [[o.px - 54, o.px, -9, 5.2]] : [];
      } return [];
    }
    // 建議飛的高度：平常照路線，躲雨時跟著纜車，被瞄準時找安全的高度
    goal(ahead = 0) {
      const s = this.s + ahead, sh = this.obs.find((o) => o.k === 'shelter' && this.s > o.s - 7 && this.s < o.end - 3); if (sh) return (sh.ty == null ? sh.y : sh.y + sh.a * Math.sin(sh.f * (sh.t + 0.9))) - 3.85;
      if (!this.c.live) return G.curve(this.c.guide, s);
      // 里長那段：每次有新的鎖定或布條才重新決定往上還是往下，決定了就不反悔
      const act = this.obs.filter((o) => { const d = o.s - this.s; return ((o.k === 'net' || o.k === 'drone') && o.lock != null && !o.fired) || (o.k === 'banner' && d > -3 && d < 26) || (o.k === 'roof' && d > -7 && d < 26); }), key = act.map((o) => o.s + ':' + (o.lock || 0).toFixed(2)).join() + (act.length ? '' : Math.floor(this.s / 9));
      if (key === this.gk) return this.goalY; this.gk = key; const y0 = this.y + this.vy * 0.5; let best = this.goalY, bc = 1e9;
      for (let y = 2.8; y <= 20.5; y += 0.4) { let c = Math.abs(y - y0) * 0.6 + Math.abs(y - 10) * 0.1; for (const o of act) if (o.lock != null) { const q = Math.abs(y - o.lock); if (q < HALF + 1.9) c += 90 - q * 8; if ((y - y0) * (o.lock - y0) > 0 && Math.abs(y - y0) > Math.abs(o.lock - y0)) c += 12 + 14 * Math.abs(o.lock - y0); } else if (o.k === 'banner') { if (y > o.y0 - 1.9 && y < o.y1 + 1.9) c += 70; } else if (o.k === 'roof' && y < o.top + 1.9) c += 70;
        for (const i of this.items) if (i.k === 'pack' && !i.got && i.s - this.s > 2 && i.s - this.s < 22) c += Math.min(5, Math.abs(y - i.y) * 0.5); if (c < bc) { bc = c; best = y; } } return (this.goalY = best);
    }
    // 現在該按住還是放開（教學的手勢和跟著提示玩的測試都看這個）
    get cue() { if (this.mode === 'out') return this.mt > 1.5 ? 'hold' : ''; const g = this.goal(this.vs * 0.55), y = this.y + this.vy * (this.vy > 0 ? 0.62 : 0.5); const e = g - y; if (this.cu === 'hold' ? e < -0.1 : e < 0.25) this.cu = 'free'; else this.cu = 'hold'; return this.cu; }
    hurt(why, n, vy) { if (this.inv > 0) return false; this.paper -= n; this.inv = C.safe; this.stat.hit++; this.why = why; if (vy != null) this.vy = vy; this.emit('hit', { why }); return true; }
    solid(o, b) { // 硬的東西：推出去，不會穿過
      const rx = C.rx, ry = C.ry, l = this.s + rx - b[0], r = b[1] - (this.s - rx), u = b[3] - (this.y - ry), d = this.y + ry - b[2]; if (l <= 0 || r <= 0 || u <= 0 || d <= 0) return; const m = Math.min(l, r, u, d), impact = m === u ? -this.vy : m === d ? this.vy : this.vs;
      if (!o.hitD && impact > 0.6) { if (this.hurt(o.k, this.lv.hit * (o.k === 'shelter' ? 0.5 : 1))) { o.hitD = true; if (m === l) { this.vs = -3.6; } } } if (m === u) { this.y = b[3] + ry; this.vy = Math.max(this.vy, 2.6); } else if (m === d) { this.y = b[2] - ry; this.vy = Math.min(this.vy, -2.4); } else if (m === l) { this.s = b[0] - rx; this.vs = Math.min(this.vs, 0.2); } else { this.s = b[1] + rx; }
    }
    step(dt) {
      this.t += dt; this.mt += dt; this.stat.time += this.mode === 'fly' ? dt : 0; if (this.mode === 'down') { this.vy += (-5 - this.vy) * dt * 1.6; this.vs += (2.2 - this.vs) * dt; this.y += this.vy * dt; this.s += this.vs * dt; this.heat = Math.max(0, this.heat - dt * 2); return; }
      if (this.mode === 'out') return this.finale(dt); if (this.mode === 'soar') { this.vy += (6.5 - this.vy) * dt * 1.5; this.y += this.vy * dt; this.s += (this.vs = 3) * dt; this.heat = Math.min(1, this.heat + dt); if (this.mt > 4.2) { this.mode = 'end'; this.emit('end'); } return; } if (this.mode === 'end' || this.mode === 'clear') { this.s += this.vs * dt; this.y += (Math.max(this.y, 9) - this.y) * dt + 1.2 * dt; return; }
      const L = this.lv, k = (a) => 1 - Math.exp(-a * dt); this.inv = Math.max(0, this.inv - dt); this.heat = clamp(this.heat + (this.hold ? C.heatUp : -C.heatDn) * dt, 0, 1);
      let vT = C.fwd * L.speed, lift = 0, burn = 1, rain = 0; this.wind = 0; this.ride = 0; this.lift = 0; this.under = 0;
      for (const o of this.obs) {
        const h = (o.w || 0) / 2, inS = Math.abs(o.s - this.s) < h;
        if (o.k === 'wind') { const a = o.pts[0][0], b = o.pts[o.pts.length - 1][0]; if (this.s > a && this.s < b) { const y = G.curve(o.pts, this.s), e = this.y - y; if (Math.abs(e) < o.hw) { vT = 10.6 * L.speed; burn = 0.35; this.vy -= e * 1.5 * dt; this.wind = 1; if (!o.in) { o.in = true; this.emit('wind'); } } else if (Math.abs(e) > o.hw + 0.6) o.in = false; } }
        else if (o.k === 'steam' || o.k === 'warm') { if (inS && this.y < o.top) { const f = clamp((h - Math.abs(o.s - this.s)) / 2, 0, 1) * clamp((o.top - this.y) / 2.5, 0, 1); lift += (o.k === 'steam' ? 7.2 : 7.4) * f; burn = Math.min(burn, 1 - 0.65 * f); this.lift = Math.max(this.lift, f); if (!o.in) { o.in = true; this.emit(o.k); } } }
        else if (o.k === 'shelter') { if (this.s > o.s - 1) { o.t += dt; if (!o.on) { o.on = true; this.emit('shelter'); } } if (this.s > o.end) o.off = (o.off || 0) + dt; o.px = clamp(this.s + 0.3, o.s, o.end + (o.off || 0) * 1.5); o.ty = 1; o.py = o.y + o.a * Math.sin(o.f * o.t); }
        else if (o.k === 'train') { if (!o.on && this.s > o.s) { o.on = true; o.px = this.s - 13; this.emit('train'); } if (o.on && !o.off) { const over = this.s < o.px && this.s > o.px - 54; const tv = this.s > o.px - 26 ? 15.5 : 10.4; o.v = (o.v || 15) + (tv * L.speed - (o.v || 15)) * k(1.6); o.px += o.v * dt; if (over && this.y < 10.8) { vT = 10.4 * L.speed; burn = 0.35; this.ride = 1; } if (o.px - 54 > o.end + 4) o.off = 1; if (!o.warn && this.s > 246) { o.warn = 1; this.emit('tunnel'); } } }
        else if (o.k === 'net') this.net(o, dt, L); else if (o.k === 'drone') this.drone(o, dt, L);
        if (!o.near && o.s - this.s < (G.WAKE[o.k] || 26) && o.s - this.s > 0) { o.near = true; this.emit('near', { o }); }
      }
      for (const o of this.obs) if (o.k === 'cloud' && Math.abs(o.s - this.s) < o.w / 2 && this.y < o.y1 + 0.5) { const sh = this.obs.find((q) => q.k === 'shelter' && q.on && Math.abs(q.px - this.s) < 3.4 && this.y < q.py && this.y > q.py - 5.7); if (sh) this.under = 1; else rain = this.y > o.y0 ? 1.15 : 1; if (!o.in) { o.in = true; this.emit('raincloud'); } }
      this.rain = rain; const w0 = this.wet; this.wet = clamp(this.wet + (rain ? 2.4 : -0.9) * dt, 0, 1); if (rain && w0 < 0.35 && this.wet >= 0.35) this.emit('wet'); if (rain) { this.paper -= L.wet * rain * this.wet * dt; this.why = 'rain'; } else if (this.wet <= 0 && this.why === 'rain' && this.stat.hit) this.why = 'burn';
      if (this.n === 5) burn *= 1.45; this.paper -= (C.burn0 + C.burn1 * this.heat) * L.burn * burn * dt * (1 - 0.12 * this.help); this.burn = burn;
      const tgt = C.down + (C.up - C.down) * this.heat - this.wet * 1.4 * this.heat + lift; this.vy += (clamp(tgt, -6, 8.4) - this.vy) * k(tgt > this.vy ? C.kUp : C.kDn); this.vs += (vT - this.vs) * k(this.vs < 0 ? 5 : 2.4); if (this.y > C.hi - 2 && this.vy > 0) this.vy *= Math.exp(-dt * 7 * clamp((this.y - C.hi + 2) / 2, 0, 1.4));
      this.y += this.vy * dt; this.s += this.vs * dt; if (this.y > C.hi) { this.y = C.hi; this.vy = Math.min(0, this.vy); }
      const fl = this.floor(); if (this.y - C.ry < fl) { this.y = fl + C.ry; if (this.inv <= 0) this.hurt('floor', L.hit * 0.7); this.vy = 5; this.heat = Math.max(this.heat, 0.5); }
      for (const o of this.obs) { const soft = o.k === 'heron' || o.k === 'gondola' || o.k === 'plane' || o.k === 'laundry'; if (o.k !== 'train' && o.k !== 'over' && Math.abs(o.s - this.s) > 60) continue; if ((o.k === 'shelter' && (!o.on || o.off > 2)) || (soft && o.hitD)) continue; for (const b of this.boxes(o)) { if (soft) { if (this.s + C.rx > b[0] && this.s - C.rx < b[1] && this.y + C.ry * 0.9 > b[2] && this.y - C.ry * 0.9 < b[3]) { const up = this.y > (b[2] + b[3]) / 2; if (this.hurt(o.k, L.hit, up ? 4.6 : -4.2)) { o.hitD = true; this.vs = Math.min(this.vs, 1.5); } } else if (!o.pass && !o.hitD && b[1] < this.s - C.rx) { o.pass = true; const g = Math.min(Math.abs(b[2] - this.y), Math.abs(b[3] - this.y)); if (g < 2.4) { this.stat.dodge++; this.emit('dodge', { o }); } } } else this.solid(o, b); } }
      for (const i of this.items) if (!i.got && Math.abs(i.s - this.s) < (i.k === 'bug' ? 1.1 : 1.5) && Math.abs(i.y - this.y) < (i.k === 'bug' ? 1.7 : 2)) { i.got = true; if (i.k === 'pack') { this.paper = Math.min(100, this.paper + C.pack); this.stat.pack++; } else if (i.k === 'wish') this.stat.wish++; else { this.stat.bug++; this.paper = Math.min(100, this.paper + 0.22); } this.emit(i.k, { i }); }
      if (this.paper < 22 && !this.low) { this.low = true; this.emit('low'); } if (this.paper > 34) this.low = false;
      if (this.paper <= 0) { this.paper = 0; this.mode = 'down'; this.mt = 0; this.emit('down', { why: this.why }); return; }
      if (this.n === 5 && this.s > 304) { this.mode = 'out'; this.mt = 0; this.paper = 0; this.emit('out'); } else if (this.n < 5 && this.s >= this.c.len) { this.mode = 'clear'; this.mt = 0; this.emit('clear'); }
    }
    floor() { return this.n === 5 ? 1 : 0.5; }
    // 里長的撈網：先跟著你的高度，鎖定以後才揮
    net(o, dt, L) {
      const lead = C.fwd * L.speed * (0.55 + L.aim); if (!o.on && o.s - this.s < lead && o.s > this.s) { o.on = true; o.t = 0; o.py = this.y; this.emit('aim', { o }); } if (!o.on || o.done) return; o.t += dt; if (o.lock == null) { o.py += (this.y - o.py) * (1 - Math.exp(-9 * dt)); if (o.t > 0.55) { o.lock = o.py; this.emit('lock', { o }); } }
      else { if (!o.fired && o.t > 0.55 + L.aim) { o.fired = true; o.ft = 0; this.emit('swing', { o }); } if (o.fired) { o.ft += dt; if (o.ft < 0.26 && !o.hitD && Math.abs(this.y - o.lock) < HALF + C.ry * 0.7) { if (this.hurt('net', L.hit, -4.6)) { o.hitD = true; this.vs = 2; } } if (o.ft > 0.3 && !o.done) { o.done = true; if (!o.hitD) { this.stat.dodge++; this.paper = Math.min(100, this.paper + 4); this.emit('dodge', { o }); } } } }
    }
    // 空拍機：飛在前面，一直瞄準，撒網越來越密，最後自己撞上夜鷺
    drone(o, dt, L) {
      if (!o.on) { if (this.s > o.s) { o.on = true; o.px = this.s + 26; o.py = 20; o.ph = 'come'; o.t = 0; o.shots = 0; this.emit('drone'); } return; } o.t += dt; const u = clamp((this.s - o.s) / (o.end - o.s), 0, 1), ease = (r) => 1 - Math.exp(-r * dt);
      if (o.ph === 'dead') { o.vy = (o.vy || 3) - 14 * dt; o.py += o.vy * dt; o.px += 7 * dt; return; } o.px += (this.s + 9.5 - o.px) * ease(3); if (this.s > o.end) { o.ph = 'dead'; o.lock = null; o.fired = true; this.emit('dronedown', { o }); return; }
      const aim = L.aim * (1 - 0.14 * u), rest = 1.5 - 0.55 * u; if (o.ph === 'come' || o.ph === 'rest') { o.py += (this.y + 1.2 - o.py) * ease(1.6); if (o.t > (o.ph === 'come' ? 1.8 : rest)) { o.ph = 'track'; o.t = 0; this.emit('aim', { o }); } } else if (o.ph === 'track') { o.py += (this.y - o.py) * ease(9); if (o.t > 0.5) { o.ph = 'lock'; o.t = 0; o.lock = o.py; o.fired = false; this.emit('lock', { o }); } } else if (o.ph === 'lock') { o.py += (o.lock - o.py) * ease(12); if (o.t > aim) { o.ph = 'fire'; o.t = 0; o.hitD = false; this.emit('swing', { o }); } } else if (o.ph === 'fire') { if (o.t > 0.12 && o.t < 0.36 && !o.hitD && Math.abs(this.y - o.lock) < HALF + C.ry * 0.7) { if (this.hurt('net', L.hit, -4.6)) { o.hitD = true; this.vs = 2; } } if (o.t > 0.45) { o.ph = 'rest'; o.t = 0; o.fired = true; o.shots++; if (!o.hitD) { this.stat.dodge++; this.paper = Math.min(100, this.paper + 4); this.emit('dodge', { o }); } o.lock = null; } }
    }
    // 最後：紙燒完了，靠大家推上去
    finale(dt) {
      this.heat = this.hold && this.mt > 1.5 ? Math.min(1, this.heat + dt * 2) : Math.max(0, this.heat - dt * 2.4); if (this.mt > 1.5) this.push = clamp(this.push + (this.hold ? dt / 3 : -dt * 0.22), 0, 1); const v = this.mt < 1.5 ? -2.6 : -2.2 + this.push * 5; this.vy += (v - this.vy) * (1 - Math.exp(-2.2 * dt)); this.y = Math.max(4.2, this.y + this.vy * dt); this.y = Math.min(this.y, 13); this.vs += (3 - this.vs) * dt; this.s += this.vs * dt; if (this.push >= 1) { this.mode = 'soar'; this.mt = 0; this.emit('soar'); }
    }
  };
})();
