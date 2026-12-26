// 聊天室會說的話。用發生的事情分類；{x} 會換成東西的名字。
(function init() {
  // Any one parser-blocking script can be the first new file on a cached page.
  if (!globalThis.MGI18N?.has('xiaxia-live')) {
    if (window.resumeGame || document.readyState !== 'loading') throw Error('Missing xiaxia-live dictionary');
    window.resumeGame = init;
    const root = document.currentScript.getAttribute('src').startsWith('../') ? '../' : '';
    document.write('<script src="' + root + 'js/legacy.js"><\/script>');
    return;
  }
  const G = (globalThis.G = globalThis.G || {});
  G.SAY = MGI18N.get('SAY');
  G.ASK = MGI18N.get('ASK');
})();
