// Show the other language in its own script, even when the current page fell back.
(() => {
  const names = { 'zh-Hant': '繁體中文', en: 'English' };
  const target = MGI18N.languages().find(code => code !== MGI18N.lang && names[code]);
  if (!target || MGI18N.lang === 'qps') return;
  const button = document.getElementById('language');
  button.lang = target;
  button.textContent = names[target];
  button.style.cssText = 'position:absolute;z-index:2;pointer-events:auto;min-height:44px;padding:0 12px;border:2px solid #ffd45e;border-radius:16px;background:#302021;color:white;font:bold 15px system-ui;touch-action:manipulation';
  for (const event of ['keydown', 'pointerdown', 'pointerup'])
    button.addEventListener(event, e => e.stopPropagation());
  button.onclick = () => MGI18N.set(target);
  button.hidden = false;
})();
