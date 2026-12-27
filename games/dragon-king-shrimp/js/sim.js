// 規則。只算數字，不碰畫面和聲音，可以單獨用 node 跑。
// 三個動作從頭用到尾：按住拉、放手放線、往上甩。第三關多一個畫圈。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {}), C = G.CFG, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), to = (v, t, k) => v + (t - v) * k;
  G.Sim = class {
    constructor(level = 'normal', stage = 1, rnd = Math.random, extra = 0) {
      this.L = G.LEVELS[level]; this.level = level; this.R = rnd; this.extra = extra; this.ev = []; this.touch = false; this.want = 0; this.lean = 0; this.pull = 0; this.keep = 0; this.T = 0.1; this.out = 0; this.time = 0; this.drag = 0;
      this.stat = { snap: 0, hit: 0, sweet: 0, shrimp: 0, early: 0, steal: 0, lifts: 0 }; this.over = false; this.enter(stage);
    }
    emit(type, o = {}) { this.ev.push({ type, ...o }); }
    take() { const e = this.ev; this.ev = []; return e; }
    go(mode, o = {}) { this.mode = mode; this.t = 0; Object.assign(this, o); this.emit('mode', { mode }); }
    enter(n) {
      this.stage = n; this.lines = this.max = this.L.lines + this.extra; this.stam = 100; this.slackT = 0; this.d = this.R() < 0.5 ? -1 : 1; this.x = 0; this.round = 0; this.charges = 0; this.last = ''; this.T = 0.1; this.px = 0; this.pvx = 0; this.py = 0; this.pvy = 0; this.inv = 0; this.hp = n === 1 ? 3 : n === 2 ? 2 : 1;
      if (n === 1) this.go('cast'); else if (n === 2) { this.D = C.far; this.s = 0; this.rows = []; this.nextRow = 26; this.v = 12; this.rowN = 0; this.low = 0; this.go('ski'); } else { this.wraps = 0; this.acc = 0; this.chain = 0; this.go('rise'); }
      this.emit('stage', { n });
    }
    // 手指放開後，竿子還撐一下下
    get grip() { return this.touch || this.keep > 0; }
    get side() { return this.lean > C.against ? 1 : this.lean < -C.against ? -1 : 0; }

    // ── 手勢
    flick(k = 1, slow) {
      const m = this.mode;
      if (m === 'cast') { if (this.t > 0.05) { this.emit('cast'); this.go('sink'); } return; }
      if (m === 'tired') { this.k = k; this.hp--; this.round++; this.stat.lifts++; this.emit('lift', { k, left: this.hp }); return this.go('lift'); }
      if (m === 'grab') { this.hp--; this.round++; this.stat.lifts++; this.emit('yank', { k, left: this.hp }); return this.go('yank'); }
      if (m === 'haul') { if (this.load > 0.96) { this.emit('win'); this.go('win'); } else if (!slow) this.emit('unload'); return; }
      if (this.stage === 2 && (m === 'ski' || m === 'wind' || m === 'charge') && this.py <= 0) { if (slow && !this.rows.some((r) => r.k === 'low' && r.s - this.s < this.v * 1.1 && r.s > this.s)) return; return this.jump(); }
      if (this.stage === 3 && ['tell', 'gap', 'strike'].includes(m) && this.py <= 0) { if (slow && this.atk !== 'wave') return; return this.jump(); }
      if (this.stage === 1 && !slow && (m === 'swim' || m === 'turn') && (this.earlyT || 0) <= 0) { this.earlyT = 0.8; this.T = Math.min(0.97, this.T + 0.16); this.stam = Math.min(100, this.stam + 7); this.stat.early++; this.emit('early'); }
    }
    jump() { this.pvy = C.jumpV; this.py = 0.01; this.emit('jump'); }
    turn(da) {
      if (this.mode !== 'dizzy') return; const c0 = Math.floor(Math.abs(this.acc) / 6.283); this.acc += da; const c = Math.floor(Math.abs(this.acc) / 6.283);
      if (c > c0 && this.gotW < 4) { this.gotW++; this.wraps++; this.emit('wrap', { n: this.wraps, dir: Math.sign(this.acc) }); if (this.wraps >= this.L.wraps) { this.load = 0; this.emit('tied'); this.go('tied'); } }
    }
    // 這一刻該做什麼。畫面上的大提示和模擬玩家都看這裡
    get cue() {
      const m = this.mode; if (m === 'cast') return 'up'; if (m === 'tired' || m === 'grab') return 'up'; if (m === 'wind') return 'ready'; if (m === 'charge') return 'release';
      if (m === 'swim') return this.d > 0 ? 'left' : 'right'; if (m === 'turn') return this.show > 0 ? 'left' : 'right'; if (m === 'dizzy') return 'circle'; if (m === 'haul') return this.load > 0.96 ? 'up' : 'down';
      if (this.stage === 3 && (m === 'tell' || m === 'strike')) return this.atk === 'bite' ? (this.show > 0 ? 'left' : 'right') : this.atk === 'wave' ? 'jump' : 'release';
      if (m === 'ski') { const r = this.rows.find((r) => r.s > this.s); return r && r.k === 'low' && r.s - this.s < this.v * 0.85 ? 'jump' : 'steer'; } return null;
    }
    snap(why) { this.lines--; this.stat.snap++; this.T = 0; this.emit('snap', { left: this.lines, why }); if (this.lines <= 0) { this.over = true; this.go('over'); } else { this.back = why; this.go('snap'); } }
    hurt(kind) { if (this.inv > 0) return; this.lines--; this.stat.hit++; this.inv = 1.7; this.emit('hurt', { left: this.lines, kind }); if (this.lines <= 0) { this.over = true; this.go('over'); } }

    step(dt) {
      if (this.over) { this.t += dt; return; }
      this.t += dt; this.inv = Math.max(0, this.inv - dt); this.earlyT = Math.max(0, (this.earlyT || 0) - dt); this.keep = this.touch ? C.keep : Math.max(0, this.keep - dt);
      const g = this.grip; if (this.touch) this.aim = this.want; this.lean = to(this.lean, g ? this.aim || 0 : 0, 1 - Math.exp(-dt * (g ? 15 : 7))); this.pull = to(this.pull, g ? 1 : 0, 1 - Math.exp(-dt * 13));
      if (!['cast', 'win', 'lift', 'yank', 'burst', 'rise', 'tied', 'end'].includes(this.mode)) this.time += dt;
      this['s' + this.stage](dt, g);
    }
    // 暴衝：放手就沒事，還按著，線馬上繃到斷
    surge(dt, len) {
      if (this.touch) { this.T += (dt * 0.62) / this.L.snap; if (this.relT == null) this.heldT = this.t; if (this.T >= 1) { this.snap('charge'); return true; } }
      else { if (this.relT == null) { this.relT = this.t; this.emit('let', { t: this.t, sweet: this.t < 0.34 }); } this.T = to(this.T, 0.2, 1 - Math.exp(-dt * 9)); this.out += dt * 14; }
      return this.t >= len;
    }

    // ── 第一關：拔河
    s1(dt, g) {
      const m = this.mode, L = this.L; this.out = Math.max(0, this.out - dt * (g ? 7 : 1));
      if (m === 'cast') { this.T = 0; return; }
      if (m === 'sink') { if (this.t > 1.5) { this.emit('bite'); this.go('hook'); } return; }
      if (m === 'hook') { this.T = 0.6; if (this.t > 1.7) this.go('swim', { dur: 9, first: true }); return; }
      if (m === 'swim' || m === 'turn') {
        const face = m === 'turn' ? this.show : this.d, a = this.lean * face; this.x = to(this.x, m === 'turn' ? 0.35 * this.d : this.d * (g && a < -C.against ? 0.72 : 1), 1 - Math.exp(-dt * 2.4));
        if (!g) { this.slackT += dt; this.T = to(this.T, 0.04, 1 - Math.exp(-dt * 5)); this.stam = Math.min(100, this.stam + dt * 5); if (this.slackT > 2 && !this.warned) { this.warned = true; this.emit('slack'); } if (this.slackT > C.slack && !this.first) { this.slackT = 0; return this.snap('slack'); } }
        else {
          this.slackT = 0; this.warned = false;
          if (a < -C.against) { this.stam -= L.drain * clamp(-a / 0.75, 0.4, 1) * dt * (m === 'turn' ? 0.6 : 1); this.T = to(this.T, 0.5 + 0.16 * -a, 1 - Math.exp(-dt * 5)); this.good = (this.good || 0) + dt; this.bad = 0; }
          else if (m === 'swim') { this.good = 0; this.bad = (this.bad || 0) + dt; this.T += dt * (a > C.against ? 0.42 : 0.3) * (this.first ? 0.4 : 1); if (this.bad > 0.7 && !this.told) { this.told = true; this.emit('wrong'); } if (this.T >= 1) return this.snap('wrong'); }
          if (this.bad === 0) this.told = false;
        }
        if (this.stam <= 0) { this.stam = 0; this.emit('tired'); return this.go('tired', { first: false }); }
        if (m === 'swim' && this.t > this.dur && (!this.first || this.stam < 55)) {
          this.first = false; const n = this.charges, need = [1, 2, 3][this.round] || 3, want = n < need && this.stam < 100 - (n + 1) * (78 / (need + 1));
          if (want) { this.charges++; this.emit('wind'); return this.go('wind'); }
          const f = this.round > 1 && this.R() < L.feint + 0.12; this.emit('turn', { d: -this.d }); return this.go('turn', { show: -this.d, fake: f, len: f ? 0.55 : 0.5 });
        }
        if (m === 'turn') { if (this.fake && this.t > 0.36 && this.show !== this.d) { this.show = this.d; this.emit('feint', { d: this.d }); } if (this.t > this.len) { const same = this.show === this.d; this.d = this.show; if (!same && g && this.lean * this.d < -C.against) { this.stam = Math.max(1, this.stam - 7); this.stat.steal++; this.emit('steal'); } this.go('swim', { dur: this.span() }); } }
        return;
      }
      if (m === 'wind') { this.x = to(this.x, 0, 1 - Math.exp(-dt * 5)); this.T = to(this.T, g ? 0.45 : 0.15, 1 - Math.exp(-dt * 6)); if (this.t > L.wind) { this.relT = null; this.T = Math.max(this.T, this.touch ? 0.38 : 0); this.emit('charge'); this.go('charge', { len: 1.05 + this.round * 0.16 }); } return; }
      if (m === 'charge') { if (this.surge(dt, this.len)) { if (this.mode !== 'charge') return; const s = this.relT != null && this.relT < 0.34; if (s) this.stat.sweet++; this.stam = Math.max(3, this.stam - (s ? 24 : 12)); this.emit('spent', { sweet: s }); this.d = this.R() < 0.5 ? -1 : 1; this.slackT = 0; this.go('swim', { dur: this.span() }); } return; }
      if (m === 'tired') { this.x = to(this.x, 0, 1 - Math.exp(-dt * 4)); this.T = to(this.T, 0.3, 1 - Math.exp(-dt * 5)); if (this.t > L.tired) { this.stam = 42; this.charges = Math.max(0, this.charges - 1); this.emit('missed'); this.go('swim', { dur: this.span() }); } return; }
      if (m === 'lift') { this.T = 0.8; if (this.t > (this.hp ? 2.3 : 1.7)) { if (this.hp <= 0) { this.emit('burst'); return this.go('burst'); } this.stam = 100; this.charges = 0; this.go('swim', { dur: this.span() }); } return; }
      if (m === 'snap') { if (this.t > 1.25) { this.stam = Math.min(100, Math.max(this.stam, 30) + 12); this.T = 0.2; this.slackT = 0; this.bad = 0; this.emit('rehook'); this.go('swim', { dur: this.span() + 0.4 }); } return; }
      if (m === 'burst') { this.T = 0.7; if (this.t > 5.2) this.enter(2); return; }
    }
    span() { const r = this.round; return [1.9, 1.5, 1.15][r] + this.R() * [0.8, 0.7, 0.7][r]; }

    // ── 第二關：被拖著滑水。閃障礙、跳過去、把線收短
    s2(dt, g) {
      const m = this.mode, L = this.L; const cut = m === 'yank' || m === 'over' || m === 'grab'; if (m === 'grab' || m === 'yank') { this.pvx = 0; this.px = to(this.px, 0, 1 - Math.exp(-dt * 4)); }
      this.v = to(this.v, m === 'charge' ? 22 : m === 'yank' ? 7 : 12.5 + this.round * 2, 1 - Math.exp(-dt * 3)); this.s += this.v * dt;
      if (!cut) { this.pvx = to(this.pvx, this.lean * 8.6 * (g ? 1 : 0.3), 1 - Math.exp(-dt * 9)); this.px = clamp(this.px + this.pvx * dt, -C.street, C.street); }
      this.air(dt); this.x = Math.sin(this.s * 0.05) * 0.8;
      // 障礙
      if (m === 'ski' && this.D > C.near + 2.5) while (this.nextRow < this.s + 74) this.row();
      for (const r of this.rows) { if (r.done || r.s > this.s) continue; r.done = true; if (m === 'yank') continue; this.cross(r); if (this.over) return; } this.rows = this.rows.filter((r) => r.s > this.s - 12);
      if (m === 'ski') {
        this.T = to(this.T, g ? 0.48 + Math.abs(this.lean) * 0.1 : 0.12, 1 - Math.exp(-dt * 5)); const lost = this.inv > 0.9; if (g && !lost) this.D -= L.reel * dt * (1 + this.t * 0.012); else this.D = Math.min(C.far + 4, this.D + dt * (lost ? 2 : 1.1));
        if (this.D <= C.near) { this.rows = this.rows.filter((r) => r.s < this.s); this.emit('near'); return this.go('grab'); }
        if (this.rowN >= this.surgeAt() && this.nextRow - this.s > 26 && !this.rows.some((r) => r.s > this.s)) { this.rowN = 0; this.emit('wind'); return this.go('wind'); } return;
      }
      if (m === 'wind') { if (this.t > L.wind) { this.relT = null; this.T = this.touch ? 0.38 : 0.1; this.emit('charge'); this.go('charge', { len: 1.2 }); } return; }
      if (m === 'charge') { if (this.surge(dt, this.len)) { if (this.mode !== 'charge') return; const s = this.relT != null && this.relT < 0.34; if (s) { this.stat.sweet++; this.D -= 3.4; } else this.D -= 1; this.emit('spent', { sweet: s }); this.nextRow = Math.max(this.nextRow, this.s + 20); this.go('ski'); } return; }
      if (m === 'snap') { this.D = Math.min(C.far, this.D + dt * 3); if (this.t > 1.1) { this.T = 0.2; this.nextRow = Math.max(this.nextRow, this.s + 24); this.emit('rehook'); this.go('ski'); } return; }
      if (m === 'grab') { this.T = 0.55; this.D = to(this.D, C.near - 0.6, 1 - Math.exp(-dt * 3)); if (this.t > L.tired + 0.4) { this.D = 15; this.nextRow = this.s + 24; this.emit('missed'); this.go('ski'); } return; }
      if (m === 'yank') { this.T = 0.8; this.D = to(this.D, 5, 1 - Math.exp(-dt * 4)); if (this.t > (this.hp ? 2.3 : 2.6)) { if (this.hp <= 0) return this.enter(3); this.D = C.far - 3; this.nextRow = this.s + 30; this.rowN = 0; this.go('ski'); } }
    }
    surgeAt() { return this.round ? 5 : 4; }
    air(dt) { if (this.py > 0 || this.pvy > 0) { this.pvy -= C.grav * dt; this.py += this.pvy * dt; if (this.py <= 0) { this.py = 0; this.pvy = 0; this.emit('land'); } } }
    row() {
      if (this.rowN >= this.surgeAt()) { this.nextRow = this.s + 74; return; }
      const R = this.R, s = this.nextRow, n = this.rowN, tut = this.round === 0 && this.s < 90; let k; if (tut) k = ['one', 'one', 'low', 'two'][n % 4]; else { const q = R(); k = q < 0.3 ? 'low' : q < 0.55 ? 'one' : 'two'; if (k === 'low' && this.lastK === 'low') k = 'two'; } this.lastK = k;
      let free = [-1, 0, 1]; const r = { s, k, id: (this.rid = (this.rid || 0) + 1), done: false, look: Math.floor(R() * 4) };
      // 留的空位一定跑得到：離上一個空位最多一個車道
      if (k === 'low') { r.block = []; r.free = this.gapAt || 0; } else { const p = this.gapAt || 0, opt = [p - 1, p, p + 1].filter((q) => Math.abs(q) <= 1), f = tut && n < 2 ? (n ? 1 : -1) : opt[Math.floor(R() * opt.length)]; r.free = f; this.gapAt = f; r.block = k === 'two' ? free.filter((q) => q !== f) : [tut ? 0 : [-1, 0, 1].filter((q) => q !== f)[Math.floor(R() * 2)]]; }
      this.rows.push(r); if (R() < 0.55 && k !== 'low') this.rows.push({ s: s + 6, k: 'bonus', x: r.free * C.lane, id: ++this.rid, done: false });
      this.rowN++; this.nextRow += this.v * L2(this, tut);
    }
    cross(r) {
      if (r.k === 'bonus') { if (Math.abs(this.px - r.x) < 1.35) { r.got = true; this.D -= 1.6; this.stat.shrimp++; this.emit('shrimp', { r }); } return; }
      if (r.k === 'low') { if (this.py > 0.42) return this.emit('clear', { r }); r.hit = true; return this.bump(r); }
      if (this.py > 2.2) return; if (r.block.some((b) => Math.abs(this.px - b * C.lane) < 1.32)) { r.hit = true; return this.bump(r); } this.emit('pass', { r });
    }
    bump(r) { if (this.inv > 0) return; this.D = Math.min(C.far, this.D + 2.5); this.hurt(r.k); if (!this.over) this.emit('bump', { r }); }

    // ── 第三關：看牠出哪一招，閃、放、跳；暈了就畫圈把線纏上去
    s3(dt, g) {
      const m = this.mode, L = this.L; this.px = to(this.px, g ? this.lean * 2.3 : 0, 1 - Math.exp(-dt * 12)); this.air(dt); this.out = Math.max(0, this.out - dt * 8);
      if (m === 'rise') { this.T = 0.3; if (this.t > 3.4) this.link(); return; }
      if (m === 'gap') { this.T = to(this.T, g ? 0.45 : 0.15, 1 - Math.exp(-dt * 6)); if (this.t > this.len) { const a = this.list.shift(); if (!a) { this.emit('dizzy'); return this.go('dizzy', { acc: 0, gotW: 0 }); } this.atk = a; this.bs = this.R() < 0.5 ? -1 : 1; const f = a === 'bite' && this.chain > 1 && this.R() < L.feint; this.show = f ? -this.bs : this.bs; this.fake = f; this.emit('tell', { atk: a, side: this.show }); this.go('tell', { len: (L.tell + (this.first3 > 0 ? 0.35 : 0) + (f ? 0.22 : 0)) * (1 - Math.min(0.16, this.chain * 0.04)) }); this.first3 = Math.max(0, (this.first3 ?? 3) - 1); } return; }
      if (m === 'tell') {
        this.T = to(this.T, g ? 0.5 : 0.15, 1 - Math.exp(-dt * 6)); if (this.fake && this.t > this.len * 0.42 && this.show !== this.bs) { this.show = this.bs; this.emit('feint', { d: this.bs }); }
        if (this.t >= this.len) { if (this.atk === 'surge') { this.relT = null; this.T = this.touch ? 0.38 : 0.1; this.emit('charge'); return this.go('charge', { len: 1.05 }); } this.emit('strike', { atk: this.atk, side: this.bs }); this.go('strike', { judged: false }); } return;
      }
      if (m === 'strike') {
        const at = this.atk === 'bite' ? 0.16 : 0.34;
        if (!this.judged && this.t >= at) { this.judged = true; const ok = this.atk === 'bite' ? this.px * this.bs < -0.55 : this.py > 0.35; if (ok) this.emit('dodge', { atk: this.atk, side: this.bs }); else { this.emit('struck', { atk: this.atk, side: this.bs }); this.inv = 0; this.hurt(this.atk); if (this.over) return; } }
        if (this.t > (this.atk === 'bite' ? 0.62 : 0.8)) this.go('gap', { len: 0.3 }); return;
      }
      if (m === 'charge') { if (this.surge(dt, this.len)) { if (this.mode !== 'charge') return; const s = this.relT != null && this.relT < 0.34; if (s) this.stat.sweet++; this.emit('spent', { sweet: s }); this.go('gap', { len: 0.4 }); } return; }
      if (m === 'snap') { if (this.t > 1.1) { this.emit('rehook'); this.go('gap', { len: 0.3 }); } return; }
      if (m === 'dizzy') { this.T = to(this.T, 0.4, 1 - Math.exp(-dt * 6)); if (this.t > L.tired + 1.1) { this.emit('wake', { got: this.gotW }); this.chain++; this.link(); } return; }
      if (m === 'tied') { this.T = 0.5; if (this.t > 1.5) this.go('haul', { load: 0 }); return; }
      if (m === 'haul') { this.load = clamp(this.load + dt * (this.touch ? 0.3 + this.drag * 0.62 : -0.5), 0, 1); this.T = 0.45 + this.load * 0.5; if (this.load >= 0.97 && !this.full) { this.full = true; this.emit('loaded'); } if (this.load < 0.9) this.full = false; return; }
      if (m === 'win') { this.T = 0.6; if (this.t > 5.4) { this.emit('end'); this.go('end'); this.over = false; } }
    }
    link() { const c = this.chain, S = [['bite', 'bite', 'surge'], ['wave', 'bite', 'surge', 'bite'], ['bite', 'wave', 'bite', 'surge', 'bite']]; let l = S[c]; if (!l) { l = []; for (let i = 0; i < 5; i++) l.push(['bite', 'bite', 'wave', 'surge'][Math.floor(this.R() * 4)]); } this.list = l.slice(); this.go('gap', { len: 0.5 }); }
  };
  const L2 = (s, tut) => (tut ? 1.75 : s.round ? 1.2 : 1.42) * s.L.gap + s.R() * 0.15;
})();
