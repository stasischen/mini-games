if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor'))
  document.write('<script src="startup.js"><\/script>');
function canOffer(card) {
  if(card.ability)return SurvivorAbilities.eligible(card.id);
  if(SurvivorAbilities.enabled()&&card.tier==='ultimate')return false;
  if(card.weaponId)return SurvivorLoadout.choices().some(c=>c.id===card.id);
  if(activeWeapon().kind==='melee' && card.id==='item-split') return false;
  return SurvivorSchools.eligible(card, UPGRADES, state.upgrades, state.schoolRun, GAME_DATA.schoolRules, UPGRADE_TUNING.maxUpgradeLevel);
}
function buildAppearance() { return SurvivorSchools.appearance(UPGRADES, state.upgrades, state.schoolRun, GAME_DATA.schoolRules); }
function transformed(school) { return buildAppearance().forms.includes(school); }
function maxDashCharges() { return UPGRADE_TUNING.dashCharges + (transformed('wind') ? GAME_DATA.schoolRules.windFormCharges : 0); }
function showWeaponChoices() {
  state.pickingWeapon = true;
  state.pendingChoices = GAME_DATA.weapons.map(w => ({...w}));
  showUpgradeChoices();
}

function cardRequirements(card) {
  return (card.requires || []).map(id => SurvivorWeapons.cardPresentation(UPGRADES.find(other => other.id === id),activeWeapon()).name + " " + MGI18N.t('level.short', survivorArgs({ level: 1 }))).join(" ＋ ");
}


function showOverlay(mode) {
  const trialPanel=document.getElementById('trialPanel');if(trialPanel)trialPanel.hidden=true;
  state.mode = mode;
  const exitContract=document.getElementById('contractExitButton');if(exitContract)exitContract.hidden=!state.contract||!['won','over'].includes(mode);
  SurvivorRoutes.menu(mode);
  const contractButton=document.getElementById('contractButton');if(contractButton){contractButton.hidden=MAKER_MODE||PREVIEW_MODE||!['ready','won','over'].includes(mode)||typeof beginContract!=='function'||!globalThis.SurvivorContractLoadout||!globalThis.SurvivorContractLoop||(MGI18N.contentVersions?.['survivor.zh-Hant']!=='contract-1'||MGI18N.lang==='en'&&MGI18N.contentVersions?.['survivor.en']!=='contract-1');if(!contractButton.hidden){contractButton.textContent=MGI18N.t(state.contract?'contract.next':'contract.title');contractButton.title=MGI18N.t('contract.start');}}
  if (mode !== "paused") updateBossHealthHud();
  const pauseBuild=document.getElementById("pauseBuild");
  if(pauseBuild) pauseBuild.hidden=mode!=="paused";
  if(mode==="paused") {updateHud();renderSkillTree(document.getElementById("settingsSkillTree"));}
  updateAttackModeButtons();
  Survivor.audio.sync();
  state.keys.clear(); state.pointerId = null; state.joy = null;
  updateActionControls();
  overlay.classList.remove("hidden"); messageCard.hidden = false; if (messageCard.dataset) messageCard.dataset.mode = mode; upgradePanel.hidden = true; settingsPanel.hidden = true;
  if (mode === "paused") { SurvivorIcons.set(iconEl, "pause"); titleEl.textContent = MGI18N.t('pause.title'); textEl.textContent = MGI18N.t('pause.description'); startButton.textContent = MGI18N.t('pause.resume'); statusEl.textContent = MGI18N.t('pause.status'); SurvivorIcons.set(pauseButton, "settings"); }
  else if (mode === "over") { SurvivorIcons.set(iconEl, "over"); titleEl.textContent = MGI18N.t('loss.title'); textEl.textContent = MGI18N.t('loss.summary', survivorArgs({ elapsed: Math.floor(state.elapsed), value: bestRecord ? MGI18N.t('result.record', survivorArgs({ bestRecord })) : "" })); startButton.textContent = MGI18N.t('loss.restart'); statusEl.textContent = MGI18N.t('loss.status'); SurvivorIcons.set(pauseButton, "settings"); }
  else if (mode === "won") { SurvivorIcons.set(iconEl, "win"); titleEl.textContent = MGI18N.t('win.title', survivorArgs({ name: GAME_DATA.boss.name })); textEl.textContent = MGI18N.t('win.summary', survivorArgs({ name: GAME_DATA.boss.name, elapsed: Math.floor(state.elapsed), value: bestRecord ? MGI18N.t('result.record', survivorArgs({ bestRecord })) : "" })); startButton.textContent = MGI18N.t('win.playAgain'); statusEl.textContent = MGI18N.t('win.status'); SurvivorIcons.set(pauseButton, "settings"); }
  else { SurvivorIcons.set(iconEl, "monster"); titleEl.textContent = MGI18N.t('index.title'); textEl.textContent = MGI18N.t('index.messageText'); startButton.textContent = MGI18N.t('index.startButton'); statusEl.textContent = MGI18N.t('index.status'); }
}


function chooseUpgradeCards(excludedIds = []) {
  state.pickingWeapon = false;
  const eligible = UPGRADES.filter(card => (card.rarity !== "legendary" || card.tier === "ultimate" || Math.random() < GAME_DATA.schoolRules.legendaryChance) && canOffer(card) && !(state.rewardPicking && state.rewardPicked.includes(card.id)));
  eligible.push(...SurvivorAbilities.choices().filter(c=>!(state.rewardPicking&&state.rewardPicked.includes(c.id))));
  const fresh = eligible.filter(card => !excludedIds.includes(card.id));
  // 卡池足夠時，整排換成沒看過的卡；卡池不足仍維持合法且不重複的選項。
  const available = fresh.length >= Math.min(3, eligible.length) ? fresh : eligible;
  if (!available.length) { state.pendingChoices = [{ id: "heal", icon: "heal", name: MGI18N.t('reward.heal'), description: MGI18N.t('reward.heart') }]; }
  else {
    state.pendingChoices = SurvivorSchools.pick(available, state.upgrades, state.schoolRun, {...GAME_DATA.schoolRules, rareWeight:GAME_DATA.schoolRules.rareWeight * (effectLevel("item-clover") ? cardBlock('item-clover','onOffer').actions[0].multiplier : 1)}, [Math.random(), Math.random(), Math.random()]);
  }
  state.pendingChoices=SurvivorLoadout.guarantee(state.pendingChoices.filter(c=>c.id!=='heal'),excludedIds);
  state.pendingChoices=SurvivorAbilities.guarantee(state.pendingChoices,excludedIds);
  if(!state.pendingChoices.length)state.pendingChoices=[{id:'heal',icon:'heal',name:MGI18N.t('reward.heal'),description:MGI18N.t('reward.healNow')}];
  showUpgradeChoices();
}
function renderSkillTree(tree) {
  const hint=document.querySelector('.skill-rule-hint');
  if(hint)hint.textContent=SurvivorAbilities.enabled()?MGI18N.t('tree.survivalRules'):MGI18N.t('tree.rules', survivorArgs({ transformCards: GAME_DATA.schoolRules.transformCards, ultimateCards: GAME_DATA.schoolRules.ultimateCards, fusionCards: GAME_DATA.schoolRules.fusionCards }));
  if(SurvivorAbilities.enabled()){
    tree.innerHTML=survivalAbilityMarkup()+SurvivorAbilityCatalog.all.map(c=>`<span class="${SurvivorAbilities.level(c.id)?'owned':''}">${SurvivorIcons.html(c.icon)}${c.ability==='secret'?MGI18N.t('tree.secret'):MGI18N.t('type.active')} · ${c.name} ${MGI18N.t('level.short', survivorArgs({ level: SurvivorAbilities.level(c.id) }))} · ${SurvivorAbilities.eligible(c.id)?MGI18N.t('tree.available'):SurvivorAbilities.level(c.id)>=5?MGI18N.t('tree.max'):c.ability==='active'&&state.abilities.active?MGI18N.t('tree.locked'):c.ability==='secret'&&state.abilities.secrets.length>=2&&!SurvivorAbilities.level(c.id)?MGI18N.t('tree.full'):c.ability==='secret'?MGI18N.t('tree.requirement', survivorArgs({ name: BUILD_TUNING[c.school].name })):MGI18N.t('hud.empty')}</span>`).join('')+`<div><b>${MGI18N.t('tree.passives')}</b>`+UPGRADES.filter(c=>c.tier!=='ultimate').map(c=>`<span class="${upgradeLevel(c.id)?'owned':''}">${SurvivorIcons.html(c.icon)}${upgradeEscape(c.name)} ${MGI18N.t('level.short', survivorArgs({ level: upgradeLevel(c.id) }))}</span>`).join('')+'</div>';
    return;
  }
  tree.innerHTML = (state.schoolRun ? state.schoolRun.schools : GAME_DATA.schools.map(s => s.id)).concat('neutral').map(school => `<div><b style="color:${school === "neutral" ? "#e5c77d" : BUILD_TUNING[school].color}">${SurvivorIcons.html(school === "neutral" ? "passive" : school)}${school === "neutral" ? MGI18N.t('tree.neutral') : BUILD_TUNING[school].name}</b> ${UPGRADES.filter(card => school === "neutral" ? card.neutral && (!state.schoolRun || state.schoolRun.neutralPool.includes(card.id)) : card.school === school).map(card => `<span class="${upgradeLevel(card.id) ? "owned" : ""}" title="${SurvivorWeapons.cardNote(card,activeWeapon())}${card.requires && card.requires.length ? MGI18N.t('tree.requires', survivorArgs({ value: cardRequirements(card) })) : ""}">${SurvivorIcons.html(SurvivorWeapons.cardPresentation(card,activeWeapon()).icon)}${SurvivorWeapons.cardPresentation(card,activeWeapon()).name} ${MGI18N.t('level.short', survivorArgs({ level: upgradeLevel(card.id) }))}${card.requires && card.requires.length ? " ← " + cardRequirements(card) : ""}</span>`).join("")}</div>`).join("");
}
function showUpgradeChoices() {
  const choices = state.pendingChoices;
  playSound("levelup");
  render();
  state.mode = "levelup"; Survivor.audio.sync(); state.keys.clear(); state.pointerId = null; state.joy = null; updateActionControls(); overlay.classList.remove("hidden"); messageCard.hidden = true; upgradePanel.hidden = false; upgradeCards.innerHTML = "";
  upgradePanel.className = 'upgrade-panel' + (state.pickingWeapon ? ' weapon-picker' : '');
  if (!state.pickingWeapon) renderSkillTree(document.getElementById("skillTree"));
  let selectedIndex = -1;
  const confirm = document.getElementById("confirmUpgrade");
  confirm.disabled = true;
  confirm.onclick = () => applyUpgrade(selectedIndex, choices);
  const reroll = document.getElementById("rerollUpgrade");
  reroll.hidden = !!state.pickingWeapon;
  reroll.disabled = state.pickingWeapon || state.rerollsRemaining <= 0 || !(UPGRADES.some(canOffer)||SurvivorLoadout.choices().length||SurvivorAbilities.choices().length);
  document.getElementById("rerollCount").textContent = String(state.rerollsRemaining);
  reroll.setAttribute("aria-label", MGI18N.t('levelup.reroll', survivorArgs({ rerollsRemaining: state.rerollsRemaining })));
  reroll.title = MGI18N.t('levelup.reroll', survivorArgs({ rerollsRemaining: state.rerollsRemaining }));
  reroll.onclick = rerollUpgradeCards;
  const choiceButtons = [];
  renderUpgradeLoadout();
  state.pendingChoices.forEach((card, index) => {
    const current = card.ability?SurvivorAbilities.level(card.id):card.weaponId?(SurvivorLoadout.owned(card.id)?.level||0):upgradeLevel(card.id), level = MGI18N.t('level.range', survivorArgs({ current, next: current + 1 }));
    const button = document.createElement("button"); button.className = "upgrade-card"; button.type = "button";
    button.dataset.rarity = card.rarity || (card.tier === "ultimate" ? "legendary" : card.tier === "fusion" ? "epic" : card.requires && card.requires.length ? "rare" : "common");
    if (card.school) button.style.setProperty("--school-color", BUILD_TUNING[card.school].color);
    button.setAttribute("aria-label", SurvivorWeapons.cardPresentation(card,activeWeapon()).name + (state.pickingWeapon || card.id === "heal" ? "" : "，" + level));
    button.title = SurvivorWeapons.cardPresentation(card,activeWeapon()).name;
    button.innerHTML = upgradeCardMarkup(card,current);
    button.setAttribute("aria-pressed", "false");
    choiceButtons.push(button); upgradeCards.appendChild(button);
    const preview = () => {
      selectedIndex = index; confirm.disabled = false;
      confirm.setAttribute("aria-label", MGI18N.t('levelup.confirm', survivorArgs({ name: SurvivorWeapons.cardPresentation(card,activeWeapon()).name })));
      confirm.title = MGI18N.t('levelup.confirm', survivorArgs({ name: SurvivorWeapons.cardPresentation(card,activeWeapon()).name }));
      choiceButtons.forEach(node => node.setAttribute('aria-pressed', String(node === button)));

    };
    button.addEventListener('click', preview);button.addEventListener('focus', preview);
    if (!index) preview();
  });
  const rewardText = state.pickingWeapon ? (state.pendingTrial?MGI18N.t('trial.pick'):MGI18N.t('weapon.pick')) : state.rewardPicking ? MGI18N.t('reward.pick', survivorArgs({ rewardChoices: 3-state.rewardChoices })) : MGI18N.t('index.upgradeHeading');
  document.getElementById('upgradeHeading').textContent = rewardText;
  statusEl.textContent = state.pickingWeapon || state.rewardPicking ? rewardText : MGI18N.t('upgrade.select');
}
function rerollUpgradeCards() {
  // 只剩回血備案時，保留重抽次數。
  if (state.pickingWeapon || state.mode !== "levelup" || state.rerollsRemaining <= 0 || !(UPGRADES.some(canOffer)||SurvivorLoadout.choices().length||SurvivorAbilities.choices().length)) return;
  state.rerollsRemaining--;
  chooseUpgradeCards(state.pendingChoices.map(card => card.id));
}
function applyUpgrade(index, choices = state.pendingChoices) {
  if (choices !== state.pendingChoices) return;
  const card = state.pendingChoices[index]; if (!card || state.mode !== "levelup" || (!state.pickingWeapon && card.id !== "heal" && !canOffer(card))) return;
  if (globalThis.SurvivorPreview) SurvivorPreview.stop();
  if (state.pickingWeapon) {
    if(state.pendingTrial){const id=state.pendingTrial;startTrial(id,card.id);return;}
    state.weaponId = card.id; state.pickingWeapon = false; state.pendingChoices = [];
    overlay.classList.add('hidden'); state.mode = 'playing'; spawnEnemy();
    playSound('select'); updateActionControls(); updateHud(); state.lastTime = performance.now(); scheduleFrame(); return;
  }
  const before = { ...state.upgrades };
  if(card.ability)SurvivorAbilities.acquire(card.id);
  else if(card.weaponId)SurvivorLoadout.acquire(card.weaponId);
  else if (card.id === "heal") state.player.health = Math.min(maxPlayerHealth(), state.player.health + Math.ceil(PLAYER_HEALTH / BUILD_TUNING.shieldHealthDivisor));
  else { state.upgrades[card.id] = upgradeLevel(card.id) + 1; if (upgradeLevel(card.id) === 1 && card.effects.some(e => e.feature === "water-ultimate")) state.ultimateTimer = BUILD_TUNING.ultimateSeconds; if (card.effects.some(e => e.feature === "bubble-shield")) { state.player.health = Math.min(maxPlayerHealth(), state.player.health + cardBlock('bubble-shield','onUpgrade').actions[0].amount); } }
  neutralEvent('acquire', state.player.x, state.player.y, card.id);
  state.player.health = Math.min(state.player.health, maxPlayerHealth());
  if (state.schoolRun && !state.schoolRun.starter && card.school) state.schoolRun.starter = card.school;
  if (!card.ability && card.id === 'water-ultimate') { state.ultimateTimers = state.ultimateTimers || {}; state.ultimateTimers.water = BUILD_TUNING.ultimateSeconds; }
  if(SurvivorAbilities.enabled()&&card.school&&!card.ability){
    const previous=SurvivorSchools.counts(UPGRADES.filter(c=>c.tier!=='ultimate'),before);
    if((previous[card.school]||0)<3&&(SurvivorAbilities.counts()[card.school]||0)>=3)skillVisual('card',state.player.x,state.player.y-60,{text:MGI18N.t('tree.unlocked'),color:BUILD_TUNING[card.school].color,life:1.5});
  }
  handleSchoolEvents(SurvivorSchools.growth(UPGRADES, before, state.upgrades, GAME_DATA.schoolRules));
  skillVisual("card", state.player.x, state.player.y - 38, { text: SurvivorWeapons.cardPresentation(card,activeWeapon()).icon || "health", color: card.school ? BUILD_TUNING[card.school].color : "#237bc2", life: .8 });
  playSound("select");
  if (state.rewardPicking) {
    state.rewardPicked.push(card.id); state.rewardChoices--;
    if (state.rewardChoices > 0) { chooseUpgradeCards(); return; }
    state.rewardPicking = false; state.rewardPicked = [];
  }
  state.pendingChoices = []; overlay.classList.add("hidden"); state.mode = "playing"; SurvivorIcons.set(pauseButton, "settings"); updateActionControls(); updateHud(); state.lastTime = performance.now(); scheduleFrame();
}


// Live accessors preserve shared state and the legacy globals used by preview/VM callers.
globalThis.Survivor.ui = globalThis.Survivor.ui || {};
globalThis.Survivor.ui.levelup = globalThis.Survivor.ui.levelup || {};
Object.defineProperties(globalThis.Survivor.ui.levelup, {
  canOffer: { enumerable: true, get: () => canOffer },
  cardRequirements: { enumerable: true, get: () => cardRequirements },
  showOverlay: { enumerable: true, get: () => showOverlay },
  chooseUpgradeCards: { enumerable: true, get: () => chooseUpgradeCards },
  renderSkillTree: { enumerable: true, get: () => renderSkillTree },
  showUpgradeChoices: { enumerable: true, get: () => showUpgradeChoices },
  rerollUpgradeCards: { enumerable: true, get: () => rerollUpgradeCards },
  applyUpgrade: { enumerable: true, get: () => applyUpgrade }
});
