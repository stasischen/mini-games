// 數值和名字都在這裡：想調難度、改關卡、換名字，先看這個檔案。
(function init() {
  if (globalThis.mgLoadBlocked) return;
  // Any one parser-blocking script can be the first new file on a cached page.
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
  if (!globalThis.MGI18N?.has('xiaxia-live') || (!MGI18N.has('score') && !location.pathname.endsWith('/tools/peek.html'))) {
    if (window.resumeGame || document.readyState !== 'loading') return mgLoadFailed();
    window.resumeGame = init;
    const root = document.currentScript.getAttribute('src').startsWith('../') ? '../' : '';
    document.write('<script src="' + root + 'js/legacy.js" onerror="window.resumeGame()"><\/script>');
    return;
  }
  const G = (globalThis.G = globalThis.G || {});
  // ── 七場直播。goal 是這場要到的粉絲數；sec 是秒數；ev 是中途會發生的事；k 是這場每一分值多少粉絲
  G.NIGHTS = [
    { id: 'calm', sky: 'calm', name: MGI18N.t('night.calm.name'), short: MGI18N.t('night.calm.short'), hat: 'none', goal: 300, sec: 75, ev: [], k: 1, sub: 'candy', say: MGI18N.t('night.calm.say') },
    { id: 'cold', sky: 'cold', name: MGI18N.t('night.cold.name'), short: MGI18N.t('night.cold.short'), hat: 'scarf', goal: 1200, sec: 80, ev: ['truck'], k: 2, sub: 'tea', say: MGI18N.t('night.cold.say') },
    { id: 'typhoon', sky: 'typhoon', name: MGI18N.t('night.typhoon.name'), short: MGI18N.t('night.typhoon.short'), hat: 'rain', goal: 3500, sec: 80, ev: ['fuse'], k: 5, sub: 'zap', say: MGI18N.t('night.typhoon.say') },
    { id: 'moon', sky: 'moon', name: MGI18N.t('night.moon.name'), short: MGI18N.t('night.moon.short'), hat: 'pomelo', goal: 9000, sec: 80, ev: ['grandma'], k: 10, sub: 'lion', say: MGI18N.t('night.moon.say') },
    { id: 'temple', sky: 'temple', name: MGI18N.t('night.temple.name'), short: MGI18N.t('night.temple.short'), hat: 'band', goal: 20000, sec: 80, ev: ['truck', 'grandma'], k: 18, sub: null, say: MGI18N.t('night.temple.say') },
    { id: 'lantern', sky: 'lantern', name: MGI18N.t('night.lantern.name'), short: MGI18N.t('night.lantern.short'), hat: 'lamp', goal: 45000, sec: 85, ev: ['quake', 'grandma'], k: 36, sub: null, say: MGI18N.t('night.lantern.say') },
    { id: 'year', sky: 'year', name: MGI18N.t('night.year.name'), short: MGI18N.t('night.year.short'), hat: 'party', goal: 100000, sec: 95, ev: ['fuse', 'truck', 'quake'], k: 72, sub: null, say: MGI18N.t('night.year.say') },
  ];
  // ── 四種題材。w 分數倍率、h 人氣倍率：讓四種題材一樣好過關（tests/bal.mjs 量的）
  G.SUBS = {
    candy: { name: MGI18N.t('show.candy.name'), verb: MGI18N.t('show.candy.verb'), line: MGI18N.t('show.candy.line'), w: 1, h: 1 },
    tea: { name: MGI18N.t('show.tea.name'), verb: MGI18N.t('show.tea.verb'), line: MGI18N.t('show.tea.line'), w: 1.3, h: 1.15 },
    zap: { name: MGI18N.t('show.zap.name'), verb: MGI18N.t('show.zap.verb'), line: MGI18N.t('show.zap.line'), w: 0.4, h: 0.72 },
    lion: { name: MGI18N.t('show.lion.name'), verb: MGI18N.t('show.lion.verb'), line: MGI18N.t('show.lion.line'), w: 0.72, h: 0.68 },
  };
  // ── 糖葫蘆的料。r 半徑、h 上下佔多高、hard 咬開要多久、c 汁的顏色、v 分數
  const I = (name, r, h, hard, c, v, say) => ({ name, r, h, hard, c, v, say });
  G.ING = {
    tomato: I(MGI18N.t('food.tomato.name'), 0.5, 0.46, 0.62, '#ff3a24', 12, [MGI18N.t('food.tomato.first'), MGI18N.t('food.tomato.second')]),
    berry: I(MGI18N.t('food.berry.name'), 0.5, 0.52, 0.55, '#ff4a5a', 12, [MGI18N.t('food.berry.first'), MGI18N.t('food.berry.second')]),
    kumquat: I(MGI18N.t('food.kumquat.name'), 0.44, 0.44, 0.6, '#ffa21e', 12, [MGI18N.t('food.kumquat.first'), MGI18N.t('food.kumquat.second')]),
    grape: I(MGI18N.t('food.grape.name'), 0.44, 0.47, 0.5, '#a44ad0', 12, [MGI18N.t('food.grape.first'), MGI18N.t('food.grape.second')]),
    pine: I(MGI18N.t('food.pine.name'), 0.5, 0.42, 0.7, '#ffd23a', 14, [MGI18N.t('food.pine.first'), MGI18N.t('food.pine.second')]),
    guava: I(MGI18N.t('food.guava.name'), 0.52, 0.42, 0.95, '#c8e87a', 14, [MGI18N.t('food.guava.first'), MGI18N.t('food.guava.second')]),
    mochi: I(MGI18N.t('food.mochi.name'), 0.5, 0.42, 0.85, '#fff0dc', 16, [MGI18N.t('food.mochi.first'), MGI18N.t('food.mochi.second')]),
    ball: I(MGI18N.t('food.ball.name'), 0.48, 0.47, 0.8, '#d8a888', 16, [MGI18N.t('food.ball.first'), MGI18N.t('food.ball.second')]),
    rice: I(MGI18N.t('food.rice.name'), 0.52, 0.4, 0.8, '#6a2a2a', 18, [MGI18N.t('food.rice.first'), MGI18N.t('food.rice.second')]),
    egg: I(MGI18N.t('food.egg.name'), 0.46, 0.52, 0.55, '#3a5a4a', 22, [MGI18N.t('food.egg.first'), MGI18N.t('food.egg.second')]),
    stinky: I(MGI18N.t('food.stinky.name'), 0.52, 0.44, 0.65, '#e8b04a', 24, [MGI18N.t('food.stinky.first'), MGI18N.t('food.stinky.second')]),
    cori: I(MGI18N.t('food.cori.name'), 0.5, 0.4, 0.4, '#5ab84a', 22, [MGI18N.t('food.cori.first'), MGI18N.t('food.cori.second')]),
    bitter: I(MGI18N.t('food.bitter.name'), 0.48, 0.46, 0.75, '#dff0c0', 20, [MGI18N.t('food.bitter.first'), MGI18N.t('food.bitter.second')]),
    chili: I(MGI18N.t('food.chili.name'), 0.42, 0.5, 0.5, '#ff2a1a', 22, [MGI18N.t('food.chili.first'), MGI18N.t('food.chili.second')]),
  };
  // 每場可以點到哪些料（越後面越怪）
  G.POOL = [['tomato', 'berry', 'kumquat', 'grape', 'pine'], ['tomato', 'berry', 'grape', 'guava', 'mochi', 'ball'], ['berry', 'kumquat', 'mochi', 'ball', 'rice', 'egg'], ['tomato', 'pine', 'rice', 'egg', 'stinky', 'mochi'], ['berry', 'rice', 'stinky', 'cori', 'egg', 'guava', 'ball'], ['grape', 'stinky', 'cori', 'bitter', 'mochi', 'egg', 'chili'], ['tomato', 'berry', 'pine', 'stinky', 'cori', 'bitter', 'chili', 'egg', 'mochi', 'rice']];
  // ── 手搖飲：每杯由下往上三到四層。c 顏色、w 佔幾成、kind 影響倒出來的樣子
  const L = { pearl: { name: MGI18N.t('layer.pearl'), c: '#2a1410', kind: 'ball' }, tea: { name: MGI18N.t('layer.tea'), c: '#9a4a1a', kind: 'liq' }, green: { name: MGI18N.t('layer.green'), c: '#c8b040', kind: 'liq' }, milk: { name: MGI18N.t('layer.milk'), c: '#fff6e8', kind: 'liq' }, taro: { name: MGI18N.t('layer.taro'), c: '#a88ad0', kind: 'thick' }, ice: { name: MGI18N.t('layer.ice'), c: '#dff4ff', kind: 'ice' }, aiyu: { name: MGI18N.t('layer.aiyu'), c: '#ffd86a', kind: 'jelly' }, grass: { name: MGI18N.t('layer.grass'), c: '#2a2a30', kind: 'jelly' }, melon: { name: MGI18N.t('layer.melon'), c: '#c87a2a', kind: 'liq' }, lemon: { name: MGI18N.t('layer.lemon'), c: '#f0f07a', kind: 'liq' }, cori: { name: MGI18N.t('food.cori.name'), c: '#5ab84a', kind: 'leaf' }, passion: { name: MGI18N.t('layer.passion'), c: '#ffb01e', kind: 'liq' } };
  G.LAYER = L;
  G.DRINKS = [
    { id: '珍珠奶茶', name: MGI18N.t('drink.pearl'), L: [['pearl', 0.24], ['tea', 0.36], ['milk', 0.26]], from: 0 }, { id: '芋泥鮮奶', name: MGI18N.t('drink.taro'), L: [['taro', 0.3], ['ice', 0.2], ['milk', 0.36]], from: 0 },
    { id: '檸檬愛玉', name: MGI18N.t('drink.lemon'), L: [['aiyu', 0.34], ['ice', 0.18], ['lemon', 0.32]], from: 0 }, { id: '冬瓜仙草', name: MGI18N.t('drink.melon'), L: [['grass', 0.3], ['melon', 0.38], ['ice', 0.18]], from: 0 },
    { id: '百香雙Q', name: MGI18N.t('drink.passion'), L: [['pearl', 0.16], ['aiyu', 0.2], ['passion', 0.26], ['green', 0.24]], from: 1 }, { id: '香菜奶茶', name: MGI18N.t('drink.cori'), L: [['pearl', 0.2], ['tea', 0.28], ['milk', 0.22], ['cori', 0.16]], from: 1 },
    { id: '全部都加', name: MGI18N.t('drink.all'), L: [['pearl', 0.16], ['taro', 0.16], ['grass', 0.16], ['aiyu', 0.16], ['tea', 0.2]], from: 3 },
  ];
  // ── 觀眾寄來的包裹：一場結束拆一箱，三選一
  G.GIFTS = {
    snack: { name: MGI18N.t('gift.snack.name'), line: MGI18N.t('gift.snack.line'), fx: MGI18N.t('gift.snack.fx') },
    pot: { name: MGI18N.t('gift.pot.name'), line: MGI18N.t('gift.pot.line'), fx: MGI18N.t('gift.pot.fx') },
    slipper: { name: MGI18N.t('gift.slipper.name'), line: MGI18N.t('gift.slipper.line'), fx: MGI18N.t('gift.slipper.fx') },
    coil: { name: MGI18N.t('gift.coil.name'), line: MGI18N.t('gift.coil.line'), fx: MGI18N.t('gift.coil.fx') },
    amulet: { name: MGI18N.t('gift.amulet.name'), line: MGI18N.t('gift.amulet.line'), fx: MGI18N.t('gift.amulet.fx') },
    chair: { name: MGI18N.t('gift.chair.name'), line: MGI18N.t('gift.chair.line'), fx: MGI18N.t('gift.chair.fx') },
    invoice: { name: MGI18N.t('gift.invoice.name'), line: MGI18N.t('gift.invoice.line'), fx: MGI18N.t('gift.invoice.fx') },
    fan: { name: MGI18N.t('gift.fan.name'), line: MGI18N.t('gift.fan.line'), fx: MGI18N.t('gift.fan.fx') },
  };
  // ── 觀眾
  G.FANS = [['bear', MGI18N.t('fan.bear')], ['cat', MGI18N.t('fan.cat')], ['magpie', MGI18N.t('fan.magpie')], ['deer', MGI18N.t('fan.deer')], ['dolphin', MGI18N.t('fan.dolphin')], ['frog', MGI18N.t('fan.frog')], ['pheasant', MGI18N.t('fan.bird')], ['monkey', MGI18N.t('fan.monkey')], ['spoon', MGI18N.t('fan.spoon')], ['crab', MGI18N.t('fan.crab')], ['pang', MGI18N.t('fan.grandma')], ['bear', MGI18N.t('fan.moon')], ['cat', MGI18N.t('fan.owl')], ['frog', MGI18N.t('fan.fruit')], ['monkey', MGI18N.t('fan.hill')], ['crab', MGI18N.t('fan.house')]];
})();
