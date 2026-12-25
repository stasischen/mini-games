// node games/dog-run/tools/test-foods.cjs
// 用自動玩家跑一局《汪汪衝馬桶》，檢查每一段（街道、珍奶河、水管、太空）的食物都吃得到，而且能跑到結算。
const { run } = require('./chrome.cjs');
// 在頁面裡跑：追最近的食物、高的就跳、閃開不會彈的障礙、有屁氣就衝
const BOT = `(async () => {
  const g = window.__game; g.start(); let n = 0, tgt = 0; const dt = 1 / 60;
  while (g.st === 'run' && n < 15000) { n++;
    let best = null; for (const f of g.foods) { if (!f.on) continue; const d = f.s - g.s; if (d < 4) continue; if (d > 22) break; if (!best || Math.abs(f.x - g.x) < Math.abs(best.x - g.x)) best = f; }
    if (best) tgt = best.x;
    for (const o of g.obs) { if (!o.on || o.bounce) continue; const d = o.s - g.s; if (d > 2 && d < 16 && Math.abs(o.x - tgt) < 1.6) tgt = o.x + (o.x > 0 ? -3.2 : 3.2); }
    g.steer(tgt);
    for (const f of g.foods) { if (!f.on) continue; const d = f.s - g.s; if (d < 0) continue; if (d > 8) break; if (f.y > 2.4 && Math.abs(f.x - g.x) < 2) { if (g.y <= 0) g.jump(); else if (g.jumps < 2 && g.vy < 1) g.jump(); break; } }
    if (g.gas >= 50) g.doDash();
    g.update(dt); }
  let k = 0; while (g.st !== 'done' && k < 4000) { if (g.st === 'push' && k % 5 === 0) g.tapPush(); g.update(dt); k++; }
  return JSON.stringify({ st: g.st, eaten: g.eaten, total: g.total, sections: g.sections });
})()`;
run(async ({ evaluate, check }) => {
  const r = JSON.parse(await evaluate(BOT));
  check(r.st === 'done', `跑到結算（狀態 ${r.st}）`);
  for (const [key, name] of [['street', '街道'], ['boba', '珍奶河'], ['pipe', '水管'], ['space', '太空']]) {
    const s = r.sections[key];
    if (!s) { check(false, `${name}沒有食物`); continue; }
    check(s[0] >= s[1] * 0.2, `${name}吃到 ${s[0]} / ${s[1]}（至少要兩成）`);
  }
  console.log(`合計吃到 ${r.eaten} / ${r.total}`);
});
