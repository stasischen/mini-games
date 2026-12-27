(function initSurvivorFile() {
  if (globalThis.mgLoadBlocked) return;
  if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor')) {
    globalThis.resumeSurvivor = initSurvivorFile;
    document.write('<script src="startup.js"><\/script>');
    return;
  }
// 可移植純函式：輸入目前作品與招式 id，回傳可序列化資料；時間皆為秒。
globalThis.SurvivorPracticeRules = (() => {
  const phases=['windup','active','recovery','cooldown'];
  const labels=[MGI18N.t('practice-rules.labels4'),MGI18N.t('practice-rules.labels3'),MGI18N.t('practice-rules.labels2'),MGI18N.t('practice-rules.labels')];
  const colors=['#efc94e','#ed5966','#6ac68a','#8493a2'];
  const seconds=n=>String(Number(n.toFixed(3)));
  function moves(data) {
    return [{id:'water-ball',name:MGI18N.t('practice-rules.name3'),icon:'big-water',kind:'weapon'},
      {id:'candy-sword',name:MGI18N.t('practice-rules.name2'),icon:'candy-sword',kind:'weapon'},
      {id:'candy-hammer',name:MGI18N.t('practice-rules.name'),icon:'candy-hammer',kind:'weapon'},
      {id:'item-wall',name:data.cards.find(c=>c.id==='item-wall').name,icon:'item-wall',kind:'weapon'},
      ...['pudding','mushroom','fairy','donut','pop-candy'].map(id=>({id,name:data.enemies.find(e=>e.id===id).name,icon:'monster',kind:'enemy'}))];
  }
  function model(data,id) {
    const move=moves(data).find(m=>m.id===id)||{id,name:data.enemies.find(e=>e.id===id).name,kind:'enemy'}, t=data.tuning, p=data.pacing;
    if(move.kind==='weapon') {
      const w=data.weapons.find(w=>w.id===(id==='item-wall'?'water-ball':id));
      const interval=w.kind==='melee'?w.interval:t.shotInterval;
      // 手動普攻顯示共用時機；自動模式紅段仍代表攻擊間隔。
      return {...move,enabled:true,windup:0,active:interval,recovery:0,cooldown:0,...(data.attackMode==='manual'?w.timing:{}),
        damage:t.projectileDamage*(w.damageMultiplier||1),shape:w.kind==='melee'?(w.baseShape==='line'?'line':'sector'):'projectiles',
        chargeShape:w.chargeShape,chargeStun:w.chargeStun,direction:w.direction,comboEvery:w.comboEvery,chargeSeconds:w.chargeSeconds,comboReset:w.comboReset,comboMultiplier:w.comboMultiplier,chargeMultiplier:w.chargeMultiplier,radius:w.radius,angle:w.arcDegrees,spinEvery:w.id==='candy-hammer' && w.comboEnabled?w.comboEvery:0,interval,
        speed:t.projectileSpeed,length:data.build.shotRange,push:w.push||0,
        wavePush:id==='item-wall'?data.neutralRules.wavePush:0,
        waveDamage:id==='item-wall'?data.neutralRules.waveDamage:0};
    }
    const e=data.enemies.find(e=>e.id===id);
    if(e.phaseAttack.enabled) return {...move,...e.phaseAttack,...e.phaseAttack.timing,legacy:false};
    // 這兩招在正式遊戲仍為舊招式：不捏造收招時間；冷卻照引擎原值。
    if(e.behavior==='charger') return {...move,enabled:true,legacy:true,windup:p.warning,active:p.chargeSeconds,recovery:0,cooldown:3,shape:'charge',length:p.chargeSpeed*p.chargeSeconds,radius:e.radius,speed:p.chargeSpeed,damage:data.bodyContact.pushOnly?0:e.damage*data.bodyContact.damageScale};
    if(e.behavior==='bomber') return {...move,enabled:true,legacy:true,windup:p.fuseSeconds,active:0,recovery:0,cooldown:0,shape:'blast',radius:p.blastRadius,damage:p.blastDamage};
    return {...move,basic:['projectile','aoe'].includes(e.attack.type),enabled:false,windup:0,active:0,recovery:0,cooldown:0,shape:'none',damage:0};
  }
  function timeline(config,phase,left) {
    let total=0;
    const segments=phases.map((id,i)=>{const duration=Math.max(0,config[id]||0),start=total;total+=duration;return {id,label:labels[i],color:colors[i],duration,start,end:total};});
    const current=segments.find(s=>s.id===phase);
    const elapsed=current?current.start+Math.max(0,Math.min(current.duration,current.duration-left)):0;
    return {segments,total,elapsed,progress:total?elapsed/total:0,phase:current?current.id:'ready'};
  }
  function describe(c) {
    if(!c.enabled) return MGI18N.t(c.basic?'practice.basic':'practice.passive', survivorArgs({ name: c.name }));
    const shapes={sector:MGI18N.t('practice-rules.sector2', survivorArgs({ angle: c.angle })),circle:MGI18N.t('practice-rules.circle', survivorArgs({ radius: c.radius })),ring:MGI18N.t('practice-rules.ring', survivorArgs({ innerRadius: c.innerRadius, radius: c.radius })),
      line:MGI18N.t('practice-rules.line2', survivorArgs({ length: c.length, radius: c.radius*2 })),projectiles:c.radial?MGI18N.t('practice-rules.projectiles2', survivorArgs({ count: c.count, gapDegrees: c.gapDegrees, speed: c.speed, length: c.length })):MGI18N.t('practice-rules.projectiles', survivorArgs({ speed: c.speed, length: c.length })),
      charge:MGI18N.t('practice-rules.charge', survivorArgs({ length: c.length, speed: c.speed })),blast:MGI18N.t('practice-rules.blast', survivorArgs({ radius: c.radius }))};
    return MGI18N.t('practice.move', survivorArgs({ name: c.name, map: phases.map(p=>seconds(c[p]||0)+'s').join(' → '), shape: shapes[c.shape], damage: seconds(c.damage), push: c.push?MGI18N.t('practice.push', survivorArgs({ push: c.push })):'', spinEvery: c.spinEvery?MGI18N.t('practice.spin', survivorArgs({ spinEvery: c.spinEvery })):'', wavePush: c.wavePush?MGI18N.t('practice.wave', survivorArgs({ wavePush: c.wavePush, waveDamage: c.waveDamage })):'', legacy: c.legacy?MGI18N.t('practice.legacy'):'', kind: c.kind==='weapon'?MGI18N.t('practice.combo', survivorArgs({ comboEvery: c.comboEvery, comboMultiplier: c.comboMultiplier, comboReset: c.comboReset, chargeSeconds: c.chargeSeconds, chargeMultiplier: c.chargeMultiplier, chargeShape: {line:MGI18N.t('practice-rules.line'),sector:MGI18N.t('practice-rules.sector'),projectile:MGI18N.t('practice-rules.projectile')}[c.chargeShape], chargeStun: c.chargeStun?MGI18N.t('practice.stun', survivorArgs({ chargeStun: c.chargeStun })):"" })):'' }));
  }
  // 輸入上一輪統計與是否命中；一輪只能由接合層結算一次。
  function score(stats, hit) {
    return {dodged:stats.dodged+(hit?0:1),hit:stats.hit+(hit?1:0),streak:hit?0:stats.streak+1};
  }
  function windup(base, round, fast) { return base*(fast?Math.max(.25,Math.pow(.92,round)):1); }
  return {moves,model,timeline,describe,score,windup};
})();
})();
