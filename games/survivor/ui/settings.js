if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor'))
  document.write('<script src="startup.js"><\/script>');
function startAudio() { Survivor.audio.unlock(); }
function playSound(id) { return Survivor.audio.play(id); }

function updateAttackModeButtons() {
  for (const id of ['startAttackMode', 'pauseAttackMode']) {
    const button = document.getElementById(id);
    if (!button) continue;
    button.hidden=!canChangeAttackMode();
    const manual = GAME_DATA.attackMode === 'manual';
    button.setAttribute('aria-checked', String(manual));
    button.setAttribute('aria-label', MGI18N.t('index.pauseAttackMode'));
    button.title = manual ? MGI18N.t('settings.switchAuto') : MGI18N.t('settings.switchManual');
    button.innerHTML = '<span class="mode-pixel" aria-hidden="true"></span><span>' + (manual ? MGI18N.t('settings.manual') : MGI18N.t('settings.auto')) + '</span>';
  }
}
function setAttackMode(mode) {
  if (!canChangeAttackMode() || !['manual', 'auto'].includes(mode)) return;
  cancelManualAttack();
  if (state.weaponAttack) state.weaponAttack.charge = 0;
  state.keys.delete('j'); state.keys.delete('k');
  GAME_DATA.attackMode = mode; GAME_DATA.attackModeChosen = true;
  sandboxAttackMode = mode; // Only this sandbox; never overwrite player preferences.
  state.shotTimer = effectiveShotInterval();
  updateAttackModeButtons(); updateActionControls();
}
for (const id of ['startAttackMode', 'pauseAttackMode']) {
  const button = document.getElementById(id);
  if (button) button.addEventListener('click', () => setAttackMode(GAME_DATA.attackMode === 'manual' ? 'auto' : 'manual'));
}
function updateSettingsButtons() {
  updateAttackModeButtons();
  for (const [id, key, icon, label] of [["soundToggle", "sound", "sound", MGI18N.t('settings.sound')], ["musicToggle", "music", "music", MGI18N.t('settings.music')]]) {
    const button = document.getElementById(id);
    if (!button) continue;
    button.innerHTML = SurvivorIcons.html(gameSettings[key] ? icon : key === "music" ? "music-off" : "mute");
    button.setAttribute("aria-label", gameSettings[key] ? MGI18N.t('settings.on', survivorArgs({ label })) : MGI18N.t('settings.off', survivorArgs({ label })));
    button.setAttribute("title", gameSettings[key] ? MGI18N.t('settings.on', survivorArgs({ label })) : MGI18N.t('settings.off', survivorArgs({ label })));
    button.setAttribute("aria-pressed", String(gameSettings[key]));
  }
  Survivor.audio.sync();
  vibrationToggle.setAttribute("aria-pressed",String(gameSettings.vibration));
  vibrationToggle.innerHTML = SurvivorIcons.html("vibration") + (gameSettings.vibration ? MGI18N.t('settings.vibrationToggle2') : MGI18N.t('settings.vibrationToggle'));
}

function updateSettingValue(key, value) {
  gameSettings[key] = Number(value);
  // 保留舊測試／展示呼叫的數值接合；玩家設定介面不再編輯或儲存玩法數值。
  if (SETTING_CONTROLS.some(item=>item.key===key)) {
    ENEMY_TYPES[0].speed=gameSettings.enemySpeed;ENEMY_TYPES[0].hp=gameSettings.enemyHealth;
    ENEMY_TYPES[1].speed=gameSettings.secondEnemySpeed;ENEMY_TYPES[1].hp=gameSettings.secondEnemyHealth;
    PLAYER_SPEED=gameSettings.playerSpeed;PLAYER_HEALTH=gameSettings.playerHealth;SHOT_INTERVAL=gameSettings.shotInterval;
    if(state.mode!=="playing" && state.mode!=="levelup") state.player.health=PLAYER_HEALTH;
  }
  applyPlayerSettings();
  state.joy=null; state.pointerId=null;
  if (!gameSettings.hitFeedback || gameSettings.feedbackIntensity===0) {state.hitStop=0;state.hitShake=0;}
  saveSettings(); Survivor.audio.sync(); updateHud(); updateActionControls();
}

function makeSettingsControls() {
  const fixed={};
  for (const id of ["pauseAttackMode","musicToggle","soundToggle","vibrationToggle"]) fixed[id]=document.getElementById(id);
  settingsControls.innerHTML = "";
  const groups = [
    [MGI18N.t('settings.controls'),['joystickFollow','joystickRadius','joystickDeadZone']],
    [MGI18N.t('settings.feedback'),['hitFeedback','feedbackIntensity']],
    [MGI18N.t('settings.audio'),['musicVolume','soundVolume']],
    [MGI18N.t('settings.display'),['lowEffects']]
  ];
  const labels={...MGI18N.get('defaults')['settings.labels'],joystickFollow:MGI18N.t('settings.joystickFollow'),hitFeedback:MGI18N.t('settings.hitFeedback'),lowEffects:MGI18N.t('settings.lowEffects')};
  for (const [title,keys] of groups) {
    const group=document.createElement('fieldset'), legend=document.createElement('legend');
    legend.textContent=title;group.appendChild(legend);settingsControls.appendChild(group);
    if (keys.includes('joystickFollow')) group.appendChild(fixed.pauseAttackMode);
    if (keys.includes('hitFeedback')) group.appendChild(vibrationToggle);
    if (keys.includes('musicVolume')) for(const id of ['musicToggle','soundToggle']) group.appendChild(fixed[id]);
    for (const key of keys) {
      const bounds=SurvivorData.PLAYER_BOUNDS[key];
      if (!bounds) {
        const button=document.createElement('button');button.type='button';button.className='settings-action';button.id='setting-'+key;
        const refresh=()=>{button.textContent=MGI18N.t(gameSettings[key]?'settings.on':'settings.off', survivorArgs({ label: labels[key] }));button.setAttribute('aria-checked',String(gameSettings[key]));};
        button.setAttribute('role','switch');button.addEventListener('click',()=>{gameSettings[key]=!gameSettings[key];applyPlayerSettings();state.joy=null;state.pointerId=null;if(!gameSettings.hitFeedback){state.hitStop=0;state.hitShake=0;}saveSettings();refresh();});
        refresh();group.appendChild(button);continue;
      }
      const row=document.createElement('label');row.className='setting-row';
      const heading=document.createElement('span');heading.className='setting-heading';
      const name=document.createElement('strong');name.textContent=labels[key];
      const value=document.createElement('span');value.className='setting-value';
      const range=document.createElement('input');range.type='range';range.id='setting-'+key;
      range.min=bounds[0];range.max=bounds[1];range.step=bounds[2];range.value=gameSettings[key];
      const show=()=>{value.textContent=key.endsWith('Volume')?Math.round(Number(range.value)*100)+'%':String(range.value);};
      range.setAttribute('aria-label',labels[key]);range.addEventListener('input',()=>{show();updateSettingValue(key,range.value);});
      heading.append(name,value);row.append(heading,range);group.appendChild(row);show();
    }
  }
  updateSettingsButtons();
}

let settingsReturnMode = "ready";
function openSettings() {
  if (state.mode === "transition") return;
  if (state.mode === "playing") togglePause();
  settingsReturnMode = state.mode;
  makeSettingsControls(); updateHud(); messageCard.hidden = true; upgradePanel.hidden = true;
  settingsPanel.hidden = false; overlay.classList.remove("hidden");
}
function closeSettings() {
  if (globalThis.SurvivorPreview) SurvivorPreview.stop();
  settingsPanel.hidden = true; messageCard.hidden = false;
  showOverlay(settingsReturnMode);
}



// Live accessors preserve shared state and the legacy globals used by preview/VM callers.
globalThis.Survivor.ui = globalThis.Survivor.ui || {};
globalThis.Survivor.ui.settings = globalThis.Survivor.ui.settings || {};
Object.defineProperties(globalThis.Survivor.ui.settings, {
  startAudio: { enumerable: true, get: () => startAudio },
  playSound: { enumerable: true, get: () => playSound },
  updateSettingsButtons: { enumerable: true, get: () => updateSettingsButtons },
  updateSettingValue: { enumerable: true, get: () => updateSettingValue },
  makeSettingsControls: { enumerable: true, get: () => makeSettingsControls },
  settingsReturnMode: { enumerable: true, get: () => settingsReturnMode },
  openSettings: { enumerable: true, get: () => openSettings },
  closeSettings: { enumerable: true, get: () => closeSettings }
});
