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
// wind school and fusion cards; original indices preserve offer order.
SURVIVOR_DEFAULTS.cards[13] = {
  "id": "wind-attack",
  "school": "wind",
  "slot": "attack",
  "tier": "entry",
  "icon": "wind-attack",
  "name": SurvivorZh['cards.wind-attack'].name,
  "description": SurvivorZh['cards.wind-attack'].description,
  "descriptionMelee": SurvivorZh['cards.wind-attack'].descriptionMelee,
  "maxLevel": 5,
  "requires": [],
  "effects": [
    {
      "type": "projectile",
      "feature": "wind-attack",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.wind-attack'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[14] = {
  "id": "wind-dash",
  "school": "wind",
  "slot": "skill",
  "requires": [],
  "icon": "wind-dash",
  "name": SurvivorZh['cards.wind-dash'].name,
  "description": SurvivorZh['cards.wind-dash'].description,
  "descriptionMelee": SurvivorZh['cards.wind-dash'].descriptionMelee,
  "maxLevel": 5,
  "effects": [
    {
      "type": "dash-trail",
      "feature": "wind-dash",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.wind-dash'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[15] = {
  "id": "wind-speed",
  "school": "wind",
  "slot": "dash",
  "requires": [],
  "icon": "wind-speed",
  "name": SurvivorZh['cards.wind-speed'].name,
  "description": SurvivorZh['cards.wind-speed'].description,
  "descriptionMelee": SurvivorZh['cards.wind-speed'].descriptionMelee,
  "maxLevel": 5,
  "effects": [
    {
      "type": "stat",
      "feature": "wind-speed",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.wind-speed'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[16] = {
  "id": "wind-ultimate",
  "school": "wind",
  "slot": "passive",
  "tier": "ultimate",
  "requires": [],
  "icon": "wind-ultimate",
  "name": SurvivorZh['cards.wind-ultimate'].name,
  "description": SurvivorZh['cards.wind-ultimate'].description,
  "descriptionMelee": SurvivorZh['cards.wind-ultimate'].descriptionMelee,
  "maxLevel": 5,
  "effects": [
    {
      "type": "aoe",
      "feature": "wind-ultimate",
      "power": 1
    }
  ],
  "rarity": "legendary",
  "descriptionSword": SurvivorZh['cards.wind-ultimate'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[22] = {
  "id": "fusion-storm",
  "school": "wind",
  "slot": "dash",
  "tier": "fusion",
  "requires": [],
  "icon": "fusion-storm",
  "name": SurvivorZh['cards.fusion-storm'].name,
  "description": SurvivorZh['cards.fusion-storm'].description,
  "descriptionMelee": SurvivorZh['cards.fusion-storm'].descriptionMelee,
  "maxLevel": 5,
  "effects": [
    {
      "type": "dash-trail",
      "feature": "fusion-storm",
      "power": 1
    }
  ],
  "rarity": "rare",
  "schools": [
    "water",
    "wind"
  ],
  "descriptionSword": SurvivorZh['cards.fusion-storm'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[29] = {
  "id": "wind-blade",
  "school": "wind",
  "slot": "attack",
  "rarity": "rare",
  "icon": "wind-blade",
  "name": SurvivorZh['cards.wind-blade'].name,
  "description": SurvivorZh['cards.wind-blade'].description,
  "descriptionMelee": SurvivorZh['cards.wind-blade'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "projectile",
      "feature": "wind-blade",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.wind-blade'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[30] = {
  "id": "wind-gust",
  "school": "wind",
  "slot": "skill",
  "rarity": "common",
  "icon": "wind-gust",
  "name": SurvivorZh['cards.wind-gust'].name,
  "description": SurvivorZh['cards.wind-gust'].description,
  "descriptionMelee": SurvivorZh['cards.wind-gust'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "knockback",
      "feature": "wind-gust",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.wind-gust'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[31] = {
  "id": "wind-refund",
  "school": "wind",
  "slot": "dash",
  "rarity": "rare",
  "icon": "wind-refund",
  "name": SurvivorZh['cards.wind-refund'].name,
  "description": SurvivorZh['cards.wind-refund'].description,
  "descriptionMelee": SurvivorZh['cards.wind-refund'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "stat",
      "feature": "wind-refund",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.wind-refund'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[32] = {
  "id": "wind-light",
  "school": "wind",
  "slot": "passive",
  "rarity": "common",
  "icon": "wind-light",
  "name": SurvivorZh['cards.wind-light'].name,
  "description": SurvivorZh['cards.wind-light'].description,
  "descriptionMelee": SurvivorZh['cards.wind-light'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "stat",
      "feature": "wind-light",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.wind-light'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[33] = {
  "id": "wind-eye",
  "school": "wind",
  "slot": "passive",
  "rarity": "legendary",
  "icon": "wind-eye",
  "name": SurvivorZh['cards.wind-eye'].name,
  "description": SurvivorZh['cards.wind-eye'].description,
  "descriptionMelee": SurvivorZh['cards.wind-eye'].descriptionMelee,
  "maxLevel": 1,
  "requires": [],
  "effects": [
    {
      "type": "knockback",
      "feature": "wind-eye",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.wind-eye'].descriptionSword
};
})();
