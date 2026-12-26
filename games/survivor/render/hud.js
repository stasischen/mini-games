let lastSlotMarkup = "";
let hudPlayerLevel=null,hudKillCount=null,hudGemCount=null;
function setupArcadeHud() {
  if(typeof document.querySelector!=='function')return;
  const hud=document.querySelector('.hud'),health=document.querySelector('.health-wrap');
  if(!hud||!health||!document.createElement||!health.querySelector||typeof health.replaceChildren!=='function'||typeof hud.appendChild!=='function')return;
  const track=health.querySelector('.health-track');
  if(!track)return;
  const avatar=document.createElement('canvas');avatar.className='hud-avatar';avatar.width=108;avatar.height=108;avatar.setAttribute('aria-hidden','true');
  const details=document.createElement('div');details.className='hud-player-details';
  const name=document.createElement('strong');name.className='hud-player-name';name.textContent=MGI18N.t('hud.player');
  hudPlayerLevel=document.createElement('span');hudPlayerLevel.className='hud-player-level';hudPlayerLevel.textContent=MGI18N.t('level.label', survivorArgs({ level: 1 }));
  details.append(name,hudPlayerLevel,track);health.replaceChildren(avatar,details);
  const context=avatar.getContext('2d');
  if(context&&globalThis.SurvivorArt){context.scale(2,2);context.translate(27,48);context.scale(.48,.48);SurvivorArt.drawCharacter('character/player',{context,animation:'idle',elapsed:0});}
  const counters=document.createElement('div');counters.className='hud-counters';counters.setAttribute('aria-hidden','true');
  const makeCounter=(icon,kind)=>{const item=document.createElement('span');item.className=`hud-counter hud-counter-${kind}`;const symbol=document.createElement('span');symbol.className='hud-counter-symbol';symbol.innerHTML=SurvivorIcons.html(icon);const value=document.createElement('b');value.textContent='0';item.append(symbol,value);counters.appendChild(item);return value;};
  hudKillCount=makeCounter('monster','kills');hudGemCount=makeCounter('gem','gems');hud.appendChild(counters);
}
if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor')) {
  globalThis.resumeSurvivor = setupArcadeHud;
  document.write('<script src="startup.js"><\/script>');
} else setupArcadeHud();

// Read presentation data only; never change encounter actors or legacy armor.
function bossHudEntries() {
  if (!['playing', 'paused', 'settings', 'levelup'].includes(state.mode)) return [];
  if (state.trial) return trialBodies().filter(body => body.hp > 0).map((body, index) => ({
    id: String(body.actorId || state.trial.definition.id || index),
    // 雙湯兩條血條並排，只寫各自的名字，手機上才放得下。
    name: body.role === 'frost' ? MGI18N.t('twin.frost') : body.role === 'fire' ? MGI18N.t('twin.fire') : state.trial.definition.name,
    ratio: Math.max(0, Math.min(1, body.hp / body.maxHp))
  }));
  const body = state.miniboss || state.boss;
  if (!body) return [];
  return [{
    id: state.miniboss ? 'miniboss' : 'boss',
    name: state.miniboss ? (body.armor > 0 ? MGI18N.t('hud.armor', survivorArgs({ name: GAME_DATA.chocobear.name })) : GAME_DATA.chocobear.name) : GAME_DATA.boss.name,
    ratio: Math.max(0, (body.hp + (body.armor || 0)) / (body.maxHp + (body.maxArmor || 0)))
  }];
}

function updateBossHealthHud() {
  const entries = bossHudEntries();
  const summary = document.getElementById('bossSummary');
  const rows = document.getElementById('bossHealthRows');
  bossHud.hidden = entries.length === 0;
  if (summary) summary.hidden = !!state.trial || entries.length === 0;
  if (rows) {
    rows.hidden = !state.trial || entries.length === 0;
    // Rebuild only when the actor roster changes; HP updates reuse each row.
    const roster = state.trial ? JSON.stringify(entries.map(entry => entry.id)) : '[]';
    if (rows.dataset.roster !== roster) {
      rows.innerHTML = '';
      rows.dataset.roster = roster;
      if (state.trial) for (const entry of entries) {
        const row = document.createElement('div');
        row.className = 'boss-health-row'; row.dataset.actorId = entry.id;
        const name = document.createElement('strong');
        name.className = 'boss-health-name';
        const track = document.createElement('div');
        track.className = 'boss-track'; track.setAttribute('role', 'progressbar');
        track.setAttribute('aria-valuemin', '0'); track.setAttribute('aria-valuemax', '100');
        const fill = document.createElement('div'); fill.className = 'boss-health-fill';
        track.appendChild(fill); row.appendChild(name); row.appendChild(track); rows.appendChild(row);
      }
    }
    if (state.trial) entries.forEach((entry, index) => {
      const row = rows.children[index], name = row.children[0], track = row.children[1];
      name.textContent = entry.name; name.title = entry.name;
      track.setAttribute('aria-label', MGI18N.t('hud.health', survivorArgs({ name: entry.name })));
      track.setAttribute('aria-valuenow', String(Math.round(entry.ratio * 100)));
      track.children[0].style.width = `${entry.ratio * 100}%`;
    });
  }
  // Keep the legacy nodes/accessors and armor formula for normal-mode callers.
  const first = entries[0];
  document.getElementById('bossName').textContent = first ? first.name : '';
  bossHealthFill.style.width = first ? `${first.ratio * 100}%` : '0%';
}


function updateHud() {
  const maxHealth = maxPlayerHealth();
  const ratio = Math.max(0, state.player.health / maxHealth);
  healthFill.style.width = `${ratio * 100}%`;
  healthFill.style.background = ratio < 0.3 ? "#ff4a2b" : "#e23a2e";
  // 血量低於 30% 時畫面四周閃紅框提醒（試煉與一般生存都適用）。
  const shell=document.querySelector('.game-shell');
  if(shell)shell.classList[ratio>0&&ratio<0.3?'add':'remove']('low-health');
  experienceFill.style.width = `${state.xp / experienceNeeded() * 100}%`;
  if(hudPlayerLevel)hudPlayerLevel.textContent=SurvivorWaves.enabled() ? MGI18N.t('hud.hudPlayerLevel', survivorArgs({ number: SurvivorWaves.current().number, level: state.level })) : MGI18N.t('level.label', survivorArgs({ level: state.level }));
  if(hudKillCount)hudKillCount.textContent=String(state.schoolCombat&&state.schoolCombat.kills||0);
  if(hudGemCount)hudGemCount.textContent=String(state.gems.reduce((count,gem)=>count+(gem.alive?1:0),0));
  levelLabel.hidden=!!state.trial;statusEl.hidden=!!state.trial;
  const experienceWrap=document.querySelector('.experience-wrap');
  if(experienceWrap)experienceWrap.hidden=!!state.trial;
  levelLabel.textContent = MGI18N.t('hud.levelLabel2', survivorArgs({ stageIndex: state.stageIndex + 1, enabled: SurvivorWaves.enabled()?MGI18N.t('hud.levelLabel', survivorArgs({ number: SurvivorWaves.current().number })):"", level: state.level }));
  const slots = document.getElementById("buildSlots");
  const slotMarkup = Object.keys(BUILD_SLOTS).map((slot) => {
    const cards = UPGRADES.filter((card) => card.slot === slot && upgradeLevel(card.id));
    const weapon = slot === "attack" && state.weaponId ? activeWeapon() : null;
    const base = slot==='skill'&&SurvivorAbilities.enabled()?SurvivorAbilities.name()+(state.abilities.active?' '+MGI18N.t('level.short', survivorArgs({ level: state.abilities.active.level })):'') : slot==='attack' && state.loadout ? state.loadout.map(w=>{const def=SurvivorWeaponCatalog.get(w.weaponId);return SurvivorIcons.html(def.icon)+def.name+' '+MGI18N.t('level.short', survivorArgs({ level: w.level }));}).join('、') : weapon ? SurvivorIcons.html(weapon.icon) + weapon.name : '';
    const detail = cards.map(card => `${SurvivorIcons.html(SurvivorWeapons.cardPresentation(card,activeWeapon()).icon)}${SurvivorWeapons.cardPresentation(card,activeWeapon()).name} ${MGI18N.t('level.short', survivorArgs({ level: upgradeLevel(card.id) }))} · ${card.school ? BUILD_TUNING[card.school].name : MGI18N.t('hud.detail')}`).join("、");
    return `<span><b>${SurvivorIcons.html(slot)}${slot==='skill'&&SurvivorAbilities.enabled()?MGI18N.t('type.active'):BUILD_SLOTS[slot]}</b> <span>${[base,detail].filter(Boolean).join("、") || MGI18N.t('hud.empty')}</span></span>`;
  }).join("") + survivalAbilityMarkup();
  if (slotMarkup !== lastSlotMarkup) {
    slots.innerHTML = slotMarkup; lastSlotMarkup = slotMarkup;

  }
  const gauge=document.getElementById('postureGauge');
  if(gauge) {
    gauge.hidden=!state.boss;
    const posture=state.boss&&state.boss.posture, config=GAME_DATA.boss.posture;
    const stunned=posture&&posture.stun>0, progress=posture?(stunned?posture.stun/config.stunSeconds:posture.value/config.maximum):0;
    const color=stunned?'#ffd23a':progress>=.75?'#ff4a2b':'#45aef0';
    const stops=[];for(let i=0;i<20;i++)stops.push(`${i/20<progress?color:'#cfc6aa'} ${i*18}deg ${i*18+14}deg`,`#221a24 ${i*18+14}deg ${(i+1)*18}deg`);
    gauge.style.background=`conic-gradient(${stops.join(',')})`;
    gauge.setAttribute('aria-valuenow',String(Math.round(progress*100)));
    gauge.setAttribute('aria-label',stunned?MGI18N.t('hud.updateHud'):MGI18N.t('index.postureGauge'));
    gauge.title=stunned?MGI18N.t('posture.weak'):progress>=.75?MGI18N.t('posture.almost'):MGI18N.t('posture.hint');
    const icon=stunned?'weakpoint':'posture';
    if(gauge.dataset.icon!==icon){gauge.dataset.icon=icon;gauge.innerHTML='<span aria-hidden="true">'+SurvivorIcons.html(icon)+'</span>';}
  }
  updateBossHealthHud();
}


function updateActionControls() {
  Survivor.audio.sync();
  actionControls.hidden = state.mode !== "playing";
  if (typeof updateManualControls === "function") updateManualControls();
  const abilityLabel=SurvivorAbilities.enabled()?SurvivorAbilities.name()+(state.abilities.active?' '+MGI18N.t('level.short', survivorArgs({ level: state.abilities.active.level })):''):'';
  skillButton.dataset.abilityLabel=abilityLabel;
  actionControls.style.cssText = `--action-size: ${gameSettings.actionButtonSize}px`;
  for (const [button, remaining, total, label] of [
    [dashButton, state.dashCooldown, gameSettings.dashCooldown, MGI18N.t('index.dashButton')],
    [skillButton, state.skillCooldown, SurvivorAbilities.cooldown(), SurvivorAbilities.name()]
  ]) {
    const ready = button === dashButton ? state.dashCharges > 0 && state.dashTimer <= 0 : remaining <= 0;
    const chargeColor=button===skillButton?'#ffd23a':'#45aef0';
    button.style.background = `conic-gradient(${chargeColor} ${Math.max(0, 1 - remaining / total) * 360}deg, #8d8574 0deg)`;
    if (button === dashButton) {
      const segments = [], count = maxDashCharges();
      for (let i=0;i<count;i++) {
        const start=i*360/count, end=(i+1)*360/count-6;
        const fraction=i<state.dashCharges ? 1 : i===state.dashCharges ? Math.max(0,1-remaining/total) : 0;
        segments.push(`#45aef0 ${start}deg ${start+(end-start)*fraction}deg`, `#8d8574 ${start+(end-start)*fraction}deg ${end}deg`, `#221a24 ${end}deg ${(i+1)*360/count}deg`);
      }
      button.style.background = `conic-gradient(${segments.join(',')})`;
    }
    button.setAttribute("aria-disabled", String(!ready || state.mode !== "playing"));
    button.setAttribute("aria-label", ready ? MGI18N.t('hud.ready', survivorArgs({ label })) : MGI18N.t('hud.cooling', survivorArgs({ label })));
    button.title = ready ? MGI18N.t('hud.ready', survivorArgs({ label })) : MGI18N.t('hud.cooldown', survivorArgs({ label, ceil: Math.ceil(remaining) }));
  }
}
for (const [button, activate] of [[dashButton, activateDash], [skillButton, activateSkill]]) {
  button.addEventListener("pointerdown", (event) => { event.preventDefault(); event.stopPropagation(); activate(); });
  // 鍵盤與輔助操作仍可使用原生按鈕 click；指標按下已觸發，不重複施放。
  button.addEventListener("click", (event) => { if (event.detail === 0) activate(); });
}



// Live accessors preserve shared state and the legacy globals used by preview/VM callers.
globalThis.Survivor.render = globalThis.Survivor.render || {};
globalThis.Survivor.render.hud = globalThis.Survivor.render.hud || {};
Object.defineProperties(globalThis.Survivor.render.hud, {
  lastSlotMarkup: { enumerable: true, get: () => lastSlotMarkup },
  updateHud: { enumerable: true, get: () => updateHud },
  updateActionControls: { enumerable: true, get: () => updateActionControls }
});
