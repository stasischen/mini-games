// 遊戲流程：開場 → 選題材 → 直播 → 結算 → 拆包裹 → 下一場
(function start() {
  if (globalThis.mgLoadBlocked) return;
  // An old page may already have a score client loading its own copy.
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
  const zhReady=()=>window.MGI18N?.contentVersions?.['xiaxia-live.zh-Hant']==='marathon-1';
  const enReady=()=>window.MGI18N?.lang!=='en'||MGI18N.contentVersions?.['xiaxia-live.en']==='marathon-1';
  if (!globalThis.MGI18N?.has('xiaxia-live') || !MGI18N.has('score') || !zhReady()||!enReady()) {
    window.marathonPending=true;
    if (document.readyState !== 'complete') {
      window.addEventListener('load', start, { once: true });
      return;
    }
    const load = src => new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(Error(src));
      document.head.append(script);
    });
    (async () => {
      if (!window.MGI18N) await load('../../i18n.js');
      if (!window.MGI18N?.has('score')) await load('../../lang/score/zh-Hant.js');
      if (!window.MGI18N?.has('xiaxia-live')||!zhReady()) await load('lang/zh-Hant.js?v=20261228ae');
      if(!enReady())await load('lang/en.js?v=20261228ae');
    })().then(() => {
      if (!globalThis.MGI18N?.has('xiaxia-live') || !MGI18N.has('score')||!zhReady()||!enReady()) return mgLoadFailed();
      start();
    }, mgLoadFailed);
    return;
  }
  window.marathonPending=false;window.xiaxiaMarathon=true;
  const G = (globalThis.G = globalThis.G || {}), T = THREE, { clamp, mix, pick, rr, ease } = G, U = G.ui, E = U.E, mk = U.mk, $ = (i) => document.getElementById(i);
  // ── 存檔
  const KEY = 'xiaxia-live-1', S = (G.save = { n: 0, stars: [], gifts: [], last: null, seen: {}, best: {}, sound: true, music: true, calm: false, tier: 1, done: false }); try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {} const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  G.opt = { get calm() { return S.calm; }, tier: S.tier }; document.body.classList.toggle('calm', S.calm); G.snd.want.sound = S.sound; G.snd.want.music = S.music;
  const fmt = (n) => { n = Math.round(n); if (MGI18N.lang === 'en') return n.toLocaleString('en-US', n >= 10000 ? {notation:'compact',maximumFractionDigits:1}:{}); return n >= 10000 ? MGI18N.t('number.wan', { value: (n / 10000).toFixed(n >= 1e5 ? 0 : 1).replace('.0', '') }) : n.toLocaleString('en-US'); }, has = (k) => !marathon&&S.gifts.includes(k);
  let mode = 'load', live = null, tm = 0, free = false,marathon=null,lastLineup=[];
  let marathonClears=0;try{marathonClears=Number(localStorage.getItem('xiaxia-marathon-v1'))||0;}catch{}; const P = { on: false, x: 0, y: 0 };

  // ── 一場直播
  G.Live = class {
    constructor(n, sub) {
      this.n = n; this.sub = sub; this.N = G.NIGHTS[n]; this.pool = G.POOL[n]; this.t = 0; this.dur = this.left = this.N.sec + (has('chair') ? 10 : 0); this.raw = 0; this.heat = has('snack') ? 2 : 1; this.combo = 0; this.maxC = 0; this.maxH = this.heat; this.cnt = {}; this.stopT = 0; this.free1 = has('amulet'); this.good = 0; this.miss1 = 0; this.eyes = 3 + n * n * 40; this.ev = null; this.evQ = this.N.ev.slice(); if (this.evQ.length > 2) { this.evQ = G.shuf(this.evQ).slice(0, 2); } else if (this.evQ.length === 2 && n < 6) this.evQ = [pick(this.evQ)]; this.evT = this.evQ.map((_, i) => this.dur * (this.evQ.length > 1 ? [0.34, 0.7][i] : 0.5)); this.askT = n ? 7 : 16; this.sayT = 1; this.donT = rr(9, 14); this.trend = G.trend(n, sub); this.k = 0; this.over = false; this.hintT = 0; this.idle = 0; this.need = G.need(n); }
    start() { this.s = new { candy: G.Candy, tea: G.Tea, zap: G.Zap, lion: G.Lion }[this.sub](this); }
    get fans() { return Math.round((this.raw * this.need) / (this.rawGoal||G.RAW[this.n])); }
    // 做得好。q 0~1，pts 是基本分
    hit(q, o) { const m = this.heat * this.trend * (G.NIGHTS[this.n].id === 'year' && this.left < 20 ? 2 : 1) * (o.ev && has('slipper') ? 2 : 1), v = o.pts * m * (o.ev ? 1 : G.SUBS[this.sub].w || 1); this.raw += v; this.idle = 0; if (!marathon&&q >= 0.3 && this.hk) S.seen[this.hk] = 1; if (q >= 0.6) { this.combo++; this.good++; this.maxC = Math.max(this.maxC, this.combo); } const h0 = this.heat | 0; this.heat = Math.min(5, this.heat + q * (o.h || 0.16) * (G.SUBS[this.sub].h || 1) * 0.62 * (1 + (has('fan') ? 0.35 : 0)) * (1 + Math.min(0.4, this.combo * 0.03))); this.maxH = Math.max(this.maxH, this.heat); U.heat(this.heat, (this.heat | 0) > h0); if ((this.heat | 0) > h0) { this.say('hot'); G.snd.play('wow'); G.view.pop(0, 5, 0, 14, () => pick([[1, 0.4, 0.6], [1, 0.8, 0.3]]), 4, 0.2, 2, 1.2, -0.5); } const f = Math.max(1, Math.round((v * this.need) / G.RAW[this.n])); if (o.txt) U.pop(o.x, o.y, o.txt, fmt(f), o.big ? 'big' : ''); if (o.big) G.snd.play('big'); else if (q >= 0.6) G.snd.play('good', { n: this.combo }); if (o.say) this.say(o.say); if (this.combo && this.combo % 10 === 0) { this.say('great'); this.say('great'); G.snd.play('clap'); U.pop(o.x, o.y - 74, MGI18N.t('combo', { count: this.combo }), 0, ''); } }
    // 出錯。soft 是小錯
    miss(o) { this.idle = 0; if (this.free1) { this.free1 = false; U.pop(o.x, o.y - 50, MGI18N.t('amulet'), 0, ''); G.snd.play('gift'); return; } this.miss1++; this.combo = 0; const c = (o.soft ? 0.3 : 0.6) * (has('pot') ? 0.5 : 1); this.heat = Math.max(1, this.heat - c); U.heat(this.heat); if (o.txt) U.pop(o.x, o.y, o.txt, 0, 'bad'); G.snd.play('bad'); this.say(o.say || 'bad'); }
    say(k, text, cls) { const t = text || pick(G.SAY[k]); if (t === this.lastSay) return; this.lastSay = t; this.sayT = Math.max(this.sayT, 0.7); U.say(null, t, cls); }
    count(k) { this.cnt[k] = (this.cnt[k] || 0) + 1; }
    stop(s) { if (!S.calm) this.stopT = s; }
    // 觀眾點播
    askFor(k, text) { this.ask = k; this.askWho = pick(G.FANS); U.say(this.askWho, text, 'vip'); U.ask(MGI18N.t('ask', { text })); G.snd.play('gift'); }
    asked() { if (!this.ask) return; this.ask = null; U.ask(null); const p = [G.view.w * 0.5, G.view.h * 0.36]; this.hit(1, { x: p[0], y: p[1], pts: 30, txt: MGI18N.t('request.done'), big: 1, h: 0.4 }); U.say(this.askWho, pick([MGI18N.t('request.thanks'), MGI18N.t('request.yes'), MGI18N.t('request.donate')]), 'vip'); this.count('ask'); G.view.host.act('wave', 1); }
    donate() { const V = G.view, ks = Object.keys(G.ING), k = pick(ks), w = V.w, h = V.h, x = V.port ? w - 96 : w - 100, y = V.port ? h * rr(0.27, 0.36) : h * rr(0.42, 0.55); this.dona = U.dona(k, x, y, (a, b) => { this.dona = null; this.hit(1, { x: a, y: b, pts: 14, txt: MGI18N.t('thanks', { item: G.ING[k].name }), h: 0.12 }); V.host.act('wave', 0.9); V.host.talk(0.6); G.snd.play('talk', { n: 4 }); this.count('dona'); }); const d = this.dona; setTimeout(() => { if (d && d.isConnected) { d.remove(); if (this.dona === d) this.dona = null; } }, 6500); }
    step(dt) {
      if (this.stopT > 0) { this.stopT -= dt; return 0; } const V = G.view; this.t += dt; if (!this.ev) this.left -= dt; this.idle += dt; const cur = this.ev || this.s; cur.step(dt, P);
      if (!this.ev && this.evT.length && this.dur - this.left > this.evT[0] && this.left > 14 && (this.s.safe() || this.late > 6)) { this.evT.shift(); this.runEv(this.evQ.shift()); } else if (!this.ev && this.evT.length && this.dur - this.left > this.evT[0]) this.late = (this.late || 0) + dt;
      if (this.ev && this.ev.done) { this.ev.end(); this.ev = null; this.s.hide(false); G.music.truck = 0; this.evN = (this.evN || 0) + 1; this.count('ev'); }
      this.heat = Math.max(1, this.heat - dt * (0.016 + this.heat * 0.016) * (has('coil') ? 0.55 : 1) * (this.ev ? 0.3 : 1)); G.music.heat = this.heat;
      const te = 3 + Math.pow(this.n + 1, 2.6) * 14 * (0.5 + this.heat * 0.5) * (0.6 + Math.min(1, this.t / 40)); this.eyes += (te - this.eyes) * ease(dt, 0.5);
      this.askT -= dt; if (this.askT < 0 && !this.ask && !this.ev && this.left > 16) { this.askT = 21; const a = this.s.asks ? this.s.asks() : { k: pick(this.pool), t: 0 }; if (a) { if (!a.t) a.t = MGI18N.t('want', { item: G.ING[a.k].name }); this.askFor(a.k, a.t); } }
      this.donT -= dt; if (this.donT < 0 && !this.dona && !this.ev && this.left > 8) { this.donT = rr(12, 19); this.donate(); }
      this.sayT -= dt; if (this.sayT < 0) { this.sayT = rr(1.7, 3.4) / (0.7 + this.heat * 0.3); this.say(this.t < 5 ? 'hello' : Math.random() < 0.12 ? 'join' : 'idle'); }
      if (this.left <= 10 && Math.ceil(this.left) !== this.tk) { this.tk = Math.ceil(this.left); G.snd.play('count', { p: 1 + (10 - this.tk) * 0.05 }); E.goal.classList.add('last'); }
      if (this.left <= 0 && !this.ev) { this.over = true; }
      // 手勢示範：第一次玩，或發呆太久
      const key = this.ev ? 'ev' + this.ev.id : this.sub + (this.s.ph || ''); this.hintT += dt; if (key !== this.hk) { this.hk = key; this.hintT = 0; } if (P.on) this.idle = 0; const seen = S.seen[key] || 0, show = !P.on && (seen < 1 ? this.idle > 0.35 : this.idle > 4.5); U.hand(show && cur.hint ? cur.hint() : null, this.hintT);
      return dt;
    }
    runEv(id) { this.s.hide(true); U.ring(null); U.order(null); this.late = 0; this.ev = new G.Events[id](this); this.ev.id = id; }
    hud() { const f = this.fans; if (f !== this.hf) { this.hf = f; E.fans.textContent = '+' + fmt(f); E.fill.style.transform = `scaleX(${clamp(f / this.need)})`; if (f >= this.need && !this.okd) { this.okd = 1; E.goal.classList.add('ok'); E.need.textContent = MGI18N.t('reached'); U.big(MGI18N.t('success')); G.snd.play('wow'); G.snd.play('gift'); this.say('win'); G.view.host.hop(1.2); } } const s = Math.max(0, Math.ceil(this.left)); if (s !== this.hs) { this.hs = s; E.time.textContent = s; E.eyes.textContent = MGI18N.t('viewers', { count: fmt(this.eyes) }); } U.heat(this.heat); }
    end() { if (this.ev) { this.ev.end(); this.ev = null; } this.s.end(); U.hand(null); U.ring(null); U.order(null); U.ask(null); U.tip(''); U.dark(0); if (this.dona) this.dona.remove(); G.view.lights(1); G.snd.quiet(); G.music.truck = 0; }
  };
  G.RAW = [1300, 2500, 3300, 3900, 5600, 7300, 9000]; G.need = (n) => G.NIGHTS[n].goal - (n ? G.NIGHTS[n - 1].goal : 0);
  // 大家想看什麼：每場固定，上次播過的會膩
  G.trend = (n, sub) => { if (free || G.NIGHTS[n].sub) return 1; const o = G.shuf(Object.keys(G.SUBS), G.seed(n * 31 + 7)), hot = o.find((k) => k !== S.last); return sub === hot ? 1.3 : sub === S.last ? 0.75 : 1; };

  // ── 畫面
  const scr = (cls, ...els) => { E.scr.className = cls || ''; E.scr.textContent = ''; E.scr.append(...els); }, btn = (t, f, c = '') => { const b = mk('button', 'btn ' + c); b.textContent = t; b.addEventListener('click', () => { G.snd.unlock(); G.snd.play('ui'); f(); }); return b; };
  // Keep each styled text node marked during the DOM audit.
  const rich = (key, args) => {
    const text = MGI18N.t(key, args);
    return MGI18N.lang === 'qps' ? text.replace(/(<[^>]+>)/g, '］$1［') : text;
  };
  const card = (h, c = '') => mk('div', 'card ' + c, h), hostPose = (x, y, z, ry = 0, s = 1) => { const g = G.view.host.g; g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); };
  const host = window.cabinetHost;
  window.cabinetGame = {
    state() {
      if (mode === 'live' || mode === 'count') return 'play';
      if (mode === 'pause') return 'pause';
      if (mode === 'result' || mode === 'gift' || mode === 'end') return 'result';
      return 'title';
    },
    pause() {
      if (mode !== 'live' && mode !== 'count') return false;
      pause();
      return mode === 'pause';
    }
  };
  if (host) {
    document.body.classList.add('cabinet');
    function applyInsets() {
      for (const side of ['top', 'right', 'bottom', 'left']) {
        document.documentElement.style.setProperty('--' + side[0], (host.insets[side] || 0) + 'px');
      }
    }
    applyInsets();
    window.addEventListener('cabinetinsets', applyInsets);
  }
  function home() {
    if (host) {
      const lobby = mk('button', 'btn s lobby');
      lobby.textContent = host.lobbyLabel;
      lobby.addEventListener('click', () => {
        if (mode !== 'title') return;
        G.snd.unlock();
        G.snd.play('ui');
        host.exit();
      });
      return lobby;
    }
    const a = mk('a', 'btn s', MGI18N.t('portal'));
    a.href = '../../';
    return a;
  }
  function title() {
    mode = 'title'; live = null; E.hud.hidden = true; free = false;marathon=null; const V = G.view, n = Math.min(6, S.n); V.set(n < 1 ? 'candy' : ['candy', 'tea', 'zap', 'lion'][n % 4], n, S.gifts); V.camTo('title', 1); hostPose(0, 0, -0.4); const H = V.host; H.hat(G.NIGHTS[n].hat); H.mood('ok', 'smile'); H.look = null; G.music.start('soft');
    const L = mk('h1', 'logo', `${MGI18N.t('host')}<small>${MGI18N.t('logo')}</small>`), p = mk('p', '', MGI18N.t('tagline')), r = mk('div', 'row'); r.append(btn(S.n && !S.done ? MGI18N.t('continue') : MGI18N.t('start'), () => prep(S.done ? 0 : S.n))); r.append(btn(MGI18N.t('marathon.title'),marathonMenu,'s')); const q = mk('div', 'row'); q.append(btn(MGI18N.t('free'), freeMenu, 's'), btn(MGI18N.t('settings'), () => settings(title), 's'), home()); if (S.done) r.firstChild.addEventListener('click', () => {}); scr('t', L, p, r, q);
  }
  const subBtn = (k, n, f) => { const s = G.SUBS[k], b = mk('button', 'sub'), t = free ? 1 : G.trend(n, k); b.append(U.icon('sub_' + k), document.createTextNode(s.name), mk('small', '', s.verb)); if (t > 1) b.append(mk('em', '', MGI18N.t('popular'))); if (t < 1) b.append(mk('em', 'low', MGI18N.t('tired'))); b.addEventListener('click', () => { G.snd.unlock(); G.snd.play('ui'); f(k); }); return b; };
  function prep(n) {
    mode = 'prep'; const N = G.NIGHTS[n], V = G.view, first = N.sub || 'candy'; V.set(first, n, S.gifts); V.camTo('prep', 1); hostPose(0, N.sub || !V.port ? 0 : 1.2, -0.4); V.host.hat(N.hat); V.host.mood('ok', 'smile'); V.host.hop(0.8); E.hud.hidden = true; G.music.start('soft', n % 5);
    const c = card(`<h2>${N.name}</h2><p>${N.say}</p><p>${rich('prep.goal', { count: fmt(G.need(n)) })}</p>`), g = mk('div', 'subs' + (N.sub ? ' one' : '')); for (const k of N.sub ? [N.sub] : Object.keys(G.SUBS)) g.append(subBtn(k, n, (k) => go(n, k))); c.append(g); const d = mk('div', 'dots'); for (let i = 0; i < 7; i++) d.append(mk('i', (i < S.n ? 'on ' : '') + (i === n ? 'now' : ''))); c.append(d); scr('', c, N.sub ? btn(MGI18N.t('start'), () => go(n, N.sub)) : mk('span')); talk(N.say);
  }
  function marathonMenu(){
    const subs=G.shuf(Object.keys(G.SUBS)).slice(0,3);
    if(subs.every(k=>lastLineup.includes(k)))subs[2]=Object.keys(G.SUBS).find(k=>!subs.includes(k));
    lastLineup=subs.slice();marathon={subs,index:0,completed:0};live=null;free=true;mode='prep';
    const V=G.view;V.camTo('prep',0,6);hostPose(0,V.port?1.2:0,-.4);
    const c=card('<h2>'+MGI18N.t('marathon.title')+'</h2><p>'+MGI18N.t('marathon.hint')+'</p>');
    const row=mk('div','row');for(const k of subs)row.append(U.icon('sub_'+k),mk('span','',G.SUBS[k].name));c.append(row);
    scr('',c,btn(MGI18N.t('marathon.start'),marathonGo),btn(MGI18N.t('back'),title,'s'));
  }
  function marathonGo(){
    const k=marathon.subs[marathon.index],n=['candy','tea','zap','lion'].indexOf(k);go(n,k);
  }
  function marathonResult(){
    const L=live,V=G.view,f=L.fans,win=f>=L.need;
    L.end();G.snd.loop('rain',0);mode='result';E.hud.hidden=true;
    if(win){marathon.completed++;if(marathon.completed===3){marathonClears++;try{localStorage.setItem('xiaxia-marathon-v1',String(marathonClears));}catch{}}}
    V.camTo('prep',0,5);hostPose(0,V.port?1.1:0,-.4);V.host.heal();V.host.mood(win?'happy':'tear',win?'open':'wavy');G.music.start('soft',2);
    const c=card('<h2>'+MGI18N.t(win?(marathon.completed===3?'marathon.clear':'success'):'marathon.fail')+'</h2>');
    c.append(mk('p','',MGI18N.t('marathon.fans',{n:fmt(f),goal:fmt(L.need)})),mk('p','',MGI18N.t('marathon.progress',{n:marathon.completed})),mk('p','',MGI18N.t('marathon.total',{n:marathonClears})));
    const r=mk('div','row');
    if(win&&marathon.completed<3)r.append(btn(MGI18N.t('marathon.next'),()=>{marathon.index++;marathonGo();}));
    else if(!win)r.append(btn(MGI18N.t('marathon.retry'),marathonGo));
    else r.append(btn(MGI18N.t('marathon.new'),marathonMenu));
    r.append(btn(MGI18N.t('back'),title,'s'));scr('',c,r);
  }
  function freeMenu() { free = true; mode = 'prep'; G.view.camTo('prep', 0, 6); hostPose(0, G.view.port ? 1.2 : 0, -0.4); const n = Math.min(6, Math.max(2, S.n)); const c = card(`<h2>${MGI18N.t('free')}</h2><p>${MGI18N.t('free.hint')}</p>`), g = mk('div', 'subs'); for (const k in G.SUBS) g.append(subBtn(k, n, (k) => go(n, k))); c.append(g); scr('', c, btn(MGI18N.t('back'), title, 's')); }
  const talk = (t) => { G.view.host.talk(Math.min(1.6, t.length * 0.08)); G.snd.play('talk', { n: Math.min(12, t.length >> 1) }); };
  function go(n, sub) {
    const V = G.view, N = G.NIGHTS[n]; if (live && mode !== 'result') live.end(); scr(); mode = 'count'; tm = 0; V.set(sub, n, S.gifts); V.host.hat(N.hat); E.chat.textContent = ''; E.hud.hidden = false; E.goal.className = ''; E.need.textContent = MGI18N.t('goal', { count: fmt(G.need(n)) }); live = new G.Live(n, sub);
    if(marathon){live.dur=live.left=45;live.evQ=live.evQ.slice(0,1);live.evT=live.evQ.map(()=>20);live.rawGoal=G.RAW[n]*45/N.sec*({candy:.9,tea:.5,zap:.5,lion:.37}[sub]);live.need=1000;E.need.textContent=MGI18N.t('marathon.goal',{n:fmt(live.need)});}
    live.start(); live.hf = -1; live.hud(); E.time.textContent = Math.ceil(live.left); $('live').textContent = marathon?MGI18N.t('marathon.round',{n:marathon.index+1}):MGI18N.t('live'); G.music.start('live', [0, 2, -2, 3, 5, 0, 2][n]); G.music.key = [0, 2, -2, 3, 5, 0, 2][n]; U.big(MGI18N.t('onAir')); V.host.act('wave', 1.4); talk(MGI18N.t('hello')); U.say(['host', MGI18N.t('host')], pick([MGI18N.t('greeting'), MGI18N.t('meal'), MGI18N.t('microphone')]), 'host'); G.snd.loop('rain', N.sky === 'typhoon' ? 0.22 : 0);
  }
  function result() {
    if(marathon)return marathonResult();
    const L = live, V = G.view, lot = has('invoice') ? pick([5, 5, 10, 10, 15, 20, 30]) : 0; L.raw *= 1 + lot / 100; const f = L.fans, need = L.need, r = f / need; L.end(); G.snd.loop('rain', 0); mode = 'result'; E.hud.hidden = true; const st = free ? 0 : r >= 1.8 ? 3 : r >= 1.35 ? 2 : r >= 1 ? 1 : 0, win = free || st > 0; V.camTo('prep', 0, 5); hostPose(0, V.port ? 1.1 : 0, -0.4); const H = V.host; H.heal(); H.look = null; H.mood(win ? 'happy' : 'tear', win ? 'open' : 'wavy'); H.act(win ? 'up' : 'cheek', 3); G.snd.play(win ? 'clap' : 'bad'); if (win) { G.snd.play('gift'); H.hop(1.3); confetti(); } G.music.start('soft', 2);
    const v = pick(G.FANS), q = win ? (L.cnt.ask ? MGI18N.t('loyal') : L.maxH >= 4 ? MGI18N.t('hot', { heat: L.maxH.toFixed(1) }) : pick(G.SAY.win)) : pick(G.SAY.lose); const c = card(`<h2>${free ? MGI18N.t('finish') : win ? MGI18N.t('success') : MGI18N.t('almost')}</h2><div class="num" id="rn">+0</div>`); if (!free) { const s = mk('div', 'stars'); for (let i = 0; i < 3; i++) s.append(mk('i')); c.append(s, mk('p', '', MGI18N.t('result.goal', { count: fmt(need) }))); [...s.children].forEach((e, i) => { if (i < st) setTimeout(() => { e.className = 'on'; G.snd.play('ready', { p: 1 + i * 0.2 }); }, 700 + i * 320); }); }
    const m = mk('div', 'm'); m.style.cssText = 'margin:10px auto 0;width:max-content;max-width:100%;text-align:left'; const p = mk('p'); p.style.background = '#8f4a3a'; const sm = mk('small'); sm.textContent = v[1]; p.append(sm, document.createTextNode(q)); m.append(U.av(v[0]), p); c.append(m, mk('p', '', MGI18N.t(lot ? 'stats.lottery' : 'stats', { heat: L.maxH.toFixed(1), combo: L.maxC, lot })));
    const b = mk('div', 'row'), n = L.n, sub = L.sub; let bb = S.best[sub] || 0; if (f > bb && free) S.best[sub] = f; if (free) b.append(btn(MGI18N.t('again'), () => go(n, sub)), btn(MGI18N.t('back'), title, 's')); else if (win) { const neu = n >= S.n; S.stars[n] = Math.max(S.stars[n] || 0, st); S.last = sub; if (neu) S.n = Math.min(7, n + 1); keep(); b.append(btn(n === 6 ? MGI18N.t('finale') : neu ? MGI18N.t('parcel') : MGI18N.t('next'), () => (n === 6 ? ending() : neu ? parcel(n) : prep(n + 1))), btn(MGI18N.t('again'), () => go(n, sub), 's')); } else { keep(); b.append(btn(MGI18N.t('again'), () => go(n, sub)), btn(MGI18N.t('switch'), () => prep(n), 's')); if (G.NIGHTS[n].sub) b.lastChild.remove(); }
    if (host && !free) b.append(btn(host.menuLabel, title, 's menu'));
    scr('', c, b);
    if (!free && n === 0) {
      try { window.GameCabinet?.submit('xiaxia-live', f, { board: 'main' }); } catch {}
    }
    const t0 = performance.now(), el = $('rn'), up = () => { const u = clamp((performance.now() - t0) / 900), e = 1 - Math.pow(1 - u, 3); el.textContent = '+' + Math.round(f * e).toLocaleString('en-US'); if (u < 1 && el.isConnected) requestAnimationFrame(up); }; up();
  }
  const confetti = () => { for (let i = 0; i < 70; i++) G.view.puff.add(rr(-2.6, 2.6), rr(5, 8), rr(-1, 1.5), rr(-0.8, 0.8), rr(-1.4, -0.2), 0, rr(1.8, 3.2), pick([[1, 0.25, 0.3], [1, 0.8, 0.2], [0.3, 0.8, 0.7], [1, 0.6, 0.75]]), rr(0.08, 0.14), 6, 0.9, rr(-4, 4), i * 0.012); };
  // ── 拆包裹：敲三下，三選一
  function parcel(n) {
    mode = 'gift'; const left = G.shuf(Object.keys(G.GIFTS).filter((k) => !has(k))), v = pick(G.FANS); let c = 0; const cd = card(`<h2>${MGI18N.t('parcel.title')}</h2><p>${MGI18N.t('parcel.message', { fan: v[1], note: pick(MGI18N.get('parcel.notes')) })}</p>`), b = mk('button', 'box', `<u>${MGI18N.t('parcel.warning')}</u>`); b.setAttribute('aria-label', MGI18N.t('parcel.tap')); const p = mk('p', '', MGI18N.t('parcel.three')); cd.append(b, p); scr('mid dim', cd);
    b.addEventListener('pointerdown', () => { G.snd.unlock(); c++; b.className = 'box'; void b.offsetWidth; b.className = 'box hit'; G.snd.play(c < 3 ? 'thud' : 'rip'); if (c === 3) setTimeout(() => { G.snd.play('gift'); confetti(); const cc = card(`<h2>${MGI18N.t('parcel.choose')}</h2>`, 'w'), g = mk('div', 'gifts'); for (const k of left.slice(0, 3)) { const q = G.GIFTS[k], e = mk('button', 'gift'); const d = mk('span'); d.textContent = q.name; const s = mk('small'); s.textContent = q.fx; e.append(U.icon('gift_' + k), d, s); e.addEventListener('click', () => { G.snd.play('big'); S.gifts.push(k); keep(); prep(Math.min(6, S.n)); }); g.append(e); } cc.append(g); if (!left.length) { prep(Math.min(6, S.n)); return; } scr('mid dim', cc); }, 260); });
  }
  function ending() { mode = 'end'; S.done = true; keep(); const V = G.view, H = V.host; V.set('candy', 6, S.gifts); V.camTo('prep', 1); hostPose(0, 0, -0.4); H.mood('star', 'big'); H.act('up', 5); H.hop(1.5); confetti(); G.snd.play('wow'); G.snd.play('clap'); const s = S.stars.reduce((a, b) => a + (b || 0), 0); const c = card(`<h2>${MGI18N.t('ending.title')}</h2><p>${MGI18N.t('ending.first')}</p><p>${MGI18N.t('ending.grandma')}</p><p>${MGI18N.t('ending.stars', { count: s })}</p>`); scr('', c, mk('div', 'row')); E.scr.lastChild.append(btn(MGI18N.t('reset'), () => { S.n = 0; S.done = false; S.gifts = []; S.last = null; keep(); title(); }), btn(MGI18N.t('back'), title, 's')); fw = 14; }
  let fw = 0;
  function settings(back) { const c = card(`<h2>${MGI18N.t('settings')}</h2>`), row = (t, k, f) => { const d = mk('div', 'set'), b = mk('button', S[k] ? 'on' : ''); b.textContent = S[k] ? MGI18N.t('on') : MGI18N.t('off'); d.append(mk('span', '', t), b); b.addEventListener('click', () => { S[k] = !S[k]; b.className = S[k] ? 'on' : ''; b.textContent = S[k] ? MGI18N.t('on') : MGI18N.t('off'); f && f(S[k]); keep(); G.snd.unlock(); G.snd.play('ui'); }); return d; }; c.append(row(MGI18N.t('sound'), 'sound', (v) => G.snd.mute('sound', v)), row(MGI18N.t('music'), 'music', (v) => G.snd.mute('music', v)), row(MGI18N.t('calm'), 'calm', (v) => document.body.classList.toggle('calm', v))); scr('mid dim', c, btn(MGI18N.t('done'), back)); }
  function pause() { if (mode !== 'live' && mode !== 'count') return; const m = mode; mode = 'pause'; if (P.on) { P.on = false; const cur = live.ev || live.s; cur.up(P, 1); } G.snd.hush(1); const c = card(`<h2>${MGI18N.t('rest')}</h2><p>${MGI18N.t('wait')}</p>`), r = mk('div', 'row'); const back = () => { scr(); mode = m; G.snd.hush(0); }; r.append(btn(MGI18N.t('resume'), back), btn(MGI18N.t('settings'), () => { G.snd.hush(0); settings(() => { mode = m; pause(); }); }, 's'), btn(MGI18N.t('finish'), () => { G.snd.hush(0); const f = free; live.end(); live = null; G.snd.loop('rain', 0); free = f; title(); }, 's')); scr('mid dim', c, r); }
  $('pause').addEventListener('click', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); G.snd.hush(1); } else if (mode !== 'pause') G.snd.hush(0); });

  // ── 手指
  const cv = $('gl'), cur = () => live && mode === 'live' && (live.ev || live.s); let pid = null;
  cv.addEventListener('pointerdown', (e) => { G.snd.unlock(); if (pid !== null && P.on) { if (!e.isPrimary) return; up({ pointerId: pid }); } pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (_) {} P.on = true; P.x = e.clientX; P.y = e.clientY; P.t = e.timeStamp; const c = cur(); if (c) c.down(P); });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId !== pid || !P.on) return; const c = cur(), L = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const q of L.length ? L : [e]) { P.x = q.clientX; P.y = q.clientY; if (c) c.move(P); } });
  const up = (e) => { if (e.pointerId !== pid) return; pid = null; if (!P.on) return; P.on = false; const c = cur(); if (c) c.up(P); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); for (const k of ['contextmenu', 'gesturestart', 'touchmove']) document.addEventListener(k, (e) => { if (k !== 'touchmove' || e.target === cv) e.preventDefault(); }, { passive: false });

  // ── 時鐘
  let last = 0, sum = 0, cnt = 0, slow = 0; const step = (dt) => {
    const V = G.view; if (mode === 'pause' || mode === 'load') return; G.U.uTime.value += dt; let d = dt; if (mode === 'count') { tm += dt; live.s.step(dt * 0.6, { on: false, x: 0, y: 0 }); if (tm > 1.15) { mode = 'live'; live.idle = 9; if (P.on) live.s.down(P); } } else if (mode === 'live') { d = live.step(dt); live.hud(); if (live.over) { result(); d = dt; } } V.host.step(d); if (fw > 0) { fw -= dt; if (Math.random() < dt * 2.2) { const x = rr(-2, 2), y = rr(5, 7.2), c = pick([[1, 0.5, 0.3], [1, 0.85, 0.4], [0.5, 0.9, 1], [1, 0.5, 0.8]]); for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283, v = rr(3, 4); V.glow.add(x, y, -3.5, Math.cos(a) * v, Math.sin(a) * v, 0, rr(0.8, 1.3), c, 0.16, 0, 1.5); } G.snd.play('boom'); } }
  };
  G.step = step;
  const loop = (now) => { requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (document.hidden) return; if (!G.hold) { step(dt); G.music.tick(); G.view.frame(dt); } if (mode === 'live' && !G.hold) { sum += dt; if (++cnt >= 50) { const a = sum / cnt; sum = cnt = 0; slow = a > 0.0235 ? slow + 1 : 0; if (slow >= 2 && G.view.tier < 3) { slow = 0; G.view.quality(G.view.tier + 1); if(!marathon)S.tier = G.view.tier; } } } };
  // 分段載入時背景尚未建立。載入完成後會用當下的尺寸做第一次排版。
  addEventListener('resize', () => G.ready && G.view.resize(innerWidth, innerHeight));
  async function bootLive() {
    try { await Promise.race([document.fonts.load('40px XiaXia', '呷'), new Promise((r) => setTimeout(r, 2500))]); } catch (e) {} const V = (G.view = new G.View(cv, G.opt)); const bar = (v) => { E.lb.style.transform = `scaleX(${v})`; return new Promise((r) => setTimeout(r, 0)); }; for (const v of V.load()) await bar(v);
    for (const k in G.ING) U.icons[k] = V.icon(G.mdl.food(k), 0.66); for (const k in G.GIFTS) U.icons['gift_' + k] = V.icon(new T.Mesh(G.giftModel(k).build(), G.M.soft), 0.78, 0.4, 0.55); await bar(0.85); { const g = new T.Group(); ['berry', 'kumquat', 'tomato'].forEach((k, i) => { const m = G.mdl.food(k); m.position.y = i * 0.86; g.add(m); }); const s = G.mdl.stick(); s.scale.y = 0.72; s.position.y = 0.9; g.add(s); g.rotation.z = -0.5; U.icons.sub_candy = V.icon(g, 1.75, 0, 0.75); const c = G.mdl.cup(); c.fill([{ co: new T.Color('#9a4a1a'), y0: 0, y1: 1.4, soft: 2 }, { co: new T.Color('#fff0dc'), y0: 1.4, y1: 2.6, soft: 2 }], 2.6, 0, '#fff', 0); const t = new T.Group(); t.add(c); const w = G.mdl.straw(); w.scale.setScalar(0.75); w.position.set(0.1, 1.2, 0); w.rotation.z = -0.15; t.add(w); U.icons.sub_tea = V.icon(t, 2.6, 0, 2.3); const z = new T.Group(), r = G.mdl.racket(); r.rotation.z = -0.5; z.add(r); const q = G.mdl.mos(); q.position.set(0.4, 0.8, 0.9); q.scale.setScalar(1.5); z.add(q); U.icons.sub_zap = V.icon(z, 1.8, 0, 0.3); U.icons.sub_lion = V.icon(new T.Mesh(G.mdl.lion(), G.M.soft), 2.4, 0.35, 2.1); }
    E.face.getContext('2d').drawImage(U.av('host', 72), 0, 0); await bar(1); V.resize(innerWidth, innerHeight); V.r.compile(V.scene, V.cam); E.load.remove(); title(); requestAnimationFrame(loop); G.ready = 1;
  }
  if (document.readyState === 'complete') bootLive();
  else addEventListener('load', bootLive, { once: true });
  G.api = { on: () => mode, live: () => live, go, prep, title, result, parcel, ending, free: (v) => (free = v), marathon:()=>marathon, P, save: S, has };
})();
