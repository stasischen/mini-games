// 所有會看到的字。改了字要重跑 tools/font.sh，不然新字會沒有字型。
(function () {
  const G = (globalThis.G = globalThis.G || {});
  G.TITLE = MGI18N.get('TITLE');
  // 招牌：店名都是自己編的
  G.SIGNS = MGI18N.get('SIGNS');
  G.ITEM_NAME = MGI18N.get('ITEM_NAME');
  G.ITEM_SAY = MGI18N.get('ITEM_SAY');
  G.TUT = MGI18N.get('TUT');
  G.SAY = MGI18N.get('SAY');
  G.OUCH = MGI18N.get('OUCH');
  G.LOOP = MGI18N.get('LOOP'); G.HOT = MGI18N.get('HOT'); G.KILL = MGI18N.get('KILL');
  G.GRADES = MGI18N.get('GRADES');
})();
