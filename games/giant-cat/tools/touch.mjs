// 手勢認不認得出來：真的觸控（瀏覽器層），像人手一樣會抖、快慢不一。node touch.mjs 寬 高 每招幾次
import { open } from './look.mjs'; const [, , w = 390, h = 844, N = 14, only = ''] = process.argv, o = await open(w, h), { p, cx } = o, cd = await cx.newCDPSession(p), T = (type, pts) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
await p.evaluate(() => { G.view.draw = () => {}; const F = G.view.frame; let nf = 0; G.view.frame = function (...a) { if (nf++ < 3) F.apply(this, a); }; G.api.begin(8); }); await p.waitForTimeout(600); const R = Math.random, rr = (a, b) => a + R() * (b - a), W = +w, H = +h;
const sl = (ms) => new Promise((r) => setTimeout(r, ms));
// 觸控事件不等回應就接著送，才會跟真手指一樣密（一格畫面裡有好幾點，靠合併事件補回來）
const path = async (P, ms, hold0 = 0, hold1 = 0) => { const j = () => rr(-1.4, 1.4), Q = [T('touchStart', [{ x: P[0][0], y: P[0][1], id: 1 }])]; if (hold0) { await Q[0]; await sl(hold0); } const t0 = Date.now(); for (;;) { const u = Math.min(1, (Date.now() - t0) / ms), k = u * (P.length - 1), i = Math.min(P.length - 2, Math.floor(k)), f = k - i; Q.push(T('touchMove', [{ x: P[i][0] + (P[i + 1][0] - P[i][0]) * f + j(), y: P[i][1] + (P[i + 1][1] - P[i][1]) * f + j(), id: 1 }])); if (u >= 1) break; await sl(8); } await Promise.all(Q); if (hold1) await sl(hold1); const lab = await p.evaluate(() => { const r = document.getElementById('read'); return r.classList.contains('on') ? r.textContent : ''; }); await T('touchEnd', []); return lab; };
const pos = (f) => p.evaluate((f) => { const L = G.sim.items.filter((e) => e.st === 0 && (f === 'roof' ? e.k === 'big' : f === 'ammo' ? e.ammo : e.goal)), e = L[Math.floor(Math.random() * L.length)], q = G.view.project(e.x, e.y + (f === 'goal' ? 4 : 0), e.s, G.sim); return [q.x, q.y]; }, f);
const ring = (cx0, cy, r, dir, turns, sq = 1, a0 = R() * 6.28) => Array.from({ length: 41 }, (_, i) => { const a = a0 + (dir * turns * 6.283 * i) / 40, g = r * (1 + 0.12 * Math.sin(i * 0.4)); return [cx0 + Math.cos(a) * g, cy + Math.sin(a) * g * sq]; });
const C = {
  '揮：直直往上': ['swipe', async () => { const a = await pos('ammo'); return path([[a[0] + rr(-10, 10), a[1] + rr(20, 80)], [a[0] + rr(-30, 30), a[1] - rr(90, 170)]], rr(90, 200)); }],
  '揮：斜的、彎的': ['swipe', async () => { const a = await pos('ammo'), d = R() < 0.5 ? -1 : 1; return path([[a[0] - d * rr(30, 60), a[1] + rr(10, 50)], [a[0] + d * 10, a[1] - 20], [a[0] + d * rr(60, 110), a[1] - rr(60, 130)]], rr(120, 260)); }],
  '揮：先按著想一下再劃': ['swipe', async () => { const a = await pos('ammo'); return path([[a[0], a[1] + 20], [a[0] + rr(-40, 40), a[1] - rr(100, 160)]], rr(120, 200), rr(150, 260)); }],
  '重踩：按住放手': ['slam', async () => { const a = await pos('goal'); return path([a, [a[0] + rr(-6, 6), a[1] + rr(-6, 6)]], rr(450, 700)); }],
  '重踩：按住再移過去': ['slam', async () => { const a = await pos('goal'); return path([[a[0] - 30, a[1] + 10], [a[0] + 20, a[1] - 10]], 500, 450, 200); }],
  '丟：往下拉再放': ['toss', async () => { const a = await pos('roof'); return path([a, [a[0] + rr(-20, 20), a[1] + rr(50, 90)], [a[0] + rr(-50, 50), a[1] + rr(110, 170)]], rr(260, 600), 0, rr(60, 300)); }],
  '丟：先抓住停一下再拉': ['toss', async () => { const a = await pos('roof'); return path([a, [a[0] + rr(-40, 40), a[1] + rr(100, 160)]], rr(300, 500), rr(250, 600), rr(60, 300)); }],
  '甩尾：中圈': ['tail', async () => path(ring(W / 2, H * 0.5, rr(60, 85), R() < 0.5 ? 1 : -1, 1.15), rr(450, 850))],
  '甩尾：小圈': ['tail', async () => path(ring(W * rr(0.35, 0.65), H * rr(0.42, 0.6), rr(38, 50), R() < 0.5 ? 1 : -1, 1.2), rr(380, 650))],
  '甩尾：大圈、扁圈': ['tail', async () => path(ring(W / 2, H * 0.52, rr(100, 130), R() < 0.5 ? 1 : -1, 1.1, rr(0.6, 1)), rr(600, 1100))],
  '點一下': ['', async () => { const a = await pos('ammo'); return path([a, a], 60); }],
};
for (let i = 0; i < 2; i++) await path([[60, 300], [60, 330]], 400); // 暖身
let bad = 0; for (const [n, [want, f]] of Object.entries(C).filter(([n]) => !only || n.includes(only))) { const M = {}, L = {}; let good = 0; for (let i = 0; i < +N; i++) { await p.evaluate(() => { G.sim.mode === 'aim' || 0; G.sim.n = 8; G.sim.q = G.STAGES[8]; G.sim.s = G.STAGES[8].s; G.sim.lives = 9; G.sim.fails = 0; G.sim.reset(false); G.sim.uses = {}; }); await p.waitForTimeout(90); const lab = await f(); await p.waitForTimeout(260); const u = await p.evaluate(() => Object.keys(G.sim.uses).join('+')); M[u || '沒出招'] = (M[u || '沒出招'] || 0) + 1; if (want && lab) L[lab] = (L[lab] || 0) + 1; if (u === want) good++; } if (good < N * 0.9) bad++; console.log(good >= N * 0.9 ? '好' : '壞', n, good + '/' + N, JSON.stringify(M), JSON.stringify(L)); }
console.log('錯誤', o.errs, '不及格', bad); await o.end();
