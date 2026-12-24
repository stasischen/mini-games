// Original card indices keep offer ordering and existing works unchanged.
SURVIVOR_DEFAULTS.cards[0] = {
  "id": "big-water",
  "slot": "attack",
  "icon": "big-water",
  "name": "水球灌到滿",
  "description": "水球更大、傷害更高。水龍頭直接開到底。",
  "descriptionMelee": "揮拖把的範圍變大、傷害更高。",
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
  "descriptionSword": "揮掃把的範圍變大、傷害更高。"
};

SURVIVOR_DEFAULTS.cards[1] = {
  "id": "rapid-water",
  "slot": "attack",
  "icon": "rapid-water",
  "name": "手不要停",
  "description": "每級縮短原發射間隔 10%，五級約為原本兩倍射速",
  "descriptionMelee": "每級縮短原揮拖把間隔 10%",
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
  "descriptionSword": "每級縮短原揮掃把間隔 10%"
};

SURVIVOR_DEFAULTS.cards[2] = {
  "id": "multi-water",
  "slot": "attack",
  "icon": "multi-water",
  "name": "雙手都拿",
  "description": "每次多發一顆水球",
  "descriptionMelee": "揮拖把的角度變大。",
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
  "descriptionSword": "橫掃角度與前刺寬度增加。"
};

SURVIVOR_DEFAULTS.cards[3] = {
  "id": "onion-dash",
  "slot": "passive",
  "icon": "onion-dash",
  "name": "廁所快來不及了",
  "description": "移動速度提升。憋著的人跑得最快。",
  "descriptionMelee": "移動速度提升。憋著的人跑得最快。",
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
  "descriptionSword": "移動速度提升。憋著的人跑得最快。"
};

SURVIVOR_DEFAULTS.cards[4] = {
  "id": "bubble-shield",
  "slot": "passive",
  "icon": "bubble-shield",
  "name": "阿嬤覺得你冷",
  "description": "血條變長一點，並回一點血。多穿一件就對了。",
  "descriptionMelee": "血條變長一點，並回一點血。多穿一件就對了。",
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
  "descriptionSword": "血條變長一點，並回一點血。多穿一件就對了。"
};

SURVIVOR_DEFAULTS.cards[5] = {
  "id": "gem-magnet",
  "slot": "passive",
  "icon": "gem-magnet",
  "name": "自然課磁鐵",
  "description": "撿彈珠的範圍提升。用完忘記還給老師。",
  "descriptionMelee": "撿彈珠的範圍提升。用完忘記還給老師。",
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
  "descriptionSword": "撿彈珠的範圍提升。用完忘記還給老師。"
};

SURVIVOR_DEFAULTS.cards[6] = {
  "id": "piercing-water",
  "slot": "attack",
  "icon": "piercing-water",
  "name": "連後面那個也濕",
  "description": "水球多穿透一隻敵人",
  "descriptionMelee": "揮拖把的距離每級增加 10%。",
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
  "descriptionSword": "揮掃把的距離每級增加 10%。"
};

SURVIVOR_DEFAULTS.cards[7] = {
  "id": "splash-water",
  "slot": "attack",
  "icon": "splash-water",
  "name": "旁邊的也遭殃",
  "description": "命中時造成小範圍傷害",
  "descriptionMelee": "命中時造成小範圍傷害",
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
  "descriptionSword": "命中時造成小範圍傷害"
};

SURVIVOR_DEFAULTS.cards[8] = {
  "id": "auto-heal",
  "slot": "passive",
  "icon": "auto-heal",
  "name": "保健室阿姨",
  "description": "每次恢復基礎血量的 5%（向上取整），升級縮短間隔。擦什麼都是優碘。",
  "descriptionMelee": "每次恢復基礎血量的 5%（向上取整），升級縮短間隔。擦什麼都是優碘。",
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
  "descriptionSword": "每次恢復基礎血量的 5%（向上取整），升級縮短間隔。擦什麼都是優碘。"
};

SURVIVOR_DEFAULTS.cards[39] = {
  "id": "item-wall",
  "name": "不要推擠",
  "description": "水球推開怪物，撞到別隻怪物時兩隻都受傷。",
  "descriptionMelee": "拖把推得更遠，撞到別隻怪物時兩隻都受傷。",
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
  "descriptionSword": "掃把推得更遠，撞到別隻怪物時兩隻都受傷。"
};

SURVIVOR_DEFAULTS.cards[40] = {
  "id": "item-candy",
  "name": "口袋裡的摔炮",
  "description": "打倒怪物有 10% 機率掉一顆會爆的摔炮。",
  "descriptionMelee": "打倒怪物有 10% 機率掉一顆會爆的摔炮。",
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
  "descriptionSword": "打倒怪物有 10% 機率掉一顆會爆的摔炮。"
};

SURVIVOR_DEFAULTS.cards[41] = {
  "id": "item-bird",
  "name": "校園八哥",
  "description": "八哥繞著你飛，啄附近的怪物。牠連便當都敢搶。",
  "descriptionMelee": "八哥繞著你飛，啄附近的怪物。牠連便當都敢搶。",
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
  "descriptionSword": "八哥繞著你飛，啄附近的怪物。牠連便當都敢搶。"
};

SURVIVOR_DEFAULTS.cards[42] = {
  "id": "item-bank",
  "name": "小豬撲滿",
  "description": "每撿 10 顆彈珠傷害 +1%，最多 +30%。",
  "descriptionMelee": "每撿 10 顆彈珠傷害 +1%，最多 +30%。",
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
  "descriptionSword": "每撿 10 顆彈珠傷害 +1%，最多 +30%。"
};

SURVIVOR_DEFAULTS.cards[43] = {
  "id": "item-split",
  "name": "一顆變兩顆",
  "description": "水球打倒怪物時分裂成兩發；碎片不再分裂。",
  "descriptionMelee": "只改變飛行水球；濕拖把本體不會分裂。",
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
  "descriptionSword": "只改變飛行水球；竹掃把本體不會分裂。"
};

SURVIVOR_DEFAULTS.cards[44] = {
  "id": "item-magnet",
  "name": "整盒磁鐵",
  "description": "撿彈珠的範圍變成 2.5 倍。",
  "descriptionMelee": "撿彈珠的範圍變成 2.5 倍。",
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
  "descriptionSword": "撿彈珠的範圍變成 2.5 倍。"
};

SURVIVOR_DEFAULTS.cards[45] = {
  "id": "item-crown",
  "name": "模範生獎狀",
  "description": "傷害 +30%，最大血量 -18。得獎的人壓力很大。",
  "descriptionMelee": "傷害 +30%，最大血量 -18。得獎的人壓力很大。",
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
  "descriptionSword": "傷害 +30%，最大血量 -18。得獎的人壓力很大。"
};

SURVIVOR_DEFAULTS.cards[46] = {
  "id": "item-clover",
  "name": "抽到籤王",
  "description": "立即多一次重抽，稀有卡更容易出現。",
  "descriptionMelee": "立即多一次重抽，稀有卡更容易出現。",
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
  "descriptionSword": "立即多一次重抽，稀有卡更容易出現。"
};

SURVIVOR_DEFAULTS.cards[47] = {
  "id": "item-rear",
  "name": "後面也長眼睛",
  "description": "每次普攻同時向後方多射一發。跟老師學的。",
  "descriptionMelee": "每次揮拖把也向後揮一下。跟老師學的。",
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
  "descriptionSword": "每次揮掃把也向後揮一下。跟老師學的。"
};

SURVIVOR_DEFAULTS.cards[48] = {
  "id": "item-cookie",
  "name": "營養口糧",
  "description": "每打倒 20 隻，恢復基礎血量的 5%（向上取整）。很乾，配水。",
  "descriptionMelee": "每打倒 20 隻，恢復基礎血量的 5%（向上取整）。很乾，配水。",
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
  "descriptionSword": "每打倒 20 隻，恢復基礎血量的 5%（向上取整）。很乾，配水。"
};
