// 蓋在 3D 上面的字、按鈕、小地圖和各種單子。全部畫在一張 2D 畫布上。
(function init() {
  if (globalThis.mgLoadBlocked) return;
  // Any one parser-blocking script can be the first new file on a cached page.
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
  if (!globalThis.MGI18N?.has('banquet-turf') || !MGI18N.has('score')) {
    if (window.resumeGame || document.readyState !== 'loading') return mgLoadFailed();
    window.resumeGame = init;
    const root = document.currentScript.getAttribute('src').startsWith('../') ? '../' : '';
    document.write('<script src="' + root + 'js/legacy.js" onerror="window.resumeGame()"><\/script>');
    return;
  }
  const G = (globalThis.G = globalThis.G || {}), C = G.CFG, N = C.N, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, F = '900 %px Table,"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  const back = (u) => { u = clamp(u, 0, 1) - 1; return 1 + 2.6 * u * u * u + 1.6 * u * u; }, ease = (u) => { u = clamp(u, 0, 1); return 1 - Math.pow(1 - u, 3); };
  const RED = '#b3141d', DEEP = '#6d0b13', GOLD = '#ffd45e', CREAM = '#fff4d6', INK = '#3a0a0c';
  G.RED = RED;

  class Hud {
    static layoutTrials = true;
    constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.sp = new Map(); this.btn = []; this.t = 0; this.toast = []; this.fly = []; this.bub = []; this.rows = []; this.press = null; this.mini = document.createElement('canvas'); this.mini.width = this.mini.height = N / 2; this.mx = this.mini.getContext('2d'); this.mi = this.mx.createImageData(N / 2, N / 2); this.mt = 0; this.edge = 0; this.num = 0; this.numP = 0; }
    layout(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); this.tall = h > w * 1.05; this.u = this.tall ? clamp(Math.min(w / 390, h / 700), 0.78, 1.5) : clamp(h / 400, 0.78, 1.7); this.sp.clear(); }
    begin(dt) { this.t += dt; this.dt = dt; const x = this.x; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.cv.width, this.cv.height); x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.btn.length = 0; }
    font(s) { return F.replace('%', s.toFixed(1)); }
    // 一段字先畫成一張小圖存著，之後直接貼，不用每格重算
    spr(s, size, fill, line, lw) { size = Math.max(6, Math.round(size)); const k = s + '|' + size + fill + line + lw; let q = this.sp.get(k); if (q) return q; if (this.sp.size > 420) this.sp.clear(); const c = document.createElement('canvas'), x = c.getContext('2d'), d = this.dpr; x.font = this.font(size); const p = lw + 2, w = Math.ceil(x.measureText(s).width) + p * 2, h = Math.ceil(size * 1.3) + p * 2; c.width = Math.max(1, w * d); c.height = Math.max(1, h * d); x.scale(d, d); x.font = this.font(size); x.textBaseline = 'middle'; x.lineJoin = 'round'; if (lw) { x.strokeStyle = line; x.lineWidth = lw * 2; x.strokeText(s, p, h / 2); } x.fillStyle = fill; x.fillText(s, p, h / 2); q = { c, w, h, p }; this.sp.set(k, q); return q; }
    // al：0 靠左 0.5 置中 1 靠右；max 超過就縮小
    txt(s, x, y, size, { c = CREAM, l = INK, lw = 0, al = 0.5, k = 1, r = 0, a = 1, max = 0 } = {}) { s = String(s); let q = this.spr(s, size, c, l, lw); if (max && q.w - q.p * 2 > max) q = this.spr(s, Math.floor((size * max) / (q.w - q.p * 2)), c, l, lw); const g = this.x; if (a <= 0.01) return q.w; if (a < 1) g.globalAlpha = a; if (k !== 1 || r) { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); g.drawImage(q.c, -q.p - (q.w - q.p * 2) * al, -q.h / 2, q.w, q.h); g.restore(); } else g.drawImage(q.c, x - q.p - (q.w - q.p * 2) * al, y - q.h / 2, q.w, q.h); g.globalAlpha = 1; return q.w - q.p * 2; }
    rr(x, y, w, h, r) { const g = this.x; r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    box(x, y, w, h, r, fill, line, lw = 2) { const g = this.x; this.rr(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } }
    // 按鈕：厚厚一塊，按下去會沉
    button(id, x, y, w, h, s, { size = 20, on = false, kind = 'red', sub = '' } = {}) { const u = this.u, d = this.press === id ? 3 * u : 0, th = 5 * u, P = { red: ['#e2262c', '#8c0d14', CREAM], gold: ['#ffd45e', '#b8791a', INK], pale: ['#fff4d6', '#d8b98a', INK], dim: ['#8f2028', '#520a10', '#ffdca8'] }[on ? 'gold' : kind]; this.box(x, y + th, w, h, 14 * u, P[1]); this.box(x, y + d, w, h, 14 * u, P[0], kind === 'red' && !on ? GOLD : null, 2 * u); this.txt(s, x + w / 2, y + d + h / 2 - (sub ? 9 * u : 0) + 1, size, { c: P[2], max: w - 16 * u }); if (sub) this.txt(sub, x + w / 2, y + d + h / 2 + 14 * u, 12.5 * u, { c: P[2], max: w - 12 * u }); this.btn.push({ id, x: x - 4, y: y - 4, w: w + 8, h: h + th + 8 }); }
    hit(x, y, m = 0, only) { for (let i = this.btn.length - 1; i >= 0; i--) { const b = this.btn[i]; if ((!only || b.id === only) && x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m) return b.id; } return null; }
    icon(k, x, y, s, c) { const g = this.x; g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = g.strokeStyle = c; g.lineWidth = 0.16; g.lineCap = g.lineJoin = 'round'; g.beginPath();
      if (k === 'pause') { g.rect(-0.38, -0.45, 0.26, 0.9); g.rect(0.12, -0.45, 0.26, 0.9); g.fill(); }
      else if (k === 'sound' || k === 'mute') { g.moveTo(-0.5, -0.18); g.lineTo(-0.25, -0.18); g.lineTo(0.05, -0.45); g.lineTo(0.05, 0.45); g.lineTo(-0.25, 0.18); g.lineTo(-0.5, 0.18); g.closePath(); g.fill(); g.beginPath(); if (k === 'sound') { g.arc(0.08, 0, 0.26, -0.8, 0.8); g.moveTo(0.42, -0.36); g.arc(0.08, 0, 0.5, -0.8, 0.8); } else { g.moveTo(0.22, -0.18); g.lineTo(0.55, 0.18); g.moveTo(0.55, -0.18); g.lineTo(0.22, 0.18); } g.stroke(); }
      else if (k === 'crown') { g.moveTo(-0.5, 0.3); g.lineTo(-0.55, -0.28); g.lineTo(-0.25, 0); g.lineTo(0, -0.45); g.lineTo(0.25, 0); g.lineTo(0.55, -0.28); g.lineTo(0.5, 0.3); g.closePath(); g.fill(); g.strokeStyle = '#7a3d00'; g.lineWidth = 0.1; g.stroke(); }
      else if (k === 'arrow') { g.moveTo(0.6, 0); g.lineTo(-0.35, -0.5); g.lineTo(-0.12, 0); g.lineTo(-0.35, 0.5); g.closePath(); g.fill(); }
      else if (k === 'truck') { g.rect(-0.55, -0.05, 0.75, 0.32); g.rect(0.24, 0.02, 0.28, 0.25); g.fill(); g.beginPath(); g.arc(-0.17, -0.06, 0.34, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(-0.3, 0.32, 0.12, 0, TAU); g.arc(0.3, 0.32, 0.12, 0, TAU); g.fill(); }
      else if (k === 'water') { g.moveTo(0, -0.55); g.bezierCurveTo(0.6, 0.15, 0.4, 0.5, 0, 0.5); g.bezierCurveTo(-0.4, 0.5, -0.6, 0.15, 0, -0.55); g.fill(); }
      else if (k === 'ice') { for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; g.moveTo(Math.cos(a) * 0.5, Math.sin(a) * 0.5); g.lineTo(-Math.cos(a) * 0.5, -Math.sin(a) * 0.5); } g.stroke(); }
      else if (k === 'bus') { g.rect(-0.55, -0.35, 1.1, 0.6); g.fill(); g.fillStyle = INK; g.fillRect(-0.45, -0.24, 0.9, 0.2); g.beginPath(); g.fillStyle = c; g.arc(-0.28, 0.3, 0.13, 0, TAU); g.arc(0.28, 0.3, 0.13, 0, TAU); g.fill(); }
      g.restore(); }
    seg(id, x, y, w, h, list, cur, size) { const g = 8 * this.u, W = (w - g * (list.length - 1)) / list.length; list.forEach(([k, s], i) => this.button(id + ':' + k, x + i * (W + g), y, W, h, s, { size, on: k === cur, kind: 'dim' })); }
    tick(id, x, y, w, s, on) { const u = this.u, h = 40 * u; this.box(x, y + 6 * u, 28 * u, 28 * u, 7 * u, on ? '#ffd45e' : '#fff4d6', DEEP, 2.4 * u); if (on) { const g = this.x; g.strokeStyle = INK; g.lineWidth = 4 * u; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + 7 * u, y + 20 * u); g.lineTo(x + 12.5 * u, y + 26 * u); g.lineTo(x + 22 * u, y + 13 * u); g.stroke(); } this.txt(s, x + 38 * u, y + h / 2, 17 * u, { c: INK, al: 0, max: w - 40 * u }); this.btn.push({ id, x: x - 6, y, w, h }); }

    // ── 招牌：紅布條，兩邊金流蘇
    logo(cx, y, size, k = 1) { const g = this.x, s = G.TITLE, w = size * 5.5, h = size * 1.62; g.save(); g.translate(cx, y); g.scale(k, k); g.rotate(-0.025); this.box(-w / 2 - 4, -h / 2 + 7, w + 8, h, 10, 'rgba(40,0,4,.45)'); this.box(-w / 2, -h / 2, w, h, 8, '#c9141d', GOLD, size * 0.075); g.strokeStyle = 'rgba(255,212,94,.55)'; g.lineWidth = 1.5; this.rr(-w / 2 + size * 0.13, -h / 2 + size * 0.13, w - size * 0.26, h - size * 0.26, 5); g.stroke(); g.fillStyle = GOLD; for (const a of [-1, 1]) for (let i = -2; i <= 2; i++) { const b = Math.sin(this.t * 2 + i) * 2; g.beginPath(); g.moveTo(a * w * 0.44 + i * size * 0.07, h / 2); g.lineTo(a * w * 0.44 + i * size * 0.07 + b, h / 2 + size * 0.42); g.lineWidth = size * 0.05; g.strokeStyle = GOLD; g.stroke(); } if (MGI18N.lang === 'en') {
        this.txt(s, 0, 0, size, { c: '#fff3c4', l: '#5d070d', lw: size * 0.055, max: w - size * 0.55 });
        g.restore();
        return;
      }
      if (s.length > 5) size *= 5 / s.length; [...s].forEach((c, i) => { const o = Math.sin(this.t * 2.4 - i * 0.7) * size * 0.03; this.txt(c, (i - (s.length - 1) / 2) * size * 1.02, o, size, { c: '#fff3c4', l: '#5d070d', lw: size * 0.085 }); }); g.restore(); }

    title(o) {
      const { w, h, u } = this, T = this.tall, L = G.VENUES; const g = this.x; if (T) { const q = g.createLinearGradient(0, h * 0.42, 0, h); q.addColorStop(0, 'rgba(70,6,12,0)'); q.addColorStop(0.3, 'rgba(70,6,12,.72)'); q.addColorStop(1, 'rgba(60,4,10,.94)'); g.fillStyle = q; g.fillRect(0, h * 0.4, w, h * 0.6); } else { const q = g.createLinearGradient(w * 0.42, 0, w * 0.62, 0); q.addColorStop(0, 'rgba(70,6,12,0)'); q.addColorStop(1, 'rgba(66,5,11,.9)'); g.fillStyle = q; g.fillRect(w * 0.42, 0, w * 0.58, h); }
      const k = back(this.t / 0.6), ls = T ? Math.min(56 * u, (w - 34) / 5.7) : Math.min(50 * u, (w * 0.46) / 5.6); const ly = Math.max(T ? h * 0.115 : h * 0.24, 62 + ls * 0.8); this.logo(T ? w / 2 : w * 0.26, ly, ls, k); this.txt(MGI18N.t('intro'), T ? w / 2 : w * 0.26, ly + ls * 1.42, 17 * u, { lw: 3.5 * u, l: DEEP, max: T ? w - 30 : w * 0.46 });
      const W = T ? Math.min(w - 28 * u, 460 * u) : Math.min(w * 0.47, 440 * u), X = T ? (w - W) / 2 : w - W - 16 * u, G2 = 9 * u, cw = (W - G2) / 2, ch = 62 * u, bh = 62 * u, sh = 44 * u, H = ch * 2 + G2 * 2 + 5 * u + 16 * u + sh + 14 * u + bh; let y = T ? h - H - Math.max(22 * u, h * 0.025) : (h - H) / 2;
      L.forEach((v, i) => { const b = o.best[v.id + o.level]; this.button('v:' + i, X + (i % 2) * (cw + G2), y + (i >> 1) * (ch + G2 + 5 * u), cw, ch, v.name, { size: 21 * u, on: i === o.venue, kind: 'dim', sub: b ? MGI18N.t('best', { rank: b.rank, n: b.n }) : v.sub }); }); y += (ch + G2 + 5 * u) * 2 + 8 * u;
      this.seg('l', X, y, W, sh, Object.keys(G.LEVELS).map((q) => [q, G.LEVELS[q].name]), o.level, 17 * u); y += sh + 18 * u; if(o.trialEnabled){this.button('go',X,y,cw,bh,MGI18N.t('start'),{size:22*u});this.button('trial',X+cw+G2,y,cw,bh,MGI18N.t('trial.start'),{size:20*u,kind:'gold',sub:MGI18N.t('trial.total',{n:o.trialClears})});}else this.button('go', X, y, W, bh, MGI18N.t('start'), { size: 32 * u }); this.round('snd', o.sound ? 'sound' : 'mute');
    }
    round(id, k, y = 0) { const u = this.u, s = 46 * u, x = this.w - s - 10 * u; y = y || 10 * u; const d = this.press === id ? 2 : 0; this.box(x, y + d, s, s, 13 * u, 'rgba(109,11,19,.86)', GOLD, 2 * u); this.icon(k, x + s / 2, y + d + s / 2, 24 * u, CREAM); this.btn.push({ id, x: x - 8, y: y - 8, w: s + 16, h: s + 16 }); }

    // Leave room for the score panel and minimap while labels follow a runner.
    labelSpace(y) {
      const { w, u } = this;
      const left = y < this.scoreBottom + 18 * u ? 138 * u : 0;
      const right = y < 178 * u ? w - 106 * u : w;
      return [left, right];
    }
    // ── 比賽中
    play(sim, view, o) {
      const { w, h, u, dt, x: g } = this, me = sim.me, R = sim.rank(), top = 10 * u, mine = sim.tables[1], P = (r, y) => { const q = view.run[r.j]; return view.project(q.x, (q.y || 0) + y, q.z); }; this.warn(sim, view, o);
      this.scoreBottom = (63 + R.length * 21) * u;
      // 頭上的名字
      if (!o.over) for (const r of sim.run) { if (r.out > 0) continue; const p = P(r, 3.55); if (!p.ok || p.x < -40 || p.x > w + 40 || p.y < 30 || p.y > h + 20) continue; const lead = R[0] === r && sim.t > 3; if (r.j) {
        const en = MGI18N.lang === 'en';
        const [left, right] = this.labelSpace(p.y);
        if (!en || (p.x >= 0 && p.x <= w && p.y >= 70 * u && p.y <= h - 12 * u))
          this.txt(r.F.name, en ? clamp(p.x, left + 50 * u, right - 50 * u) : p.x, p.y, 14 * u, { c: r.F.id === 'shrimp' ? '#ffffff' : r.F.d, lw: 3 * u, l: '#20080a' }); const near = me.trail.length > 3 && !me.fire && sim.dry(me) && this.close(r, me) < 6.5; if (near) { const b = 1 + 0.18 * Math.sin(this.t * 16); this.txt('！', p.x, p.y - (lead ? 44 : 26) * u, 34 * u, { c: '#ff3b2f', l: '#ffffff', lw: 4 * u, k: b }); } } if (lead) this.icon('crown', p.x, p.y - (r.j ? 17 : 14) * u, 24 * u, GOLD); if (!r.j && !lead && !me.fire) { const b = Math.sin(this.t * 5) * 3 * u; g.fillStyle = GOLD; g.strokeStyle = INK; g.lineWidth = 2.5 * u; g.beginPath(); g.moveTo(p.x - 10 * u, p.y - 6 * u + b); g.lineTo(p.x + 10 * u, p.y - 6 * u + b); g.lineTo(p.x, p.y + 7 * u + b); g.closePath(); g.stroke(); g.fill(); } }
      this.bubbles(view);
      for (const f of this.fly) { f.t += dt; const u2 = f.t / f.d, p = f.x == null ? { x: f.sx, y: f.sy } : view.project(f.x, 2.6, f.z); this.txt(f.s, clamp(p.x, 60 * u, w - 60 * u), clamp(p.y, 130 * u, h - 90 * u) - ease(u2) * 46 * u - f.lane * 34 * u, f.size * u, { c: f.c, lw: f.size * 0.13 * u, l: f.l || INK, k: back(f.t / 0.22), r: f.r, a: clamp((1 - u2) * 3, 0, 1) }); } this.fly = this.fly.filter((f) => f.t < f.d);
      // 時間
      const T = Math.max(0, sim.left), s = Math.ceil(T), low = s <= 10 && !sim.o.free, tw = 112 * u; this.box(w / 2 - tw / 2, top, tw, 46 * u, 14 * u, low ? (Math.floor(T * 2) % 2 ? '#ff3b2f' : RED) : 'rgba(109,11,19,.9)', GOLD, 2.4 * u); this.txt(sim.o.free ? MGI18N.t('practice') : `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`, w / 2, top + 24 * u, (sim.o.free ? 22 : 30) * u, { k: low ? 1 + 0.16 * (T % 1) : 1 }); if (low && s > 0 && !o.over) this.txt(s, w / 2, h * 0.27, 92 * u, { c: '#fff', l: '#b3141d', lw: 9 * u, a: 0.85 * (T % 1), k: 0.7 + 0.5 * (1 - (T % 1)) });
      // 名次
      if (this.numV !== mine) { if (mine > (this.numV || 0)) this.numP = 1; this.numV = mine; } this.numP *= Math.exp(-dt * 6); this.num += (mine - this.num) * Math.min(1, dt * 12); const n = Math.round(this.num), bw = 124 * u, rh = 21 * u, lh = 48 * u; this.box(top, top, bw, lh + R.length * rh + 5 * u, 13 * u, 'rgba(40,6,10,.66)'); const nw = this.txt(n, top + 12 * u, top + 26 * u, 40 * u, { al: 0, c: GOLD, k: 1 + this.numP * 0.28 }); this.txt(MGI18N.t('table'), top + 17 * u + nw, top + 31 * u, 19 * u, { al: 0, max: MGI18N.lang === 'en' ? bw - nw - 20 * u : 0 });
      [...R].sort((a, b) => (b.j ? 1 : 0) - (a.j ? 1 : 0)).forEach((r) => { const i = R.indexOf(r); let q = this.rows[r.j]; if (q == null) q = i; q = this.rows[r.j] = q + (i - q) * Math.min(1, dt * 9); const y = top + lh + q * rh + rh / 2; if (!r.j) this.box(top + 4 * u, y - rh / 2, bw - 8 * u, rh, 6 * u, 'rgba(255,212,94,.95)'); this.box(top + 9 * u, y - 6 * u, 12 * u, 12 * u, 3.5 * u, r.F.c, r.j ? 'rgba(255,255,255,.7)' : '#fff', 1.4 * u); const c = r.j ? CREAM : INK; this.txt(r.F.name, top + 27 * u, y + 0.5, 13.5 * u, { al: 0, c, max: 62 * u, a: r.out > 0 ? 0.45 : 1 }); this.txt(sim.tables[r.id], top + bw - 9 * u, y + 0.5, 14.5 * u, { al: 1, c }); });
      if (!o.over) this.round('pause', 'pause', top); this.map(sim, w - top - 92 * u, top + 56 * u, 92 * u, dt);
      // 身上的東西和天氣
      const B = []; if (sim.v.rain && !o.over) B.push(sim.rain ? ['water', MGI18N.t('rain.wet'), 1, '#4ac0ff'] : sim.rainIn < 9 ? ['water', MGI18N.t('rain.soon', { value: Math.ceil(sim.rainIn) }), 1 - sim.rainIn / 9, '#8fb4c4'] : null); if (me.fast > 0.05 && me.fast <= C.fastT) B.push(['truck', MGI18N.t('fast'), me.fast / C.fastT, '#ff7ad0']); if (me.wet > 0) B.push(['water', MGI18N.t('damp'), me.wet / C.wetT, '#4ac0ff']); if (me.slow > 0) B.push(['ice', MGI18N.t('frozen'), me.slow / C.slowT, '#c8f2ff']); const bl = top + bw + 7 * u, br = w - top - 92 * u - 7 * u, side = !this.tall, BW = Math.min(150 * u, side ? w / 2 - 170 * u : br - bl), BC = side ? w / 2 + 66 * u + BW / 2 : (bl + br) / 2; let by = top + (side ? 9 : 56) * u; for (const b of B) { if (!b) continue; const W = BW; this.box(BC - W / 2, by, W, 28 * u, 14 * u, 'rgba(40,6,10,.72)'); g.save(); this.rr(BC - W / 2, by, W, 28 * u, 14 * u); g.clip(); g.fillStyle = b[3]; g.globalAlpha = 0.5; g.fillRect(BC - W / 2, by, W * clamp(b[2], 0, 1), 28 * u); g.restore(); this.icon(b[0], BC - W / 2 + 17 * u, by + 14 * u, 19 * u, '#fff'); this.txt(b[1], BC + 11 * u, by + 14.5 * u, 14.5 * u, { max: W - 42 * u }); by += 33 * u; }
      if (o.tut) this.lesson(o.tut, side ? top + 56 * u : by); else this.toasts(Math.max(side ? 0 : by, this.tall ? top + lh + R.length * rh + 2 * u : 0)); if (o.wait && !o.tut) this.hand(w / 2, h * 0.7, MGI18N.t('drag')); if (o.stick) this.joy(o.stick);
      if(o.challenge){
        const c=o.challenge,W=Math.min(w-20*u,280*u),y=h-36*u;
        this.box(w/2-W/2,y-16*u,W,32*u,10*u,'rgba(109,11,19,.94)',GOLD,2*u);
        this.txt(MGI18N.t('trial.'+c.kind,{value:o.challengeValue,goal:c.goal}),w/2,y,17*u,{max:W-12*u});
      }
    }
    close(r, me) { let m = 99; const q = me.trail; for (let i = 0; i < q.length; i += 3) m = Math.min(m, Math.hypot(q[i].x - r.x, q[i].z - r.z)); return m; }
    warn(sim, view, o) {
      const { w, h, u, x: g } = this, me = sim.me, on = me.fire && !o.over; this.edge += ((on ? 1 : 0) - this.edge) * Math.min(1, this.dt * 10); if (this.edge > 0.02) { const k = this.edge * (o.calm ? 0.55 : 0.6 + 0.25 * Math.sin(this.t * 9)), q = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.hypot(w, h) * 0.54); q.addColorStop(0, 'rgba(255,90,20,0)'); q.addColorStop(1, `rgba(255,70,10,${k.toFixed(2)})`); g.fillStyle = q; g.fillRect(0, 0, w, h); }
      if (on) { const f = me.fire, p = view.project(view.me.x, 3.9, view.me.z), W = 96 * u, k = clamp((f.s - f.s0) / Math.max(1, me.len - f.s0), 0, 1), b = sim.near(me, me.x, me.z, 60); this.box(p.x - W / 2, p.y - 10 * u, W, 13 * u, 6 * u, 'rgba(30,5,8,.85)', '#fff', 2 * u); this.box(p.x - W / 2 + 2 * u, p.y - 8 * u, (W - 4 * u) * (1 - k), 9 * u, 4 * u, k > 0.6 ? '#ff3b2f' : '#ffb52e'); this.txt(MGI18N.t('danger'), w / 2, h * 0.3, 32 * u, { c: '#fff', l: '#d32a10', lw: 6 * u, k: 1 + 0.05 * Math.sin(this.t * 18) }); if (b) { const a = Math.atan2(b.z - me.z, b.x - me.x), c = view.project(view.me.x, 0.8, view.me.z), D = 74 * u + Math.sin(this.t * 14) * 7 * u; g.save(); g.translate(c.x + Math.cos(a) * D, c.y + Math.sin(a) * D * 0.85); g.rotate(a); this.icon('arrow', 2, 3, 46 * u, 'rgba(60,5,5,.6)'); this.icon('arrow', 0, 0, 44 * u, GOLD); g.restore(); } }
      // 畫面外有人要來踩：邊邊亮箭頭
      else if (me.trail.length > 3 && sim.dry(me) && !o.over) for (const r of sim.run) { if (!r.j || r.out > 0 || this.close(r, me) > 9) continue; const p = view.project(r.x, 1, r.z), m = 30 * u; if (p.x > 10 && p.x < w - 10 && p.y > 10 && p.y < h - 10) continue; const X = clamp(p.x, m, w - m), Y = clamp(p.y, 190 * u, h - m), a = Math.atan2(p.y - Y, p.x - X); g.save(); g.translate(X, Y); g.rotate(a); this.icon('arrow', 0, 0, (38 + 5 * Math.sin(this.t * 14)) * u, r.F.c); g.restore(); this.txt('！', X - Math.cos(a) * 26 * u, Y - Math.sin(a) * 26 * u, 24 * u, { c: '#ff3b2f', l: '#fff', lw: 3 * u }); }
    }
    map(sim, x, y, s, dt) {
      const n = N / 2, D = this.mi.data, g = this.x; this.mt -= dt; if (this.mt <= 0) { this.mt = 0.25; if (this.ms !== sim) { this.ms = sim; this.mc = [[196, 186, 170]]; for (const r of sim.run) { const c = parseInt(r.F.c.slice(1), 16); this.mc[r.id] = [c >> 16, (c >> 8) & 255, c & 255]; } } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = sim.own[j * 2 * N + i * 2], k = (j * n + i) * 4, c = this.mc[o]; if (!c) { D[k + 3] = 0; continue; } D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = 235; } this.mx.putImageData(this.mi, 0, 0); }
      const v = sim.v, hh = v.hz + 1, k = s / 2 / hh, cx = x + s / 2, cy = y + s / 2, S = (n * C.cell * 2 * k) / 2; g.save(); this.box(cx - (v.hx + 2) * k, y - 2, (v.hx + 2) * k * 2, s + 4, (v.r + 2) * k, 'rgba(40,6,10,.7)'); g.drawImage(this.mini, cx - S, cy - S, S * 2, S * 2); const dot = (X, Z, r, c, l) => { g.beginPath(); g.arc(cx + X * k, cy + Z * k, r, 0, TAU); g.fillStyle = c; g.fill(); if (l) { g.strokeStyle = l; g.lineWidth = 1.6; g.stroke(); } };
      for (const r of sim.run) { if (r.trail.length < 2) continue; g.beginPath(); g.moveTo(cx + r.trail[0].x * k, cy + r.trail[0].z * k); for (let i = 3; i < r.trail.length; i += 3) g.lineTo(cx + r.trail[i].x * k, cy + r.trail[i].z * k); g.lineTo(cx + r.x * k, cy + r.z * k); g.strokeStyle = r.fire ? '#ff8a1f' : r.j ? r.F.c : '#ff5a4a'; g.lineWidth = r.j ? 1.4 : 2.2; g.stroke(); } if (Math.sin(this.t * 7) > -0.5) for (const e of sim.items) dot(e.x, e.z, 3.4 * this.u, '#fff', '#ff2fa0'); for (const r of sim.run) if (r.out <= 0) dot(r.x, r.z, (r.j ? 2.6 : 4) * this.u, r.j ? r.F.c : '#ffd45e', r.j ? '#fff' : INK); g.restore();
    }
    // ── 跳出來的字
    say(s, sub, c = '#fff', l = '#b3141d', d = 1.5) { this.toast = [{ s, sub, c, l, t: 0, d }]; }
    pop(s, x, z, size = 26, c = '#fff', l = null, d = 1.1) { const lane = this.fly.filter((f) => f.t < 0.6 && Math.hypot(f.x - x, f.z - z) < 7).length; this.fly.push({ s, lane, x, z, size, c, l, t: 0, d, r: (Math.random() - 0.5) * 0.24 }); if (this.fly.length > 9) this.fly.shift(); }
    toasts(y) { const { w, h, u } = this; for (const q of this.toast) { q.t += this.dt; const a = clamp((q.d - q.t) * 5, 0, 1), k = back(q.t / 0.24), sc = this.tall ? 1 : 0.82, Y = this.tall ? Math.max(h * 0.2, y + 34 * u) : 82 * u; this.txt(q.s, w / 2, Y, 42 * u * sc, { c: q.c, l: q.l, lw: 7 * u, k, a, r: -0.03, max: w - 40 }); if (q.sub) this.txt(q.sub, w / 2, Y + 41 * u * sc, 19 * u * sc, { c: '#fff', l: INK, lw: 4 * u, a, max: w - 30 }); } this.toast = this.toast.filter((q) => q.t < q.d); }
    talk(r, s) { this.bub = this.bub.filter((b) => b.r !== r); this.bub.push({ r, s, t: 0, d: 1.3 + s.length * 0.12 }); if (this.bub.length > 3) this.bub.shift(); }
    bubbles(view) { const { u, w, x: g } = this; for (const b of this.bub) { b.t += this.dt; const q = view.run[b.r.j], p = view.project(q.x, (q.y || 0) + 4.6, q.z); if (!p.ok || p.x < 0 || p.x > w || p.y < 60 || p.y > this.h) continue; const s = this.spr(b.s, 15 * u, INK, INK, 0), W = s.w + 18 * u, H = 30 * u, k = back(b.t / 0.2) * clamp((b.d - b.t) * 7, 0, 1), en = MGI18N.lang === 'en';
        const Y = en ? Math.max(78 * u, p.y - 14 * u) : p.y - 14 * u;
        const [left, right] = this.labelSpace(Y);
        const scale = en ? clamp((right - left - 4) / W, 0, k) : k;
        const half = W * scale / 2 + 2;
        const X = en ? clamp(p.x, left + half, right - half) : clamp(p.x, W / 2 + 6, w - W / 2 - 6);
        const tail = en ? clamp(p.x - X, 12 * u - W / 2, W / 2 - 12 * u) : p.x - X;
        g.save(); g.translate(X, Y); g.scale(scale, scale); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(tail - 7 * u, H / 2 - 3); g.lineTo(tail + 7 * u, H / 2 - 3); g.lineTo(tail, H / 2 + 11 * u); g.fill(); this.box(-W / 2, -H / 2, W, H, 13 * u, '#fff'); g.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); g.restore(); } this.bub = this.bub.filter((b) => b.t < b.d); }
    joy(s) { const g = this.x, u = this.u; g.globalAlpha = 0.5; g.strokeStyle = '#fff'; g.lineWidth = 3 * u; g.beginPath(); g.arc(s.ox, s.oy, 46 * u, 0, TAU); g.stroke(); g.fillStyle = GOLD; g.beginPath(); g.arc(s.x, s.y, 21 * u, 0, TAU); g.fill(); g.globalAlpha = 1; }
    hand(x, y, s) { const g = this.x, u = this.u, a = this.t * 2.4, X = x + Math.cos(a) * 34 * u, Y = y + Math.sin(a) * 26 * u; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4 * u; g.setLineDash([7 * u, 8 * u]); g.beginPath(); g.ellipse(x, y, 34 * u, 26 * u, 0, 0, TAU); g.stroke(); g.setLineDash([]); g.save(); g.translate(X, Y); g.rotate(-0.35); g.scale(u, u); g.fillStyle = '#ffe2c0'; g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-7, 0); g.arc(0, 0, 7, Math.PI, 0); g.lineTo(7, 19); g.lineTo(22, 23); g.quadraticCurveTo(28, 26, 26, 34); g.lineTo(21, 52); g.lineTo(-6, 52); g.lineTo(-18, 34); g.quadraticCurveTo(-16, 26, -7, 31); g.closePath(); g.fill(); g.stroke(); g.restore(); if (s) this.txt(s, x, y - 62 * u, 24 * u, { lw: 5 * u }); }
    lesson(q, y) { const { w, h, u } = this, W = Math.min(w - 24 * u, 360 * u), H = 74 * u, Y = this.tall ? Math.max(y + 8 * u, 222 * u) : y + 4 * u, k = back(q.t / 0.3), g = this.x; g.save(); g.translate(w / 2, Y + H / 2); g.scale(k, k); this.box(-W / 2, -H / 2 + 5 * u, W, H, 16 * u, 'rgba(60,5,8,.55)'); this.box(-W / 2, -H / 2, W, H, 16 * u, CREAM, RED, 3.4 * u); const L = G.TUT[q.k]; this.txt(L[0], 0, -14 * u, 23 * u, { c: RED, max: W - 24 * u }); this.txt(L[1], 0, 17 * u, 16.5 * u, { c: INK, max: W - 24 * u }); g.restore(); if (q.hand) this.hand(w / 2, h * 0.76); }

    // ── 蓋上來的單子
    sheet(W, H, t) { const { w, h, u, x: g } = this; g.fillStyle = `rgba(40,3,8,${(0.62 * clamp(t * 4, 0, 1)).toFixed(2)})`; g.fillRect(0, 0, w, h); const y = (h - H) / 2 + (1 - ease(t / 0.35)) * h * 0.6, x = (w - W) / 2; this.box(x + 3, y + 8 * u, W, H, 18 * u, 'rgba(0,0,0,.35)'); this.box(x, y, W, H, 18 * u, CREAM, RED, 5 * u); this.rr(x + 9 * u, y + 9 * u, W - 18 * u, H - 18 * u, 11 * u); g.strokeStyle = 'rgba(179,20,29,.35)'; g.lineWidth = 1.5; g.stroke(); return [x, y]; }
    pause(o, t) { const { w, h, u } = this, two = !this.tall, W = Math.min(w - 28 * u, (two ? 560 : 340) * u), H = Math.min(h - 12, (two ? 300 : 424) * u), [x, y] = this.sheet(W, H, t), p = 24 * u; this.txt(MGI18N.t('pause'), w / 2, y + 40 * u, 28 * u, { c: RED }); const cw = two ? (W - p * 3) / 2 : W - p * 2; let Y = y + 74 * u; this.button('resume', x + p, Y, cw, 54 * u, MGI18N.t('resume'), { size: 23 * u }); this.button('again', x + p, Y + 68 * u, cw, 48 * u, MGI18N.t('restart'), { size: 18 * u, kind: 'dim' }); this.button('home', x + p, Y + 130 * u, cw, 48 * u, MGI18N.t('home'), { size: 18 * u, kind: 'dim' }); const X = two ? x + p * 2 + cw : x + p; if (!two) Y += 194 * u; this.tick('snd', X, Y, cw, MGI18N.t('sound'), o.sound); this.tick('calm', X, Y + 42 * u, cw, MGI18N.t('calm'), o.calm); this.txt(MGI18N.t('quality'), X, Y + 104 * u, 15 * u, { c: INK, al: 0 }); this.seg('q', X + 42 * u, Y + 86 * u, cw - 42 * u, 36 * u, [[-1, MGI18N.t('auto')], [0, MGI18N.t('pretty')], [2, MGI18N.t('smooth')]], o.q < 0 ? -1 : o.q > 1 ? 2 : 0, 14.5 * u); }
    result(r, t, o) {
      const { w, h, u } = this, two = !this.tall, W = Math.min(w - 24 * u, (two ? 640 : 366) * u), lr = r.rows.length, rh = 27 * u, H = two ? Math.min(h - 10, 366 * u) : (352 + lr * 27) * u, [x, y] = this.sheet(W, H, t), g = this.x, p = 24 * u, cw = two ? (W - p * 3) / 2 : W - p * 2, [t1, t2] = G.GRADES[r.rank] || G.GRADES[6]; this.txt(MGI18N.t('result'), x + (two ? p + cw / 2 : W / 2), y + 32 * u, 17 * u, { c: '#8a4a3a' });
      const cx = x + p + cw / 2, n = Math.round(r.n * ease((t - 0.35) / 0.8)); const nw = this.txt(n, cx - 14 * u, y + 82 * u, 66 * u, { c: RED }); this.txt(MGI18N.t('table'), cx - 6 * u + nw / 2, y + 95 * u, 26 * u, { c: INK, al: 0, max: MGI18N.lang === 'en' ? (cw - nw) / 2 : 0 }); if (r.fresh && t > 1.2) this.txt(MGI18N.t('record'), x + p + cw - 24 * u, y + 56 * u, 17 * u, { c: '#fff', l: '#e2262c', lw: 5 * u, r: 0.16, k: back((t - 1.2) / 0.3) });
      const X = two ? x + p * 2 + cw : x + p; let Y = y + (two ? 22 : 130) * u; const m = Math.max(1, r.rows[0].n); r.rows.forEach((q, i) => { const a = ease((t - 0.4 - i * 0.09) / 0.4), yy = Y + i * rh; if (a <= 0) return; if (q.me) this.box(X - 7 * u, yy, cw + 14 * u, rh, 7 * u, '#ffe08a'); this.txt(i + 1, X + 8 * u, yy + rh / 2, 15 * u, { c: INK }); this.txt(q.name, X + 24 * u, yy + rh / 2, 15.5 * u, { c: INK, al: 0, max: 84 * u }); const bx = X + 112 * u, bw = cw - 112 * u - 38 * u; this.box(bx, yy + 6 * u, Math.max(6 * u, (bw * q.n * a) / m), rh - 12 * u, 6 * u, q.c); this.txt(q.n, X + cw - 2 * u, yy + rh / 2, 16 * u, { c: INK, al: 1 }); });
      const Z = two ? y + 124 * u : Y + lr * rh + 8 * u, k = back((t - 1.0) / 0.35); if (t > 1) { g.save(); g.translate(cx, Z + 20 * u); g.rotate(-0.045); g.scale(mix(1.8, 1, clamp((t - 1) / 0.18, 0, 1)), mix(1.8, 1, clamp((t - 1) / 0.18, 0, 1))); const s = MGI18N.t('rank', { rank: r.rank, t1 }), sw = this.spr(s, 25 * u, RED, RED, 0).w + 20 * u; this.box(-sw / 2, -21 * u, sw, 42 * u, 8 * u, null, RED, 3.5 * u); this.txt(s, 0, 1, 25 * u, { c: RED }); g.restore(); this.txt(r.full ? MGI18N.t('full') : t2, cx, Z + 58 * u, 16 * u, { c: INK, a: clamp(k, 0, 1), max: cw }); }
      const st = [[MGI18N.t('biggest'), MGI18N.t('tables', { count: r.big })], [MGI18N.t('kills'), MGI18N.t('times', { count: r.kills })], [MGI18N.t('falls'), MGI18N.t('times', { count: r.falls })]], sy = two ? y + 212 * u : Z + 80 * u; st.forEach((q, i) => { const sx = x + p + (cw * (i + 0.5)) / 3; this.txt(q[1], sx, sy + 8 * u, 20 * u, { c: RED }); this.txt(q[0], sx, sy + 29 * u, 13 * u, { c: '#6a3a30' }); });
      const by = y + H - 74 * u;
      if (r.board) this.txt(r.board, x + W / 2, by - 14 * u, 15 * u, { c: INK, max: W - 32 * u });
      if (two) { this.button('again', x + p, by, cw, 50 * u, MGI18N.t('again'), { size: 22 * u }); this.button('home', X, by, cw, 50 * u, MGI18N.t('venues'), { size: 20 * u, kind: 'dim' }); } else { const a = cw * 0.6; this.button('again', x + p, by, a, 52 * u, MGI18N.t('again'), { size: 22 * u }); this.button('home', x + p + a + 10 * u, by, cw - a - 10 * u, 52 * u, MGI18N.t('venues'), { size: 18 * u, kind: 'dim' }); }
    }
    load(k) { const { w, h, u } = this; this.x.fillStyle = '#5c0c12'; this.x.fillRect(0, 0, w, h); this.logo(w / 2, h * 0.42, Math.min(56 * u, (w - 34) / 5.7)); const W = 220 * u; this.box(w / 2 - W / 2, h * 0.6, W, 16 * u, 8 * u, 'rgba(0,0,0,.35)', GOLD, 2 * u); this.box(w / 2 - W / 2 + 3, h * 0.6 + 3, Math.max(8, (W - 6) * k), 16 * u - 6, 6 * u, GOLD); this.txt(MGI18N.t('loading'), w / 2, h * 0.6 + 38 * u, 16 * u); }
  }
  G.Hud = Hud; Hud.ease = ease;
})();
