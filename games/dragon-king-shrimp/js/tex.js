// 全部的貼圖都在開場時用畫布現畫：招牌、鐵皮、磁磚、海報、雜訊。店名都是自己編的。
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
  const G = (globalThis.G = globalThis.G || {}), R = G.rng(77), F = '900 ';
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const FONT = '"Shrimp","Noto Sans TC","PingFang TC",sans-serif'; G.FONT = FONT;
  G.makeTex = () => {
    const S = 1024, [c, x] = cv(S, S), T = {}, put = (k, X, Y, w, h) => (T[k] = [(X + 1) / S, 1 - (Y + h - 1) / S, (X + w - 1) / S, 1 - (Y + 1) / S]);
    x.fillStyle = '#101418'; x.fillRect(0, 0, S, S);
    // 霓虹字：先一層寬的光，再一條亮的管子
    const neon = (k, s, X, Y, w, h, col, o = {}) => { const v = o.v; x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.fillStyle = o.bg || '#0b0d14'; x.fillRect(X, Y, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; const n = [...s].length, fs = o.fs || (v ? Math.min(w * 0.78, (h * 0.92) / n) : Math.min(h * 0.78, (w * 0.9) / (n * (o.cw || 1)))); x.font = F + fs + 'px ' + FONT; const ch = (f) => { if (v) [...s].forEach((q, i) => f(q, X + w / 2, Y + h / 2 + (i - (n - 1) / 2) * fs * 1.06)); else f(s, X + w / 2, Y + h / 2 + fs * 0.03); }; x.lineJoin = 'round'; for (const [lw, a] of [[fs * 0.34, 0.12], [fs * 0.2, 0.22], [fs * 0.09, 0.95]]) { x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = lw; ch((q, a, b) => x.strokeText(q, a, b)); } x.globalAlpha = 1; x.fillStyle = o.in || col; ch((q, a, b) => x.fillText(q, a, b)); x.globalAlpha = 0.55; x.fillStyle = '#fff2e0'; ch((q, a, b) => x.fillText(q, a, b)); x.globalAlpha = 1; if (o.box) { x.strokeStyle = o.box; x.lineWidth = 7; x.strokeRect(X + 9, Y + 9, w - 18, h - 18); x.strokeStyle = '#ffffffb0'; x.lineWidth = 2; x.strokeRect(X + 9, Y + 9, w - 18, h - 18); } x.restore(); put(k, X, Y, w, h); };
    neon('big', MGI18N.t('tex1'), 0, 0, 512, 256, '#ff2f86', { box: '#1fe0ff' }); neon('h24', MGI18N.t('sign.hours'), 512, 0, 256, 128, '#28f0c0', { fs: 104 }); neon('hot', MGI18N.t('tex2'), 768, 0, 256, 128, '#ff7a1a', { box: '#ffd23c' }); neon('open', MGI18N.t('tex3'), 512, 128, 256, 128, '#ffd23c', { bg: '#2a0a0a' }); neon('beer', MGI18N.t('tex4'), 768, 128, 256, 128, '#3a9bff', { bg: '#06122a' });
    [['v1', MGI18N.t('tex5'), '#ff3a5a'], ['v2', MGI18N.t('tex6'), '#ffb52a'], ['v3', MGI18N.t('tex7'), '#38e08a'], ['v4', MGI18N.t('tex8'), '#2ab8ff'], ['v5', MGI18N.t('tex9'), '#ff5ac8'], ['v6', MGI18N.t('tex10'), '#b46aff'], ['v7', MGI18N.t('tex11'), '#ffd23c'], ['v8', MGI18N.t('tex12'), '#ff4a2a']].forEach(([k, s, q], i) => neon(k, s, i * 128, 256, 128, 384, q, { v: 1, box: i % 2 ? q : null, bg: ['#1a0710', '#1d1204', '#04160e', '#04121d'][i % 4] }));
    // 白底和紅底的燈箱招牌
    const board = (k, s, X, Y, w, h, bg, fg, o = {}) => { x.fillStyle = bg; x.fillRect(X, Y, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; const L = s.split('\n'), fs = o.fs || Math.min((h * 0.8) / L.length, (w * 0.9) / Math.max(...L.map((l) => [...l].length))); x.font = F + fs + 'px ' + FONT; L.forEach((l, i) => x.fillText(l, X + w / 2, Y + h / 2 + (i - (L.length - 1) / 2) * fs * 1.12)); if (o.line) { x.strokeStyle = o.line; x.lineWidth = 6; x.strokeRect(X + 7, Y + 7, w - 14, h - 14); } put(k, X, Y, w, h); };
    board('nodragon', MGI18N.t('tex13'), 0, 640, 256, 96, '#fff4d8', '#d01818', { line: '#d01818' }); board('price', MGI18N.t('tex14'), 256, 640, 160, 96, '#ffe24a', '#1a1a1a'); board('rule1', MGI18N.t('tex15'), 416, 640, 192, 96, '#e01f1f', '#fff'); board('shop1', MGI18N.t('tex16'), 608, 640, 208, 96, '#ffcf2a', '#c01010'); board('shop2', MGI18N.t('tex17'), 816, 640, 208, 96, '#1658b8', '#fff');
    board('shop3', MGI18N.t('tex18'), 0, 736, 256, 80, '#ff8ab8', '#fff'); board('shop4', MGI18N.t('tex19'), 256, 736, 256, 80, '#0f7a3c', '#ffe88a'); board('shop5', MGI18N.t('tex20'), 512, 736, 192, 80, '#e82a12', '#ffe23c'); board('shop6', MGI18N.t('tex21'), 704, 736, 192, 80, '#1f8a4a', '#fff'); board('foam', MGI18N.t('tex22'), 896, 736, 128, 80, '#f0f0ea', '#2a6ad0');
    // 浪板、磁磚、鐵捲門、窗
    { const X = 0, Y = 816, w = 192, h = 128; for (let i = 0; i < w; i++) { const s = Math.sin((i / 16) * 6.283), v = 118 + s * 46; x.fillStyle = `rgb(${v * 0.74 | 0},${v * 0.9 | 0},${v * 0.93 | 0})`; x.fillRect(X + i, Y, 1, h); } for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${120 + R() * 60},${60 + R() * 30},30,${R() * 0.28})`; x.fillRect(X + R() * w, Y + R() * h, 2 + R() * 7, 8 + R() * 46); } put('tin', X, Y, w, h); }
    { const X = 192, Y = 816, w = 128, h = 128, q = ['#2f8fc0', '#3aa6cf', '#2a7fb4', '#49b8d4', '#e8f4f2']; x.fillStyle = '#cfe0dc'; x.fillRect(X, Y, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = q[(R() * 4.35) | 0]; x.fillRect(X + i * 16 + 1, Y + j * 16 + 1, 14, 14); x.fillStyle = '#ffffff38'; x.fillRect(X + i * 16 + 2, Y + j * 16 + 2, 12, 3); } put('tile', X, Y, w, h); }
    { const X = 320, Y = 816, w = 128, h = 128; for (let i = 0; i < h; i += 8) { x.fillStyle = i % 16 ? '#6f7a80' : '#8b969b'; x.fillRect(X, Y + i, w, 8); x.fillStyle = '#3a4246'; x.fillRect(X, Y + i, w, 1.5); } put('door', X, Y, w, h); }
    { const X = 448, Y = 816, w = 128, h = 128; x.fillStyle = '#2a2320'; x.fillRect(X, Y, w, h); const gr = x.createLinearGradient(0, Y, 0, Y + h); gr.addColorStop(0, '#ffe2a0'); gr.addColorStop(1, '#ff9a4a'); x.fillStyle = gr; x.fillRect(X + 8, Y + 8, w - 16, h - 16); x.fillStyle = '#2a2320'; for (const i of [38, 68, 98]) x.fillRect(X + i - 2, Y, 4, h); x.fillRect(X, Y + 60, w, 5); x.fillStyle = '#5a2a18a0'; x.fillRect(X + 74, Y + 70, 20, 50); x.beginPath(); x.arc(X + 84, Y + 64, 9, 0, 7); x.fill(); put('win', X, Y, w, h); }
    { const X = 576, Y = 816, w = 128, h = 128; x.fillStyle = '#1a2430'; x.fillRect(X, Y, w, h); x.fillStyle = '#31485e'; x.fillRect(X + 8, Y + 8, w - 16, h - 16); x.fillStyle = '#1a2430'; x.fillRect(X + 61, Y, 6, h); x.strokeStyle = '#0d1218'; x.lineWidth = 3; for (let i = 14; i < 128; i += 14) { x.beginPath(); x.moveTo(X + i, Y); x.lineTo(X + i, Y + h); x.stroke(); } put('wind', X, Y, w, h); }
    // 泡沫箱、菜單、貨架
    { const X = 704, Y = 816, w = 160, h = 128; x.fillStyle = '#eef2ee'; x.fillRect(X, Y, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = R() < 0.5 ? '#ffffff' : '#d4dcd8'; x.beginPath(); x.arc(X + R() * w, Y + R() * h, 2 + R() * 3, 0, 7); x.globalAlpha = 0.5; x.fill(); } x.globalAlpha = 1; put('foamt', X, Y, w, h); }
    { const X = 864, Y = 816, w = 160, h = 128; x.fillStyle = '#c8202a'; x.fillRect(X, Y, w, h); for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#fff' : '#ffe24a'; x.fillRect(X + 10, Y + 12 + i * 23, 78 + R() * 20, 11); x.fillStyle = '#fff'; x.fillRect(X + 118, Y + 12 + i * 23, 30, 11); } put('menu', X, Y, w, h); }
    // 雨棚條紋
    { const X = 0, Y = 944, w = 256, h = 72; for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#f4f0e6' : '#d8262a'; x.fillRect(X + i * 16, Y, 16, h); } put('awn', X, Y, w, h); }
    { const X = 256, Y = 944, w = 256, h = 72; for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#f4f0e6' : '#1f7ac8'; x.fillRect(X + i * 16, Y, 16, h); } put('awn2', X, Y, w, h); }
    { const X = 512, Y = 944, w = 256, h = 72; x.fillStyle = '#ffd21a'; x.fillRect(X, Y, w, h); x.fillStyle = '#1a1a1a'; for (let i = -2; i < 9; i++) { x.beginPath(); x.moveTo(X + i * 36, Y + h); x.lineTo(X + i * 36 + 18, Y + h); x.lineTo(X + i * 36 + 54, Y); x.lineTo(X + i * 36 + 36, Y); x.save(); x.fill(); x.restore(); } put('warn', X, Y, w, h); }
    x.fillStyle = '#fff'; x.fillRect(0, S - 8, 8, 8); G.UVS = T;
    const tx = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; Object.assign(t, o); return t; };
    // 可以無縫重複的雜訊
    const N = 256, d = new Uint8Array(N * N * 4), oct = (P, sd) => { const r = G.rng(sd), g = [...Array(P * P)].map(r); return (u, v) => { u *= P; v *= P; const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), at = (m, n) => g[(((n % P) + P) % P) * P + (((m % P) + P) % P)]; return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - q) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * q; }; }, fb = (P, sd) => { const o = [oct(P, sd), oct(P * 2, sd + 1), oct(P * 4, sd + 2), oct(P * 8, sd + 3)]; return (u, v) => o[0](u, v) * 0.5 + o[1](u, v) * 0.27 + o[2](u, v) * 0.15 + o[3](u, v) * 0.08; }, A = fb(4, 1), B = fb(8, 9), H = oct(128, 5), D = fb(16, 31);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 4, u = i / N, v = j / N; d[k] = Math.max(0, Math.min(255, (A(u, v) - 0.5) * 420 + 128)); d[k + 1] = Math.max(0, Math.min(255, (B(u, v) - 0.5) * 420 + 128)); d[k + 2] = H(u, v) * 255; d[k + 3] = Math.max(0, Math.min(255, (D(u, v) - 0.5) * 420 + 128)); }
    const nz = new THREE.DataTexture(d, N, N); nz.wrapS = nz.wrapT = THREE.RepeatWrapping; nz.magFilter = THREE.LinearFilter; nz.minFilter = THREE.LinearMipmapLinearFilter; nz.generateMipmaps = true; nz.needsUpdate = true;
    return { atlas: tx(c), noise: nz };
  };
})();
