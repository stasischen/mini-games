(() => {
  const ENABLED = true;
  // 僅供自動測試。頁面和載入前指定的完整 API 網址都必須是本機 HTTP。
  const localHTTP = url => url.protocol === 'http:' &&
    ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  let testAPI;
  if (localHTTP(location)) {
    try {
      const value = window.__CABINET_TEST_API__;
      if (typeof value === 'string') {
        const url = new URL(value);
        if (localHTTP(url)) testAPI = url.href.replace(/\/?$/, '/');
      }
    } catch {} // 無效網址視為未指定。
  }
  const api = testAPI || 'https://microphonetw.duckdns.org/games/api/';

  function deviceId() {
    const device=localStorage.getItem('score:device') ||
      Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
    localStorage.setItem('score:device',device);
    return device;
  }

  try {
    const value = new URLSearchParams(location.search).get('mgtest');
    if (value === '1') localStorage.setItem('score:test', '1');
    if (value === '0') localStorage.removeItem('score:test');
  } catch {}
  function testFlag() {
    return localStorage.getItem('score:test') === '1' ? {test:true} : {};
  }

  // Mirror coord/score-boards/all.json without fetching configuration at startup.
  const games = new Set([
    'banquet-turf', 'block-grid', 'breakout', 'bubble-pop',
    'clown-catch', 'dinosaur-judge', 'dog-run', 'dragon-king-shrimp',
    'formosa-rush', 'garbage-truck', 'garden', 'giant-cat',
    'grandpa-scooter', 'ice-cream-stacker', 'mario-like', 'memory-flip',
    'neon-racer', 'night-shift', 'pet-care', 'piano',
    'pigeon-street', 'racing', 'rhythm-memory', 'sea-survivor',
    'survivor', 'tower-defense', 'typhoon-delivery', 'xiaxia-live',
  ]);
  async function reportPlay() {
    if (!(ENABLED && location.protocol === 'https:' &&
          location.hostname === 'stasischen.github.io' && window.self === window.top)) return;
    try {
      const slug = location.pathname.match(/\/games\/([^/]+)\/(?:index\.html)?$/)?.[1];
      if (!games.has(slug) || navigator.onLine === false) return;
      const hash = new URLSearchParams(location.hash.slice(1));
      if (new URLSearchParams(location.search).get('from') === 'cabinet' ||
          hash.get('from') === 'cabinet' || hash.has('cabinet') ||
          (document.referrer && new URL(document.referrer).hostname === 'microphonetw.duckdns.org')) return;
      if (document.mgPlaySent) return;
      document.mgPlaySent = true;
      await fetch(api + 'play', {
        method:'POST', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({slug, device:deviceId(), src:'game', ...testFlag()})
      });
    } catch {} // Storage and network failures must never block gameplay or scores.
  }
  if (document.readyState === 'complete') reportPlay();
  else window.addEventListener('load', reportPlay, {once:true});

  // Older pages don't load the shared scripts yet. Keep their score UI working.
  const rootUrl = document.currentScript.src;
  function script(path) {
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = new URL(path, rootUrl);
      el.onload = resolve;
      el.onerror = reject;
      document.head.append(el);
    });
  }
  const ready = window.MGI18N?.has('score') ? null :
    (window.MGI18N ? Promise.resolve() : script('i18n.js'))
      .then(() => script('lang/score/zh-Hant.js'))
      .catch(error => { console.warn('Score language unavailable', error); return false; });
  const text = (key, args) => MGI18N.t(key, args, 'score');
  let busy=false;
  async function submit(slug,score,options) {
    if (!ENABLED && !testAPI) return;
    if (busy || typeof slug!=='string' || !/^[a-z0-9-]{1,40}$/.test(slug)
        || !Number.isSafeInteger(score) || score<0) return;
    busy=true;
    let host,timer;
    try {
      if (ready && (await ready) === false) return;
      const board=options?.board;
      if (board!==undefined && (typeof board!=='string' || !/^[a-z0-9-]{1,24}$/.test(board))) return;
      const device=deviceId();
      const tag=new URLSearchParams(location.hash.slice(1)).get('cabinet');
      if (/^[A-Za-z0-9-]{16,64}$/.test(tag || '')) localStorage.setItem('score:player',tag);
      const player=localStorage.getItem('score:player') || '';
      let name=localStorage.getItem('score:name');
      host=document.createElement('div');
      host.style.cssText='position:fixed;top:max(6px,env(safe-area-inset-top));z-index:2147483647;width:min(340px,94vw);pointer-events:none';
      host.dataset.game=slug;
      const root=host.attachShadow({mode:'open'});
      root.innerHTML=`<style>
      :host{left:50%;transform:translateX(-50%)}
      @media(orientation:landscape){
        :host{left:auto;right:max(8px,env(safe-area-inset-right));transform:none;max-width:48vw}
        :host([data-game="garbage-truck"]){left:max(8px,env(safe-area-inset-left));right:auto}
      }
      section{background:#fff;color:#123f47;font:16px/1.5 system-ui,sans-serif;border-radius:14px;padding:6px;box-shadow:0 3px 24px #0004;text-align:center}
      form{pointer-events:auto;display:flex;gap:4px;align-items:end}label{flex:1;min-width:0}span{font-size:13px;display:block}input,button{font:inherit;border:1px solid #98bebb;border-radius:10px;padding:9px;color:inherit;background:white}
      input{width:100%;box-sizing:border-box;user-select:text}button{min-height:44px;padding-inline:7px}button[type=submit]{background:#1b727c;color:white}
      </style><section role="status"></section>`;
      // 只隔離表單內的按鍵，不自動聚焦或攔截遊戲操作。
      root.addEventListener('keydown',e=>e.stopPropagation());
      const box=root.querySelector('section');
      const hide=()=>host.style.display='none';
      const show=()=>host.style.display='block';
      hide();
      document.body.append(host);
      let invalid=false;
      while (true) {
        if (!name) {
          show();
          box.innerHTML=`<form><label><span></span><input autocomplete="off"></label>
            <button type="button"></button> <button type="submit"></button></form>`;
          box.querySelector('span').textContent=text(invalid?'retry':'prompt');
          const input=box.querySelector('input');
          input.placeholder=text('nickname');
          box.querySelector('button').textContent=text('skip');
          box.querySelector('[type=submit]').textContent=text('send');
          name=await new Promise(finish=>{
            // 從結算直接重玩時收起未送出的表單，解除 busy。
            const events=new AbortController();
            const resolve=value=>{events.abort();finish(value);};
            const outside=e=>{
              if (e.target===host) return;
              if (e.type==='pointerdown' || ['Enter',' ','ArrowUp'].includes(e.key)) resolve(null);
            };
            for (const type of ['pointerdown','keydown']) {
              window.addEventListener(type,outside,{capture:true,signal:events.signal});
            }
            box.querySelector('button').onclick=()=>resolve(null);
            box.querySelector('form').onsubmit=e=>{
              e.preventDefault();
              const value=input.value.trim();
              if (!value || [...value].length>12) {
                box.querySelector('span').textContent=text('lengthHint');
              } else resolve(value);
            };
          });
          hide();
          if (!name) return;
        }
        const ctrl=new AbortController();
        timer=setTimeout(()=>ctrl.abort(),4000);
        const res=await fetch(api+'score',{method:'POST',signal:ctrl.signal,
          headers:{'Content-Type':'application/json'},body:JSON.stringify({slug,score,name,device,player,board,...testFlag()})});
        const result=await res.json();
        clearTimeout(timer);
        if (res.status===400 && result?.error==='name') {
          invalid=true; name=null; localStorage.removeItem('score:name'); continue;
        }
        if (!res.ok || !Number.isSafeInteger(result?.week) || result.week<1) return;
        localStorage.setItem('score:name',name);
        box.textContent=text('rank',{week:result.week});
        show();
        const toast=host;
        setTimeout(()=>toast.remove(),3000);
        host=null;
        return;
      }
    } catch {} finally {
      clearTimeout(timer); host?.remove(); busy=false;
    }
  }
  window.GameCabinet={submit};
})();
