// 所有會說出來的話。龍王、老闆、旁邊的釣客，和提示用的字。
(function () {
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
