// 開場、手指、改車、出門、驗車、單子和聲音。把規則、畫面和聲音接在一起。
(function () {
  if (!window.grandpaDeliveryHud || MGI18N.contentVersions?.['grandpa-scooter.zh-Hant'] !== 'delivery-1' || (MGI18N.lang==='en'&&MGI18N.contentVersions?.['grandpa-scooter.en']!=='delivery-1')) { if (typeof showLoadError==='function') showLoadError(); return; }
  window.grandpaDelivery = true;
  const G = globalThis.G, D = G.D, $ = (id) => document.getElementById(id), clamp = G.clamp, rnd = Math.random, { t: tr, get: words } = MGI18N;
  const store = { get(k, d) { try { const v = localStorage.getItem('gs-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('gs-' + k, JSON.stringify(v)); } catch (e) {} } };
  const coarse = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory || 4;
  const opt = (G.opt = { calm: !!store.get('calm', matchMedia('(prefers-reduced-motion: reduce)').matches), sound: store.get('sound', true) !== false, q: store.get('q', -1), tier: 1 }); opt.tier = opt.q >= 0 ? opt.q : coarse ? (mem >= 6 ? 1 : 2) : 0;
  const canvas = $('view'), over = $('over'), save = { medals: store.get('medals', {}) || {}, builds: store.get('builds', {}) || {}, far: store.get('far', 0) || 0, seen: store.get('seen', 0) };
  let delivery = null, lastDelivery = -1, deliveryQueue = [];
  let view, hud, au, state = 'load', menu = false, L = G.LEVELS[0], sel = 0, build, lift, S = {}, R = null, C = null, sh = null, wipe = null, card = null, last = 0, ts = 1, slow = 0, slowTo = 1, endT = 0, fails = {}, roads = {}, pace = { n: 0, sum: 0, skip: 90 }, later = [], quiet = 0, nudge = null, stale = 0;
  const buzz = (p) => { if (opt.calm) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }, after = (sec, f) => later.push([sec, f]), hold = (sec, to) => { slow = sec; slowTo = to; };
  const used = {}, line = (A, k) => { used[k] = used[k] == null ? (rnd() * A.length) | 0 : used[k] + 1; return A[used[k] % A.length]; };
  const openTo = () => { let n = 0; while (n < G.LEVELS.length - 1 && (save.medals[G.LEVELS[n].id] || 0) & 1) n++; return n; };

  // ── 說話
  const MOUTH = {
    meng: () => { if (state === 'ride' || state === 'end') { const f = view.fallen.find((q) => q.who === 'meng'); if (f) return view.project(f.x, f.y + 0.7); const p = R.pos(-0.05, 1.95); return view.project(p[0], p[1]); } return view.project(-0.05, 1.95); },
    back: () => { const f = view.fallen.find((q) => q.who !== 'meng'); if (f) return view.project(f.x, f.y + 0.7); const p = R.pos(-0.75, 1.85); return view.project(p[0], p[1]); },
    agong: () => { const a = view.gar.agong.position; return view.project(a.x, 1.62, a.z); }, cop: () => view.project(C ? C.copX : 0, 2.0, 1), fin: () => { const p = view.bike.root.position; return view.project(p.x + 0.2, p.y + 2.1); }, fin2: () => { const p = view.bike.root.position; return view.project(p.x - 0.9, p.y + 1.9); },
  };
  const VO = { meng: [1.15, 0.26], ama: [1.42, 0.26], agong: [0.78, 0.32], cop: [0.92, 0.3] };
  function say(who, s, d = 2.2, at) { if (!s) return; hud.say(who, s, MOUTH[at || (who === 'ama' || (who === 'agong' && (state === 'ride' || state === 'end')) ? 'back' : who)], d); $('live').textContent = s; const v = VO[who]; for (let i = 0; i < Math.min(5, Math.ceil(s.length / 2.6)); i++) au.play('blah', v[1], { at: au.later(i * 0.15), rate: v[0] + rnd() * 0.12 }); }
  const talk = (who, k, must) => { if (!must && quiet > 0) return; const A = G.SAY[who] && G.SAY[who][k]; if (!A) return; quiet = 1.6; say(who, line(A, who + k)); };
  // 車上兩個人輪流講
  const crew = (k, must) => talk((L.who === 'ama' || L.who === 'agong') && rnd() < 0.5 && G.SAY[L.who][k] ? L.who : 'meng', k, must);

  // ── 流程。鐵捲門拉下來、換場景、再拉上去
  function go(f) { if (wipe) return; wipe = { t: 0, f }; au.play('shutter', 0.7); drop(); }
  const relift = () => (lift = build.lift());
  function show() { // 標題上那台車
    const F = { ...G.FREE, who: null }, b = new G.Build(F); for (const [k, x, y, a, t] of [['sign', -0.7, 1.05, 0, 2], ['wing', -0.95, 1.5, 14, 2], ['neon', 0.1, 0.2, 180, 1], ['pipe', -0.92, 0.55, 168, 1], ['horn', 0.62, 0.75, 20, 1], ['ball', -0.95, 1.1, 90, 0]]) { const f = b.find({ k, a }, x, y, 0.8); if (f) { const i = b.add(k, f, a); b.tie(i, t); } } return [F, b];
  }
  function title() { delivery = null; state = 'title'; hud.t = 0; hud.hush(); later.length = 0; R = C = sh = null; menu = false; sel = Math.min(openTo(), G.LEVELS.length - 1); const [F, b] = show(); L = F; build = b; relift(); view.toShop(F, b); ts = 1; slow = 0; }
  function shop(fresh) { state = 'build'; menu = false; sh = C = R = null; endT = 0; later.length = 0; hud.hush(); ts = 1; slow = 0; S = { sel: -1, arm: null, drag: null }; if (fresh) build = new G.Build(L, delivery ? undefined : save.builds[L.id]); relift(); view.toShop(L, build); nudge = L.id === 'soy' && !build.list.length ? 'drag' : null; }
  function enter(l) { L = l; shop(true); if (!save.seen) { save.seen = 1; store.set('seen', 1); after(0.7, () => say('agong', tr('say.lend'), 3.4)); } else if (rnd() < 0.5) after(0.8, () => say('agong', words('say.shop')[(rnd() * 4) | 0], 2.4)); }
  function startDelivery() {
    if (!deliveryQueue.length) {
      deliveryQueue = [0,1,2];
      for (let i=2;i>0;i--) { const j=Math.floor(rnd()*(i+1)); [deliveryQueue[i],deliveryQueue[j]]=[deliveryQueue[j],deliveryQueue[i]]; }
      if (deliveryQueue[0]===lastDelivery) [deliveryQueue[0],deliveryQueue[1]]=[deliveryQueue[1],deliveryQueue[0]];
    }
    lastDelivery = deliveryQueue.shift();
    const base = G.LEVELS[lastDelivery];
    const road = base.road.map(([kind, length, ...rest]) => [kind, kind === 'flat' ? length + 2 + Math.floor(rnd()*4) : length, ...rest]);
    delivery = { base: base.id, counted: false };
    L = { ...base, id: 'delivery-' + base.id, name: tr('delivery.route', {name:base.name}), ask:tr('delivery.goal'), check:0, road, seed:1+Math.floor(rnd()*1e6) };
    delete roads[L.id];
    shop(true);
  }
  const keep = () => { if (delivery) return; save.builds[L.id] = build.save(); store.set('builds', save.builds); };
  function ride() {
    keep(); menu = false; sh = null; C = null; if (L.free && !L.seed) L.seed = 1 + ((rnd() * 1e6) | 0); R = new G.Ride(L, build.list, { road: roads[L.id] }); roads[L.id] = R.road; state = 'ride'; endT = 0; later.length = 0; hud.hush(); ts = 1; slow = 0; quiet = 0; S = { sel: -1 }; view.splashed = 0; view.toOut(L, R, build); R.big = 0; R.bt = 0; card = { t: 0, d: 1.7, a: L.free ? tr('card.free') : L.name, b: L.free ? (save.far ? tr('farthest.metres', { value: save.far }) : tr('card.freeNote')) : L.ask }; au.play('whoosh', 0.6, { i: 0 }); buzz([20, 30, 40]); after(1.6, () => crew('start', true)); nudge = null;
  }
  const FR = words('end');
  function why(r) { // 為什麼沒到，下一次可以改什麼
    const g = R.road.F.gaps.find((q) => R.x > q[0] - 2 && R.x < q[1] + 2), a = Math.atan2(Math.sin(R.a), Math.cos(R.a)); let left = Math.max(1, Math.ceil(R.road.goal - R.x)), k = 'any', short = null; if (r === 'pit') { short = g ? Math.max(0.3, g[1] - Math.min(R.x, g[1])) : null; k = short !== null && short < 1.6 ? 'far' : a < -0.6 ? 'nose' : a > 0.9 ? 'tail' : 'slow'; } else if (r === 'crash') k = Math.abs(R.a) > 7 ? 'flip' : R.a > 0 ? 'back' : 'front'; else if (r === 'stuck') { const s = R.road.h(R.x + 1) - R.road.h(R.x - 1); k = s > 0.25 ? 'up' : 'flat'; }
    return { k, short, left };
  }
  async function submitDistance(cm) {
    try { await globalThis.GameCabinet?.submit('grandpa-scooter', cm, { board: 'main' }); }
    catch (error) { console.warn('Score unavailable', error); }
  }
  function after0() { // 騎完了，看要給哪一張單子
    const r = R.over, lost = R.P.filter((q) => !q.on).length;
    if (delivery) {
      const kept = R.P.filter(q => q.on).length, good = r === 'win' && kept > 0;
      if (good && !delivery.counted) { delivery.counted = true; store.set('deliveries', (store.get('deliveries',0) || 0)+1); }
      state = 'end';
      sh = { h: tr(good ? 'delivery.won' : 'delivery.missed'), good, big: tr('delivery.kept',{count:kept}), rows:[[tr('row.lost'),tr('parts',{count:lost})],[tr('delivery.total'),String(store.get('deliveries',0))]], tip:good ? '' : tr('delivery.goal'), b1:['redo',tr('tweak')], b2:[['again',tr('again')],['delivery',tr('delivery.new')],['title',tr('back')]] };
      au.play(good ? 'cheer' : 'sad', 0.6); return;
    }
    if (L.free) { const m = Math.max(0, Math.round(R.maxX)), rec = m > save.far; if (rec) { save.far = m; store.set('far', m); } state = 'end'; sh = { h: rec ? tr('record') : FR[r] || tr('end.other'), good: rec, big: tr('rode', { value: m }), rows: [[tr('row.high'), tr('metres', { value: R.maxH.toFixed(1) })], [tr('row.air'), tr('seconds', { value: R.bigAir.toFixed(1) })], [tr('row.lost'), lost ? tr('parts', { count: lost }) : tr('parts.none')], [tr('row.record'), tr('metres', { value: save.far })]], b1: ['redo', tr('tweak')], b2: [['again', tr('again')], ['title', tr('back')]] };
      const cm = R.endCm;
      if (Number.isSafeInteger(cm) && MGI18N.boardLabels === 'grandpa-scooter') {
        sh.ranked = true;
        sh.board = tr('board.distance', { value: (cm / 100).toFixed(2) });
        if (cm >= 1 && cm <= 134000 && !R.submitted && !globalThis.G_RIG) {
          R.submitted = true;
          submitDistance(cm);
        }
      }
      au.play(rec ? 'cheer' : 'sad', 0.6); return;
    }
    if (r !== 'win') { fails[L.id] = (fails[L.id] || 0) + 1; const F = G.FAIL[r], w = why(r), last = lost ? R.P.find((q) => !q.on) : null; state = 'end'; let tip = F.tip[w.k] || Object.values(F.tip)[0]; if (lost >= 1 && last.lost === 'shaken' && r !== 'dogs') tip = tr('tip.off', { name: last.d.name }); if (!R.P.length) tip = L.id === 'hill' ? tr('tip.stockHill') : tr('tip.stock'); const ad = G.adviceText(L, build); if (ad) tip = tr('grandpa', { text: ad }); sh = { h: line(F.h, 'f' + r), big: w.short !== null ? tr('short.gap', { value: w.short.toFixed(1) }) : r === 'home' || r === 'dogs' ? F.w : tr('short.goal', { text: F.w, value: w.left }), tip, b1: ['redo', tr('tweak')], b2: [['again', tr('again.same')]] }; if (MGI18N.boardLabels === 'grandpa-scooter') sh.board = tr('board.trip'); if (fails[L.id] >= 2) sh.b2.push(['help', tr('help')]); au.play('sad', 0.55); return; }
    fails[L.id] = 0; L.got = 1 | (R.swag >= L.swag ? 2 : 0) | (!L.check && !lost ? 4 : 0);
    if (L.check) { if (R.P.some((q) => q.on)) { award(); go(check); return; } L.got |= 4; } slip();
  }
  const award = () => { save.medals[L.id] = (save.medals[L.id] || 0) | L.got; store.set('medals', save.medals); };
  function slip(note) { // 到了的單子
    award(); state = state === 'check' ? 'check' : 'end'; const i = G.LEVELS.indexOf(L), nx = G.LEVELS[i + 1], lost = R.P.filter((q) => !q.on).length, pass = L.got & 4; sh = { h: note ? (pass ? tr('star.check') : tr('ticket')) : line(G.WINH, 'win'), good: !!pass || !note, big: note || '', stars: [[1, tr('star.there')], [L.got & 2, tr('star.swag', { goal: L.swag })], [pass, L.check ? tr('star.check') : tr('star.keep')]], rows: [[tr('row.high'), tr('metres', { value: R.maxH.toFixed(1) })], [tr('row.air'), tr('seconds', { value: R.bigAir.toFixed(1) })], [tr('row.lostRoad'), lost ? tr('parts', { count: lost }) : tr('parts.none')]], b1: nx ? ['next', tr('next')] : ['title', tr('back')], b2: [['redo', tr('tweak')]], ding: (k) => { au.play('ding', 0.7, { rate: 1 + k * 0.2 }); buzz(18); } }; if (MGI18N.boardLabels === 'grandpa-scooter') sh.board = note ? tr('board.check') : tr('board.trip'); if (note && !pass) sh.b2.push(['recheck', tr('check.recheck')]); sh.b2.push(nx ? ['title', tr('back')] : ['free', tr('free.short')]);
  }

  // ── 驗車
  function check() {
    hud.hush(); later.length = 0; sh = null; state = 'check'; view.toShop(L, build); view.mode = 'check'; ts = 1; slow = 0; const items = build.list.map((q, i) => ({ k: q.k, x: q.x, y: q.y, a: q.a, tie: q.tie, t0: q.tie, p: q.p, i, st: R.P[i].on ? 'bike' : 'gone', hx: q.x, hy: q.y })), n = items.filter((q) => q.st === 'bike').length, max = clamp(12 + n * 3.5, 16, 30); C = { st: 'hide', left: max, max, items, held: -1, press: -1, pt: 0, need: 0, over: null, touched: false, copX: 4.6, walk: false, look: false, id: null, tick: 0 }; view.gar.lockMood = 0; au.play('whistle', 0.5); after(0.5, () => say('agong', tr('say.cop'), 2.6));
  }
  const spotAt = (x, y) => { let b = null, bd = 1e9; for (const id in G.SPOTS) { const s = G.SPOTS[id], a = view.project(s.at[0] - s.h[0], s.at[1] + s.h[1], s.z), c = view.project(s.at[0] + s.h[0], s.at[1] - s.h[1], s.z), m = 14, dx = Math.max(a[0] - m - x, 0, x - c[0] - m), dy = Math.max(a[1] - m - y, 0, y - c[1] - m); if (!dx && !dy) { const d = Math.hypot(x - (a[0] + c[0]) / 2, y - (a[1] + c[1]) / 2); if (d < bd) { bd = d; b = id; } } } return b; };
  function grab(x, y, id) {
    let i = -1, bd = 1e9; const u = hud.u; C.items.forEach((q, n) => { if (q.st !== 'spot') return; const m = view.bike.parts[n], p = view.project(m.position.x, m.position.y, m.position.z), d = Math.hypot(p[0] - x, p[1] - y); if (d < 46 * u && d < bd) { bd = d; i = n; } }); const w = view.pick(x, y, 0); let b = -1, e = 1e9; C.items.forEach((q, n) => { if (q.st !== 'bike') return; const d = G.PARTS[q.k], c = Math.cos(q.a * D), s = Math.sin(q.a * D), dx = w[0] - q.x, dy = w[1] - q.y, lx = dx * c + dy * s, ly = -dx * s + dy * c, hx = d.kind === 'rod' ? d.len / 2 : d.r || d.hx, hy = d.free ? 0.25 : d.kind === 'rod' ? 0.04 : d.r || d.hy, o = Math.hypot(Math.max(0, Math.abs(lx) - hx), Math.max(0, Math.abs(ly) - hy)), k = o + Math.hypot(lx / hx, ly / hy) * 0.03; if (o * view.ppm < 30 * u && k < e) { e = k; b = n; } });
    if (b >= 0) { const kid = C.items.findIndex((q) => q.p === b && q.st === 'bike'); if (kid >= 0) { hud.float(tr('check.above'), C.items[b].x, C.items[b].y + 0.3, { size: 18, d: 1.2 }); au.play('clank', 0.4, { i: 2 }); b = kid; if (C.items.some((q) => q.p === kid && q.st === 'bike')) return; } const q = C.items[b]; Object.assign(C, { press: b, pt: 0, need: G.TIES[q.tie].off, id, touched: true }); q.shake = 1; au.play(G.TIES[q.tie].id, 0.7); if (!C.need) take(b, x, y); }
    else if (i >= 0) { Object.assign(C, { press: i, id, touched: true }); view.gar.pull(C.items[i].k); take(i, x, y); }
  }
  function take(i, x, y) { const q = C.items[i]; q.shake = 0; q.st = 'held'; q.done = 0; q.pt = 0; q.spot = null; C.held = i; au.play('pop', 0.35, { rate: 1.3 }); buzz(18); if (x !== undefined) carry(x, y); else if (C.fx !== undefined) carry(C.fx, C.fy); }
  function carry(x, y) { C.fx = x; C.fy = y; if (C.held < 0) return; const q = C.items[C.held], p = view.pick(x, y - 26 * hud.u, 0.9); q.hx = p[0]; q.hy = p[1]; C.over = spotAt(x, y - 13 * hud.u); }
  function letgo() { const i = C.held; if (C.press >= 0) C.items[C.press].shake = 0; C.press = -1; C.id = null; C.pt = 0; if (i < 0) return; const q = C.items[i]; C.held = -1; if (C.over) { const s = G.SPOTS[C.over], used2 = C.items.filter((o) => o.st === 'spot' && o.spot === C.over).map((o) => o.n); let n = 0; while (used2.includes(n)) n++; q.st = 'spot'; q.spot = C.over; q.n = n; q.done = 0; const ok = s.take.includes(q.k); au.play('plop', 0.7, { rate: ok ? 1.2 : 0.7 }); buzz(12); if (ok) { hud.float(tr('check.natural'), s.at[0], s.at[1] + s.h[1] + 0.22, { size: 19, d: 1 }); au.play('ding', 0.4, { rate: 1.4 }); } else if (quiet <= 0) { quiet = 1.2; say('agong', words('say.odd')[(rnd() * 3) | 0], 1.7); } } else { q.st = 'back'; q.hx = q.x; q.hy = q.y; q.tie = 0; q.bt = 0; au.play('boing', 0.35); } C.over = null; }
  function cop() { // 警察伯伯走一圈
    if (C.st !== 'hide') return; for (const q of C.items) { q.shake = 0; if (q.st === 'held' || q.st === 'back') { q.st = 'bike'; } } C.held = C.press = -1; C.st = 'cop'; C.bad = 0; hud.hush(); au.play('whistle', 0.6); const T = (C.todo = [{ x: 1.7, s: G.COP.hi, w: 1.6 }]);
    const ids = Object.keys(G.SPOTS).filter((id) => C.items.some((q) => q.st === 'spot' && q.spot === id)).sort((a, b) => G.SPOTS[b].at[0] - G.SPOTS[a].at[0]); const right = []; for (const id of ids) { const A = C.items.filter((q) => q.st === 'spot' && q.spot === id), W = A.filter((q) => !G.SPOTS[id].take.includes(q.k)); for (const q of W) T.push({ x: clamp(G.SPOTS[id].at[0], -1.5, 1.5), s: G.COP.wrong[q.k], w: 1.5, bad: 1, q }); if (!W.length) right.push({ x: clamp(G.SPOTS[id].at[0], -1.5, 1.5), s: G.COP.right[A[0].k], w: 1.5 }); } T.push(...right.slice(0, 3)); T.sort((a, b) => b.x - a.x); for (const q of C.items) if (q.st === 'bike') T.push({ x: 0.9, s: G.COP.left[q.k], w: 1.5, bad: 2, q }); T.push({ x: 0.9, end: 1, w: 1.7 }); C.n = -1; C.wt = 0; step();
  }
  function step() { C.n++; C.told = false; C.wt = 0; }
  function patrol(dt) {
    const e = C.todo[C.n]; if (!e) return; const d = e.x - C.copX; if (Math.abs(d) > 0.05) { C.walk = true; C.look = false; C.copX += Math.sign(d) * Math.min(Math.abs(d), dt * 2.9); return; } C.walk = false; C.look = !e.end;
    if (!C.told) { C.told = true; if (e.bad) { C.bad += e.bad; au.play('clank', 0.5, { i: 2 }); view.gar.agong.mood('shock'); view.gar.lockMood = 1; if (e.q) { const m = view.bike.parts[e.q.i], p = m.getWorldPosition(new THREE.Vector3()); hud.float('！', p.x, p.y + 0.2, { size: 40, c: '#ff7a5c', d: 1.2 }); } buzz(30); } else view.gar.lockMood = 0; if (e.end) { const ok = C.bad <= 1; say('cop', ok ? line(C.items.some((q) => q.st === 'spot') ? [G.COP.ok[0]] : [G.COP.ok[1]], 'cok') : line(G.COP.bad, 'cbad'), 2.4); view.gar.lockMood = 0; if (ok) { au.play('cheer', 0.6); for (const x of [-1, 0, 1]) view.conf(x, 2.6, 34, 3); } else au.play('sad', 0.5); } else say('cop', e.s, 1.9); }
    C.wt += dt; if (C.wt > e.w) { if (e.end) { C.st = 'done'; const ok = C.bad <= 1; if (ok) L.got |= 4; else L.got &= ~4; slip(ok ? (C.bad ? tr('check.odd') : tr('check.clean')) : C.items.some((q) => q.st === 'bike') ? tr('check.onBike') : tr('check.wrong')); } else step(); }
  }

  // ── 結尾：阿公說換他騎
  function ending() { S.fin = 1; hud.hush(); after(0.8, () => say('agong', G.SAY.fin[0], 2.6)); after(3.6, () => { say('agong', G.SAY.fin[1], 1.7); }); after(5.2, () => { hud.hush(); view.startFin(); au.play('whoosh', 0.8, { i: 1 }); buzz([40, 30, 80]); }); after(6.5, () => { say('meng', tr('say.agong'), 1.8, 'fin2'); au.play('cheer', 0.8); view.conf(view.fx0 + 1, view.world.endY + 3, 90, 5); }); after(9.4, after0); }

  // ── 路上發生的事 → 聲音、台詞、停頓
  function on(e) {
    view.on(e); const P = (k, v, o) => au.play(k, v, o), t = e.t;
    if (t === 'land') { P('thud', clamp(e.v * 0.13, 0.15, 1)); if (e.v > 4) { P('clank', clamp(e.v * 0.06, 0, 0.7)); buzz(clamp(e.v * 5, 10, 60) | 0); if (R.big > 0.8) { crew('land'); hud.float(tr('seconds', { value: R.big.toFixed(1) }), e.x, e.y + 1.6, { size: 24 }); } R.big = 0; } }
    else if (t === 'scrape') P('clank', clamp(e.v * 0.1, 0.1, 0.5), { gap: 0.09, rate: 1.3 });
    else if (t === 'use') { if (e.k === 'horn') { P('horn', 1); buzz([60, 20, 60]); hud.float(tr('fx.horn'), ...R.pos(1.3, 1.5), { size: 40, d: 0.8, c: '#ffe27a' }); } else if (e.k === 'soda') { P('spray', 0.9); P('pop', 0.8); buzz([30, 20, 120]); hud.float(tr('fx.soda'), ...R.pos(-0.6, 1.9), { size: 36, d: 0.8, c: '#ffd9a0' }); } else { P('flap', 1); buzz(40); } }
    else if (t === 'beat') { P('boom', 0.7); buzz(12); } else if (t === 'flip') { P('flap', 1, { rate: 0.8 }); hud.float(tr('fx.flip'), ...R.pos(0, 2.6), { size: 28 }); }
    else if (t === 'loose') { P('clank', 0.35, { rate: 1.5 }); hud.float(tr('loose'), ...view.at(e.i), { size: 18, d: 0.9, c: '#ffd0a0' }); }
    else if (t === 'off') { P('boing', 0.9); P('pop', 0.6); buzz([40, 20, 40]); hold(0.16, 0.3); hud.float(tr(e.why === 'wind' ? 'off.wind' : e.why === 'torn' ? 'off.torn' : e.why === 'sign' ? 'off.sign' : 'off.shaken', { name: R.P[e.i].d.name }), e.x, e.y + 0.4, { size: 21, c: '#ffb09a', d: 1.9 }); if (!R.over) crew('off'); }
    else if (t === 'pop') { for (let i = 0; i < 6; i++) P('pop', 0.6, { at: au.later(i * 0.05), rate: 0.9 + i * 0.12 }); } else if (t === 'clang') { P('clank', 1, { i: 0, rate: 0.7 }); P('crash', 0.6); buzz(60); hold(0.12, 0.2); hud.float(tr('fx.clang'), e.x, e.y + 0.4, { size: 36, d: 0.8 }); }
    else if (t === 'bark') { for (let i = 0; i < 3; i++) P('bark', 0.7, { at: au.later(i * 0.24), i: i % 3, pan: 0.4 }); talk('meng', 'dogs', true); if (R.P.some((q) => q.on && q.k === 'horn' && q.left > 0)) nudge = 'horn'; } else if (t === 'dogrun') { P('bark', 0.5, { rate: 1.5, pan: 0.5 }); nudge = null; after(0.5, () => talk('meng', 'dogrun')); hud.float(e.bored ? tr('dogs.bored') : e.horn ? tr('dogs.horn') : tr('dogs.swag'), e.x, 1.6, { size: 24 }); }
    else if (t === 'clunk') P('clank', clamp(e.v * 0.07, 0.08, 0.5), { gap: 0.06, rate: e.k === 'boom' ? 0.6 : 1.1 });
    else if (t === 'crash') { P('crash', 1); P('thud', 1); P('boing', 0.5, { at: au.later(0.12) }); buzz([90, 30, 50]); hold(0.4, 0.22); hud.hush(); after(1.0, () => crew('crash', true)); }
    else if (t === 'end') { if (e.r === 'win') { P('cheer', 0.9); P('ding', 0.6, { rate: 1.3 }); buzz([30, 40, 30, 40, 80]); after(0.5, () => crew('win', true)); if (L.id === 'sea' && !L.free) { endT = 0; after(2.4, ending); } else endT = 2.1; } else { endT = e.r === 'crash' ? 2.3 : e.r === 'pit' ? 1.7 : 1.3; if (e.r === 'stuck') talk('meng', 'stuck', true); } }
  }
  function ridePlay(dt, gdt) {
    const over0 = R.over; R.step(gdt); for (const e of R.ev.splice(0)) on(e); if (view.splashed) { view.splashed = 0; au.play('splash', 1, { i: 2 }); buzz([80, 40, 40]); after(0.8, () => talk('meng', 'pit', true)); }
    if (!R.over) { if (R.airT > 0.7 && !R.big) { crew('air'); const h = R.y - Math.max(R.road.h(R.x), -3); if (h > 3 && !opt.calm) hold(0.55, 0.42); } if (R.airT > 0) R.big = Math.max(R.big, R.airT); }
    // 有汽水的話，上跳台之前阿公會喊
    if (!R.over && !R.cue) { const o = R.origin()[0], q = R.road.F.gaps.find((e) => o > e[0] - 13.5 && o < e[0] - 8); if (q && R.P.some((e) => e.on && e.k === 'soda' && e.left > 0)) { R.cue = q[0]; nudge = 'soda'; hud.float(tr('cue.soda'), 0.5, 0.42, { scr: 1, size: 34, d: 1.3 }); au.play('ding', 0.6); if (!opt.calm) hold(0.7, 0.5); } } else if (nudge === 'soda' && R.origin()[0] > R.cue - 4) nudge = null;
    if (!nudge && !R.over && L.id === 'sea' && R.airT > 1.2) nudge = 'broly'; if (endT > 0 && (endT -= dt) <= 0) after0();
  }

  // ── 手指
  const F = new Map(); let P0 = null; // P0：正在操作的那一隻
  const touchy = (e) => (e.pointerType === 'mouse' ? 0 : 1);
  const drop = () => { if (S.drag) cancel(); if (C && C.st === 'hide') { if (C.held >= 0) { C.over = null; letgo(); } else if (C.press >= 0) letgo(); } S.turning = false; F.clear(); P0 = null; hud && (hud.press = null); };
  function cancel() { const d = S.drag; S.drag = null; if (d && d.i >= 0 && d.back) { build.load(d.back); view.put(build); relift(); } }
  function down(e, x, y) {
    const m = hud.hit(x, y), u = hud.u; if (menu || sh || state === 'title' || state === 'ride' || state === 'end') { if (m) { hud.press = m; P0.b = m; if (m.startsWith('u:') && !menu) tap(m); } return; }
    if (state === 'build') { const r = hud.ring; if (r && S.sel >= 0 && Math.hypot(x - r.hx, y - r.hy) < 34 * u) { S.turning = true; P0.turn = 1; au.play('tick', 0.5); return; }
      if (m && m.startsWith('c:')) { const k = m.slice(2); P0.b = m; hud.press = m; P0.c = k; return; } if (m) { hud.press = m; P0.b = m; return; }
      const w = view.pick(x, y), i = S.arm ? -1 : build.hit(w[0], w[1], (26 * u) / view.ppm); P0.w = w; P0.i = i; return; }
    if (state === 'check') { if (m) { hud.press = m; P0.b = m; return; } if (C.st === 'hide') grab(x, y, P0.id); }
  }
  function startDrag(x, y) { // 從零件盤或從車上拿起來
    const p = P0; S.arm = null; if (p.c) { S.drag = { i: -1, k: p.c, a: G.PARTS[p.c].a0, ox: 0, oy: 0 }; hud.press = null; } else { const q = build.list[p.i], back = build.save(); S.drag = { i: p.i, k: q.k, a: q.a, ox: q.at[0] - p.w[0], oy: q.at[1] - p.w[1], skip: build.kids(p.i), back }; } S.sel = -1; nudge = nudge === 'drag' ? 'drag' : nudge; S.drag.fresh = 1; au.play('pop', 0.3, { rate: 1.5 }); buzz(12);
  }
  function drag(x, y) { const d = S.drag, u = hud.u, up = P0.touch * Math.min(58 * u, 10 + Math.hypot(x - P0.x0, y - P0.y0)), w = view.pick(x, y - up), wx = w[0] + d.ox, wy = w[1] + d.oy, f = y - up > hud.pl.panel[1] && hud.tall ? null : build.find({ k: d.k, a: d.a }, wx, wy, 0.5, d.skip); d.sx = x; d.sy = y - up; const was = d.f && d.f.p * 1000 + d.f.j; d.f = f; if (f && was !== f.p * 1000 + f.j) { au.play('tick', 0.45, { rate: 0.8 + f.j * 0.06 }); buzz(8); }
    if (d.i >= 0) { if (f) { build.move(d.i, f); view.put(build); d.pose = build.list[d.i]; d.ghost = null; d.hide = null; } else { d.pose = null; d.ghost = { k: d.k, x: wx, y: wy, a: d.a, on: 0, new: !d.hide }; d.hide = d.skip; } } else { const t = { k: d.k, a: d.a }; if (f) build.seat(t, f.p, f.j, f.u); else { t.x = wx; t.y = wy; } d.pose = t; d.ghost = Object.assign(d.ghost || { new: 1 }, { k: d.k, x: t.x, y: t.y, a: d.a, on: f ? 1 : 0 }); } }
  const TIE = ['tape', 'zip', 'bolt'];
  function put(k, f, a) { const i = build.add(k, f, a); view.put(build); relift(); const m = view.bike.parts[i]; if (m) m.pop = 0; view.hop = 1; S.sel = i; au.play('clank', 0.7); au.play(TIE[build.list[i].tie], 0.6, { at: au.later(0.08) }); buzz([20, 20, 30]); if (nudge === 'drag') nudge = 'go'; keep(); }
  function gone(i) { const q = build.list[i], n = build.remove(i); view.put(build); relift(); view.puff(q.x, q.y, 6, 0.3, [1, 0.95, 0.85], 1.4, 0.2); au.play('boing', 0.45); S.sel = -1; keep(); return n; }
  function spin(i, a, dir) { // 轉。會撞到就跳到下一格
    const q = build.list[i], a0 = q.a, T = build.kids(i), bad = () => [...T].some((n) => build.clash(build.list[n], T)); a = Math.round(a / 15) * 15; for (let k = 0; k < (dir ? 23 : 1); k++) { build.turn(i, a + k * 15 * (dir || 0)); if (!bad()) { if (build.list[i].a !== a0) { au.play('tick', 0.7); buzz(8); view.put(build); relift(); } return true; } } build.turn(i, a0); return false; }
  function move(x, y) {
    const p = P0; if (!p) return; if (p.turn) { const r = hud.ring; if (r) { const a = Math.atan2(r.y - y, x - r.x) / D; if (Math.round(a / 15) * 15 !== p.la) { p.la = Math.round(a / 15) * 15; spin(S.sel, a); } } return; }
    if (S.drag) return drag(x, y); if (state === 'build' && !menu && (p.c || p.i >= 0) && Math.hypot(x - p.x0, y - p.y0) > (p.touch ? 9 : 4) * hud.u) { startDrag(x, y); return drag(x, y); }
    if (state === 'check' && C.st === 'hide' && C.id === p.id) { if (C.held < 0 && C.press >= 0) { C.fx = x; C.fy = y; } else carry(x, y); return; } if (p.b) hud.press = hud.hit(x, y, 12, p.b) ? p.b : null;
  }
  function up(x, y) {
    const p = P0; P0 = null; const pr = hud.press; hud.press = null; if (!p) return; if (p.turn) { S.turning = false; keep(); return; }
    if (S.drag) { const d = S.drag; S.drag = null; if (d.i < 0) { if (d.f) put(d.k, d.f, d.a); else { au.play('boing', 0.3); if (d.sy < hud.pl.panel[1] || !hud.tall) hud.float(tr('cannot'), x / hud.w, (y - 60) / hud.h, { scr: 1, size: 18, d: 1.1, c: '#ffd0a0' }); } } else if (d.f) { S.sel = d.i; view.bike.parts[d.i].pop = 0; view.hop = 0.6; relift(); au.play('clank', 0.6); buzz(16); keep(); } else gone(d.i); return; }
    if (state === 'check' && C && C.id === p.id) return letgo(); if (p.b) { if (pr && !p.b.startsWith('u:')) tap(p.b); return; }
    if (state === 'build' && !menu) { if (S.arm) { const w = view.pick(x, y), k = S.arm, f = build.find({ k, a: G.PARTS[k].a0 }, w[0], w[1], 0.6); if (f) { S.arm = null; put(k, f, G.PARTS[k].a0); } else { hud.float(tr('hint.bright'), x / hud.w, y / hud.h, { scr: 1, size: 18, d: 1.1 }); au.play('boing', 0.3); } } else if (p.i >= 0) { S.sel = S.sel === p.i ? -1 : p.i; au.play('click', 0.6); view.bike.parts[p.i].pop = 0; } else S.sel = -1; }
  }
  // 按鈕
  function tap(id) {
    if (!id.startsWith('u:')) au.play('click', 0.7); const [a, b] = id.split(':');
    if (a === 'opt' || a === 'pause') { menu = true; return; } if (a === 'resume') { menu = false; last = 0; return; }
    if (a === 'snd') { opt.sound = !opt.sound; store.set('sound', opt.sound); au.mute(opt.sound); return; } if (a === 'calm') { opt.calm = view.calm = !opt.calm; store.set('calm', opt.calm); return; }
    if (a === 'q') { opt.q = +b; store.set('q', opt.q); opt.tier = opt.q < 0 ? (coarse ? 2 : 1) : opt.q; view.quality(opt.tier); pace = { n: 0, sum: 0, skip: 30 }; return; }
    if (a === 'quit' || a === 'title' || a === 'back') return go(title); if (a[0] === 'L' && a.length === 2) { const i = +a[1]; if (i <= openTo()) sel = i; else hud.float(tr('locked.tap'), 0.5, 0.5, { scr: 1 }); return; }
    if (a === 'delivery') return go(startDelivery); if (a === 'go') return go(() => enter(G.LEVELS[sel])); if (a === 'free') return go(() => enter(G.FREE)); if (a === 'next') { const n = G.LEVELS[G.LEVELS.indexOf(L) + 1]; return go(() => enter(n)); }
    if (a === 'redo') { if (state === 'ride' && !R.over && R.t > 4 && !L.free && !delivery) fails[L.id] = (fails[L.id] || 0) + 1; return go(() => shop(false)); } if (a === 'again') return go(ride); if (a === 'recheck') return go(() => { L.got &= ~4; check(); C.hint = 1; C.left = C.max += 8; }); if (a === 'help') return go(() => { build = new G.Build(L); for (const [k, x, y, g, t] of G.HELP[L.id]) { const f = build.find({ k, a: g }, x, y, 0.6); if (f) build.tie(build.add(k, f, g), t); } fails[L.id] = 0; keep(); shop(false); nudge = 'go'; after(0.7, () => say('agong', tr('say.watch'), 2.6)); });
    if (a === 'u') { if (R && !R.over && R.use(+b)) { if (nudge === R.P[+b].k) nudge = null; } else au.play('tick', 0.4); return; }
    if (a === 'done') return cop();
    if (state !== 'build') return; if (a === 'ride') return go(ride); if (a === 'clear') { build = new G.Build(L); view.put(build); relift(); S.sel = -1; S.arm = null; au.play('boing', 0.6); keep(); return; }
    if (a === 'c') { S.arm = S.arm === b ? null : b; S.sel = -1; return; } if (a === 'ok') { S.sel = -1; return; } if (S.sel < 0) return; if (a === 't') { if (build.tie(S.sel, +b)) { au.play(TIE[+b], 0.8); view.put(build); view.bike.parts[S.sel].pop = 0; buzz(14); keep(); } return; } if (a === 'del') return void gone(S.sel); if (a === 'rl' || a === 'rr') { const s = a === 'rl' ? 1 : -1; spin(S.sel, build.list[S.sel].a + 15 * s, s); keep(); }
  }
  canvas.addEventListener('pointerdown', (e) => { if (state === 'load') return; e.preventDefault(); au.unlock(); if (e.pointerType === 'mouse' && e.button) return; const x = e.clientX, y = e.clientY; if (wipe) return; if (P0) { const m = hud.hit(x, y); if (m && m.startsWith('u:')) tap(m); return; } try { canvas.setPointerCapture(e.pointerId); } catch (q) {} P0 = { id: e.pointerId, x0: x, y0: y, i: -1, touch: touchy(e) }; down(e, x, y); });
  addEventListener('pointermove', (e) => { if (P0 && e.pointerId === P0.id) { P0.x = e.clientX; P0.y = e.clientY; move(e.clientX, e.clientY); } });
  addEventListener('pointerup', (e) => { au && au.unlock(); if (P0 && e.pointerId === P0.id) { move(e.clientX, e.clientY); up(e.clientX, e.clientY); } }); addEventListener('pointercancel', (e) => { if (P0 && e.pointerId === P0.id) drop(); });
  addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  addEventListener('keydown', (e) => { if (state === 'load' || e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') { menu = !menu && !sh; last = 0; } else if (e.code === 'Space' && !menu) { e.preventDefault(); if (state === 'ride' && !R.over) { const q = R.P.find((o) => o.on && o.left > 0 && o.run <= 0); if (q) tap('u:' + q.i); } } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state === 'ride' || (state === 'check' && !sh)) menu = true; drop(); au && au.pause(true); } else { au && au.pause(false); last = 0; } });

  // 現在該有什麼聲音
  function mix() { const M = { title: 'shop', build: 'shop', ride: 'ride', end: 'none', check: 'check' }[state], r = state === 'ride' && R, v = r ? Math.hypot(R.vx, R.vy) : 0, live = r && !menu && (!R.over || R.over === 'win'); return { music: sh ? (state === 'check' || (R && R.over === 'win') ? 'shop' : 'none') : r && R.over ? (R.over === 'win' ? 'win' : 'none') : M, drive: r ? clamp(R.swag / 110 + (R.airT > 0.4 ? 0.3 : 0), 0, 1) : 0, eng: live ? (R.over ? 0.3 : 0.55 + R.gas * 0.4) * (R.pow > 1 ? 1.5 : 1) : 0, rev: live ? (0.75 + v * 0.055 + (R.any ? 0 : 0.35)) * (R.pow > 1 ? 0.72 : 1) : 0.75, fan: live && R.P.some((q) => q.on && q.k === 'fan') ? 1 : 0, wind: live ? clamp((v - 7) / 14, 0, 1) : 0, rattle: live && R.any ? clamp(Math.max(0, ...R.P.map((q) => (q.on ? q.load : 0))) - 0.35, 0, 1) : 0, muffle: menu }; }

  function frame(now) {
    requestAnimationFrame(frame); if (!last) last = now - 16; const raw = now - last; let dt = clamp(raw / 1000, 0.001, 0.05); last = now;
    // 自動降畫質：連續 70 張平均太慢就降一級
    if (opt.q < 0 && !wipe) { if (pace.skip > 0) pace.skip--; else if (raw < 250) { pace.n++; pace.sum += raw; if (pace.n >= 70) { const a = pace.sum / pace.n; pace = { n: 0, sum: 0, skip: 0 }; if (a > 21.5 && opt.tier < G.TIERS.length - 1) { opt.tier++; view.quality(opt.tier); pace.skip = 40; } } } }
    slow = Math.max(0, slow - dt); ts += ((slow > 0 ? slowTo : 1) - ts) * Math.min(1, dt * 26); const run = !menu, gdt = run ? dt * ts : 0; quiet -= gdt;
    if (run && !(wipe && wipe.t < 0.3)) { for (let i = later.length - 1; i >= 0; i--) if (later[i] && (later[i][0] -= dt) <= 0) { const f = later.splice(i, 1)[0][1]; f(); } if (state === 'ride' || state === 'end') ridePlay(dt, gdt); else if (state === 'check') { if (C.st === 'hide' && !wipe) { C.left -= dt; const s = Math.ceil(C.left); if (s !== C.tick) { C.tick = s; if (s <= 5 && s > 0) { au.play('tick', 0.8); buzz(10); } } if (C.press >= 0 && C.held < 0) { C.pt += dt; if (C.need > 0.6 && ((C.pt * 7) | 0) !== C.bz) { C.bz = (C.pt * 7) | 0; buzz(8); } if (C.pt >= C.need) take(C.press); } for (const q of C.items) if (q.st === 'back' && (q.bt += dt) > 0.3) q.st = 'bike'; if (C.left <= 0) cop(); } else if (C.st === 'cop' && !wipe) patrol(dt); } }
    if (wipe) { wipe.t += Math.min(dt, 0.034); if (wipe.f && wipe.t >= 0.3) { const f = wipe.f; wipe.f = null; f(); pace.skip = Math.max(pace.skip, 20); last = 0; } if (wipe.t > 0.72) wipe = null; } if (card && run && (card.t += dt) > card.d) card = null;
    // 先算介面留給 3D 的位置，再畫 3D，最後畫字（字要用同一格的鏡頭）
    const d = S.drag, o = state === 'check' ? { chk: C } : state === 'ride' || state === 'end' ? {} : { build, ghost: d && d.ghost, hide: d && d.hide };
    hud.begin(dt); view.rect = hud.rect; view.frame(menu ? 0 : gdt || 0.0001, o); draw(); au.update(mix());
  }
  // 回電動間是真的連結，只在標題出現，疊在 hud 留給它的那一格上
  let homeAt = '';
  function home() { const a = $('home'), k = hud.home.map((v) => Math.round(v)).join(); if (k === homeAt) return; homeAt = k; const [x, y, w, h, f] = hud.home; a.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;font-size:${f}px`; }
  function draw() {
    const off = state !== 'title' || menu || !!wipe; if (off !== $('home').hidden) $('home').hidden = off; const lang = $('language'); if (lang) lang.hidden = off || !lang.lang;
    if (state === 'title') hud.title({ medals: save.medals, open: openTo(), sel, far: save.far }), hud.floats(), home(); else if (state === 'build') { hud.build({ L, build, lift, sel: S.sel, arm: S.arm, drag: S.drag, turning: S.turning, hint: nudge, guide: fails[L.id] > 0 ? G.advice(L, build) : null }); hud.floats(); } else if (state === 'check') { if (sh) hud.talk(); else hud.check({ chk: C }); } else { if (sh) hud.floats(); else hud.ride({ ride: R, L, far: save.far, nudge }); if (card && state === 'ride') hud.card(card); }
    if (sh) { hud.btn.length = 0; hud.sheet(sh); if (hud.tall && state !== 'check') hud.rect = [0, 0, hud.w, hud.h * 0.5]; } if (menu) { hud.btn.length = 0; hud.options({ ...opt, home: state === 'title' || state === 'build' || state === 'check' }); } if (wipe) shutter(wipe.t);
  }
  // 鐵捲門
  function shutter(t) { const g = hud.x, w = hud.w, h = hud.h, k = t < 0.3 ? G.UI.ease(t / 0.28) : 1 - clamp((t - 0.38) / 0.32, 0, 1) ** 2, y = h * k; if (k <= 0) return; const s = 22 * hud.u; g.fillStyle = '#2f7a70'; g.fillRect(0, 0, w, y); for (let q = y % s; q < y; q += s) { g.fillStyle = 'rgba(6,30,28,.42)'; g.fillRect(0, q - 4 * hud.u, w, 4 * hud.u); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, q, w, 3 * hud.u); } g.fillStyle = '#17403c'; g.fillRect(0, y - 13 * hud.u, w, 13 * hud.u); if (y > 80) hud.txt(tr('shop'), w / 2, y - h * 0.5, 44 * hud.u, { c: '#ffcb2e', l: '#14302e', lw: 6 * hud.u }); }

  function inset() { const f = (k) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;visibility:hidden;height:var(${k})`; document.body.appendChild(d); const v = parseFloat(getComputedStyle(d).height) || 0; d.remove(); return v; }; return [f('--st'), f('--sr'), f('--sb'), f('--sl')]; }
  function fit(force) { const w = document.documentElement.clientWidth || innerWidth, h = document.documentElement.clientHeight || innerHeight; if (view && (force === true || w !== view.w || h !== view.h)) { drop(); view.size(w, h); hud.layout(w, h, Math.min(3, globalThis.devicePixelRatio || 1), inset()); view.jump = 1; } }
  addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250));

  async function boot() {
    const bar = $('bar').firstChild, lt = $('lt'), rest = () => new Promise((r) => setTimeout(r, 0)), P = (v) => { bar.style.transform = `scaleX(${clamp(v, 0.02, 1)})`; };
    await rest(); if (globalThis.FontFace) { try { const f = new FontFace('Agong', 'url(font/agong.woff2)', { weight: '900' }); await Promise.race([f.load().then((x) => document.fonts.add(x)), new Promise((r) => setTimeout(r, 3500))]); } catch (e) {} } P(0.08);
    if (!globalThis.G_RIG) { let gl = null; try { gl = document.createElement('canvas').getContext('webgl2'); } catch (e) {} if (!gl) { lt.textContent = tr('unsupported'); $('bar').hidden = true; $('lp').hidden = false; return; } const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); }
    view = G.view = new G.View(canvas, opt); hud = G.hud = new G.Hud(over); au = G.au = new G.Audio(); au.on = opt.sound; fit(true); for (const p of view.load()) { P(0.08 + p * 0.5); await rest(); } lt.textContent = tr('loading.sound'); for (const p of au.bake()) { P(0.6 + p * 0.25); await rest(); }
    // 路上先畫一張，免得第一次出門時頓一下
    L = G.LEVELS[0]; build = new G.Build(L); R = new G.Ride(L, []); roads[L.id] = R.road; hud.layout(view.w, view.h, hud.dpr, hud.si); hud.rect = [0, 0, view.w, view.h]; view.rect = hud.rect; view.toOut(L, R, build); view.frame(0.016, {}); P(0.93); await rest(); title(); hud.begin(0); draw(); view.rect = hud.rect; view.frame(0.016, { build }); P(1); await rest();
    $('load').style.opacity = 0; $('load').style.pointerEvents = 'none'; setTimeout(() => { $('load').hidden = true; }, 700); hud.t = 0; requestAnimationFrame(frame); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const b = $('err'); b.hidden = false; b.textContent = tr('contextLost'); });
  }
  G.api = { get state() { return state; }, get delivery() { return delivery; }, get R() { return R; }, get C() { return C; }, get S() { return S; }, get build() { return build; }, get L() { return L; }, get sh() { return sh; }, get wipe() { return wipe; }, get menu() { return menu; }, save, enter, ride, title, check: () => check(), roads };
  G.ready = boot().catch((e) => { const b = $('err'); b.hidden = false; b.textContent = tr('error.page', { detail: String((e && e.message) || e).slice(0, 120) }); G.bootErr = e; });
})();
