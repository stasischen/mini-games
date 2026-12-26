// 所有可以調的數字都在這裡。要調難度先看 LEVELS 和 FOES，要調場地看 VENUES。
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
  if (!globalThis.MGI18N?.has('banquet-turf') || !MGI18N.has('score')) {
    if (window.resumeGame || document.readyState !== 'loading') return mgLoadFailed();
    window.resumeGame = init;
    const root = document.currentScript.getAttribute('src').startsWith('../') ? '../' : '';
    document.write('<script src="' + root + 'js/legacy.js" onerror="window.resumeGame()"><\/script>');
    return;
  }
  const G = (globalThis.G = globalThis.G || {});
  G.CFG = {
    cell: 0.5, N: 176,          // 地盤格子：半公尺一格
    speed: 7.4, turn: 8.5,      // 跑多快、轉多快
    brush: 0.75,                // 鞭炮拖過的寬度
    hit: 0.62,                  // 離鞭炮多近算踩到
    selfSafe: 2.6,              // 剛拖出來的這一段，自己踩不到
    start: 3.7,                 // 一開始的地有多大（半徑）
    down: 2.5,                  // 被炸飛以後幾秒回來
    chain: 3.4,                 // 爆炸會點著旁邊多遠的鞭炮
    small: 72,                  // 剩不到這麼多格就整塊沒了
    slot: 3.0,                  // 桌子和桌子的距離
    itemMax: 3, itemEvery: 7,
    fast: 1.38, fastT: 8, wetT: 11, slow: 0.62, slowT: 6, bus: 8, win: 0.72,
  };
  // fuse：火燒得比人快幾倍。foe：對手跑多快。mean：愛不愛來踩你。keep：被炸飛留幾成。
  G.LEVELS = {
    easy: { name: MGI18N.t('level.easy'), fuse: 1.75, foe: 0.86, mean: 0.45, react: 0.34, greed: 0.8, full: 0.7 },
    normal: { name: MGI18N.t('level.normal'), fuse: 2.15, foe: 0.97, mean: 1, react: 0.18, greed: 1, full: 0.55 },
    hard: { name: MGI18N.t('level.hard'), fuse: 2.7, foe: 1.03, mean: 1.6, react: 0.09, greed: 1.12, full: 0.3 },
  };
  // 0 是玩家。c 地毯主色、d 花紋色、p 花紋（0 帆布條 1 格子 2 菱形 3 圓點）
  G.FOES = [
    { id: 'chef', name: MGI18N.t('foe.you'), c: '#d9252b', d: '#ffd45e', e: '#ffc83d' },
    { id: 'aunt', name: MGI18N.t('foe.aunt'), c: '#7d3fb8', d: '#c99bf0', e: '#e9ccff', p: 3, far: 7, wide: 6, bite: 0.35, care: 1.6, v: 0.98 },
    { id: 'chief', name: MGI18N.t('foe.chief'), c: '#1f8f4d', d: '#8fe0a0', e: '#d9ffd8', p: 2, far: 13, wide: 11, bite: 0.5, care: 0.9, v: 0.95 },
    { id: 'goose', name: MGI18N.t('foe.goose'), c: '#2f74d8', d: '#eaf4ff', e: '#ffffff', p: 0, far: 8, wide: 7, bite: 1.5, care: 1.1, v: 1.03 },
    { id: 'rider', name: MGI18N.t('foe.rider'), c: '#f0b400', d: '#fff0a0', e: '#fff6c8', p: 0, far: 11, wide: 6, bite: 0.9, care: 0.8, v: 1.07 },
    { id: 'shrimp', name: MGI18N.t('foe.shrimp'), c: '#3a3f4a', d: '#c8ced8', e: '#ffffff', p: 1, far: 9, wide: 9, bite: 1.0, care: 1.2, v: 0.99 },
  ];
  // hx hz 半寬半長，r 圓角
  G.VENUES = [
    { id: 'lane', name: MGI18N.t('venue.lot'), sub: MGI18N.t('lot.info'), hx: 21, hz: 24, r: 13, foes: [1, 2], time: 90, sky: 'noon' },
    { id: 'temple', name: MGI18N.t('venue.temple'), sub: MGI18N.t('temple.info'), hx: 26, hz: 29, r: 15, foes: [3, 2, 4], soft: 0.86, time: 120, sky: 'dusk' },
    { id: 'rain', name: MGI18N.t('venue.shower'), sub: MGI18N.t('shower.info'), hx: 27, hz: 30, r: 9, foes: [1, 5, 4, 3], soft: 0.8, time: 120, sky: 'rain', rain: [16, 9, 20] },
    { id: 'night', name: MGI18N.t('venue.market'), sub: MGI18N.t('market.info'), hx: 30, hz: 34, r: 16, foes: [3, 4, 5, 1, 2], soft: 0.76, time: 150, sky: 'night' },
  ];
  G.ITEMS = ['truck', 'water', 'ice', 'bus'];
  // 畫質：像素倍率、影子大小、粒子
  G.TIERS = [{ dpr: 2, sh: 2048, fx: 1 }, { dpr: 1.6, sh: 1024, fx: 0.8 }, { dpr: 1.2, sh: 1024, fx: 0.55 }, { dpr: 0.9, sh: 0, fx: 0.4 }];
})();
