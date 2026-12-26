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
// Original card indices keep offer ordering and existing works unchanged.
SURVIVOR_DEFAULTS.cards[0] = {
  "id": "big-water",
  "slot": "attack",
  "icon": "big-water",
  "name": SurvivorZh['cards.big-water'].name,
  "description": SurvivorZh['cards.big-water'].description,
  "descriptionMelee": SurvivorZh['cards.big-water'].descriptionMelee,
  "maxLevel": 5,
  "requires": [],
  "effects": [
    {
      "type": "projectile",
      "feature": "big-water",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.big-water'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[1] = {
  "id": "rapid-water",
  "slot": "attack",
  "icon": "rapid-water",
  "name": SurvivorZh['cards.rapid-water'].name,
  "description": SurvivorZh['cards.rapid-water'].description,
  "descriptionMelee": SurvivorZh['cards.rapid-water'].descriptionMelee,
  "maxLevel": 5,
  "requires": [],
  "effects": [
    {
      "type": "projectile",
      "feature": "rapid-water",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.rapid-water'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[2] = {
  "id": "multi-water",
  "slot": "attack",
  "icon": "multi-water",
  "name": SurvivorZh['cards.multi-water'].name,
  "description": SurvivorZh['cards.multi-water'].description,
  "descriptionMelee": SurvivorZh['cards.multi-water'].descriptionMelee,
  "maxLevel": 5,
  "requires": [],
  "effects": [
    {
      "type": "projectile",
      "feature": "multi-water",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.multi-water'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[3] = {
  "id": "onion-dash",
  "slot": "passive",
  "icon": "onion-dash",
  "name": SurvivorZh['cards.onion-dash'].name,
  "description": SurvivorZh['cards.onion-dash'].description,
  "descriptionMelee": SurvivorZh['cards.onion-dash'].descriptionMelee,
  "maxLevel": 5,
  "requires": [],
  "effects": [
    {
      "type": "stat",
      "feature": "onion-dash",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.onion-dash'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[4] = {
  "id": "bubble-shield",
  "slot": "passive",
  "icon": "bubble-shield",
  "name": SurvivorZh['cards.bubble-shield'].name,
  "description": SurvivorZh['cards.bubble-shield'].description,
  "descriptionMelee": SurvivorZh['cards.bubble-shield'].descriptionMelee,
  "maxLevel": 5,
  "requires": [],
  "effects": [
    {
      "type": "stat",
      "feature": "bubble-shield",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.bubble-shield'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[5] = {
  "id": "gem-magnet",
  "slot": "passive",
  "icon": "gem-magnet",
  "name": SurvivorZh['cards.gem-magnet'].name,
  "description": SurvivorZh['cards.gem-magnet'].description,
  "descriptionMelee": SurvivorZh['cards.gem-magnet'].descriptionMelee,
  "maxLevel": 5,
  "requires": [],
  "effects": [
    {
      "type": "stat",
      "feature": "gem-magnet",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.gem-magnet'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[6] = {
  "id": "piercing-water",
  "slot": "attack",
  "icon": "piercing-water",
  "name": SurvivorZh['cards.piercing-water'].name,
  "description": SurvivorZh['cards.piercing-water'].description,
  "descriptionMelee": SurvivorZh['cards.piercing-water'].descriptionMelee,
  "maxLevel": 5,
  "requires": [],
  "effects": [
    {
      "type": "projectile",
      "feature": "piercing-water",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.piercing-water'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[7] = {
  "id": "splash-water",
  "slot": "attack",
  "icon": "splash-water",
  "name": SurvivorZh['cards.splash-water'].name,
  "description": SurvivorZh['cards.splash-water'].description,
  "descriptionMelee": SurvivorZh['cards.splash-water'].descriptionMelee,
  "maxLevel": 5,
  "requires": [],
  "effects": [
    {
      "type": "aoe",
      "feature": "splash-water",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.splash-water'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[8] = {
  "id": "auto-heal",
  "slot": "passive",
  "icon": "auto-heal",
  "name": SurvivorZh['cards.auto-heal'].name,
  "description": SurvivorZh['cards.auto-heal'].description,
  "descriptionMelee": SurvivorZh['cards.auto-heal'].descriptionMelee,
  "maxLevel": 5,
  "requires": [],
  "effects": [
    {
      "type": "heal",
      "feature": "auto-heal",
      "power": 1
    }
  ],
  "rarity": "common",
  "descriptionSword": SurvivorZh['cards.auto-heal'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[39] = {
  "id": "item-wall",
  "name": SurvivorZh['cards.item-wall'].name,
  "description": SurvivorZh['cards.item-wall'].description,
  "descriptionMelee": SurvivorZh['cards.item-wall'].descriptionMelee,
  "icon": "item-wall",
  "maxLevel": 1,
  "slot": "attack",
  "rarity": "rare",
  "requires": [],
  "neutral": true,
  "effects": [
    {
      "type": "projectile",
      "feature": "item-wall",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.item-wall'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[40] = {
  "id": "item-candy",
  "name": SurvivorZh['cards.item-candy'].name,
  "description": SurvivorZh['cards.item-candy'].description,
  "descriptionMelee": SurvivorZh['cards.item-candy'].descriptionMelee,
  "icon": "item-candy",
  "maxLevel": 1,
  "slot": "passive",
  "rarity": "rare",
  "requires": [],
  "neutral": true,
  "effects": [
    {
      "type": "aoe",
      "feature": "item-candy",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.item-candy'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[41] = {
  "id": "item-bird",
  "name": SurvivorZh['cards.item-bird'].name,
  "description": SurvivorZh['cards.item-bird'].description,
  "descriptionMelee": SurvivorZh['cards.item-bird'].descriptionMelee,
  "icon": "item-bird",
  "maxLevel": 1,
  "slot": "passive",
  "rarity": "rare",
  "requires": [],
  "neutral": true,
  "effects": [
    {
      "type": "aoe",
      "feature": "item-bird",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.item-bird'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[42] = {
  "id": "item-bank",
  "name": SurvivorZh['cards.item-bank'].name,
  "description": SurvivorZh['cards.item-bank'].description,
  "descriptionMelee": SurvivorZh['cards.item-bank'].descriptionMelee,
  "icon": "item-bank",
  "maxLevel": 1,
  "slot": "passive",
  "rarity": "common",
  "requires": [],
  "neutral": true,
  "effects": [
    {
      "type": "aoe",
      "feature": "item-bank",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.item-bank'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[43] = {
  "id": "item-split",
  "name": SurvivorZh['cards.item-split'].name,
  "description": SurvivorZh['cards.item-split'].description,
  "descriptionMelee": SurvivorZh['cards.item-split'].descriptionMelee,
  "icon": "item-split",
  "maxLevel": 1,
  "slot": "attack",
  "rarity": "rare",
  "requires": [],
  "neutral": true,
  "effects": [
    {
      "type": "projectile",
      "feature": "item-split",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.item-split'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[44] = {
  "id": "item-magnet",
  "name": SurvivorZh['cards.item-magnet'].name,
  "description": SurvivorZh['cards.item-magnet'].description,
  "descriptionMelee": SurvivorZh['cards.item-magnet'].descriptionMelee,
  "icon": "item-magnet",
  "maxLevel": 1,
  "slot": "passive",
  "rarity": "common",
  "requires": [],
  "neutral": true,
  "effects": [
    {
      "type": "aoe",
      "feature": "item-magnet",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.item-magnet'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[45] = {
  "id": "item-crown",
  "name": SurvivorZh['cards.item-crown'].name,
  "description": SurvivorZh['cards.item-crown'].description,
  "descriptionMelee": SurvivorZh['cards.item-crown'].descriptionMelee,
  "icon": "item-crown",
  "maxLevel": 1,
  "slot": "passive",
  "rarity": "rare",
  "requires": [],
  "neutral": true,
  "effects": [
    {
      "type": "aoe",
      "feature": "item-crown",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.item-crown'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[46] = {
  "id": "item-clover",
  "name": SurvivorZh['cards.item-clover'].name,
  "description": SurvivorZh['cards.item-clover'].description,
  "descriptionMelee": SurvivorZh['cards.item-clover'].descriptionMelee,
  "icon": "item-clover",
  "maxLevel": 1,
  "slot": "passive",
  "rarity": "rare",
  "requires": [],
  "neutral": true,
  "effects": [
    {
      "type": "aoe",
      "feature": "item-clover",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.item-clover'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[47] = {
  "id": "item-rear",
  "name": SurvivorZh['cards.item-rear'].name,
  "description": SurvivorZh['cards.item-rear'].description,
  "descriptionMelee": SurvivorZh['cards.item-rear'].descriptionMelee,
  "icon": "item-rear",
  "maxLevel": 1,
  "slot": "attack",
  "rarity": "common",
  "requires": [],
  "neutral": true,
  "effects": [
    {
      "type": "projectile",
      "feature": "item-rear",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.item-rear'].descriptionSword
};

SURVIVOR_DEFAULTS.cards[48] = {
  "id": "item-cookie",
  "name": SurvivorZh['cards.item-cookie'].name,
  "description": SurvivorZh['cards.item-cookie'].description,
  "descriptionMelee": SurvivorZh['cards.item-cookie'].descriptionMelee,
  "icon": "item-cookie",
  "maxLevel": 1,
  "slot": "passive",
  "rarity": "common",
  "requires": [],
  "neutral": true,
  "effects": [
    {
      "type": "aoe",
      "feature": "item-cookie",
      "power": 1
    }
  ],
  "descriptionSword": SurvivorZh['cards.item-cookie'].descriptionSword
};
})();
