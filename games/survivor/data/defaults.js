(function initSurvivorFile() {
  if (globalThis.mgLoadBlocked) return;
  if (globalThis.document?.readyState === 'loading' && (!globalThis.MGI18N?.has('survivor') || !MGI18N.has('score'))) {
    // mg-recovery begin
    function mgLoadFailed() {
      if (window.mgLoadBlocked) return;
      window.mgLoadBlocked = true;
      const box = document.createElement('dialog');
      box.id = 'mgLoadError';
      box.textContent = "遊戲尚未載入完成，請連上網路後重新整理。";
      box.oncancel = e => e.preventDefault();
      (document.body || document.documentElement).append(box);
      box.showModal();
      window.addEventListener('online', () => location.reload(), {once:true});
    }
    // mg-recovery end
    globalThis.resumeSurvivor = initSurvivorFile;
    globalThis.survivorStartupFailed = mgLoadFailed;
    // Old pages have already queued scripts without guards. Parse the remaining
    // script tags into an inert template so the document can still finish loading.
    document.write('<script src="startup.js" onerror="survivorStartupFailed()"><\/script>' +
      '<script>if (window.mgLoadBlocked) document.write("<template>");<\/script>');
    return;
  }
// Core player settings and shared rules. Load the complete data/manifest.js before schema.js.
// schoolRules units: docs/survivor-school-redesign-validation.md.
globalThis.SURVIVOR_DEFAULTS = {
  "schemaVersion": 1,
  "playerDefaults": {
    "attackMode": "manual",
    "attackModeChosen": false,
    "joystickFollow": true,
    "joystickRadius": 35,
    "joystickDeadZone": 4,
    "hitFeedback": true,
    "feedbackIntensity": 1,
    "vibration": true,
    "sound": true,
    "music": true,
    "soundVolume": 1,
    "musicVolume": 1,
    "lowEffects": false
  },
  "attackMode": "manual",
  "attackModeChosen": false,
  "joystick": {
    "follow": true,
    "radius": 35,
    "deadZone": 4
  },
  "visuals": {
    "spriteOutline": true
  },
  "tuning": {
    "maxUpgradeLevel": 5,
    "levelupRerolls": 2,
    "splashBaseRadius": 22,
    "splashPerLevel": 10,
    "invincibleSeconds": 1,
    "waterSizePerLevel": 0.2,
    "damagePerLevel": 0.25,
    "fireRateReduction": 0.1,
    "extraShotAngle": 0.18,
    "moveSpeedPerLevel": 0.12,
    "magnetPerLevel": 0.4,
    "playerSpeed": 190,
    "playerHealth": 90,
    "enemyLimit": 26,
    "enemySpeed": 75,
    "enemyRadius": 17,
    "enemyDamage": 15,
    "enemyHealth": 120,
    "secondEnemySpeed": 105,
    "secondEnemyDamage": 12,
    "enemyShootLevel": 8,
    "enemyShotInterval": 3,
    "secondEnemyShotInterval": 5,
    "enemyShotSpeed": 110,
    "enemyShotDamage": 6,
    "enemyShotGap": 0.65,
    "enemyShotLimit": 12,
    "enemySpeedGrowth": 0.05,
    "secondEnemyHealth": 70,
    "waveSeconds": 120,
    "teacherHealth": 2000,
    "teacherShotDamage": 12,
    "teacherShotCount": 3,
    "teacherShotSpread": 0.28,
    "teacherShotLimit": 36,
    "shotInterval": 0.72,
    "projectileDamage": 35,
    "projectileSpeed": 390,
    "projectileLimit": 24,
    "gemLimit": 24,
    "gemPullRadius": 105,
    "xpToLevel": 5,
    "xpGrowthPerLevel": 1,
    "dashCooldown": 1.2,
    "dashCharges": 2,
    "dashInvincible": 0.18,
    "perfectWindow": 0.18,
    "perfectHeal": 2,
    "perfectShield": 0.35,
    "perfectSlowSeconds": 0.3,
    "perfectSlowScale": 0.35,
    "dashAttackSeconds": 1,
    "dashAttackDamage": 1.8,
    "dashAttackSize": 1.5,
    "dashSeconds": 0.15,
    "dashMultiplier": 3,
    "bombCooldown": 8,
    "bombDelay": 0.6,
    "bombDamage": 100,
    "bombRadius": 110,
    "bombKnockback": 55,
    "actionButtonSize": 88,
    "autoHealSeconds": 10
  },
  "build": {
    "water": {
      "name": SurvivorZh['element.water'].name,
      "color": "#35b9ff"
    },
    "wind": {
      "name": SurvivorZh['element.wind'].name,
      "color": "#70e7ba"
    },
    "thunder": {
      "name": SurvivorZh['element.thunder'].name,
      "color": "#bf83ff"
    },
    "splashDamageBase": 0.2,
    "splashDamageGrowth": 0.1,
    "chainGrowth": 0.25,
    "fieldRadiusGrowth": 0.1,
    "supportSplashDamage": 0.35,
    "healIntervalMultiplier": 0.8,
    "shieldHealthDivisor": 5,
    "ultimateSeconds": 10,
    "cloudSeconds": 2,
    "ultimateDamage": 80,
    "ultimateGrowth": 0.3,
    "tornadoRadius": 80,
    "tornadoSpeed": 2.5,
    "tornadoTick": 0.4,
    "attackRadius": 720,
    "shotRange": 720,
    "windSpeed": 0.18,
    "movingRate": 0.12,
    "stunSeconds": 0.5,
    "counterRadius": 130,
    "counterDamage": 25,
    "supportChance": 0.25,
    "slowSeconds": 1.2,
    "slowMultiplier": 0.55,
    "pushDistance": 28,
    "pullDistance": 38,
    "chainRadius": 100,
    "chainDamage": 0.5,
    "fieldSeconds": 2,
    "fieldRadius": 36,
    "fieldInterval": 0.4,
    "fieldDamage": 12,
    "fieldLimit": 18,
    "trailSpacing": 24,
    "skillRadiusMultiplier": 1.25,
    "skillDamageMultiplier": 0.5
  },
  "schools": [
    {
      "id": "water",
      "spirit": SurvivorZh['school.water'].spirit,
      "form": SurvivorZh['school.water'].form,
      "attackCard": "water-attack"
    },
    {
      "id": "wind",
      "spirit": SurvivorZh['school.wind'].spirit,
      "form": SurvivorZh['school.wind'].form,
      "attackCard": "wind-attack"
    },
    {
      "id": "thunder",
      "spirit": SurvivorZh['school.thunder'].spirit,
      "form": SurvivorZh['school.thunder'].form,
      "attackCard": "thunder-attack"
    }
  ],
  "schoolRules": {
    "schoolsPerRun": 3,
    "cardsPerSchool": 7,
    "transformCards": 3,
    "ultimateCards": 5,
    "fusionCards": 2,
    "legendaryChance": 0.075,
    "rareWeight": 0.8,
    "ownedWeight": 0.35,
    "starterWeight": 0.75,
    "bigDropEvery": 5,
    "bigDropSize": 1.7,
    "bigDropDamage": 1.6,
    "bigDropPush": 45,
    "fountainSeconds": 6,
    "fountainRadius": 145,
    "fountainPush": 65,
    "wetSeconds": 3,
    "wetDamage": 0.15,
    "rainSeconds": 10,
    "rainDuration": 3,
    "windBladeDamage": 0.4,
    "windBladeRange": 140,
    "gustSeconds": 8,
    "gustRadius": 150,
    "gustPush": 65,
    "refundCharge": 0.5,
    "lightSpeed": 0.1,
    "lightMagnet": 0.25,
    "eyeWait": 1,
    "eyeRadius": 65,
    "eyePush": 35,
    "chargeKills": 10,
    "chargeDamage": 2.5,
    "rodSeconds": 6,
    "rodDuration": 4,
    "rodRadius": 120,
    "rodDamage": 25,
    "rodTick": 1,
    "thunderStepStun": 0.5,
    "staticSeconds": 1,
    "staticDamage": 20,
    "superconductorJumps": 1,
    "waterFormSize": 0.25,
    "windFormCharges": 1,
    "thunderFormRange": 0.4
  },
  "neutralRules": {
    "wavePush": 55,
    "waveDamage": 18,
    "waveCooldown": 0.6,
    "itemsPerRun": 9,
    "bombChance": 0.1,
    "bombDelay": 0.6,
    "bombRadius": 70,
    "bombDamage": 45,
    "birdRadius": 65,
    "birdReach": 90,
    "birdSeconds": 0.8,
    "birdDamage": 20,
    "bankEvery": 10,
    "bankStep": 0.01,
    "bankCap": 0.3,
    "splitDamage": 0.5,
    "splitAngle": 0.5,
    "magnetMultiplier": 2.5,
    "crownDamage": 0.3,
    "crownHealth": 18,
    "luckyRareMultiplier": 1.6,
    "cookieKills": 20
  },
  "bodySeparation": {
    "enabled": true,
    "radiusScale": 1,
    "playerForce": 1,
    "enemyForce": 0.25
  },
  "hitJuice": {
    "enabled": true,
    "intensity": 1
  },
  "bodyContact": {
    "pushOnly": false,
    "damageScale": 0.25
  },
  "knockback": {
    "enabled": true,
    "strength": 1,
    "bossMass": 40,
    "minibossMass": 8,
    "bossMultiplier": 0,
    "slideSeconds": 0.2
  },
  "cards": []
};
})();
