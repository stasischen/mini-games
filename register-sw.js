if ('serviceWorker' in navigator) {
  // 用這支檔案自己的位置找 sw.js，遊戲資料夾裡的頁面才不會找錯地方。
  const swUrl = new URL('sw.js', document.currentScript.src);
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(swUrl, { scope: new URL('./', swUrl).pathname });
      const { active } = await navigator.serviceWorker.ready;
      // 把這一頁載入過的檔案存起來，離線也能玩；沒打開的遊戲不會下載。
      active.postMessage({
        type: 'save-for-offline',
        loaded: performance.getEntriesByType('resource').map((entry) => entry.name),
      });
    } catch (error) {
      console.warn('Service worker registration failed:', error);
    }
  });
}
