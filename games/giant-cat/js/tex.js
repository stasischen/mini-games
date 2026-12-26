// 所有貼圖都在開頭用程式畫好：牆面、店面、屋頂、招牌、柏油路、貓毛的雜訊。
(function init() {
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
    window.gameReady = window.gameReady.then(init);
    return;
  }
  const G = (globalThis.G = globalThis.G || {});
  const F = (G.F = (px, w = 900) => `${w} ${px}px "Cat","PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif`);
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })]; };
  const tex = (c, o = {}) => { const t = new THREE.CanvasTexture(c); if (!o.data) t.colorSpace = THREE.SRGBColorSpace; if (o.rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.an || 4; return t; };
  const R = G.rng(777), rr = (a, b) => a + (b - a) * R(), pick = (a) => a[Math.floor(R() * a.length)];
  const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
  const T = (G.tex = {});

  // 可無縫拼接的雜訊：四個通道各一種粗細
  T.noise = () => {
    const n = 256, d = new Uint8Array(n * n * 4);
    for (let ch = 0; ch < 4; ch++) {
      const out = new Float32Array(n * n); let amp = 1, tot = 0;
      for (let o = 0, f = [4, 8, 16, 5][ch]; o < 5 && f <= 128; o++, f *= 2) {
        const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = R();
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = (x / n) * f, Y = (y / n) * f, x0 = X | 0, y0 = Y | 0, u = X - x0, v = Y - y0, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), x1 = (x0 + 1) % f, y1 = (y0 + 1) % f; out[y * n + x] += amp * ((g[y0 * f + x0] * (1 - a) + g[y0 * f + x1] * a) * (1 - b) + (g[y1 * f + x0] * (1 - a) + g[y1 * f + x1] * a) * b); }
        tot += amp; amp *= 0.55;
      }
      let lo = 9, hi = -9; for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
      for (let i = 0; i < out.length; i++) d[i * 4 + ch] = ((out[i] - lo) / (hi - lo)) * 255;
    }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  };

  // 毛的位置：立體的小點雜訊。毛越長的地方，只有數字大的點還看得到
  T.fur = () => {
    const n = 48, a = new Float32Array(n * n * n), d = new Uint8Array(n * n * n), P = [];
    for (let i = 0; i < 1500; i++) P.push([R() * n, R() * n, R() * n, 0.35 + 0.65 * R()]);
    for (const [x, y, z, h] of P) for (let k = -3; k <= 3; k++) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const X = Math.floor(x) + i, Y = Math.floor(y) + j, Z = Math.floor(z) + k, q = Math.hypot(X + 0.5 - x, Y + 0.5 - y, Z + 0.5 - z), v = h * Math.max(0, 1 - q / 2.7), id = ((Z + n) % n) * n * n + ((Y + n) % n) * n + ((X + n) % n); if (v > a[id]) a[id] = v; }
    for (let i = 0; i < a.length; i++) d[i] = Math.min(255, a[i] * 330);
    const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  };

  // 街屋圖集 4×4：兩排樓上、一排店面、一排屋頂。glow 是晚上會亮的部分
  T.CELL = (i) => { const x = i % 4, y = 3 - ((i / 4) | 0), e = 0.004; return [x / 4 + e, y / 4 + e, (x + 1) / 4 - e, (y + 1) / 4 - e]; };
  T.WHITE = [0.9985, 0.0004, 0.9995, 0.0014];
  T.town = function* () {
    const S = 512, [c, x] = cv(S * 4, S * 4), [e, y] = cv(S * 2, S * 2); y.fillStyle = '#000'; y.fillRect(0, 0, S * 2, S * 2); y.scale(0.5, 0.5);
    const walls = [[34, 30, 66], [18, 34, 52], [200, 16, 60], [350, 22, 60], [46, 30, 74], [12, 48, 40], [165, 16, 54], [208, 14, 50]];
    const clip = (X, Y, f) => { x.save(); x.beginPath(); x.rect(X, Y, S, S); x.clip(); y.save(); y.beginPath(); y.rect(X, Y, S, S); y.clip(); f(); x.restore(); y.restore(); };
    for (let k = 0; k < 8; k++) {
      const X = (k % 4) * S, Y = ((k / 4) | 0) * S, [h, s, l] = walls[k];
      clip(X, Y, () => {
        x.fillStyle = hsl(h, s, l); x.fillRect(X, Y, S, S);
        if (k === 7) { for (let i = 0; i < 64; i++) { x.fillStyle = hsl(h, s, l + (i % 2 ? 6 : -7)); x.fillRect(X + i * 8, Y, 8, S); } for (let i = 0; i < 30; i++) { const q = x.createLinearGradient(0, Y, 0, Y + S); q.addColorStop(0, `rgba(120,60,24,${rr(0.1, 0.45)})`); q.addColorStop(1, 'rgba(120,60,24,0)'); x.fillStyle = q; x.fillRect(X + rr(0, S), Y, rr(4, 30), rr(90, 500)); } }
        else if (k === 5) { for (let j = 0; j < 40; j++) for (let i = 0; i < 17; i++) { x.fillStyle = hsl(h + rr(-6, 6), s + rr(-8, 8), l + rr(-8, 7)); x.fillRect(X + i * 32 - (j % 2) * 16, Y + j * 13, 30, 11.5); } }
        else { const t = k % 3 === 0 ? 10 : 15; for (let j = 0; j * t < S; j++) for (let i = 0; i * t < S; i++) { x.fillStyle = hsl(h + rr(-4, 4), s, l + rr(-4, 4)); x.fillRect(X + i * t, Y + j * t, t - 1, t - 1); } }
        for (let i = 0; i < 24; i++) { const sx = X + rr(0, S), sl = rr(60, 300), sy = Y + rr(-20, 330), q = x.createLinearGradient(0, sy, 0, sy + sl); q.addColorStop(0, `rgba(30,22,16,${rr(0.1, 0.32)})`); q.addColorStop(1, 'rgba(30,22,16,0)'); x.fillStyle = q; x.fillRect(sx, sy, rr(3, 18), sl); }
        for (let fl = 0; fl < 2; fl++) for (let w = 0; w < 2; w++) {
          const wx = X + 38 + w * 232, wy = Y + 48 + fl * 252, ww = 204, wh = k === 7 ? 90 : 150, lit = R() < 0.62, hue = pick([38, 44, 30, 190, 50, 36]);
          x.fillStyle = '#2a2521'; x.fillRect(wx - 8, wy - 8, ww + 16, wh + 16); x.fillStyle = lit ? hsl(hue, 70, 62) : '#2c3b46'; x.fillRect(wx, wy, ww, wh);
          if (lit) { const q = y.createLinearGradient(0, wy, 0, wy + wh); q.addColorStop(0, hsl(hue, 88, 66)); q.addColorStop(1, hsl(hue, 80, 40)); y.fillStyle = q; y.fillRect(wx, wy, ww, wh); y.fillStyle = 'rgba(0,0,0,.55)'; if (R() < 0.7) y.fillRect(wx + rr(0, 40), wy, rr(40, 80), wh); if (R() < 0.35) { const px = wx + rr(50, 150); y.beginPath(); y.moveTo(px - 30, wy + wh); y.quadraticCurveTo(px - 34, wy + wh - 60, px - 12, wy + wh - 66); y.lineTo(px - 14, wy + wh - 92); y.lineTo(px - 2, wy + wh - 78); y.lineTo(px + 10, wy + wh - 92); y.lineTo(px + 12, wy + wh - 60); y.quadraticCurveTo(px + 28, wy + wh - 40, px + 26, wy + wh); y.fill(); } }
          else { const q = x.createLinearGradient(wx, wy, wx + ww, wy + wh); q.addColorStop(0, 'rgba(255,190,140,.5)'); q.addColorStop(0.6, 'rgba(255,190,140,.05)'); x.fillStyle = q; x.fillRect(wx, wy, ww, wh); }
          for (const b of [x, y]) { b.strokeStyle = b === x ? '#cfc8b8' : '#000'; b.lineWidth = 6; b.strokeRect(wx, wy, ww, wh); b.beginPath(); b.moveTo(wx + ww / 2, wy); b.lineTo(wx + ww / 2, wy + wh); b.stroke(); }
          if ((k + fl + w) % 2 === 0 && k !== 7) for (const b of [x, y]) { b.strokeStyle = b === x ? '#e6e6e0' : '#000'; b.lineWidth = 3.5; for (let i = 0; i <= 10; i++) { b.beginPath(); b.moveTo(wx - 12 + i * 22.8, wy - 10); b.lineTo(wx - 12 + i * 22.8, wy + wh + 26); b.stroke(); } for (let i = 0; i < 4; i++) { b.beginPath(); b.moveTo(wx - 12, wy + 6 + i * 52); b.lineTo(wx + ww + 12, wy + 6 + i * 52); b.stroke(); } }
          x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(wx - 14, wy + wh + 8, ww + 28, 12);
        }
      });
      if (k % 2) yield;
    }
    // 一樓的店
    for (let k = 0; k < 4; k++) { const X = k * S, Y = S * 2; clip(X, Y, () => { x.fillStyle = '#3a322b'; x.fillRect(X, Y, S, S);
      if (k === 0) { for (let j = 0; j < 40; j++) { x.fillStyle = hsl(150, 14, 44 + (j % 2) * 10); x.fillRect(X + 26, Y + 40 + j * 11.5, S - 52, 10); } x.fillStyle = 'rgba(200,40,40,.9)'; x.font = F(64); x.textAlign = 'center'; x.fillText(MGI18N.t('tex1'), X + S / 2, Y + 230); x.fillText(MGI18N.t('tex2'), X + S / 2, Y + 320); }
      else { const hue = [0, 42, 24, 330][k], q = y.createLinearGradient(0, Y, 0, Y + S); q.addColorStop(0, hsl(hue, 92, 74)); q.addColorStop(1, hsl(hue - 10, 80, 44)); y.fillStyle = q; y.fillRect(X + 24, Y + 30, S - 48, S - 40); x.fillStyle = hsl(hue, 50, 62); x.fillRect(X + 24, Y + 30, S - 48, S - 40); for (let j = 0; j < 4; j++) for (let i = 0; i < 14; i++) { const co = hsl(pick([0, 12, 45, 120, 200, 330]), 72, rr(36, 60)); for (const b of [x, y]) { b.fillStyle = co; b.fillRect(X + 40 + i * 31, Y + 96 + j * 82, 22, rr(34, 56)); } } }
    }); }
    yield;
    // 屋頂：綠色防水漆、紅方磚、水泥、烤漆浪板
    for (let k = 0; k < 4; k++) { const X = k * S, Y = S * 3; clip(X, Y, () => {
      const [h, s, l] = [[150, 30, 46], [12, 46, 50], [36, 10, 62], [205, 40, 52]][k]; x.fillStyle = hsl(h, s, l); x.fillRect(X, Y, S, S);
      if (k === 1) for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { x.fillStyle = hsl(h + rr(-5, 5), s + rr(-8, 8), l + rr(-7, 7)); x.fillRect(X + i * 32, Y + j * 32, 30, 30); }
      if (k === 3) for (let i = 0; i < 32; i++) { x.fillStyle = hsl(h, s, l + (i % 2 ? 9 : -9)); x.fillRect(X + i * 16, Y, 16, S); }
      for (let i = 0; i < 60; i++) { const px = X + rr(0, S), py = Y + rr(0, S), r = rr(14, 90), q = x.createRadialGradient(px, py, 0, px, py, r); const d = R() < 0.6; q.addColorStop(0, d ? `rgba(40,32,24,${rr(0.06, 0.24)})` : `rgba(255,240,215,${rr(0.05, 0.2)})`); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(px - r, py - r, r * 2, r * 2); }
      if (k !== 3) { x.strokeStyle = 'rgba(30,24,20,.25)'; x.lineWidth = 3; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(X + rr(0, S), Y); x.lineTo(X + rr(0, S), Y + S); x.stroke(); } }
    }); }
    x.fillStyle = '#fff'; x.fillRect(S * 4 - 8, S * 4 - 8, 8, 8); y.fillStyle = '#000'; y.fillRect(S * 4 - 16, S * 4 - 16, 16, 16);
    G.townTex = { map: tex(c, { an: 8 }), glow: tex(e, { an: 4 }) };
  };

  // 招牌圖集。左半十二個直的（128×512 一格，兩排），右半橫的看板
  T.SIGN_V = [MGI18N.t('tex3'), MGI18N.t('tex4'), MGI18N.t('tex5'), MGI18N.t('tex6'), MGI18N.t('tex7'), MGI18N.t('tex8'), MGI18N.t('tex9'), MGI18N.t('tex10'), MGI18N.t('tex11'), MGI18N.t('tex12'), MGI18N.t('tex13'), MGI18N.t('tex14'), MGI18N.t('tex15'), MGI18N.t('tex16'), MGI18N.t('tex17'), MGI18N.t('tex18')];
  T.BOARD = [[MGI18N.t('tex19'), '#e53a24', '#fff3cf'], [MGI18N.t('tex20'), '#f2c230', '#7a1510'], [MGI18N.t('tex21'), '#1d78b8', '#fff6d8'], [MGI18N.t('tex22'), '#f7efe0', '#c8281c'], [MGI18N.t('tex23'), '#17805e', '#fff'], [MGI18N.t('tex24'), '#f07fa8', '#fff'], [MGI18N.t('tex25'), '#ef7a1e', '#fff6d8'], [MGI18N.t('tex26'), '#3a4fae', '#ffe778']];
  T.signs = () => {
    const [c, x] = cv(2048, 1024), pal = [['#e23b28', '#fff3cf'], ['#f4c531', '#8c1a10'], ['#168a63', '#ffffff'], ['#fbf4e2', '#d0281c'], ['#2a5fc4', '#fff27a'], ['#ef5f98', '#ffffff'], ['#f5852a', '#fffbe0'], ['#fffdf2', '#1b4f8a']]; x.textAlign = 'center'; x.textBaseline = 'middle';
    T.SIGN_V.forEach((s, i) => { const X = (i % 8) * 128, Y = ((i / 8) | 0) * 512, [b, f] = pal[(i * 5 + (i >> 3)) % 8]; x.fillStyle = b; x.fillRect(X, Y, 128, 512); x.strokeStyle = f; x.lineWidth = 7; x.strokeRect(X + 9, Y + 9, 110, 494); x.fillStyle = f; x.font = F(98); [...s].forEach((ch, j) => { x.save(); x.translate(X + 64, Y + 74 + 121 * j); x.scale(1, 1.12); x.fillText(ch, 0, 4); x.restore(); }); });
    T.BOARD.forEach(([s, b, f], i) => { const X = 1024 + (i % 2) * 512, Y = ((i / 2) | 0) * 256; x.save(); x.beginPath(); x.rect(X, Y, 512, 256); x.clip(); x.fillStyle = b; x.fillRect(X, Y, 512, 256); x.globalAlpha = 0.16; x.fillStyle = f; for (let k = 0; k < 14; k += 2) { x.beginPath(); x.moveTo(X + 256, Y + 150); x.arc(X + 256, Y + 150, 420, (k / 14) * 6.283, ((k + 1) / 14) * 6.283); x.fill(); } x.globalAlpha = 1; x.strokeStyle = f; x.lineWidth = 9; x.strokeRect(X + 12, Y + 12, 488, 232); x.fillStyle = f; const n = [...s].length; if (n > 5) { const m = Math.ceil(n / 2), a = [...s]; x.font = F(98); x.fillText(a.slice(0, m).join('').trim(), X + 256, Y + 78, 460); x.fillText(a.slice(m).join('').trim(), X + 256, Y + 184, 460); } else { x.font = F(116); x.fillText(s, X + 256, Y + 134, 470); } x.restore(); });
    x.fillStyle = '#fff'; x.fillRect(2040, 1016, 8, 8); return tex(c, { an: 8 });
  };

  // 柏油路：一格 15.2 × 15.2 公尺
  T.road = () => {
    const [c, x] = cv(1024, 1024); x.fillStyle = '#6d6664'; x.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 26000; i++) { const v = rr(70, 140); x.fillStyle = `rgba(${v},${v * 0.96},${v * 0.92},.35)`; x.fillRect(rr(0, 1024), rr(0, 1024), rr(1, 3), rr(1, 3)); }
    for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(48,44,46,${rr(0.2, 0.45)})`; x.fillRect(rr(160, 800), rr(0, 800), rr(60, 200), rr(80, 240)); }
    x.strokeStyle = 'rgba(38,34,34,.6)'; x.lineWidth = 3; for (let i = 0; i < 8; i++) { let a = rr(150, 870), b = rr(0, 1024); x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 7; k++) x.lineTo((a += rr(-34, 34)), (b += rr(8, 40))); x.stroke(); }
    x.fillStyle = '#e8b93a'; x.fillRect(500, 0, 9, 1024); x.fillRect(516, 0, 9, 1024); x.fillStyle = 'rgba(238,232,220,.85)'; for (const X of [140, 876]) x.fillRect(X, 0, 9, 1024); for (let j = 0; j < 4; j++) { x.fillRect(318, j * 256 + 30, 8, 130); x.fillRect(698, j * 256 + 30, 8, 130); }
    for (const X of [0, 1024 - 130]) { x.fillStyle = '#a8968a'; x.fillRect(X, 0, 130, 1024); for (let j = 0; j < 40; j++) for (let i = 0; i < 5; i++) { x.fillStyle = hsl(rr(10, 34), rr(14, 26), rr(50, 64)); x.fillRect(X + i * 26 + 1, j * 25.6 + 1, 24, 23.6); } }
    return tex(c, { rep: true, an: 8 });
  };
  // 路面上的貓腳印
  T.print = () => { const [c, x] = cv(256, 256); x.fillStyle = 'rgba(20,16,18,.85)'; const el = (a, b, r, s) => { x.beginPath(); x.ellipse(a, b, r, s, 0, 0, 7); x.fill(); }; el(128, 158, 52, 40); el(58, 102, 20, 27); el(102, 66, 21, 29); el(154, 66, 21, 29); el(198, 102, 20, 27); x.strokeStyle = 'rgba(20,16,18,.7)'; for (let i = 0; i < 18; i++) { let a = (i / 18) * 6.283 + rr(-0.1, 0.1), r = 70; x.lineWidth = rr(2, 5); x.beginPath(); x.moveTo(128 + Math.cos(a) * r, 130 + Math.sin(a) * r); for (let k = 0; k < 3; k++) { a += rr(-0.14, 0.14); r += rr(8, 18); x.lineTo(128 + Math.cos(a) * r, 130 + Math.sin(a) * r); } x.stroke(); } return tex(c); };
  // 屋頂居民舉的牌子
  T.PLEA = [MGI18N.t('tex27'), MGI18N.t('tex28'), MGI18N.t('tex29'), MGI18N.t('tex30'), MGI18N.t('tex31'), MGI18N.t('tex32'), MGI18N.t('tex33'), MGI18N.t('tex34')];
  // 里長立牌、宣傳車看板、瓦斯桶上的字。左上三格是三種里長
  T.PINW = [0.996, 0.001, 0.999, 0.004];
  T.pin = () => {
    const [c, x] = cv(1024, 2048 / 2 * 1); const S = 320 / 4.8, line = (w, col = '#3a1a12') => { x.lineWidth = w; x.strokeStyle = col; x.lineJoin = x.lineCap = 'round'; }, el = (a, b, r, q, col, st = 1) => { x.beginPath(); x.ellipse(a, b, r, q, 0, 0, 6.2832); x.fillStyle = col; x.fill(); if (st) x.stroke(); };
    // 高度也用 940 像素對 9.4 公尺，所以圖是拉長的，畫的時候壓回來
    for (let i = 0; i < 3; i++) { x.save(); x.beginPath(); x.rect(i * 320, 0, 320, 940); x.clip(); x.translate(i * 320 + 160, 470); x.scale(S, 100); x.fillStyle = '#ffd23f'; x.fillRect(-2.4, -4.7, 4.8, 9.4); line(0.13);
      // 身體：背心、白襯衫、紅布條
      x.fillStyle = '#fffaf0'; x.fillRect(-2.4, -1.1, 4.8, 6); x.fillStyle = ['#1f6fb8', '#d8432e', '#2f8f5a'][i]; x.beginPath(); x.moveTo(-2.4, -1.2); x.lineTo(-0.75, -1.2); x.lineTo(-0.5, 5); x.lineTo(-2.4, 5); x.fill(); x.beginPath(); x.moveTo(2.4, -1.2); x.lineTo(0.75, -1.2); x.lineTo(0.5, 5); x.lineTo(2.4, 5); x.fill();
      x.fillStyle = '#e02818'; x.beginPath(); x.moveTo(-0.55, -0.9); x.lineTo(0.55, -0.9); x.lineTo(0.3, 0.2); x.lineTo(-0.3, 0.2); x.fill();
      // 頭：光頭、兩撮頭髮、濃眉、小鬍子
      el(-1.5, -2.5, 0.42, 0.5, '#efb58c'); el(1.5, -2.5, 0.42, 0.5, '#efb58c'); el(0, -2.75, 1.5, 1.75, '#ffcf9f'); x.fillStyle = '#3a2a26'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 1.42, -3.2, 0.3, 0.62, s * 0.2, 0, 6.2832); x.fill(); } x.fillStyle = '#ffffffb0'; x.beginPath(); x.ellipse(-0.5, -3.95, 0.45, 0.22, -0.4, 0, 6.2832); x.fill();
      for (const s of [-1, 1]) { el(s * 0.6, -2.75, 0.42, i === 1 ? 0.5 : 0.4, '#ffffff'); x.fillStyle = '#2a120c'; x.beginPath(); x.arc(s * 0.52, -2.68, 0.2, 0, 6.2832); x.fill(); line(0.3, '#3a2a26'); x.beginPath(); x.moveTo(s * 1.05, -3.42); x.lineTo(s * 0.22, -3.12); x.stroke(); line(0.13); }
      el(0, -2.3, 0.3, 0.24, '#f2a578'); x.fillStyle = '#3a2a26'; x.beginPath(); x.ellipse(-0.42, -1.92, 0.5, 0.17, -0.2, 0, 6.2832); x.ellipse(0.42, -1.92, 0.5, 0.17, 0.2, 0, 6.2832); x.fill(); if (i === 1) el(0, -1.5, 0.42, 0.3, '#8a1f18'); else { line(0.12); x.beginPath(); x.arc(0, -1.25, 0.42, 3.6, 5.8); x.stroke(); }
      // 手：擋、比叉、拿大聲公
      line(0.13); if (i === 0) { x.fillStyle = '#ffcf9f'; x.beginPath(); x.roundRect(-0.85, 1.0, 1.7, 1.5, 0.4); x.fill(); x.stroke(); for (let k = 0; k < 4; k++) { x.beginPath(); x.roundRect(-0.85 + k * 0.43, 0.02 - (k === 1 || k === 2 ? 0.22 : 0), 0.4, 1.3, 0.2); x.fill(); x.stroke(); } x.beginPath(); x.roundRect(0.78, 1.1, 0.75, 0.42, 0.2); x.fill(); x.stroke(); }
      else if (i === 1) { for (const r of [0.75, -0.75]) { x.save(); x.translate(0, 1.2); x.rotate(r); x.fillStyle = '#ffcf9f'; x.beginPath(); x.roundRect(-0.4, -1.75, 0.8, 3.5, 0.4); x.fill(); x.stroke(); x.restore(); } }
      else { x.fillStyle = '#fffaf0'; x.beginPath(); x.moveTo(-0.5, 0.75); x.lineTo(1.7, -0.1); x.lineTo(1.7, 2.5); x.lineTo(-0.5, 1.65); x.closePath(); x.fill(); x.stroke(); el(1.7, 1.2, 0.35, 1.3, '#e24a36'); el(-0.55, 1.2, 0.5, 0.55, '#ffcf9f'); }
      x.restore(); x.save(); x.translate(i * 320 + 160, 805); x.fillStyle = '#e02818'; x.fillRect(-160, -62, 320, 130); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.scale(1, 1.45); x.font = F(66); x.fillText([MGI18N.t('tex35'), MGI18N.t('tex36'), MGI18N.t('tex37')][i], 0, 4, 296); x.restore(); }
    x.fillStyle = '#ffe45c'; x.fillRect(0, 940, 320, 84); x.fillStyle = '#d8321e'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(160, 984); x.scale(1.9, 1); x.font = F(66); x.fillText(MGI18N.t('tex38'), 0, 0, 158); x.restore(); x.fillStyle = '#fff6dc'; x.fillRect(640, 940, 260, 84); x.fillStyle = '#c42318'; x.save(); x.translate(768, 984); x.scale(1.35, 1); x.font = F(70); x.fillText(MGI18N.t('tex39'), 0, 0, 170); x.restore(); x.fillStyle = '#fff'; x.fillRect(1010, 1000, 14, 24); const [d, y] = cv(512, 512); y.drawImage(c, 0, 0, 512, 512); y.fillStyle = '#000'; y.fillRect(0, 471, 512, 41); return [tex(c), tex(d)];
  };
  // 鐵皮屋屋頂上的牌子
  T.SHED = [MGI18N.t('tex40'), MGI18N.t('tex41'), MGI18N.t('tex42'), MGI18N.t('tex43'), MGI18N.t('tex44'), MGI18N.t('tex45'), MGI18N.t('tex46'), MGI18N.t('tex47')];
  T.shed = () => { const [c, x] = cv(1024, 256); x.textAlign = 'center'; x.textBaseline = 'middle'; T.SHED.forEach((s, i) => { const X = (i % 4) * 256, Y = ((i / 4) | 0) * 128; x.fillStyle = ['#fffbe8', '#ffe45c'][(i + ((i / 4) | 0)) % 2]; x.fillRect(X, Y, 256, 128); x.strokeStyle = '#8a2418'; x.lineWidth = 7; x.strokeRect(X + 8, Y + 8, 240, 112); x.fillStyle = '#c42318'; x.save(); x.translate(X + 128, Y + 68); x.font = F(s.length > 3 ? 58 : s.length > 2 ? 72 : 88); x.fillText(s, 0, 0, 220); x.restore(); }); x.fillStyle = '#fff'; x.fillRect(1018, 250, 6, 6); return tex(c); };
  T.pleas = () => { const [c, x] = cv(1024, 512); x.textAlign = 'center'; x.textBaseline = 'middle'; T.PLEA.forEach((s, i) => { const X = (i % 4) * 256, Y = ((i / 4) | 0) * 256; x.fillStyle = ['#fffbe8', '#ffe45c', '#ffd9d0', '#e6f6ff'][i % 4]; x.fillRect(X, Y, 256, 256); x.strokeStyle = '#3a2418'; x.lineWidth = 10; x.strokeRect(X + 6, Y + 6, 244, 244); x.fillStyle = i % 3 ? '#c42318' : '#2b1a12'; const a = [...s], n = a.length; if (n > 3) { x.font = F(92); const m = Math.ceil(n / 2); x.fillText(a.slice(0, m).join(''), X + 128, Y + 82, 226); x.fillText(a.slice(m).join(''), X + 128, Y + 180, 226); } else { x.font = F(84); x.fillText(s, X + 128, Y + 134, 226); } }); return tex(c); };
})();
