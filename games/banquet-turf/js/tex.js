// 所有貼圖都是程式畫的：柏油路、花布地毯、帆布花紋、店面、招牌、火花。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {}), T = (G.tex = {}), TAU = Math.PI * 2; let sd = 7; const rnd = () => ((sd = (sd * 48271) % 2147483647) / 2147483647);
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); return c; };
  T.cv = cv; T.font = '"Table","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  const tx = (c, rep, o = {}) => { const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.an || 4; Object.assign(t, o.t); return t; };
  // 無縫：畫的東西超過邊界就在另一邊再畫一次
  const wrapD = (g, S, x, y, r, f) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) if (x + a > -r && x + a < S + r && y + b > -r && y + b < S + r) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } };

  T.road = () => tx(cv(512, 512, (g, S) => {
    g.fillStyle = '#a39c90'; g.fillRect(0, 0, S, S); for (let i = 0; i < 90; i++) { const x = rnd() * S, y = rnd() * S, r = 20 + rnd() * 70, v = rnd() < 0.5; wrapD(g, S, x, y, r, () => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, v ? 'rgba(60,54,50,.16)' : 'rgba(210,200,185,.13)'); q.addColorStop(1, 'rgba(120,120,120,0)'); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); }); }
    for (let i = 0; i < 9000; i++) { const v = rnd(); g.fillStyle = v < 0.5 ? `rgba(40,36,34,${0.1 + rnd() * 0.25})` : `rgba(235,228,214,${0.08 + rnd() * 0.22})`; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2); }
    g.strokeStyle = 'rgba(38,34,32,.5)'; g.lineWidth = 1.6; g.lineJoin = 'round'; for (let i = 0; i < 6; i++) { let x = 40 + rnd() * (S - 80), y = 40 + rnd() * (S - 80), a = rnd() * TAU; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 12; k++) { a += (rnd() - 0.5) * 1.3; x += Math.cos(a) * 11; y += Math.sin(a) * 11; if (x < 4 || y < 4 || x > S - 4 || y > S - 4) break; g.lineTo(x, y); } g.stroke(); }
    // 補過的柏油
    g.fillStyle = 'rgba(58,55,54,.42)'; g.fillRect(300, 70, 120, 74); g.fillRect(60, 330, 84, 118); g.strokeStyle = 'rgba(30,28,27,.4)'; g.strokeRect(300, 70, 120, 74); g.strokeRect(60, 330, 84, 118);
  }), true, { an: 8 });

  // 大紅花布：牡丹、葉子、小白花
  T.flower = () => tx(cv(512, 512, (g, S) => {
    g.fillStyle = '#cf1f2a'; g.fillRect(0, 0, S, S);
    const leaf = (x, y, a, l) => wrapD(g, S, x, y, l, () => { g.rotate(a); g.fillStyle = '#1f7a4a'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -l * 0.34, l, 0); g.quadraticCurveTo(l * 0.5, l * 0.34, 0, 0); g.fill(); g.strokeStyle = '#8fd49a'; g.lineWidth = 3; g.beginPath(); g.moveTo(l * 0.1, 0); g.lineTo(l * 0.85, 0); g.stroke(); });
    const peony = (x, y, r, C) => { for (let i = 0; i < 6; i++) leaf(x + Math.cos((i / 6) * TAU + r) * r * 0.75, y + Math.sin((i / 6) * TAU + r) * r * 0.75, (i / 6) * TAU + r, r * 0.8); wrapD(g, S, x, y, r * 1.2, () => { [[1, 8, 0], [0.74, 7, 0.4], [0.48, 6, 0.9]].forEach(([k, n, o], j) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + o; g.fillStyle = C[j]; g.beginPath(); g.arc(Math.cos(a) * r * k * 0.6, Math.sin(a) * r * k * 0.6, r * k * 0.42, 0, TAU); g.fill(); g.strokeStyle = C[3]; g.lineWidth = 2.5; g.stroke(); } }); g.fillStyle = '#ffd45e'; g.beginPath(); g.arc(0, 0, r * 0.2, 0, TAU); g.fill(); }); };
    const mum = (x, y, r) => wrapD(g, S, x, y, r, () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.fillStyle = '#fff3e6'; g.beginPath(); g.ellipse(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.42, r * 0.22, a, 0, TAU); g.fill(); } g.fillStyle = '#ffb52e'; g.beginPath(); g.arc(0, 0, r * 0.26, 0, TAU); g.fill(); });
    peony(130, 140, 96, ['#f58fae', '#fbb6c8', '#ffe0e6', '#d6567d']); peony(388, 372, 104, ['#f7a23c', '#ffc46a', '#ffe7b0', '#c9731a']); peony(392, 104, 62, ['#ffe9ec', '#ffffff', '#fff6d8', '#e79aac']); peony(122, 396, 66, ['#ffe9ec', '#ffffff', '#fff6d8', '#e79aac']);
    for (const [x, y, r] of [[262, 38, 26], [258, 250, 32], [20, 268, 24], [500, 246, 22], [262, 470, 24], [226, 330, 18], [300, 178, 18]]) mum(x, y, r);
  }), true, { an: 8 });

  // 對手的花紋：四種各放一個色版
  T.pats = () => { const S = 128, mk = (f) => cv(S, S, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.fillStyle = '#fff'; f(g); }).getContext('2d').getImageData(0, 0, S, S).data;
    const L = [mk((g) => { g.fillRect(0, 0, S / 2, S); g.fillStyle = '#888'; g.fillRect(S / 2 + 12, 0, 6, S); g.fillRect(S - 18, 0, 6, S); }), mk((g) => { g.fillRect(0, 0, S / 2, S / 2); g.fillRect(S / 2, S / 2, S / 2, S / 2); }), mk((g) => { for (const [x, y] of [[32, 32], [96, 96]]) { g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x + 22, y); g.lineTo(x, y + 30); g.lineTo(x - 22, y); g.fill(); } g.fillStyle = '#999'; for (const [x, y] of [[96, 32], [32, 96]]) { g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); } }), mk((g) => { for (const [x, y] of [[32, 32], [96, 96]]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.beginPath(); g.arc(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 11, 0, TAU); g.fill(); } } g.fillStyle = '#777'; for (const [x, y] of [[96, 32], [32, 96]]) { g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); } })];
    const d = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = L[k][i * 4]; const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };

  // 店面：2x4 張拼成一大張。lit 是晚上會亮的部分
  const WALL = ['#d9c7a4', '#9fb9b0', '#d99a86', '#c7c3bb', '#e0b978', '#a9b7c9', '#c98f8f', '#b9c79a'];
  T.houses = () => { const W = 1024, H2 = 512, lit = document.createElement('canvas'); lit.width = W; lit.height = H2; const l = lit.getContext('2d'); l.fillStyle = '#000'; l.fillRect(0, 0, W, H2);
    const c = cv(W, H2, (g) => { for (let k = 0; k < 8; k++) { const X = (k % 4) * 256, Y = (k >> 2) * 256; g.fillStyle = WALL[k]; g.fillRect(X, Y, 256, 256); g.strokeStyle = 'rgba(0,0,0,.09)'; g.lineWidth = 1; for (let y = 0; y < 256; y += 9) { g.beginPath(); g.moveTo(X, Y + y); g.lineTo(X + 256, Y + y); g.stroke(); } for (let x = 0; x < 256; x += 18) { g.beginPath(); g.moveTo(X + x, Y); g.lineTo(X + x, Y + 256); g.stroke(); }
      for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(60,45,30,${0.05 + rnd() * 0.1})`; g.fillRect(X + rnd() * 240, Y, 4 + rnd() * 14, 40 + rnd() * 150); }
      for (let f = 0; f < 3; f++) for (let w = 0; w < 3; w++) { const x = X + 16 + w * 80, y = Y + 12 + f * 62, on = rnd() < 0.55; g.fillStyle = '#5c5f63'; g.fillRect(x - 4, y - 4, 72, 48); g.fillStyle = ['#38505e', '#2e4350', '#4a5f66'][(rnd() * 3) | 0]; g.fillRect(x, y, 64, 40); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(x + 8, y); g.lineTo(x + 26, y); g.lineTo(x + 6, y + 40); g.lineTo(x, y + 40); g.lineTo(x, y + 20); g.fill(); if (on) { l.fillStyle = ['#ffcf7a', '#fff0c0', '#ffb765', '#bfe6ff'][(rnd() * 4) | 0]; l.fillRect(x, y, 64, 40); l.fillStyle = 'rgba(0,0,0,.35)'; l.fillRect(x + 31, y, 3, 40); }
        // 鐵窗
        g.strokeStyle = '#d5d8da'; g.lineWidth = 2.4; for (let q = 0; q <= 5; q++) { g.beginPath(); g.moveTo(x - 2 + q * 13.6, y + 14); g.lineTo(x - 2 + q * 13.6, y + 46); g.stroke(); } g.beginPath(); g.moveTo(x - 4, y + 15); g.lineTo(x + 68, y + 15); g.moveTo(x - 4, y + 46); g.lineTo(x + 68, y + 46); g.stroke(); if (rnd() < 0.4) { g.fillStyle = '#e8eaea'; g.fillRect(x + 36, y + 26, 26, 18); g.fillStyle = '#888'; g.beginPath(); g.arc(x + 49, y + 35, 7, 0, TAU); g.fill(); } else if (rnd() < 0.5) { g.fillStyle = '#3f8f45'; for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(x + 8 + q * 9, y + 41, 6, 0, TAU); g.fill(); } } }
      // 騎樓和鐵捲門
      g.fillStyle = '#3a3230'; g.fillRect(X, Y + 196, 256, 60); g.fillStyle = k % 2 ? '#7d8a92' : '#a5542f'; g.fillRect(X + 12, Y + 204, 108, 52); g.strokeStyle = 'rgba(0,0,0,.25)'; for (let y = 206; y < 256; y += 6) { g.beginPath(); g.moveTo(X + 12, Y + y); g.lineTo(X + 120, Y + y); g.stroke(); } g.fillStyle = '#ffe2a0'; g.fillRect(X + 134, Y + 204, 110, 52); l.fillStyle = '#ffd890'; l.fillRect(X + 134, Y + 204, 110, 52); g.fillStyle = '#8a4a2a'; g.fillRect(X + 140, Y + 232, 98, 24); for (let q = 0; q < 8; q++) { g.fillStyle = ['#d33', '#3a8', '#e9a92c', '#47b'][q % 4]; g.fillRect(X + 144 + q * 12, Y + 216, 9, 14); } } });
    return { map: tx(c, false), lit: tx(lit, false) }; };

  // 招牌：店名都是自己編的
  T.signs = () => tx(cv(1024, 512, (g) => { const S = G.SIGNS, C = [['#c8202a', '#fff2c8'], ['#ffd23c', '#b0121c'], ['#1c6b43', '#fff6d0'], ['#1f4fa3', '#ffffff'], ['#ffffff', '#c8202a'], ['#7a2a8a', '#ffe36a'], ['#f07a1c', '#fff8e0'], ['#123a4a', '#7af0d8']]; S.forEach((s, i) => { const x = (i % 4) * 256, y = ((i / 4) | 0) * 128, [a, b] = C[(i * 3 + ((i / 4) | 0)) % 8]; g.fillStyle = a; g.fillRect(x, y, 256, 128); g.strokeStyle = b; g.lineWidth = 7; g.strokeRect(x + 9, y + 9, 238, 110); g.fillStyle = b; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 88; g.font = `900 ${z}px ${T.font}`; const w = g.measureText(s).width; if (w > 214) { z *= 214 / w; g.font = `900 ${z}px ${T.font}`; } g.fillText(s, x + 128, y + 66); }); }), false);

  T.dot = () => tx(cv(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), false);
  T.make = tx;
})();
