// 開場、手指、提示、暫停和結算。把規則、畫面、字和聲音接在一起。
(function bootBanquet() {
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
  const zhContentReady=()=>window.MGI18N?.contentVersions?.['banquet-turf.zh-Hant']==='venue-1';
  const enContentReady=()=>window.MGI18N?.lang!=='en'||MGI18N.contentVersions?.['banquet-turf.en']==='venue-1';
  if (!globalThis.MGI18N?.has('banquet-turf') || MGI18N.boardLabels !== 'banquet-turf' || !zhContentReady() || !enContentReady() || !MGI18N.has('score')) {
    window.venuePending=true;
    if (document.readyState !== 'complete') {
      window.addEventListener('load', bootBanquet, { once: true });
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
      if (!window.MGI18N?.has('banquet-turf') || MGI18N.boardLabels !== 'banquet-turf' || !zhContentReady()) await load('lang/zh-Hant.js?v=20261228v');
      if(!enContentReady())await load('lang/en.js?v=20261228v');
    })().then(() => {
      if (!globalThis.MGI18N?.has('banquet-turf') || MGI18N.boardLabels !== 'banquet-turf' || !zhContentReady() || !enContentReady() || !MGI18N.has('score')) return mgLoadFailed();
      bootBanquet();
    }, mgLoadFailed);
    return;
  }
  const G = globalThis.G, C = G.CFG, $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = Math.random, STEP = 1 / 60;
  if(!G.Sim.layoutTrials||!G.View.layoutTrials||!G.Hud.layoutTrials)return mgLoadFailed();
  window.venuePending=false;
  G.layoutMain=true;
  const store = { get(k, d) { try { const v = localStorage.getItem('bt-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('bt-' + k, JSON.stringify(v)); } catch (e) {} } };
  const mq = (q) => { try { return matchMedia(q).matches; } catch (e) { return false; } };
  const o = (G.opt = { trialEnabled:true, trialClears:store.get('arena-trials',0), challenge:null, venue: clamp(store.get('venue', 0) | 0, 0, 3), level: store.get('level', 'normal'), sound: store.get('sound', true), calm: store.get('calm', mq('(prefers-reduced-motion: reduce)')), q: store.get('q', -1), best: store.get('best', {}) || {}, taught: store.get('taught', false), over: false, wait: false, tut: null, stick: null }); if (!G.LEVELS[o.level]) o.level = 'normal';
  const touch = mq('(pointer: coarse)'), mem = navigator.deviceMemory || 4; o.tier = o.q >= 0 ? o.q : touch ? (mem >= 6 ? 1 : 2) : 0;
  const cv = $('hud'), live = $('live'); let view, hud, au, sim, state = 'load', last = 0, acc = 0, ts = 1, slow = 0, t = 0, pt = 0, stats = null, res = null, best0 = 0, sayT = 5, said = 0, sec = 99, ptr = null, keys = new Set(), pace = { n: 0, sum: 0, skip: 60 }, bakeG = null, tickPop = 0, used = {}, stuckT = 0;
  const tell = (s) => { live.textContent = s; }, buzz = (p) => { if (!o.calm && touch) try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }, one = (L, k) => { used[k] = used[k] == null ? (rnd() * L.length) | 0 : used[k] + 1; return L[used[k] % L.length]; };

  // ── 開一場
  function attract() { o.challenge=null;state = 'title'; o.over = o.wait = false; o.tut = null; sim = new G.Sim(o.venue, 'normal', (rnd() * 1e6) | 0, { auto: { bite: 1, care: 1.2, react: 0.12, greed: 1 }, time: 110 }); while (sim.t < 24) sim.step(STEP); sim.ev = []; view.setSim(sim); view.mode = 'title'; view.calm = o.calm; hud.t = 0; hud.toast = []; hud.fly = []; hud.bub = []; acc = 0; ts = 1; slow = 0; pace.skip = 40; tell(MGI18N.t('announce.title')); }
  let lastTrial=-1;
  function newChallenge() {
    const list=[0,1,2,3].filter(i=>i!==lastTrial),venue=list[(rnd()*list.length)|0],v=G.VENUES[venue],shape=(rnd()*3)|0;
    lastTrial=venue;
    const layout=shape===0?{hx:v.hx-3,hz:v.hz-2,r:Math.min(v.r,v.hx-5)}:shape===1?{hx:v.hx+2,hz:v.hz-1,r:v.r}:{hx:v.hx,hz:v.hz,r:Math.min(v.r+3,v.hx-2,v.hz-2)};
    const kind=['tables','big','rank'][(rnd()*3)|0],time=Math.min(v.time,[65,75,90][shape]);
    start({venue,layout,kind,time,goal:kind==='rank'?2:kind==='big'?6+(shape===1?2:0):0,seed:(rnd()*1e6)|0});
  }
  function challengeValue(c) {return c.kind==='tables'?sim.tables[1]:c.kind==='big'?stats.big:sim.rank().indexOf(sim.me)+1;}
  function start(challenge=null) {
    o.challenge=challenge;
    const learn = !challenge&&o.venue === 0 && !o.taught;
    sim = challenge ? new G.Sim(challenge.venue,o.level,challenge.seed,{layout:challenge.layout,time:challenge.time}) : new G.Sim(o.venue, o.level, (rnd() * 1e6) | 0, learn ? { tutorial: true, free: true, shy: true } : {});
    if(challenge&&challenge.kind==='tables')challenge.goal=Math.max(4,Math.ceil(sim.slots.length*.14)); view.setSim(sim); view.mode = 'play'; view.k = 0; view.wide = 13; view.calm = o.calm; state = 'play'; o.over = false; o.wait = true; o.tut = learn ? { k: 'go', t: 0, hand: true } : null; stats = { big: 0 }; res = null; ptr = null; o.stick = null; acc = 0; ts = 1; slow = 0; sayT = 3; sec = 99; hud.toast = []; hud.fly = []; hud.bub = []; hud.rows = []; hud.num = hud.numV = 0; hud.edge = 0; pace.skip = 40; tell(learn ? G.TUT.go.join('，') : MGI18N.t('announce.start'));
  }
  const pause = (on) => { if (on && state === 'play') { state = 'pause'; pt = 0; drop(); tell(MGI18N.t('announce.pause')); } else if (!on && state === 'pause') { state = 'play'; last = 0; } };
  function finish() { const R = sim.rank(), id = sim.v.id + o.level, b = o.best[id], n = sim.tables[1], rank = sim.done.rank, fresh = !b || rank < b.rank || (rank === b.rank && n > b.n); res = { rank, n, full: sim.done.full, rows: R.map((r) => ({ name: r.F.name, n: sim.tables[r.id], c: r.F.c, me: !r.j })), big: stats.big, kills: sim.me.kills, falls: sim.me.falls, fresh: !o.challenge && fresh && !!b };
    if(o.challenge){
      const c=o.challenge,value=challengeValue(c),win=c.kind==='rank'?value<=c.goal:value>=c.goal;
      if(win){o.trialClears++;store.set('arena-trials',o.trialClears);}
      res.challenge={...c,win,value};
      res.board=MGI18N.t(win?'trial.success':'trial.failed')+' · '+MGI18N.t('trial.'+c.kind,{value,goal:c.goal});
      tell(res.board);return;
    }
    if (fresh) { o.best[id] = { rank, n }; store.set('best', o.best); }
    // 教學提示和不限時狀態會在局中清除，送榜只看開局時的規則。
    const cells = sim.n[1];
    const reason = sim.o.tutorial ? MGI18N.t('board.practice') :
      o.venue !== 0 || o.level !== 'normal' ? MGI18N.t('board.rule') :
      cells >= 0 && cells <= 7488 ? '' : MGI18N.t('board.range');
    res.board = MGI18N.t('board.value', { count: cells }) + (reason ? '  ' + reason : '');
    if (!reason) try { window.GameCabinet?.submit('banquet-turf', cells, { board: 'best' }); } catch {}
    tell(MGI18N.t('announce.result', { rank, n }));
  }

  // ── 手指：按下去的地方就是搖桿中心，往哪拖就往哪跑；放開會一直往前
  function drop() { ptr = null; o.stick = null; }
  function act(id) {
    au.play('click', 0.6); const [k, v] = id.split(':');
    if (k === 'v') { o.venue = +v; store.set('venue', o.venue); attract(); hud.t = 1; } else if (k === 'l') { o.level = v; store.set('level', v); } else if(k==='trial'){newChallenge();au.play('gong',.5);} else if (k === 'go' || k === 'again') { start(k==='again'?o.challenge:null); au.play('gong', 0.5); au.play('cheer', 0.5); } else if (k === 'home') attract(); else if (k === 'pause') pause(true); else if (k === 'resume') pause(false);
    else if (k === 'snd') { o.sound = !o.sound; store.set('sound', o.sound); au.mute(o.sound); } else if (k === 'calm') { o.calm = !o.calm; view.calm = o.calm; store.set('calm', o.calm); } else if (k === 'q') { o.q = +v; store.set('q', o.q); o.tier = o.q >= 0 ? o.q : touch ? (mem >= 6 ? 1 : 2) : 0; view.quality(o.tier); pace = { n: 0, sum: 0, skip: 40 }; }
  }
  const go = () => { if (o.wait) { o.wait = false; hud.say(one(G.SAY.start, 'st'), o.tut ? '' : MGI18N.t('rules'), '#fff3c4', G.RED, 1.4); } };
  // 手指有很多種用法：拖、甩一下就放、點一下、按著不動。每一種都要會跑，不能只認「拖」
  const pt2 = (e) => { let r = null; try { r = cv.getBoundingClientRect(); } catch (x) {} return r && r.width > 1 && r.height > 1 ? { x: ((e.clientX - r.left) * hud.w) / r.width, y: ((e.clientY - r.top) * hud.h) / r.height } : { x: e.clientX, y: e.clientY }; };
  const toward = (x, y) => { if (state !== 'play' || o.over || !sim) return; const p = view.project(view.me.x, 0.8, view.me.z), dx = x - p.x, dy = y - p.y; if (Math.hypot(dx, dy) < 26 * hud.u) return; sim.me.want = Math.atan2(dy, dx); go(); };
  addEventListener('pointerdown', (e) => { if (e.target.closest?.('[data-game]')) return; if (e.pointerType === 'mouse' && e.button) return; au && au.unlock(); if (state === 'load' || state === 'dead') return; const q = pt2(e), id = hud.hit(q.x, q.y, 0); if (id) { hud.press = id; hud.pid = e.pointerId; return; } if (state === 'play' && !o.over && (!ptr || e.isPrimary !== false)) { ptr = { id: e.pointerId, ox: q.x, oy: q.y, x: q.x, y: q.y, t: performance.now(), far: false }; o.stick = ptr; try { cv.setPointerCapture(e.pointerId); } catch (x) {} } });
  addEventListener('pointermove', (e) => { if (!hud) return; const q = pt2(e); if (hud.press && e.pointerId === hud.pid && hud.hit(q.x, q.y, 14 * hud.u, hud.press) !== hud.press) hud.press = null; if (!ptr || e.pointerId !== ptr.id) return; ptr.x = q.x; ptr.y = q.y; const dx = ptr.x - ptr.ox, dy = ptr.y - ptr.oy, d = Math.hypot(dx, dy), m = 62 * hud.u; if (d > 7) { ptr.far = true; sim.me.want = Math.atan2(dy, dx); go(); } if (d > m) { ptr.ox += (dx / d) * (d - m); ptr.oy += (dy / d) * (d - m); } });
  const up = (e) => { if (hud && hud.press && e.pointerId === hud.pid) { const q = pt2(e), id = hud.press; hud.press = null; if (e.type === 'pointerup' && hud.hit(q.x, q.y, 14 * hud.u, id) === id) { au.unlock(); act(id); } } if (ptr && e.pointerId === ptr.id) { if (e.type === 'pointerup' && !ptr.far) toward(ptr.x, ptr.y); drop(); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const holdStill = () => { if (ptr && !ptr.far && performance.now() - ptr.t > 260) { ptr.far = true; toward(ptr.x, ptr.y); } };
  const DIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  addEventListener('keydown', (e) => { const k = e.code; if (state === 'load') return; if (DIR[k]) { e.preventDefault(); if (state === 'title' && !e.repeat) { const d = DIR[k], v = o.venue; if (d[0]) act('v:' + (v ^ 1)); else act('v:' + (v ^ 2)); return; } keys.add(k); steerKeys(); return; } if (e.repeat) return; if (k === 'Escape' || k === 'KeyP') { if (state === 'play' && !o.over) pause(true); else if (state === 'pause') pause(false); } else if (k === 'Enter' || k === 'Space') { e.preventDefault(); au.unlock(); if (state === 'title') act('go'); else if (state === 'pause') act('resume'); else if (state === 'result' && t > 0.8) act('again'); } });
  addEventListener('keyup', (e) => { keys.delete(e.code); steerKeys(); }); addEventListener('blur', () => { keys.clear(); drop(); });
  function steerKeys() { if (state !== 'play' || o.over) return; let x = 0, y = 0; for (const k of keys) { x += DIR[k][0]; y += DIR[k][1]; } if (x || y) { sim.me.want = Math.atan2(y, x); go(); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); au && au.pause(true); } else { last = 0; au && au.pause(false); } });
  addEventListener('contextmenu', (e) => e.preventDefault && e.preventDefault());
  const size = () => { const w = innerWidth, h = innerHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, 2); hud.layout(w, h, d); view.resize(w, h); }; addEventListener('resize', () => { if (view) size(); });

  // ── 發生了什麼事
  const pan = (x) => clamp((x - view.cx) / 13, -0.85, 0.85), vol = (x, z) => clamp(1.15 - view.far(x, z) / 26, 0, 1), HUE = { truck: '#ff8ad8', water: '#7fd4ff', ice: '#d8f6ff', bus: '#ffcf3a' };
  function on(e) {
    view.on(e); const me = sim.me, P = state === 'play'; if (!P) return; const x = e.x != null ? e.x : e.r ? e.r.x : 0, z = e.z != null ? e.z : e.r ? e.r.z : 0, v = vol(x, z), p = pan(x);
    if (e.type === 'close') {
      const m = e.r === me; if (m) { const n = Math.min(10, e.gain); for (let i = 0; i < n; i++) { const at = au.later(0.03 + i * 0.045 + rnd() * 0.02); au.play('table', 0.5, { at, rate: 0.85 + i * 0.05, pan: rnd() - 0.5 }); if (i % 2 === 0) au.play('dish', 0.42, { at, rate: 0.9 + rnd() * 0.3, pan: rnd() - 0.5 }); } if (e.gain > 0) { stats.big = Math.max(stats.big, e.gain); hud.pop(MGI18N.t('gain', { gain: e.gain }), me.x, me.z, e.gain > 11 ? 38 : 29, '#ffd45e', '#7a1016'); } if (e.gain >= 7) { au.play('cheer', clamp(e.gain / 22, 0.35, 0.9)); buzz(18); } if (e.hot) { hud.say(one(G.HOT, 'hot'), MGI18N.t('closeCall'), '#fff', '#e2622c'); au.play('ding', 0.6); } else if (e.gain >= 6) hud.say(G.LOOP[e.gain < 11 ? 0 : e.gain < 18 ? 1 : e.gain < 30 ? 2 : 3], '', '#fff3c4', G.RED, 1.1); lesson('close', e); }
      else if (v > 0.2 && e.gain > 3) { au.play('table', 0.3 * v, { pan: p }); au.play('dish', 0.25 * v, { pan: p }); if (rnd() < 0.5) talk(e.r); }
    } else if (e.type === 'boom') {
      const m = e.r === me, k = e.by === me && !m; au.play('boom', m || k ? 1 : 0.75 * v, { pan: m ? 0 : p, rate: 0.94 + rnd() * 0.12 }); if (v > 0.3 || m) for (let i = 0; i < 5; i++) au.play('dish', 0.3 * v, { at: au.later(0.08 + i * 0.07), rate: 0.7 + rnd() * 0.5, pan: p });
      if (m) { slow = 0.42; ts = 0.32; buzz([60, 40, 120]); const w = e.by && e.by !== me ? e.by.F.name : ''; hud.say(w ? MGI18N.t('blownUp', { w }) : MGI18N.t('self'), e.lost ? MGI18N.t(w && e.gain ? 'loss.stolen' : 'loss.gone', { lost: e.lost }) : MGI18N.t('return'), '#fff', '#4a1a1a', 2.3); au.play('down', 0.5, { at: au.later(0.25) }); hud.talk(me, one(G.OUCH.chef, 'oc')); tell(w ? MGI18N.t('announce.blownUp', { w, lost: e.lost }) : MGI18N.t('announce.self', { lost: e.lost })); }
      else if (k) { slow = 0.2; ts = 0.22; buzz(45); hud.say(one(G.KILL, 'kl'), MGI18N.t(e.gain ? 'kill.steal' : 'kill.clear', { name: e.r.F.name, gain: e.gain }), '#ffd45e', '#a01010', 1.7); au.play('cheer', 0.75); tell(MGI18N.t('announce.kill', { name: e.r.F.name })); lesson('kill'); }
      if (!m && v > 0.15) { hud.talk(e.r, one(G.OUCH[e.r.F.id], 'o' + e.r.F.id)); if (e.r.F.id === 'goose') au.play('quack', 0.8 * v, { pan: p, rate: 1.15 }); }
    } else if (e.type === 'light') { if (e.r === me) { au.play('pop', 0.9); au.play('bump', 0.4, { rate: 1.5 }); buzz(35); lesson('fire'); tell(MGI18N.t('announce.danger')); } else if (e.by === me && !e.chain) { au.play('pop', 0.9, { pan: p }); hud.pop(MGI18N.t('lit'), x, z, 25, '#ffd45e', '#a01010', 0.9); } }
    else if (e.type === 'damp') { if (e.by === me || e.r === me) { au.play('splash', 0.5, { gap: 0.4 }); hud.pop(e.r === me ? MGI18N.t('soaked') : MGI18N.t('wet'), x, z, 20, '#c8f2ff', '#12506e', 0.9); } } else if (e.type === 'fizz') { if (e.r === me) hud.pop(MGI18N.t('fizz'), x, z, 22, '#c8f2ff', '#12506e'); au.play('splash', 0.4 * v, { gap: 0.3 }); }
    else if (e.type === 'bump') { if (e.a === me || e.b === me) { au.play('bump', 0.8, { gap: 0.2 }); buzz(12); } const q = e.a.F.id === 'goose' ? e.a : e.b.F.id === 'goose' ? e.b : null; if (q && v > 0.3) au.play('quack', 0.6 * v, { pan: p, gap: 0.5 }); }
    else if (e.type === 'item') { if (v > 0.1) au.play('ding', 0.25, { pan: p }); }
    else if (e.type === 'take') { const k = e.e.k, m = e.r === me; au.play({ truck: 'party', water: 'splash', ice: 'freeze', bus: 'horn' }[k], m ? 0.8 : 0.4); if (m) { hud.say(G.ITEM_NAME[k], G.ITEM_SAY[k], HUE[k], '#3a1420', 2); tell(MGI18N.t('item', { item: G.ITEM_NAME[k], effect: G.ITEM_SAY[k] })); } else if (k === 'ice') hud.say(MGI18N.t('ice', { name: e.r.F.name }), MGI18N.t('frozen.tip'), HUE.ice, '#24506a', 1.8); else if (k !== 'bus') hud.pop(MGI18N.t('take', { name: e.r.F.name, item: G.ITEM_NAME[k] }), e.e.x, e.e.z, 17, '#fff', null, 1.4); else hud.pop(MGI18N.t('bus'), e.e.x, e.e.z, 17, '#fff', null, 1.4); }
    else if (e.type === 'rain') { hud.say(e.on ? MGI18N.t('rain.start') : MGI18N.t('rain.stop'), e.on ? MGI18N.t('rain.tip') : MGI18N.t('rain.warning'), e.on ? '#c8f2ff' : '#ffe9a8', '#24506a', 2); if (e.on) au.play('splash', 0.7); tell(e.on ? MGI18N.t('announce.rain') : MGI18N.t('rain.stop')); }
    else if (e.type === 'back') { if (e.r === me) { au.play('whoosh', 0.6); ts = 1; } }
    else if (e.type === 'leave') { if (e.r === me) { au.play('whoosh', 0.3, { gap: 0.5 }); lesson('leave'); } }
    else if (e.type === 'end') { o.over = true; drop(); slow = 0; ts = 1; t = 0; o.tut = null; hud.fly = []; hud.bub = []; au.play('gong', 1); au.play('cheer', 0.9, { at: au.later(0.35) }); hud.say(e.full ? MGI18N.t('allFull') : MGI18N.t('time'), '', '#fff3c4', G.RED, 2.6); }
  }
  function talk(r) { const L = G.SAY[r.F.id]; if (!L || r.out > 0 || hud.bub.length > 1) return; hud.talk(r, one(L, 's' + r.F.id)); if (r.F.id === 'goose') au.play('quack', 0.4 * vol(r.x, r.z), { pan: pan(r.x) }); }

  // ── 第一場邊玩邊教。前兩步時間不走，圈到第一塊才開始倒數
  function set(k, hand) { o.tut = k ? { k, t: 0, hand } : null; if (k) tell(G.TUT[k].join('，')); }
  function lesson(ev, e) { const q = o.tut; if (!q) return; if (ev === 'leave' && q.k === 'go') q.left = true; if (ev === 'close') { if (q.k === 'go' || q.k === 'loop') { if (e.gain >= 2) { set('good'); sim.o.free = false; sim.shy = false; sim.left = sim.v.time; o.taught = true; store.set('taught', true); } else set('loop'); } else if (q.k === 'mine' && q.t > 1) set(null); } if (ev === 'kill' && (q.k === 'foe' || q.k === 'good')) set('mine'); if (ev === 'fire' && (q.k === 'foe' || q.k === 'good')) set('mine'); }
  function teach(dt) { const q = o.tut; if (!q) return; q.t += dt; if (q.k === 'go' && !o.wait) q.hand = false; if (q.k === 'go' && sim.me.len > 5) set('loop'); if (q.k === 'good' && q.t > 3.4) set('foe'); if (q.k === 'foe' && q.t > 9) set('mine'); if (q.k === 'mine' && q.t > 6) set(null); }
  // 教學時地上的虛線：照著繞就會圈到一塊
  function ghost() { const q = o.tut; if (!q || (q.k !== 'go' && q.k !== 'loop')) return; if (!q.c && !G.ghost) { const m = sim.me, a = m.a; G.ghost = { x: m.x + Math.cos(a) * 6.2, z: m.z + Math.sin(a) * 6.2, r: 5, a: a + Math.PI, s: sim }; } const c = G.ghost; if (!c || c.s !== sim) { G.ghost = null; return; } const g = hud.x, u = hud.u; for (let i = 0; i < 26; i++) { const a = c.a + (i / 26) * Math.PI * 2, p = view.project(c.x + Math.cos(a) * c.r, 0.1, c.z + Math.sin(a) * c.r), k = ((hud.t * 9 - i) % 26 + 26) % 26, s = k < 5 ? 1.6 - k * 0.12 : 1; g.beginPath(); g.arc(p.x, p.y, 4.4 * u * s, 0, 7); g.fillStyle = k < 5 ? '#ff3b2f' : '#fff'; g.strokeStyle = 'rgba(60,5,8,.75)'; g.lineWidth = 2 * u; g.stroke(); g.fill(); } }

  view = null; const portal = $('portal');
  function frame(now) {
    requestAnimationFrame(frame); let dt = last ? (now - last) / 1000 : STEP; last = now; const raw = dt; dt = clamp(dt, 0.001, 0.05); if (!hud) return; hud.begin(dt); if (state === 'load') { hud.load(G.ready || 0); return; }
    if (bakeG) { const e = performance.now(); let r; do r = bakeG.next(); while (!r.done && performance.now() - e < 5); if (r.done) { bakeG = null; au.load(); } }
    t += dt; let al = 1;
    if (state === 'play') holdStill();
    if (state === 'title' || state === 'play' || state === 'result') {
      if (slow > 0) { slow -= dt; if (slow <= 0) ts = 1; } const sdt = dt * ts, hold = state === 'play' && o.wait;
      if (!hold) { acc += sdt; let n = 0; while (acc >= STEP && n++ < 5) { acc -= STEP; sim.step(STEP); const E = sim.ev; sim.ev = []; for (const e of E) on(e); } if (n > 5) acc = 0; al = acc / STEP; }
      view.update(sdt, al); tickPop -= dt;
      if (state === 'title') { if (sim.done && sim.left <= 0) { attract(); hud.t = 2; } }
      else if (state === 'play') { if (!o.over) { teach(dt); sayT -= dt; if (sayT <= 0) { sayT = 3.5 + rnd() * 3; const L = sim.run.filter((r) => r.j && r.out <= 0 && view.far(r.x, r.z) < 13); if (L.length) talk(L[(rnd() * L.length) | 0]); } const s = Math.ceil(sim.left); if (s !== sec && !sim.o.free) { if (s === 30 && sec === 31) { hud.say(MGI18N.t('thirty'), '', '#fff3c4', G.RED, 1.2); au.play('gong', 0.5); } if (s <= 10 && s > 0) au.play('wood', 0.9, { rate: s <= 3 ? 1.5 : 1 }); sec = s; } } else if (t > 3) { finish(); state = 'result'; t = 0; au.play(res.rank === 1 ? 'cheer' : 'ding', 0.8); } }
      view.render();
    } else if (state === 'pause') { pt += dt; if (hud.stale) { view.render(); hud.stale = false; } }
    // 放在遊戲清單裡時，首頁左上角有「回電動間」；其他時候收起來，免得擋到手指
    if (portal && portal.hidden === (state === 'title')) portal.hidden = state !== 'title';
    // 畫字
    if (state === 'title') hud.title(o); else if (state === 'play' || state === 'pause') { ghost(); if(o.challenge)o.challengeValue=challengeValue(o.challenge);hud.play(sim, view, o); if (state === 'pause') hud.pause(o, pt); } else if (state === 'result') hud.result(res, t, o);
    if (state === 'result' && res.rank === 1 && t < 6 && (stuckT -= dt) <= 0) { stuckT = 0.4; view.fx.firework && view.fx.firework((rnd() - 0.5) * sim.v.hx * 1.5, 8 + rnd() * 5, (rnd() - 0.6) * sim.v.hz, [[1, 0.4, 0.3], [1, 0.8, 0.3], [0.5, 0.8, 1], [1, 0.5, 0.9]][(rnd() * 4) | 0]); au.play('pop', 0.35, { pan: rnd() - 0.5, rate: 0.7 }); }
    const f = sim.me.fire, near = state === 'play' ? sim.run.reduce((m, r) => (r.fire ? Math.max(m, r === sim.me ? 1 : 0.5 * vol(r.x, r.z)) : m), 0) : 0; au.update({ music: state === 'title' ? 'title' : state === 'result' ? (res.rank === 1 ? 'win' : 'title') : state === 'pause' || o.over ? 'none' : sim.left < 20 && !sim.o.free ? 'final' : 'play', drive: clamp(1 - sim.left / sim.v.time, 0, 1), fuse: near, muffle: sim.me.out > 0 && state === 'play' });
    // 太慢就自動降一級畫質
    if (state !== 'pause') { if (pace.skip > 0) pace.skip--; else if (raw < 0.25) { pace.sum += raw; if (++pace.n >= 80) { const a = (pace.sum / pace.n) * 1000; if (a > 23 && o.q < 0 && o.tier < 3) { o.tier++; view.quality(o.tier); pace.skip = 40; } pace.n = pace.sum = 0; } } }
    G.dbg = { state, sim, view, hud, o, au, res, ts };
  }
  async function boot() {
    for (let i = 0; i < 100 && !(innerWidth > 1 && innerHeight > 1); i++) await new Promise((r) => setTimeout(r, 50)); const w = innerWidth, h = innerHeight; hud = new G.Hud(cv); hud.layout(w, h, Math.min(devicePixelRatio || 1, 2)); try { await Promise.race([document.fonts.load('900 30px Table', G.TITLE), new Promise((r) => setTimeout(r, 3500))]); } catch (e) {} hud.sp.clear(); requestAnimationFrame(frame); const nap = () => new Promise((r) => setTimeout(r, 30));
    try { G.ready = 0.2; await nap(); view = new G.View($('view')); au = new G.Audio(); au.on = o.sound; view.onpop = (p, r) => { if (tickPop > 0) return; tickPop = 0.028; const v = vol(p.x, p.z); if (state === 'play' && v > 0.05) au.play('pop', (r === sim.me ? 0.75 : 0.5) * v, { pan: pan(p.x), rate: 0.85 + rnd() * 0.4 }); }; G.ready = 0.5; await nap(); view.quality(o.tier); view.resize(w, h); G.ready = 0.7; await nap(); view.build(o.venue); G.ready = 0.9; await nap(); bakeG = au.bake(); attract(); size(); view.warm(); }
    catch (e) { console.error(e); state = 'dead'; $('fail').hidden = false; }
  }
  if (typeof THREE === 'undefined') $('fail').hidden = false; else boot();
})();
