// 開場、手指、對話、聲音、暫停和釣蝦單。把規則、畫面和聲音接在一起。
(function start() {
  if (globalThis.mgLoadBlocked) return;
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
  if (!globalThis.MGI18N?.has('dragon-king-shrimp') || !MGI18N.has('score')) {
    window.practicePending=true;
    window.gameReady = (window.gameReady || import('./legacy.js').catch(mgLoadFailed)).then(start);
    return;
  }
  if (MGI18N.boardLabels !== 'dragon-king-shrimp' || MGI18N.contentVersions?.['dragon-king-shrimp.zh-Hant'] !== 'practice-1') {
    window.practicePending=true;
    import('../lang/zh-Hant.js?v=20261228u').then(() => {
      if (MGI18N.boardLabels !== 'dragon-king-shrimp' || MGI18N.contentVersions?.['dragon-king-shrimp.zh-Hant'] !== 'practice-1') return mgLoadFailed();
      start();
    }, mgLoadFailed);
    return;
  }
  if (MGI18N.lang === 'en' && MGI18N.contentVersions?.['dragon-king-shrimp.en'] !== 'practice-1') {
    window.practicePending=true;
    import('../lang/en.js?v=20261228u').then(() => {
      if (MGI18N.contentVersions?.['dragon-king-shrimp.en'] !== 'practice-1') return mgLoadFailed();
      start();
    }, mgLoadFailed);
    return;
  }
  window.practicePending=false;
  const G = globalThis.G, C = G.CFG, $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = Math.random;
  const store = { get(k, d) { try { const v = localStorage.getItem('dk-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('dk-' + k, JSON.stringify(v)); } catch (e) {} } };
  const opt = (G.opt = { calm: !!store.get('calm', matchMedia('(prefers-reduced-motion: reduce)').matches), level: store.get('level', 'normal'), sound: store.get('sound', true) !== false, q: store.get('q', -1), tier: 1 }); if (!G.LEVELS[opt.level]) opt.level = 'normal';
  const coarse = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory || 4; opt.tier = opt.q >= 0 ? opt.q : coarse ? (mem >= 6 ? 1 : 2) : 0;
  const canvas = $('view'), over2 = $('over'); let view, au, hud, sim, state = 'load', last = 0, ts = 1, slow = 0, slowTo = 1, endT = 0, stale = false, pace = { n: 0, sum: 0, skip: 90 }, run = null, talkT = 0, folkT = 0, quiet = 0, buzzT = 0;
  const show = (id, on) => { $(id).hidden = !on; }, buzz = (p) => { if (opt.calm) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };

  // ── 選項
  const pick = (box, list, cur, fn) => { box.innerHTML = ''; list.forEach(([k, name]) => { const b = document.createElement('button'); b.textContent = name; b.setAttribute('aria-pressed', k === cur()); b.onclick = () => { fn(k); [...box.children].forEach((x, i) => x.setAttribute('aria-pressed', list[i][0] === cur())); au && au.play('click', 0.6); }; box.appendChild(b); }); };
  pick($('lv'), Object.keys(G.LEVELS).map((k) => [k, G.LEVELS[k].name]), () => opt.level, (k) => { opt.level = k; store.set('level', k); });
  const drawQ = () => pick($('ql'), [[-1, MGI18N.t('auto')], [0, MGI18N.t('finest')], [2, MGI18N.t('smoother')]], () => (opt.q > 0 ? 2 : opt.q), (k) => { opt.q = k; store.set('q', k); opt.tier = k < 0 ? 1 : k; view.quality(opt.tier); stale = true; pace = { n: 0, sum: 0, skip: 30 }; });
  document.querySelectorAll('.calm').forEach((c) => { c.checked = opt.calm; c.onchange = () => { opt.calm = c.checked; store.set('calm', opt.calm); document.querySelectorAll('.calm').forEach((x) => (x.checked = opt.calm)); }; });
  $('snd').checked = opt.sound; $('snd').onchange = () => { opt.sound = $('snd').checked; store.set('sound', opt.sound); au.mute(opt.sound); };

  // ── 說話。同一種話輪著講，不連續重複
  const used = {}, line = (L, k) => { used[k] = used[k] == null ? (rnd() * L.length) | 0 : used[k] + 1; return L[used[k] % L.length]; };
  const V3 = () => new THREE.Vector3(); let hp;
  const mouth = () => { if (sim.stage === 1 && ['cast', 'sink', 'hook'].includes(sim.mode)) return { x: view.w * 0.5, y: view.h * 0.4 }; hp = hp || V3(); hp.copy(view.dragon.at(0, 2.1, 0.3)); let p = view.project(hp); if (p.y < view.h * 0.16 && ['lift', 'burst', 'yank', 'win'].includes(sim.mode)) { hp.copy(view.dragon.at(0, -2.9, 0.6)); p = view.project(hp); } return p.front && p.x > -60 && p.x < view.w + 60 ? p : { x: view.w / 2, y: view.h * 0.32 }; };
  const WHERE = { dragon: mouth, boss: () => ({ x: 20, y: view.h * (view.port ? 0.6 : 0.7) }), folk: () => ({ x: view.w - 20, y: view.h * (view.port ? 0.53 : 0.31) }) };
  function say(who, k, must) { const L = G.SAY[who][k]; if (!L || (!must && quiet > 0)) return; const s = line(L, who + k); hud.say(who, s, WHERE[who]); quiet = 1.5; $('live').textContent = s; const big = who === 'dragon';
    // Keep the original speech length for audio RNG so translations cannot change gameplay.
    const source = MGI18N.dragonSpeechSource?.[who]?.[k] || L;
    const phrase = source[used[who + k] % source.length];
    const length = MGI18N.lang === 'qps' ? phrase.slice(1, -1).length : phrase.length;
    for (let i = 0; i < Math.min(big ? 3 : 4, Math.ceil(length / 3)); i++) au.play('blah', big ? 0.5 : 0.24, { at: au.later(i * (big ? 0.3 : 0.16)), rate: (big ? 0.5 : who === 'boss' ? 0.95 : 1.25) + rnd() * 0.12, pan: who === 'boss' ? -0.4 : who === 'folk' ? 0.4 : 0 }); }
  const later = []; const after = (sec, f) => later.push([sec, f]);

  // ── 手指。換手也接得住：後來的手指離開，就回到還按著的那一隻
  const fing = new Map(); let g;
  const xy = (e) => [e.clientX, e.clientY, performance.now()];
  canvas.addEventListener('pointerdown', (e) => { if (state !== 'play') return; e.preventDefault(); if (e.pointerType === 'mouse' && e.button) return; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} const q = xy(e); fing.set(e.pointerId, q); g.start(e.pointerId, ...q); });
  addEventListener('pointermove', (e) => { if (!fing.has(e.pointerId) || state !== 'play') return; const q = xy(e); if (e.getCoalescedEvents) for (const c of e.getCoalescedEvents().slice(0, -1)) if (c.clientX || c.clientY) g.move(e.pointerId, c.clientX, c.clientY, q[2]); fing.set(e.pointerId, q); g.move(e.pointerId, ...q); });
  const up = (e) => { if (!fing.delete(e.pointerId)) return; const mine = g.f && g.f.id === e.pointerId; g.end(e.pointerId); if (mine && fing.size) { const [id, q] = [...fing.entries()].pop(); g.start(id, q[0], q[1], performance.now()); } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const drop = () => { fing.clear(); g && g.end(); };
  addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('touchmove', (e) => { if (state === 'play') e.preventDefault(); }, { passive: false });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'play') pause(); else if (state === 'pause') resume(); } });

  // ── 流程
  function put(stage, extra = 0) { later.length = 0; sim = G.sim = new G.Sim(opt.level, stage, rnd, extra); view.reset(); view.setStage(stage); hud.hush(); hud.ck = ''; drop(); slow = 0; ts = 1; endT = 0; quiet = 0; talkT = 3; folkT = 5; for (const e of sim.take()) if (e.type !== 'stage') view.on(e, sim); }
  // 只有選單開的新局能上榜。續關和 G.api.begin 試玩都會取消資格。
  let rankedStage = 0, practiceStage=1, practiceSpec=null;
  const practiceRecords=()=>store.get('practice-ledger',{})||{};
  const practiceKey=m=>m.level+'-'+m.stage;
  const practiceGoal=m=>MGI18N.t('practice.goal',{goal:m.limit,metric:MGI18N.t(m.metric==='snap'?'breaks':'hits')});
  function practiceSelect(advance=false) {
    if(advance)practiceStage=practiceStage%3+1;
    practiceSpec={stage:practiceStage,level:opt.level,metric:practiceStage===1?'snap':'hit',limit:practiceStage===1?1:3};
    const b=practiceRecords()[practiceKey(practiceSpec)];
    state='practice';show('title',false);show('menu',true);show('opts',false);show('m2',true);
    $('mh').textContent=G.STAGE_NAME[practiceStage];
    $('mp').textContent=practiceGoal(practiceSpec)+(b?.time?'\n'+MGI18N.t('practice.best',{time:b.time.toFixed(1)}):'');
    $('m1').textContent=MGI18N.t('practice.start');
    $('m2').textContent=MGI18N.t('practice.next');
  }
  function startPractice(m=practiceSpec){if(m)begin(m.stage,false,m);}
  function practiceResult(cleared) {
    const m=run.practice,n=run[m.metric],success=cleared&&n<=m.limit,records=practiceRecords(),key=practiceKey(m);
    if(success){
      const b=records[key]||{},time=Math.round(run.time*10)/10;
      records[key]={...b,time:b.time?Math.min(b.time,time):time,clears:(b.clears||0)+1};store.set('practice-ledger',records);
    }
    state='result';drop();hud.hush();show('pause',false);show('menu',false);show('result',true);
    $('rl').textContent=G.STAGE_NAME[m.stage];
    $('rg').textContent=MGI18N.t(success?'practice.success':'practice.failed');
    $('rp').textContent=practiceGoal(m);
    $('rd').innerHTML='';
    for(const [label,value] of [[MGI18N.t('elapsed'),clock(run.time,false)],[MGI18N.t(m.metric==='snap'?'breaks':'hits'),String(n)+' / '+m.limit],[MGI18N.t('practice.completed'),String(records[key]?.clears||0)]]){
      const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;$('rd').append(dt,dd);
    }
    $('r1').textContent=MGI18N.t('practice.retry');
    au.play('ding',.7);
  }
  function startRun() { begin(); if (!globalThis.G_RIG) rankedStage = 1; }
  function begin(stage = 1, retry, practice=null) { rankedStage = 0; if (!retry) { run = { practice, snap: 0, hit: 0, sweet: 0, shrimp: 0, time: 0, tries: 0, fail: 0 }; hud.seen = {}; } const help = opt.level !== 'hard' && run.fail >= 2 ? Math.min(3, run.fail - 1) : 0; put(stage, help); state = 'play'; last = 0; for (const k of ['title', 'menu', 'result']) show(k, false); show('pause', true); intro(stage); if (help) hud.tell('help', 4); }
  function intro(n) { hud.banner(MGI18N.t('stage', { n, value: G.STAGE_NAME[n] }), run?.practice ? practiceGoal(run.practice) : G.STAGE_GOAL[n], n === 1 ? 2.2 : 2.4); if (n === 1) after(0.5, () => say('boss', 'start', true)); }
  function toTitle() { put(1); state = 'title'; last = 0; for (const k of ['menu', 'result', 'pause']) show(k, false); show('title', true); if($('practice')){show('practice',true);$('practice').textContent=MGI18N.t('practice.menu',{n:Object.values(practiceRecords()).reduce((sum,b)=>sum+(b.clears||0),0)});} }
  function pause() { if (state !== 'play') return; state = 'pause'; show('menu', true); $('mh').textContent = MGI18N.t('tea'); $('mp').textContent = ''; $('m1').textContent = MGI18N.t('resume'); $('m2').textContent=MGI18N.t(run?.practice?'practice.retry':'restart'); show('m2', true); show('opts', true); drawQ(); drop(); au.pause(true); }
  function resume() { if(state==='practice')return startPractice(); show('menu', false); au.pause(false); if (state === 'pause') { state = 'play'; last = 0; } else if (state === 'over') begin(sim.stage, true); }
  const bank = () => { for (const k of ['snap', 'hit', 'sweet', 'shrimp']) run[k] += sim.stat[k]; run.time += sim.time; };
  function lose() {
    bank(); if(run.practice)return practiceResult(false); run.fail = run.fs === sim.stage ? run.fail + 1 : 1; run.fs = sim.stage; run.tries++; state = 'over'; show('menu', true); show('opts', false); drop(); $('mh').textContent = line(G.LOSE, 'lose'); const w = why, T = { charge: MGI18N.t('tip.release'), slack: MGI18N.t('tip.hold'), wrong: MGI18N.t('tip.pull'), one: MGI18N.t('tip.dodge'), two: MGI18N.t('tip.dodge'), low: MGI18N.t('tip.jump'), bite: MGI18N.t('tip.lean'), wave: MGI18N.t('tip.splash') }[w] || MGI18N.t('retry');
    $('mp').textContent = T; showTime('mp', Math.round(run.time * 100), MGI18N.t('board.rule')); $('m1').textContent = MGI18N.t('continue', { stage: sim.stage }); show('m2', sim.stage > 1);
  }
  const clock = (s, record) => MGI18N.t(record ? 'time.record' : 'time', { minutes: Math.floor(s / 60), seconds: String(Math.floor(s % 60)).padStart(2, '0') });
  function showTime(id, score, reason) {
    const row = document.createElement('span');
    row.className = 'board-time';
    row.style.display = 'block';
    row.textContent = MGI18N.t('board.value', { time: (score / 100).toFixed(2) }) + (reason ? '  ' + reason : '');
    $(id).append(row);
  }
  function result() {
    if(run.practice)return practiceResult(true);
    $('r1').textContent=MGI18N.t('again');
    state = 'result'; hud.hush(); show('pause', false); show('result', true); const n = run.snap + run.hit, g = G.GRADES[run.tries === 0 ? (n <= 1 ? 0 : 1) : run.tries <= 2 ? 2 : 3], k = 'best-' + opt.level, b = store.get(k, 0), rec = !run.tries && (!b || run.time < b); if (rec) store.set(k, Math.round(run.time * 10) / 10);
    $('rl').textContent = G.LEVELS[opt.level].name; $('rg').textContent = g.n; $('rp').textContent = g.p; const L = [[MGI18N.t('elapsed'), clock(run.time, rec && b)], [MGI18N.t('breaks'), MGI18N.t('lines', { count: run.snap })], [MGI18N.t('hits'), MGI18N.t('times', { count: run.hit })], [MGI18N.t('sweet'), MGI18N.t('times', { count: run.sweet })], [MGI18N.t('caught'), MGI18N.t('shrimp', { count: run.shrimp })]]; if (run.tries) L.push([MGI18N.t('tries'), MGI18N.t('times', { count: run.tries })]);
    $('rd').innerHTML = L.map(([a, c]) => `<dt>${a}</dt><dd>${c}</dd>`).join('') + `<dt class="sum">${MGI18N.t("total", { amount: 300 + n * 50 })}</dt><dd class="sum">${MGI18N.t("payer")}</dd>`; au.play('ding', 0.7);
    const score = Math.round(run.time * 100);
    const cleared = rankedStage === 3 && sim.stage === 3 && sim.mode === 'end' &&
      sim.wraps >= sim.L.wraps && sim.level === opt.level && sim.level === 'normal' && !globalThis.G_RIG;
    const reason = run.tries ? MGI18N.t('board.retry') : !cleared ? MGI18N.t('board.rule') :
      navigator.onLine === false ? MGI18N.t('board.offline') :
      run.time >= 30 && score <= 180000 ? '' : MGI18N.t('board.range');
    showTime('rp', score, reason);
    if (!reason) try { window.GameCabinet?.submit('dragon-king-shrimp', score, { board: 'best' }); } catch {}
  }
  const press = (id, f) => { $(id).onclick = () => { au.unlock(); au.play('click', 0.7); f(); }; };
  press('start', startRun); if($('practice'))press('practice',()=>practiceSelect()); press('pause', pause); press('m1', resume); press('m2', () => { au.pause(false); if(state==='practice')practiceSelect(true);else if(run?.practice)startPractice(run.practice);else startRun(); }); press('m3', () => { au.pause(false); toTitle(); }); press('r1', ()=>run?.practice?startPractice(run.practice):startRun()); press('r2', toTitle);
  for (const k of ['pointerdown', 'pointerup']) addEventListener(k, () => { if (au && state !== 'pause') au.unlock(); }, { capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state === 'play') pause(); else au && au.pause(true); } else if (state !== 'pause') { au && au.pause(false); last = 0; } });

  // ── 規則發生的事 → 聲音、台詞、大字、停頓
  let why = ''; const hold = (sec, to) => { slow = sec; slowTo = to; };
  function on(e) {
    if(run?.practice && state==='result')return;
    view.on(e, sim);
    if(run?.practice && e.type==='stage' && e.n>run.practice.stage){bank();practiceResult(true);return;} const P = (k, v, x) => au.play(k, v, x), pow = (k, y = 0.4, size = 66, col, x = 0.5) => hud.pop(line(G.POW[k], 'p' + k), view.w * x, view.h * y, size, col), t = e.type, side = (d) => 0.5 + d * (view.port ? 0.24 : 0.13);
    // 每局第二關開頭都有教學障礙。兩次換關都要完成該關的上甩次數。
    if (t === 'stage') {
      rankedStage = e.n === rankedStage + 1 && sim.stat.lifts === (e.n === 2 ? 3 : 2) ? e.n : 0;
    }
    if (t === 'stage') { if (e.n > 1) { bank(); sim.stat = { snap: 0, hit: 0, sweet: 0, shrimp: 0, early: 0, steal: 0, lifts: 0 }; sim.time = 0; run.fail = 0; hud.hush(); intro(e.n); talkT = 3; } P('gong', 0.6); if (e.n === 2) { P('splash', 1, { i: 2 }); after(3, () => say('boss', 'ski', true)); } if (e.n === 3) { P('roar', 1, { i: 0, at: au.later(1.2) }); after(2.5, () => say('dragon', 'rise', true)); after(1.2, () => say('boss', 'rise', true)); } }
    else if (t === 'mode') { const m = e.mode; if (m === 'tired' || m === 'grab') { hold(0.35, 0.35); buzz([20, 30, 20]); } if (m === 'over') { P('gong', 0.7, { rate: 0.7 }); endT = 1.9; after(0.9, () => say('dragon', 'over', true)); } if (m === 'dizzy') P('yelp', 0.5, { rate: 0.7 }); if (m === 'win') endT = 0; }
    else if (t === 'cast') { P('whoosh', 0.9); P('plop', 0.8, { at: au.later(0.55) }); buzz(15); }
    else if (t === 'bite') { P('splash', 0.9, { i: 1 }); P('growl', 0.9, { rate: 0.8 }); P('reel', 0.5); buzz([30, 40, 60]); hud.pop(MGI18N.t('hook'), view.w / 2, view.h * 0.42, 100); say('boss', 'bite', true); after(1.1, () => say('dragon', 'hook', true)); }
    else if (t === 'slack') hud.tell('slack'); else if (t === 'wrong') { hud.tell('wrong'); buzz(25); } else if (t === 'early') { hud.tell('early'); P('zip', 0.5, { rate: 0.8 }); pow('early', 0.44, 44, '#ffb0a0'); buzz(20); }
    else if (t === 'turn') { P('splash', 0.55, { i: 0 }); P('growl', 0.32, { rate: 1.4, pan: e.d * 0.5 }); if (rnd() < 0.3) say('dragon', 'turn'); } else if (t === 'feint') { P('zip', 0.6, { rate: 1.3 }); }
    else if (t === 'steal') { pow('steal', 0.42, 48, '#8affc4'); P('ding', 0.6, { rate: 1.3 }); say('dragon', 'steal'); }
    else if (t === 'wind') { P('inhale', 1, { rate: 0.85 / G.LEVELS[opt.level].wind * 0.98 }); buzz(12); if (rnd() < 0.6) say('dragon', 'wind', true); else say('folk', 'wind'); }
    else if (t === 'charge') { P('roar', 1, { i: 1 }); P('splash', 0.8, { i: 2 }); buzz([40, 20, 40]); if (sim.stage !== 3) pow('charge', 0.36, 60, '#ff7a5c'); }
    else if (t === 'let') { P('reel', 0.7); if (e.sweet) { P('ding', 0.55, { rate: 1.2 }); pow('sweet', 0.52, 46, '#8affc4'); buzz(12); } } else if (t === 'spent') { P('splash', 0.4, { i: 0 }); }
    else if (t === 'tired' || t === 'near') { P('yelp', 0.7, { rate: 0.6 }); P('ding', 0.8, { rate: 1.5 }); say('dragon', t === 'near' ? 'grab' : 'tired', true); if (rnd() < 0.7) after(0.35, () => say(rnd() < 0.5 ? 'boss' : 'folk', 'tired', true)); }
    else if (t === 'missed') { P('splash', 0.7, { i: 1 }); hud.tell('missed'); say('dragon', 'missed', true); }
    else if (t === 'lift' || t === 'yank') { hold(0.22, 0.08); P('whoosh', 1, { rate: 0.7 }); P('splash', 1, { i: 2 }); P('thud', 1); P('yelp', 0.9); P('reel', 0.8, { rate: 1.6 }); buzz([70, 30, 90]); pow(t, 0.4, 84); after(0.6, () => say('dragon', t, true)); after(1.3, () => { au.play('cheer', 0.6); if (t === 'lift' && sim.hp) say('boss', 'lift'); }); }
    else if (t === 'burst') { P('tear', 1); P('roar', 1, { i: 0, rate: 0.85 }); P('thunder', 0.9, { at: au.later(0.7) }); P('splash', 1, { i: 2, rate: 0.7 }); buzz([120, 40, 160]); after(0.9, () => say('dragon', 'burst', true)); after(2.6, () => say('boss', 'burst', true)); after(4, () => say('folk', 'burst', true)); }
    else if (t === 'snap') { why = e.why; hold(0.16, 0.05); P('snap', 1); P('zip', 0.5, { rate: 0.6 }); buzz([90, 40, 30]); pow('snap', 0.42, 92, '#ff8a70'); hud.tell(e.why === 'charge' ? 'charge' : e.why); if (e.left) after(0.7, () => say(rnd() < 0.5 ? 'dragon' : 'boss', 'snap', true)); } else if (t === 'rehook') { P('reel', 0.6); P('plop', 0.5); }
    else if (t === 'hurt') { why = e.kind; hold(0.13, 0.05); P('thud', 1); buzz([80, 30, 40]); if (sim.stage === 3) { P(e.kind === 'wave' ? 'splash' : 'crash', 0.9, e.kind === 'wave' ? { i: 2 } : {}); pow(e.kind, 0.5, 74, '#ff8a70'); hud.tell(e.kind); after(0.5, () => say('dragon', 'struck', true)); } } else if (t === 'bump') { P('crash', 1); pow('bump', 0.52, 74, '#ff8a70'); hud.tell(e.r.k === 'low' ? 'jump' : 'steer'); after(0.5, () => say('dragon', 'bump', true)); }
    else if (t === 'shrimp') { P('plop', 0.7, { rate: 1.2 }); P('ding', 0.6, { rate: 1.1 + (sim.stat.shrimp % 5) * 0.12 }); pow('shrimp', 0.6, 44, '#ffb52e', side(e.r.x / C.lane)); buzz(10); if (sim.stat.shrimp % 4 === 3) say('folk', 'shrimp'); } else if (t === 'pass') P('whoosh', 0.35, { rate: 1.4 }); else if (t === 'clear') { P('whoosh', 0.7); P('ding', 0.4); }
    else if (t === 'jump') { P('splash', 0.45, { i: 0, rate: 1.3 }); P('whoosh', 0.5, { rate: 1.2 }); } else if (t === 'land') { P('splash', 0.5, { i: 0 }); P('thud', 0.3); }
    else if (t === 'tell') { P(e.atk === 'surge' ? 'inhale' : 'growl', e.atk === 'surge' ? 1 : 0.8, { rate: e.atk === 'wave' ? 0.75 : 1.15, pan: e.side * (e.atk === 'bite' ? 0.6 : 0) }); if (rnd() < 0.55) say('dragon', e.atk, true); } else if (t === 'strike') { P(e.atk === 'wave' ? 'splash' : 'roar', 0.9, { i: e.atk === 'wave' ? 2 : 1, rate: 1.2 }); P('whoosh', 0.9, { rate: 0.7 }); }
    else if (t === 'dodge') { hold(0.12, 0.25); P('crash', 0.5); P('ding', 0.4, { rate: 1.2 }); buzz(18); pow('dodge', 0.56, 52, '#8affc4', side(-(e.atk === 'bite' ? e.side : 0))); if (rnd() < 0.4) after(0.25, () => say(rnd() < 0.5 ? 'dragon' : 'folk', 'dodge')); }
    else if (t === 'dizzy') { P('ding', 0.9, { rate: 1.5 }); say('dragon', 'dizzy', true); after(0.9, () => say('folk', 'dizzy', true)); hud.tell('circle', 2.4); } else if (t === 'wrap') { P('zip', 0.9, { i: Math.min(2, e.n % 3), rate: 0.9 + e.n * 0.03 }); buzz(18); hud.pop(MGI18N.t('wraps', { count: e.n }), view.w / 2, view.h * 0.46, 54); if (e.n % 4 === 1) say('dragon', 'wrap', true); } else if (t === 'wake') { P('roar', 0.8, { i: 1 }); say('dragon', 'wake', true); }
    else if (t === 'tied') { P('gong', 0.8); P('zip', 1, { i: 2 }); P('cheer', 0.7); pow('tied', 0.42, 72); buzz([40, 30, 40, 30, 60]); say('dragon', 'tied', true); after(0.8, () => say('boss', 'tied', true)); } else if (t === 'loaded') { P('ding', 0.9, { rate: 1.6 }); buzz(30); say('dragon', 'haul'); } else if (t === 'unload') hud.pop(MGI18N.t('pull'), view.w / 2, view.h * 0.46, 42, '#ffb0a0');
    else if (t === 'win') { hold(0.7, 0.2); P('snap', 0.5, { rate: 0.6 }); P('whoosh', 1, { rate: 0.5 }); P('splash', 1, { i: 2, rate: 0.7 }); P('gong', 1); P('roar', 0.8, { i: 0, rate: 1.3, at: au.later(0.3) }); P('cheer', 1, { at: au.later(1.1) }); buzz([100, 40, 100, 40, 200]); pow('win', 0.4, 80); after(1.7, () => say('dragon', 'win', true)); after(3.3, () => say('folk', 'win', true)); }
    else if (t === 'end') { bank(); P('cheer', 0.7); P('gong', 0.5); hud.hush(); after(0.9, () => say('dragon', 'end', true)); after(2.6, () => say('boss', 'end', true)); endT = 4.6; }
  }
  // 平常的閒聊，和線快斷時的震動
  function chat(dt) {
    quiet -= dt; const m = sim.mode, s = sim.stage; for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) { const f = later.splice(i, 1)[0][1]; f(); }
    if (m === 'swim' || m === 'ski') { if ((talkT -= dt) <= 0) { talkT = 5 + rnd() * 2.5; say('dragon', s === 1 ? 'swim' : 'ski'); } if ((folkT -= dt) <= 0) { folkT = 9 + rnd() * 5; say('folk', s === 1 ? 'swim' : 'ski'); } }
    if (sim.T > 0.78 && g.touch && !sim.over && (buzzT -= dt) <= 0) { buzzT = 0.11; buzz(16); }
  }
  function mix() { const ti = state === 'title' || state === 'practice', m = sim.mode, n = sim.stage, P = state === 'play', hot = ['wind', 'charge', 'tired', 'grab', 'dizzy', 'haul', 'strike'].includes(m); return { music: ti ? 'title' : m === 'over' || state === 'over' ? 'none' : m === 'win' || m === 'end' ? 'win' : m === 'burst' ? 'none' : 's' + n, drive: ti ? 0 : hot ? 0.8 : n === 1 ? 0.2 + sim.round * 0.15 : 0.3 + sim.round * 0.12, T: P && !['cast', 'sink', 'snap', 'over', 'burst', 'win', 'end', 'rise', 'tied'].includes(m) ? sim.T : 0, reel: !P ? 0 : m === 'charge' && !g.touch ? 1 : (m === 'swim' && sim.good > 0 && g.touch) || (m === 'ski' && g.touch) ? 0.32 : m === 'haul' && g.touch ? 0.5 : 0, water: n === 2 ? 0.7 : 0.3, rain: n === 3 && m !== 'end' ? 0.3 : m === 'burst' ? 0.2 : 0, sizzle: m === 'end' ? 0.45 : 0, muffle: m === 'charge' && P && g.touch && sim.T > 0.7 }; }

  function frame(now) {
    requestAnimationFrame(frame); if (!last) last = now - 16; const raw = now - last; let dt = clamp(raw / 1000, 0.001, 0.05); last = now; if (state === 'pause' || state === 'over') { if (stale) { stale = false; view.frame(0.001, sim, false); hud.draw(0, { sim, gest: g, level: opt.level, play: false }); } if (state === 'pause') return; }
    // 自動降畫質：連續 70 張平均太慢就降一級
    if (opt.q < 0) { if (pace.skip > 0) pace.skip--; else if (raw < 250) { pace.n++; pace.sum += raw; if (pace.n >= 70) { const a = pace.sum / pace.n; pace = { n: 0, sum: 0, skip: 0 }; if (a > 21.5 && opt.tier < G.TIERS.length - 1) { opt.tier++; view.quality(opt.tier); pace.skip = 40; } } } }
    slow = Math.max(0, slow - dt); ts += ((slow > 0 ? slowTo : 1) - ts) * Math.min(1, dt * 26); const gdt = dt * ts;
    if (state === 'play') { const n = Math.max(1, Math.ceil(gdt * 120)); for (let i = 0; i < n; i++) { sim.touch = g.touch; sim.want = g.lean; sim.drag = g.drag; sim.step(gdt / n); } for (const e of sim.take()) on(e); chat(dt); if (endT > 0 && (endT -= dt) <= 0) sim.over ? lose() : result(); }
    else if (state !== 'over') sim.t += gdt;
    view.frame(gdt, sim, state === 'title' || state === 'practice'); hud.draw(dt, { sim, gest: g, level: opt.level, play: state === 'play' && !['over', 'win', 'end', 'burst'].includes(sim.mode) }); au.update(mix());
  }
  function inset() { const s = getComputedStyle(document.documentElement), f = (k) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;visibility:hidden;height:var(${k})`; document.body.appendChild(d); const v = parseFloat(getComputedStyle(d).height) || 0; d.remove(); return v; }; return s ? [f('--st'), f('--sr'), f('--sb'), f('--sl')] : [0, 0, 0, 0]; }
  function fit(force) { const w = document.documentElement.clientWidth || innerWidth, h = document.documentElement.clientHeight || innerHeight; if (view && (force === true || w !== view.w || h !== view.h)) { view.size(w, h); hud.size(w, h, globalThis.devicePixelRatio || 1, inset()); g.size(w, h); drop(); stale = true; } }
  addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250));

  async function boot() {
    const bar = $('bar').firstChild, lt = $('lt'), rest = () => new Promise((r) => setTimeout(r, 0)), P = (v) => { bar.style.transform = `scaleX(${clamp(v, 0.02, 1)})`; };
    await rest(); if (globalThis.FontFace) { try { const f = new FontFace('Shrimp', 'url(font/shrimp.woff2)', { weight: '900' }); await Promise.race([f.load().then((x) => document.fonts.add(x)), new Promise((r) => setTimeout(r, 3500))]); } catch (e) {} } P(0.08);
    if (!globalThis.G_RIG) { let gl = null; try { gl = document.createElement('canvas').getContext('webgl2'); } catch (e) {} if (!gl) { lt.textContent = MGI18N.t('unsupported'); $('bar').hidden = true; $('lp').hidden = !!host; return; } const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); }
    view = G.view = new G.View(canvas, opt); hud = G.hud = new G.Hud(over2); g = G.gest = new G.Gest((k, v) => { if (state !== 'play') return; if (k === 'turn') sim.turn(v); else sim.flick(v, k === 'rise'); }); view.w = 0; au = G.au = new G.Audio(); au.on = opt.sound; fit(true);
    for (const p of view.load()) { P(0.08 + p * 0.55); await rest(); } view.onBolt = () => { if (state !== 'pause' && state !== 'over') au.play('thunder', 0.4, { at: au.later(0.5), rate: 0.8 + rnd() * 0.3 }); }; lt.textContent = MGI18N.t('seating');
    for (const p of au.bake()) { P(0.63 + p * 0.25); await rest(); }
    // 三關各先畫一張，免得第一次進關卡時頓一下
    for (const n of [2, 3, 1]) { put(n); if (n === 3) sim.go('dizzy'); view.frame(0.016, sim, false); P(0.88 + 0.04 * (n === 2 ? 1 : 2)); await rest(); }
    toTitle(); P(1); await rest(); $('load').style.opacity = 0; $('load').style.pointerEvents = 'none'; setTimeout(() => show('load', false), 700); requestAnimationFrame(frame);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const b = $('err'); b.hidden = false; b.textContent = MGI18N.t('contextLost'); });
  }
  const host = window.cabinetHost;
  window.cabinetGame = {
    state() {
      if (state === 'load') return 'title';
      return state === 'over' ? 'result' : state;
    },
    pause() {
      if (state !== 'play') return false;
      pause();
      return state === 'pause';
    }
  };
  if (host) {
    const lobby = document.createElement('button');
    lobby.className = 'portal';
    lobby.textContent = host.lobbyLabel;
    lobby.onclick = () => { if (state === 'title') host.exit(); };
    document.querySelector('#title .portal').replaceWith(lobby);
    $('lp').removeAttribute('href');
    function applyInsets() {
      for (const side of ['top', 'right', 'bottom', 'left']) {
        document.documentElement.style.setProperty('--s' + side[0], (host.insets[side] || 0) + 'px');
      }
      if (hud) hud.size(view.w, view.h, devicePixelRatio, inset());
    }
    applyInsets();
    window.addEventListener('cabinetinsets', applyInsets);
  }
  G.api = { practice: true, begin, get state() { return state; }, get sim() { return sim; }, get run() { return run; } };
  boot().catch((e) => { const b = $('err'); b.hidden = false; b.textContent = MGI18N.t('error.boot', { detail: String((e && e.message) || e).slice(0, 140) }); if (globalThis.console) console.error(e); });
})();
