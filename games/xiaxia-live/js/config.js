// 數值和名字都在這裡：想調難度、改關卡、換名字，先看這個檔案。
(function () {
  const G = (globalThis.G = globalThis.G || {});
  // ── 七場直播。goal 是這場要到的粉絲數；sec 是秒數；ev 是中途會發生的事；k 是這場每一分值多少粉絲
  G.NIGHTS = [
    { id: 'calm', sky: 'calm', name: '平常日的晚上', short: '開台日', hat: 'none', goal: 300, sec: 75, ev: [], k: 1, sub: 'candy', say: '第一次開台，觀眾只有三個，其中一個是阿嬤。' },
    { id: 'cold', sky: 'cold', name: '寒流來的那天', short: '寒流', hat: 'scarf', goal: 1200, sec: 80, ev: ['truck'], k: 2, sub: 'tea', say: '明明很冷，大家還是要喝冰的。' },
    { id: 'typhoon', sky: 'typhoon', name: '颱風夜', short: '颱風假', hat: 'rain', goal: 3500, sec: 80, ev: ['fuse'], k: 5, sub: 'zap', say: '全家躲在房間裡，蚊子也是。' },
    { id: 'moon', sky: 'moon', name: '中秋烤肉', short: '中秋', hat: 'pomelo', goal: 9000, sec: 80, ev: ['grandma'], k: 10, sub: 'lion', say: '月亮很圓，廟口的石獅子很髒。' },
    { id: 'temple', sky: 'temple', name: '廟口大拜拜', short: '廟會', hat: 'band', goal: 20000, sec: 80, ev: ['truck', 'grandma'], k: 18, sub: null, say: '今天人最多，播什麼你決定。' },
    { id: 'lantern', sky: 'lantern', name: '元宵放天燈', short: '元宵', hat: 'lamp', goal: 45000, sec: 85, ev: ['quake', 'grandma'], k: 36, sub: null, say: '有人在天燈上寫：希望呷呷紅。' },
    { id: 'year', sky: 'year', name: '跨年倒數', short: '跨年', hat: 'party', goal: 100000, sec: 95, ev: ['fuse', 'truck', 'quake'], k: 72, sub: null, say: '十萬粉絲，就看今晚。' },
  ];
  // ── 四種題材。w 分數倍率、h 人氣倍率：讓四種題材一樣好過關（tests/bal.mjs 量的）
  G.SUBS = {
    candy: { name: '糖葫蘆', verb: '串、轉、咬', line: '什麼都能串，臭豆腐也可以', w: 1, h: 1 },
    tea: { name: '手搖飲', verb: '倒、搖、戳', line: '倒到線、用力搖、一次戳破', w: 1.3, h: 1.15 },
    zap: { name: '電蚊子', verb: '揮、拍', line: '揮快一點才電得到', w: 0.4, h: 0.72 },
    lion: { name: '洗石獅子', verb: '沖、撕', line: '沖掉一百年的灰', w: 0.72, h: 0.68 },
  };
  // ── 糖葫蘆的料。r 半徑、h 上下佔多高、hard 咬開要多久、c 汁的顏色、v 分數
  const I = (name, r, h, hard, c, v, say) => ({ name, r, h, hard, c, v, say });
  G.ING = {
    tomato: I('蜜餞番茄', 0.5, 0.46, 0.62, '#ff3a24', 12, ['夾蜜餞的最對味', '小時候夜市的味道']),
    berry: I('草莓', 0.5, 0.52, 0.55, '#ff4a5a', 12, ['草莓好大顆', '酸酸甜甜的']),
    kumquat: I('金桔', 0.44, 0.44, 0.6, '#ffa21e', 12, ['連皮一起吃', '喉嚨會謝謝你']),
    grape: I('葡萄', 0.44, 0.47, 0.5, '#a44ad0', 12, ['巨峰的喔', '會噴汁小心']),
    pine: I('鳳梨', 0.5, 0.42, 0.7, '#ffd23a', 14, ['旺旺來', '今天一定旺']),
    guava: I('芭樂', 0.52, 0.42, 0.95, '#c8e87a', 14, ['硬脆派出來', '牙齒還好嗎']),
    mochi: I('麻糬', 0.5, 0.42, 0.85, '#fff0dc', 16, ['拉絲了拉絲了', '黏住了啦']),
    ball: I('貢丸', 0.48, 0.47, 0.8, '#d8a888', 16, ['貢丸裹糖？', '會彈耶']),
    rice: I('豬血糕', 0.52, 0.4, 0.8, '#6a2a2a', 18, ['花生粉呢', '香菜呢']),
    egg: I('皮蛋', 0.46, 0.52, 0.55, '#3a5a4a', 22, ['皮蛋裹糖！', '我敬你是英雄']),
    stinky: I('臭豆腐', 0.52, 0.44, 0.65, '#e8b04a', 24, ['我聞到了', '隔壁棟也聞到了']),
    cori: I('香菜', 0.5, 0.4, 0.4, '#5ab84a', 22, ['香菜派贏了', '我要退訂閱']),
    bitter: I('苦瓜', 0.48, 0.46, 0.75, '#dff0c0', 20, ['人生的味道', '阿公說要吃苦']),
    chili: I('辣椒', 0.42, 0.5, 0.5, '#ff2a1a', 22, ['火車頭冒煙了', '水！水！']),
  };
  // 每場可以點到哪些料（越後面越怪）
  G.POOL = [['tomato', 'berry', 'kumquat', 'grape', 'pine'], ['tomato', 'berry', 'grape', 'guava', 'mochi', 'ball'], ['berry', 'kumquat', 'mochi', 'ball', 'rice', 'egg'], ['tomato', 'pine', 'rice', 'egg', 'stinky', 'mochi'], ['berry', 'rice', 'stinky', 'cori', 'egg', 'guava', 'ball'], ['grape', 'stinky', 'cori', 'bitter', 'mochi', 'egg', 'chili'], ['tomato', 'berry', 'pine', 'stinky', 'cori', 'bitter', 'chili', 'egg', 'mochi', 'rice']];
  // ── 手搖飲：每杯由下往上三到四層。c 顏色、w 佔幾成、kind 影響倒出來的樣子
  const L = { pearl: { name: '珍珠', c: '#2a1410', kind: 'ball' }, tea: { name: '紅茶', c: '#9a4a1a', kind: 'liq' }, green: { name: '青茶', c: '#c8b040', kind: 'liq' }, milk: { name: '鮮奶', c: '#fff6e8', kind: 'liq' }, taro: { name: '芋泥', c: '#a88ad0', kind: 'thick' }, ice: { name: '冰塊', c: '#dff4ff', kind: 'ice' }, aiyu: { name: '愛玉', c: '#ffd86a', kind: 'jelly' }, grass: { name: '仙草', c: '#2a2a30', kind: 'jelly' }, melon: { name: '冬瓜茶', c: '#c87a2a', kind: 'liq' }, lemon: { name: '檸檬汁', c: '#f0f07a', kind: 'liq' }, cori: { name: '香菜', c: '#5ab84a', kind: 'leaf' }, passion: { name: '百香果', c: '#ffb01e', kind: 'liq' } };
  G.LAYER = L;
  G.DRINKS = [
    { name: '珍珠奶茶', L: [['pearl', 0.24], ['tea', 0.36], ['milk', 0.26]], from: 0 }, { name: '芋泥鮮奶', L: [['taro', 0.3], ['ice', 0.2], ['milk', 0.36]], from: 0 },
    { name: '檸檬愛玉', L: [['aiyu', 0.34], ['ice', 0.18], ['lemon', 0.32]], from: 0 }, { name: '冬瓜仙草', L: [['grass', 0.3], ['melon', 0.38], ['ice', 0.18]], from: 0 },
    { name: '百香雙Q', L: [['pearl', 0.16], ['aiyu', 0.2], ['passion', 0.26], ['green', 0.24]], from: 1 }, { name: '香菜奶茶', L: [['pearl', 0.2], ['tea', 0.28], ['milk', 0.22], ['cori', 0.16]], from: 1 },
    { name: '全部都加', L: [['pearl', 0.16], ['taro', 0.16], ['grass', 0.16], ['aiyu', 0.16], ['tea', 0.2]], from: 3 },
  ];
  // ── 觀眾寄來的包裹：一場結束拆一箱，三選一
  G.GIFTS = {
    snack: { name: '聽話零食', line: '綠色的，放旁邊機器就乖', fx: '開場人氣直接 ×2' },
    pot: { name: '阿嬤的電鍋', line: '什麼都能蒸，包括信心', fx: '出錯時人氣只掉一半' },
    slipper: { name: '藍白拖', line: '最強的台灣武器', fx: '突發狀況多拿一倍粉絲' },
    coil: { name: '蚊香豬', line: '味道一出來就是夏天', fx: '人氣掉得比較慢' },
    amulet: { name: '平安符', line: '廟公開過光', fx: '每場第一次失誤不算' },
    chair: { name: '紅塑膠椅', line: '疊起來就是搖滾區', fx: '直播多十秒' },
    invoice: { name: '發票箱', line: '兩百塊也是中獎', fx: '每場抽一次獎，最多加三成' },
    fan: { name: '綠色老電扇', line: '轉了三十年還在轉', fx: '連續成功加更多人氣' },
  };
  // ── 觀眾
  G.FANS = [['bear', '黑熊阿胖'], ['cat', '石虎小花'], ['magpie', '藍鵲姊'], ['deer', '梅花鹿伯'], ['dolphin', '白海豚阿白'], ['frog', '樹蛙呱呱'], ['pheasant', '帝雉老爺'], ['monkey', '獼猴阿吉'], ['spoon', '琵鷺小黑'], ['crab', '寄居蟹阿殼'], ['pang', '阿嬤'], ['bear', '月牙'], ['cat', '夜貓組長'], ['frog', '蓮霧蛙'], ['monkey', '壽山大哥'], ['crab', '找房子中']];
})();
