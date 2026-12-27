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
// Authoritative default weapons data; Maker edits copies through SurvivorData.
SURVIVOR_DEFAULTS.weapons = [
  {
    "id": "water-ball",
    "baseShape": "projectile",
    "comboShape": "projectile",
    "chargeShape": "projectile",
    "direction": "nearest",
    "chargeStun": 0,
    "name": SurvivorZh['weapons.water-ball'].name,
    "icon": "big-water",
    "description": SurvivorZh['weapons.water-ball'].description,
    "kind": "projectile",
    "comboEnabled": true,
    "chargeEnabled": true,
    "comboEvery": 3,
    "comboReset": 1.1,
    "comboMultiplier": 1.6,
    "chargeSeconds": 1,
    "chargeMultiplier": 2.5,
    "moveRetention": 0.35,
    "chargeSize": 1.7,
    "comboSize": 1.5,
    "comboPush": 30,
    "finisherRecovery": 0,
    "stepDistance": 0,
    "dashThrust": false,
    "splashSize": 2.5,
    "splashDamage": 0.3,
    "thrustWidth": 18,
    "timing": {
      "windup": 0.1,
      "active": 0.05,
      "recovery": 0.12,
      "cooldown": 0,
      "inputBuffer": 0.12
    },
    "specialKind": "water-fan",
    "specialCooldown": 6,
    "specialCount": 5,
    "specialSpread": 0.18,
    "specialRange": 420,
    "specialDamage": 2,
    "specialLeapDistance": 80,
    "specialLeapSeconds": 0.25,
    "feedback": {
      "primary": {
        "level": "small",
        "hitStop": 1,
        "shake": 1
      },
      "combo": {
        "level": "small",
        "hitStop": 1,
        "shake": 1
      },
      "charge": {
        "level": "medium",
        "hitStop": 1,
        "shake": 1
      },
      "special": {
        "level": "small",
        "hitStop": 1,
        "shake": 1
      },
      "dash": {
        "level": "small",
        "hitStop": 1,
        "shake": 1
      }
    }
  },
  {
    "id": "candy-hammer",
    "baseShape": "sector",
    "comboShape": "spin",
    "chargeShape": "sector",
    "direction": "nearest",
    "chargeStun": 0.8,
    "name": SurvivorZh['weapons.candy-hammer'].name,
    "icon": "candy-hammer",
    "description": SurvivorZh['weapons.candy-hammer'].description,
    "kind": "melee",
    "interval": 0.7,
    "arcDegrees": 120,
    "radius": 70,
    "damageMultiplier": 1.6,
    "push": 15,
    "spinEvery": 4,
    "damageReduction": 0.15,
    "comboEnabled": true,
    "chargeEnabled": true,
    "comboEvery": 4,
    "comboReset": 1.1,
    "comboMultiplier": 1.6,
    "chargeSeconds": 1,
    "chargeMultiplier": 2.5,
    "moveRetention": 0.35,
    "chargeSize": 1.7,
    "comboSize": 1.5,
    "comboPush": 30,
    "finisherRecovery": 0,
    "stepDistance": 0,
    "dashThrust": false,
    "splashSize": 2.5,
    "splashDamage": 0.3,
    "thrustWidth": 18,
    "timing": {
      "windup": 0.1,
      "active": 0.05,
      "recovery": 0.12,
      "cooldown": 0,
      "inputBuffer": 0.12
    },
    "specialKind": "leap",
    "specialCooldown": 6,
    "specialCount": 1,
    "specialSpread": 0,
    "specialRange": 110,
    "specialDamage": 2,
    "specialLeapDistance": 80,
    "specialLeapSeconds": 0.25,
    "feedback": {
      "primary": {
        "level": "small",
        "hitStop": 1,
        "shake": 1
      },
      "combo": {
        "level": "small",
        "hitStop": 1,
        "shake": 1
      },
      "charge": {
        "level": "medium",
        "hitStop": 1,
        "shake": 1
      },
      "special": {
        "level": "small",
        "hitStop": 1,
        "shake": 1
      },
      "dash": {
        "level": "small",
        "hitStop": 1,
        "shake": 1
      }
    }
  },
  {
    "id": "candy-sword",
    "baseShape": "sector",
    "comboShape": "line",
    "chargeShape": "line",
    "direction": "nearest",
    "chargeStun": 0,
    "name": SurvivorZh['weapons.candy-sword'].name,
    "icon": "candy-sword",
    "description": SurvivorZh['weapons.candy-sword'].description,
    "kind": "melee",
    "interval": 0.45,
    "arcDegrees": 100,
    "radius": 80,
    "damageMultiplier": 1,
    "push": 15,
    "spinEvery": 3,
    "damageReduction": 0,
    "comboEnabled": true,
    "chargeEnabled": true,
    "comboEvery": 3,
    "comboReset": 1.1,
    "comboMultiplier": 2.5,
    "chargeSeconds": 1,
    "chargeMultiplier": 2.5,
    "moveRetention": 0.35,
    "chargeSize": 1.7,
    "comboSize": 1.5,
    "comboPush": 30,
    "finisherRecovery": 0.35,
    "stepDistance": 12,
    "dashThrust": true,
    "splashSize": 2.5,
    "splashDamage": 0.3,
    "thrustWidth": 18,
    "timing": {
      "windup": 0.1,
      "active": 0.05,
      "recovery": 0.12,
      "cooldown": 0,
      "inputBuffer": 0.12
    },
    "specialKind": "sword-wave",
    "specialCooldown": 6,
    "specialCount": 1,
    "specialSpread": 0,
    "specialRange": 420,
    "specialDamage": 2,
    "specialLeapDistance": 80,
    "specialLeapSeconds": 0.25,
    "feedback": {
      "primary": {
        "level": "small",
        "hitStop": 1,
        "shake": 1
      },
      "combo": {
        "level": "small",
        "hitStop": 1,
        "shake": 1
      },
      "charge": {
        "level": "medium",
        "hitStop": 1,
        "shake": 1
      },
      "special": {
        "level": "small",
        "hitStop": 1,
        "shake": 1
      },
      "dash": {
        "level": "small",
        "hitStop": 1,
        "shake": 1
      }
    }
  }
];
})();
