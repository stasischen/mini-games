if (!globalThis.mgLoadBlocked) {
if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor'))
  document.write('<script src="startup.js"><\/script>');
// 展示共用入口：同時只保留一個沙盒；文字從目前作品的積木與數值產生。
(function () {
  'use strict';
  let active = null, refreshTimer = null;
  const debugMemory={};
  function effectDescription(e, data, level) {
    const r=data.schoolRules, q=data.neutralRules;
    const t = data.tuning, b = data.build, n = Math.min(5, level * (e.power || 1));
    if (e.feature) {
      const recipes = {
        'wind-blade':()=>MGI18N.t('preview.wind-blade', survivorArgs({ windBladeRange: r.windBladeRange, round: Math.round(r.windBladeDamage*100) })),
        'wind-gust':()=>MGI18N.t('preview.wind-gust', survivorArgs({ gustSeconds: r.gustSeconds, gustRadius: r.gustRadius, gustPush: r.gustPush })),
        'wind-refund':()=>MGI18N.t('preview.wind-refund', survivorArgs({ refundCharge: r.refundCharge })),
        'wind-light':()=>MGI18N.t('preview.wind-light', survivorArgs({ round: Math.round(r.lightSpeed*n*100), round2: Math.round(r.lightMagnet*n*100) })),
        'wind-eye':()=>MGI18N.t('preview.wind-eye', survivorArgs({ eyeWait: r.eyeWait, eyeRadius: r.eyeRadius, eyePush: r.eyePush })),
        'item-wall':()=>MGI18N.t('preview.item-wall', survivorArgs({ wavePush: q.wavePush, waveDamage: q.waveDamage, waveCooldown: q.waveCooldown })),
        'item-candy':()=>MGI18N.t('preview.item-candy', survivorArgs({ round: Math.round(q.bombChance*100), bombDelay: q.bombDelay, bombRadius: q.bombRadius, bombDamage: q.bombDamage })),
        'item-bird':()=>MGI18N.t('preview.item-bird', survivorArgs({ birdRadius: q.birdRadius, birdSeconds: q.birdSeconds, birdReach: q.birdReach, birdDamage: q.birdDamage })),
        'item-bank':()=>MGI18N.t('preview.item-bank', survivorArgs({ bankEvery: q.bankEvery, bankStep: q.bankStep*100, bankCap: q.bankCap*100 })),
        'item-split':()=>MGI18N.t('preview.item-split', survivorArgs({ splitDamage: q.splitDamage*100 })),
        'item-magnet':()=>MGI18N.t('preview.item-magnet', survivorArgs({ magnetMultiplier: q.magnetMultiplier })),
        'item-crown':()=>MGI18N.t('preview.item-crown', survivorArgs({ crownDamage: q.crownDamage*100, crownHealth: q.crownHealth })),
        'item-clover':()=>MGI18N.t('preview.item-clover', survivorArgs({ luckyRareMultiplier: q.luckyRareMultiplier })),
        'item-rear':()=>MGI18N.t('preview.item-rear'),
        'item-cookie':()=>MGI18N.t('preview.item-cookie', survivorArgs({ cookieKills: q.cookieKills, ceil: Math.ceil(t.playerHealth/20) })),
        'big-water': () => MGI18N.t('preview.big-water', survivorArgs({ round: Math.round(t.waterSizePerLevel*n*100) })),
        'rapid-water': () => MGI18N.t('preview.rapid-water', survivorArgs({ max: Math.max(.12,t.shotInterval*(1-t.fireRateReduction*n)).toFixed(2) })),
        'multi-water': () => MGI18N.t('preview.multi-water', survivorArgs({ value: 1+n })),
        'onion-dash': () => MGI18N.t('preview.onion-dash', survivorArgs({ round: Math.round(t.moveSpeedPerLevel*n*100) })),
        'bubble-shield': () => MGI18N.t('preview.bubble-shield', survivorArgs({ shieldHealthDivisor: Math.ceil(t.playerHealth/b.shieldHealthDivisor) })),
        'gem-magnet': () => MGI18N.t('preview.gem-magnet', survivorArgs({ round: Math.round(t.gemPullRadius*(1+t.magnetPerLevel*n)) })),
        'piercing-water': () => MGI18N.t('preview.piercing-water', survivorArgs({ value: n })),
        'splash-water': () => MGI18N.t('preview.splash-water', survivorArgs({ splashBaseRadius: t.splashBaseRadius+t.splashPerLevel*n })),
        'auto-heal': () => MGI18N.t('preview.auto-heal', survivorArgs({ autoHealSeconds: (t.autoHealSeconds*Math.pow(b.healIntervalMultiplier,n-1)).toFixed(1), ceil: Math.ceil(t.playerHealth/20) })),
        'water-attack': () => MGI18N.t('preview.water-attack', survivorArgs({ splashBaseRadius: t.splashBaseRadius+t.splashPerLevel*n })),
        'water-skill': () => MGI18N.t('preview.water-skill', survivorArgs({ slowSeconds: b.slowSeconds })),
        'water-dash': () => MGI18N.t('preview.water-dash', survivorArgs({ round: Math.round(b.slowMultiplier*100) })),
        'water-drop': () => MGI18N.t('preview.water-drop', survivorArgs({ bigDropEvery: data.schoolRules.bigDropEvery, bigDropSize: data.schoolRules.bigDropSize, bigDropDamage: data.schoolRules.bigDropDamage, bigDropPush: data.schoolRules.bigDropPush })),
        'water-fountain': () => MGI18N.t('preview.water-fountain', survivorArgs({ fountainSeconds: data.schoolRules.fountainSeconds, fountainRadius: data.schoolRules.fountainRadius, fountainPush: data.schoolRules.fountainPush })),
        'water-bubble': () => MGI18N.t('preview.water-bubble'),
        'water-wet': () => MGI18N.t('preview.water-wet', survivorArgs({ round: Math.round(data.schoolRules.wetDamage*100) })),
        'water-rain': () => MGI18N.t('preview.water-rain', survivorArgs({ rainSeconds: data.schoolRules.rainSeconds, rainDuration: data.schoolRules.rainDuration })),
        'water-ultimate': () => MGI18N.t('preview.water-ultimate', survivorArgs({ ultimateSeconds: b.ultimateSeconds })),
        'wind-attack': () => MGI18N.t('preview.wind-attack', survivorArgs({ round: Math.round(b.windSpeed*100) })),
        'wind-dash': () => MGI18N.t('preview.wind-dash', survivorArgs({ pushDistance: b.pushDistance })),
        'wind-speed': () => MGI18N.t('preview.wind-speed', survivorArgs({ round: Math.round(b.movingRate*100) })),
        'wind-ultimate': () => MGI18N.t('preview.wind-ultimate', survivorArgs({ tornadoTick: b.tornadoTick })),
        'thunder-attack': () => MGI18N.t('preview.thunder-attack', survivorArgs({ chainRadius: b.chainRadius })),
        'thunder-skill': () => MGI18N.t('preview.thunder-skill', survivorArgs({ stunSeconds: b.stunSeconds })),
        'thunder-counter': () => MGI18N.t('preview.thunder-counter', survivorArgs({ counterRadius: b.counterRadius })),
        'thunder-ultimate': () => MGI18N.t('preview.thunder-ultimate', survivorArgs({ cloudSeconds: b.cloudSeconds })),
        'fusion-puddle': () => MGI18N.t('preview.fusion-puddle'),
        'fusion-storm': () => MGI18N.t('preview.fusion-storm'),
        'thunder-charge': () => MGI18N.t('preview.thunder-charge', survivorArgs({ chargeKills: data.schoolRules.chargeKills, chargeDamage: data.schoolRules.chargeDamage })),
        'thunder-rod': () => MGI18N.t('preview.thunder-rod', survivorArgs({ rodSeconds: data.schoolRules.rodSeconds, rodRadius: data.schoolRules.rodRadius, rodTick: data.schoolRules.rodTick, rodDamage: data.schoolRules.rodDamage })),
        'thunder-step': () => MGI18N.t('preview.thunder-step', survivorArgs({ thunderStepStun: data.schoolRules.thunderStepStun })),
        'thunder-static': () => MGI18N.t('preview.thunder-static', survivorArgs({ staticSeconds: data.schoolRules.staticSeconds, staticDamage: data.schoolRules.staticDamage })),
        'thunder-super': () => MGI18N.t('preview.thunder-super', survivorArgs({ superconductorJumps: data.schoolRules.superconductorJumps })),
        'fusion-dash': () => MGI18N.t('preview.fusion-dash', survivorArgs({ chainRadius: b.chainRadius }))
      };
      return recipes[e.feature] ? recipes[e.feature]() : (data.cards.find(c=>c.id===e.feature)||{}).description || MGI18N.t('preview.effectDescription');
    }
    const trigger = {hit:MGI18N.t('preview.hit'),skill:MGI18N.t('preview.skill'),dash:MGI18N.t('preview.dash2'),interval:MGI18N.t('preview.interval', survivorArgs({ interval: e.interval }))}[e.trigger];
    const words = {
      projectile:MGI18N.t('preview.projectile', survivorArgs({ count: e.count, min: Math.min(600,e.damage*level) })),
      aoe:MGI18N.t('preview.aoe', survivorArgs({ radius: e.radius, min: Math.min(600,e.damage*level) })),
      chain:MGI18N.t('preview.chain', survivorArgs({ count: e.count, radius: e.radius })),
      'dash-trail':MGI18N.t('preview.dash-trail', survivorArgs({ duration: e.duration, radius: e.radius })),
      slow:MGI18N.t('preview.slow', survivorArgs({ radius: e.radius, round: Math.round(e.multiplier*100), duration: e.duration })),
      stun:MGI18N.t('preview.stun', survivorArgs({ radius: e.radius, duration: e.duration })),
      knockback:MGI18N.t('preview.knockback3', survivorArgs({ radius: e.radius, distance: e.distance < 0 ? MGI18N.t('preview.knockback2') : MGI18N.t('preview.knockback'), distance2: Math.abs(e.distance) })),
      summon:MGI18N.t('preview.summon2', survivorArgs({ duration: e.duration, count: e.count })),
      'ring-with-gap':MGI18N.t('preview.ring-with-gap', survivorArgs({ radius: e.radius, round: Math.round(e.gap*180/Math.PI) }))
    };
    return trigger + '，' + words[e.type] + '。';
  }
  function describe(data, spec) {
    if (spec.kind === 'move') {
      const m = data.boss.moves.find(m => m.id === spec.id);
      const count=Math.min(10,m.count+m.phaseCount*3);
      const words = {leap:MGI18N.t('preview.leap'),sniper:MGI18N.t('preview.sniper', survivorArgs({ speed: m.speed })),barriers:MGI18N.t('preview.barriers', survivorArgs({ duration: m.duration })),combo:MGI18N.t('preview.combo'),tracking:MGI18N.t('preview.tracking', survivorArgs({ trackingSeconds: data.boss.combat.trackingSeconds, lockSeconds: data.boss.combat.lockSeconds })),wall:MGI18N.t('preview.wall'),cage:MGI18N.t('preview.cage'),words:MGI18N.t('preview.words', survivorArgs({ count })),chalk:MGI18N.t('preview.chalk', survivorArgs({ pulse: m.pulse, count })),dash:MGI18N.t('preview.dash', survivorArgs({ distance: m.distance })),rain:MGI18N.t('preview.rain', survivorArgs({ count, radius: m.radius })),call:MGI18N.t('preview.call', survivorArgs({ count, radius: m.radius })),summon:MGI18N.t('preview.summon', survivorArgs({ count })),ring:MGI18N.t('preview.ring', survivorArgs({ radius: m.radius, round: Math.round(m.gap*180/Math.PI) }))};
      return MGI18N.t('preview.describe3', survivorArgs({ warning: m.warning, kind: words[m.kind] }));
    }
    if (spec.id === 'heal') return MGI18N.t('preview.describe2', survivorArgs({ shieldHealthDivisor: Math.ceil(data.tuning.playerHealth/data.build.shieldHealthDivisor) }));
    const card = data.cards.find(c => c.id === spec.id), effects = spec.kind === 'effect' ? [card.effects[spec.index]] : card.effects;
    if (data.weapons.some(w=>w.id===spec.weaponId && w.kind==='melee') && globalThis.SurvivorWeapons) {
      const note = SurvivorWeapons.cardNote(card,data.weapons.find(w=>w.id===spec.weaponId));
      if (note) return note;
    }
    return effects.map(e => effectDescription(e, data, spec.level || 1)).join(' ') + (card.slot === 'dash' ? MGI18N.t('preview.describe', survivorArgs({ dashCharges: data.tuning.dashCharges })) : '');
  }
  function stop() {
    clearTimeout(refreshTimer);
    if (!active) return;
    if(active.frame.contentWindow && active.frame.contentWindow.captureDebugBefore)active.frame.contentWindow.captureDebugBefore();
    debugMemory[JSON.stringify(active.spec)]={options:active.frame._debugOptions,before:active.frame._debugBefore};
    if (active.observer) active.observer.disconnect();
    active.host.textContent = ''; active = null;
  }
  function mount(host, data, spec, force = false) {
    if (!host) return;
    if (!force && active && active.host===host && active.data===data && JSON.stringify(active.spec)===JSON.stringify(spec)) return;
    const debugOptions=active && active.debugOptions,debugBefore=active && active.debugBefore;
    stop();
    const title = document.createElement('strong'); title.textContent = MGI18N.t('preview.heading', survivorArgs({ name: spec.kind === 'move' ? data.boss.moves.find(m=>m.id===spec.id).name : spec.id==='heal' ? MGI18N.t('reward.heal') : (globalThis.SurvivorWeapons?SurvivorWeapons.cardPresentation(data.cards.find(c=>c.id===spec.id),data.weapons.find(w=>w.id===spec.weaponId)||data.weapons[0]):data.cards.find(c=>c.id===spec.id)).name }));
    const caption = document.createElement('p');
    const comparison=Number.isFinite(spec.fromLevel)&&globalThis.SurvivorWeapons?SurvivorWeapons.upgradeSummary(data,data.cards.find(c=>c.id===spec.id),data.weapons.find(w=>w.id===spec.weaponId)||data.weapons[0],spec.fromLevel):'';
    if(comparison) {
      const selected=spec.previewLevel ?? spec.level;
      for(const [label,level] of [[MGI18N.t('preview.mount2'),spec.fromLevel],[MGI18N.t('preview.mount'),spec.level]]) {
        const button=document.createElement('button');button.type='button';button.textContent=label;
        button.setAttribute('aria-pressed',String(selected===level));
        button.style.cssText='appearance:none;font:inherit;font-size:12px;font-weight:700;padding:3px 9px;margin-left:6px;min-height:28px;border:1px solid #7887ae70;border-radius:10px;background:#222b40;color:#b9c9df;box-shadow:none;cursor:pointer;';
        if(selected===level){button.style.background='#a8dcec';button.style.color='#183645';button.style.borderColor='#d7f3fa';}
        button.addEventListener('click',()=>mount(host,data,{...spec,previewLevel:level}));title.appendChild(button);
      }
    }
    caption.textContent = (comparison || describe(data,spec)) + (spec.kind==='move' && data.boss.moves.find(m=>m.id===spec.id).warning>1.8 ? MGI18N.t('preview.caption') : '');
    const frame = document.createElement('iframe'); frame.title = title.textContent; frame.tabIndex = -1;
    const remembered=debugMemory[JSON.stringify(spec)]||{};
    frame._debugOptions=remembered.options || debugOptions;frame._debugBefore=remembered.before || debugBefore;
    frame._previewPayload = JSON.parse(JSON.stringify({data,spec}));
    frame.src = new URL('preview.html?v=20261228k', SurvivorPreview.base).href + (MGI18N.lang === 'qps' ? '&lang=qps' : '');
    host.appendChild(title); host.appendChild(frame); host.appendChild(caption);
    active = {host,data,spec,frame};
    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(entries => { const visible = entries[0].isIntersecting; if(frame.contentWindow && frame.contentWindow.setPreviewVisible) frame.contentWindow.setPreviewVisible(visible); frame._previewVisible = visible; });
      active.observer = observer; observer.observe(frame);
    }
  }
  function refresh() {
    if (!active) return;
    const {host,data,spec} = active;
    if(active.frame.contentWindow && active.frame.contentWindow.captureDebugBefore) active.frame.contentWindow.captureDebugBefore();
    active.debugOptions=active.frame._debugOptions;active.debugBefore=active.frame._debugBefore;
    clearTimeout(refreshTimer); refreshTimer = setTimeout(() => mount(host,data,spec,true),120);
  }
  const base = new URL('.', document.currentScript.src).href;
  globalThis.SurvivorPreview = {mount,stop,refresh,describe,effectDescription,base};
})();
}
