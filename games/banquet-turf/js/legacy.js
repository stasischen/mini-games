// Only a parser-blocking script on an old page enters here.
(function () {
  const root = document.currentScript.getAttribute('src').startsWith('../') ? '../' : '';
  if (!window.MGI18N) document.write('<script src="' + root + '../../i18n.js"><\/script>');
  if (!root && !window.MGI18N?.has('score')) document.write('<script src="' + root + '../../lang/score/zh-Hant.js"><\/script>');
  if (!window.MGI18N?.has('banquet-turf')) document.write('<script src="' + root + 'lang/zh-Hant.js"><\/script>');
  document.write('<script>window.resumeGame(); delete window.resumeGame;<\/script>');
})();
