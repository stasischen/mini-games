// 改成台灣味以前的預設名稱與說明。以前存的作品如果沒有自己改名，讀進來就換成新名字；自己取的名字不動。
globalThis.SURVIVOR_OLD_NAMES = {
  "schools": {
    "water": {"spirit":"水滴果凍精靈","form":"果凍水精靈"},
    "wind": {"spirit":"薄荷風精靈","form":"薄荷風精靈"},
    "thunder": {"spirit":"跳跳糖雷精靈","form":"跳跳糖雷精靈"}
  },
  "cards": {
    "big-water": {"name":"水球加大","description":"水球更大、傷害更高","descriptionMelee":"揮擊範圍變大、傷害更高。","descriptionSword":"揮擊範圍變大、傷害更高。"},
    "rapid-water": {"name":"連發水球","descriptionMelee":"每級縮短原揮錘間隔 10%","descriptionSword":"每級縮短原揮劍間隔 10%"},
    "multi-water": {"name":"多重水球","description":"每次多發一顆","descriptionMelee":"揮擊角度變大。","descriptionSword":"橫斬角度與突刺寬度增加。"},
    "onion-dash": {"name":"洋蔥衝刺","description":"移動速度提升","descriptionMelee":"移動速度提升","descriptionSword":"移動速度提升"},
    "bubble-shield": {"name":"泡泡護盾","description":"血條變長一點，並回一點血","descriptionMelee":"血條變長一點，並回一點血","descriptionSword":"血條變長一點，並回一點血"},
    "gem-magnet": {"name":"寶石磁鐵","description":"撿取範圍提升","descriptionMelee":"撿取範圍提升","descriptionSword":"撿取範圍提升"},
    "piercing-water": {"name":"穿透水球","descriptionMelee":"揮擊距離每級增加 10%。","descriptionSword":"揮擊距離每級增加 10%。"},
    "splash-water": {"name":"水花四濺"},
    "auto-heal": {"name":"自動補血","description":"每次恢復基礎血量的 5%（向上取整），升級縮短間隔","descriptionMelee":"每次恢復基礎血量的 5%（向上取整），升級縮短間隔","descriptionSword":"每次恢復基礎血量的 5%（向上取整），升級縮短間隔"},
    "water-attack": {"name":"濺水花","descriptionMelee":"揮錘命中濺水花，升級擴大水花。","descriptionSword":"揮劍命中濺水花，升級擴大水花。"},
    "water-skill": {"name":"水窪","description":"水球落點與泡泡留下緩速水窪","descriptionMelee":"揮錘命中和泡泡留下緩速水窪。","descriptionSword":"揮劍命中和泡泡留下緩速水窪。"},
    "water-dash": {"name":"水痕"},
    "water-ultimate": {"name":"大海嘯","description":"每 10 秒一道巨浪掃過全場","descriptionMelee":"每 10 秒一道巨浪掃過全場","descriptionSword":"每 10 秒一道巨浪掃過全場"},
    "wind-attack": {"name":"疾風"},
    "wind-dash": {"name":"旋風","description":"技能產生旋風，衝刺也會留下旋風","descriptionMelee":"技能產生旋風，衝刺也會留下旋風","descriptionSword":"技能產生旋風，衝刺也會留下旋風"},
    "wind-speed": {"name":"疾行","descriptionMelee":"衝刺和移動時揮錘更快。","descriptionSword":"衝刺和移動時揮劍更快。"},
    "wind-ultimate": {"name":"環繞龍捲風","description":"旋風環繞傷敵；Lv3兩個、Lv5三個，重疊不重複傷害。","descriptionMelee":"旋風環繞傷敵；Lv3兩個、Lv5三個，重疊不重複傷害。","descriptionSword":"旋風環繞傷敵；Lv3兩個、Lv5三個，重疊不重複傷害。"},
    "thunder-attack": {"name":"跳電","descriptionMelee":"揮錘命中會跳電到附近另一隻，升級更痛。","descriptionSword":"揮劍命中會跳電到附近另一隻，升級更痛。"},
    "thunder-skill": {"name":"電泡泡","description":"泡泡帶電，炸中讓敵人暈眩","descriptionMelee":"泡泡帶電，炸中讓敵人暈眩","descriptionSword":"泡泡帶電，炸中讓敵人暈眩"},
    "thunder-counter": {"name":"放電反擊"},
    "thunder-ultimate": {"name":"雷雲"},
    "fusion-puddle": {"name":"導電水窪"},
    "fusion-storm": {"name":"暴風雨"},
    "fusion-dash": {"name":"閃電衝刺"},
    "water-drop": {"name":"大水滴","description":"每第 5 發射出大水滴，附擊退"},
    "water-fountain": {"name":"噴泉","description":"每 6 秒噴泉把附近怪物彈飛","descriptionMelee":"每 6 秒噴泉把附近怪物彈飛","descriptionSword":"每 6 秒噴泉把附近怪物彈飛"},
    "water-bubble": {"name":"泡泡盾"},
    "water-wet": {"name":"濕答答"},
    "water-rain": {"name":"下雨天","description":"定期下雨，讓所有怪物變慢","descriptionMelee":"定期下雨，讓所有怪物變慢","descriptionSword":"定期下雨，讓所有怪物變慢"},
    "wind-blade": {"name":"風刃","description":"水球多穿一隻，穿透後產生小風刃","descriptionMelee":"揮擊後追加一次近距離追斬。","descriptionSword":"揮擊後追加一次近距離追斬。"},
    "wind-gust": {"name":"吹飛"},
    "wind-refund": {"name":"順風"},
    "wind-light": {"name":"輕飄飄","description":"移速 +10%，撿經驗範圍變大","descriptionMelee":"移速 +10%，撿經驗範圍變大","descriptionSword":"移速 +10%，撿經驗範圍變大"},
    "wind-eye": {"name":"風之眼"},
    "thunder-charge": {"name":"蓄電"},
    "thunder-rod": {"name":"避雷針"},
    "thunder-step": {"name":"雷步"},
    "thunder-static": {"name":"靜電","description":"碰到主角的怪物會被電","descriptionMelee":"碰到主角的怪物會被電","descriptionSword":"碰到主角的怪物會被電"},
    "thunder-super": {"name":"超導體","description":"每次連鎖多跳一隻，而且傷害不衰減","descriptionMelee":"每次連鎖多跳一隻，而且傷害不衰減","descriptionSword":"每次連鎖多跳一隻，而且傷害不衰減"},
    "item-wall": {"name":"浪花水球","descriptionMelee":"揮錘推得更遠，撞到別隻怪物時兩隻都受傷。","descriptionSword":"揮劍推得更遠，撞到別隻怪物時兩隻都受傷。"},
    "item-candy": {"name":"爆爆糖","description":"打倒怪物有 10% 機率掉小炸彈。","descriptionMelee":"打倒怪物有 10% 機率掉小炸彈。","descriptionSword":"打倒怪物有 10% 機率掉小炸彈。"},
    "item-bird": {"name":"小鳥跟班","description":"小鳥繞著你飛，啄附近的怪物。","descriptionMelee":"小鳥繞著你飛，啄附近的怪物。","descriptionSword":"小鳥繞著你飛，啄附近的怪物。"},
    "item-bank": {"name":"小金庫","description":"每撿 10 顆經驗球傷害 +1%，最多 +30%。","descriptionMelee":"每撿 10 顆經驗球傷害 +1%，最多 +30%。","descriptionSword":"每撿 10 顆經驗球傷害 +1%，最多 +30%。"},
    "item-split": {"name":"分裂水球","descriptionMelee":"只改變飛行水球；棒棒糖錘本體不會分裂。","descriptionSword":"只改變飛行水球；糖果大劍本體不會分裂。"},
    "item-magnet": {"name":"磁鐵","description":"拾取範圍變成 2.5 倍。","descriptionMelee":"拾取範圍變成 2.5 倍。","descriptionSword":"拾取範圍變成 2.5 倍。"},
    "item-crown": {"name":"王冠","description":"詛咒：傷害 +30%，最大血量 -18。","descriptionMelee":"詛咒：傷害 +30%，最大血量 -18。","descriptionSword":"詛咒：傷害 +30%，最大血量 -18。"},
    "item-clover": {"name":"幸運草"},
    "item-rear": {"name":"後射","description":"每次普攻同時向後方多射一發。","descriptionMelee":"每次揮錘也向後揮擊。","descriptionSword":"每次揮劍也向後揮擊。"},
    "item-cookie": {"name":"回力餅乾","description":"每打倒 20 隻，恢復基礎血量的 5%（向上取整）。","descriptionMelee":"每打倒 20 隻，恢復基礎血量的 5%（向上取整）。","descriptionSword":"每打倒 20 隻，恢復基礎血量的 5%（向上取整）。"}
  },
  "weapons": {
    "water-ball": {"description":"自動發射水球；每第三發大泡泡破成小水花，站定聚氣發射穿透水球。"},
    "candy-hammer": {"name":"棒棒糖錘","description":"自動揮錘，第四下轉一圈；站定聚氣後朝前方重擊並暈眩。受到傷害減少 15%。"},
    "candy-sword": {"name":"糖果大劍","description":"自動橫斬、反手斬、重刺三連擊；衝刺後突刺。站定聚氣後使出長直線穿透突刺。"}
  },
  "enemies": {
    "jaben": {"name":"小熊軟糖"},
    "otsubon": {"name":"蒲公英"},
    "pudding": {"name":"布丁"},
    "mushroom": {"name":"蘑菇"},
    "donut": {"name":"甜甜圈"},
    "pop-candy": {"name":"跳跳糖"},
    "jelly": {"name":"果凍"},
    "fairy": {"name":"棉花糖仙子"}
  },
  "boss": {
    "moves": {"words":{"name":"發射國字"},"chalk":{"name":"粉筆連射"},"dash":{"name":"黑板擦衝撞"},"rain":{"name":"考卷雨"},"summon":{"name":"叫小怪"},"ring":{"name":"寫黑板罰站"},"chalk-wall":{"name":"粉筆牆"},"shrinking-ring":{"name":"衝刺縮圈"},"chalk-snipe":{"name":"粉筆狙擊"},"eraser-combo":{"name":"黑板擦連衝"},"tracking-call":{"name":"點名追蹤"}}
  },
  "gallery": {
    "bosses": {"gatekeeper":{"name":"巨斧守門人","moves":{"shield":{"name":"盾牌重擊"},"axe":{"name":"巨斧兩段橫掃"},"leap":{"name":"跳躍重壓"},"spin":{"name":"旋風斬"},"charge":{"name":"持盾衝鋒"}}},"frostfire":{"name":"雙子霜火","moves":{"frost-dash":{"name":"霜之衝刺"},"nova":{"name":"火焰新星"},"cross":{"name":"十字光束"},"icefall":{"name":"天降冰錐"},"meteor":{"name":"隕石"}}},"winged":{"name":"羽翼古神","moves":{"dive":{"name":"俯衝轟炸"},"feathers":{"name":"羽毛扇形噴射"},"tornado":{"name":"追蹤龍捲風"},"spiral":{"name":"螺旋羽毛彈幕"}}},"assassin":{"name":"雙刃刺客","moves":{"blade-combo":{"name":"四拍雙刃連斬"},"shadowstep":{"name":"影步背刺"},"kunai-slide":{"name":"苦無與橫向滑步"}}}}
  },
  "stages": {
    "classroom": {"name":"糖果森林"},
    "playground": {"name":"餅乾森林"}
  },
  "chocobear": {
    "name": "巧克力大熊"
  }
};
