// Pure presentation: read the same effect blocks as combat. No gameplay mutation.
globalThis.SurvivorUpgradeInfo=(()=>{
  const originalCards = SURVIVOR_DEFAULTS.cards.map(card => ({...card, ...MGI18N.get('cards.' + card.id)}));
  function cardNote(card, weapon) {
    if (weapon.kind !== 'melee') return card.description;
    const original=originalCards.find(c=>c.id===card.id), note=weapon.id==='candy-sword'?'descriptionSword':'descriptionMelee';
    if(original && card.description===original.description && card[note]===original[note] && card.effects?.some(e=>e.feature===card.id)) {
      if(card.id==='multi-water')return MGI18N.t('note.sweep');
      if(card.id==='splash-water')return weapon.id==='candy-sword'?MGI18N.t('note.wind'):MGI18N.t('note.slam');
      if(card.id==='wind-blade' && weapon.id==='candy-sword')return MGI18N.t('note.followUp');
    }
    return (weapon.id==='candy-sword' && card.descriptionSword) || card.descriptionMelee || card.description;
  }
  function cardPresentation(card, weapon) {
    const original=originalCards.find(c=>c.id===card.id);
    if(weapon.kind!=='melee' || !original || card.name!==original.name) return card;
    const sword=weapon.id==='candy-sword';
    const names={'big-water':sword?MGI18N.t('broom.big-water'):MGI18N.t('mop.big-water'),'rapid-water':sword?MGI18N.t('broom.rapid-water'):MGI18N.t('mop.rapid-water'),
      'multi-water':sword?MGI18N.t('broom.multi-water'):MGI18N.t('mop.multi-water'),'piercing-water':sword?MGI18N.t('broom.piercing-water'):MGI18N.t('mop.piercing-water'),
      'splash-water':sword?MGI18N.t('broom.splash-water'):MGI18N.t('mop.splash-water'),'water-attack':sword?MGI18N.t('broom.water-attack'):MGI18N.t('mop.water-attack'),
      'wind-attack':sword?MGI18N.t('broom.wind-attack'):MGI18N.t('mop.wind-attack'),'thunder-attack':sword?MGI18N.t('broom.thunder-attack'):MGI18N.t('mop.thunder-attack'),
      'water-drop':sword?MGI18N.t('broom.water-drop'):MGI18N.t('mop.water-drop'),'wind-blade':sword?MGI18N.t('broom.wind-blade'):MGI18N.t('mop.wind-blade')};
    return names[card.id]?{...card,name:names[card.id],icon:card.icon===original.icon?weapon.icon:card.icon}:card;
  }
  function upgradeSummary(data,card,weapon,current) {
    const effect=(card?.effects||[]).find(e=>['big-water','rapid-water','multi-water','piercing-water','splash-water','wind-blade','thunder-attack','thunder-ultimate','wind-ultimate'].includes(e.feature));
    if(!effect)return '';
    const feature=effect.feature, next=Math.min(current+1,card.maxLevel||5), melee=weapon.kind==='melee', sword=weapon.id==='candy-sword';
    const rule=(level,trigger='onShot')=>SurvivorEffectBlocks.event(feature,trigger,data,{level:Math.min(data.tuning.maxUpgradeLevel,level*(effect.power||1)),damage:100,transformed:0});
    const percent=n=>Math.round(n*100)+'%', pair=fn=>fn(current)+' → '+fn(next);
    if(feature==='thunder-attack')return survivorText('upgrade.chain', { actions: pair(n=>n?survivorText('upgrade.enemies', { count: rule(n,'onChain').actions[0].count }):MGI18N.t('upgrade.missing')), actions2: pair(n=>n?percent(rule(n,'onChain').actions[0].multiplier):'0%') });
    if(feature==='thunder-ultimate')return survivorText('upgrade.lightning', { conditions: pair(n=>n?survivorText('upgrade.enemies', { count: rule(n,'onUltimate').conditions[0].count }):MGI18N.t('upgrade.missing')), round: pair(n=>n?survivorText('upgrade.hit', { amount: Math.round(rule(n,'onUltimate').actions[0].amount) }):MGI18N.t('upgrade.zero')) });
    if(feature==='wind-ultimate')return survivorText('upgrade.orbit', { actions: pair(n=>n?survivorText('upgrade.count', { count: rule(n,'onUltimate').actions[1].count }):MGI18N.t('upgrade.missing')), round: pair(n=>n?survivorText('upgrade.hit', { amount: Math.round(rule(n,'onUltimate').actions[0].amount) }):MGI18N.t('upgrade.zero')) });
    if(feature==='big-water')return survivorText('upgrade.power', { multiplier: pair(n=>percent(rule(n).actions[1].multiplier)), multiplier2: pair(n=>percent(rule(n).actions[0].multiplier)) });
    if(feature==='rapid-water')return survivorText('upgrade.interval', { multiplier: pair(n=>percent(Math.max(.12/(melee?weapon.interval:data.tuning.shotInterval),rule(n).actions[0].multiplier))) });
    if(feature==='multi-water' && melee)return survivorText('upgrade.coverage', { actions: pair(n=>['',MGI18N.t('upgrade.front'),MGI18N.t('upgrade.both'),MGI18N.t('upgrade.circle')][rule(n).actions[0].coverage]), round: pair(n=>Math.round(rule(n).actions[0].coverage>=3?360:Math.min(360,weapon.arcDegrees+rule(n).actions[0].extraArc*180/Math.PI))+'°'), min: sword?survivorText('upgrade.thrust', { extraArc: pair(n=>percent(1+Math.min(.5,rule(n).actions[0].extraArc))) }):'' });
    if(feature==='multi-water')return melee?survivorText('upgrade.arc', { round: pair(n=>Math.round(Math.min(360,weapon.arcDegrees+rule(n).actions[0].extraArc*180/Math.PI))+'°'), min: sword?survivorText('upgrade.thrust', { extraArc: pair(n=>percent(1+Math.min(.5,rule(n).actions[0].extraArc))) }):'' }):survivorText('upgrade.volley', { actions: pair(n=>survivorText('upgrade.shots', { count: rule(n).actions[0].count })) });
    if(feature==='piercing-water')return melee?survivorText('upgrade.reach', { size: pair(n=>percent(rule(n).actions[0].size)) }):survivorText('upgrade.pierce', { actions: pair(n=>survivorText('upgrade.enemies', { count: rule(n).actions[0].count })) });
    if(feature==='splash-water')return survivorText('upgrade.effect', { value: melee?(sword?MGI18N.t('upgrade.sweep'):MGI18N.t('upgrade.wave')):MGI18N.t('upgrade.splash'), conditions: pair(n=>n?survivorText('upgrade.cells', { radius: rule(n,'onShotHit').conditions[0].radius }):MGI18N.t('upgrade.locked')), supportSplashDamage: percent(data.build.supportSplashDamage) });
    return survivorText('upgrade.damage', { schoolRules: pair(n=>n?percent(data.schoolRules.windBladeDamage):MGI18N.t('upgrade.locked')) });
  }
  return {cardNote,cardPresentation,upgradeSummary};
})();

Survivor.engine['upgrade-info']=SurvivorUpgradeInfo;
