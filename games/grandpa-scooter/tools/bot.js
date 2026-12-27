// 不開畫面，直接拿規則來試車。node tools/bot.js            看每一關：原廠車、我們想的裝法、亂裝
const fs = require('fs'), vm = require('vm'), path = require('path'), R = path.join(__dirname, '..');
require('./words.cjs')(R); for (const f of ['config', 'sim']) vm.runInThisContext(fs.readFileSync(R + '/js/' + f + '.js', 'utf8'), { filename: f });
const G = globalThis.G;
// 把「裝在哪、朝哪、怎麼綁」變成一台車。at：車身座標
G.make = (who, L) => { const b = []; for (const [k, x, y, a, tie] of L) { const s = G.snap(b, who, x, y); b.push(G.seat({ k, p: s.p, at: s.at, n: s.n, a: a === undefined || a === null ? G.PARTS[k].a0 : a, tie: tie || 0 })); } return b; };
// tap：什麼時候按。(ride)=>要按的零件編號陣列
G.run = (L, b, tap, log) => { const r = new G.Ride(L, b); r.log = []; while (!r.over && r.t < 80) { r.step(1 / 60); if (tap) for (const i of tap(r) || []) r.use(i); for (const e of r.ev) if (log && !/beat|scrape|clunk/.test(e.t)) r.log.push(e.t + (e.i !== undefined ? ':' + b[e.i].k : '') + (e.why || '') + '@' + r.x.toFixed(0) + 'v' + r.vx.toFixed(1)); r.ev.length = 0; } return r; };
G.auto = (r) => { const u = [], R = r.road; r.P.forEach((q) => { if (q.left <= 0 || q.run > 0) return; if (q.k === 'soda') { const p = R.F.ramps.find((p) => r.x > p[0] - 5 && r.x < p[2]); if (p) u.push(q.i); } if (q.k === 'horn') { const o = r.dogs.find((o) => !o.gone && o.x - r.x < 12); if (o) u.push(q.i); } if (q.k === 'broly' && !r.any && r.vy < -2.5) u.push(q.i); }); return u; };
module.exports = G;
if (require.main === module) {
  const T = G.TIES, SOL = {
    soy: [[], [['fan', -1, 0.7]], [['fan', -0.7, 1.2, null, 1]], [['fan', -0.7, 1.2, 180, 1]]],
    hill: [[], [['wheel', -1, 0.55, 0, 2]], [['boom', 0.6, 0.8, 0, 1], ['fan', -0.95, 0.9, 0, 1]], [['wheel', -1, 0.55, 0, 2], ['fan', -0.9, 1, 0, 1]]],
    river: [[], [['wing', 0.5, 0.9, 14, 2], ['wing', -0.7, 1.3, 14, 2], ['fan', -1, 0.6, 0, 1]], [['fan', -1, 0.6, 0, 1], ['soda', 0.1, 0.2, 15, 1]], [['wing', 0.5, 0.9, 10, 2], ['wing', -0.7, 1.3, 10, 2], ['fan', -1, 0.6, 0, 1], ['soda', 0.1, 0.2, 10, 1], ['ball', -0.7, 1.3, 90, 1]]],
    night: [[], [['horn', 0.6, 0.8, 0, 1]], [['horn', 0.6, 0.8, 0, 1], ['fan', -1, 0.6, 0, 1]], [['sign', -1, 0.6, 0, 2], ['neon', 0.1, 0.2, 0, 1], ['neon', -0.7, 0.8, 180, 1], ['pipe', -0.9, 0.5, 170, 1]]],
    rough: [[], [['pipe', -0.9, 0.5, 170, 2], ['wing', -0.7, 1.3, 12, 2]], [['pipe', -0.9, 0.5, 170, 2], ['soda', 0.1, 0.2, 10, 2], ['sign', -0.7, 1.3, 0, 1]]],
    sea: [[], [['wing', 0.5, 0.9, 12, 2], ['wing', -0.9, 0.85, 12, 2]], [['broly', -0.65, 1.7, 90, 2], ['ball', -0.05, 1.8, 90, 1]], [['broly', -0.65, 1.7, 90, 2]]],
  };
  const only = process.argv[2], N = +(process.argv[3] || 150);
  for (const L of G.LEVELS) { if (only && L.id !== only) continue; const rd = G.road(L.road); console.log('\n' + L.name, '終點', rd.goal.toFixed(0)); SOL[L.id].forEach((s) => { const r = G.run(L, G.make(L.who, s), G.auto, 1); console.log(' ', s.map((q) => q[0] + (q[3] ?? '') + T[q[4] || 0].id[0]).join('+') || '原廠', '→', r.over, r.x.toFixed(1), 't' + r.t.toFixed(1), '氣勢' + r.swag, r.log.slice(0, 9).join(' ')); });
    const rnd = G.rng(99); let w = 0, wn = 0; const C = {}; for (let i = 0; i < N; i++) { const b = [], tl = { ...L.ties }, ks = []; for (const k in L.parts) for (let j = 0; j < L.parts[k]; j++) if (rnd() < 0.55) ks.push(k); for (const k of ks) { let tie = 0; if (tl.bolt && rnd() < 0.5) { tie = 2; tl.bolt--; } else if (tl.zip && rnd() < 0.7) { tie = 1; tl.zip--; } const s = G.snap(b, L.who, -1 + rnd() * 1.8, 0.2 + rnd() * 1.5); b.push(G.seat({ k, p: s.p, at: s.at, n: s.n, a: G.PARTS[k].a0, tie })); } const r = G.run(L, b, G.auto); C[r.over] = (C[r.over] || 0) + 1; } console.log('  亂裝（角度不轉）', JSON.stringify(C)); }
}
