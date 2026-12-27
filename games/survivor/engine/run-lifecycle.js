if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor'))
  document.write('<script src="startup.js"><\/script>');
function resetGame() {
  state.trial=null; state.contract=null; state.scoreSent=false; state.rankedStage=-1;
  overlay.classList.remove('score-space');
  if (typeof cancelManualAttack === "function") cancelManualAttack();
  state.specialCooldown=0; state.manualTiming=null; state.manualRecovery=0; state.manualDashUsed=false; state.manualLeap=null;
  state.trauma=0; state.inputBuffer=null; state.hitStop=0; state.hitShake=0; state.hitShakePixels=0; state.juiceClock=0;
  state.stageIndex = MAKER_MODE && typeof location!=='undefined' ? Math.max(0,STAGES.findIndex(s=>s.id===new URLSearchParams(location.search).get('stage'))) : 0; state.stageElapsed = 0; state.stageTransition = 0;
  resetEncounters();
  state.enemyHazards = []; state.makerFields = []; state.makerTimers = {};
  state.schoolRun = PREVIEW_MODE ? null : SurvivorSchools.createRun(GAME_DATA, Array.from({length:64}, () => Math.random()));
  state.neutral = { kills:0, gems:0, birdAngle:0, birdTimer:0, bombs:[] };
  state.survivalRoute=null;state.survivalWave=null;state.abilities=null;state.loadout=null;state.weaponEffects=[];state.weaponContext=null;state.pendingTrial=null;
  state.pickingWeapon = false; state.weaponId = 'water-ball'; state.swingCount = 0; state.weaponAttack=null; state.lastWeaponAttack=null; state.attackRecovery=0; state.schoolCombat = { shots:0, kills:0, chargedUsed:0, timers:{}, bubble:false, still:0, rods:[] };
  resetMap();
  for (const visual of state.vfx) state.vfxPool.push(visual);
  state.vfx = [];
  for (const field of state.fields) state.fieldPool.push(field);
  state.fields = []; state.trailDistance = 0; state.ultimateTimer = 0; state.ultimateTimers = {}; state.ultimateVisuals = {}; state.ultimateVisual = null; state.moveRate = 0;
  state.dashCharges = UPGRADE_TUNING.dashCharges; state.dashAttack = 0; state.slowMotion = 0; state.dashGhosts = [];
  state.dashBodyPass = 0; state.dashTimer = 0; state.dashCooldown = 0; state.skillCooldown = 0;
  state.dashX = 1; state.dashY = 0; state.faceX = 1; state.faceY = 0;
  state.bomb = null; state.bombBlast = null; state.pointerId = null;
  for (const item of state.projectiles) state.projectilePool.push(item);
  for (const item of state.gems) state.gemPool.push(item);
  for (const item of state.effects) state.effectPool.push(item);
  state.player = { x: state.width * MAP_SCREENS / 2, y: state.height * MAP_SCREENS / 2, r: 18, health: PLAYER_HEALTH, invincible: 0, hitFlash: 0, walkPhase: 0, moving: false, facing: 1 };
  state.enemies = [];
  for (const item of state.enemyShots) state.enemyShotPool.push(item);
  state.enemyShots = [];
  state.bookShotTimer = 0; state.bookNoticeTimer = 0; state.bookShootingStarted = false;
  enemyNotice.hidden = true;
  state.boss = null; state.bossIntro = 0; state.bossZone = null;
  clearBossMoves(); state.bossPhase = 1; state.bossPhasePause = 0; state.bossRest = 0; state.lastBossMoves = []; state.bossShout = 0; state.bossShake = 0;
  state.projectiles = [];
  state.gems = [];
  state.effects = [];
  state.elapsed = 0;
  state.spawnTimer = 0.5;
  state.shotTimer = 0.15;
  state.healTimer = 0;
  state.xp = 0;
  state.level = 1;
  state.upgrades = {}; state.pendingChoices = []; state.rerollsRemaining = LEVELUP_REROLLS;
  state.keys.clear();
  state.joy = null;
  state.player.health = PLAYER_HEALTH;
  updateCamera(); updateHud();
}

let lastContract=-1,contractQueue=[];
const contractPairs=[['water-ball','orbit-cookie'],['candy-hammer','return-donut'],['candy-sword','popcorn-bomb']];
function beginContract(){
  if(MAKER_MODE||PREVIEW_MODE||!SURVIVAL_MODE||!globalThis.SurvivorContractLoadout||!globalThis.SurvivorContractLoop||(MGI18N.contentVersions?.['survivor.zh-Hant']!=='contract-1'||MGI18N.lang==='en'&&MGI18N.contentVersions?.['survivor.en']!=='contract-1'))return;
  if(!contractQueue.length){
    contractQueue=[0,1,2];
    for(let i=2;i>0;i--){const j=Math.floor(Math.random()*(i+1));[contractQueue[i],contractQueue[j]]=[contractQueue[j],contractQueue[i]];}
    if(contractQueue[0]===lastContract)[contractQueue[0],contractQueue[1]]=[contractQueue[1],contractQueue[0]];
  }
  lastContract=contractQueue.shift();
  const routes=SurvivorRoutes.all.map(r=>r.id);
  startGame({route:routes[lastContract],weapons:contractPairs[lastContract],seconds:60,goal:30});
}
function contractRecord(){
  try{return Number(localStorage.getItem('survivor-contract-clears'))||0;}catch{return 0;}
}
function contractKills(){return state.schoolCombat?.kills||0;}
function contractStatus(){
  const c=state.contract;
  return MGI18N.t('contract.goal',{seconds:Math.max(0,Math.ceil(c.seconds-state.elapsed)),kills:contractKills(),goal:c.goal});
}
function finishContract(won){
  const c=state.contract,kills=contractKills(),seconds=Math.floor(state.elapsed);
  const clear=won&&seconds>=c.seconds&&kills>=c.goal;
  if(clear)try{localStorage.setItem('survivor-contract-clears',String(contractRecord()+1));}catch{}
  showOverlay(clear?'won':'over');
  titleEl.textContent=MGI18N.t(clear?'contract.clear':'contract.fail');
  startButton.textContent=MGI18N.t('contract.retry');
  textEl.textContent=SurvivorRoutes.route().name+' · '+MGI18N.t('contract.summary',{kills,goal:c.goal,seconds})+' · '+MGI18N.t('contract.clears',{n:contractRecord()});
  statusEl.textContent=contractStatus();
}
function startGame(contract=null) {
  const route=contract?contract.route:SurvivorRoutes.selected();
  if (globalThis.SurvivorPreview) SurvivorPreview.stop();
  resetGame();
  state.survivalRoute=route;state.contract=contract;
  if (!contract&&!MAKER_MODE && route === 'forest' && state.stageIndex === 0) state.rankedStage = 0;
  enterRunMode();
  state.mode = "playing";
  overlay.classList.add("hidden");
  SurvivorIcons.set(pauseButton, "settings");
  state.lastTime = performance.now();
  scheduleFrame();
  if(SURVIVAL_MODE){SurvivorLoadout.initialize();if(contract){state.loadout=[];for(const id of contract.weapons){SurvivorLoadout.acquire(id);SurvivorLoadout.acquire(id);}}spawnEnemy();}else if(PREVIEW_MODE)spawnEnemy();else showWeaponChoices();
  updateActionControls();
  playSound("click");
}

function boardResult(score, reason, showTime=true) {
  // Older cached pages may still have the original dictionary.
  if (MGI18N.boardLabels !== 'survivor') return '';
  const time = showTime ? MGI18N.t('board.value', survivorArgs({time:(score / 100).toFixed(2)})) : '';
  return [time, reason && reason()].filter(Boolean).join(' ');
}

function appendBoardResult(host, message) {
  if (!message) return;
  const row = document.createElement('span');
  row.className = 'board-time';
  row.style.display = 'block';
  row.textContent = message;
  host.appendChild(row);
}

function finishRun(won) {
  if(state.contract){finishContract(won);return;}
  if (state.trial) {
    const { definition, elapsed, custom } = state.trial;
    saveTrialRecord(definition.id, elapsed, won, custom);
    const valid = won && Number.isFinite(elapsed) && elapsed > 0;
    const score = Math.max(1, Math.round(elapsed * 100));
    trialMenu(valid ? MGI18N.t('trial.time', survivorArgs({ toFixed: (score / 100).toFixed(2) })) : won ? MGI18N.t('trial.won') : MGI18N.t('trial.retry'));
    appendBoardResult(document.getElementById('trialTitle'), boardResult(Math.round(elapsed * 100), () => MGI18N.t('board.trial'), !valid));
    return;
  }
  const complete = !MAKER_MODE && state.survivalRoute === 'forest' && state.rankedStage === state.stageIndex;
  if (won && !PREVIEW_MODE && state.stageIndex < STAGES.length - 1) {
    // 換場保留本局成長與血量，清空上一關的攻擊、警示、怪物與操作輸入。
    const progress = { survivalRoute:state.survivalRoute, abilities:state.abilities, skillCooldown:state.skillCooldown, loadout:state.loadout, weaponId: state.weaponId, swingCount: state.swingCount, stageIndex: state.stageIndex+1, elapsed: state.elapsed, level: state.level, xp: state.xp, upgrades: state.upgrades, schoolRun: state.schoolRun, schoolCombat: state.schoolCombat, neutral: state.neutral, rerolls:state.rerollsRemaining, health: state.player.health };
    resetGame();
    if (complete) state.rankedStage = progress.stageIndex;
    if(progress.abilities){progress.abilities.effects=[];progress.abilities.shield=null;progress.abilities.linger=0;}
    Object.assign(state, { survivalRoute:progress.survivalRoute, abilities:progress.abilities, skillCooldown:progress.skillCooldown, loadout:progress.loadout, weaponId: progress.loadout?.[0].weaponId || progress.weaponId, swingCount: progress.swingCount, stageIndex: progress.stageIndex, elapsed: progress.elapsed, level: progress.level, xp: progress.xp, upgrades: progress.upgrades, schoolRun: progress.schoolRun, schoolCombat: progress.schoolCombat, neutral:progress.neutral, rerollsRemaining:progress.rerolls, stageTransition: 2, mode: "transition" });
    state.player.health = progress.health;
    updateHud(); updateActionControls(); return;
  }
  clearBossMoves(); state.bossZone = null; state.bossShake = 0;
  bestRecord = Math.max(bestRecord, Math.floor(state.elapsed));
  try { localStorage.setItem(RECORD_KEY, String(bestRecord)); } catch (_) { /* 無法儲存紀錄時不影響結算 */ }
  playSound(won ? "win" : "over");
  const score = Math.round(state.elapsed * 100);
  const reason = MAKER_MODE ? () => MGI18N.t('board.maker')
    : !won || !complete || state.stageIndex !== STAGES.length - 1 ? () => MGI18N.t('board.rule')
    : !Number.isSafeInteger(score) || score < 1 || score > 8640000 ? () => MGI18N.t('board.range') : '';
  const message = boardResult(score, reason);
  if (MAKER_MODE && window.openSurvivorMaker) {
    window.openSurvivorMaker([MGI18N.t(won ? 'maker.passed' : 'maker.finished'), message].filter(Boolean).join(' '));
  } else {
    showOverlay(won ? "won" : "over");
    appendBoardResult(textEl, message);
  }
  if (!reason && !state.scoreSent) submitRun(score);
}

function submitRun(score) {
  state.scoreSent = true;
  try {
    window.GameCabinet?.submit('survivor', score, { board: 'best' });
    // 保留位置到下局，避免手指按下時表單消失，放開時按鈕已移位。
    if (document.querySelector('[data-game="survivor"]')?.offsetHeight) overlay.classList.add('score-space');
  } catch {}
}



// Module accessors; original global functions and loop facade remain unchanged.
globalThis.Survivor.engine = globalThis.Survivor.engine || {};
globalThis.Survivor.engine['run-lifecycle'] = globalThis.Survivor.engine['run-lifecycle'] || {};
Object.defineProperties(globalThis.Survivor.engine['run-lifecycle'], {
  resetGame: { enumerable: true, get: () => resetGame },
  startGame: { enumerable: true, get: () => startGame },
  finishRun: { enumerable: true, get: () => finishRun }
});
