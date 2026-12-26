// node games/dog-run/tools/test-foods.cjs
// 用自動玩家跑完每種輪替《汪汪衝馬桶》，檢查每一段（街道、珍奶河、水管、太空、大火鍋、肚子裡）的食物都吃得到，而且能跑到結算。
const { run } = require('./chrome.cjs');
// 在頁面裡跑：追最近的食物、高的就跳、閃開不會彈的障礙、有屁氣就衝
const BOT = `(async () => {
  const g = window.__game; if(g.st==='title') g.start(); else g.reset(true); let n = 0, tgt = 0, potFrames = 0, minGap = Infinity; const dt = 1 / 60;
  while (g.st === 'run' && n < 15000) { n++;
    if (n > 1) minGap = Math.min(minGap, g.girlX - g.x);
    if (g.s >= g.POT0 && g.s < g.POT1) {
      potFrames++;
      // 追落腳點，跳到頂時仍可左右修正。蛋餃會自動彈起。
      const next = g.pads.find(p => p.d > g.s + (g.y <= 0 ? 3 : 0));
      if (next) g.steer(next.m.position.x);
      if (g.y <= 0 && (!next || next.d - g.s <= 14)) g.jump();
      g.update(dt); continue;
    }
    let best = null; for (const f of g.foods) { if (!f.on) continue; const d = f.s - g.s; if (d < 4) continue; if (d > 22) break; if (!best || Math.abs(f.x - g.x) < Math.abs(best.x - g.x)) best = f; }
    if (best) tgt = best.x;
    for (const o of g.obs) { if (!o.on || o.bounce) continue; const d = o.s - g.s; if (d > 2 && d < 16 && Math.abs(o.x - tgt) < 1.6) tgt = o.x + (o.x > 0 ? -3.2 : 3.2); }
    g.steer(tgt);
    for (const f of g.foods) { if (!f.on) continue; const d = f.s - g.s; if (d < 0) continue; if (d > 8) break; if (f.y > 2.4 && Math.abs(f.x - g.x) < 2) { if (g.y <= 0) g.jump(); else if (g.jumps < 2 && g.vy < 1) g.jump(); break; } }
    if (g.gas >= 50 && (g.s < g.POT0 - 200 || g.s > g.POT1)) g.doDash();
    g.update(dt); }
  let k = 0; while (g.st !== 'done' && k < 4000) { if (g.st === 'push' && k % 5 === 0) g.tapPush(); g.update(dt); k++; }
  const swallowed=new Set(g.foods.filter(f=>!f.on && f.s<g.bellyStart).map(f=>f.o.userData.m.name));
  return JSON.stringify({ st: g.st, route:g.route, seconds:g.runT,
    validMeal:g.bellyStats.rolls>0 && g.bellyStats.models.every(k=>swallowed.has(k)), eaten: g.eaten, total: g.total, sections: g.sections, pot: g.potStats,
    length: g.POT1-g.POT0, duration: potFrames*dt, minGap,
    pads: g.pads.length, types: [...new Set(g.pads.map(p => p.kind))].sort(),
    arcs: g.pads.every(p => p.arc.length === 4 && p.arc[2].y > p.arc[1].y && p.arc[1].y > p.arc[0].y && p.arc[2].y > p.arc[3].y),
    sorted: g.foods.every((f,i,a) => !i || a[i-1].s <= f.s) });
})()`;
run(async ({ evaluate, check }) => {
  const expected=[['pipe','belly'],['belly','space'],['pipe','space']];
  check(await evaluate('__game.routeCount')===expected.length,'涵蓋所有路線');
  for(const [index,pair] of expected.entries()){
    const r = JSON.parse(await evaluate(BOT));
    check(r.route===index && Object.keys(r.sections).sort().join()===['street','boba','hotpot',...pair].sort().join(),
      '第 '+(index+1)+' 局 '+pair.join(' → ')+'，跑了 '+r.seconds.toFixed(1)+' 秒');
    check(Object.values(r.sections).reduce((a,v)=>a+v[1],0)===r.total,'分母只算本局食物');
    if(pair.includes('belly')) check(r.validMeal,'肚子裡滾動的都是本局吃過的食物');
    check(r.st === 'done', `跑到結算（狀態 ${r.st}）`);
    for (const [key, name] of [['street', '街道'], ['boba', '珍奶河'], ['pipe', '水管'], ['space', '太空'], ['hotpot', '大火鍋'], ['belly','肚子裡']]) {
      if(!['street','boba','hotpot',...pair].includes(key)) continue;
      const s = r.sections[key];
      if (!s) { check(false, `${name}沒有食物`); continue; }
      check(s[0] >= s[1] * 0.2, `${name}吃到 ${s[0]} / ${s[1]}（至少要兩成）`);
    }
    check(r.sorted, '食物依距離排列');
    check(r.length === 336 && r.pads === 24, '大火鍋 336 公尺、24 個落腳點');
    check(r.duration >= 15 && r.duration <= 20, '大火鍋跑了 ' + r.duration.toFixed(1) + ' 秒');
    check(r.types.join() === 'ball,egg,rice,tofu', '貢丸、蛋餃、米血、豆腐都有出現');
    check(r.arcs && r.sections.hotpot[1] === 96, '每跳四份弧線食物，合計 96 份');
    check(r.pot.landings >= 12 && r.pot.bestStreak >= 3,
      `踩中 ${r.pot.landings} 次，最多連踩 ${r.pot.bestStreak} 次`);
    check(r.minGap >= 1.799, '全程跑步維持橫向間距');
    console.log(`合計吃到 ${r.eaten} / ${r.total}`);
  }
  const miss = JSON.parse(await evaluate(`(() => {
    const g = __game; g.reset(true); g.steer(-5);
    for(let i=0; i<9000 && g.s<=g.POT1; i++) g.update(1/60);
    return JSON.stringify({ caught:g.bellyStats.catches,splashes:g.potStats.splashes, out:g.s>g.POT1 && g.st==='run' });
  })()`));
  check(miss.splashes>0 && miss.out, '重玩踩空會彈起，仍可離開大火鍋');
  check(miss.caught>0 && miss.out,'被屁追上仍能繼續跑');
});
