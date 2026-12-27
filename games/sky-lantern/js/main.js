// 開場、手指、對話、聲音、換段、暫停和收件單。把規則、畫面和聲音接在一起。
(function () {
  const { t: tr } = MGI18N, G = globalThis.G, $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = Math.random;
  if ($('mission') && (!G.Sim.flightMissions || !G.Hud.flightMissions || MGI18N.contentVersions?.['sky-lantern.zh-Hant'] !== 'flight-1' || (MGI18N.lang === 'en' && MGI18N.contentVersions?.['sky-lantern.en'] !== 'flight-1'))) {
    showLoadError();
    return;
  }
  const store = { get(k, d) { try { const v = localStorage.getItem('sky-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('sky-' + k, JSON.stringify(v)); } catch (e) {} } };
  const opt = (G.opt = { calm: !!store.get('calm', matchMedia('(prefers-reduced-motion: reduce)').matches), level: store.get('level', 'normal'), sound: store.get('sound', true) !== false, q: store.get('q', -1), tier: 1 }); if (!G.LEVELS[opt.level]) opt.level = 'normal';
  const coarse = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory || 4; opt.tier = opt.q >= 0 ? opt.q : coarse ? (mem >= 6 ? 1 : 2) : 0;
  const canvas = $('view'); let view, au, hud, sim, state = 'load', wait = false, last = 0, ts = 1, slow = 0, slowTo = 1, endT = 0, stale = false, pace = { n: 0, sum: 0, skip: 90 }, run = null, chatT = 0, quiet = 0, combo = 0, comboT = 0, igniteT = 0, busy = false, mine = 0, told = {}, book = new Set(store.get('book', []).filter((i) => G.WISH[i]));
  const show = (id, on) => { $(id).hidden = !on; }, buzz = (p) => { if (opt.calm) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };

  // ── 選項
  const pick = (box, list, cur, fn) => { box.innerHTML = ''; list.forEach(([k, name]) => { const b = document.createElement('button'); b.textContent = name; b.setAttribute('aria-pressed', k === cur()); b.onclick = () => { fn(k); [...box.children].forEach((x, i) => x.setAttribute('aria-pressed', list[i][0] === cur())); au && au.play('click', 0.6); }; box.appendChild(b); }); };
  pick($('lv'), Object.keys(G.LEVELS).map((k) => [k, G.LEVELS[k].name]), () => opt.level, (k) => { opt.level = k; store.set('level', k); });
  const drawQ = () => pick($('ql'), [[-1, tr('quality.auto')], [0, tr('quality.best')], [3, tr('quality.fast')]], () => (opt.q > 0 ? 3 : opt.q), (k) => { opt.q = k; store.set('q', k); opt.tier = k < 0 ? 1 : k; view.quality(opt.tier); stale = true; pace = { n: 0, sum: 0, skip: 30 }; });
  $('calm').checked = opt.calm; $('calm').onchange = () => { opt.calm = $('calm').checked; store.set('calm', opt.calm); }; $('snd').checked = opt.sound; $('snd').onchange = () => { opt.sound = $('snd').checked; store.set('sound', opt.sound); au.mute(opt.sound); };
  // 自己的願望：三張紙條選一張，寫在天燈上
  let deal = []; const tags = (fresh) => { if (fresh || !deal.length) { const from = G.MINE.map((_, i) => i).filter((i) => !deal.includes(i)); deal = []; while (deal.length < 3) deal.push(from.splice((rnd() * from.length) | 0, 1)[0]); if (!fresh && !deal.includes(0)) deal[0] = 0; mine = deal[0]; } pick($('tags'), deal.map((i) => [i, G.MINE[i][0]]), () => mine, (i) => { mine = i; write(); hud.say('me', G.MINE[i][1], over, 2.6); }); write(); }, write = () => { G.writeWish(G.MINE[mine][0]); };

  // ── 說話。同一種話輪著講，不連續重複
  const used = {}, line = (L, k) => { used[k] = used[k] == null ? (rnd() * L.length) | 0 : used[k] + 1; return L[used[k] % L.length]; };
  const ppm = () => view.h / (2 * Math.tan((view.cam.fov * Math.PI) / 360) * Math.max(6, view.d || 15)), over = () => { const p = view.scr; return p && p.front ? { x: p.x, y: p.y - ppm() * (state === 'title' ? 1.9 : 3.4) } : { x: view.w / 2, y: view.h * 0.4 }; };
  const say = (k, must, sub) => { const L = sub ? G.SAY.hit[sub] : G.SAY[k]; if (!L || (!must && quiet > 0)) return; const s = line(L, k + (sub || '')); hud.say('me', s, over); quiet = 2.4; $('live').textContent = s; const src = (sub ? MGI18N.skySpeechSource?.hit[sub] : MGI18N.skySpeechSource?.[k]) || L; const original = src[used[k + (sub || '')] % src.length]; const length = MGI18N.lang === 'qps' ? original.slice(1, -1).length : original.length; for (let i = 0; i < Math.min(3, Math.ceil(length / 4)); i++) au.play('blah', 0.2, { at: au.later(i * 0.17), rate: 1.05 + rnd() * 0.2, i: (rnd() * 3) | 0 }); };
  const voice = (who, k) => { const s = line(G.VOICE[who][k], who + k), m = who === 'mayor'; hud.say(who, s, () => ({ x: view.w * (m ? 0.16 : 0.7), y: view.h * (view.port ? 0.68 : 0.74) }), m ? 2 : 1.8); $('live').textContent = s; if (m) for (let i = 0; i < 3; i++) au.play('horn', 0.3, { at: au.later(i * 0.24), rate: 0.95 + rnd() * 0.12, pan: -0.5, echo: 1 }); };
  const once = (k, sec) => { if (told[k]) return; told[k] = 1; hud.tell(k, sec); }, later = [], after = (sec, f) => later.push([sec, f]);

  // ── 手指。按哪裡都一樣，換手也接得住
  const fing = new Map(); const seen = () => { const q = [...fing.values()].pop(); hud.fing = q || null; };
  const press0 = (id, x, y) => { fing.set(id, { x, y }); seen(); if (wait && !busy) { wait = false; hud.ban && (hud.ban.t = Math.max(hud.ban.t, hud.ban.sec - 0.9)); au.play('ignite', 0.9); say('start', true); } else if (sim.mode === 'fly' && sim.t > igniteT) { igniteT = sim.t + 0.22; au.play('ignite', 0.34, { rate: 0.9 + rnd() * 0.25 }); } };
  canvas.addEventListener('pointerdown', (e) => { if (state !== 'play' || busy) return; e.preventDefault(); if (e.pointerType === 'mouse' && e.button) return; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} press0(e.pointerId, e.clientX, e.clientY); });
  addEventListener('pointermove', (e) => { const q = fing.get(e.pointerId); if (q) { q.x = e.clientX; q.y = e.clientY; } }); const up = (e) => { if (fing.delete(e.pointerId)) seen(); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const drop = () => { fing.clear(); hud && (hud.fing = null); };
  addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('touchmove', (e) => { if (state === 'play') e.preventDefault(); }, { passive: false });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'play') pause(); else if (state === 'pause') resume(); } else if ((e.code === 'Space' || e.code === 'ArrowUp') && state === 'play' && !busy) { e.preventDefault(); if (!e.repeat) press0('key', view.w / 2, view.h * 0.7); } }); addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'ArrowUp') up({ pointerId: 'key' }); }); addEventListener('blur', drop);

  // ── 流程
  function put(n, help = 0) { later.length = 0; sim = G.sim = new G.Sim(run ? run.level : opt.level, n, help, run?.mission); view.setup(n, sim); hud.hush(); hud.reset(100); drop(); slow = 0; ts = 1; endT = 0; quiet = 0; chatT = 6; combo = 0; igniteT = 0; wait = false; last = 0; stale = true; }
  const veil = (f, ms = 460) => { if (busy) return; busy = true; $('fade').style.opacity = 1; setTimeout(() => { try { f(); } finally { setTimeout(() => { $('fade').style.opacity = 0; busy = false; last = 0; }, 60); } }, ms); };
  function save() { if (run?.mission) return; store.set('run', run && run.n > 1 ? { n: run.n, level: run.level, mine, got: run.base, fall: run.fall, hit: run.hit0, time: run.time0 } : null); }
  function enter(n) { const help = run.level !== 'hard' && run.fails >= 2 ? Math.min(4, run.fails - 1) : 0; run.n = n; run.base = run.got.slice(); run.hit0 = run.hit; run.time0 = run.time; save(); put(n, help); state = 'play'; wait = true; for (const k of ['title', 'menu', 'result', 'pages']) show(k, false); show('pause', true); au.pause(false); hud.banner(run.mission ? tr('mission.' + run.mission.weather) : G.COURSE[n].name, run.mission ? missionGoal() : G.COURSE[n].goal, 3); if (help) after(1, () => hud.tell('help', 4)); }
  function begin(n = 1, old) { run = old || { n, level: opt.level, got: [], base: [], fall: 0, fails: 0, hit: 0, time: 0 }; run.fails = run.fails || 0; told = {}; enter(n); }
  function beginMission() {
    const prior = run?.mission;
    const options = [];
    for (const n of [1, 2, 3]) for (const weather of ['wind', 'rain']) for (const kind of ['bug', 'pack']) {
      if (!prior || prior.n !== n || prior.weather !== weather || prior.kind !== kind) options.push({ n, weather, kind });
    }
    const mission = options[(rnd() * options.length) | 0];
    mission.center = [24, 48, 194][(rnd() * 3) | 0];
    mission.target = mission.kind === 'bug' ? [0, 40, 48, 30][mission.n] : 2;
    begin(mission.n, { n: mission.n, mission, level: opt.level, got: [], base: [], fall: 0, fails: 0, hit: 0, time: 0 });
  }
  const missionGoal = () => tr('mission.' + run.mission.kind, { n: run.mission.target });
  function missionResult(cleared) {
    const m = run.mission, count = sim.stat[m.kind], success = cleared && count >= m.target;
    const best = store.get('missionBest', 0);
    const wins = success ? best + 1 : best;
    if (success) store.set('missionBest', wins);
    state = 'over'; drop(); hud.hush(); show('pause', false);
    menu(tr(success ? 'mission.success' : 'mission.failed'), tr('mission.summary', { count, target: m.target, wins }) + '\n' + missionGoal(), tr('mission.retry'), false, true);
  }
  function retry() { run.got = run.base.slice(); run.hit = run.hit0; run.time = run.time0; enter(run.n); }
  function toTitle() { run = null; state = 'title'; put(1); state = 'title'; sim.s = 20; sim.y = 7.5; sim.vs = 0; for (const k of ['menu', 'result', 'pause', 'pages']) show(k, false); show('title', true); tags(); if ($('mission')) { show('mission', true); $('mission').textContent = tr('mission.start', { wins: store.get('missionBest', 0) }); } const o = store.get('run', null), ok = o && o.n > 1 && o.n < 6 && G.LEVELS[o.level]; show('cont', !!ok); if (ok) $('cont').textContent = tr('continue', { n: o.n, name: G.COURSE[o.n].name }); }
  function menu(h, p, b, opts, two) { show('menu', true); $('mh').textContent = h; $('mp').textContent = p; $('m1').textContent = b; show('opts', opts); show('mb', two); show('m2', !run || !!run.mission || run.n > 1); $('m2').textContent = tr(run?.mission ? 'mission.new' : 'restart'); if (opts) drawQ(); }
  function pause() { if (state !== 'play' || busy) return; state = 'pause'; menu(tr('pause.title'), '', tr('pause.resume'), true, true); show('cr', false); drop(); au.pause(true); }
  function settings() { state = 'set'; menu(tr('settings'), '', tr('settings.done'), true, false); $('cr').textContent = G.CREDIT; show('cr', true); }
  function resume() { au.pause(false); if (state === 'pause') { show('menu', false); state = 'play'; last = 0; } else if (state === 'set') { show('menu', false); state = 'title'; last = 0; } else if (state === 'over') veil(retry); }
  function fell() { if (run.mission) return missionResult(false); run.fall++; run.fails++; state = 'over'; drop(); hud.hush(); au.play('stamp', 0.7); menu(G.DOWN[0], G.DOWN[1] + '\n\n' + (G.WHY[sim.why] || G.WHY.burn), run.n > 1 ? tr('retry', { n: run.n }) : tr('again'), false, true); show('pause', false); }
  const tally = () => { run.hit += sim.stat.hit; run.time += sim.stat.time; };
  function next() { if (run.mission) return missionResult(true); tally(); run.fails = 0; veil(() => enter(sim.n + 1)); }
  const li = (i) => { const [t, r, n] = G.WISH[i], e = document.createElement('li'); const a = document.createElement('span'), b = document.createElement('i'), c = document.createElement('small'); a.textContent = t; b.textContent = G.STAMP[r]; b.className = 'st s' + r; c.textContent = n; e.append(a, b, c); return e; };
  function result() {
    tally(); state = 'result'; hud.hush(); show('pause', false); show('result', true); store.set('run', null); const R = G.RANK[run.fall ? (run.fall <= 2 ? 2 : 3) : run.hit <= 3 ? 0 : 1], n = run.got.length, c = [0, 0, 0]; for (const i of run.got) c[G.WISH[i][1]]++;
    $('rl').textContent = tr('result.rank', { rank: R.n, level: G.LEVELS[run.level].name }); $('rs').textContent = G.STAMP[0]; $('rw').textContent = G.MINE[mine][0]; $('rp').textContent = R.p; const L = $('rd'); L.innerHTML = ''; if (!n) { const e = document.createElement('li'); e.textContent = tr('result.none'); L.appendChild(e); } for (const i of run.got) L.appendChild(li(i)); L.scrollTop = 0; $('rn').textContent = n ? tr('result.sum', { n, ok: c[0], more: c[1], no: c[2] }) : tr('result.next'); au.play('stamp', 1, { at: au.later(0.95) }); setTimeout(() => state === 'result' && buzz(40), 950);
  }
  function pages() { show('pages', true); const L = $('bl'); L.innerHTML = ''; $('bn').textContent = tr('book.count', { n: book.size, all: G.WISH.length }); G.WISH.forEach((_, i) => book.has(i) && L.appendChild(li(i))); if (book.size < G.WISH.length) { const e = document.createElement('li'); e.className = 'no'; e.textContent = tr('book.left', { n: G.WISH.length - book.size }); L.appendChild(e); } L.scrollTop = 0; }
  const press = (id, f) => { $(id).onclick = () => { if (busy) return; au.unlock(); au.play('click', 0.7); f(); }; };
  press('start', () => veil(() => begin())); if ($('mission')) press('mission', () => veil(beginMission)); press('cont', () => { const o = store.get('run', null); if (!o) return; mine = G.MINE[o.mine] ? o.mine : 0; write(); veil(() => begin(o.n, { n: o.n, level: o.level, got: (o.got || []).filter((i) => G.WISH[i]), base: [], fall: o.fall || 0, fails: 0, hit: o.hit || 0, time: o.time || 0 })); }); press('pause', pause); press('m1', resume); press('m2', () => { au.pause(false); veil(run?.mission ? beginMission : () => begin()); }); press('m3', () => { au.pause(false); veil(toTitle); }); press('r1', () => veil(() => begin())); press('r2', () => veil(toTitle)); press('re', () => tags(true)); press('book', pages); press('b1', () => show('pages', false)); press('set', settings);
  for (const k of ['pointerdown', 'pointerup']) addEventListener(k, () => { if (au && state !== 'pause') au.unlock(); }, { capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { drop(); if (state === 'play' && !busy) pause(); else au && au.pause(true); } else if (state !== 'pause') { au && au.pause(false); last = 0; } });

  // ── 規則發生的事 → 聲音、台詞、大字、停頓
  const hold = (sec, to) => { slow = sec; slowTo = to; };
  function on(e) {
    view.on(e, sim); const P = (k, v, x) => au.play(k, v, x), t = e.type;
    if (t === 'hit') { hold(0.11, 0.06); P('thud', 1); P('rip', 0.7); buzz([70, 30, 40]); combo = 0; if (e.why === 'heron') P('squawk', 0.8); if (e.why === 'storm') P('zap', 0.9); if (e.why === 'net') { P('swing', 0.6); after(0.5, () => voice('mayor', 'hit')); } after(0.12, () => say('hit', true, e.why)); }
    else if (t === 'bug') { combo = comboT > 0 ? combo + 1 : 0; comboT = 1; P('bug', 0.42, { rate: Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, combo)] / 12) * 0.75, echo: 1 }); }
    else if (t === 'pack') { P('paper', 0.9); P('bell', 0.4, { rate: 1.19 }); buzz(14); hud.pop(tr('pop.paper'), view.scr.x, view.scr.y - ppm() * 2, 30, '#ffd98c'); if (rnd() < 0.5) say('pack'); }
    else if (t === 'wish') { const free = G.WISH.map((_, i) => i).filter((i) => !run.got.includes(i)), nu = free.filter((i) => !book.has(i)), L = nu.length ? nu : free, i = L[(rnd() * L.length) | 0]; run.got.push(i); if (!run.mission) { book.add(i); store.set('book', [...book]); } hud.wish(G.WISH[i][0]); $('live').textContent = G.WISH[i][0]; P('paper', 0.7); P('bell', 0.7, { rate: 0.75, echo: 1 }); P('bell', 0.4, { rate: 1.125, at: au.later(0.12), echo: 1 }); buzz([12, 30, 12]); }
    else if (t === 'wind') { P('swing', 0.7, { rate: 0.6 }); once('wind'); say('wind'); buzz(12); } else if (t === 'steam' || t === 'warm') { P('swing', 0.5, { rate: 0.5 }); once(t); say(t); if (t === 'warm' && rnd() < 0.5) after(2.6, () => voice('crowd', 'warm')); }
    else if (t === 'shelter') { once('shelter'); after(1, () => say('shelter')); } else if (t === 'raincloud') { if (!sim.under) once('raincloud'); } else if (t === 'wet') { say('wet', true); buzz(20); if (told.raincloud) hud.tell('raincloud', 2.6); }
    else if (t === 'train') { P('whistle', 0.8, { echo: 1 }); buzz([30, 40, 30]); once('train', 4); after(2, () => say('train')); } else if (t === 'tunnel') { P('whistle', 0.9, { echo: 1 }); hud.tell('tunnel', 3); }
    else if (t === 'near') { const k = e.o.k; if (k === 'heron') P('squawk', 0.5, { pan: 0.4, echo: 1 }); if (k === 'plane') { P('plane', 1); hud.pop(G.COMMENT.plane, view.w / 2, view.h * 0.36, 34, '#ffb0a0'); } if (k === 'storm') P('thunder', 0.35, { rate: 1.2 }); }
    else if (t === 'drone') { hud.tell('drone', 4); voice('mayor', 'drone'); } else if (t === 'aim') { if (e.o.k === 'net' && rnd() < 0.6) voice('mayor', 'aim'); }
    else if (t === 'lock') { const a = sim.lv.aim * (e.o.k === 'drone' ? 0.92 : 1); for (const u of [0, 0.32, 0.56, 0.74, 0.87, 0.96]) P('wood', 0.6 + u * 0.3, { i: 1, rate: 1 + u * 0.5, at: au.later(u * a) }); if (!told.lock || sim.stat.hit > (told.lh || 0)) { hud.tell('lock', 2.4); told.lock = 1; told.lh = sim.stat.hit; } }
    else if (t === 'swing') { P('swing', 1); buzz(16); } else if (t === 'dodge') { P('bell', 0.35, { rate: 1.5 }); if (e.o.k === 'net' || e.o.k === 'drone') { hud.pop(tr('pop.dodge'), view.scr.x, view.scr.y - ppm() * 2, 28, '#c8f26a'); if (rnd() < 0.45) after(0.4, () => voice('mayor', 'miss')); else say('dodge'); } }
    else if (t === 'dronedown') { P('crash', 1); P('squawk', 0.9); hold(0.25, 0.3); buzz([60, 30, 60]); say('dronedown', true); after(1.6, () => voice('mayor', 'end')); }
    else if (t === 'low') { say('low', true); buzz([30, 60, 30]); } else if (t === 'down') { hold(0.4, 0.35); P('rip', 0.8); P('swing', 0.6, { rate: 0.5 }); buzz([90, 40, 60]); hud.pop(tr('pop.burnt'), view.w / 2, view.h * 0.42, 42, '#ffb0a0'); endT = 2.1; }
    else if (t === 'clear') { P('bell', 0.8, { echo: 1 }); P('bell', 0.6, { rate: 1.5, at: au.later(0.14), echo: 1 }); P('cheer', 0.4); buzz([20, 40, 20]); hud.banner(tr('clear', { n: sim.n }), tr('clear.paper', { paper: Math.round(sim.paper) }), 2.2); endT = 1.9; }
    else if (t === 'out') { P('swing', 0.6, { rate: 0.45 }); after(0.5, () => say('out', true)); after(1.9, () => voice('crowd', 'out')); after(4.6, () => sim.mode === 'out' && voice('crowd', 'out')); }
    else if (t === 'soar') { P('cheer', 1); P('bell', 0.9, { echo: 1 }); P('ignite', 1, { rate: 0.6 }); buzz([60, 40, 60, 40, 140]); after(0.8, () => say('soar', true)); }
    else if (t === 'end') { P('squawk', 0.5); endT = 0.9; }
  }
  function chat(dt) { quiet -= dt; comboT -= dt; for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) { const f = later.splice(i, 1)[0][1]; f(); } if (sim.mode === 'fly' && (chatT -= dt) <= 0) { chatT = 11 + rnd() * 7; if (sim.hold && !sim.rain) say('up'); } }
  function mix() {
    const ti = ['title', 'set', 'load'].includes(state), P = state === 'play' && !wait, m = sim.mode, R = view.world.M ? view.world.M.rain : 0, tr = sim.obs.find((o) => o.k === 'train' && o.on && !o.off), dr = sim.obs.find((o) => o.k === 'drone' && o.on && o.ph !== 'dead'), fin = m === 'soar' || m === 'end' || state === 'result';
    return { music: ti ? 'title' : fin ? 'win' : state === 'over' || m === 'down' || m === 'out' ? 'none' : 's' + sim.n, drive: dr || sim.ride ? 0.8 : 0.3, heat: P && m !== 'end' ? sim.heat : ti ? 0.1 : 0, wind: P ? clamp((sim.wind ? 0.9 : 0) + Math.abs(sim.vy) * 0.035, 0, 1) : 0, rain: state === 'over' ? 0.12 : 0.34 * Math.min(1, R) + (sim.rain ? 0.45 : 0), train: tr && P ? (sim.ride ? 0.55 : 0.3) : 0, drone: dr && P ? 0.13 : 0, dr: dr && dr.ph === 'lock' ? 1.35 : 1, muffle: sim.rain > 0 && P };
  }

  function frame(now) {
    requestAnimationFrame(frame); if (!last) last = now - 16; const raw = now - last; let dt = clamp(raw / 1000, 0.001, 0.05); last = now; const frozen = state === 'pause' || state === 'over'; if (frozen && !stale) return;
    // 自動降畫質：連續 70 張平均太慢就降一級
    if (opt.q < 0 && !busy && !frozen) { if (pace.skip > 0) pace.skip--; else if (raw < 250) { pace.n++; pace.sum += raw; if (pace.n >= 70) { const a = pace.sum / pace.n; pace = { n: 0, sum: 0, skip: 0 }; if (a > 21.5 && opt.tier < G.TIERS.length - 1) { opt.tier++; view.quality(opt.tier); pace.skip = 40; } } } }
    slow = Math.max(0, slow - dt); ts += ((slow > 0 ? slowTo : 1) - ts) * Math.min(1, dt * 26); const gdt = frozen ? 0.001 : dt * ts;
    if (state === 'play' && !wait) { const n = Math.max(1, Math.ceil(gdt * 120)); for (let i = 0; i < n; i++) { sim.hold = fing.size > 0; sim.step(gdt / n); } for (const e of sim.take()) on(e); chat(dt); if (endT > 0 && !busy && (endT -= dt) <= 0) sim.mode === 'down' ? fell() : sim.mode === 'clear' ? next() : result(); }
    else if (state === 'play') { sim.hold = false; chat(dt); }
    const title = ['title', 'set', 'load'].includes(state); view.frame(gdt, sim, { mode: title ? 'title' : wait ? 'wait' : 'play' }); const inPlay = state === 'play';
    hud.draw(frozen ? 0 : dt, { sim, play: (inPlay && !busy) || state === 'pause', wait: inPlay && wait && !busy, hint: sim.level === 'easy' || (sim.level === 'normal' && sim.n < 3), at: view.scr, scale: (ppm() * 2.35) / 78, wishes: run ? run.got.length : 0 }); if (!frozen) au.update(mix()); stale = false;
  }
  function inset() { const f = (k) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;visibility:hidden;height:var(${k})`; document.body.appendChild(d); const v = parseFloat(getComputedStyle(d).height) || 0; d.remove(); return v; }; return [f('--st'), f('--sr'), f('--sb'), f('--sl')]; }
  function fit(force) { const w = document.documentElement.clientWidth || innerWidth, h = document.documentElement.clientHeight || innerHeight; if (view && (force === true || w !== view.w || h !== view.h)) { view.size(w, h); hud.size(w, h, globalThis.devicePixelRatio || 1, inset()); drop(); stale = true; view.first = true; } }
  addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250));

  async function boot() {
    const bar = $('bar').firstChild, lt = $('lt'), rest = () => new Promise((r) => setTimeout(r, 0)), P = (v) => { bar.style.transform = `scaleX(${clamp(v, 0.02, 1)})`; };
    await rest(); if (globalThis.FontFace) { try { const f = new FontFace('Wish', 'url(font/wish.woff2)', { weight: '700' }); await Promise.race([f.load().then((x) => document.fonts.add(x)), new Promise((r) => setTimeout(r, 4000))]); } catch (e) {} } P(0.08);
    if (!globalThis.G_RIG) { let gl = null; try { gl = document.createElement('canvas').getContext('webgl2'); } catch (e) {} if (!gl) { lt.textContent = tr('unsupported'); $('bar').hidden = true; show('lp', true); return; } const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); }
    view = G.view = new G.View(canvas, opt); hud = G.hud = new G.Hud($('over')); view.w = 0; au = G.au = new G.Audio(); au.on = opt.sound; view.quality = ((q) => function (i) { return this.hero ? q.call(this, i) : undefined; })(view.quality); fitSoon();
    for (const p of view.load()) { P(0.08 + p * 0.5); await rest(); } view.onBolt = (k) => { if (state === 'play') au.play('thunder', 0.4 * k, { at: au.later(0.35), rate: 0.85 + rnd() * 0.3 }); }; lt.textContent = tr('loading.sound');
    for (const p of au.bake()) { P(0.58 + p * 0.26); await rest(); } fit(true); G.writeWish(G.MINE[0][0]);
    // 幾段路先各畫一張，免得第一次進去時頓一下
    lt.textContent = tr('loading.scene'); let i = 0; for (const n of [5, 3, 1]) { put(n); view.frame(0.016, sim, { mode: 'play' }); P(0.86 + 0.04 * ++i); await rest(); }
    toTitle(); P(1); await rest(); $('load').style.opacity = 0; $('load').style.pointerEvents = 'none'; setTimeout(() => show('load', false), 700); requestAnimationFrame(frame);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const b = $('err'); b.hidden = false; b.textContent = tr('contextLost'); });
  }
  const fitSoon = () => { view.w = document.documentElement.clientWidth || innerWidth; view.h = document.documentElement.clientHeight || innerHeight; hud.size(view.w, view.h, globalThis.devicePixelRatio || 1, inset()); };
  G.api = { flightMissions: true, begin, enter, get state() { return state; }, get sim() { return sim; }, get run() { return run; }, get wait() { return wait; }, get busy() { return busy; } };
  boot().catch((e) => { const b = $('err'); b.hidden = false; b.textContent = tr('error.boot', { detail: String((e && e.message) || e).slice(0, 140) }); show('lp', true); if (globalThis.console) console.error(e); });
})();
