// 開場、手指、提示、暫停和修理單。把規則、畫面和聲音接在一起。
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
  if (!globalThis.MGI18N?.has('giant-cat') || !MGI18N.has('score')) {
    window.gameReady = (window.gameReady || import('./legacy.js').catch(mgLoadFailed)).then(start);
    return;
  }
  const zhReady = () => MGI18N.boardLabels === 'giant-cat' && MGI18N.contentVersions?.['giant-cat.zh-Hant'] === 'street-1';
  const enReady = () => MGI18N.lang !== 'en' || MGI18N.contentVersions?.['giant-cat.en'] === 'street-1';
  if (!zhReady()) {
    import('../lang/zh-Hant.js?v=20261228h').then(() => {
      if (!zhReady()) return mgLoadFailed();
      start();
    }, mgLoadFailed);
    return;
  }
  if (!enReady()) {
    import('../lang/en.js?v=20261228h').then(() => {
      if (!enReady()) return mgLoadFailed();
      start();
    }, mgLoadFailed);
    return;
  }
  if (globalThis.G?.challengeConfigVersion !== 'street-1' || globalThis.G?.challengeSimVersion !== 'street-1'
      || !document.getElementById('challenge') || !document.getElementById('challengeBest')) return mgLoadFailed();
  MGI18N.apply();
  const G = globalThis.G, C = G.CFG, $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = Math.random;
  const store = { get(k, d) { try { const v = localStorage.getItem('gc-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('gc-' + k, JSON.stringify(v)); } catch (e) {} } };
  const opt = (G.opt = { calm: store.get('calm', matchMedia('(prefers-reduced-motion: reduce)').matches), level: store.get('level', 'normal'), sound: store.get('sound', true), q: store.get('q', -1), tier: 1 }); if (!G.LEVELS[opt.level]) opt.level = 'normal';
  const touch = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory || 4; opt.tier = opt.q >= 0 ? opt.q : touch ? (mem >= 6 ? 1 : 2) : 0;
  const canvas = $('view'); let view, au, sim, state = 'load', last = 0, t = 0, ts = 1, slow = 0, seed = G.SEEDS[(rnd() * G.SEEDS.length) | 0], key = '', played = 0, ck = null, seen = {}, tips = [], tipT = 0, resT = 0, stale = false, pace = { n: 0, sum: 0, skip: 90 };
  const show = (id, on) => { $(id).hidden = !on; }, buzz = (p) => { if (opt.calm) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };

  // ── 小圖
  const CAT = '<svg viewBox="0 0 38 36"><path d="M5 17 6 3l9 6q4-1 8 0l9-6 1 14q2 16-14 16T5 17z" fill="#f28c28" stroke="#4a1d10" stroke-width="2.400" stroke-linejoin="round"/><path d="M16 9v6M19 8v8M22 9v6" stroke="#a8480f" stroke-width="2" stroke-linecap="round"/><circle cx="13" cy="20" r="2.600" fill="#2a120c"/><circle cx="25" cy="20" r="2.600" fill="#2a120c"/><path d="M13 27q3 2 6-1 3 3 6 1" fill="none" stroke="#2a120c" stroke-width="2" stroke-linecap="round"/><path d="M17.500 23.500h3L19 25.500z" fill="#ff9a9a"/></svg>';
  const FISH = '<svg viewBox="0 0 42 30"><path d="M3 15Q14 2 28 11l11-8q-3 12 0 24l-11-8Q14 28 3 15z" fill="#bfe0ee" stroke="#4a1d10" stroke-width="2.200" stroke-linejoin="round"/><path d="M12 9q4 6 0 12" fill="none" stroke="#4a1d10" stroke-width="1.600"/><circle cx="8.500" cy="13.500" r="1.900" fill="#2a120c"/></svg>';
  const PAW = '<svg viewBox="0 0 40 40"><path d="M20 17c7 0 12 6 12 12 0 5-4 7-7 6-3-1-7-1-10 0-3 1-7-1-7-6 0-6 5-12 12-12z" fill="#ff9f8f" stroke="#4a1d10" stroke-width="2.600"/><g fill="#ff9f8f" stroke="#4a1d10" stroke-width="2.400"><ellipse cx="7.500" cy="17" rx="4" ry="5.200" transform="rotate(-24 7.500 17)"/><ellipse cx="15.500" cy="8.500" rx="4.200" ry="5.800"/><ellipse cx="24.500" cy="8.500" rx="4.200" ry="5.800"/><ellipse cx="32.500" cy="17" rx="4" ry="5.200" transform="rotate(24 32.500 17)"/></g></svg>';
  // 四種打法的小圖：揮、重踩、丟、甩尾
  const sv = (d) => `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`, GLY = { swipe: sv('<path d="M6 22 21 7M12 6h10v10"/>'), slam: sv('<path d="M14 3v12M8 10l6 6 6-6"/><ellipse cx="14" cy="22" rx="11" ry="3.500"/>'), toss: sv('<path d="M4 23C6 5 18 4 23 16M24 8l-1 9-8-2"/>'), tail: sv('<path d="M22 9a10 10 0 1 0 2 7M24 3l-1 7-7-1"/>') }, MN = { swipe: MGI18N.t('swipe'), slam: MGI18N.t('slam'), toss: MGI18N.t('toss'), tail: MGI18N.t('tail') };
  const chips = G.MOVES.map((m) => { const d = document.createElement('i'); d.innerHTML = GLY[m] + MN[m]; $('moves').appendChild(d); return d; }), lab = $('read'); let rk = '', cs0 = '';
  const way = $('way'), wb = way.querySelector('b'), dots = G.STAGES.map((q) => { const e = document.createElement('em'); e.style.left = (q.s / G.LENGTH) * 100 + '%'; way.insertBefore(e, wb); return e; }); wb.innerHTML = CAT; way.querySelector('q').innerHTML = FISH; $('life').querySelector('b').innerHTML = CAT;

  // ── 選項
  const pick = (box, list, cur, fn) => { box.innerHTML = ''; list.forEach(([k, name]) => { const b = document.createElement('button'); b.textContent = name; b.setAttribute('aria-pressed', k === cur()); b.onclick = () => { fn(k); [...box.children].forEach((x, i) => x.setAttribute('aria-pressed', list[i][0] === cur())); au && au.play('click', 0.5); }; box.appendChild(b); }); };
  pick($('lv'), Object.keys(G.LEVELS).map((k) => [k, G.LEVELS[k].name]), () => opt.level, (k) => { opt.level = k; store.set('level', k); });
  const drawQ = () => pick($('ql'), [[-1, MGI18N.t('auto')], [0, MGI18N.t('finest')], [2, MGI18N.t('smoother')]], () => (opt.q > 0 ? 2 : opt.q), (k) => { opt.q = k; store.set('q', k); opt.tier = k < 0 ? 1 : k; view.quality(opt.tier); stale = true; pace = { n: 0, sum: 0, skip: 30 }; });
  document.querySelectorAll('.calm').forEach((c) => { c.checked = opt.calm; c.onchange = () => { opt.calm = c.checked; store.set('calm', opt.calm); document.querySelectorAll('.calm').forEach((x) => (x.checked = opt.calm)); }; });
  $('snd').checked = opt.sound; $('snd').onchange = () => { opt.sound = $('snd').checked; store.set('sound', opt.sound); au.mute(opt.sound); };

  // ── 說話：路人的泡泡、貓的心聲、里長的廣播
  // innerText creates a separate text node per line. Keep one pair of
  // markers per line, even when a move or location is itself translated.
  const lines = text => MGI18N.lang === 'qps' && text.startsWith('［') && text.endsWith('］')
    ? '［' + text.slice(1, -1).replace(/[［］]/g, '').replace(/\n/g, '］\n［') + '］'
    : text;
  // Keep the two text nodes either side of the bold number marked in qps.
  const remaining = (key, count) => {
    const text = MGI18N.t(key, { count });
    return MGI18N.lang === 'qps' ? text.replace('<b>', '］<b>').replace('</b>', '</b>［') : text;
  };
  const used = {}, line = (L, k) => { used[k] = used[k] == null ? (rnd() * L.length) | 0 : used[k] + 1; return L[used[k] % L.length]; };
  const bubs = [0, 1, 2].map(() => { const d = document.createElement('div'); d.className = 'bub'; $('bubs').appendChild(d); return { d, t: 0, at: null, w: 0 }; }); let bi = 0, quiet = 0, castT = 0, castQ = null;
  function bubble(text, at, gap = 2.4, must) { if (!must && quiet > 0) return; const b = bubs[bi++ % 3], p = at(); if (!p || p.x < 0 || p.x > view.w || p.y < 150 || p.y > view.h - 60) return; b.d.textContent = text; b.t = 1.2 + text.length * 0.11; b.w = b.d.offsetWidth; b.at = at; b.d.classList.add('on'); quiet = gap; }
  const folk = (k, p, must) => G.SAY[k] && bubble(line(G.SAY[k], k), () => view.project(clamp(p.x, -11, 11), 5, p.s, sim), 2.4, must), mind = (k) => bubble(line(G.CAT[k], 'c' + k), () => ({ x: view.w / 2 + 10, y: view.h - 128 }), 1.5, true);
  function placeBubs(dt) { for (const b of bubs) { if (b.t <= 0) continue; b.t -= dt; const q = b.t > 0 && state !== 'title' && b.at(); if (!q || q.y > view.h - 60) { b.t = 0; b.d.classList.remove('on'); continue; } b.d.style.transform = `translate(${clamp(q.x - b.w / 2, 8, view.w - b.w - 8).toFixed(1)}px,${clamp(q.y - 42, 150, view.h - 100).toFixed(1)}px)`; } }
  function cast(k, must) { if (castT > 0.6 && !must) return; castQ = line(G.CAST[k], 'r' + k); if (castT > 0.25) castT = 0.25; }
  function runCast(dt) { castT -= dt; if (castT > 0) { if (castT < 0.25) $('cast').classList.remove('on'); return; } if (!castQ) return; const s = castQ; castQ = null; $('cast').lastChild.textContent = s; $('cast').classList.add('on'); castT = 2 + s.length * 0.09; for (let i = 0; i < Math.min(7, Math.ceil(s.length / 3)); i++) au.play('blah', 0.22, { at: au.later(i * 0.15), rate: 0.85 + rnd() * 0.35, pan: -0.3 }); }
  function tip(k, sec = 3) { tips = [[G.TIPS[k], sec, k]]; tipT = Math.min(tipT, 0.2); }
  function runTips(dt) { if (tipT > 0) { tipT -= dt; if (tipT <= 0.2) $('say').classList.remove('on'); return; } const n = tips.shift(); if (n) { $('say').innerText = lines(n[0]); $('say').classList.add('on'); tipT = n[1]; } }
  // 打到的時候蹦出來的大字
  const pows = [0, 1, 2, 3].map(() => { const d = document.createElement('div'); d.className = 'pow'; $('pows').appendChild(d); return d; }); let pi = 0;
  function pow(k, x, y, s, size) { const p = view.project(x, y, s, sim); if (!p || !G.POW[k]) return; const d = pows[pi++ % 4]; d.textContent = line(G.POW[k], 'p' + k); d.style.fontSize = Math.round(size) + 'px'; const hw = Math.min(view.w / 2, d.textContent.length * size * 0.52 + 10); d.style.left = clamp(p.x, hw, view.w - hw) + 'px'; d.style.top = clamp(p.y, 190, view.h - 160) + 'px'; d.style.setProperty('--r', ((rnd() * 24 - 12) | 0) + 'deg'); d.classList.remove('go2'); void d.offsetWidth; d.classList.add('go2'); }
  function hush() { tips = []; tipT = 0; castT = 0; castQ = null; $('say').classList.remove('on'); $('cast').classList.remove('on'); $('combo').classList.remove('on'); $('banner').classList.remove('on'); for (const b of bubs) { b.t = 0; b.d.classList.remove('on'); } }

  // ── 手指。左右半邊各管一隻貓掌，往哪邊劃就往哪邊打
  const fing = new Map(); let wh = 0;
  const at = (e) => [((e.clientX - view.w / 2) / view.h) * 2, -((e.clientY - view.h / 2) / view.h) * 2];
  canvas.addEventListener('pointerdown', (e) => { if (state !== 'play') return; e.preventDefault(); if (e.pointerType === 'mouse' && e.button) return; const q = at(e); let i = q[0] < 0 ? 0 : 1; const busy = new Set([...fing.values()].map((f) => f.i)); if (busy.has(i)) i ^= 1; if (busy.has(i)) return; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} fing.set(e.pointerId, { i, q, t: performance.now() }); sim.down(i, q[0], q[1]); });
  addEventListener('pointermove', (e) => { const f = fing.get(e.pointerId); if (!f || state !== 'play') return; if (e.getCoalescedEvents) for (const c of e.getCoalescedEvents().slice(0, -1)) { const a = at(c); if (Number.isFinite(a[0]) && (c.clientX || c.clientY)) sim.move(f.i, a[0], a[1]); } const q = at(e), n = performance.now(), v = Math.hypot(q[0] - f.q[0], q[1] - f.q[1]) / Math.max(0.004, (n - f.t) / 1000); f.q = q; f.t = n; sim.move(f.i, q[0], q[1]); if (v > 1.3 && n > wh && sim.free) { wh = n + 210; au.play('whoosh', 0.3, { rate: 0.9 + rnd() * 0.3, pan: clamp(q[0], -0.7, 0.7) }); } });
  const lift = (e) => { const f = fing.get(e.pointerId); if (f) { fing.delete(e.pointerId); sim && sim.up(f.i); } }; addEventListener('pointerup', lift); addEventListener('pointercancel', (e) => { const f = fing.get(e.pointerId); if (f) { fing.delete(e.pointerId); sim && sim.cancel(f.i); } });
  const drop = () => { for (const f of fing.values()) sim && sim.cancel(f.i); fing.clear(); };
  addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('touchmove', (e) => { if (state === 'play') e.preventDefault(); }, { passive: false });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'play') pause(); else if (state === 'pause') resume(); } });

  // ── 流程
  const fresh = () => { if (seed !== key) { key = seed; for (const _ of view.setTown(seed, opt.level)); } };
  function put(from) { fresh(); sim = G.sim = new G.Sim(opt.level, from, seed, view.w / view.h, challengeSeed); if (ck && from) { sim.bill = { ...ck.bill }; sim.cost = ck.cost; sim.fish = ck.fish.slice(); sim.tries = ck.tries; sim.best = ck.best; } view.setSim(sim); drop(); }
  let elapsed = 0, continued = false, challengeSeed = null;
  // mt starts at zero on entry to win/over. Exclude the following animation.
  const total = () => Math.round((elapsed + sim.t - sim.mt) * 100);
  function begin(from = 0) {
    if (challengeSeed != null && !from) challengeSeed = Math.floor(rnd() * 2147483647);
    continued = !!from;
    elapsed = from ? elapsed + sim.t - sim.mt : 0;
    if (!from) { ck = null; if (played) seed = G.SEEDS[(G.SEEDS.indexOf(seed) + 1) % G.SEEDS.length]; } played = 1; const intro = !from && state === 'title'; hush(); put(from); if (!from) save(0); if (!intro) view.camK = 1; resT = 0; slow = 0; state = 'play'; last = 0; for (const k of ['title', 'menu', 'result']) show(k, false); show('hud', true); mk = null; idle = 0; hud(1);
    au.play('meow', 0.8); buzz(20);
  }
  const save = (n) => { ck = { n, bill: { ...sim.bill }, cost: sim.cost, fish: sim.fish.slice(), tries: sim.tries, best: sim.best }; };
  function toTitle() { challengeSeed = null; $('challenge').hidden = false; $('challengeBest').textContent = MGI18N.t('challenge.best', { count: store.get('challenge-best', 0) }); put(0); hush(); state = 'title'; last = 0; for (const k of ['menu', 'result', 'hud']) show(k, false); show('title', true); }
  function pause() { if (state !== 'play') return; state = 'pause'; show('menu', true); $('mh').textContent = MGI18N.t('resting'); $('mp').textContent = ''; $('m1').textContent = MGI18N.t('resume'); show('m2', true); show('opts', true); drawQ(); drop(); au.pause(true); }
  function resume() { show('menu', false); au.pause(false); if (state === 'pause') { state = 'play'; last = 0; } else if (state === 'over') begin(ck.n); }
  function over() {
    state = 'over'; show('menu', true); show('opts', false); drop(); $('mh').textContent = line(G.LOSE, 'lose'); const q = sim.q, n = G.STAGE_N;
    $('mp').innerText = lines(MGI18N.t('stopped', { value: n[q.id], left: sim.left })); $('m1').textContent = ck.n ? MGI18N.t('retry', { value: n[sim.stages[ck.n].id] }) : MGI18N.t('again'); show('m2', ck.n > 0);
    if (sim.challenge) $('mp').append(Object.assign(document.createElement('p'), { textContent: MGI18N.t('challenge.result', { count: sim.fish.filter(Boolean).length, best: store.get('challenge-best', 0) }) })); else showTime('mp', total(), MGI18N.t('board.rule'));
  }
  const money = (n) => Math.round(n).toLocaleString('en-US');
  function showTime(id, score, reason) {
    const row = document.createElement('span');
    row.className = 'board-time';
    row.style.display = 'block';
    row.textContent = MGI18N.t('board.value', { time: (score / 100).toFixed(2) }) + (reason ? '  ' + reason : '');
    $(id).append(row);
  }
  function result() {
    state = 'result'; hush(); show('hud', false); show('result', true); const g = G.GRADES[sim.grade()], k = sim.challenge ? 'challenge-fish' : 'fish-' + opt.level, b = store.get(k, 0), f = sim.fishes, rec = f > b; if (rec) store.set(k, f);
    const score = total();
    const reason = sim.challenge ? MGI18N.t('challenge.local') : continued ? MGI18N.t('board.retry') : sim.level !== 'normal' ? MGI18N.t('board.rule') :
      score >= 1 && score <= 180000 ? '' : MGI18N.t('board.range');
    if (!reason) try { window.GameCabinet?.submit('giant-cat', score, { board: 'best' }); } catch {}
    $('rg').textContent = g.n; $('rp').textContent = g.p; showTime('rp', score, reason); const L = [[MGI18N.t('kind.pin'), MGI18N.t('boards', { count: (sim.bill['里長立牌'] || 0) })], [MGI18N.t('kind.big'), MGI18N.t('statues', { count: (sim.bill['大水塔'] || 0) })], [MGI18N.t('best'), MGI18N.t('objects', { count: sim.best })], [MGI18N.t('favorite'), MN[G.MOVES.slice().sort((a, b) => (sim.uses[b] || 0) - (sim.uses[a] || 0))[0]]]]; if (sim.tries) L.push([MGI18N.t('tries'), MGI18N.t('times', { count: sim.tries })]); L.push([MGI18N.t('repairs'), MGI18N.t('cost', { count: money(sim.cost) })]);
    $('rd').innerHTML = L.map(([a, c]) => `<dt>${a}</dt><dd>${c}</dd>`).join('') + `<dt class="sum">${MGI18N.t(rec && b ? 'fish.record' : 'fish')}</dt><dd class="sum">${f} / ${G.STAGES.length * 3}</dd>`; au.play('ding', 0.7);
  }
  const press = (id, f) => { $(id).onclick = () => { au.unlock(); au.play('click', 0.6); f(); }; };
  const wait = (f) => () => { if (seed === key && !played) return f(); $('lt').textContent = MGI18N.t('changing'); const L = $('load'); L.style.transition = 'none'; L.style.opacity = 1; show('load', true); requestAnimationFrame(() => setTimeout(() => { f(); L.style.transition = ''; L.style.opacity = 0; setTimeout(() => show('load', false), 600); }, 20)); };
  press('start', wait(() => { challengeSeed = null; begin(); })); press('challenge', wait(() => { challengeSeed = 0; begin(); })); press('pause', pause); press('m1', () => (state === 'over' && !ck.n ? wait(() => begin())() : resume())); press('m2', () => { au.pause(false); wait(() => begin())(); }); press('m3', () => { au.pause(false); toTitle(); }); press('r1', wait(() => begin())); press('r2', toTitle);
  addEventListener('pointerdown', () => { if (au) au.unlock(); }, { capture: true }); addEventListener('pointerup', () => { if (au) au.unlock(); }, { capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state === 'play') pause(); else au && au.pause(true); } else if (state !== 'pause') { au && au.pause(false); last = 0; } });

  // ── 規則發生的事 → 聲音、台詞、提示、停頓
  const HIT = { big: ['bong', 1, 0.5], truck: ['crash', 0.9, 0.7], shed: ['clang', 0.9, 0.6], tea: ['water', 1, 0.6], gas: ['bong', 0.9, 0.85], pin: ['wood', 1, 0.75], van: ['crash', 0.9, 0.8], winch: ['clang', 1, 0.7], box: ['clang', 0.9, 0.45], cuke: ['boing', 0.8, 0.7], pearl: ['boing', 0.3, 1] };
  const END = { shack: ['clang', 0.4, 0.9], board: ['wood', 0.6, 0.9], sign: ['glass', 0.4, 1.1], wash: ['wood', 0.25, 1.5], coop: ['wood', 0.5, 1.1], stack: ['brick', 0.8, 0.8], winch: ['clang', 0.7, 0.7], pin: ['wood', 0.7, 0.9], van: ['crash', 0.8, 0.9], truck: ['crash', 0.9, 0.75], shed: ['clang', 0.9, 0.55], big: ['bong', 0.9, 0.6] };
  let landT = 0, finT = 0, idle = 0, hits = 0;
  function on(e) {
    view.on(e, sim); const far = (s) => clamp(1.15 - Math.abs(s - sim.s) / 90, 0.2, 1), pan = (x) => clamp(x / 16, -0.8, 0.8), P = (k, v, x) => au.play(k, v, x), q = sim.q;
    if (e.type === 'stage') { idle = 0; hits = 0; if (e.first) { if (!sim.challenge && G.CHECKS.includes(e.n) && e.n > (ck ? ck.n : 0)) save(e.n); $('banner').innerHTML = `<small>${MGI18N.t('crossing', { number: e.n + 1, place: G.STAGE_N[q.id] })}</small>${MGI18N.t(q.id === 'dock' ? 'tied' : 'blocked')}`; banT = e.n ? 1.15 : 1.8; tipT = 0; $('say').classList.remove('on'); tips = []; wantTip = [q.id, e.n ? 1.1 : 1.7]; cast(q.id, true); if (!e.n) mind('start'); P('chime', 0.4); } else { wantTip = sim.fails === 3 && sim.level !== 'hard' ? ['more', 0.1] : sim.fails > 1 ? [q.id, 0.1] : null; P('whoosh', 0.4, { rate: 1.3 }); } }
    else if (e.type === 'smack') { banT = 0; const k = e.e.k, h = HIT[k]; P('thud', 1, { rate: 0.55 }); P('crash', 0.4, { rate: 0.6 }); if (h) P(h[0], h[1], { rate: h[2] * (0.95 + rnd() * 0.1), pan: pan(e.e.x) }); buzz(45); pow(k, e.e.x + (e.dir[0] > 0 ? -7 : 7), 8, e.e.s, 72); wantTip = null; tips = []; tipT = Math.min(tipT, 0.2); idle = 0; hits = 0; }
    else if (e.type === 'fly') { P('whoosh', 0.9, { rate: 0.6 }); if (e.e.k === 'big' && rnd() < 0.5) folk('big', { x: rnd() < 0.5 ? -10 : 10, s: sim.s + 22 }); }
    else if (e.type === 'hit') { const k = e.e.k, h = HIT[k], v = clamp(e.v / 38, 0.3, 1); if (h) P(h[0], h[1] * v, { rate: h[2] * (0.94 + rnd() * 0.12) * (1 + Math.min(0.6, hits * 0.09)), pan: pan(e.e.x), gap: 0.03 }); P('thud', 0.7 * v, { rate: 0.7, gap: 0.04 }); if (e.b.k === 'big') P('bong', 0.5 * v, { rate: 0.62, gap: 0.06 }); if (e.e.goal && e.b.k !== 'pearl') { slow = Math.max(slow, 0.055); buzz(22); pow(k, e.e.x, 9, e.e.s, 46 + v * 16); } hits++; }
    else if (e.type === 'down') { P('ding', 0.6, { rate: 0.8 + e.chain * 0.13 }); if (e.chain > 1) { combo.textContent = MGI18N.t('combo', { count: e.chain }); combo.classList.add('on'); combo.classList.remove('pop'); void combo.offsetWidth; combo.classList.add('pop'); cT = 1.3; } if (rnd() < 0.35) folk(e.e.k, e.e); }
    else if (e.type === 'boom') { P('crash', 1, { rate: 0.55 }); P('thud', 1, { rate: 0.4 }); P('brick', 0.8, { rate: 0.6 }); buzz([70, 30, 110]); slow = Math.max(slow, 0.12); pow('boom', e.e.x, 7, e.e.s, 112); if (rnd() < 0.5) cast('boom'); }
    else if (e.type === 'burst') { P('water', 1, { rate: 0.6 }); P('crash', 0.5, { rate: 1.1 }); buzz(40); slow = Math.max(slow, 0.06); folk('tea', { x: e.e.x, s: e.e.s }); }
    else if (e.type === 'wall') { const v = clamp(e.v / 40, 0.2, 1); P('brick', 0.7 * v, { rate: 0.75, pan: pan(e.x) }); P('thud', 0.8 * v, { rate: 0.6 }); if (e.b.k === 'big') P('bong', 0.5 * v, { rate: 0.55 }); buzz(18); }
    else if (e.type === 'charge') { buzz(12); P('thud', 0.25, { rate: 1.3 }); }
    else if (e.type === 'drop') { used1(); P('fall', 0.7); }
    else if (e.type === 'slam') { P('slam', 1); P('crash', 0.5, { rate: 0.5 }); buzz([90, 20, 60]); slow = Math.max(slow, 0.09); pow('slam', e.x, 6, e.s, 96); if (rnd() < 0.5) folk('slam', { x: e.x > 0 ? -9 : 9, s: e.s + 6 }); }
    else if (e.type === 'grab') { P('grab', 0.9); buzz(18); }
    else if (e.type === 'putback') { P('thud', 0.4, { rate: 1 }); tip('putback', 2); }
    else if (e.type === 'toss') { used1(); P('heave', 1); buzz(25); }
    else if (e.type === 'crash') { P('slam', 0.8, { rate: 1.25 }); const h = HIT[e.e.k]; if (h) P(h[0], 1, { rate: h[2] * 0.9, pan: pan(e.x) }); P('crash', 0.8, { rate: 0.6 }); buzz([70, 20, 40]); slow = Math.max(slow, 0.09); pow('crash', e.x, 7, e.s, 88); }
    else if (e.type === 'spin') { used1(); P('swish', 1, { pan: -0.3 * e.dir }); P('meow', 0.4, { rate: 1.3 }); buzz(30); }
    else if (e.type === 'swept') { P('wood', 0.8, { rate: 0.8 + hits * 0.1, pan: pan(e.e.x) }); P('whoosh', 0.5, { rate: 0.8 }); slow = Math.max(slow, 0.035); buzz(22); if (!hits++) pow('tail', e.e.x, 9, e.e.s, 64); }
    else if (e.type === 'clunk') { P('clang', 0.9, { rate: 0.5, pan: pan(e.e.x) }); P('thud', 0.8, { rate: 0.6 }); buzz(60); pow('box', e.e.x, 8, e.e.s, 60); tip('clunk', 2.4); }
    else if (e.type === 'crush') { P('clang', 0.7, { rate: 0.5, pan: pan(e.e.x) }); P('crash', 0.5, { rate: 0.8 }); if (rnd() < 0.3) folk('crush', e.e, true); }
    else if (e.type === 'down1') { tip('down1', 2); }
    else if (e.type === 'land') { if (t > landT) { const big = G.KINDS[e.b.k].big; landT = t + 0.05; P(e.b.k === 'pearl' ? 'boing' : 'thud', clamp(e.im / 22, 0.1, 0.8) * far(e.b.s) * (e.b.k === 'pearl' ? 0.3 : big ? 1 : 0.6), { pan: pan(e.b.x), rate: (big ? 0.55 : 0.85) + rnd() * 0.25 }); } }
    else if (e.type === 'break') { const h = END[e.b.k]; if (h) P(h[0], h[1] * far(e.b.s), { rate: h[2] * (0.9 + rnd() * 0.2), pan: pan(e.b.x), gap: 0.04 }); }
    else if (e.type === 'splash') P('water', 0.8 * far(e.b.s), { pan: pan(e.b.x), rate: 0.8 });
    else if (e.type === 'startle') { P('yowl', 0.9); P('boing', 0.8); cast('cuke2'); folk('jump', { x: -9, s: sim.s + 24 }, true); slow = 0.2; buzz([50, 40, 90]); mind('cuke'); }
    else if (e.type === 'far') { tip('far', 2.6); P('whoosh', 0.3, { rate: 1.3 }); }
    else if (e.type === 'tap') { tip(sim.n && !e.e ? 'tap2' : 'tap', 1.8); }
    else if (e.type === 'clear') { if (sim.challenge) store.set('challenge-best', Math.max(sim.n + 1, store.get('challenge-best', 0))); finT = 0.42; P('chime', 0.9); P('rattle', 0.6, { at: au.later(0.55) }); P('meow', 0.7, { at: au.later(0.7), rate: 1.1 }); buzz([20, 40, 60]); const one = sim.paw0 - sim.paw === 1; $('banner').innerHTML = `<span class="fs">${[0, 1, 2].map((i) => `<i class="${i < e.fish ? 'y' : ''}">${FISH}</i>`).join('')}</span>${q.id === 'dock' ? MGI18N.t('ropes') : one ? MGI18N.t('cleared') : MGI18N.t('open')}`; banT = 1.9; wantTip = null; tips = []; tipT = 0; $('say').classList.remove('on'); for (const d of pows) d.classList.remove('go2'); cT = 0; if (q.id !== 'dock') cast(one ? 'one' : 'clear'); if (one) mind('one'); }
    else if (e.type === 'fail') { P('meow', 0.8, { rate: 0.8 }); tip('retry', 1.2); mind('fail'); if (rnd() < 0.4) cast('fail'); $('life').classList.remove('hurt'); void $('life').offsetWidth; $('life').classList.add('hurt'); drop(); }
    else if (e.type === 'walk') { P('meow', 0.5); }
    else if (e.type === 'kick') P('thud', 0.5, { rate: 0.8 });
    else if (e.type === 'rope') { P('rope', 1); P('ding', 0.6, { rate: 1 + (4 - e.left) * 0.12 }); slow = Math.max(slow, 0.1); buzz(50); }
    else if (e.type === 'ready') { P('meow', 1, { rate: 0.9 }); P('chime', 0.8); drop(); }
    else if (e.type === 'leap') { P('yowl', 0.7, { rate: 1.2 }); P('whoosh', 1, { rate: 0.6 }); P('boing', 0.8, { at: au.later(0.95) }); P('chime', 0.9, { at: au.later(1.1) }); resT = 6.2; cast('win', true); buzz([30, 60, 120]); store.set('won', 1); drop(); }
    else if (e.type === 'over') { resT = 2.1; P('meow', 0.8, { rate: 0.75 }); drop(); hush(); }
  }
  let wantTip = null, banT = 0; const used1 = () => { banT = 0; wantTip = null; tips = []; tipT = Math.min(tipT, 0.2); idle = 0; hits = 0; };
  function watch(dt) {
    banT -= dt; $('banner').classList.toggle('on', banT > 0); $('hud').classList.toggle('wait', view.camK < 0.8);
    if (wantTip && sim.mode === 'aim' && (wantTip[1] -= dt) <= 0) { tip(wantTip[0], wantTip[0] === 'start' ? 60 : 4.5); wantTip = null; }
    idle = sim.mode === 'aim' && sim.idle > 0.2 && !fing.size ? idle + dt : 0; if (idle > 9 && tipT <= 0) { tip(sim.q.id, 4); idle = 2; }
    if (quiet <= 0 && sim.mode === 'walk' && rnd() < dt * 0.8) folk('walk', { x: rnd() < 0.5 ? -9 : 9, s: sim.s + 14 + rnd() * 14 });
  }

  // ── 畫面上的數字和箭頭
  const combo = $('combo'), marks = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => { const d = document.createElement('div'); d.className = 'tgt'; $('marks').appendChild(d); return d; }), rings = [0, 1, 2].map(() => { const d = document.createElement('div'); d.className = 'hit'; $('marks').appendChild(d); return d; }), bads = [0, 1].map(() => { const d = document.createElement('div'); d.className = 'nope'; d.textContent = MGI18N.t('danger'); $('marks').appendChild(d); return d; }), hand = $('hand'), dash = $('dash'), loop = $('loop'); let cT = 0, mk = null, ps = '', ls = '', gT = 0;
  function hud(dt) {
    wb.style.left = sim.progress * 100 + '%'; dots.forEach((d, i) => { const v = sim.fish[i] ? 'ok' : i === sim.n ? 'now' : ''; if (d.className !== v) d.className = v; });
    if ((cT -= dt) <= 0) combo.classList.remove('on');
    const aim = sim.mode === 'aim', a = sim.paw0 + '/' + sim.paw; if (a !== ps) { ps = a; $('paws').innerHTML = [...Array(sim.paw0)].map((_, i) => `<i class="${i < sim.paw ? '' : 'no'}">${PAW}</i>`).join(''); }
    const l = sim.left + ',' + sim.lives + sim.q.id; if (l !== ls) { ls = l; $('left').innerHTML = remaining(sim.q.id === 'dock' ? 'left.winches' : 'left.obstacles', sim.left); $('left').classList.toggle('zero', !sim.left); $('life').lastChild.textContent = sim.lives > 20 ? '' : '×' + sim.lives; show('life', sim.lives < 20); }
    if (mk !== sim.mode) { mk = sim.mode; show('jump', mk === 'ready'); const pl = mk === 'aim' || mk === 'clear' || mk === 'fail'; show('paws', pl); show('moves', pl && (sim.n > 0 || sim.challenge)); show('left', pl); }
    // 每個要撞倒的頭上一個箭頭，近處能拍的有一圈光
    const sl = aim && sim.paws.find((p) => p.slam), gr = aim && sim.grab, zone = gr && gr.ok ? [gr.tx, gr.ts, C.crash] : sl ? [sl.slam.x, sl.slam.s, sl.slam.R] : null, noR = sim.q.id === 'slam' || sim.q.id === 'tail';
    let i = 0, r = 0, b = 0; if (aim) for (const p of sim.items) { if (p.st || p.held) continue; if (p.goal && i < marks.length) { const q = view.project(p.x, G.KINDS[p.k].h + 0.6, p.s, sim); if (q) { marks[i].className = zone && Math.hypot(p.x - zone[0], p.s - zone[1]) < zone[2] + p.r * 0.3 ? 'tgt hot' : 'tgt'; marks[i].style.opacity = 1; marks[i++].style.transform = `translate(${q.x.toFixed(1)}px,${(q.y - 6 - Math.abs(Math.sin(t * 4 + p.x)) * 7).toFixed(1)}px)`; } } else if (p.ammo && r < 3 && !noR && !sim.hold && !zone && sim.idle > 0.1) { const q = view.project(p.x, p.y, p.s, sim), z = view.project(p.x + p.r * 1.45, p.y, p.s, sim); if (q) { const R = Math.abs(z.x - q.x) * 2; rings[r].style.opacity = 0.55 + Math.sin(t * 5) * 0.35; rings[r].style.width = rings[r].style.height = R.toFixed(1) + 'px'; rings[r++].style.transform = `translate(${(q.x - R / 2).toFixed(1)}px,${(q.y - R / 2).toFixed(1)}px)`; } } else if (p.k === 'cuke' && b < 2) { const q = view.project(p.x, 10.2, p.s, sim); if (q) { bads[b].style.opacity = 1; bads[b++].style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)`; } } }
    for (; i < marks.length; i++) marks[i].style.opacity = 0; for (; r < 3; r++) rings[r].style.opacity = 0; for (; b < 2; b++) bads[b].style.opacity = 0;
    // 手指旁邊寫著現在讀到哪一招
    const f = aim && sim.paws.find((p) => p.dn && p.read && (!p.used || sim.t - p.used < 0.4)), m = f ? f.read : ''; if (m) { const x = (f.g[0] * view.h) / 2 + view.w / 2, y = view.h / 2 - (f.g[1] * view.h) / 2, go = (m === 'slam' && f.slam) || (m === 'toss' && gr && gr.ok); const k = m + (go ? 1 : 0); if (k !== rk) { rk = k; lab.className = 'on ' + m + (go ? ' rdy' : ''); lab.innerHTML = GLY[m] + `<b>${go ? lines(MGI18N.t('release', { move: MN[m] })) : MN[m]}</b><u></u>`; } lab.lastChild.style.transform = `scaleX(${f.rk.toFixed(2)})`; lab.style.transform = `translate(${clamp(x, 84, view.w - 84).toFixed(0)}px,${clamp(y - 96, 170, view.h - 170).toFixed(0)}px) translate(-50%,-50%)`; } else if (rk) { rk = ''; lab.className = ''; }
    const ck1 = sim.n + m + (sim.q.id); if (ck1 !== cs0) { cs0 = ck1; chips.forEach((d, i) => { const k = G.MOVES[i]; d.hidden = i > sim.n; d.className = m === k ? 'on' : sim.n < 4 && i === sim.n && i ? 'new' : ''; }); }
    demo(dt, aim);
  }
  // 示範的手：每招第一次出現的路口，或是卡關、停很久的時候
  function demo(dt, aim) {
    const D = { start: 'swipe', slam: 'slam', toss: 'toss', tail: 'tail' }[sim.q.id], need = aim && D && !sim.hold && !fing.size && !sim.acts.length && sim.idle > 0.4 && (sim.paw === sim.paw0 && sim.fails < 2 || idle > 5 || (sim.fails > 1 && idle > 2)) && sim.mt > (sim.n ? 1.2 : 1.6) && view.camK > 0.95; view.ghost = null;
    if (!need) { gT = 0; hand.style.opacity = 0; dash.style.opacity = 0; loop.style.opacity = 0; return; } gT += dt; const GL = sim.items.filter((p) => p.goal && !p.down), P = (x, y, s) => view.project(x, y, s, sim), H = (x, y, o, k = 1) => { hand.style.opacity = o; hand.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(2)})`; }, ez = (k) => k * k * (3 - 2 * k), line = (A, B, w) => { const dx = B.x - A.x, dy = B.y - A.y; dash.style.opacity = 0.95; dash.style.width = Math.max(0, Math.hypot(dx, dy) - w) + 'px'; dash.style.transform = `translate(${A.x}px,${A.y}px) rotate(${Math.atan2(dy, dx)}rad)`; }; let circ = 0; dash.style.opacity = 0;
    const am = sim.items.filter((p) => p.ammo && p.st === 0);
    if (D === 'swipe' && am.length && GL.length) { const mx = GL.reduce((a, p) => a + p.x, 0) / GL.length, ms = GL.reduce((a, p) => a + p.s, 0) / GL.length, e = am.sort((a, b) => Math.abs(a.x - mx) - Math.abs(b.x - mx))[0], A = P(e.x, e.y, e.s), B = P(mx, 3, ms), u = (gT % 1.5) / 1.5, k = ez(clamp((u - 0.12) / 0.5, 0, 1)), L = Math.hypot(B.x - A.x, B.y - A.y) || 1, S = Math.min(L * 1.1, view.h * 0.28) / L; H(A.x + (B.x - A.x) * S * (k - 0.25), A.y + (B.y - A.y) * S * (k - 0.25), u < 0.1 ? u * 10 : u > 0.72 ? Math.max(0, (0.86 - u) * 7) : 1); line(A, B, 20); }
    else if (D === 'slam' && GL.length) { const u = (gT % 2) / 2, x = GL.reduce((a, p) => a + p.x, 0) / GL.length, s = GL.reduce((a, p) => a + p.s, 0) / GL.length, A = P(x, 1, s), dn = u > 0.14 && u < 0.66; H(A.x, A.y, u < 0.12 ? u * 8 : u > 0.76 ? Math.max(0, (0.9 - u) * 7) : 1, dn ? 0.84 : 1.08); if (dn && u > 0.24) view.ghost = { x, s, R: C.slam[0] + (C.slam[1] - C.slam[0]) * clamp((u - 0.24) / 0.25, 0, 1) }; }
    else if (D === 'toss' && am.length && GL.length) { const u = (gT % 2.3) / 2.3, e = am[am.length - 1], x = GL.reduce((a, p) => a + p.x, 0) / GL.length, s = GL.reduce((a, p) => a + p.s, 0) / GL.length, A = P(e.x, e.y, e.s), k = ez(clamp((u - 0.16) / 0.3, 0, 1)), dn = u > 0.1 && u < 0.68, B = { x: A.x + ((e.x - x) / 42) * view.h * 0.5, y: A.y + view.h * 0.19 }; H(A.x + (B.x - A.x) * k, A.y + (B.y - A.y) * k, u < 0.1 ? u * 10 : u > 0.76 ? Math.max(0, (0.9 - u) * 7) : 1, dn ? 0.86 : 1.08); if (dn) line(A, { x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k }, 0); if (k > 0.6 && u < 0.72) view.ghost = { x, s, R: C.crash, e: { x: e.x, y: e.y, s: e.s } }; }
    else if (D === 'tail') { const u = (gT % 1.9) / 1.9, R = view.h * 0.085, cx = view.w / 2, cy = view.h * 0.56, a = -1.57 + ez(clamp((u - 0.08) / 0.66, 0, 1)) * 7; H(cx + Math.cos(a) * R, cy + Math.sin(a) * R, u < 0.08 ? u * 12 : u > 0.78 ? Math.max(0, (0.9 - u) * 8) : 1); loop.style.width = loop.style.height = R * 2 + 'px'; loop.style.transform = `translate(${cx - R}px,${cy - R}px)`; circ = 0.95; }
    loop.style.opacity = circ;
  }
  function mix() { const ti = state === 'title', m = sim.mode; return { music: ti ? 'title' : state === 'over' || m === 'over' ? 'none' : state === 'result' || m === 'win' ? 'win' : sim.s >= G.LENGTH - 60 ? 'final' : 'run', drive: m === 'walk' ? 0.8 : clamp(0.25 + sim.chain * 0.12, 0, 0.8), purr: ti ? 0.5 : m === 'walk' ? 0.4 : 0.12, hum: 0, spray: 0, muffle: false }; }

  function frame(now) {
    requestAnimationFrame(frame); if (!last) last = now - 16; let dt = clamp((now - last) / 1000, 0.001, 0.1); const raw = now - last; last = now; if (state === 'pause') { if (stale) { stale = false; view.frame(0.001, sim, 'play'); } return; } t += dt; dt = Math.min(dt, 0.05);
    // 自動降畫質：連續 70 張平均太慢就降一級
    if (opt.q < 0) { if (pace.skip > 0) pace.skip--; else if (raw < 250) { pace.n++; pace.sum += raw; if (pace.n >= 70) { const a = pace.sum / pace.n; pace = { n: 0, sum: 0, skip: 0 }; if (a > 21.5 && opt.tier < G.TIERS.length - 1) { opt.tier++; view.quality(opt.tier); pace.skip = 40; } } } }
    slow = Math.max(0, slow - dt); finT = Math.max(0, finT - dt); ts += ((sim.hold ? 1 : slow > 0 ? 0.1 : finT > 0 ? 0.28 : 1) - ts) * Math.min(1, dt * 30); const gdt = dt * ts;
    if (state === 'play') { const n = Math.max(1, Math.ceil(gdt / G.DT)); for (let i = 0; i < n; i++) sim.step1(gdt / n); for (const e of sim.take()) on(e); quiet -= dt; watch(dt); hud(dt); runTips(dt); runCast(dt); if (resT > 0 && (resT -= dt) <= 0) sim.mode === 'win' ? result() : over(); }
    view.frame(gdt, sim, state === 'title' ? 'title' : 'play'); placeBubs(dt); au.update(mix());
  }
  function fit() { const w = document.documentElement.clientWidth || innerWidth, h = document.documentElement.clientHeight || innerHeight; if (view && (w !== view.w || h !== view.h)) { view.resize(w, h); if (sim) sim.aspect = w / h; drop(); stale = true; } }
  addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250));

  async function boot() {
    const bar = $('bar').firstChild, lt = $('lt'), rest = () => new Promise((r) => setTimeout(r, 0)), P = (v) => { bar.style.transform = `scaleX(${clamp(v, 0.02, 1)})`; };
    await rest(); if (globalThis.FontFace) { try { const f = new FontFace('Cat', 'url(font/cat.woff2)', { weight: '900' }); await Promise.race([f.load().then((x) => document.fonts.add(x)), new Promise((r) => setTimeout(r, 3500))]); } catch (e) {} } P(0.08);
    let gl = null; try { gl = document.createElement('canvas').getContext('webgl2'); } catch (e) {} if (!gl) { lt.textContent = MGI18N.t('unsupported'); $('bar').hidden = true; return; } { const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); }
    view = G.view = new G.View(canvas, opt); view.w = document.documentElement.clientWidth || innerWidth; view.h = document.documentElement.clientHeight || innerHeight; for (const p of view.load(seed, opt.level)) { P(0.08 + p * 0.6); await rest(); } key = seed; lt.textContent = MGI18N.t('stretch');
    au = G.au = new G.Audio(); au.on = opt.sound; let k = 0; for (const _ of au.bake()) { P(0.68 + Math.min(0.28, ++k * 0.012)); await rest(); }
    view.onStep = (v) => { if (state === 'play') { au.play('thud', 0.18 + 0.2 * v, { rate: 0.6, gap: 0.1 }); } }; view.resize(view.w, view.h); toTitle(); view.warm(sim); P(1); await rest(); $('load').style.opacity = 0; $('load').style.pointerEvents = 'none'; setTimeout(() => show('load', false), 700); requestAnimationFrame(frame);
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
    function applyInsets() {
      for (const side of ['top', 'right', 'bottom', 'left']) {
        document.documentElement.style.setProperty('--s' + side[0], (host.insets[side] || 0) + 'px');
      }
    }
    applyInsets();
    window.addEventListener('cabinetinsets', applyInsets);
  }
  G.api = { begin, on: () => state, get sim() { return sim; } };
  boot().catch((e) => { const b = $('err'); b.hidden = false; b.textContent = MGI18N.t('error.boot', { detail: String((e && e.message) || e).slice(0, 140) }); if (globalThis.console) console.error(e); });
})();
