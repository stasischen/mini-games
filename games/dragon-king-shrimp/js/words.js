// 所有會說出來的話。龍王、老闆、旁邊的釣客，和提示用的字。
(function init() {
  if (globalThis.mgLoadBlocked) return;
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
    window.gameReady = window.gameReady.then(init);
    return;
  }
  const G = (globalThis.G = globalThis.G || {});
  // 大提示：[大字, 第一兩次會多解釋的小字]
  G.CUE = MGI18N.get('CUE');
  G.STAGE_GOAL = MGI18N.get('STAGE_GOAL');
  G.SAY = MGI18N.get('SAY');
  G.POW = MGI18N.get('POW');
  G.TIPS = MGI18N.get('TIPS');
  G.LOSE = MGI18N.get('LOSE');
  G.GRADES = MGI18N.get('GRADES');
})();
