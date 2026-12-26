// 平衡：node bal.mjs 題材 場次,場次 次數 → 三種技巧每場拿到的 raw（不畫畫面）
import { boot } from './play.mjs';
const [, , sub, ns, k = 3, sks = '0.15,0.5,0.85'] = process.argv, o = await boot(390, 844);
await o.p.evaluate(() => { G.snd.play = G.snd.loop = () => {}; });
for (const n of ns.split(',').map(Number)) { const out = []; for (const sk of sks.split(',').map(Number)) { const r = await o.p.evaluate(([n, sub, sk, k]) => { const a = []; for (let i = 0; i < k; i++) { G.api.save.gifts = G.shuf(Object.keys(G.GIFTS), G.seed(i * 9 + n)).filter((q) => q !== 'invoice').slice(0, n); G.api.free(true); G.api.go(n, sub); const b = new Bot(sk, i + 1), L = G.api.live(); till(() => G.api.on() !== 'live' && G.api.on() !== 'count', 170, b); a.push([Math.round(L.raw), L.maxH.toFixed(1), L.miss1, Math.round(L.t), JSON.stringify(L.cnt)]); } return a; }, [n, sub, sk, +k]); r.sort((a, b) => a[0] - b[0]); const m = r[r.length >> 1]; out.push(`${m[0]}(${r[0][0]}-${r[r.length - 1][0]}) ×${m[1]} 錯${m[2]} ${m[3]}s ${m[4]}`); } console.log(sub, n, '\n  ' + out.join('\n  ')); }
console.log('錯誤', o.errs); await o.end();
