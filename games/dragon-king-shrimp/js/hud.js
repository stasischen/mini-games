// 畫在最上面那一層：現在該做的動作、線繃多緊、還剩幾條線、對話泡泡、示範的手。
(function () {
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
    if (!window.gameReady) {
      window.gameReady = import('./legacy.js').catch(mgLoadFailed);
      // Old main consumes View.load() one step at a time. Hold its first
      // texture step until the dictionary and all queued initializers finish.
      document.querySelector('script[src^="js/main.js"]').addEventListener('load', () => {
        if (!window.G.api) return;
        const view = window.G.View.prototype, load = view.load;
        let done = false, error;
        window.gameReady.then(() => { done = true; }, e => { error = e; });
        view.load = function* (...args) {
          while (!done) { if (error) throw error; yield 0; }
          view.load = load;
          yield* load.apply(this, args);
        };
      }, { once: true });
    }
  }
  const G = (globalThis.G = globalThis.G || {}), PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ez = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const INK = '#fff8e8', DK = '#0b1f26', GOLD = '#ffd13f', RED = '#ff4632', GRN = '#3fe08c', FN = '"Shrimp","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif', FT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
  const HAND = 'M30 8q8 0 8 9v24q14-4 17 2 12-2 14 5 10 0 10 11v10q0 21-19 24H42q-9 0-15-9L8 58q-4-7 3-10 6-2 11 4V17q0-9 8-9z';
  G.heat = (T) => (T < 0.62 ? mixc([63, 224, 140], [255, 209, 63], clamp((T - 0.45) / 0.2, 0, 1)) : mixc([255, 209, 63], [255, 60, 40], clamp((T - 0.62) / 0.25, 0, 1)));
  const mixc = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join(',')})`;
  G.Hud = class {
    constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.sp = new Map(); this.pops = []; this.bubs = []; this.t = 0; this.cT = 0; this.ck = ''; this.seen = {}; this.shT = 0; this.ins = [0, 0, 0, 0]; this.handT = 0; this.ban = null; this.tip = null; this.idle = 0; this.bar = 1; this.warm = 0; }
    size(w, h, dpr, ins) { this.w = w; this.h = h; this.d = Math.min(2, dpr || 1); this.cv.width = Math.round(w * this.d); this.cv.height = Math.round(h * this.d); this.ins = ins || [0, 0, 0, 0]; this.land = w > h; this.u = this.land ? clamp(h / 390, 0.8, 1.25) : clamp(w / 390, 0.82, 1.35); this.sp.clear(); }
    // 字先畫成小圖存起來，每一格只貼圖
    text(s, size, o = {}) {
      const col = o.col || INK, st = o.st ?? size * 0.2, sc = o.sc || DK, key = s + '|' + size + col + st + sc + (o.plain ? 1 : 0); let q = this.sp.get(key); if (q) return q; if (this.sp.size > 90) { const k = this.sp.keys().next().value; this.sp.delete(k); }
      const c = document.createElement('canvas'), x = c.getContext('2d'), f = o.plain ? `700 ${size * this.d}px ${FT}` : `900 ${size * this.d}px ${FN}`; x.font = f; const w = x.measureText(s).width, p = st * this.d + 3; c.width = Math.ceil(w + p * 2); c.height = Math.ceil(size * this.d * 1.36 + p * 2); x.font = f; x.textBaseline = 'middle'; x.lineJoin = 'round'; const y = c.height / 2;
      if (st) { x.lineWidth = st * 2 * this.d; x.strokeStyle = sc; x.strokeText(s, p, y); } x.fillStyle = col; x.fillText(s, p, y); q = { c, w: c.width / this.d, h: c.height / this.d, tw: w / this.d }; this.sp.set(key, q); return q;
    }
    put(q, x, y, k = 1, a = 1, rot = 0) { const c = this.x; if (a <= 0.01) return; c.globalAlpha = a; if (rot || k !== 1) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k); c.drawImage(q.c, -q.w / 2, -q.h / 2, q.w, q.h); c.restore(); } else c.drawImage(q.c, x - q.w / 2, y - q.h / 2, q.w, q.h); c.globalAlpha = 1; }
    rr(x, y, w, h, r) { const c = this.x; r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    // 粗箭頭，朝 a 的方向；三個一串往前跑
    arrows(x, y, a, s, col, run = 1, al = 1) { const c = this.x; c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round'; c.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const u = (i + ((this.t * 1.7 * run) % 1)) / 3, px = (u - 0.5) * s * 1.5; c.globalAlpha = al * Math.sin(u * PI); for (const [lw, cc] of [[s * 0.4, DK], [s * 0.23, col]]) { c.lineWidth = lw; c.strokeStyle = cc; c.beginPath(); c.moveTo(px - s * 0.17, -s * 0.36); c.lineTo(px + s * 0.17, 0); c.lineTo(px - s * 0.17, s * 0.36); c.stroke(); } } c.restore(); c.globalAlpha = 1; }
    spin(x, y, r, col) { const c = this.x, a = this.t * 5; c.lineCap = 'round'; for (const [lw, cc] of [[r * 0.42, DK], [r * 0.22, col]]) { c.lineWidth = lw; c.strokeStyle = cc; c.beginPath(); c.arc(x, y, r, a, a + 4.6); c.stroke(); const e = a + 4.6, ex = x + Math.cos(e) * r, ey = y + Math.sin(e) * r, d = e + PI / 2; c.beginPath(); c.moveTo(ex + Math.cos(d + 2.5) * r * 0.55, ey + Math.sin(d + 2.5) * r * 0.55); c.lineTo(ex, ey); c.lineTo(ex + Math.cos(d - 2.5) * r * 0.55, ey + Math.sin(d - 2.5) * r * 0.55); c.stroke(); } }
    spool(x, y, s, on) { const c = this.x; c.globalAlpha = on ? 1 : 0.32; c.fillStyle = DK; this.rr(x - s * 0.6, y - s * 0.6, s * 1.2, s * 1.2, s * 0.22); c.fill(); c.fillStyle = on ? GOLD : '#8a9a98'; this.rr(x - s * 0.46, y - s * 0.46, s * 0.92, s * 0.2, 2); c.fill(); this.rr(x - s * 0.46, y + s * 0.26, s * 0.92, s * 0.2, 2); c.fill(); c.fillStyle = on ? '#fff' : '#5f7270'; c.fillRect(x - s * 0.32, y - s * 0.22, s * 0.64, s * 0.44); c.strokeStyle = '#0b1f2666'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 3; i++) { const yy = y - s * 0.13 + i * s * 0.14; c.moveTo(x - s * 0.32, yy + 1.5); c.lineTo(x + s * 0.32, yy - 1.5); } c.stroke(); c.globalAlpha = 1; }

    pop(s, x, y, size, col) { this.pops.push({ s, x, y, size: Math.round(size * this.u), col, t: 0, r: (Math.random() - 0.5) * 0.24 }); if (this.pops.length > 4) this.pops.shift(); }
    banner(a, b, sec = 2) { this.ban = { a, b, t: 0, sec }; }
    say(who, s, at, sec) { const big = who === 'dragon'; this.bubs = this.bubs.filter((b) => (big ? b.who !== 'dragon' : b.who === 'dragon' || (b.who !== who && b.t < b.sec - 0.2))); this.bubs.push({ who, s, at, t: 0, sec: sec || 1.15 + s.length * 0.13 }); }
    tell(k, sec = 3.4) { if (G.TIPS[k]) this.tip = { s: G.TIPS[k], t: 0, sec }; }
    hush() { this.pops = []; this.bubs = []; this.ban = null; this.tip = null; }

    // 現在該做什麼，和手指有沒有做到
    need(s, g) {
      const c = s.cue, m = s.mode, a = g.touch ? g.lean : 0; if (!c || m === 'over') return null; const W = G.CUE, side = (d) => ({ k: d < 0 ? 'left' : 'right', dir: d, ok: a * d > 0.22, bad: g.touch && a * d < -0.22 });
      if (c === 'left' || c === 'right') { const d = c === 'left' ? -1 : 1, q = side(d); if (s.stage === 3) { q.k = d < 0 ? 'sl' : 'sr'; q.sub = 'bite'; } return q; }
      if (c === 'ready') return { k: 'ready', ok: !g.touch }; if (c === 'release') return { k: 'release', ok: !g.touch, bad: g.touch, hot: 1 };
      if (c === 'up') return { k: m === 'cast' ? 'cast' : m === 'haul' ? 'haul' : m, up: 1, hot: m !== 'cast' }; if (c === 'circle') return { k: 'circle', circ: 1, hot: 1 }; if (c === 'down') return { k: 'down', down: 1, ok: g.touch && g.drag > 0.5 };
      if (c === 'jump') return { k: 'jump', up: 1, hot: 1, ok: s.py > 0 };
      if (c === 'steer') { const r = s.rows.find((r) => r.k !== 'bonus' && !r.done && r.s > s.s && r.s - s.s < s.v * 1.5 && r.k !== 'low'); if (r) { const hit = (x) => r.block.some((b) => Math.abs(x - b * G.CFG.lane) < 1.45); if (hit(s.px + s.pvx * 0.1)) { let best = 9, bx = 0; for (let x = -G.CFG.street; x <= G.CFG.street; x += 0.2) if (!hit(x) && Math.abs(x - s.px) < best) { best = Math.abs(x - s.px); bx = x; } const d = Math.sign(bx - s.px) || 1; return { k: d < 0 ? 'sl' : 'sr', dir: d, ok: a * d > 0.22 }; } } return { k: 'hold', ok: g.touch, hold: 1 }; } return null;
    }

    draw(dt, o) {
      const c = this.x, { sim: s, gest: g } = o, w = this.w, h = this.h, u = this.u, [it, ir, ib, il] = this.ins, L = this.land; this.t += dt; const t = this.t; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, w, h); if (!s) return;
      if (o.play) { this.top(s, it, il, ir, u, L); this.gauge(s, g, dt, u, L); this.cue(s, g, dt, u, L, o.level); }
      // 泡泡
      for (const b of this.bubs) { b.t += dt; const a = Math.min(1, b.t / 0.1, (b.sec - b.t) / 0.18), p = a > 0 && b.at(); if (!p) continue; const big = b.who === 'dragon', fs = Math.round((big ? 21 : 17) * u), q = this.text(b.s, fs, { col: big ? '#7a1408' : '#17313a', st: 0, plain: !big }), bw = q.tw + 26 * u, bh = fs * 1.75, lo = it + (L ? 52 : 78) * u, X = clamp(p.x, il + 8 + bw / 2, w - ir - 8 - bw / 2), Y = clamp(p.y, lo + bh / 2, h * (L ? 0.6 : 0.66)), k = 0.7 + 0.3 * ez(b.t / 0.12); c.globalAlpha = a; c.save(); c.translate(X, Y); c.scale(k, k); c.fillStyle = big ? '#ffd13f' : '#fffdf4'; c.strokeStyle = big ? '#7a1408' : '#17313a'; c.lineWidth = big ? 3 : 2; const tx = clamp(p.x - X, -bw / 2 + 16, bw / 2 - 16); this.rr(-bw / 2, -bh / 2, bw, bh, 13 * u); c.stroke(); c.beginPath(); c.moveTo(tx - 8, bh / 2 - 2); c.lineTo(tx + (big ? 0 : 0), bh / 2 + 12 * u); c.lineTo(tx + 8, bh / 2 - 2); c.stroke(); this.rr(-bw / 2, -bh / 2, bw, bh, 13 * u); c.fill(); c.beginPath(); c.moveTo(tx - 7, bh / 2 - 2); c.lineTo(tx, bh / 2 + 9 * u); c.lineTo(tx + 7, bh / 2 - 2); c.fill(); c.drawImage(q.c, -q.w / 2, -q.h / 2 + 1, q.w, q.h); c.restore(); c.globalAlpha = 1; }
      this.bubs = this.bubs.filter((b) => b.t < b.sec);
      for (const p of this.pops) { p.t += dt; const k = p.t < 0.1 ? mix(0.4, 1.3, p.t / 0.1) : p.t < 0.2 ? mix(1.3, 1, (p.t - 0.1) / 0.1) : 1, a = p.t < 0.55 ? 1 : 1 - (p.t - 0.55) / 0.25, q = this.text(p.s, p.size, { col: p.col || GOLD, st: p.size * 0.16, sc: '#5a1206' }), hw = Math.min(w / 2, q.w / 2 + 6); this.put(q, clamp(p.x, hw, w - hw), clamp(p.y, it + 120 * u, h * 0.62) - p.t * 26, k, a, p.r); } this.pops = this.pops.filter((p) => p.t < 0.8);
      if (this.ban) { const b = this.ban; b.t += dt; const a = Math.min(1, b.t / 0.14, (b.sec - b.t) / 0.22), y = L ? h * 0.3 : h * 0.25; if (a > 0) { const f1 = Math.round((L ? 22 : 23) * u), f2 = Math.round((L ? 40 : 44) * u); if (b.a) this.put(this.text(b.a, f1, { col: GOLD }), w / 2, y - f2 * 0.86, 1, a); let z = f2; while (z > 24 && this.text(b.b, z).tw > w - il - ir - 36) z -= 3; this.put(this.text(b.b, z), w / 2, y, mix(0.75, 1, ez(b.t / 0.18)), a); } if (b.t > b.sec) this.ban = null; }
      if (this.tip) { const b = this.tip; b.t += dt; const a = Math.min(1, b.t / 0.15, (b.sec - b.t) / 0.25); if (a > 0 && o.play) { let z = Math.round(19 * u), q = this.text(b.s, z, { st: z * 0.22 }); while (z > 13 && q.tw > w - il - ir - 24) { z--; q = this.text(b.s, z, { st: z * 0.22 }); } this.put(q, w / 2, L ? h - ib - 18 * u : h - ib - 190 * u, 1, a); } if (b.t > b.sec) this.tip = null; }
    }

    // 最上面：這一關離成功還有多遠，和剩下的線
    top(s, it, il, ir, u, L) {
      const c = this.x, n = s.stage, x = il + 14, y = it + 12, W = Math.min(this.w - il - ir - 14 - 72, L ? 330 * u : 560), v = n === 1 ? s.stam / 100 : n === 2 ? clamp((s.D - G.CFG.near) / (G.CFG.far - G.CFG.near), 0, 1) : 1 - s.wraps / s.L.wraps; this.bar += (v - this.bar) * 0.16; const nm = n === 1 ? MGI18N.t('power') : n === 2 ? MGI18N.t('distance') : MGI18N.t('mouth'), f = Math.round(17 * u);
      const q = this.text(nm, f, { st: f * 0.2 }); c.drawImage(q.c, x - 5, y - 6, q.w, q.h); const rt = n === 1 ? (s.hp > 0 ? MGI18N.t('flicks', { hp: s.hp }) : MGI18N.t('up')) : n === 2 ? MGI18N.t('metres', { value: Math.max(0, Math.round((s.D - G.CFG.near) * 2)) }) : MGI18N.t('circles', { wraps: s.wraps, value1: s.L.wraps }), r = this.text(rt, f, { col: GOLD, st: f * 0.2 }); c.drawImage(r.c, x + W - r.w + 5, y - 6, r.w, r.h);
      const by = y + f * 1.36, bh = 15 * u; c.fillStyle = DK; this.rr(x - 3, by - 3, W + 6, bh + 6, 10); c.fill(); c.fillStyle = '#ffffff26'; this.rr(x, by, W, bh, 7); c.fill(); const k = n === 3 ? 1 - this.bar : this.bar; if (k > 0.01) { const g = c.createLinearGradient(x, 0, x + W, 0); if (n === 1) { g.addColorStop(0, '#ff5a3c'); g.addColorStop(1, '#ffb52e'); } else if (n === 2) { g.addColorStop(0, '#3fe08c'); g.addColorStop(1, '#28b8e8'); } else { g.addColorStop(0, '#fff3c0'); g.addColorStop(1, '#ffd13f'); } c.fillStyle = g; this.rr(x, by, Math.max(12, W * k), bh, 7); c.fill(); c.fillStyle = '#ffffff50'; this.rr(x + 4, by + 2.5, Math.max(4, W * k - 8), bh * 0.24, 2); c.fill(); }
      const ly = by + bh + 18 * u, ss = 21 * u; if (s.lines !== this.ln) { if (s.lines < this.ln) this.shT = 0.6; this.ln = s.lines; } this.shT = Math.max(0, this.shT - 1 / 60); for (let i = 0; i < s.max; i++) this.spool(x + ss * 0.6 + i * ss * 1.36 + (this.shT > 0 && i === s.lines ? Math.sin(this.t * 60) * 5 * this.shT : 0), ly, ss * (this.shT > 0 && i === s.lines ? 1 + this.shT : 1), i < s.lines); if (s.lines === 1 && Math.sin(this.t * 6) > -0.3) this.put(this.text(MGI18N.t('last'), Math.round(16 * u), { col: '#ffb0a0' }), x + s.max * ss * 1.36 + 52 * u, ly);
    }
    // 線的張力：手指旁邊一圈，和下面一條
    gauge(s, g, dt, u, L) {
      if (!['swim', 'turn', 'wind', 'charge', 'ski', 'haul', 'hook', 'gap', 'tell'].includes(s.mode)) return; const c = this.x, hl = s.mode === 'haul', T = hl ? s.load : clamp(s.T, 0, 1), col = hl ? (T > 0.95 ? GRN : GOLD) : G.heat(T), hot = !hl && T > 0.8, jx = 0, [, , ib] = this.ins; const W = L ? 190 * u : Math.min(300 * u, this.w * 0.72), H = 17 * u, x = this.w / 2 - W / 2 + 14 * u + jx, y = this.h - ib - (L ? 34 : 46) * u;
      if (!L || s.mode !== 'cast') { c.fillStyle = DK; this.rr(x - 4, y - 4, W + 8, H + 8, 13); c.fill(); c.fillStyle = '#2c6b52'; this.rr(x, y, W, H, 8); c.fill(); if (!hl) { c.fillStyle = '#7a6420'; c.fillRect(x + W * 0.62, y, W * 0.2, H); c.fillStyle = '#7c2418'; this.rr(x + W * 0.82, y, W * 0.18, H, 8); c.fill(); c.fillRect(x + W * 0.82, y, 8, H); } c.fillStyle = col; this.rr(x, y, Math.max(12, W * T), H, 8); c.fill(); c.fillStyle = '#ffffff55'; this.rr(x + 4, y + 3, Math.max(4, W * T - 8), H * 0.24, 2); c.fill(); const kx = x + clamp(W * T, 6, W - 4); c.fillStyle = INK; c.strokeStyle = DK; c.lineWidth = 3; this.rr(kx - 5, y - 6, 10, H + 12, 5); c.fill(); c.stroke(); this.put(this.text(hl ? MGI18N.t('strength') : MGI18N.t('line'), Math.round(20 * u), { col: hot ? '#ffb0a0' : INK }), x - 20 * u, y + H / 2); if (hot) this.put(this.text(MGI18N.t('danger'), Math.round(18 * u), { col: '#ffd0c0', st: 4, sc: '#8c1a0c' }), x + W * 0.5, y + H / 2); }
      if (g.f && !hl) { const R = 46 * u, f = g.f, a0 = -PI / 2 - 2.3, a1 = a0 + 4.6 * T; c.lineCap = 'round'; c.lineWidth = 12 * u; c.strokeStyle = '#0b1f2690'; c.beginPath(); c.arc(f.x + jx, f.y, R, a0, a0 + 4.6); c.stroke(); c.lineWidth = 7 * u; c.strokeStyle = col; c.beginPath(); c.arc(f.x + jx, f.y, R, a0, Math.max(a0 + 0.02, a1)); c.stroke(); }
    }
    // 大提示。做對了變小變綠，做錯了搖
    cue(s, g, dt, u, L, level) {
      const q = this.need(s, g), key = q ? q.k + (q.sub || '') : ''; if (!q) { this.ck = ''; this.idle = 0; this.handT = 0; return; }
      if (key !== this.ck) { this.ck = key; this.cT = 0; this.seen[key] = (this.seen[key] || 0) + 1; } this.cT += dt; const hint = G.LEVELS[level].hint, quiet = !hint && !['release', 'tired', 'grab', 'haul', 'circle', 'cast', 'down'].includes(q.k); this.idle = q.ok || (g.touch && !q.bad && !q.up && !q.down) ? 0 : this.idle + dt; if (quiet && this.idle < 2.4) return;
      const c = this.x, w = this.w, h = this.h, [, , ib] = this.ins, sd = q.dir || 0, X = L ? (sd ? w * (0.5 + 0.34 * sd) : w * 0.83) : w / 2, Y = L ? h * 0.52 : h - ib - 110 * u, W = G.CUE[q.k], ok = q.ok && !q.up, hot = q.hot && !ok, col = ok ? GRN : q.bad || (hot && q.k === 'release') ? RED : q.k === 'ready' ? '#ffb52e' : GOLD, pk = this.cT < 0.12 ? mix(1.5, 1, this.cT / 0.12) : 1, sz = Math.round((hot ? 50 : 42) * u * (L ? 0.86 : 1)); let k = pk * (ok ? 0.74 : hot ? 1 + 0.06 * Math.sin(this.t * 13) : 1); const jx = q.bad ? Math.sin(this.t * 46) * 4 : 0;
      const word = q.bad && sd ? MGI18N.t('wrong', { cue: W[0] }) : ok && sd && s.stage === 1 ? G.CUE.ok[0] : W[0]; let z = sz; while (z > 22 && this.text(word, z).tw > (L ? w * 0.3 : w - 24 * u) - (L ? 0 : sd ? 96 * u : q.up || q.down || q.circ ? 128 * u : q.k === 'ready' || q.k === 'release' ? 70 * u : 0)) z -= 3; const tx = this.text(word, z, { col: ok ? '#c8ffdf' : hot && q.k === 'release' ? '#fff' : INK, st: z * 0.19, sc: hot && q.k === 'release' ? '#b0180a' : DK });
      const A = 58 * u * (ok ? 0.8 : 1); if (sd) { if (L) this.arrows(X, Y - 54 * u, sd < 0 ? PI : 0, A, col); else this.arrows(X + sd * (tx.tw * k / 2 + 46 * u), Y, sd < 0 ? PI : 0, A, col); } else if (q.up) { if (L) this.arrows(X, Y - 62 * u, -PI / 2, A * 1.1, col, 1.3); else for (const e of [-1, 1]) this.arrows(X + e * (tx.tw * k / 2 + 36 * u), Y, -PI / 2, A, col, 1.3); } else if (q.down) { if (L) this.arrows(X, Y - 62 * u, PI / 2, A, col); else for (const e of [-1, 1]) this.arrows(X + e * (tx.tw * k / 2 + 36 * u), Y, PI / 2, A, col); } else if (q.circ) { if (L) this.spin(X, Y - 62 * u, 26 * u, col); else for (const e of [-1, 1]) this.spin(X + e * (tx.tw * k / 2 + 40 * u), Y, 22 * u, col); }
      if (q.k === 'ready' || q.k === 'release') this.off(L ? X : X - tx.tw * k / 2 - 32 * u, L ? Y - 62 * u : Y, u, q.k === 'ready', ok ? GRN : q.k === 'ready' ? '#ffb52e' : INK);
      this.put(tx, X + jx, Y, k, q.hold && ok ? 0.55 : 1); const sub = q.k === 'sl' || q.k === 'sr' ? (q.sub ? G.CUE.bite[1] : '') : W[1]; if (sub && !ok && this.seen[key] < 4 && hint) { let f = Math.round(18 * u); this.put(this.text(sub, f, { col: '#ffe9b0', st: f * 0.22 }), X, Y + (L ? 40 : 41) * u); }
      // 停太久沒做對，就伸一隻手出來示範
      const wait = q.k === 'cast' ? 1.4 : s.stage === 3 && q.sub ? 9 : q.hot ? 0.75 : 1.5; if (this.idle > wait && !(q.up && this.cT < wait)) this.hand(q, (this.handT += dt), u, L); else this.handT = 0;
    }
    // 手指離開畫面的小圖
    off(x, y, u, rdy, col) { const c = this.x, p = rdy ? 0 : (this.t * 2.2) % 1, s = 0.46 * u, up = rdy ? 0 : ez(p * 1.6) * 15 * u; c.lineWidth = 3.5 * u; c.strokeStyle = DK; c.beginPath(); c.ellipse(x - 1, y + 13 * u, 17 * u, 8 * u, 0, 0, PI * 2); c.stroke(); c.lineWidth = 2 * u; c.strokeStyle = col; c.stroke(); this.mitt(x, y - up + 9 * u, s); }
    mitt(x, y, s) { const c = this.x; c.save(); c.translate(x - 30 * s, y - 8 * s); c.scale(s, s); const P = this.hp || (this.hp = new Path2D(HAND)); c.fillStyle = INK; c.strokeStyle = DK; c.lineWidth = 5; c.fill(P); c.stroke(P); c.restore(); }
    hand(q, t, u, L) {
      const c = this.x, w = this.w, h = this.h, cx = w / 2, cy = L ? h * 0.6 : h * 0.64; let x = cx, y = cy, a = 1, dn = 1; const D = q.circ ? 1.1 : 1.3, p = (t % D) / D, k = ez((p - 0.18) / 0.5);
      if (q.dir) { x = cx + q.dir * k * 105 * u; dn = p > 0.1; } else if (q.up) { y = cy + 40 * u - k * k * 150 * u; dn = p > 0.1 && p < 0.66; } else if (q.down) { y = cy - 60 * u + k * 130 * u; } else if (q.circ) { const e = p * PI * 2; x = cx + Math.cos(e) * 62 * u; y = cy + Math.sin(e) * 62 * u; } else if (q.k === 'release' || q.k === 'ready') { dn = p < 0.35; y = cy - (dn ? 0 : 34 * u); } else if (q.hold) dn = p > 0.2; a = q.circ ? 1 : clamp(p * 9, 0, 1) * clamp((1 - p) * 7, 0, 1); const s = 0.82 * u * (dn ? 0.92 : 1.08);
      c.globalAlpha = a; if (dn) { c.lineWidth = 5; c.strokeStyle = GOLD; c.beginPath(); c.arc(x, y, 24 * u, 0, PI * 2); c.stroke(); } if (q.circ) { c.lineWidth = 6; c.strokeStyle = '#fff8e866'; c.beginPath(); c.arc(cx, cy, 62 * u, 0, PI * 2); c.stroke(); } this.mitt(x, y, s); c.globalAlpha = 1;
    }
  };
})();
