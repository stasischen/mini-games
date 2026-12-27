// A cached defer page may have any combination of the original scripts.
const load = src => new Promise((resolve, reject) => {
  const script = document.createElement('script');
  // Fetch independently, execute in insertion order. A 503 must not keep
  // the old worker from caching the other dictionaries for the next visit.
  script.async = false;
  script.src = src;
  script.onload = resolve;
  script.onerror = () => reject(Error(src));
  document.head.append(script);
});

// Let a newer score-client finish first, so two copies cannot replace each other.
if (document.readyState !== 'complete')
  await new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
const pending = [];
if (!window.MGI18N) pending.push(load('../../i18n.js'));
if (!window.MGI18N?.has('score')) pending.push(load('../../lang/score/zh-Hant.js'));
if (!window.MGI18N?.has('dragon-king-shrimp')) pending.push(load('lang/zh-Hant.js'));
await Promise.all(pending);
// mg-recovery begin
function mgLoadFailed() {
  if (window.mgLoadBlocked) return;
  window.mgLoadBlocked = true;
  const box = document.createElement('dialog');
  box.id = 'mgLoadError';
  box.textContent = "遊戲尚未載入完成，請連上網路後重新整理。";
  box.oncancel = e => e.preventDefault();
  (document.body || document.documentElement).append(box);
  box.showModal();
  window.addEventListener('online', () => location.reload(), {once:true});
}
// mg-recovery end
if (!window.MGI18N?.has('dragon-king-shrimp') || !MGI18N.has('score')) mgLoadFailed();
