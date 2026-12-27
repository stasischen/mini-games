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
// thunder school and fusion cards; original indices preserve offer order.
SURVIVOR_DEFAULTS.cards[17] = {
  "id": "thunder-attack",
  "school": "thunder",
  "slot": "attack",
  "tier": "entry",
  "icon": "thunder-attack",
  "name": SurvivorZh['cards.thunder-attack'].name,
  "description": SurvivorZh['cards.thunder-attack'].description,
  "descriptionMelee": SurvivorZh['cards.thunder-attack'].descriptionMelee,
  "maxLevel": 5,
  "requires": [],
  "effects": [
    {
      "type": "chain",
      "feature": "thunder-attack",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.thunder-attack'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[18] = {
  "id": "thunder-skill",
  "school": "thunder",
  "slot": "skill",
  "requires": [],
  "icon": "thunder-skill",
  "name": SurvivorZh['cards.thunder-skill'].name,
  "description": SurvivorZh['cards.thunder-skill'].description,
  "descriptionMelee": SurvivorZh['cards.thunder-skill'].descriptionMelee,
  "maxLevel": 5,
  "effects": [
    {
      "type": "stun",
      "feature": "thunder-skill",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.thunder-skill'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[19] = {
  "id": "thunder-counter",
  "school": "thunder",
  "slot": "passive",
  "requires": [],
  "icon": "thunder-counter",
  "name": SurvivorZh['cards.thunder-counter'].name,
  "description": SurvivorZh['cards.thunder-counter'].description,
  "descriptionMelee": SurvivorZh['cards.thunder-counter'].descriptionMelee,
  "maxLevel": 5,
  "effects": [
    {
      "type": "chain",
      "feature": "thunder-counter",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.thunder-counter'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[20] = {
  "id": "thunder-ultimate",
  "school": "thunder",
  "slot": "passive",
  "tier": "ultimate",
  "requires": [],
  "icon": "thunder-ultimate",
  "name": SurvivorZh['cards.thunder-ultimate'].name,
  "description": SurvivorZh['cards.thunder-ultimate'].description,
  "descriptionMelee": SurvivorZh['cards.thunder-ultimate'].descriptionMelee,
  "maxLevel": 5,
  "effects": [
    {
      "type": "chain",
      "feature": "thunder-ultimate",
      "power": 1
    }
  ],
  "rarity": "legendary",
  "descriptionSword": SurvivorZh['cards.thunder-ultimate'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[23] = {
  "id": "fusion-dash",
  "school": "thunder",
  "slot": "dash",
  "tier": "fusion",
  "requires": [],
  "icon": "fusion-dash",
  "name": SurvivorZh['cards.fusion-dash'].name,
  "description": SurvivorZh['cards.fusion-dash'].description,
  "descriptionMelee": SurvivorZh['cards.fusion-dash'].descriptionMelee,
  "maxLevel": 5,
  "effects": [
    {
      "type": "dash-trail",
      "feature": "fusion-dash",
      "power": 1
    }
  ],
  "rarity": "rare",
  "schools": [
    "wind",
    "thunder"
  ],
  "descriptionSword": SurvivorZh['cards.fusion-dash'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[34] = {
  "id": "thunder-charge",
  "school": "thunder",
  "slot": "attack",
  "rarity": "rare",
  "icon": "thunder-charge",
  "name": SurvivorZh['cards.thunder-charge'].name,
  "description": SurvivorZh['cards.thunder-charge'].description,
  "descriptionMelee": SurvivorZh['cards.thunder-charge'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "projectile",
      "feature": "thunder-charge",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.thunder-charge'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[35] = {
  "id": "thunder-rod",
  "school": "thunder",
  "slot": "skill",
  "rarity": "rare",
  "icon": "thunder-rod",
  "name": SurvivorZh['cards.thunder-rod'].name,
  "description": SurvivorZh['cards.thunder-rod'].description,
  "descriptionMelee": SurvivorZh['cards.thunder-rod'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "chain",
      "feature": "thunder-rod",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.thunder-rod'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[36] = {
  "id": "thunder-step",
  "school": "thunder",
  "slot": "dash",
  "rarity": "common",
  "icon": "thunder-step",
  "name": SurvivorZh['cards.thunder-step'].name,
  "description": SurvivorZh['cards.thunder-step'].description,
  "descriptionMelee": SurvivorZh['cards.thunder-step'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "stun",
      "feature": "thunder-step",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.thunder-step'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[37] = {
  "id": "thunder-static",
  "school": "thunder",
  "slot": "passive",
  "rarity": "common",
  "icon": "thunder-static",
  "name": SurvivorZh['cards.thunder-static'].name,
  "description": SurvivorZh['cards.thunder-static'].description,
  "descriptionMelee": SurvivorZh['cards.thunder-static'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "chain",
      "feature": "thunder-static",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.thunder-static'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[38] = {
  "id": "thunder-super",
  "school": "thunder",
  "slot": "passive",
  "rarity": "legendary",
  "icon": "thunder-super",
  "name": SurvivorZh['cards.thunder-super'].name,
  "description": SurvivorZh['cards.thunder-super'].description,
  "descriptionMelee": SurvivorZh['cards.thunder-super'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "chain",
      "feature": "thunder-super",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.thunder-super'].descriptionSword
};
})();
