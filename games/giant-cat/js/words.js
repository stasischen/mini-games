// 畫面上會出現的話：提示、里長廣播、居民的反應、修理單。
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
    window.gameReady = window.gameReady.then(init);
    return;
  }
  const G = (globalThis.G = globalThis.G || {});
  // 每個路口一開始說的話，一次只教一件事
  G.TIPS = MGI18N.get('TIPS');
  G.STAGE_N = MGI18N.get('STAGE_N');
  // 里長廣播：路上的大聲公
  G.CAST = MGI18N.get('CAST');
  // 路邊的人
  G.SAY = MGI18N.get('SAY');
  G.CAT = MGI18N.get('CAT');
  // 打到的時候蹦出來的大字
  G.POW = MGI18N.get('POW');
  G.GRADES = MGI18N.get('GRADES');
  G.LOSE = MGI18N.get('LOSE');
})();
