// 字都在 lang/zh-Hant.js。這裡把會重複用到的整包拿出來。
(function () {
  const G = (globalThis.G = globalThis.G || {}), { get: words } = MGI18N;
  G.WISH = words('WISH'); G.MINE = words('MINE'); G.SAY = words('SAY'); G.VOICE = words('VOICE'); G.COMMENT = words('COMMENT');
  G.TIPS = words('TIPS'); G.WHY = words('WHY'); G.DOWN = words('DOWN'); G.RANK = words('RANK'); G.STAMP = words('STAMP'); G.CREDIT = words('CREDIT');
})();
