// 用畫布畫出來的圖案：花布、桌巾、窗外、招牌、表情、裂痕。沒有用任何現成圖片。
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
  if (!globalThis.MGI18N?.has('xiaxia-live') || (!MGI18N.has('score') && !location.pathname.endsWith('/tools/peek.html'))) {
    if (window.resumeGame || document.readyState !== 'loading') return mgLoadFailed();
    window.resumeGame = init;
    const root = document.currentScript.getAttribute('src').startsWith('../') ? '../' : '';
    document.write('<script src="' + root + 'js/legacy.js" onerror="window.resumeGame()"><\/script>');
    return;
  }
  const G = (globalThis.G = globalThis.G || {}), T = THREE, TAU = Math.PI * 2;
  const F = (G.FONT = '"XiaXia","PingFang TC","Noto Sans TC",sans-serif');
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); return c; };
  const tx = (c, o = {}) => { const t = new T.CanvasTexture(c); t.colorSpace = o.raw ? T.NoColorSpace : T.SRGBColorSpace; if (o.rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(o.rep[0], o.rep[1]); } t.anisotropy = 4; return t; };
  const circ = (x, a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
  const el = (x, a, b, r, q, c, t = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, q, t, 0, TAU); x.fill(); };
  const rr = (x, a, b, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  const X = (G.tex = { cv, tx });
  const latin = (t) => !/\p{Script=Han}/u.test(t);
  // 拉丁字比漢字窄又長，超出時縮到寬度內；漢字照原樣畫。
  const fit = (x, t, a, b, max) => (latin(t) ? x.fillText(t, a, b, max) : x.fillText(t, a, b));

  // 紅花布：大牡丹
  const peony = (x, a, b, r, c1, c2, c3) => { for (let k = 0; k < 3; k++) { const R = r * (1 - k * 0.3), n = 8 - k; for (let i = 0; i < n; i++) { const t = (i / n) * TAU + k * 0.5; el(x, a + Math.cos(t) * R * 0.56, b + Math.sin(t) * R * 0.56, R * 0.46, R * 0.34, [c1, c2, c3][k], t); } } circ(x, a, b, r * 0.16, '#ffd84f'); };
  const leaf = (x, a, b, r, t, c) => { x.save(); x.translate(a, b); x.rotate(t); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(r * 0.5, -r * 0.5, r, 0); x.quadraticCurveTo(r * 0.5, r * 0.5, 0, 0); x.fill(); x.restore(); };
  X.cloth = () => tx(cv(256, 256, (x) => { x.fillStyle = '#d4232f'; x.fillRect(0, 0, 256, 256); const at = (a, b, f) => { for (const i of [-256, 0, 256]) for (const j of [-256, 0, 256]) f(a + i, b + j); };
    for (const [a, b, r, t] of [[70, 74, 46, 0.6], [70, 74, 46, 2.4], [70, 74, 46, 4.2], [190, 186, 46, 1.4], [190, 186, 46, 3.3], [190, 186, 46, 5.4], [190, 60, 30, 1], [60, 196, 30, 4]]) at(a, b, (p, q) => leaf(x, p + Math.cos(t) * r * 0.7, q + Math.sin(t) * r * 0.7, r, t, '#1f8f6a'));
    at(70, 74, (a, b) => peony(x, a, b, 56, '#ff9db4', '#ffc8d4', '#fff0f2')); at(190, 186, (a, b) => peony(x, a, b, 56, '#fff3ee', '#ffd3dc', '#ff8fae')); at(190, 56, (a, b) => peony(x, a, b, 26, '#ffd35c', '#ffe9a6', '#fff6d8')); at(58, 200, (a, b) => peony(x, a, b, 26, '#8fd0e8', '#c4e8f4', '#f2fbff')); }), { rep: [1, 1] });
  // 塑膠桌巾：格子加水果
  X.table = () => tx(cv(512, 512, (x) => { x.fillStyle = '#fdf3d2'; x.fillRect(0, 0, 512, 512); x.fillStyle = 'rgba(250,150,110,.36)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 128, 0, 64, 512); x.fillRect(0, i * 128, 512, 64); }
    const fr = [(a, b) => { circ(x, a, b, 26, '#f4623c'); leaf(x, a, b - 22, 26, -0.7, '#4aa04a'); circ(x, a - 9, b - 9, 6, 'rgba(255,255,255,.6)'); }, (a, b) => { el(x, a, b, 20, 27, '#f6c02c'); leaf(x, a, b - 24, 24, -1.9, '#3f9a4a'); leaf(x, a, b - 24, 24, -1.2, '#4db05a'); }, (a, b) => { for (let i = 0; i < 6; i++) circ(x, a + (i % 3) * 15 - 15, b + ((i / 3) | 0) * 14 - 6, 10, '#8a5fc0'); leaf(x, a, b - 14, 22, -0.8, '#4aa04a'); }]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) fr[(i * 2 + j) % 3](i * 128 + 96, j * 128 + 96); }), { rep: [2.4, 1.6] });
  X.stone = () => tx(cv(512, 512, (x) => { x.fillStyle = '#c9b9a4'; x.fillRect(0, 0, 512, 512); const R = G.seed(5); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const v = 176 + R() * 34; x.fillStyle = `rgb(${v + 10},${v - 2},${v - 22})`; x.fillRect(((i * 128 + (j % 2) * 64) % 640) - 64 + 3, j * 128 + 3, 122, 122); } for (let i = 0; i < 2600; i++) { x.fillStyle = R() < 0.5 ? 'rgba(70,50,40,.12)' : 'rgba(255,250,235,.14)'; x.fillRect(R() * 512, R() * 512, 3, 3); } }), { rep: [4, 4] });
  X.mat = () => tx(cv(256, 256, (x) => { x.fillStyle = '#d9b777'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#cfa862' : '#e4c78c'; x.fillRect(0, i * 16, 256, 14); } x.strokeStyle = 'rgba(120,80,30,.35)'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(i * 64 + 20, 0); x.lineTo(i * 64 + 20, 256); x.stroke(); } }), { rep: [4, 3] });
  X.steel = () => tx(cv(256, 256, (x) => { const R = G.seed(8); x.fillStyle = '#d6dde0'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 700; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(90,110,120,.09)'; x.fillRect(R() * 256 - 60, R() * 256, 90 + R() * 80, 1); } }), { rep: [3, 2] });

  // 窗外。kind 是第幾場的景色
  X.window = (kind) => tx(cv(512, 512, (x, w, h) => {
    const sky = { calm: ['#1b2a5e', '#5a4a8c', '#f0916a'], cold: ['#1a2d4a', '#3f6a8c', '#9cc0cf'], typhoon: ['#1c2530', '#38485a', '#6a7a80'], moon: ['#101c4a', '#2c3a80', '#7a5aa0'], temple: ['#2a1440', '#7a2a4a', '#ff9a4a'], lantern: ['#0e1638', '#2a2a6a', '#8a4a6a'], year: ['#0c1030', '#2a1a5a', '#a03a7a'] }[kind], g = x.createLinearGradient(0, 0, 0, h * 0.85); sky.forEach((c, i) => g.addColorStop(i / 2, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); const R = G.seed(kind.length * 7 + 3);
    if (kind !== 'typhoon' && kind !== 'cold') for (let i = 0; i < 60; i++) circ(x, R() * w, R() * h * 0.5, 1 + R() * 1.4, 'rgba(255,255,240,.8)');
    if (kind === 'moon') { const m = x.createRadialGradient(330, 130, 30, 330, 130, 160); m.addColorStop(0, 'rgba(255,240,180,.9)'); m.addColorStop(1, 'rgba(255,230,160,0)'); x.fillStyle = m; x.fillRect(0, 0, w, h); circ(x, 330, 130, 66, '#fff3c4'); circ(x, 310, 115, 12, '#f0dca0'); circ(x, 350, 150, 9, '#f0dca0'); }
    // 遠山和一棟很高的樓
    x.fillStyle = 'rgba(40,40,80,.8)'; x.beginPath(); x.moveTo(0, 330); for (let i = 0; i <= 8; i++) x.quadraticCurveTo(i * 64 + 32, 290 - R() * 60, i * 64 + 64, 320 - R() * 20); x.lineTo(512, 512); x.lineTo(0, 512); x.fill();
    if (kind === 'year' || kind === 'calm') { x.fillStyle = '#2b2f5e'; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(124 - i, 360 - i * 26); x.lineTo(120 - i, 334 - i * 26); x.lineTo(164 + i, 334 - i * 26); x.lineTo(160 + i, 360 - i * 26); x.fill(); } x.fillRect(139, 130, 6, 50); for (let i = 0; i < 26; i++) { x.fillStyle = '#ffe49a'; x.fillRect(124 + (i % 5) * 8, 186 + ((i / 5) | 0) * 26, 5, 10); } }
    // 公寓、鐵皮加蓋、水塔、鐵窗
    for (let i = 0; i < 6; i++) { const a = i * 92 - 20, b = 300 + R() * 70, c = ['#7a6a72', '#8a7468', '#66707c', '#9a7a6a'][(R() * 4) | 0]; x.fillStyle = c; x.fillRect(a, b, 86, 300); x.fillStyle = ['#3f8f7a', '#c0604a', '#5a86b0'][i % 3]; x.beginPath(); x.moveTo(a - 4, b); x.lineTo(a + 10, b - 22); x.lineTo(a + 90, b - 22); x.lineTo(a + 90, b); x.fill(); if (i % 2) { rr(x, a + 28, b - 62, 30, 40, 6, '#c9d2d8'); x.fillStyle = '#e8eef2'; x.fillRect(a + 32, b - 58, 6, 32); } for (let j = 0; j < 4; j++) for (let k = 0; k < 2; k++) { const on = R() < 0.65; x.fillStyle = on ? ['#ffd98a', '#ffeec0', '#bfe8ff'][(R() * 3) | 0] : '#3a3a50'; x.fillRect(a + 12 + k * 36, b + 18 + j * 46, 26, 26); x.strokeStyle = 'rgba(30,30,50,.6)'; x.lineWidth = 2; for (let q = 1; q < 4; q++) { x.beginPath(); x.moveTo(a + 12 + k * 36 + q * 6.5, b + 18 + j * 46); x.lineTo(a + 12 + k * 36 + q * 6.5, b + 44 + j * 46); x.stroke(); } } }
    if (kind === 'temple' || kind === 'lantern') for (let i = 0; i < 9; i++) { const a = 30 + i * 58, b = 60 + Math.sin(i * 0.8) * 24; const m = x.createRadialGradient(a, b, 4, a, b, 44); m.addColorStop(0, 'rgba(255,150,60,.8)'); m.addColorStop(1, 'rgba(255,110,40,0)'); x.fillStyle = m; x.fillRect(a - 44, b - 44, 88, 88); if (kind === 'temple') { el(x, a, b, 19, 16, '#ff4a2e'); x.fillStyle = '#ffd35c'; x.fillRect(a - 8, b - 19, 16, 5); x.fillRect(a - 8, b + 14, 16, 5); } }
    if (kind === 'lantern') for (let i = 0; i < 26; i++) { const s = 0.4 + R(), a = R() * w, b = 90 + R() * 220; x.fillStyle = 'rgba(255,180,90,.95)'; x.beginPath(); x.moveTo(a - 9 * s, b); x.lineTo(a - 7 * s, b + 22 * s); x.lineTo(a + 7 * s, b + 22 * s); x.lineTo(a + 9 * s, b); x.quadraticCurveTo(a, b - 12 * s, a - 9 * s, b); x.fill(); }
    if (kind === 'typhoon' || kind === 'cold') { x.strokeStyle = 'rgba(210,230,245,.4)'; x.lineWidth = 2; for (let i = 0; i < 150; i++) { const a = R() * 560, b = R() * h, l = kind === 'typhoon' ? 40 : 18; x.beginPath(); x.moveTo(a, b); x.lineTo(a - l * (kind === 'typhoon' ? 0.9 : 0.2), b + l); x.stroke(); } }
  }));
  X.calendar = (n, name) => tx(cv(256, 340, (x) => { rr(x, 0, 0, 256, 340, 8, '#fffaf0'); x.fillStyle = '#d8232f'; x.fillRect(0, 0, 256, 58); x.fillStyle = '#ffe49a'; x.font = `34px ${F}`; x.textAlign = 'center'; fit(x, MGI18N.t('calendar'), 128, 42, 232); x.fillStyle = '#d8232f'; x.font = `170px ${F}`; x.fillText(n, 128, 220); x.fillStyle = '#4a2a20'; x.font = `36px ${F}`; fit(x, name, 128, 276, 232); x.font = `28px ${F}`; fit(x, MGI18N.t('lucky'), 128, 318, 232); }));
  X.sign = (t, bg, fg, w = 512, h = 128, v = false) => tx(cv(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 8; x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; if (latin(t)) { if (v) { x.translate(w / 2, h / 2); x.rotate(Math.PI / 2); [w, h] = [h, w]; x.translate(-w / 2, -h / 2); } let s = h * 0.62; x.font = `${s}px ${F}`; s *= Math.min(1, (w - 48) / x.measureText(t).width); x.font = `${s}px ${F}`; x.fillText(t, w / 2, h / 2 + 4); } else if (v) { const s = Math.min(w * 0.66, (h - 40) / t.length); x.font = `${s}px ${F}`; [...t].forEach((c, i) => x.fillText(c, w / 2, 20 + s * (i + 0.55))); } else { x.font = `${Math.min(h * 0.62, (w - 60) / t.length)}px ${F}`; x.fillText(t, w / 2, h / 2 + 4); } }));
  X.menu = () => tx(cv(384, 512, (x) => { x.fillStyle = '#12695a'; x.fillRect(0, 0, 384, 512); x.fillStyle = '#ffe49a'; x.font = `48px ${F}`; x.textAlign = 'center'; fit(x, MGI18N.t('menu'), 192, 64, 350); x.textAlign = 'left'; x.font = `32px ${F}`; [MGI18N.t('drink.pearl'), MGI18N.t('taro'), MGI18N.t('drink.lemon'), MGI18N.t('drink.melon'), MGI18N.t('drink.cori')].forEach((t, i) => { x.fillStyle = '#fffaf0'; fit(x, t, 36, 134 + i * 74, 208); x.fillStyle = '#ff9a7a'; x.fillText(MGI18N.t('coin'), 256, 134 + i * 74); }); }));

  // 眼睛 4x3 格：左眼的圖，右眼左右反過來用
  const EYES = (G.EYES = ['ok', 'blink', 'happy', 'shock', 'squint', 'dizzy', 'star', 'tear', 'mad', 'half', 'love', 'x']);
  X.eyes = () => tx(cv(1024, 768, (x) => { EYES.forEach((k, i) => { const a = (i % 4) * 256 + 128, b = ((i / 4) | 0) * 256 + 128; x.save(); x.translate(a, b); x.lineCap = x.lineJoin = 'round'; const ink = '#2b1410', line = (w, f, c = ink) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); f(); x.stroke(); };
    const eye = (sx = 1, sy = 1) => { el(x, 0, 0, 66 * sx, 84 * sy, ink); const g = x.createLinearGradient(0, -20, 0, 84 * sy); g.addColorStop(0, 'rgba(120,60,30,0)'); g.addColorStop(1, 'rgba(196,110,50,.95)'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 4, 56 * sx, 74 * sy, 0, 0, TAU); x.fill(); circ(x, -22 * sx, -34 * sy, 24, '#fff'); circ(x, 22 * sx, 30 * sy, 11, 'rgba(255,255,255,.85)'); };
    if (k === 'ok') eye(); else if (k === 'blink') line(17, () => { x.arc(0, -26, 62, 0.45, Math.PI - 0.45); }); else if (k === 'happy') line(19, () => { x.arc(0, 40, 62, Math.PI + 0.35, -0.35); });
    else if (k === 'shock') { circ(x, 0, 0, 86, '#fff'); line(9, () => x.arc(0, 0, 86, 0, TAU)); circ(x, 0, 0, 22, ink); circ(x, -7, -7, 7, '#fff'); } else if (k === 'squint') line(19, () => { x.moveTo(-54, -46); x.lineTo(44, 2); x.lineTo(-54, 50); });
    else if (k === 'dizzy') line(12, () => { for (let t = 0; t < 19; t += 0.2) x.lineTo(Math.cos(t) * t * 4.1, Math.sin(t) * t * 4.1); }); else if (k === 'star') { eye(); x.fillStyle = '#ffe45c'; x.beginPath(); for (let q = 0; q < 10; q++) { const r = q % 2 ? 22 : 50, t = (q / 10) * TAU - Math.PI / 2; x.lineTo(Math.cos(t) * r, 8 + Math.sin(t) * r); } x.fill(); circ(x, -22, -40, 16, '#fff'); }
    else if (k === 'tear') { eye(1, 0.92); el(x, 0, 62, 62, 26, 'rgba(130,215,255,.95)'); circ(x, -20, 58, 9, '#fff'); circ(x, 22, 66, 7, '#fff'); } else if (k === 'mad') { eye(1, 0.86); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(-100, -100); x.lineTo(100, -100); x.lineTo(100, -14); x.lineTo(-100, -66); x.fill(); x.globalCompositeOperation = 'source-over'; line(16, () => { x.moveTo(-70, -60); x.lineTo(72, -18); }); }
    else if (k === 'half') { eye(1, 0.9); x.globalCompositeOperation = 'destination-out'; x.fillRect(-128, -128, 256, 118); x.globalCompositeOperation = 'source-over'; line(16, () => { x.moveTo(-70, -10); x.lineTo(70, -10); }); } else if (k === 'love') { x.fillStyle = '#ff4a72'; x.beginPath(); x.moveTo(0, 70); x.bezierCurveTo(-120, -10, -70, -96, 0, -36); x.bezierCurveTo(70, -96, 120, -10, 0, 70); x.fill(); circ(x, -34, -28, 12, '#ffd0dc'); }
    else { line(20, () => { x.moveTo(-44, -44); x.lineTo(44, 44); x.moveTo(44, -44); x.lineTo(-44, 44); }); } x.restore(); }); }));
  const MOUTH = (G.MOUTH = ['smile', 'open', 'o', 'wavy', 'big', 'chew', 'tongue', 'grit']);
  X.mouths = () => tx(cv(1024, 512, (x) => { MOUTH.forEach((k, i) => { x.save(); x.translate((i % 4) * 256 + 128, ((i / 4) | 0) * 256 + 128); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#4a1c14'; x.lineWidth = 15; x.beginPath();
    const hole = (w, h, t = 1) => { x.save(); x.beginPath(); x.moveTo(-w, -h * 0.5); x.quadraticCurveTo(0, -h * 0.85, w, -h * 0.5); x.quadraticCurveTo(w * 0.8, h, 0, h); x.quadraticCurveTo(-w * 0.8, h, -w, -h * 0.5); x.fillStyle = '#6a1420'; x.fill(); x.clip(); if (t) el(x, 0, h * 0.95, w * 0.72, h * 0.62, '#ff7d86'); x.restore(); x.stroke(); };
    if (k === 'smile') { x.moveTo(-52, -20); x.quadraticCurveTo(-28, 26, 0, -8); x.quadraticCurveTo(28, 26, 52, -20); x.stroke(); } else if (k === 'open') hole(46, 44); else if (k === 'big') hole(80, 78); else if (k === 'o') { el(x, 0, 4, 26, 32, '#6a1420'); x.ellipse(0, 4, 26, 32, 0, 0, TAU); x.stroke(); }
    else if (k === 'wavy') { x.moveTo(-60, 4); for (let q = 0; q < 4; q++) x.quadraticCurveTo(-45 + q * 30, q % 2 ? 34 : -28, -30 + q * 30, 4); x.stroke(); } else if (k === 'chew') { x.moveTo(-34, 0); x.quadraticCurveTo(0, 20, 34, 0); x.stroke(); el(x, -66, 6, 24, 20, 'rgba(255,120,110,.35)'); el(x, 66, 6, 24, 20, 'rgba(255,120,110,.35)'); }
    else if (k === 'tongue') { hole(50, 40, 0); x.beginPath(); x.roundRect(-24, 4, 48, 78, 24); x.fillStyle = '#ff7d86'; x.fill(); x.stroke(); } else { rr(x, -62, -26, 124, 52, 18, '#fffaf0'); x.roundRect(-62, -26, 124, 52, 18); x.moveTo(-62, 0); x.lineTo(62, 0); for (const q of [-30, 0, 30]) { x.moveTo(q, -26); x.lineTo(q, 26); } x.lineWidth = 9; x.stroke(); } x.restore(); }); }));

  // 裂痕：R 是線，G 是先後（中間先裂）
  X.crack = () => tx(cv(256, 256, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); const R = G.seed(77), go = (a, b, t, l, w) => { while (l > 0) { const s = 7 + R() * 9, c = a + Math.cos(t) * s, d = b + Math.sin(t) * s, o = 1 - Math.hypot(c - 128, d - 128) / 135; x.strokeStyle = `rgb(255,${Math.max(6, o * 255) | 0},0)`; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); a = c; b = d; t += (R() - 0.5) * 1.1; l -= s; if (R() < 0.3 && w > 1) go(a, b, t + (R() < 0.5 ? 1 : -1) * (0.5 + R() * 0.6), l * 0.6, w * 0.7); } }; for (let i = 0; i < 9; i++) go(128, 128, (i / 9) * TAU + R() * 0.4, 120, 3.4); }), { raw: true });
  X.grid = () => tx(cv(256, 256, (x) => { x.clearRect(0, 0, 256, 256); x.strokeStyle = '#e8eef2'; x.lineWidth = 2.6; for (let i = -16; i < 34; i++) { x.beginPath(); x.moveTo(i * 15, 0); x.lineTo(i * 15 + 60, 256); x.stroke(); x.beginPath(); x.moveTo(0, i * 15); x.lineTo(256, i * 15 - 60); x.stroke(); } }));
  X.film = (t) => tx(cv(256, 256, (x) => { circ(x, 128, 128, 128, '#ffe9c4'); x.strokeStyle = '#e8482e'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 108, 0, TAU); x.stroke(); circ(x, 128, 128, 40, '#ff8f7a'); circ(x, 128, 128, 26, '#fff3dc'); circ(x, 128, 128, 11, '#e8482e'); x.fillStyle = '#c8321e'; x.font = `34px ${F}`; x.textAlign = 'center'; fit(x, t || MGI18N.t('special'), 128, 72, 160); fit(x, MGI18N.t('straw'), 128, 214, 160); }));
  X.sticker = (t, bg, fg) => tx(cv(256, 160, (x) => { rr(x, 0, 0, 256, 160, 10, bg); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(12, 12, 232, 136); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${latin(t) ? 52 : Math.min(84, 210 / t.length)}px ${F}`; fit(x, t, 128, 84, 210); }));
  X.truck = () => tx(cv(512, 256, (x) => { x.fillStyle = '#ffcf2e'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#1f8a4c'; x.fillRect(0, 186, 512, 34); x.font = `92px ${F}`; x.textAlign = 'center'; x.fillText(MGI18N.t('trash'), 256, 120, 460); }));
  X.lantern = (t) => tx(cv(256, 128, (x) => { x.fillStyle = '#e8321e'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#ffd35c'; x.fillRect(0, 0, 256, 12); x.fillRect(0, 116, 256, 12); x.font = `76px ${F}`; x.textAlign = 'center'; fit(x, t, 64, 92, 116); fit(x, t, 192, 92, 116); }));
})();
