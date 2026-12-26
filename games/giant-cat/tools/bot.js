// 模擬玩家，全部用手指的方式玩（跟真人走同一條路）。node tools/bot.js 次數 難度 玩家
// 只會一招的：只揮、只踩、只丟、只甩。會想的：新手、一般。亂來的：亂刷（單手亂劃）、亂按（四招亂用）、雙手狂刷
(function () {
  const G = globalThis.G || (globalThis.G = {});
  const gauss = (R) => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.283 * R()), ALL = ['swipe', 'slam', 'toss', 'tail'], pick = (R, a) => a[(R() * a.length) | 0];
  G.BOTS = { 亂刷: { rnd: 1 }, 亂按: { rnd: 2 }, 雙手狂刷: { scrub: 1 }, 只揮: { m: ['swipe'], err: 4, off: 2 }, 只踩: { m: ['slam'], err: 4, off: 2 }, 只丟: { m: ['toss'], err: 4, off: 2 }, 只甩: { m: ['tail'], err: 4, off: 2 }, 新手: { m: ALL, err: 8, off: 3.2, dull: 1.2 }, 一般: { m: ALL, err: 4, off: 1.8, dull: 0.4 } };
  // 複製一份現在的局面，偷偷試打一掌看會倒幾個
  G.tryShot = (sim, a, T = 2.8) => {
    const m = new Map(), s = Object.create(Object.getPrototypeOf(sim)); Object.assign(s, sim); s.items = sim.items.map((p) => { const c = { ...p, q: p.q && p.q.slice(), w: p.w && p.w.slice() }; m.set(p, c); return c; }); s.props = []; s.lo = 0; s.bodies = sim.bodies.map((p) => m.get(p)).filter(Boolean); s.ev = []; s.R = G.rng(5); s.paws = []; s.cam = { ...sim.cam }; s.fish = []; s.bill = {}; s.hold = null; s.grab = null; s.acts = []; s.uses = {}; s.lives = 99;
    const L = s.left, w = s.paw; if (a.m === 'swipe') s.shoot(m.get(a.e), Math.sin(a.an), Math.cos(a.an)); else if (a.m === 'slam') s.slam(a.x, a.s, 6.4, {}); else if (a.m === 'toss') s.toss(m.get(a.e), a.x, a.s); else s.tail(a.dir);
    for (let t = 0; t < T && s.mode === 'aim' && (t < 0.5 || s.bodies.some((b) => b.st === 1 && b.n === s.n) || s.acts.length); t += 1 / 120) { s.step1(1 / 120); if (s.ev.length > 40) s.ev = []; } return (L - s.left) - (w - 1 - s.paw) * 1.5 + (s.left ? 0 : 3);
  };
  G.pickShot = (sim, name, R) => {
    const b = G.BOTS[name], A = sim.items.filter((e) => e.ammo && e.st === 0 && !e.held); if (!A.length) return null; const S = sim.s, free = (x, s) => { const q = sim.proj(x, 3, s); return !sim.under(q[0], q[1]); };
    if (b.rnd) { const m = b.rnd === 1 ? 'swipe' : pick(R, ALL.filter((q) => sim.can(q))), e = pick(R, A); if (m === 'swipe') { const an = R() * 6.283; return { m, e, scr: [Math.sin(an), Math.cos(an)] }; } if (m === 'slam') return { m, x: (R() - 0.5) * 18, s: S + 13 + R() * 19, hold: 0.4 + R() * 0.5 }; if (m === 'toss') return { m, e, x: (R() - 0.5) * 18, s: S + 24 + R() * 28 }; return { m, dir: R() < 0.5 ? 1 : -1 }; }
    const c = [], M = b.m.filter((q) => sim.can(q));
    if (M.includes('swipe')) for (const e of A) for (let i = 0; i < 19; i++) c.push({ m: 'swipe', e, an: -1.2 + (2.4 * (i + R())) / 19 });
    if (M.includes('slam')) for (const x of [-8, -4, 0, 4, 8]) for (const s of [15, 20, 24.5, 28, 32]) if (free(x, S + s)) c.push({ m: 'slam', x, s: S + s });
    if (M.includes('toss')) for (const e of A) for (const x of [-8, -4, 0, 4, 8]) for (const s of [30, 36, 40, 44, 49]) c.push({ m: 'toss', e, x, s: S + s });
    if (M.includes('tail')) c.push({ m: 'tail', dir: 1 }, { m: 'tail', dir: -1 });
    let best = null; for (const a of c) { a.v = G.tryShot(sim, a) + R() * (b.dull || 0.4); if (!best || a.v > best.v) best = a; } if (!best) return null; const o = { ...best };
    if (o.m === 'swipe') { o.an += (gauss(R) * b.err * Math.PI) / 180; o.dir = [Math.sin(o.an), Math.cos(o.an)]; } else if (o.x != null) { o.x += gauss(R) * b.off * 0.6; o.s += gauss(R) * b.off; } return o;
  };
  // 世界方向換成手指在畫面上的方向
  G.toScreen = (sim, shot) => { if (shot.scr) return shot.scr; const p = sim.proj(shot.e.x, 3, shot.e.s).slice(), q = sim.proj(shot.e.x + shot.dir[0] * 2, 3, shot.e.s + shot.dir[1] * 2), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  // 一招換成手指的路：回傳 {i, T, at(t)}
  G.path = (sim, a) => {
    if (a.m === 'swipe') { const d = G.toScreen(sim, a), c = sim.proj(a.e.x, a.e.y, a.e.s).slice(); return { i: a.e.x > 0 ? 1 : 0, T: 0.14, at: (t) => { const u = Math.min(1, t / 0.14) * 0.4 - 0.17; return [c[0] + d[0] * u, c[1] + d[1] * u]; } }; }
    if (a.m === 'slam') { const c = sim.proj(a.x, 3, a.s).slice(); return { i: a.x > 0 ? 1 : 0, T: a.hold || 0.75, at: () => [c[0], c[1]] }; }
    if (a.m === 'toss') { const C = G.CFG, c = sim.proj(a.e.x, a.e.y, a.e.s).slice(), u = Math.max(0, Math.min(1, (a.s - sim.s - C.toss[0]) / C.toss[1])), dy = 0.07 + 0.34 * u, dx = -(a.x - a.e.x) / 42; return { i: a.e.x > 0 ? 1 : 0, T: 0.5, at: (t) => { const k = Math.min(1, t / 0.35); return [c[0] + dx * k, c[1] - dy * k]; } }; }
    return { i: 1, T: 0.42, at: (t) => { const an = -a.dir * (t / 0.4) * 6.6 - 1.57; return [Math.cos(an) * 0.16, -0.5 + Math.sin(an) * 0.16]; } };
  };
  // 每次呼叫走一小步
  G.bot = (sim, name, R) => { let f = null, wait = 0.8, sc = null; const B = G.BOTS[name]; return (dt) => {
    if (sim.mode === 'ready') { if (!f || !f.go) { if ((wait -= dt) > -0.6) return; f = { go: 1, t: 0 }; sim.down(1, 0, -0.4); } else { f.t += dt; sim.move(1, 0, -0.4 + f.t * 2); } return; }
    if (sim.mode !== 'aim') { if (f && f.at) sim.up(f.i); if (sc) { sim.up(0); sim.up(1); } sc = f = null; wait = 0.7; return; }
    if (B.scrub) { if (!sc) { if ((wait -= dt) > 0) return; sc = { t: 0, a: R() * 3.14, w: 16 + R() * 14, l: 0.5 + R() * 1.2 }; for (const i of [0, 1]) sim.down(i, i ? 0.25 : -0.25, -0.1); } sc.t += dt; for (const i of [0, 1]) { const k = Math.sin(sc.t * sc.w + i) * 0.28; sim.move(i, (i ? 0.25 : -0.25) + Math.cos(sc.a) * k, -0.1 + Math.sin(sc.a) * k); } if (sc.t > sc.l) { sim.up(0); sim.up(1); sc = null; wait = 0.15; } return; }
    if (f) { f.t += dt; const q = f.at(Math.min(f.T, f.t)); sim.move(f.i, q[0], q[1]); if (f.t >= f.T) { sim.up(f.i); f = null; wait = 0.35 + R() * 0.3; } return; }
    if (sim.hold || sim.acts.length) return; if ((wait -= dt) > 0 || sim.idle < (B.rnd ? 0 : 0.15) || sim.paw <= 0) return; const s = G.pickShot(sim, name, R); if (!s) return; f = G.path(sim, s); f.t = 0; const q = f.at(0); sim.down(f.i, q[0], q[1]);
  }; };
  // 每個路口單獨試一次，不管前一個過了沒
  G.trial = (sim, n, name, R) => { sim.lives = 99; sim.zoom = 1; sim.enter(n); sim.bodies = []; sim.uses = {}; const b = G.bot(sim, name, R); let t = 0; while (t < 30 && sim.mode === 'aim') { sim.step1(1 / 120); b(1 / 120); t += 1 / 120; } sim.take(); return { ok: sim.mode === 'clear', t, uses: sim.uses, stuck: sim.mode === 'aim' }; };
  if (typeof process !== 'undefined' && process.argv && process.argv[1] && /bot\.js$/.test(process.argv[1])) {
    require('./words.cjs')();
    const fs = require('fs'), path = require('path'); for (const f of ['config', 'sim']) (0, eval)(fs.readFileSync(path.join(__dirname, '../js/' + f + '.js'), 'utf8')); const N = +process.argv[2] || 30, lv = process.argv[3] || 'normal', names = process.argv[4] ? process.argv[4].split(',') : Object.keys(G.BOTS), full = process.argv[5] !== '0';
    for (const name of names) { let runs = 0, tries = 0, fish = 0, time = 0, stuck = 0; const use = {}, st = G.STAGES.map(() => 0), M = G.BOTS[name].m, sim = new G.Sim(lv, 0, 1);
      for (let g = 0; g < N; g++) { const R = G.rng(g * 101 + 7);
        G.STAGES.forEach((q, n) => { if (M && !M.some((m) => G.MOVES.indexOf(m) <= n)) return; const r = G.trial(sim, n, name, R); st[n] += r.ok; stuck += r.stuck; for (const k in r.uses) use[k] = (use[k] || 0) + r.uses[k]; });
        if (full && !(M && M.length === 1) && g < Math.max(4, N / 4)) { runs++; const s = new G.Sim(lv, 0, 1), b = G.bot(s, name, R); let t = 0; while (t < 900 && s.mode !== 'win' && s.mode !== 'over') { s.step1(1 / 120); b(1 / 120); if (s.ev.length > 200) s.take(); t += 1 / 120; } if (s.mode === 'win') { tries += 1; fish += s.fishes; time += t; } } }
      console.log(name.padEnd(5, '　'), '每個路口一次過 %：', st.map((a, i) => (M && !M.some((m) => G.MOVES.indexOf(m) <= i) ? '  -' : String(Math.round((a / N) * 100)).padStart(3))).join(' '), stuck ? '卡住' + stuck : '', runs ? '｜走到港口 ' + Math.round((tries / runs) * 100) + '%' : '', tries ? `魚乾 ${(fish / tries).toFixed(1)}，${(time / tries).toFixed(0)} 秒` : '', JSON.stringify(use)); }
  }
})();
