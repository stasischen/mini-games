// 台詞都在 lang/zh-Hant.js。這裡把會重複用到的整包拿出來。
(function () {
  const G = globalThis.G, { get: words } = MGI18N;
  G.LOGO = words('logo'); G.LED = words('led');
  G.SAY = words('SAY'); G.FAIL = words('FAIL'); G.WINH = words('WINH'); G.COP = words('COP');
})();
