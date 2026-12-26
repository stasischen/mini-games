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
// water school and fusion cards; original indices preserve offer order.
SURVIVOR_DEFAULTS.cards[9] = {
  "id": "water-attack",
  "school": "water",
  "slot": "attack",
  "tier": "entry",
  "icon": "water-attack",
  "name": SurvivorZh['cards.water-attack'].name,
  "description": SurvivorZh['cards.water-attack'].description,
  "descriptionMelee": SurvivorZh['cards.water-attack'].descriptionMelee,
  "maxLevel": 5,
  "requires": [],
  "effects": [
    {
      "type": "aoe",
      "feature": "water-attack",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.water-attack'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[10] = {
  "id": "water-skill",
  "school": "water",
  "slot": "skill",
  "requires": [],
  "icon": "water-skill",
  "name": SurvivorZh['cards.water-skill'].name,
  "description": SurvivorZh['cards.water-skill'].description,
  "descriptionMelee": SurvivorZh['cards.water-skill'].descriptionMelee,
  "maxLevel": 5,
  "effects": [
    {
      "type": "slow",
      "feature": "water-skill",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.water-skill'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[11] = {
  "id": "water-dash",
  "school": "water",
  "slot": "dash",
  "requires": [],
  "icon": "water-dash",
  "name": SurvivorZh['cards.water-dash'].name,
  "description": SurvivorZh['cards.water-dash'].description,
  "descriptionMelee": SurvivorZh['cards.water-dash'].descriptionMelee,
  "maxLevel": 5,
  "effects": [
    {
      "type": "dash-trail",
      "feature": "water-dash",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.water-dash'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[12] = {
  "id": "water-ultimate",
  "school": "water",
  "slot": "passive",
  "tier": "ultimate",
  "requires": [],
  "icon": "water-ultimate",
  "name": SurvivorZh['cards.water-ultimate'].name,
  "description": SurvivorZh['cards.water-ultimate'].description,
  "descriptionMelee": SurvivorZh['cards.water-ultimate'].descriptionMelee,
  "maxLevel": 5,
  "effects": [
    {
      "type": "aoe",
      "feature": "water-ultimate",
      "power": 1
    }
  ],
  "rarity": "legendary",
  "descriptionSword": SurvivorZh['cards.water-ultimate'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[21] = {
  "id": "fusion-puddle",
  "school": "water",
  "slot": "skill",
  "tier": "fusion",
  "requires": [],
  "icon": "fusion-puddle",
  "name": SurvivorZh['cards.fusion-puddle'].name,
  "description": SurvivorZh['cards.fusion-puddle'].description,
  "descriptionMelee": SurvivorZh['cards.fusion-puddle'].descriptionMelee,
  "maxLevel": 5,
  "effects": [
    {
      "type": "chain",
      "feature": "fusion-puddle",
      "power": 1
    }
  ],
  "rarity": "rare",
  "schools": [
    "water",
    "thunder"
  ],
  "descriptionSword": SurvivorZh['cards.fusion-puddle'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[24] = {
  "id": "water-drop",
  "school": "water",
  "slot": "attack",
  "rarity": "rare",
  "icon": "water-drop",
  "name": SurvivorZh['cards.water-drop'].name,
  "description": SurvivorZh['cards.water-drop'].description,
  "descriptionMelee": SurvivorZh['cards.water-drop'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "projectile",
      "feature": "water-drop",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.water-drop'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[25] = {
  "id": "water-fountain",
  "school": "water",
  "slot": "skill",
  "rarity": "rare",
  "icon": "water-fountain",
  "name": SurvivorZh['cards.water-fountain'].name,
  "description": SurvivorZh['cards.water-fountain'].description,
  "descriptionMelee": SurvivorZh['cards.water-fountain'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "knockback",
      "feature": "water-fountain",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.water-fountain'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[26] = {
  "id": "water-bubble",
  "school": "water",
  "slot": "dash",
  "rarity": "rare",
  "icon": "water-bubble",
  "name": SurvivorZh['cards.water-bubble'].name,
  "description": SurvivorZh['cards.water-bubble'].description,
  "descriptionMelee": SurvivorZh['cards.water-bubble'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "stat",
      "feature": "water-bubble",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.water-bubble'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[27] = {
  "id": "water-wet",
  "school": "water",
  "slot": "passive",
  "rarity": "common",
  "icon": "water-wet",
  "name": SurvivorZh['cards.water-wet'].name,
  "description": SurvivorZh['cards.water-wet'].description,
  "descriptionMelee": SurvivorZh['cards.water-wet'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "stat",
      "feature": "water-wet",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.water-wet'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[28] = {
  "id": "water-rain",
  "school": "water",
  "slot": "passive",
  "rarity": "legendary",
  "icon": "water-rain",
  "name": SurvivorZh['cards.water-rain'].name,
  "description": SurvivorZh['cards.water-rain'].description,
  "descriptionMelee": SurvivorZh['cards.water-rain'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "slow",
      "feature": "water-rain",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.water-rain'].descriptionSword
};
})();
