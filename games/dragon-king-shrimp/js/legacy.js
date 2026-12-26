// A cached defer page may have any combination of the original scripts.
const load = src => new Promise((resolve, reject) => {
  const script = document.createElement('script');
  script.src = src;
  script.onload = resolve;
  script.onerror = () => reject(Error(src));
  document.head.append(script);
});

// Let a newer score-client finish first, so two copies cannot replace each other.
if (document.readyState !== 'complete')
  await new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
if (!window.MGI18N) await load('../../i18n.js');
if (!MGI18N.has('score')) await load('../../lang/score/zh-Hant.js');
if (!MGI18N.has('dragon-king-shrimp')) await load('lang/zh-Hant.js');
if (!MGI18N.has('dragon-king-shrimp')) throw Error('Missing dragon-king-shrimp dictionary');
