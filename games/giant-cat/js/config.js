// 所有可調的數字。距離是公尺，時間是秒。s 是沿著大街往港口走了幾公尺，x 是左右。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {});
  G.DT = 1 / 120;
  G.rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  G.CFG = {
    street: 12,       // 大街半寬，也是反彈的牆
    row: 23.4,        // 第一排房子到哪裡為止
    grav: 34,
    hold: 0.1,        // 拍到的那一下停頓幾秒
    speed: 42,        // 一掌打出去多快
    swipe: 0.42,      // 手指要動多快才算揮（半個畫面高 = 1）
    first: 40, gap: 72, // 第一個路口在哪、每個路口隔多遠
    walk: 44,
    boom: 10.5,       // 瓦斯桶炸多遠
    shed: { x: 3, s0: 9, s1: 20.5, h: 4.2 }, // 貓兩邊的鐵皮屋：靠馬路那邊、前後、多高。水塔就站在上面
    near: 33,         // 重踩踩得到、尾巴掃得到的最遠距離
    slam: [4.4, 6.6], // 重踩震多遠：剛按住、按滿
    slamT: 0.3, slamK: 0.4, // 按多久算重踩、再多久按滿
    crash: 6.8,       // 丟出去砸下來震多遠
    toss: [24, 28],   // 往下拉最少和最多丟多遠
    tail: 0.5,        // 尾巴掃一圈幾秒
  };

  // 屋頂上的小東西：只是街景，被震到會掉下來。r 大小，h 高度，m 輕重，cost 修理費（萬元）
  // big 之後是路口裡的大東西。role：ammo 貓掌構得到、可以打出去；pin 要撞倒的；其他是地形
  G.KINDS = {
    tower: { bill: '水塔', r: 2.0, h: 5.2, cost: 6, m: 1, roll: 1 },
    blue: { bill: '水塔', r: 1.9, h: 4.6, cost: 4, m: 0.9, roll: 1 },
    shack: { bill: '鐵皮加蓋', r: 2.7, h: 3.4, cost: 18, m: 1.2, frag: 1 },
    board: { bill: '大看板', r: 2.9, h: 5, cost: 12, m: 1.1, frag: 1 },
    sign: { bill: '直招牌', r: 1.9, h: 5.4, cost: 3, m: 0.7, frag: 1 },
    lantern: { bill: '燈籠', r: 1.0, h: 1.7, cost: 0.1, m: 0.35 },
    wash: { bill: '曬衣架', r: 2.0, h: 2.6, cost: 0.5, m: 0.4, frag: 1 },
    coop: { bill: '鴿舍', r: 2.1, h: 3.4, cost: 5, m: 0.8, frag: 1 },
    stack: { bill: '磚煙囪', r: 2.0, h: 8.5, cost: 30, m: 1.4, frag: 1 },
    crate: { bill: '貨櫃', r: 2.4, h: 2.7, cost: 10, m: 1.3, roll: 1 },

    big: { bill: '大水塔', r: 3.1, h: 7.6, cost: 25, m: 1.8, roll: 1, big: 1, e: 0.35 },
    truck: { bill: '小貨車', r: 2.9, h: 5.8, cost: 38, m: 1.7, roll: 1, slide: 1, big: 1, e: 0.35 },
    shed: { bill: '鐵皮屋', r: 5, h: 4.2, cost: 12, m: 9, big: 1 },
    tea: { bill: '手搖飲大杯', r: 3.0, h: 9.2, cost: 40, m: 1.7, roll: 1, big: 1, e: 0.3 },
    gas: { bill: '瓦斯桶', r: 2.3, h: 7.4, cost: 15, m: 1.7, roll: 1, big: 1, e: 0.3 },
    pin: { bill: '里長立牌', r: 2.3, h: 9.4, cost: 8, m: 1, big: 1, e: 0.3 },
    van: { bill: '宣傳車', r: 3.2, h: 9.8, cost: 90, m: 1.5, big: 1, e: 0.3 },
    box: { bill: '大貨櫃', r: 3.7, h: 5.6, cost: 30, m: 30, big: 1, e: 0.45 },
    cuke: { bill: '大黃瓜', r: 2.1, h: 9.4, cost: 0, m: 0.9, big: 1, e: 0.5 },
    winch: { bill: '纜繩絞盤', r: 3.0, h: 6.8, cost: 45, m: 1.8, big: 1, e: 0.3 },
    pearl: { bill: '珍珠', r: 1.35, h: 2.7, cost: 0, m: 0.9, roll: 1, big: 1, e: 0.4 },
    arm: { bill: '柵欄', r: 1, h: 1, cost: 0, m: 1 },
  };

  // paws 每個路口多給幾掌，lives 幾條命（重來一個路口用掉一條），aim 幫忙修正多少度
  G.LEVELS = {
    easy: { paws: 1, lives: 99, aim: 7 },
    normal: { paws: 0, lives: 9, aim: 2.5 },
    hard: { paws: 0, lives: 4, aim: 0 },
  };

  // 三段路。後面的權重決定屋頂上長什麼
  G.ZONES = [
    { s: 0, e: 250, mix: { tower: 5, blue: 3, shack: 2, wash: 3, coop: 1.5, board: 1 } },
    { s: 250, e: 465, mix: { tower: 3, blue: 2, shack: 1.5, wash: 1, coop: 1, board: 3.5 } },
    { s: 465, e: 690, mix: { tower: 2.5, blue: 2, shack: 2, board: 1, stack: 2, crate: 4 } },
  ];

  // 四種打法，一個路口學一種：揮、重踩、抓起來丟、甩尾巴
  G.MOVES = ['swipe', 'slam', 'toss', 'tail'];
  // 一個一個路口。數字是 [左右, 往前]，從貓站的地方算起。roof 是左右屋頂上放什麼，road 是馬路上可以打的車
  // 33 公尺以內踩得到、掃得到；更遠的要靠打飛或丟過去。paws 是普通難度給幾掌，par 是幾掌以內拿滿三條魚乾（沒寫就是 1）
  G.STAGES = [
    { id: 'start', paws: 2, roof: ['big', 'big'], pin: [[6.4, 37], [3, 42], [9.6, 42.5]] },
    { id: 'slam', paws: 2, roof: ['big', 'big'], box: [[-6.6, 24], [6.6, 24]], pin: [[0, 26.5], [-4.4, 30], [4.4, 30], [0, 32]] },
    { id: 'toss', paws: 2, roof: ['big', 'big'], box: [[-7.6, 30], [0, 30], [7.6, 30]], pin: [[-4, 40.5], [0, 44], [4, 40.5]] },
    { id: 'tail', paws: 2, roof: ['big', 'big'], pin: [[0, 18], [-10, 24.5], [10, 24.5], [-4.6, 30.5], [4.6, 30.5]] },
    { id: 'gas', paws: 2, roof: ['big', 'big'], road: [[0, 20]], gas: [[8, 41]], pin: [[-9.6, 26], [-3, 40], [2, 46.5], [-7, 45]] },
    { id: 'tea', paws: 2, roof: ['big', 'tea'], pin: [[-9.8, 30], [-9.8, 46], [0, 50.5], [9.8, 46], [9.8, 30]] },
    { id: 'cuke', paws: 3, par: 2, roof: ['big', 'big'], road: [[0, 20]], cuke: [[0, 30]], pin: [[0, 40], [-9.2, 37], [9.2, 37]] },
    { id: 'van', paws: 2, roof: ['big', 'big'], road: [[0, 20]], van: [[0, 40]], pin: [[-9, 47], [9, 47], [0, 28]] },
    { id: 'mix', paws: 3, par: 2, roof: ['big', 'big'], road: [[0, 20]], box: [[-7.6, 34], [0, 34], [7.6, 34]], pin: [[-9.5, 25], [0, 29], [9.5, 25], [-4.2, 43], [0, 46], [4.2, 43]] },
    { id: 'dock', paws: 4, par: 2, roof: ['big', 'big'], road: [[-3.2, 20.5], [3.2, 20.5]], winch: [[-9, 33], [9, 33], [-6, 44], [6, 44]] },
  ];
  G.SEEDS = [1, 2, 3, 5, 8, 13];
  G.LENGTH = 690; // 走到碼頭邊
  G.STAGES.forEach((q, i) => (q.s = i === G.STAGES.length - 1 ? G.LENGTH : G.CFG.first + i * G.CFG.gap));
  // 挑戰用熟悉的物件和組合，但每次路口順序、位置不同。
  G.challengeConfigVersion = 'street-1';
  G.challengeStages = seed => {
    const random = G.rng(seed), order = G.STAGES.slice(4, 9);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const stages = [...G.STAGES.slice(0, 4), ...order, G.STAGES[9]];
    // 前四個路口也有多種完整配置，近處、遠處和分散的隊形需要不同打法。
    const openings = [
      [[[6.4,37],[3,42],[9.6,42.5]], [[-8,35],[-3.5,38],[4.5,43]], [[-7.5,27],[0,31],[7.5,27]]],
      [[[0,26.5],[-4.4,30],[4.4,30],[0,32]], [[0,22.5],[-4.5,28],[4.5,28],[0,33]]],
      [[[-4,40.5],[0,44],[4,40.5]], [[-7,40],[0,42.5],[6,46]]],
      [[[0,18],[-10,24.5],[10,24.5],[-4.6,30.5],[4.6,30.5]], [[0,20],[-9,26],[9,26],[-5,31],[5,31]]],
    ];
    return stages.map((source, i) => {
      const flip = random() < .5 ? -1 : 1, shift = (random() - .5) * 1.2;
      const q = { ...source, s: G.STAGES[i].s, roof: flip < 0 ? source.roof.slice().reverse() : source.roof.slice() };
      if (i >= 4 && i < 9 && !q.roof.includes('tea') && random() < .3) q.roof[random() < .5 ? 0 : 1] = 'tea';
      const pins = openings[i] ? openings[i][Math.floor(random() * openings[i].length)] : source.pin;
      for (const k of ['pin', 'gas', 'box', 'cuke', 'road', 'van', 'winch']) {
        const positions = k === 'pin' ? pins : source[k];
        if (positions) q[k] = positions.map(([x, s]) => [flip * x, s + (k === 'pin' || k === 'winch' ? shift : 0)]);
      }
      if (i >= 4 && i < 9 && q.paws > 2) q.paws--;
      return q;
    });
  };
  G.CHECKS = [0, 3, 6]; // 命用完從哪幾個路口重來

  // 鏡頭。aim 是路口：低低地從貓頭後面看出去；walk 是散步：拉遠看整隻貓
  // back 在貓後面幾公尺，up 多高，pitch 往下看多少，sink 貓趴多低，size 貓畫多大
  G.CAMS = {
    port: { aim: { back: 14, up: 26, pitch: 0.45, fov: 64 }, walk: { back: 58, up: 38, pitch: 0.3, fov: 50 }, sink: 9.5, size: 0.8 },
    land: { aim: { back: 17, up: 24, pitch: 0.45, fov: 44 }, walk: { back: 50, up: 33, pitch: 0.34, fov: 38 }, sink: 11, size: 0.8 },
  };

  G.TIERS = [
    { pr: 2, msaa: 4, shadow: 2048, shells: 22, rays: true, tilt: true, bits: 1 },
    { pr: 1.5, msaa: 4, shadow: 1536, shells: 16, rays: true, tilt: true, bits: 1 },
    { pr: 1.2, msaa: 0, shadow: 1024, shells: 11, rays: true, tilt: true, bits: 0.75 },
    { pr: 0.95, msaa: 0, shadow: 1024, shells: 7, rays: false, tilt: true, bits: 0.5 },
    { pr: 0.75, msaa: 0, shadow: 0, shells: 4, rays: false, tilt: false, bits: 0.35 },
  ];

  // Old sim/view capture these objects immediately. Only their labels wait.
  function labels() {
    G.KINDS.tower.n = MGI18N.t('kind.tower');
    G.KINDS.blue.n = MGI18N.t('kind.tower');
    G.KINDS.shack.n = MGI18N.t('kind.shack');
    G.KINDS.board.n = MGI18N.t('kind.board');
    G.KINDS.sign.n = MGI18N.t('kind.sign');
    G.KINDS.lantern.n = MGI18N.t('kind.lantern');
    G.KINDS.wash.n = MGI18N.t('kind.wash');
    G.KINDS.coop.n = MGI18N.t('kind.coop');
    G.KINDS.stack.n = MGI18N.t('kind.stack');
    G.KINDS.crate.n = MGI18N.t('kind.crate');
    G.KINDS.big.n = MGI18N.t('kind.big');
    G.KINDS.truck.n = MGI18N.t('kind.truck');
    G.KINDS.shed.n = MGI18N.t('kind.shed');
    G.KINDS.tea.n = MGI18N.t('kind.tea');
    G.KINDS.gas.n = MGI18N.t('kind.gas');
    G.KINDS.pin.n = MGI18N.t('kind.pin');
    G.KINDS.van.n = MGI18N.t('kind.van');
    G.KINDS.box.n = MGI18N.t('kind.box');
    G.KINDS.cuke.n = MGI18N.t('kind.cuke');
    G.KINDS.winch.n = MGI18N.t('kind.winch');
    G.KINDS.pearl.n = MGI18N.t('kind.pearl');
    G.KINDS.arm.n = MGI18N.t('kind.arm');
    G.LEVELS.easy.name = MGI18N.t('easy');
    G.LEVELS.normal.name = MGI18N.t('normal');
    G.LEVELS.hard.name = MGI18N.t('hard');
    G.ZONES[0].name = MGI18N.t('zone.street');
    G.ZONES[1].name = MGI18N.t('zone.market');
    G.ZONES[2].name = MGI18N.t('zone.port');
    G.TIERS[0].name = MGI18N.t('finest');
    G.TIERS[1].name = MGI18N.t('high');
    G.TIERS[2].name = MGI18N.t('medium');
    G.TIERS[3].name = MGI18N.t('low');
    G.TIERS[4].name = MGI18N.t('lowest');
  }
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
  if (!globalThis.MGI18N?.has('giant-cat') || !MGI18N.has('score')) {
    if (!window.gameReady) {
      window.gameReady = import('./legacy.js').catch(mgLoadFailed);
      // Old main consumes View.load() one step at a time. Hold its first
      // texture step until the dictionary and all queued initializers finish.
      document.querySelector('script[src^="js/main.js"]').addEventListener('load', () => {
        if (!window.G.api) return;
        const view = window.G.View.prototype, load = view.load;
        let done = false, error;
        window.gameReady.then(() => { done = true; }, e => { error = e; });
        view.load = function* (...args) {
          while (!done) { if (error) throw error; yield 0; }
          view.load = load;
          yield* load.apply(this, args);
        };
      }, { once: true });
    }
    window.gameReady = window.gameReady.then(() => {
      if (window.mgLoadBlocked) return;
      labels();
      // Old main has already created these buttons under the loading screen.
      const levels = Object.values(G.LEVELS);
      document.querySelectorAll('#lv button').forEach((b, i) => { b.textContent = levels[i].name; });
    });
  } else labels();
})();
