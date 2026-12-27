// 手感和難度都在這裡調。數字的意思寫在旁邊，規則在 sim.js。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {});
  G.rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // lines 每一關有幾條線；wind 暴衝前的預告幾秒；snap 暴衝時按著不放，幾秒會斷；
  // tired 牠累了的空檔幾秒；drain 拉對方向每秒扣多少力氣；gap 滑水時障礙之間幾秒；tell 第三關每一招的預告幾秒；
  // reel 滑水時每秒收幾公尺；wraps 要纏幾圈；hint 0 不提示 1 提示
  G.LEVELS = {
    easy: { lines: 5, wind: 1.05, snap: 0.85, tired: 3.6, drain: 27, gap: 1.25, tell: 1.15, reel: 2.2, wraps: 6, hint: 1, feint: 0 },
    normal: { lines: 3, wind: 0.8, snap: 0.5, tired: 2.7, drain: 22, gap: 1, tell: 0.88, reel: 1.75, wraps: 9, hint: 1, feint: 0.3 },
    hard: { lines: 2, wind: 0.58, snap: 0.36, tired: 2.0, drain: 19, gap: 0.84, tell: 0.66, reel: 1.6, wraps: 12, hint: 0, feint: 0.45 },
  };
  G.CFG = {
    against: 0.22, // 手指要偏多少才算「往那邊拉」
    keep: 0.26, // 手指離開後，竿子還會撐多久（讓一下一下劃的人也拉得動）
    slack: 5, // 線一直鬆著，幾秒後鉤子會掉
    street: 3.6, // 滑水時左右最多跑到幾公尺
    lane: 2.7, // 三個車道的間距
    far: 30, near: 7, // 滑水時離龍王的距離
    jumpV: 7.2, grav: 18,
  };

  // 畫質。會自己往下降，玩家也能指定
  G.TIERS = [
    { pr: 2, msaa: 4, mirror: 0.5, shadow: 1536, bits: 1, rays: true, wg: 1 },
    { pr: 1.5, msaa: 4, mirror: 0.4, shadow: 1024, bits: 1, rays: true, wg: 1 },
    { pr: 1.2, msaa: 0, mirror: 0.3, shadow: 1024, bits: 0.7, rays: true, wg: 0.7 },
    { pr: 1, msaa: 0, mirror: 0.22, shadow: 0, bits: 0.5, rays: false, wg: 0.7 },
    { pr: 0.75, msaa: 0, mirror: 0, shadow: 0, bits: 0.35, rays: false, wg: 0.5 },
  ];

  // Old sim/view capture these objects immediately. Only their labels wait.
  function labels() {
    G.LEVELS.easy.name = MGI18N.t('easy');
    G.LEVELS.normal.name = MGI18N.t('normal');
    G.LEVELS.hard.name = MGI18N.t('hard');
    G.TIERS[0].name = MGI18N.t('finest');
    G.TIERS[1].name = MGI18N.t('high');
    G.TIERS[2].name = MGI18N.t('medium');
    G.TIERS[3].name = MGI18N.t('low');
    G.TIERS[4].name = MGI18N.t('lowest');
    G.STAGE_NAME = ['', MGI18N.t('stage.pond'), MGI18N.t('stage.ride'), MGI18N.t('stage.dragon')];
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
  if (!globalThis.MGI18N?.has('dragon-king-shrimp') || !MGI18N.has('score')) {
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
