// Parser-time loader shared by game, preview and practice entry pages.
(function () {
  const version = new URL(document.currentScript.src).search;
  if (globalThis.mgLoadBlocked) return;
  if (globalThis.queueSurvivorFiles) return queueSurvivorFiles(SurvivorDataManifest, version);
  function loadData() {
    for (const file of SurvivorDataManifest) document.write('<script src="' + file + version + '"><\/script>');
  }
  if (document.readyState === 'loading' && (!globalThis.MGI18N?.has('survivor') || !MGI18N.has('score'))) {
    // The legacy parser must not enqueue data until both tables have arrived.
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
    globalThis.resumeSurvivor = loadData;
    globalThis.survivorStartupFailed = mgLoadFailed;
    // Old pages have already queued scripts without guards. Parse the remaining
    // script tags into an inert template so the document can still finish loading.
    document.write('<script src="startup.js" onerror="survivorStartupFailed()"><\/script>' +
      '<script>if (window.mgLoadBlocked) document.write("<template>");<\/script>');
    return;
  }
  loadData();
})();
