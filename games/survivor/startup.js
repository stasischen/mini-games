// Old HTML can receive just one translated script. Its parser is still active.
// Finish that file before the parser moves to the next legacy dependency.
(() => {
  if (!globalThis.MGI18N?.has('survivor')) {
    // Legacy pages otherwise request the uncached default favicon offline.
    if (!document.querySelector('link[rel="icon"]'))
      document.head.append(Object.assign(document.createElement('link'), {
        rel: 'icon', href: '../../assets/site-icon-192.png'
      }));
    if (!globalThis.MGI18N) document.write('<script src="../../i18n.js"><\/script>');
    if (!globalThis.MGI18N?.has('score')) document.write('<script src="../../lang/score/zh-Hant.js"><\/script>');
    document.write('<script src="lang/zh-Hant.js"><\/script>');
    document.write(`<script>
      if (!globalThis.MGI18N?.has('survivor')) throw Error('Missing survivor dictionary');
      globalThis.resumeSurvivor?.();
      delete globalThis.resumeSurvivor;
    <\/script>`);
    return;
  }

  // New pages have inline dictionaries. Insert the continuation after each
  // blocking classic script so even legacy loaders finish before we advance.
  const pending = [];
  globalThis.queueSurvivorFiles = (files, version) => {
    pending.unshift(...files.map(file => file + version));
  };
  globalThis.startSurvivor = (steps = []) => {
    pending.push(...steps);
    if (document.getElementById('loadError').open) return;
    while (pending.length) {
      const step = pending.shift();
      if (typeof step === 'function') {
        step();
        continue;
      }
      document.write('<script src="' + step + '" onerror="showLoadError()"><\/script>' +
        '<script>startSurvivor();<\/script>');
      return;
    }
  };
})();
