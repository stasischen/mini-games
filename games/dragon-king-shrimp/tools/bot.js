// 模擬玩家。node tools/bot.js 場數 ；看每一種人過不過得了、花多久
require('./words.cjs')(process.env.ROOT);
const path = require('path'), R = process.env.ROOT || path.join(__dirname, '..'); for (const f of ['config', 'gest', 'sim']) require(R + '/js/' + f + '.js'); const G = globalThis.G;
// 都用真的手勢辨認（gest.js），手指的位置自己算
const W = 390, H = 844;
const kinds = {
  '新手': { react: 0.42, err: 0.12, slip: 0.18, style: 'mix' }, '一般': { react: 0.3, err: 0.05, slip: 0.07, style: 'hold' }, '高手': { react: 0.2, err: 0.01, slip: 0.01, style: 'hold' }, '一下一下劃': { react: 0.34, err: 0.05, slip: 0.08, style: 'swipe' },
  '亂劃': { mash: 'swipe' }, '狂點': { mash: 'tap' }, '一直按著': { mash: 'hold' }, '一直往上甩': { mash: 'up' }, '一直畫圈': { mash: 'circle' }, '不動': { mash: 'none' } };
function play(level, kind, seed, from = 1) {
  const rnd = G.rng(seed), k = kinds[kind], log = []; let tries = 0, s, stage = from, t = 0, tot = 0; const res = { win: false, stage: [], tries: 0, time: 0 };
  while (tries < 25) {
    s = new G.Sim(level, stage, rnd, 0); const g = new G.Gest((e, v) => e === 'turn' ? s.turn(v) : s.flick(v, e === 'rise')); let q = [], seen = null, seenT = 0, act = null, actT = 0, fx = W / 2, fy = H * 0.7, dn = false; t = 0; let ph = 0, st0 = 0;
    const down = (x, y) => { if (!dn) { g.start(1, x, y, t * 1000); dn = true; } fx = x; fy = y; }, mv = (x, y) => { fx = x; fy = y; if (dn) g.move(1, x, y, t * 1000); }, up = () => { if (dn) g.end(1); dn = false; };
    let plan = null;
    while (t < 400) {
      t += 1 / 60;
      if (k.mash) { ph += 1 / 60; const a = Math.floor(ph / 0.16), u = (ph / 0.16) % 1;
        if (k.mash === 'swipe') { if (u < 0.1) { up(); this.a = rnd() * 6.28; down(W / 2, H * 0.6); } mv(W / 2 + Math.cos(this.a) * u * 150, H * 0.6 + Math.sin(this.a) * u * 150); }
        else if (k.mash === 'tap') { if (u < 0.5) down(W * 0.5 + (a % 2 ? 90 : -90), H * 0.7); else up(); } else if (k.mash === 'hold') down(W * 0.2, H * 0.7); else if (k.mash === 'up') { if (u < 0.1) { up(); down(W / 2, H * 0.8); } mv(W / 2, H * 0.8 - u * 200); } else if (k.mash === 'circle') { const an = ph * 12; if (!dn) down(W / 2 + 90, H * 0.6); mv(W / 2 + Math.cos(an) * 90, H * 0.6 + Math.sin(an) * 90); } }
      else {
        let c = s.cue; if (c === 'ready') c = 'keep'; if (c !== seen) { seen = c; seenT = t; plan = null; } if (t - seenT > k.react + (rnd() - 0.5) * 0.02 || plan) { if (!plan) { let w = c; if (rnd() < k.err && (c === 'left' || c === 'right')) w = c === 'left' ? 'right' : 'left'; plan = { c: w, t0: t, slip: rnd() < k.slip ? 0.3 : 0, fix: rnd() * 0.6 + 0.4 }; } }
        if (plan && plan.t0 + plan.slip <= t) { let c = plan.c, u = t - plan.t0 - plan.slip; if ((c === 'left' || c === 'right') && c !== seen && u > plan.fix && (seen === 'left' || seen === 'right')) c = plan.c = seen;
          if (c === 'left' || c === 'right') { const d = c === 'left' ? -1 : 1; if (k.style === 'swipe') { const p = u % 0.4; if (p < 0.02) { up(); down(W / 2 - d * 20, H * 0.7); } if (p < 0.24) mv(W / 2 + d * (p / 0.24) * 90, H * 0.7); else up(); } else { if (!dn) down(W / 2, H * 0.7); mv(fx + (W / 2 + d * 110 - fx) * 0.2, fy); } }
          else if (c === 'release') { if (dn) up(); } else if (c === 'up' || c === 'jump') { const p = u % 0.55; if (p < 0.03 && dn && fy < H * 0.5) up(); if (!dn) down(W / 2, H * 0.78); if (p < 0.16) mv(fx, fy - 26); else if (p > 0.45) { up(); } }
          else if (c === 'circle') { const an = u * (kind === '新手' ? 6 : 8); if (!dn) down(W / 2 + 80, H * 0.55); mv(W / 2 + Math.cos(an) * 80, H * 0.55 + Math.sin(an) * 60); } else if (c === 'down') { if (!dn) down(W / 2, H * 0.5); mv(W / 2, Math.min(H * 0.85, fy + 8)); }
          else if (c === 'steer') { const r = s.rows.find((r) => r.s > s.s && r.k !== 'low' && r.k !== 'bonus'); const x = r && r.s - s.s < s.v * 1.6 ? r.free * G.CFG.lane : 0, e = x - s.px; if (!dn) down(W / 2, H * 0.7); const des = Math.abs(e) < 0.5 ? 0 : Math.max(-1, Math.min(1, e)); if (g.f) { g.f.moved = true; const tx = g.f.ax + des * 55 * (rnd() < k.err ? -0.4 : 1); mv(fx + (tx - fx) * 0.35, H * 0.7); } } } }
      if (dn) mv(fx + (rnd() - 0.5) * 3, fy + (rnd() - 0.5) * 3);
      s.touch = g.touch; s.want = g.lean; s.drag = g.drag; for (let i = 0; i < 2; i++) s.step(1 / 120); for (const e of s.take()) { if (e.type === 'stage' && e.n > stage) { res.stage.push([stage, t - st0, s.stat.snap + s.stat.hit]); st0 = t; stage = e.n; s.stat.snap = s.stat.hit = 0; } }
      if (s.over || s.mode === 'end') break;
    }
    tot += t; if (s.mode === 'end') { res.stage.push([3, t - st0, s.stat.snap + s.stat.hit]); res.win = true; break; } tries++; if (t >= 400) break;
  }
  res.tries = tries; res.time = tot; res.at = stage; return res;
}
module.exports = { play, kinds };
if (require.main === module) { const N = +process.argv[2] || 30; for (const lv of (process.argv[3] || 'normal').split(',')) for (const kd in kinds) { const r = [...Array(N)].map((_, i) => play.call({}, lv, kd, i * 77 + 5)), avg = (f, a = r) => (a.length ? (a.reduce((q, x) => q + f(x), 0) / a.length).toFixed(1) : '-'), w = r.filter((x) => x.win); const S = [1, 2, 3].map((n) => { const a = r.flatMap((x) => x.stage.filter((q) => q[0] === n)); return `第${n}關 ${a.length ? (a.reduce((p, q) => p + q[1], 0) / a.length).toFixed(0) + '秒 失' + (a.reduce((p, q) => p + q[2], 0) / a.length).toFixed(1) : '沒過'}`; }); console.log(G.LEVELS[lv].name, kd.padEnd(6, '　'), '通關', Math.round((w.length / N) * 100) + '%', '一次就過', Math.round((w.filter((x) => !x.tries).length / N) * 100) + '%', '重來', avg((x) => x.tries), '總秒數', avg((x) => x.time, w), S.join('，'), '卡在', avg((x) => x.at)); } }
