// 畫面上的字和按鈕：聊天室、點單、人氣、跳出來的字、手勢示範。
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
  const G = (globalThis.G = globalThis.G || {}), $ = (i) => document.getElementById(i), { clamp, pick } = G, TAU = Math.PI * 2;
  const E = {}; for (const k of ['hud', 'eyes', 'goal', 'fill', 'fans', 'need', 'time', 'heat', 'hx', 'hf', 'ask', 'order', 'chat', 'tip', 'big', 'ring', 'rz', 'rp', 'rt', 'pops', 'hand', 'dark', 'flash', 'scr', 'load', 'lb', 'face']) E[k] = $(k);
  // ── 觀眾的大頭貼
  const A = {}, C = (x, a, b, r, c, q = r, t = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, q, t, 0, TAU); x.fill(); };
  const D = { bear: ['#ffe9a8', (x) => { C(x, 14, 16, 9, '#2a2630'); C(x, 50, 16, 9, '#2a2630'); C(x, 32, 34, 25, '#2a2630'); C(x, 32, 42, 12, '#c8a888', 9); x.strokeStyle = '#fff6d8'; x.lineWidth = 5; x.beginPath(); x.arc(32, 46, 14, 0.5, 2.6); x.stroke(); }, '#fff'], cat: ['#d8ecc8', (x) => { x.fillStyle = '#c89a5a'; x.beginPath(); x.moveTo(8, 26); x.lineTo(12, 4); x.lineTo(28, 14); x.moveTo(56, 26); x.lineTo(52, 4); x.lineTo(36, 14); x.fill(); C(x, 32, 35, 24, '#d8aa6a', 21); x.fillStyle = '#6a4a2a'; for (const a of [24, 32, 40]) x.fillRect(a - 2, 13, 4, 11); C(x, 32, 44, 11, '#fff3dc', 8); }], magpie: ['#d0e8ff', (x) => { C(x, 32, 34, 24, '#2a5ac0'); C(x, 32, 26, 22, '#1c2030', 17); x.fillStyle = '#ff5a3a'; x.beginPath(); x.moveTo(24, 38); x.lineTo(40, 38); x.lineTo(32, 54); x.fill(); }, '#ffe14a'], deer: ['#ffe0c0', (x) => { x.strokeStyle = '#8a5a34'; x.lineWidth = 4; x.beginPath(); x.moveTo(22, 18); x.lineTo(14, 2); x.moveTo(18, 10); x.lineTo(8, 9); x.moveTo(42, 18); x.lineTo(50, 2); x.moveTo(46, 10); x.lineTo(56, 9); x.stroke(); C(x, 32, 36, 21, '#c8804a'); for (const [a, b] of [[20, 26], [44, 26], [32, 22]]) C(x, a, b, 3, '#fff'); C(x, 32, 46, 11, '#ffe9cc', 9); }], dolphin: ['#a8e0f0', (x) => { C(x, 32, 34, 25, '#ffd8e0', 23); C(x, 32, 48, 15, '#ffc0cc', 10); }], frog: ['#ffe4f0', (x) => { C(x, 17, 17, 10, '#6ac04a'); C(x, 47, 17, 10, '#6ac04a'); C(x, 32, 37, 26, '#7ad05a', 21); C(x, 32, 46, 18, '#f4f0c0', 9); }], pheasant: ['#f0e0ff', (x) => { C(x, 32, 34, 23, '#2a2a5a'); C(x, 20, 33, 10, '#e0342c'); C(x, 44, 33, 10, '#e0342c'); x.fillStyle = '#ffd35c'; x.beginPath(); x.moveTo(26, 40); x.lineTo(38, 40); x.lineTo(32, 52); x.fill(); }], monkey: ['#e8f0c0', (x) => { C(x, 8, 34, 8, '#e8b088'); C(x, 56, 34, 8, '#e8b088'); C(x, 32, 32, 25, '#8a6a4a'); C(x, 32, 38, 18, '#f0c09a', 16); }], spoon: ['#c8e8dc', (x) => { C(x, 32, 30, 22, '#fffdf6'); C(x, 32, 38, 13, '#2a2630', 11); C(x, 32, 54, 9, '#2a2630', 8); }, '#e04a3a'], crab: ['#ffe8b0', (x) => { C(x, 32, 24, 22, '#d8a46a', 20); x.strokeStyle = '#a06a3a'; x.lineWidth = 3; x.beginPath(); for (let t = 0; t < 14; t += 0.2) x.lineTo(32 + Math.cos(t) * t, 22 + Math.sin(t) * t); x.stroke(); C(x, 32, 48, 18, '#ff7a5a', 12); }], pang: ['#ffd0d8', (x) => { for (let i = 0; i < 9; i++) C(x, 10 + i * 5.5, 14 + Math.abs(i - 4) * 2.4, 9, '#a39da8'); C(x, 32, 38, 22, '#ffe4c4', 20); x.strokeStyle = '#c0392b'; x.lineWidth = 3; for (const a of [22, 42]) { x.beginPath(); x.arc(a, 34, 8, 0, TAU); x.stroke(); } }], host: ['#ffd8a0', (x) => { C(x, 32, 30, 27, '#b8703a', 25); for (let i = 0; i < 7; i++) C(x, 10 + i * 7.3, 13 + Math.abs(i - 3) * 2.6, 7, '#d08a4a', 9); C(x, 32, 38, 22, '#ffe9cb', 19); C(x, 32, 43, 4, '#5a2620', 3); }] };
  const av = (k, n = 64) => { if (!A[k]) A[k] = G.tex.cv(64, 64, (x) => { const d = D[k]; x.fillStyle = d[0]; x.fillRect(0, 0, 64, 64); d[1](x); const e = d[2] || '#241210', y = { crab: 45, spoon: 27, dolphin: 32, frog: 17, magpie: 27, bear: 31 }[k] || 34, w = { frog: 15, crab: 7 }[k] || 10; for (const s of [-1, 1]) { C(x, 32 + s * w, y, 4.4, e, 5); C(x, 32 + s * w - 1.4, y - 1.8, 1.5, e === '#fff' ? '#241210' : '#fff'); } if (!['magpie', 'pheasant', 'spoon'].includes(k)) { x.strokeStyle = '#4a1c14'; x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath(); const m = { crab: 51, frog: 42, dolphin: 46, bear: 41 }[k] || 46; x.arc(32, m, 4.5, 0.3, 2.84); x.stroke(); } }); const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(A[k], 0, 0, n, n); return c; };
  const mk = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  let lastTip = null, lastO = '', rk = '', hx = 0;
  const U = (G.ui = { E, av, mk, icons: {},
    icon(k) { const s = U.icons[k], c = document.createElement('canvas'); c.width = c.height = 128; if (s) c.getContext('2d').drawImage(s, 0, 0); return c; },
    tip(t) { if (t !== lastTip) { lastTip = t; E.tip.textContent = t || ''; } },
    say(who, text, cls = '') { const f = who || pick(G.FANS), m = mk('div', 'm ' + cls), p = mk('p'); m.append(av(f[0])); const s = mk('small'); s.textContent = f[1]; p.append(s, document.createTextNode(text)); m.append(p); E.chat.append(m); while (E.chat.children.length > 7) E.chat.firstChild.remove(); if (Math.random() < 0.5) G.snd.play('msg'); },
    // 串水果時聊天室縮小，不要擋到竹籤尖端
    few(v) { document.getElementById('msgs').classList.toggle('few', !!v); },
    order(l) { if (!l) { E.order.hidden = true; lastO = ''; return; } const k = JSON.stringify(l); if (k === lastO) return; lastO = k; E.order.hidden = false; E.order.textContent = ''; E.order.append(mk('span', '', MGI18N.t('order'))); for (const o of l) { if (o.txt) { E.order.append(mk('div', 'cup', o.txt)); continue; } const d = mk('div', { 1: 'ok', '-1': 'no', 2: 'now' }[o.s] || ''); d.append(U.icon(o.k)); E.order.append(d); } },
    ask(t) { E.ask.hidden = !t; if (t) E.ask.textContent = t; },
    ring(o) { if (!o) { if (rk !== '') { E.ring.style.display = 'none'; rk = ''; } return; } if (rk === '') { E.ring.style.display = 'block'; } const arc = (a, b) => { a = clamp(a, 0, 0.9999) * TAU - TAU / 4; b = clamp(b, 0, 0.9999) * TAU - TAU / 4; return `M${Math.cos(a) * 92} ${Math.sin(a) * 92}A92 92 0 ${b - a > Math.PI ? 1 : 0} 1 ${Math.cos(b) * 92} ${Math.sin(b) * 92}`; }; E.ring.style.transform = `translate(${o.x}px,${o.y}px) scale(${o.r / 92})`; const z = o.a.toFixed(3) + o.b.toFixed(3); if (z !== rk) { rk = z; E.rz.setAttribute('d', arc(o.a, o.b)); } E.rp.setAttribute('d', arc(0, Math.max(0.002, o.p))); E.ring.setAttribute('class', o.p >= o.a && o.p <= o.b ? 'in' : o.p > o.b ? 'over' : ''); if (E.rt.textContent !== o.t) E.rt.textContent = o.t || ''; },
    pop(x, y, t, pts, cls = '') { const w = innerWidth, e = mk('div', 'p ' + cls), i = mk('i'); i.textContent = t; if (pts) { const b = mk('b'); b.textContent = '+' + pts; i.append(b); } e.append(i); let h = (cls.includes('big') ? 40 : 22) * t.length * 0.55 + 8; if (MGI18N.lang === 'en') { E.pops.append(e); h = Math.min(w / 2, i.offsetWidth * 0.59 + 8); } e.style.transform = `translate(${clamp(x, h, w - h)}px,${clamp(y, 150, innerHeight - 30)}px)`; E.pops.append(e); setTimeout(() => e.remove(), 950); while (E.pops.children.length > 12) E.pops.firstChild.remove(); },
    big(t) { E.big.textContent = t; E.big.className = ''; void E.big.offsetWidth; E.big.className = 'go'; },
    flash(k, c = '#fff') { if (G.opt.calm) return; E.flash.style.background = c; E.flash.animate([{ opacity: k }, { opacity: 0 }], 220); }, dark(v) { E.dark.style.opacity = v; },
    heat(h, up) { const v = '×' + h.toFixed(1); if (v !== hx) { hx = v; E.hx.textContent = v; } E.hf.style.transform = `scaleX(${clamp((h - 1) / 4)})`; if (up) { E.heat.className = ''; void E.heat.offsetWidth; E.heat.className = 'up'; } },
    // 手勢示範
    hand(h, t) { if (!h) { if (!E.hand.hidden) E.hand.hidden = true; return; } E.hand.hidden = false; let x, y, dn = 1; const P = h.pts, u = (t % 2.1) / 2.1; if (h.kind === 'circle') { const a = t * 4.6; x = h.c[0] + Math.cos(a) * h.r; y = h.c[1] + Math.sin(a) * h.r * 0.7; } else if (h.kind === 'hold') { [x, y] = P[0]; dn = u > 0.2 && u < 0.85; } else if (h.kind === 'shake') { x = h.c[0]; y = h.c[1] + Math.sin(t * 15) * h.r; } else { const n = P.length - 1, v = clamp((u - 0.12) / 0.7) * n, i = Math.min(n - 1, v | 0), f = v - i, e = f * f * (3 - 2 * f); x = P[i][0] + (P[i + 1][0] - P[i][0]) * e; y = P[i][1] + (P[i + 1][1] - P[i][1]) * e; dn = u > 0.08 && u < 0.86; } E.hand.style.transform = `translate(${x}px,${y}px)`; E.hand.className = dn ? 'dn' : ''; },
    // 飄過來的斗內，點一下就收到
    dona(k, x, y, cb) { const b = mk('button', 'dona'); b.append(U.icon(k)); b.setAttribute('aria-label', MGI18N.t('donate')); b.style.left = x + 'px'; b.style.top = y + 'px'; let ok = 1; b.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (!ok) return; ok = 0; b.remove(); cb(x + 38, y + 30); }); E.hud.append(b); return b; },
  });
})();
