if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor'))
  document.write('<script src="startup.js"><\/script>');
// Selection is owned by levelup.js; this module only builds readable player UI.
const upgradeEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function upgradeCardText(card,current) {
  if(card.ability)return SurvivorAbilities.summary(card.id,current);
  if(state.pickingWeapon)return GAME_DATA.attackMode==='manual' && card.description===MGI18N.get('defaults')['weapons.'+card.id].description ? MGI18N.get('manual')[card.id] : card.description;
  if(card.weaponId)return SurvivorWeaponCatalog.change(card.id,current)+'。'+card.description;
  if(!card.effects)return card.description;
  const text=[SurvivorUpgradeInfo.cardNote(card,activeWeapon()),SurvivorUpgradeInfo.upgradeSummary(GAME_DATA,card,activeWeapon(),current)].filter(Boolean).join(' ');
  if(!state.loadout)return text;
  const maps={'multi-water':MGI18N.t('upgrade-view.multi-water'),'piercing-water':MGI18N.t('upgrade-view.piercing-water'),'splash-water':MGI18N.t('upgrade-view.splash-water'),'item-rear':MGI18N.t('upgrade-view.item-rear'),'item-split':MGI18N.t('upgrade-view.item-split')};
  return text+(maps[card.id]?' '+maps[card.id]:'');
}
function upgradeCardMarkup(card,current) {
  const view=state.pickingWeapon?card:SurvivorUpgradeInfo.cardPresentation(card,activeWeapon());
  const type=card.ability?(card.ability==='secret'?MGI18N.t('tree.secret'):MGI18N.t('type.active')):state.pickingWeapon||card.weaponId?MGI18N.t('type.weapon'):state.loadout?MGI18N.t('state.passive'):card.schools?MGI18N.t('upgrade-view.type2'):card.school?BUILD_TUNING[card.school].name:card.neutral?MGI18N.t('upgrade-view.type'):MGI18N.t('hud.detail');
  const level=state.pickingWeapon?(manualMode()?MGI18N.t('index.pauseAttackMode'):MGI18N.t('loadout.auto')):card.weaponId?MGI18N.t('level.weapon', survivorArgs({ current: current||0, next: current+1 })):card.id==='heal'?MGI18N.t('upgrade-view.level2'):current?MGI18N.t('level.change', survivorArgs({ current, next: current+1 })):MGI18N.t('upgrade-view.level');
  const requirements=card.schools?MGI18N.t('upgrade.fusion', survivorArgs({ schools: card.schools.map(id=>MGI18N.t('upgrade.each', survivorArgs({ name: BUILD_TUNING[id].name, fusionCards: GAME_DATA.schoolRules.fusionCards }))).join('＋') })):card.requires?.length?MGI18N.t('upgrade.needs', survivorArgs({ value: cardRequirements(card) })):'';
  return `<span class="card-type">${upgradeEscape(type)} · ${current?MGI18N.t('upgrade.improve'):MGI18N.t('upgrade.new')}</span><span class="upgrade-icon">${SurvivorIcons.html(view.icon)}</span><strong>${upgradeEscape(view.name)}</strong><small class="card-level">${level}</small><span class="card-copy">${upgradeEscape(upgradeCardText(card,current))}</span>${requirements?`<small class="requirements">${upgradeEscape(requirements)}</small>`:''}<span class="card-selected" aria-hidden="true">${MGI18N.t('upgrade.selected')}</span>`;
}
function renderUpgradeLoadout() {
  const host=document.getElementById('upgradeLoadout');if(!host)return;
  const w=activeWeapon(), owned=UPGRADES.filter(c=>upgradeLevel(c.id)), counts=SurvivorSchools.counts(UPGRADES,state.upgrades);
  const number=n=>Math.round(n*10)/10;
  const mode=manualMode()?MGI18N.t('upgrade-view.mode2'):MGI18N.t('upgrade-view.mode');
  const interval=manualMode()?Object.entries(w.timing).filter(([key])=>['windup','active','recovery','cooldown'].includes(key)).reduce((n,[,v])=>n+v,0)*effectiveShotInterval()/(w.kind==='melee'?w.interval:SHOT_INTERVAL):effectiveShotInterval();
  const stats=state.pickingWeapon?MGI18N.t('loadout.choose', survivorArgs({ mode })):[
    MGI18N.t('loadout.health', survivorArgs({ health: Math.ceil(state.player.health), max: maxPlayerHealth() })),
    MGI18N.t('loadout.damage', survivorArgs({ damage: number(effectiveDamage()*(w.kind==='melee'?w.damageMultiplier:1)) })),
    MGI18N.t('loadout.interval', survivorArgs({ mode, seconds: number(interval) }))
  ].join('<br>');
  const fusions=UPGRADES.filter(c=>c.schools?.every(id=>(state.schoolRun?.schools||GAME_DATA.schools.map(s=>s.id)).includes(id)));
  host.innerHTML=`<h3>${state.pickingWeapon?(state.pendingTrial?MGI18N.t('index.trialTitle'):MGI18N.t('loadout.test')):MGI18N.t('index.upgradeLoadout')}</h3><b>${state.pickingWeapon?(manualMode()?MGI18N.t('index.pauseAttackMode'):MGI18N.t('loadout.auto')):SurvivorIcons.html(w.icon)+upgradeEscape(w.name)}</b><p>${stats}</p>${survivalLoadoutMarkup()}${survivalAbilityMarkup()}<h4>${MGI18N.t('loadout.shared')}</h4><div class="loadout-items">${owned.map(c=>`<span>${SurvivorIcons.html(SurvivorUpgradeInfo.cardPresentation(c,w).icon)}${upgradeEscape(SurvivorUpgradeInfo.cardPresentation(c,w).name)} <b>${MGI18N.t('level.short', survivorArgs({ level: upgradeLevel(c.id) }))}</b></span>`).join('')||`<span>${MGI18N.t('loadout.empty')}</span>`}</div>${fusions.map(c=>`<p class="fusion-hint"><b>${upgradeEscape(c.name)}</b><br>${c.schools.map(id=>MGI18N.t('loadout.fusion', survivorArgs({ name: upgradeEscape(BUILD_TUNING[id].name), value: counts[id]||0, fusionCards: GAME_DATA.schoolRules.fusionCards }))).join(' · ')}<br>${upgradeEscape(c.description)}</p>`).join('')}`;
}

function survivalLoadoutMarkup(){
  if(!state.loadout)return '';
  return `<h4>${MGI18N.t('loadout.weapons', survivorArgs({ loadout: state.loadout.length }))}</h4><div class="loadout-weapons">${state.loadout.map(slot=>SurvivorLoadout.withWeapon(slot,()=>{
    const w=SurvivorWeaponCatalog.get(slot.weaponId), damage=effectiveDamage()*(activeWeapon().kind==='melee'?activeWeapon().damageMultiplier:1);
    return `<p>${SurvivorIcons.html(w.icon)}<b>${upgradeEscape(w.name)} ${MGI18N.t('level.short', survivorArgs({ level: slot.level }))}</b><br>${MGI18N.t('loadout.hit', survivorArgs({ round: Math.round(damage*10)/10, toFixed: effectiveShotInterval().toFixed(2) }))}</p>`;
  })).join('')}</div>`;
}

Survivor.ui=Survivor.ui||{};Survivor.ui['upgrade-view']={upgradeCardText,upgradeCardMarkup,renderUpgradeLoadout,survivalLoadoutMarkup};

function survivalAbilityMarkup(){
  if(!SurvivorAbilities.enabled())return '';
  const a=state.abilities,counts=SurvivorAbilities.counts();
  return `<h4>${MGI18N.t('loadout.secrets', survivorArgs({ secrets: a.secrets.length }))}</h4><div class="loadout-items">${a.secrets.map(s=>`<span>${SurvivorAbilityCatalog.get(s.id).name} ${MGI18N.t('level.short', survivorArgs({ level: s.level }))}</span>`).join('')||`<span>${MGI18N.t('hud.empty')}</span>`}</div><p>${(state.schoolRun?.schools||GAME_DATA.schools.map(s=>s.id)).map(id=>MGI18N.t('loadout.progress', survivorArgs({ name: BUILD_TUNING[id].name, min: Math.min(3,counts[id]||0), value: (counts[id]||0)>=3?MGI18N.t('loadout.unlocked'):'' }))).join('<br>')}</p><h4>${MGI18N.t('loadout.active')}</h4><p>${SurvivorAbilities.name()}${a.active?MGI18N.t('loadout.fixed', survivorArgs({ level: a.active.level })):MGI18N.t('loadout.available')}</p>`;
}
