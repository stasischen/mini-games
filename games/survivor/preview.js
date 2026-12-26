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
        'wind-blade':()=>survivorText('preview.wind-blade', { windBladeRange: r.windBladeRange, round: Math.round(r.windBladeDamage*100) }),
        'wind-gust':()=>survivorText('preview.wind-gust', { gustSeconds: r.gustSeconds, gustRadius: r.gustRadius, gustPush: r.gustPush }),
        'wind-refund':()=>survivorText('preview.wind-refund', { refundCharge: r.refundCharge }),
        'wind-light':()=>survivorText('preview.wind-light', { round: Math.round(r.lightSpeed*n*100), round2: Math.round(r.lightMagnet*n*100) }),
        'wind-eye':()=>survivorText('preview.wind-eye', { eyeWait: r.eyeWait, eyeRadius: r.eyeRadius, eyePush: r.eyePush }),
        'item-wall':()=>survivorText('preview.item-wall', { wavePush: q.wavePush, waveDamage: q.waveDamage, waveCooldown: q.waveCooldown }),
        'item-candy':()=>survivorText('preview.item-candy', { round: Math.round(q.bombChance*100), bombDelay: q.bombDelay, bombRadius: q.bombRadius, bombDamage: q.bombDamage }),
        'item-bird':()=>survivorText('preview.item-bird', { birdRadius: q.birdRadius, birdSeconds: q.birdSeconds, birdReach: q.birdReach, birdDamage: q.birdDamage }),
        'item-bank':()=>survivorText('preview.item-bank', { bankEvery: q.bankEvery, bankStep: q.bankStep*100, bankCap: q.bankCap*100 }),
        'item-split':()=>survivorText('preview.item-split', { splitDamage: q.splitDamage*100 }),
        'item-magnet':()=>survivorText('preview.item-magnet', { magnetMultiplier: q.magnetMultiplier }),
        'item-crown':()=>survivorText('preview.item-crown', { crownDamage: q.crownDamage*100, crownHealth: q.crownHealth }),
        'item-clover':()=>survivorText('preview.item-clover', { luckyRareMultiplier: q.luckyRareMultiplier }),
        'item-rear':()=>MGI18N.t('preview.item-rear'),
        'item-cookie':()=>survivorText('preview.item-cookie', { cookieKills: q.cookieKills, ceil: Math.ceil(t.playerHealth/20) }),
        'big-water': () => survivorText('preview.big-water', { round: Math.round(t.waterSizePerLevel*n*100) }),
        'rapid-water': () => survivorText('preview.rapid-water', { max: Math.max(.12,t.shotInterval*(1-t.fireRateReduction*n)).toFixed(2) }),
        'multi-water': () => survivorText('preview.multi-water', { value: 1+n }),
        'onion-dash': () => survivorText('preview.onion-dash', { round: Math.round(t.moveSpeedPerLevel*n*100) }),
        'bubble-shield': () => survivorText('preview.bubble-shield', { shieldHealthDivisor: Math.ceil(t.playerHealth/b.shieldHealthDivisor) }),
        'gem-magnet': () => survivorText('preview.gem-magnet', { round: Math.round(t.gemPullRadius*(1+t.magnetPerLevel*n)) }),
        'piercing-water': () => survivorText('preview.piercing-water', { value: n }),
        'splash-water': () => survivorText('preview.splash-water', { splashBaseRadius: t.splashBaseRadius+t.splashPerLevel*n }),
        'auto-heal': () => survivorText('preview.auto-heal', { autoHealSeconds: (t.autoHealSeconds*Math.pow(b.healIntervalMultiplier,n-1)).toFixed(1), ceil: Math.ceil(t.playerHealth/20) }),
        'water-attack': () => survivorText('preview.water-attack', { splashBaseRadius: t.splashBaseRadius+t.splashPerLevel*n }),
        'water-skill': () => survivorText('preview.water-skill', { slowSeconds: b.slowSeconds }),
        'water-dash': () => survivorText('preview.water-dash', { round: Math.round(b.slowMultiplier*100) }),
        'water-drop': () => survivorText('preview.water-drop', { bigDropEvery: data.schoolRules.bigDropEvery, bigDropSize: data.schoolRules.bigDropSize, bigDropDamage: data.schoolRules.bigDropDamage, bigDropPush: data.schoolRules.bigDropPush }),
        'water-fountain': () => survivorText('preview.water-fountain', { fountainSeconds: data.schoolRules.fountainSeconds, fountainRadius: data.schoolRules.fountainRadius, fountainPush: data.schoolRules.fountainPush }),
        'water-bubble': () => MGI18N.t('preview.water-bubble'),
        'water-wet': () => survivorText('preview.water-wet', { round: Math.round(data.schoolRules.wetDamage*100) }),
        'water-rain': () => survivorText('preview.water-rain', { rainSeconds: data.schoolRules.rainSeconds, rainDuration: data.schoolRules.rainDuration }),
        'water-ultimate': () => survivorText('preview.water-ultimate', { ultimateSeconds: b.ultimateSeconds }),
        'wind-attack': () => survivorText('preview.wind-attack', { round: Math.round(b.windSpeed*100) }),
        'wind-dash': () => survivorText('preview.wind-dash', { pushDistance: b.pushDistance }),
        'wind-speed': () => survivorText('preview.wind-speed', { round: Math.round(b.movingRate*100) }),
        'wind-ultimate': () => survivorText('preview.wind-ultimate', { tornadoTick: b.tornadoTick }),
        'thunder-attack': () => survivorText('preview.thunder-attack', { chainRadius: b.chainRadius }),
        'thunder-skill': () => survivorText('preview.thunder-skill', { stunSeconds: b.stunSeconds }),
        'thunder-counter': () => survivorText('preview.thunder-counter', { counterRadius: b.counterRadius }),
        'thunder-ultimate': () => survivorText('preview.thunder-ultimate', { cloudSeconds: b.cloudSeconds }),
        'fusion-puddle': () => MGI18N.t('preview.fusion-puddle'),
        'fusion-storm': () => MGI18N.t('preview.fusion-storm'),
        'thunder-charge': () => survivorText('preview.thunder-charge', { chargeKills: data.schoolRules.chargeKills, chargeDamage: data.schoolRules.chargeDamage }),
        'thunder-rod': () => survivorText('preview.thunder-rod', { rodSeconds: data.schoolRules.rodSeconds, rodRadius: data.schoolRules.rodRadius, rodTick: data.schoolRules.rodTick, rodDamage: data.schoolRules.rodDamage }),
        'thunder-step': () => survivorText('preview.thunder-step', { thunderStepStun: data.schoolRules.thunderStepStun }),
        'thunder-static': () => survivorText('preview.thunder-static', { staticSeconds: data.schoolRules.staticSeconds, staticDamage: data.schoolRules.staticDamage }),
        'thunder-super': () => survivorText('preview.thunder-super', { superconductorJumps: data.schoolRules.superconductorJumps }),
        'fusion-dash': () => survivorText('preview.fusion-dash', { chainRadius: b.chainRadius })
      };
      return recipes[e.feature] ? recipes[e.feature]() : (data.cards.find(c=>c.id===e.feature)||{}).description || MGI18N.t('preview.effectDescription');
    }
    const trigger = {hit:MGI18N.t('preview.hit'),skill:MGI18N.t('preview.skill'),dash:MGI18N.t('preview.dash2'),interval:survivorText('preview.interval', { interval: e.interval })}[e.trigger];
    const words = {
      projectile:survivorText('preview.projectile', { count: e.count, min: Math.min(600,e.damage*level) }),
      aoe:survivorText('preview.aoe', { radius: e.radius, min: Math.min(600,e.damage*level) }),
      chain:survivorText('preview.chain', { count: e.count, radius: e.radius }),
      'dash-trail':survivorText('preview.dash-trail', { duration: e.duration, radius: e.radius }),
      slow:survivorText('preview.slow', { radius: e.radius, round: Math.round(e.multiplier*100), duration: e.duration }),
      stun:survivorText('preview.stun', { radius: e.radius, duration: e.duration }),
      knockback:survivorText('preview.knockback3', { radius: e.radius, distance: e.distance < 0 ? MGI18N.t('preview.knockback2') : MGI18N.t('preview.knockback'), distance2: Math.abs(e.distance) }),
      summon:survivorText('preview.summon2', { duration: e.duration, count: e.count }),
      'ring-with-gap':survivorText('preview.ring-with-gap', { radius: e.radius, round: Math.round(e.gap*180/Math.PI) })
    };
    return trigger + '，' + words[e.type] + '。';
  }
  function describe(data, spec) {
    if (spec.kind === 'move') {
      const m = data.boss.moves.find(m => m.id === spec.id);
      const count=Math.min(10,m.count+m.phaseCount*3);
      const words = {leap:MGI18N.t('preview.leap'),sniper:survivorText('preview.sniper', { speed: m.speed }),barriers:survivorText('preview.barriers', { duration: m.duration }),combo:MGI18N.t('preview.combo'),tracking:survivorText('preview.tracking', { trackingSeconds: data.boss.combat.trackingSeconds, lockSeconds: data.boss.combat.lockSeconds }),wall:MGI18N.t('preview.wall'),cage:MGI18N.t('preview.cage'),words:survivorText('preview.words', { count }),chalk:survivorText('preview.chalk', { pulse: m.pulse, count }),dash:survivorText('preview.dash', { distance: m.distance }),rain:survivorText('preview.rain', { count, radius: m.radius }),call:survivorText('preview.call', { count, radius: m.radius }),summon:survivorText('preview.summon', { count }),ring:survivorText('preview.ring', { radius: m.radius, round: Math.round(m.gap*180/Math.PI) })};
      return survivorText('preview.describe3', { warning: m.warning, kind: words[m.kind] });
    }
    if (spec.id === 'heal') return survivorText('preview.describe2', { shieldHealthDivisor: Math.ceil(data.tuning.playerHealth/data.build.shieldHealthDivisor) });
    const card = data.cards.find(c => c.id === spec.id), effects = spec.kind === 'effect' ? [card.effects[spec.index]] : card.effects;
    if (data.weapons.some(w=>w.id===spec.weaponId && w.kind==='melee') && globalThis.SurvivorWeapons) {
      const note = SurvivorWeapons.cardNote(card,data.weapons.find(w=>w.id===spec.weaponId));
      if (note) return note;
    }
    return effects.map(e => effectDescription(e, data, spec.level || 1)).join(' ') + (card.slot === 'dash' ? survivorText('preview.describe', { dashCharges: data.tuning.dashCharges }) : '');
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
    const title = document.createElement('strong'); title.textContent = survivorText('preview.heading', { name: spec.kind === 'move' ? data.boss.moves.find(m=>m.id===spec.id).name : spec.id==='heal' ? MGI18N.t('reward.heal') : (globalThis.SurvivorWeapons?SurvivorWeapons.cardPresentation(data.cards.find(c=>c.id===spec.id),data.weapons.find(w=>w.id===spec.weaponId)||data.weapons[0]):data.cards.find(c=>c.id===spec.id)).name });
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
    frame.src = new URL('preview.html?v=20261226f', SurvivorPreview.base).href + (MGI18N.lang === 'qps' ? '&lang=qps' : '');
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
