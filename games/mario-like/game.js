"use strict";(function startMarioLike() {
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
const zhContentReady = () => window.MGI18N?.contentVersions?.['mario-like.zh-Hant'] === 'missions-1';
const enContentReady = () => window.MGI18N?.lang !== 'en' || MGI18N.contentVersions?.['mario-like.en'] === 'missions-1';
// A pre-i18n page can receive this new script through the old worker.
if (!window.MGI18N?.has('mario-like') || MGI18N.boardLabels !== 'mario-like' || !zhContentReady() || !enContentReady() || !MGI18N.has('score')) {
  if (document.readyState !== 'loading') return mgLoadFailed();
  if (!window.MGI18N) document.write('<script src="../../i18n.js"><\/script>');
  if (!window.MGI18N?.has('score')) document.write('<script src="../../lang/score/zh-Hant.js"><\/script>');
  if (!window.MGI18N?.has('mario-like') || MGI18N.boardLabels !== 'mario-like' || !zhContentReady()) document.write('<script src="lang/zh-Hant.js?v=20261228h"><\/script>');
  if (!enContentReady()) document.write('<script src="lang/en.js?v=20261228h"><\/script>');
  document.addEventListener('DOMContentLoaded', startMarioLike, { once: true });
  return;
}
const { t: msg, get: words } = MGI18N;
// ---------- 共用小工具：畫面縮放、文字、按鈕、聲音、輸入 ----------
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const FONT = 'TW,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';
let VW = 390, VH = 780, SC = 1, DPR = 1, UW = 390, CX = 195;
// cabinetHost supplies CSS pixels. Keep the canvas full size and move both
// rendering and hit testing to the same safe origin.
const host = window.cabinetHost;
let insetLeft = 0, insetTop = 0, bleedX = 0, bleedY = 0;
let fullWidth = VW, fullHeight = VH;
window.cabinetGame = {
  state() {
    if (mode === 'play') return paused ? 'pause' : 'play';
    return mode === 'closet' ? 'title' : mode;
  },
  pause() {
    if (mode !== 'play' || paused) return false;
    onUI('pause');
    return paused;
  }
};
if (host) window.addEventListener('cabinetinsets', fit);

function fillScreen(x = 0, y = 0, w = VW, h = VH) {
  if (!host) return ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.resetTransform();
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.restore();
}

function fit() {
  const w = window.innerWidth, h = window.innerHeight;
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  const insets = host?.insets;
  insetLeft = insets?.left || 0;
  insetTop = insets?.top || 0;
  const width = host ? Math.max(1, w - insetLeft - (insets?.right || 0)) : w;
  const height = host ? Math.max(1, h - insetTop - (insets?.bottom || 0)) : h;
  SC = Math.min(width / 390, height / 700);
  VW = width / SC;
  VH = height / SC;
  UW = Math.min(VW, 430);
  CX = VW / 2;
  bleedX = insetLeft / SC;
  bleedY = insetTop / SC;
  fullWidth = w / SC;
  fullHeight = h / SC;
  cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); cv.style.width = w + 'px'; cv.style.height = h + 'px'; if (typeof onFit === 'function') onFit();
}
// 文字：fill 顏色、st 描邊色、lw 描邊粗細、al 對齊、w 字重、max 最大寬度（超過就縮小）
function T(s, x, y, size, o = {}, c = ctx) {
  s = String(s); c.font = `${o.w || 900} ${size}px ${FONT}`; c.textAlign = o.al || 'center'; c.textBaseline = o.bl || 'middle'; if (o.max) { const m = c.measureText(s).width; if (m > o.max) { size *= o.max / m; c.font = `${o.w || 900} ${size}px ${FONT}`; } }
  if (o.st) { c.lineJoin = 'round'; c.strokeStyle = o.st; c.lineWidth = o.lw || size * .22; c.strokeText(s, x, y); } c.fillStyle = o.fill || '#fff'; c.fillText(s, x, y);
}
function wrapText(s, size, max, w = 700, c = ctx) {
  c.font = `${w} ${size}px ${FONT}`;
  const out = [];
  if (MGI18N.lang === 'en') {
    for (const paragraph of String(s).split('\n')) {
      let line = '';
      for (const word of paragraph.split(/\s+/)) {
        const next = line ? line + ' ' + word : word;
        if (line && c.measureText(next).width > max) { out.push(line); line = word; }
        else line = next;
      }
      if (line) out.push(line);
    }
    return out;
  }
  for (const para of String(s).split('\n')) { let line = ''; for (const ch of para) { if (c.measureText(line + ch).width > max && line) { if ('，。！？、」：）'.includes(ch)) { line += ch; out.push(line); line = ''; continue; } out.push(line); line = ch; } else line += ch; } if (line) out.push(line); } return out;
}
function TW(s, x, y, size, max, o = {}, c = ctx) { const L = wrapText(s, size, max, o.w || 700, c), lh = o.lh || size * 1.35; L.forEach((l, i) => T(l, x, y + i * lh, size, { w: 700, ...o }, c)); return L.length * lh; }
function rr(x, y, w, h, r, c = ctx) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const el = (x, y, a, b = a, r = 0, c = ctx) => { c.beginPath(); c.ellipse(x, y, Math.max(.01, a), Math.max(.01, b), r, 0, Math.PI * 2); };
const poly = (p, c = ctx) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
const ink = (f, lw = 2.4, s = '#2a1712', c = ctx) => { if (f) { c.fillStyle = f; c.fill(); } if (lw) { c.strokeStyle = s; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(); } };
const line = (p, lw, s, c = ctx) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.strokeStyle = s; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
// 先畫好存起來，之後直接貼
const BK = {}; function bake(k, w, h, fn, res = 2.5) { if (BK[k]) return BK[k]; const c = document.createElement('canvas'); c.width = Math.ceil(w * res); c.height = Math.ceil(h * res); const g = c.getContext('2d'); g.scale(res, res); g.translate(w / 2, h / 2); fn(g); return BK[k] = { c, w, h }; }
const stamp = (b, x, y, a = 0, s = 1, sy = s) => { ctx.save(); ctx.translate(x, y); if (a) ctx.rotate(a); ctx.drawImage(b.c, -b.w / 2 * s, -b.h / 2 * sy, b.w * s, b.h * sy); ctx.restore(); };
const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3), back = t => { t = Math.min(1, Math.max(0, t)) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };

// ---------- 按鈕 ----------
let UI = [], held = null; const PTR = { down: 0, x: 0, y: 0, id: null };
// 每款遊戲在自己的 render.js 寫 const BTN = { mat: 材質, q: [底色, 深色] }。
// q 是「安靜色」：回電動間、聲音、回標題這些次要按鈕都用它，讓主要按鈕最顯眼。沒寫就照按鈕自己的顏色
// mat 的種類看 btnMat；沒有字的按鈕（卡片、商品格）只留上緣一條細線，不會蓋到裡面的圖
const QUIET = { home: 1, sound: 1, snd: 1, title: 1, quit: 1 }, btnOpt = () => typeof BTN === 'undefined' ? {} : BTN;
function btnMat(m, x, y, w, h, r) {
  const line = (d, c, lw, dash) => { rr(x + d, y + d, w - d * 2, h - d * 2, Math.max(2, r - d)); if (dash) ctx.setLineDash(dash); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(); ctx.setLineDash([]); }, dot = (a, b, q, c) => { ctx.beginPath(); ctx.arc(a, b, q, 0, 7); ctx.fillStyle = c; ctx.fill(); };
  if (m === 'sign') line(5, 'rgba(255,255,255,.5)', 1.6); // 琺瑯招牌：一圈白線
  else if (m === 'gold') line(5, 'rgba(255,214,110,.85)', 1.8); // 春聯紙：一圈金線
  else if (m === 'stitch') line(5, 'rgba(255,255,255,.55)', 1.8, [6, 5]); // 布：車線
  else if (m === 'ticket') { line(5, 'rgba(255,255,255,.4)', 1.4, [2.5, 4]); for (const q of [x, x + w]) dot(q, y + h / 2, 6, '#2a1712'); } // 票券：兩邊撕口
  else if (m === 'plate') { line(4.5, 'rgba(255,255,255,.35)', 1.4); for (const q of [x + 12, x + w - 12]) { dot(q, y + 9, 2.6, 'rgba(42,23,18,.65)'); dot(q - .6, y + 8.4, 1, 'rgba(255,255,255,.8)'); } } // 車牌、鐵牌：上面兩顆螺絲
  else if (m === 'wood') { ctx.strokeStyle = 'rgba(42,23,18,.2)'; ctx.lineWidth = 1.6; for (const [k, a] of [[.24, 3], [.52, -3], [.8, 2.5]]) { ctx.beginPath(); ctx.moveTo(x, y + h * k); ctx.quadraticCurveTo(x + w * .3, y + h * k + a * 1.6, x + w * .55, y + h * k); ctx.quadraticCurveTo(x + w * .8, y + h * k - a * 1.4, x + w, y + h * k + a * .5); ctx.stroke(); } } // 木板：木紋
  else if (m === 'print') { for (let i = 0; i * 7 < w; i++) for (let j = 0; j < 3; j++) dot(x + i * 7 + (j % 2) * 3.5, y + h - 3 - j * 6, 2.5 - j * .7, 'rgba(42,23,18,.2)'); } // 便宜印刷：網點
  else if (m === 'foam') { for (let i = 0; i < w / 9; i++) { const k = Math.sin(i * 91.7) * 43758.5, q = k - Math.floor(k); dot(x + 5 + i * 9, y + 5 + q * (h - 10), 1.6 + q, 'rgba(255,255,255,.28)'); } } // 保麗龍：一粒一粒
  else if (m === 'bulb') { for (let i = 0, n = Math.max(3, Math.round(w / 17)); i < n; i++) for (const q of [y + 5, y + h - 5]) dot(x + 9 + i * (w - 18) / (n - 1), q, 1.9, 'rgba(255,240,170,.9)'); } // 夜市燈泡框
  else if (m === 'jelly') { rr(x + 9, y + 5, Math.min(26, w * .22), 5, 2.5); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill(); dot(x + 9 + Math.min(26, w * .22) + 7, y + 7.5, 2.5, 'rgba(255,255,255,.6)'); } // 塑膠、磁鐵：左上一點反光
  else { ctx.fillStyle = 'rgba(255,255,255,.34)'; ctx.fillRect(x, y, w, 4); }
}
function button(id, x, y, w, h, label, o = {}) {
  if (host && mode === 'title' && id === 'home') label = host.lobbyLabel;
  const B = btnOpt(); if (B.q && QUIET[id] && !o.keep) o = { ...o, fill: B.q[0], dk: B.q[1] };
  UI.push({ id, x, y, w, h, off: o.off }); const p = held === id && !o.off, d = o.flat ? 0 : 5, yy = y + (p ? d - 1 : 0), r = o.r || B.r || 14;
  if (!o.flat) { rr(x, y + d, w, h, r); ink(o.off ? '#6b625c' : o.dk || '#a33a12', 3, o.ink || '#2a1712'); } rr(x, yy, w, h, r); ink(o.off ? '#a59c94' : o.fill || '#ff7a2f', o.lw === undefined ? 3 : o.lw, o.ink || '#2a1712');
  if (!o.flat && !o.off) { ctx.save(); rr(x + 1, yy + 1, w - 2, h - 2, Math.max(2, r - 1)); ctx.clip(); btnMat(label && h >= 40 ? o.mat || B.mat : 0, x, yy, w, h, r); ctx.restore(); }
  if (label) T(label, x + w / 2, yy + h / 2 + (o.sub ? -8 : 1), o.size || 20, { fill: o.col || '#fff', st: o.nost ? null : o.ink || '#2a1712', lw: 4.5, max: w - 14 }); if (o.sub) T(o.sub, x + w / 2, yy + h / 2 + 13, 13, { fill: o.col || '#fff', st: o.nost ? null : o.ink || '#2a1712', lw: 3, w: 800, max: w - 14 });
}
const hitUI = (x, y) => { for (let i = UI.length - 1; i >= 0; i--) { const b = UI[i]; if (x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 6) return b; } return null; };
const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - insetLeft) / SC, (e.clientY - r.top - insetTop) / SC]; };
cv.addEventListener('pointerdown', e => { e.preventDefault && e.preventDefault(); A.init(); const [x, y] = pt(e); const b = hitUI(x, y); if (b) { if (!b.off) { held = b.id; PTR.uid = e.pointerId; if (b.now || (typeof instant !== 'undefined' && instant.has(b.id))) onUI(b.id); } return; } if (PTR.down) { if (typeof onDown2 === 'function') onDown2(x, y); return; } PTR.down = 1; PTR.id = e.pointerId; PTR.x = x; PTR.y = y; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 沒關係 */ } if (typeof onDown === 'function') onDown(x, y); });
cv.addEventListener('pointermove', e => { const [x, y] = pt(e); if (PTR.down && e.pointerId === PTR.id) { PTR.x = x; PTR.y = y; } if ((PTR.down && e.pointerId === PTR.id || e.pointerType === 'mouse') && typeof onMove === 'function') onMove(x, y); });
const ptrUp = e => { const [x, y] = pt(e); if (held && e.pointerId === PTR.uid) { const b = hitUI(x, y), h = held; held = null; if (b && b.id === h && !b.off && e.type === 'pointerup' && !(typeof instant !== 'undefined' && instant.has(h))) onUI(h); return; } if (PTR.down && e.pointerId === PTR.id) { PTR.down = 0; if (typeof onUp === 'function') onUp(x, y); } };
cv.addEventListener('pointerup', ptrUp); cv.addEventListener('pointercancel', ptrUp);
const KEY = {}; window.addEventListener('keydown', e => { if (e.repeat) return; KEY[e.key] = 1; A.init(); if (typeof onKey === 'function' && onKey(e.key)) e.preventDefault(); }); window.addEventListener('keyup', e => { KEY[e.key] = 0; }); window.addEventListener('blur', () => { for (const k in KEY) KEY[k] = 0; });
window.addEventListener('resize', fit); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (typeof onHide === 'function') onHide(); if (A.x && A.x.state === 'running') A.x.suspend().catch(() => 0); } else if (A.x) A.x.resume().catch(() => 0); });

// ---------- 聲音：全部用程式合成，沒有音檔 ----------
const A = {
  x: null, on: true, song: null, i: 0, next: 0,
  init() { if (A.x) { if (A.x.state === 'suspended') A.x.resume().catch(() => 0); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { A.setup(new C()); } catch (e) { A.x = null; } },
  setup(x) { A.x = x; const cp = x.createDynamicsCompressor(); cp.threshold.value = -15; cp.ratio.value = 7; cp.connect(x.destination); A.out = x.createGain(); A.out.gain.value = A.on ? .8 : 0; A.out.connect(cp); A.mus = x.createGain(); A.mus.gain.value = .42; A.mus.connect(A.out); const n = x.sampleRate, b = x.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; A.nb = b; },
  mute(v) { A.on = v; if (A.x) A.out.gain.value = v ? .8 : 0; },
  tone(f, d, v = .3, type = 'sine', f2 = 0, at = 0, to = null, vib = 0) {
    if (!A.x) return; const t = A.x.currentTime + at, o = A.x.createOscillator(), g = A.x.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); if (vib) { const l = A.x.createOscillator(), lg = A.x.createGain(); l.frequency.value = 6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * vib, t + Math.min(.2, d)); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d); }
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(to || A.out); o.start(t); o.stop(t + d + .02);
  },
  hiss(d, v = .3, f = 2000, type = 'bandpass', f2 = 0, at = 0, to = null, q = 1) { if (!A.x) return; const t = A.x.currentTime + at, s = A.x.createBufferSource(), b = A.x.createBiquadFilter(), g = A.x.createGain(); s.buffer = A.nb; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(to || A.out); s.start(t, Math.random() * .4, d + .02); },
  // 說話聲：沒有字，只有語氣
  talk(n, f, v = .16, type = 'sawtooth', sp = .085) { for (let i = 0; i < n; i++) { const q = f * (1 + Math.random() * .5 - .15); A.tone(q, sp * .95, v, type, q * (Math.random() < .5 ? 1.25 : .8), i * sp); } },
  last: {}, gap(n, s) { if (!A.x) return true; const t = A.x.currentTime; if (t - (A.last[n] || -9) < s) return true; A.last[n] = t; return false; },
  // 配樂：song = { bpm, lead, chords, bass, beat, inst }，一格是八分音符
  play(s) { if (A.song === s) return; A.song = s; A.i = 0; A.next = 0; },
  tick() {
    const s = A.song; if (!A.x || !s || !A.on || A.x.state !== 'running') return; const st = 30 / s.bpm, now = A.x.currentTime; if (A.next < now) A.next = now + .05;
    while (A.next < now + .16) { const at = A.next - now, i = A.i, M = A.mus, n = s.lead.length, l = s.lead[i % n]; if (l) { let len = 1; while (len < 8 && s.lead[(i + len) % n] === '') len++; const f = nf(l); s.inst(f, len * st, at, M); } const bar = Math.floor(i / 8) % s.chords.length, c = s.chords[bar]; s.back(c, i % 8, at, M, st, bar); A.i++; A.next += st * (s.swing ? (i % 2 ? 1 - s.swing : 1 + s.swing) : 1); }
  },
};
const NI = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }; const nf = n => { let k = NI[n[0]], i = 1; if (n[1] === '#') { k++; i = 2; } else if (n[1] === 'b') { k--; i = 2; } return 440 * Math.pow(2, k / 12 + (+n[i] - 4)); };
const chord = c => { const m = c.endsWith('m'), r = nf((m ? c.slice(0, -1) : c) + '3'); return [r, r * (m ? 1.1892 : 1.2599), r * 1.4983]; };
const seq = s => s.trim().split(/\s+/).map(q => q === '.' ? '' : q === '-' ? null : q);

let lastT = 0; // 先排下一格再畫：萬一有一格出錯，遊戲也不會整個停住
function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(.05, Math.max(0, (t - lastT) / 1000)); lastT = t; ctx.setTransform(DPR * SC, 0, 0, DPR * SC, DPR * insetLeft, DPR * insetTop); UI = [];
  try { frame(dt); } catch (e) { if (window.RIG) throw e; console.error(e); for (let i = 0; i < 24; i++) ctx.restore(); ctx.globalAlpha = 1; }
  try { A.tick(); } catch (e) { if (window.RIG) throw e; console.error(e); A.next = 0; A.i++; }
}
const boot = () => { fit(); const go = () => requestAnimationFrame(t => { lastT = t; loop(t); }); const f = document.fonts; if (f && f.load) Promise.race([Promise.all([f.load('900 20px TW', '牠'), f.load('700 20px TW', '的')]), new Promise(r => setTimeout(r, 1800))]).then(go, go); else go(); };

// ---------- 共用介面：存檔、標題字、特效、對話框、暫停 ----------
const INK = '#2a1712', TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sfx = (n, p) => A.sfx && A.sfx(n, p);
// 存檔：const SV = store('遊戲名-v1', {best:0,...}); 改完呼叫 SV.save()
function store(key, def) { let d = {}; try { d = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (_) { d = {}; } const o = Object.assign(JSON.parse(JSON.stringify(def)), d); Object.defineProperty(o, 'save', { value: () => { try { localStorage.setItem(key, JSON.stringify(o)); } catch (_) { /* 無痕模式 */ } }, enumerable: false }); return o; }
const goHome = () => { location.href = '../../'; };
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) { /* 沒有震動 */ } };
// 放射光背景
function rays(x, y, c1, c2, t = 0, n = 14) { ctx.fillStyle = c1; fillScreen(); ctx.save(); ctx.translate(x, y); ctx.rotate(t); ctx.fillStyle = c2; const R = VW + VH; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, i * TAU / n, (i + .5) * TAU / n); ctx.closePath(); ctx.fill(); } ctx.restore(); }
// 標題大字：一個字一個字彈進來。回傳寬度
function logo(s, x, y, size, t = 9, o = {}) {
  const ch = [...s], g = o.gap === undefined ? .98 : o.gap; ctx.font = `900 ${size}px ${FONT}`; const W = ch.map(c => ctx.measureText(c).width * g), w = W.reduce((a, b) => a + b, 0), q = o.max && w > o.max ? o.max / w : 1;
  for (const pass of [0, 1, 2]) { let px = x - w * q / 2; ch.forEach((c, i) => { const cw = W[i] * q, k = back((t - i * .07) / .4), r = ((i % 2 ? 1 : -1) * .05 + Math.sin(t * 2 + i) * .012) * (o.tilt === undefined ? 1 : o.tilt); if (t > i * .07) { ctx.save(); ctx.translate(px + cw / 2, y + (i % 2 ? 1 : -1) * size * .035); ctx.rotate(r); ctx.scale(k * q, k * q); if (pass === 0) T(c, 0, size * .05, size, { fill: o.edge || INK, st: o.edge || INK, lw: size * .36 }); else if (pass === 1) T(c, 0, 0, size, { fill: o.mid || '#fff', st: o.mid || '#fff', lw: size * .1 }); else T(c, 0, 0, size, { fill: o.fill || '#ffd23f' }); ctx.restore(); } px += cw; }); }
  return w * q;
}
// 牌子（標語、副標）
function tag(s, x, y, size, o = {}) { ctx.font = `900 ${size}px ${FONT}`; let w = ctx.measureText(s).width + size * 1.5; if (o.max && w > o.max) { size *= o.max / w; w = o.max; } rr(x - w / 2, y - size * .85, w, size * 1.7, o.r === undefined ? size * .45 : o.r); ink(o.bg || INK, o.lw === undefined ? 0 : o.lw); T(s, x, y + .5, size, { fill: o.fill || '#ffd23f' }); return w; }
function panel(x, y, w, h, o = {}) { rr(x, y + (o.d === undefined ? 5 : o.d), w, h, o.r || 16); ctx.fillStyle = o.sh || 'rgba(30,12,6,.45)'; ctx.fill(); rr(x, y, w, h, o.r || 16); ink(o.fill || '#fff6e0', o.lw === undefined ? 3.4 : o.lw, o.ink || INK); }
const dim = a => { ctx.fillStyle = `rgba(20,8,6,${a})`; fillScreen(-60, -60, VW + 120, VH + 120); };
// 對話框：(x,y) 是嘴巴的位置，框在上方；dir=1 框往右、-1 往左、0 置中
function bubble(s, x, y, o = {}) { const size = o.size || 15, L = wrapText(s, size, o.max || 190, 900); ctx.font = `900 ${size}px ${FONT}`; const w = Math.max(...L.map(l => ctx.measureText(l).width)) + size * 1.4, h = L.length * size * 1.3 + size * .8, k = o.k === undefined ? 1 : back(o.k), d = o.dir || 0; let bx = clamp(x - w / 2 + d * w * .3, 6, Math.max(6, VW - w - 6)) - x, by = -h - size * .9; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); rr(bx, by, w, h, Math.min(size * .8, h / 2)); ink(o.fill || '#fff', 2.6); poly([[-6, by + h - 1.6], [0, 0], [8, by + h - 1.6]]); ctx.fillStyle = o.fill || '#fff'; ctx.fill(); line([[-6, by + h], [0, 0], [8, by + h]], 2.6, INK); L.forEach((l, i) => T(l, bx + w / 2, by + size * 1.05 + i * size * 1.3, size, { fill: o.col || INK })); ctx.restore(); return { w, h }; }
// ---------- 特效：粒子、飄字、震動、頓格 ----------
const FX = { p: [], f: [], sh: 0, hs: 0, fl: 0, flc: '#fff' };
const spark = (x, y, n = 8, cols = ['#ffd23f', '#ff7a2f', '#fff'], o = {}) => { for (let i = 0; i < n && FX.p.length < 260; i++) { const a = o.a === undefined ? rnd(TAU) : o.a + rnd(-.6, .6), v = rnd(.3, 1) * (o.v || 190); FX.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 40), g: o.g === undefined ? 520 : o.g, t: 0, T: rnd(.6, 1) * (o.T || .6), r: rnd(.5, 1) * (o.r || 5), c: pick(cols), k: o.k || 'dot', a: rnd(TAU), w: rnd(-9, 9), s: o.s }); } };
const pop = (s, x, y, col = '#fff', size = 22, o = {}) => { FX.f.push({ s, x, y, col, size, t: 0, T: o.T || .9, vy: o.vy === undefined ? -46 : o.vy, st: o.st || INK }); if (FX.f.length > 40) FX.f.shift(); };
const shake = v => { FX.sh = Math.max(FX.sh, v); }, stopFor = s => { FX.hs = Math.max(FX.hs, s); }, flash = (a = .6, c = '#fff') => { FX.fl = a; FX.flc = c; };
// 每格先呼叫 fxStep，回傳要給遊戲用的 dt（頓格時是 0）
function fxStep(dt) { for (const p of FX.p) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; } FX.p = FX.p.filter(p => p.t < p.T); for (const f of FX.f) { f.t += dt; f.y += f.vy * dt * (1 - f.t / f.T); } FX.f = FX.f.filter(f => f.t < f.T); FX.sh = Math.max(0, FX.sh - dt * 40 * (.25 + FX.sh / 22)); FX.fl = Math.max(0, FX.fl - dt * 3); if (FX.hs > 0) { FX.hs -= dt; return 0; } return dt; }
const shakeOn = () => { ctx.save(); if (FX.sh > 0) ctx.translate(rnd(-1, 1) * FX.sh, rnd(-1, 1) * FX.sh); }, shakeOff = () => ctx.restore();
function fxDraw() { for (const p of FX.p) { const q = 1 - p.t / p.T; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.globalAlpha = Math.min(1, q * 2); if (p.k === 'text') T(p.s, 0, 0, p.r * 3.4, { fill: p.c, st: INK, lw: 3 }); else if (p.k === 'paper') { ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r * .6 * Math.cos(p.a * 2), p.r * 2, p.r * 1.2 * Math.cos(p.a * 2)); } else if (p.k === 'star') { ctx.beginPath(); for (let i = 0; i < 10; i++) ctx.lineTo(Math.cos(i * TAU / 10) * p.r * (i % 2 ? .45 : 1.2) * q, Math.sin(i * TAU / 10) * p.r * (i % 2 ? .45 : 1.2) * q); ctx.closePath(); ctx.fillStyle = p.c; ctx.fill(); } else { el(0, 0, p.r * q); ctx.fillStyle = p.c; ctx.fill(); } ctx.restore(); }
  for (const f of FX.f) { const q = f.t / f.T; ctx.globalAlpha = q > .7 ? (1 - q) / .3 : 1; const s = back(f.t / .16); T(f.s, f.x, f.y, f.size * s, { fill: f.col, st: f.st, lw: f.size * .26 }); ctx.globalAlpha = 1; } if (FX.fl > 0) { ctx.globalAlpha = Math.min(1, FX.fl); ctx.fillStyle = FX.flc; fillScreen(-60, -60, VW + 120, VH + 120); ctx.globalAlpha = 1; } }
// 進度條、暫停鈕、暫停畫面。暫停畫面的按鈕 id：resume again sound quit home
function bar(x, y, w, h, q, c, o = {}) { rr(x, y, w, h, h / 2); ink(o.bg || '#4a3630', 2.8); q = clamp(q, 0, 1); if (q > .01) { ctx.save(); rr(x, y, w, h, h / 2); ctx.clip(); ctx.fillStyle = c; ctx.fillRect(x, y, w * q, h); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x, y + 2, w * q, h * .3); ctx.restore(); rr(x, y, w, h, h / 2); ink(null, 2.8); } if (o.label) T(o.label, x + w / 2, y + h / 2 + .5, h * .72, { st: INK, lw: 3.4 }); }
function pauseBtn(x = VW - 50, y = 10) { button('pause', x, y, 40, 40, '', { fill: '#5b4a44', dk: '#2a1712', r: 12 }); ctx.fillStyle = '#fff'; ctx.fillRect(x + 13, y + 11, 5, 17); ctx.fillRect(x + 22, y + 11, 5, 17); }
function pauseUI(title, sub, soundOn) { dim(.68); const y = VH * .22, x = CX - 120; T(title, CX, y, 38, { fill: '#ffd23f', st: INK, lw: 10, max: VW - 30 }); T(sub, CX, y + 40, 16, { st: INK, lw: 4.5, w: 700, max: VW - 30 }); const b = VH * .22 + 74; const M = btnOpt(), qq = M.q || ['#3f9a5a', '#22643a'], mm = M.main || []; button('resume', x, b, 240, 56, msg('pause.resume'), { fill: mm[0], dk: mm[1] }); button('again', x, b + 68, 240, 50, msg('pause.again'), { fill: qq[0], dk: qq[1] }); button('sound', x, b + 130, 240, 50, soundOn ? msg('pause.soundOn') : msg('pause.soundOff'), { fill: '#4a90d9', dk: '#26578c' }); button('quit', x, b + 192, 240, 50, msg('pause.quit'), { fill: '#8a7078', dk: '#54424a' }); }
// ---------- 基本音效 ----------
const SFX0 = {
  click() { A.hiss(.03, .4, 2500); A.tone(1200, .03, .18, 'square'); }, no() { A.tone(180, .16, .2, 'square', 150); }, coin(p = 1) { if (A.gap('coin', .03)) return; A.tone(1180 * p, .06, .1, 'square'); A.tone(1570 * p, .09, .09, 'square', 0, .04); }, good(p = 1) { A.tone(700 * p, .07, .2, 'triangle'); A.tone(1050 * p, .14, .2, 'triangle', 0, .06); }, great() { [523, 659, 784, 1047].forEach((f, i) => A.tone(f, .18, .2, 'triangle', 0, i * .06)); }, bad() { A.tone(300, .18, .26, 'sawtooth', 140); A.hiss(.1, .2, 700); },
  slap(p = 1) { if (A.gap('slap', .035)) return; A.hiss(.05, .5, 1700 * p); A.tone(210 * p, .08, .4, 'square', 80); }, thud(p = 1) { A.tone(110 * p, .18, .6, 'sine', 45); A.hiss(.06, .25, 500, 'lowpass'); }, splat() { A.hiss(.14, .4, 900, 'bandpass', 250); A.tone(240, .12, .2, 'triangle', 70); }, whoosh() { A.hiss(.18, .2, 800, 'bandpass', 2600); }, pop(p = 1) { A.tone(420 * p, .08, .25, 'sine', 900 * p); }, bang() { A.hiss(.25, .7, 1400, 'lowpass', 200); A.tone(150, .2, .6, 'square', 40); }, glass() { for (let i = 0; i < 6; i++) A.tone(1800 + Math.random() * 2400, .12, .09, 'triangle', 0, i * .025); A.hiss(.2, .3, 6000, 'highpass'); },
  bell() { A.tone(1568, .7, .18, 'sine'); A.tone(2349, .5, .1, 'sine', 0, .01); }, horn() { for (const f of [392, 494]) A.tone(f, .34, .16, 'sawtooth', f * .98); }, siren() { for (let i = 0; i < 4; i++) A.tone(i % 2 ? 660 : 880, .16, .16, 'square', 0, i * .16); }, gong() { A.tone(130, 1.4, .5, 'sine', 118); A.tone(197, 1.1, .25, 'triangle', 184); A.hiss(.6, .25, 1800, 'bandpass', 500); }, tick() { A.tone(1500, .03, .12, 'square'); }, cracker() { for (let i = 0; i < 16; i++) A.hiss(.05, .3 + Math.random() * .3, 1200 + Math.random() * 1800, 'bandpass', 0, i * .055 + Math.random() * .03); }, thunder() { A.hiss(1.3, .7, 300, 'lowpass', 60); A.hiss(.1, .5, 2500, 'bandpass'); },
  win() { [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => { const a = [0, .1, .2, .3, .45, .6, .75][i]; A.tone(f, .24, .2, 'square', 0, a); A.tone(f / 2, .24, .14, 'triangle', 0, a); }); }, lose() { [440, 392, 330, 247].forEach((f, i) => A.tone(f, .32, .22, 'triangle', f * .94, i * .2)); }, talk(p = 1) { if (A.gap('talk', .25)) return; A.talk(5, 240 * p, .14); }, cheer() { for (let i = 0; i < 5; i++) A.hiss(.5, .1, 1000 + i * 500, 'bandpass', 0, i * .04); },
};
// 每個遊戲寫自己的 SFX = {...}，沒寫的用基本款
A.sfx = (n, p) => { if (!A.x || !A.on) return; const f = (typeof SFX !== 'undefined' && SFX[n]) || SFX0[n]; if (f) f(p); };
// 樂器
const organ = (f, d, at, M) => { A.tone(f, d * .96, .15, 'square', 0, at, M, .012); A.tone(f * 2, d * .8, .06, 'sine', 0, at, M, .012); A.tone(f * 1.003, d * .96, .09, 'sawtooth', 0, at, M); }, flute = (f, d, at, M) => { A.tone(f, d, .22, 'sine', 0, at, M, .014); A.tone(f * 2, d * .7, .06, 'triangle', 0, at, M); A.hiss(.05, .05, f * 2, 'bandpass', 0, at, M); }, pluck = (f, d, at, M) => { A.tone(f, Math.min(.5, d * 1.2), .26, 'triangle', 0, at, M); A.tone(f * 2, .12, .1, 'square', 0, at, M); }, suona = (f, d, at, M) => { A.tone(f, d * .97, .16, 'sawtooth', 0, at, M, .02); A.tone(f * 2, d * .9, .1, 'square', 0, at, M, .02); }, musicbox = (f, d, at, M) => { A.tone(f * 2, .5, .16, 'sine', 0, at, M); A.tone(f * 4, .25, .06, 'sine', 0, at, M); };

// ---------- 共用人物：頭大身體小的台灣人，全部可調 ----------
// folk(g, o)：腳底在 (0,0)，身高約 74，臉朝右側一點。要大就先 g.scale。
// o: skin hair(short|spike|side|bun|perm|long|pony|bald|buzz|cap|helmet|straw|scarf|none) hc glasses(1|2墨鏡) brow old blush lip stache beard mask ear
//    top(tank|tee|polo|shirt|apron|floral|vest|suit|hoodie|uniform|robe) tc tc2 bot(shorts|pants|skirt|check) bc shoe(slip|shoe|boot|bare|sandal) sc
//    mood(ok|happy|angry|scared|sad|smug|dead|shout|love|sleepy|shock) look(-1..1) talk(0..1) t(時間) step moving face(1|-1)
//    armL armR（弧度，0=右，正=下） hold(g)（畫在右手，已移到手上） holdL(g) fat(1=胖一點) sit
const FI = '#2a1712', PI2 = Math.PI * 2;
function headArt(g, o = {}) {
  const sk = o.skin || '#f2c39a', hc = o.hc || '#2d1c1a', m = o.mood || 'ok', lk = (o.look || 0) * 2.2, t = o.t || 0, h = o.hair || 'short', k = (f, w, s) => ink(f, w, s || FI, g);
  // 後面的頭髮
  if (h === 'long') { rr(-18, -10, 12, 31, 6, g); k(hc, 2.2); rr(9, -10, 9.5, 27, 5, g); k(hc, 2.2); } if (h === 'pony') { el(-19, 2, 6, 12, .35, g); k(hc, 2.2); } if (h === 'bun') { el(-7, -18, 8, 7, 0, g); k(hc, 2.2); }
  if (h === 'perm') for (let i = 0; i < 9; i++) { const a = Math.PI * (.93 + i * 1.14 / 8); el(Math.cos(a) * 14.5, Math.sin(a) * 13.5 - 1, 6.6, 6.4, 0, g); k(hc, 2.2); }
  el(-14.6, 1, 3.2, 4.2, 0, g); k(sk, 2); if (o.ear) { el(-15.5, 6, 1.8, 1.8, 0, g); k('#ffd23f', 1); }
  g.beginPath(); g.moveTo(-15, -3); g.bezierCurveTo(-15, -20, 15.5, -20, 15.5, -2); g.bezierCurveTo(15.5, o.fat ? 17 : 14.5, o.fat ? -13 : -9, o.fat ? 17 : 14.5, -13, 7); g.bezierCurveTo(-14.6, 4, -15, 1, -15, -3); g.closePath(); k(sk, 2.6);
  if (o.blush || m === 'happy' || m === 'love') for (const x of [-5.5, 11.5]) { el(x + lk * .5, 5, 3, 1.9, 0, g); g.fillStyle = 'rgba(240,90,80,.38)'; g.fill(); }
  if (o.old) { for (const x of [-4.4, 11.4]) { line([[x + lk - 2, 3], [x + lk + 2, 3.6]], .9, 'rgba(120,70,40,.8)', g); line([[x + lk - 1.6, 5], [x + lk + 1.6, 5.4]], .8, 'rgba(120,70,40,.6)', g); } line([[0 + lk, -11], [8 + lk, -11.4]], .9, 'rgba(120,70,40,.6)', g); }
  // 眼睛
  const ex = [-1.5 + lk, 8.8 + lk], blink = (t + (o.seed || 0)) % 3.7 > 3.58;
  if (m === 'dead') for (const x of ex) { line([[x - 2.6, -3], [x + 2.6, 2]], 1.8, FI, g); line([[x + 2.6, -3], [x - 2.6, 2]], 1.8, FI, g); }
  else if (m === 'happy' || m === 'love') for (const x of ex) { if (m === 'love') { g.beginPath(); g.moveTo(x, 3); g.bezierCurveTo(x - 6, -2, x - 3, -6, x, -2.4); g.bezierCurveTo(x + 3, -6, x + 6, -2, x, 3); k('#ff4d6d', 1.1); } else { g.beginPath(); g.arc(x, 1, 3, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = FI; g.lineWidth = 2; g.lineCap = 'round'; g.stroke(); } }
  else if (m === 'scared' || m === 'shock' || m === 'shout') for (const x of ex) { el(x, -.6, 4.4, 5, 0, g); k('#fff', 1.7); el(x + lk * .4, -.4, m === 'shout' ? 2 : 1.3, m === 'shout' ? 2.2 : 1.4, 0, g); g.fillStyle = FI; g.fill(); }
  else if (m === 'sleepy') for (const x of ex) { line([[x - 2.8, .4], [x + 2.8, .6]], 2, FI, g); g.beginPath(); g.arc(x, 1.5, 3.6, .3, Math.PI - .3); g.strokeStyle = 'rgba(90,50,90,.45)'; g.lineWidth = 1.2; g.stroke(); }
  else for (const x of ex) { el(x, 0, 2, blink ? .45 : m === 'smug' ? 1.6 : 2.8, 0, g); g.fillStyle = FI; g.fill(); if (!blink) { el(x + .7, -1, .7, .8, 0, g); g.fillStyle = '#fff'; g.fill(); } if (m === 'smug') line([[x - 3, -1.8], [x + 3, -1.8]], 1.6, FI, g); if (m === 'sad') { el(x + .5, 5.5, 1.3, 2, 0, g); g.fillStyle = '#7cc8f0'; g.fill(); } }
  if (o.lash || o.lip) for (const x of ex) if (m !== 'dead') { { const d = x === ex[0] ? -1 : 1; line([[x + d * 1.6, -2.4], [x + d * 4, -4]], 1.2, FI, g); } }
  // 眉毛
  const bw = o.brow || (o.lip ? 1.4 : 2), bc = o.bc2 || (o.old ? '#8f867d' : FI), by = -6.4 - (m === 'shock' || m === 'scared' ? 3 : 0), bd = m === 'angry' || m === 'shout' ? 2.4 : m === 'sad' || m === 'scared' ? -2 : 0; line([[ex[0] - 3, by - bd * .6], [ex[0] + 3, by + bd]], bw, bc, g); line([[ex[1] - 3, by + bd], [ex[1] + 3, by - bd * .6]], bw, bc, g);
  // 眼鏡
  if (o.glasses) { for (const x of ex) { if (o.glasses === 2) { rr(x - 5, -4.4, 10, 8, 3, g); k('#241a22', 1.6); line([[x - 3, -2], [x, -2.6]], 1.2, 'rgba(255,255,255,.6)', g); } else { el(x, 0, 4.9, 4.9, 0, g); g.fillStyle = 'rgba(210,240,255,.25)'; g.fill(); g.strokeStyle = FI; g.lineWidth = 1.5; g.stroke(); } } line([[ex[0] + 4.6, -.6], [ex[1] - 4.6, -.6]], 1.4, FI, g); line([[ex[0] - 5, -1], [-14, -1.6]], 1.4, FI, g); }
  // 嘴、鼻、鬍子
  const mx = 4 + lk, my = 8.2; line([[mx + .4, 2.6], [mx + 1.6, 4.4], [mx, 4.8]], 1.2, 'rgba(120,60,30,.65)', g);
  if (o.mask) { g.beginPath(); g.moveTo(mx - 10, 3.6); g.quadraticCurveTo(mx, 1.8, mx + 10, 3.6); g.lineTo(mx + 8.5, 11); g.quadraticCurveTo(mx, 15.5, mx - 9, 11); g.closePath(); k(o.mask === 1 ? '#8fd3f0' : o.mask, 1.8); line([[mx - 10, 4], [-14, 1]], 1.1, FI, g); if (o.talk) { const q = Math.abs(Math.sin(t * 16)); line([[mx - 5, 8 + q], [mx + 5, 8 + q]], 1, 'rgba(40,90,120,.6)', g); } }
  else if (o.talk) { const q = Math.abs(Math.sin(t * 16)); el(mx, my + 1, 4, 1.2 + q * 3.4, 0, g); k('#8b1d1d', 1.7); if (o.lip) { el(mx, my + 1, 4.6, 1.8 + q * 3.4, 0, g); g.strokeStyle = '#e0364e'; g.lineWidth = 1.7; g.stroke(); } }
  else if (m === 'happy' || m === 'love') { g.beginPath(); g.moveTo(mx - 5, my - 1.4); g.quadraticCurveTo(mx, my + 7.5, mx + 5, my - 1.4); g.closePath(); k('#8b1d1d', 1.7); }
  else if (m === 'shout' || m === 'scared' || m === 'shock') { el(mx, my + 1.4, m === 'shout' ? 5 : 3.4, m === 'shock' ? 4 : 3.4, 0, g); k('#8b1d1d', 1.8); if (m === 'shout') { g.fillStyle = '#fff'; g.fillRect(mx - 3, my - 1.4, 6, 1.6); } }
  else { const c = m === 'angry' || m === 'sad' ? -2.2 : m === 'smug' ? 1.4 : 1.6; g.beginPath(); g.moveTo(mx - 3.6, my + (c < 0 ? 1.6 : 0) + (m === 'smug' ? .8 : 0)); g.quadraticCurveTo(mx, my + c, mx + 3.8, my + (c < 0 ? 1.6 : -.4) - (m === 'smug' ? 1.4 : 0)); g.strokeStyle = o.lip ? '#d4304a' : FI; g.lineWidth = o.lip ? 2.6 : 1.8; g.lineCap = 'round'; g.stroke(); }
  if (o.stache) { g.beginPath(); g.moveTo(mx - 6, my - .6); g.quadraticCurveTo(mx, my - 5, mx + 6, my - .6); g.quadraticCurveTo(mx, my - 1.4, mx - 6, my - .6); k(hc, 1); } if (o.beard) { g.beginPath(); g.moveTo(mx - 5, my + 4); g.quadraticCurveTo(mx, my + 20, mx + 5, my + 4); g.closePath(); k(o.beard === 1 ? '#f1ece0' : o.beard, 1.6); }
  // 前面的頭髮、帽子
  const cap = (c, pts) => { g.beginPath(); pts(); g.closePath(); k(c, 2.2); };
  if (h === 'short' || h === 'pony' || h === 'bun') cap(hc, () => { g.moveTo(-15.6, 0); g.bezierCurveTo(-19, -22, 18, -23, 16, -3); g.bezierCurveTo(9, -9, -3, -10, -10, -7); g.bezierCurveTo(-12, -5, -12, -2, -12.5, 1); });
  if (h === 'long') cap(hc, () => { g.moveTo(-16, 5); g.bezierCurveTo(-20, -23, 19, -23, 16.5, 4); g.bezierCurveTo(15, -4, 12, -8, 6, -10); g.bezierCurveTo(0, -5, -7, -5, -11, -5); g.bezierCurveTo(-13, -1, -13, 2, -13, 6); });
  if (h === 'spike') cap(hc, () => { g.moveTo(-15, -2); g.bezierCurveTo(-18, -18, -8, -17, -7, -21); g.lineTo(-2, -16); g.lineTo(3, -22); g.lineTo(6, -16); g.lineTo(13, -18); g.bezierCurveTo(17, -11, 16, -6, 14, -4); g.bezierCurveTo(8, -10, -6, -11, -10, -4); });
  if (h === 'side') cap(hc, () => { g.moveTo(-15.6, 0); g.bezierCurveTo(-19, -22, 18, -25, 16, -4); g.bezierCurveTo(14, -11, 9, -12, 4, -13); g.bezierCurveTo(0, -8, -6, -8, -11, -7); g.lineTo(-12.5, 1); });
  if (h === 'buzz') { g.save(); g.beginPath(); g.moveTo(-15.4, -3); g.bezierCurveTo(-16, -20.6, 16, -20.6, 15.8, -4); g.bezierCurveTo(8, -9, -4, -10, -15.4, -3); g.closePath(); g.globalAlpha = .75; k(hc, 0); g.restore(); }
  if (h === 'bald') { g.beginPath(); g.moveTo(-15.6, 3); g.bezierCurveTo(-18, -6, -14, -11, -11.4, -9); g.bezierCurveTo(-12.4, -4, -12, 0, -13, 4); g.closePath(); k(hc, 1.6); el(3, -11.5, 4, 2, -.2, g); g.fillStyle = 'rgba(255,255,255,.6)'; g.fill(); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-10, -11 + i); g.quadraticCurveTo(2, -20 + i * 1.5, 12, -10 + i); g.strokeStyle = hc; g.lineWidth = 1; g.stroke(); } }
  if (h === 'perm') { for (let i = 0; i < 5; i++) { el(-9 + i * 5.4, -11.5 - Math.sin(i / 4 * Math.PI) * 3, 5, 4.6, 0, g); k(hc, 1.8); } el(-13, -4, 4.4, 5, 0, g); k(hc, 1.8); }
  if (h === 'cap') { cap(o.capc || '#2f73d9', () => { g.moveTo(-16.5, -6); g.bezierCurveTo(-17, -24, 16, -24, 16.6, -7); }); cap(o.capc2 || o.capc || '#2f73d9', () => { g.moveTo(3, -9.6); g.quadraticCurveTo(18, -13, 26, -6.4); g.quadraticCurveTo(15, -5, 3, -5.4); }); if (o.capt) T(o.capt, 1, -13.4, 6.6, { fill: '#fff' }, g); }
  if (h === 'helmet') { cap(o.capc || '#ffd23f', () => { g.moveTo(-18, 2); g.bezierCurveTo(-22, -27, 21, -28, 18.6, -5); g.quadraticCurveTo(2, -10, -10, -4); g.lineTo(-11, 5); }); line([[-14, 4], [-3, 14]], 1.8, FI, g); g.beginPath(); g.moveTo(-12, -17); g.quadraticCurveTo(0, -23, 10, -18); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2.4; g.stroke(); }
  if (h === 'straw') { el(1, -9, 26, 6, 0, g); k('#e6c069', 2.2); cap('#f1d27f', () => { g.moveTo(-12, -9); g.bezierCurveTo(-11, -24, 13, -24, 14, -9); g.quadraticCurveTo(1, -6, -12, -9); }); g.beginPath(); g.moveTo(-12, -10); g.quadraticCurveTo(1, -7, 14, -10); g.strokeStyle = o.capc || '#c8352a'; g.lineWidth = 3; g.stroke(); }
  if (h === 'scarf') { cap(o.capc || '#e85d8a', () => { g.moveTo(-17, 6); g.bezierCurveTo(-21, -24, 19, -25, 17.5, -4); g.bezierCurveTo(8, -11, -4, -11, -10, -5); g.bezierCurveTo(-12, 2, -9, 10, -2, 14.5); g.bezierCurveTo(-9, 16, -15, 12, -17, 6); }); for (const [x, y] of [[-12, -8], [-5, -15], [5, -16], [12, -11], [-13, 3]]) { el(x, y, 1.7, 1.7, 0, g); g.fillStyle = '#fff'; g.fill(); } }
  if (m === 'scared' || o.sweat) { el(-12, -8, 2.2, 3.6, -.4, g); k('#8fd3f0', 1.1); } if (m === 'angry' || m === 'shout') { g.save(); g.translate(13, -14); for (const a of [0, 1.57, 3.14, 4.71]) { g.save(); g.rotate(a + .4); g.beginPath(); g.arc(3.6, 3.6, 2.6, Math.PI, Math.PI * 1.5); g.strokeStyle = '#e3362b'; g.lineWidth = 1.7; g.stroke(); g.restore(); } g.restore(); }
}
function folk(g, o = {}) {
  const sk = o.skin || '#f2c39a', t = o.t || 0, s = o.moving ? Math.sin((o.step || 0) * 2) : 0, b = o.moving ? Math.abs(Math.cos((o.step || 0) * 2)) * 2.4 : Math.sin(t * 2.6 + (o.seed || 0)) * .7, k = (f, w) => ink(f, w, FI, g), tc = o.tc || '#fbfbf6', bc = o.bc || '#4a6fa5', W = o.fat ? 3.5 : 0, bot = o.bot || 'pants', top = o.top || 'tee'; g.save(); g.scale(o.face || 1, 1); if (o.mood === 'dead') { g.translate(0, -8); g.rotate(-1.4); }
  // 腿與腳
  if (!o.half) for (const [x, q] of [[-6, s], [6, -s]]) { const fx = x + q * 5, fy = -4 - Math.max(0, q) * 2.6; line([[x, -17], [fx, fy]], 7.8, FI, g); line([[x, -17], [fx, fy]], 4.6, bot === 'pants' ? bc : sk, g); g.save(); g.translate(fx + 1.5, fy + 1.6); if (o.shoe === 'bare') { el(0, 0, 6, 3, 0, g); k(sk, 1.8); } else if (o.shoe === 'shoe' || o.shoe === 'boot') { rr(-5.6, o.shoe === 'boot' ? -8 : -3, 12.6, o.shoe === 'boot' ? 11 : 6, 3, g); k(o.sc || '#3a2a28', 1.8); } else { rr(-6, -1, 14, 4, 2, g); k('#f7f7f2', 1.8); line([[-1, 0], [5, -2]], 3, o.sc || '#2f73d9', g); } g.restore(); }
  g.translate(0, -b);
  // 下半身
  if (!o.half) { if (bot === 'skirt') { poly([[-9 - W, -26], [9 + W, -26], [14 + W, -11], [-14 - W, -11]], g); k(bc, 2.3); } else { rr(-11.5 - W, -27, 23 + W * 2, bot === 'pants' ? 13 : 15, 4, g); k(bc, 2.3); if (bot === 'check') { g.save(); rr(-11.5 - W, -27, 23 + W * 2, 15, 4, g); g.clip(); g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = -14; i < 16; i += 5) g.fillRect(i, -28, 1.6, 18); for (let y = -25; y < -10; y += 5) g.fillRect(-16, y, 32, 1.6); g.restore(); } } }
  const slv = top === 'tank' || top === 'vest' ? sk : top === 'apron' || top === 'suit' ? o.tc2 || '#fff' : tc, long = ['suit', 'hoodie', 'robe', 'shirt'].includes(top);
  const arm = (x, a, hold) => { const l = 14, X = x + Math.cos(a) * l, Y = -38 + Math.sin(a) * l, mxx = x + Math.cos(a) * l * (long ? .8 : .45), myy = -38 + Math.sin(a) * l * (long ? .8 : .45); line([[x, -38], [X, Y]], 7.6, FI, g); line([[x, -38], [X, Y]], 4.6, sk, g); if (slv !== sk) { line([[x, -38], [mxx, myy]], 7.6, FI, g); line([[x, -38], [mxx, myy]], 5.4, top === 'suit' ? tc : slv, g); } if (hold) { g.save(); g.translate(X, Y); hold(g); g.restore(); el(X, Y, 3, 3, 0, g); k(sk, 1.5); } };
  if (o.armL === undefined || o.armL > -Math.PI * .1) arm(-10 - W, o.armL === undefined ? 1.9 + s * .5 : o.armL, o.holdL);
  // 上衣
  g.beginPath(); g.moveTo(-10 - W * .7, -42.5); g.lineTo(10 + W * .7, -42.5); g.quadraticCurveTo(13 + W * 1.6, -34, 12 + W, -23.5); g.lineTo(-12 - W, -23.5); g.quadraticCurveTo(-13 - W * 1.6, -34, -10 - W * .7, -42.5); g.closePath(); k(top === 'apron' ? o.tc2 || '#fff' : tc, 2.4); g.save(); g.clip();
  if (top === 'tank') { el(1, -43, 6.5, 5, 0, g); g.fillStyle = sk; g.fill(); line([[-8, -42], [-7, -30]], 1, '#d5d8d3', g); line([[6, -33], [6, -25]], 1, '#d5d8d3', g); }
  if (top === 'tee' || top === 'uniform') { el(2, -43.5, 5, 3.4, 0, g); g.fillStyle = sk; g.fill(); if (o.txt) T(o.txt, 1, -32, 8, { fill: o.tc2 || FI }, g); }
  if (top === 'uniform') { g.fillStyle = o.tc2 || '#ffd23f'; g.fillRect(-16, -33, 32, 3); }
  if (top === 'polo' || top === 'shirt') { poly([[-5, -44], [2, -35], [9, -44]], g); k(sk, 1.4); poly([[-7, -44], [2, -36], [-3, -33], [-9, -40]], g); k(o.tc2 || '#fff', 1.2); poly([[11, -44], [2, -36], [7, -33], [13, -40]], g); k(o.tc2 || '#fff', 1.2); if (top === 'shirt') line([[2, -34], [2, -22]], 1.2, 'rgba(40,20,20,.5)', g); }
  if (top === 'floral') for (const [x, y, c] of [[-8, -36, 0], [2, -30, 1], [9, -37, 0], [-5, -26, 1], [10, -27, 0], [1, -40, 1], [-13, -29, 0]]) { for (let i = 0; i < 5; i++) { el(x + Math.cos(i * 1.257) * 2.1, y + Math.sin(i * 1.257) * 2.1, 1.7, 1.7, 0, g); g.fillStyle = c ? '#fff' : o.tc2 || '#ffd23f'; g.fill(); } el(x, y, 1.3, 1.3, 0, g); g.fillStyle = '#c8352a'; g.fill(); }
  if (top === 'apron') { rr(-9 - W, -37, 20 + W * 2, 18, 3, g); k(tc, 1.8); line([[-7, -37], [-5, -44]], 2.4, tc, g); line([[9, -37], [8, -44]], 2.4, tc, g); if (o.txt) T(o.txt, 1, -30, 7.5, { fill: '#fff', max: 16 }, g); }
  if (top === 'vest') { g.fillStyle = '#fbfbf6'; g.fillRect(-4, -44, 11, 22); line([[-4, -44], [-3, -22]], 1.6, FI, g); line([[7, -44], [7, -22]], 1.6, FI, g); if (o.stripe) { g.fillStyle = o.stripe; g.fillRect(-16, -32, 12, 3); g.fillRect(7, -32, 9, 3); } }
  if (top === 'suit') { poly([[-4, -44], [2, -29], [9, -44]], g); k('#fff', 1.2); poly([[1, -42], [4, -42], [5, -31], [2.5, -28], [0, -31]], g); k(o.tc2 && o.tc2 !== '#fff' ? o.tc2 : '#c8352a', 1); }
  if (top === 'hoodie') { line([[-1, -40], [-1, -33]], 1.4, '#fff', g); line([[5, -40], [5, -33]], 1.4, '#fff', g); rr(-6, -31, 15, 9, 3, g); k(null, 1.4); }
  if (top === 'robe') { line([[-8, -44], [3, -34], [2, -20]], 2.4, o.tc2 || '#ffd23f', g); line([[11, -44], [3, -34]], 2.4, o.tc2 || '#ffd23f', g); }
  if (o.fat && top === 'tank') { el(3, -27, 1.6, 1.2, 0, g); g.fillStyle = 'rgba(120,60,30,.5)'; g.fill(); } g.restore();
  if (o.lany) { line([[-5, -42], [2, -31], [8, -42]], 1.3, '#2f73d9', g); rr(-1.6, -32, 7.4, 6, 1, g); k('#fff', 1.2); }
  if (o.armL !== undefined && o.armL <= -Math.PI * .1) arm(-10 - W, o.armL, o.holdL);
  g.save(); g.translate(0, -56.5); if (o.tilt) g.rotate(o.tilt); headArt(g, o); g.restore(); arm(10 + W, o.armR === undefined ? 1.15 - s * .5 : o.armR, o.hold); g.restore();
}
// 現成的角色設定，隨機路人用 rndFolk(種子)
const FOLKS = {
  ama: { hair: 'perm', hc: '#9d93a0', old: 1, top: 'floral', tc: '#b04a8a', bot: 'pants', bc: '#5b4a72', sc: '#c8352a', lip: 1, ear: 1 }, agong: { hair: 'bald', hc: '#b9b2aa', old: 1, top: 'tank', bot: 'shorts', bc: '#6d7a55', brow: 3 },
  mom: { hair: 'pony', hc: '#3a221c', top: 'apron', tc: '#ff7a5a', tc2: '#fff3d6', bot: 'pants', bc: '#4a5a80', sc: '#ff5f8f', lash: 1 }, dad: { hair: 'side', glasses: 1, top: 'polo', tc: '#4a90b8', bot: 'pants', bc: '#4b4440', shoe: 'sandal', fat: 1 },
  boss: { hair: 'bald', hc: '#2d1c1a', stache: 1, top: 'tank', bot: 'shorts', bc: '#3a4a6a', fat: 1, brow: 3 }, auntie: { hair: 'perm', hc: '#7a3b22', top: 'apron', tc: '#e3362b', tc2: '#ffe08a', lip: 1, ear: 1, bot: 'pants', bc: '#3a3a4a', sc: '#ff5f8f', fat: 1 },
  office: { hair: 'side', top: 'shirt', tc: '#e9f1f7', lany: 1, bot: 'pants', bc: '#3b4256', shoe: 'shoe' }, ol: { hair: 'long', top: 'shirt', tc: '#ffd9e0', lany: 1, bot: 'skirt', bc: '#3b4256', shoe: 'shoe', lash: 1 },
  student: { hair: 'buzz', top: 'uniform', tc: '#f6f3e6', tc2: '#8fb3d9', bot: 'shorts', bc: '#3a5a8a', shoe: 'shoe', sc: '#fff' }, girl: { hair: 'pony', top: 'uniform', tc: '#fff', tc2: '#e8a0b4', bot: 'skirt', bc: '#8a3a5a', shoe: 'shoe', lash: 1 },
  rider: { hair: 'helmet', capc: '#ff7a2f', top: 'vest', tc: '#ff7a2f', bot: 'pants', bc: '#333845', shoe: 'shoe', mask: 1 }, hip: { hair: 'cap', capc: '#222', top: 'hoodie', tc: '#7a5ad0', bot: 'pants', bc: '#2b2b33', shoe: 'shoe', sc: '#fff' },
  uncle: { hair: 'cap', capc: '#3d683c', top: 'vest', tc: '#8a7a55', bot: 'pants', bc: '#4b4440', old: 1, stache: 1, hc: '#8f867d' }, taoist: { hair: 'cap', capc: '#1f1a2a', top: 'robe', tc: '#ffb52e', tc2: '#c8352a', bot: 'pants', bc: '#7a2010', beard: 1, old: 1 }, chief: { hair: 'side', hc: '#22181a', top: 'suit', tc: '#3a3f5c', tc2: '#c8352a', bot: 'pants', bc: '#3a3f5c', shoe: 'shoe', fat: 1, glasses: 1 },
};
function rndFolk(n) { const r = k => { const x = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }, p = (a, k) => a[Math.floor(r(k) * a.length)]; const w = r(1) < .5; return { skin: p(['#f6cfa9', '#f2c39a', '#e6b183', '#d9a070'], 2), hair: w ? p(['long', 'pony', 'bun', 'perm', 'short'], 3) : p(['short', 'side', 'spike', 'buzz', 'cap', 'bald'], 3), hc: p(['#2d1c1a', '#3a221c', '#5b3320', '#8a4a24', '#22181a'], 4), capc: p(['#2f73d9', '#c8352a', '#2f8f5a', '#333'], 5), glasses: r(6) < .28 ? 1 : 0, lip: w && r(7) < .5 ? 1 : 0, lash: w ? 1 : 0, top: p(['tee', 'polo', 'shirt', 'hoodie', 'floral', 'tee'], 8), tc: p(['#ff8f6a', '#5aa5c6', '#ffd23f', '#7fb56a', '#e889a8', '#f6f3e6', '#8a7ad0'], 9), bot: w ? p(['skirt', 'pants', 'shorts'], 10) : p(['pants', 'shorts'], 10), bc: p(['#3b4256', '#4a6fa5', '#6b4a30', '#4b4440', '#5b4a72'], 11), shoe: p(['slip', 'shoe', 'shoe'], 12), sc: p(['#2f73d9', '#c8352a', '#3a2a28', '#fff'], 13), fat: r(14) < .22 ? 1 : 0, seed: r(15) * 9 }; }

// ---------- 資料：關卡、衣服、台詞、稱號 ----------
const SV = store('laundry-v1', { stage: 0, best: {}, spec: {}, ttl: {}, runs: 0, wins: 0, sound: 1, fit: 0, seen: 0 });
// V 跑速、T 秒數、need 媽媽要的乾衣服、L 雨離你最遠多少、c 雨的速度（比你慢一點點）、fall 跌一次雨追多少、soak 淋幾秒會輸
const STAGES = [
  { id: 'home', n: msg('stages.n'), s: msg('stages.s'), sub: msg('stages.sub'), V: 240, up: .15, T: 62, need: 145, L: 540, c: .88, cu: .2, fall: 150, soak: 4.2, call: 15, sky: ['#3fa9e6', '#d6f2f5'], hill: ['#7fb9a6', '#5fa08c'], city: ['#b9cfd6', '#a3bcc8'], alley: '#7d8fa8', wall: ['#f5c6bd', '#bfe3d0', '#f8e4b2', '#cfdcf2', '#efc09c'] },
  { id: 'market', n: msg('stages.n.2'), s: msg('stages.s.2'), sub: msg('stages.sub.2'), V: 272, up: .16, T: 68, need: 162, L: 370, c: .94, cu: .14, fall: 215, soak: 2.5, call: 13, sky: ['#58b7d8', '#ffeec2'], hill: ['#8fbf8a', '#6fa877'], city: ['#e2c79c', '#cfae86'], alley: '#a0705a', wall: ['#ffd9a0', '#f2b8a0', '#d6e6b8', '#f7ecd0', '#e8c0c8'] },
  { id: 'night', n: msg('stages.n.3'), s: msg('stages.s.3'), sub: msg('stages.sub.3'), V: 300, up: .16, T: 74, need: 150, L: 308, c: .96, cu: .14, fall: 225, soak: 2.2, call: 12, sky: ['#5a3f8a', '#ff9e6a'], hill: ['#7a4f86', '#5f3f78'], city: ['#6a4a86', '#553c78'], alley: '#4a3260', wall: ['#c9826a', '#b86f5e', '#d49a72', '#a8788a', '#c2906a'], lit: 1 },
  { id: 'typhoon', n: msg('stages.n.4'), s: msg('stages.s.4'), sub: msg('stages.sub.4'), V: 298, T: 0, need: 0, L: 430, c: .945, fall: 160, soak: 2.2, call: 11, sky: ['#39465f', '#94a5ae'], hill: ['#4f6470', '#40535f'], city: ['#5c6c7c', '#4c5b6c'], alley: '#3a4456', wall: ['#a9a6a8', '#8fa3a0', '#b5a890', '#9a9fb8', '#b0948c'], lit: 1, loop: 1 },
];
// 支線：短路線、不同天氣、指定乾衣物。原關卡仍用原數值。
const MISSIONS = [
  { id: 'breeze', si: 0, kind: 'tee', count: 24, T: 42, need: 70, c: .86, L: 620, soak: 5.2 },
  { id: 'gust', si: 1, kind: 'towel', count: 24, T: 44, need: 80, c: .90, L: 560, soak: 4, wind: 1 },
  { id: 'rain', si: 2, kind: 'sock', count: 20, T: 44, need: 75, c: .93, L: 520, soak: 3.5 },
];
const missionName = m => msg('mission.' + m.id);
const missionKind = m => msg('mission.kind.' + m.kind);
// 一般衣服：k 樣式、c 顏色
const CL = [['tank', '#fbfbf6', '#d8dde0'], ['boxer', '#6fa8dc', '#fff'], ['tee', '#ff8a5c', '#fff'], ['uni', '#ffffff', '#7fa8d9'], ['sock', '#fff', '#e3503e'], ['jean', '#4a6fa5', '#e0a84a'], ['towel', '#ffd9e4', '#ec6f94'], ['skirt', '#7a5ad0', '#c9b8ff'], ['floral', '#d9477e', '#ffd23f'], ['tee', '#5bbf8a', '#fff'], ['boxer', '#f2b134', '#c8352a'], ['tee', '#ffd23f', '#c8352a'], ['sock', '#4f8f6a', '#ffd23f'], ['towel', '#fff', '#4a90d9'], ['skirt', '#e8573f', '#ffd9a0'], ['floral', '#3f8fc0', '#fff']];
// 收藏：每關四件，收到就進衣櫃
const SPEC = [
  { k: 'tee', c: '#fff', d: '#2f8f5a', x: msg('spec.x'), saveKey: '國小運動服', n: msg('spec.n'), s: msg('spec.s') }, { k: 'apron', c: '#e3362b', d: '#ffd23f', x: msg('spec.x.2'), saveKey: '尾牙抽到的圍裙', n: msg('spec.n.2'), s: msg('spec.s.2') }, { k: 'tee', c: '#ff9f43', d: '#fff', x: msg('spec.x.3'), saveKey: '里民大會T恤', n: msg('spec.n.3'), s: msg('spec.s.3') }, { k: 'suit', c: '#3a3f5c', d: '#c8352a', saveKey: '爸爸的結婚西裝', n: msg('spec.n.4'), s: msg('spec.s.4') },
  { k: 'floral', c: '#2f9f8f', d: '#ffd23f', saveKey: '買菜送的花襯衫', n: msg('spec.n.5'), s: msg('spec.s.5') }, { k: 'apron', c: '#2f73b0', d: '#fff', x: msg('spec.x.4'), saveKey: '魚攤老闆的圍裙', n: msg('spec.n.6'), s: msg('spec.s.6') }, { k: 'sock', c: '#ff6fa0', d: '#fff', saveKey: '三雙一百的襪子', n: msg('spec.n.7'), s: msg('spec.s.7') }, { k: 'jacket', c: '#e0a24a', d: '#3a221c', leo: 1, saveKey: '阿嬤的豹紋外套', n: msg('spec.n.8'), s: msg('spec.s.8') },
  { k: 'boxer', c: '#e3362b', d: '#ffd23f', fur: 1, saveKey: '舞獅的下半身', n: msg('spec.n.9'), s: msg('spec.s.9') }, { k: 'hoodie', c: '#7a5ad0', d: '#fff', x: msg('spec.x.5'), saveKey: '套圈圈套到的帽T', n: msg('spec.n.10'), s: msg('spec.s.10') }, { k: 'jacket', c: '#5f7a4a', d: '#d8c98a', saveKey: '阿伯的舊外套', n: msg('spec.n.11'), s: msg('spec.s.11') }, { k: 'vest', c: '#ffb52e', d: '#c8352a', x: msg('spec.x.6'), saveKey: '進香團背心', n: msg('spec.n.12'), s: msg('spec.s.12') },
  { k: 'sweater', c: '#c8567a', d: '#ffe08a', saveKey: '縮水的毛衣', n: msg('spec.n.13'), s: msg('spec.s.13') }, { k: 'hoodie', c: '#5c6470', d: '#c9d2dc', saveKey: '前任留下的外套', n: msg('spec.n.14'), s: msg('spec.s.14') }, { k: 'sock', c: '#ffd23f', d: '#c8352a', saveKey: '找了三年的左腳襪', n: msg('spec.n.15'), s: msg('spec.s.15') }, { k: 'skirt', c: '#ff4f8f', d: '#fff', sq: 1, saveKey: '媽媽年輕時的舞衣', n: msg('spec.n.16'), s: msg('spec.s.16') },
];
// 衣櫃的穿搭：收齊那一關的四件就能穿
const FITS = [
  { n: msg('fits.n'), o: { hair: 'spike', hc: '#33201c', top: 'tee', tc: '#ffd23f', tc2: '#c8352a', txt: msg('fits.o.txt'), bot: 'shorts', bc: '#2f8f7a', sc: '#2f73d9' } }, { n: msg('fits.n.2'), o: { hair: 'spike', hc: '#33201c', top: 'uniform', tc: '#fff', tc2: '#8fb3d9', bot: 'shorts', bc: '#3a5a8a', sc: '#2f73d9' } }, { n: msg('fits.n.3'), o: { hair: 'spike', hc: '#33201c', top: 'floral', tc: '#2f9f8f', bot: 'shorts', bc: '#f2e3c0', sc: '#c8352a', glasses: 2 } },
  { n: msg('fits.n.4'), o: { hair: 'spike', hc: '#33201c', top: 'tank', bot: 'check', bc: '#5a8fd0', sc: '#2f73d9' } }, { n: msg('fits.n.5'), o: { hair: 'cap', capc: '#ffd23f', hc: '#33201c', top: 'hoodie', tc: '#ffd23f', bot: 'pants', bc: '#ffc21f', shoe: 'boot', sc: '#e3362b' } },
];
const SAY = {
  open: words('say.open'), calm: words('say.calm'),
  mid: words('say.mid'), near: words('say.near'),
  miss: words('say.miss'), ok: words('say.ok'),
  aunt: words('say.aunt'), bye: words('say.bye'), auntb: words('say.auntb'),
  tai: words('say.tai'), push: words('say.push'),
  wrong: words('say.wrong'), oops: words('say.oops'),
  pot: words('say.pot'), ac: words('say.ac'), tank: words('say.tank'), ant: words('say.ant'), gas: words('say.gas'), radish: words('say.radish'), dog: words('say.dog'), pig: words('say.pig'),
  dad: words('say.dad'), fall: words('say.fall'), hole: words('say.hole'), ledge: words('say.ledge'),
  row: words('say.row'), tower: words('say.tower'), wet: words('say.wet'), bust: words('say.bust'), clip: words('say.clip'), sheet: words('say.sheet'), boxer: words('say.boxer'), bigq: words('say.bigq'), wind: words('say.wind'), sign: words('say.sign'), first: words('say.first'),
};
const TIPS = words('tips');
// 稱號：先中先贏（依順序）
const TTL = [
  ['pride', msg('ttl'), msg('ttl.2')], ['neat', msg('ttl.3'), msg('ttl.4')], ['wet', msg('ttl.5'), msg('ttl.6')], ['thief', msg('ttl.7'), msg('ttl.8')], ['tai', msg('ttl.9'), msg('ttl.10')], ['godson', msg('ttl.11'), msg('ttl.12')], ['first', msg('ttl.13'), msg('ttl.14')], ['radish', msg('ttl.15'), msg('ttl.16')], ['read', msg('ttl.17'), msg('ttl.18')],
  ['mount', msg('ttl.19'), msg('ttl.20')], ['pilot', msg('ttl.21'), msg('ttl.22')], ['close', msg('ttl.23'), msg('ttl.24')], ['pigeon', msg('ttl.25'), msg('ttl.26')], ['rows', msg('ttl.27'), msg('ttl.28')], ['type', msg('ttl.29'), msg('ttl.30')], ['god', msg('ttl.31'), msg('ttl.32')], ['hanger', msg('ttl.33'), msg('ttl.34')], ['wait', msg('ttl.35'), msg('ttl.36')],
];
const SOCK = words('sock');

// ---------- 音效與配樂：緊張又好笑的快板，雨越近越快 ----------
const PEN = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093, 2349];
const SFX = {
  jump() { A.tone(330, .14, .22, 'triangle', 640); A.hiss(.06, .12, 1800); }, land(p = 1) { if (A.gap('ld', .06)) return; A.tone(140, .07, .3, 'triangle', 70); A.hiss(.05, .3 * p, 1100, 'bandpass', 500); },
  flip() { if (A.gap('fl', .05)) return; A.hiss(.028, .13, 1500, 'bandpass', 800); A.tone(520, .025, .05, 'square', 300); },
  cloth(n = 0) { if (A.gap('cl', .02)) return; const f = PEN[Math.min(PEN.length - 1, n % 12)] * (n >= 12 ? 1.12 : 1); A.tone(f, .11, .17, 'triangle'); A.tone(f * 2, .07, .06, 'sine', 0, .02); A.hiss(.05, .16, 4200, 'bandpass', 2500); },
  row() { [784, 988, 1175, 1568].forEach((f, i) => A.tone(f, .16, .16, 'square', 0, i * .045)); A.hiss(.25, .18, 6000, 'highpass'); },
  umb() { A.hiss(.12, .3, 700, 'bandpass', 2200); A.tone(300, .12, .2, 'sine', 700); }, bust() { A.hiss(.2, .4, 2600, 'bandpass', 500); A.tone(700, .22, .2, 'square', 180); },
  boing(p = 1) { A.tone(170 * p, .34, .4, 'sine', 620 * p, 0, null, .12); A.tone(340 * p, .2, .14, 'triangle', 900 * p); }, bonk() { A.tone(240, .12, .4, 'square', 90); A.tone(880, .1, .18, 'triangle', 500); A.hiss(.07, .4, 900); },
  pot() { A.hiss(.18, .5, 3200, 'bandpass', 900); for (let i = 0; i < 4; i++) A.tone(900 + Math.random() * 900, .08, .1, 'triangle', 0, i * .03); A.tone(130, .14, .4, 'square', 60); }, clang() { for (const f of [410, 623, 1010]) A.tone(f, .4, .15, 'square', f * .98); A.hiss(.06, .4, 3000); },
  aunt(p = 1) { A.talk(8, 430 * p, .17, 'sawtooth', .085); }, mom(p = 1) { A.talk(7, 380 * p, .17, 'sawtooth', .08); }, me() { A.talk(4, 230, .12, 'square', .07); }, uncle() { A.talk(5, 120, .2, 'sawtooth', .11); }, mash(p = 1) { A.tone(360 + p * 60, .05, .2, 'square'); A.hiss(.03, .15, 2200); },
  ring() { for (let i = 0; i < 6; i++) A.tone(i % 2 ? 1180 : 940, .07, .16, 'square', 0, i * .075); }, pick() { A.tone(1180, .06, .2, 'square'); A.tone(1570, .1, .18, 'square', 0, .06); },
  dog() { for (const t of [0, .16]) { A.tone(420, .1, .3, 'sawtooth', 190, t); A.hiss(.06, .2, 900, 'bandpass', 0, t); } }, coo() { for (const t of [0, .12, .24]) A.tone(300, .1, .16, 'sine', 420, t, null, .05); A.hiss(.3, .25, 1500, 'bandpass', 700); }, flap() { for (let i = 0; i < 7; i++) A.hiss(.03, .2, 1200 + i * 90, 'bandpass', 0, i * .05); },
  slide() { A.hiss(.55, .28, 900, 'bandpass', 3000); A.tone(900, .5, .14, 'sine', 300); }, fall() { A.tone(900, .7, .22, 'triangle', 110); }, bank() { for (let i = 0; i < 7; i++) A.hiss(.06, .26, 700 + i * 130, 'bandpass', 400, i * .05); [659, 784, 1047].forEach((f, i) => A.tone(f, .18, .16, 'triangle', 0, .1 + i * .08)); },
  spec() { [659, 784, 988, 1319, 1568].forEach((f, i) => { A.tone(f, .3, .15, 'triangle', 0, i * .07); A.tone(f * 2, .2, .07, 'sine', 0, i * .07); }); }, boxer() { [392, 494, 587, 784, 988].forEach((f, i) => A.tone(f, .2, .2, 'sawtooth', 0, i * .06)); A.hiss(.5, .3, 600, 'bandpass', 3000); },
  rain(v = .1) { A.hiss(.5, v, 2600, 'bandpass', 2300, 0, null, .5); }, wind() { A.hiss(1.6, .32, 500, 'bandpass', 1300, 0, null, 2); A.tone(300, 1.4, .06, 'sine', 520, 0, null, .05); }, clipd() { A.tone(1400, .05, .2, 'square', 900); A.tone(1900, .06, .18, 'square', 0, .06); },
  note() { [523, 392].forEach((f, i) => A.tone(f, .2, .2, 'triangle', 0, i * .14)); A.hiss(.1, .2, 3500, 'highpass'); }, stamp() { A.tone(100, .16, .7, 'sine', 45); A.hiss(.07, .4, 700, 'lowpass'); },
};
const LEADP = seq(`A4 C5 E5 C5 A4 C5 E5 .  F5 E5 D5 C5 B4 . E4 .  A4 C5 E5 C5 A5 . E5 .  D5 C5 B4 D5 C5 . A4 .  C5 E5 G5 E5 C5 E5 G5 .  A5 G5 F5 E5 D5 . G4 .  F5 E5 D5 F5 E5 D5 C5 E5  D5 C5 B4 G#4 A4 . - .
 E5 - E5 D5 C5 - C5 B4  A4 B4 C5 D5 E5 . A4 .  F5 - F5 E5 D5 - D5 C5  B4 C5 D5 B4 G4 . . .  A5 - G5 - F5 - E5 -  D5 E5 F5 D5 E5 . C5 .  B4 D5 G#4 B4 E4 G#4 B4 D5  C5 B4 A4 G#4 A4 . A5 .`);
const CHP = ['Am', 'E', 'Am', 'E', 'C', 'G', 'F', 'Am', 'Am', 'Am', 'Dm', 'G', 'F', 'Dm', 'E', 'Am'];
const polka = (c, i, at, M, st) => { const [r, t, f] = chord(c); if (i % 4 === 0) A.tone(i ? f / 2 : r / 2, st * 1.2, .36, 'triangle', 0, at, M); if (i % 2 === 0) A.tone(110, .09, .34, 'sine', 46, at, M); else { for (const q of [r * 2, t * 2, f * 2]) A.tone(q, st * .4, .045, 'square', 0, at, M); A.hiss(.04, .13, 3200, 'bandpass', 0, at, M); } A.hiss(.02, .05, 8000, 'highpass', 0, at, M); };
const reed = (f, d, at, M) => { A.tone(f, d * .7, .13, 'square', 0, at, M); A.tone(f * 1.006, d * .75, .1, 'sawtooth', 0, at, M); A.tone(f * 2, d * .4, .05, 'triangle', 0, at, M); };
const SONGS = { play: { bpm: 142, lead: LEADP, chords: CHP, inst: reed, back: polka }, title: { bpm: 116, lead: LEADP, chords: CHP, inst: (f, d, at, M) => { pluck(f, d, at, M); A.tone(f * 2, d * .4, .05, 'sine', 0, at, M); }, back: polka, swing: .14 }, end: { bpm: 92, lead: LEADP, chords: CHP, inst: musicbox, back: (c, i, at, M, st) => { const q = chord(c); if (i % 2 === 0) A.tone(q[i / 2 % 3], st * 1.8, .16, 'triangle', 0, at, M); }, swing: .16 } };

// ---------- 衣服：掛著的樣子（衣夾在原點，往下畫） ----------
const LK = (g, f, lw = 2.2) => ink(f, lw, INK, g);
function clothArt(g, o) {
  const k = o.k, c = o.c, d = o.d, p = (a, f = c, lw) => { poly(a, g); LK(g, f, lw); }, clipIn = (a, fn) => { g.save(); poly(a, g); g.clip(); fn(); g.restore(); poly(a, g); LK(g, null); };
  const TEE = [[-8, 0], [-19, 8], [-14, 17], [-10.5, 14], [-10.5, 36], [10.5, 36], [10.5, 14], [14, 17], [19, 8], [8, 0], [4, 4], [-4, 4]];
  if (k === 'tee' || k === 'floral' || k === 'uni') {
    p(TEE); clipIn(TEE, () => {
      if (k === 'floral') for (const [x, y, q] of [[-6, 10, 0], [5, 17, 1], [-7, 26, 1], [6, 31, 0], [13, 9, 0], [-14, 10, 1], [0, 22, 0]]) { for (let i = 0; i < 5; i++) { el(x + Math.cos(i * 1.257) * 3, y + Math.sin(i * 1.257) * 3, 2.3, 2.3, 0, g); g.fillStyle = q ? '#fff' : d; g.fill(); } el(x, y, 1.7, 1.7, 0, g); g.fillStyle = '#c8352a'; g.fill(); }
      else if (k === 'uni') { g.fillStyle = d; g.fillRect(-20, 5, 9, 14); g.fillRect(11, 5, 9, 14); line([[0, 5], [0, 36]], 1.4, d, g); T(msg('clothArt'), 5.4, 13, 3.6, { fill: '#2f6fc0' }, g); }
      else { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(4, 0, 12, 40); if (o.x) T(o.x, 0, 20, 8.6, { fill: d, max: 19 }, g); else { g.fillStyle = d; g.fillRect(-20, 19, 40, 3.4); g.fillRect(-20, 25, 40, 2); } }
    });
  } else if (k === 'tank') { const a = [[-8, 0], [-5, 0], [-3.5, 9], [3.5, 9], [5, 0], [8, 0], [8, 9], [11, 14], [11, 36], [-11, 36], [-11, 14], [-8, 9]]; p(a); clipIn(a, () => { for (const x of [-7, -2, 3, 8]) line([[x, 13], [x, 36]], 1, d, g); }); el(5, 28, 1.8, 1.4, 0, g); LK(g, '#c9d2d6', .9); }
  else if (k === 'boxer') { const a = [[-15, 0], [15, 0], [19, 25], [3, 27], [0, 15], [-3, 27], [-19, 25]]; p(a); clipIn(a, () => { if (o.fur) { for (let y = 6; y < 30; y += 6) for (let x = -20; x < 22; x += 6) { g.beginPath(); g.arc(x + (y % 12 ? 3 : 0), y, 3.4, 0, Math.PI); g.strokeStyle = d; g.lineWidth = 2; g.stroke(); } g.fillStyle = '#fff'; g.fillRect(-20, 21, 40, 5); } else if (d === '#fff') { g.fillStyle = 'rgba(255,255,255,.55)'; for (let x = -18; x < 20; x += 7) g.fillRect(x, 0, 2.4, 30); for (let y = 6; y < 30; y += 7) g.fillRect(-20, y, 40, 2.4); } else for (const [x, y] of [[-10, 10], [2, 8], [11, 14], [-13, 20], [9, 22], [-4, 17]]) { el(x, y, 2.4, 2.4, 0, g); g.fillStyle = d; g.fill(); } g.fillStyle = o.fur ? d : '#fff'; g.fillRect(-20, 0, 40, 4.4); }); line([[0, 5], [0, 14]], 1.4, INK, g); }
  else if (k === 'leo') { const a = [[-14, 0], [14, 0], [15, 6], [4, 20], [-4, 20], [-15, 6]]; p(a, '#f0b04a'); clipIn(a, () => { for (const [x, y] of [[-9, 5], [-2, 4], [6, 5], [11, 3], [-5, 11], [3, 11], [0, 17], [9, 10]]) { el(x, y, 2.6, 2.1, x, g); LK(g, '#c8782a', 1.5); } }); g.beginPath(); for (let x = -14; x < 14; x += 4) g.arc(x + 2, 0, 2, Math.PI, 0); LK(g, '#ff6fa0', 1.2); }
  else if (k === 'sock') { const q = () => { g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.lineTo(5, 18); g.quadraticCurveTo(6, 22, 12, 24); g.quadraticCurveTo(16, 29, 10, 32); g.quadraticCurveTo(-2, 33, -5, 24); g.closePath(); }; q(); LK(g, c); g.save(); q(); g.clip(); g.fillStyle = d; g.fillRect(-8, 2, 16, 3.4); g.fillRect(-8, 8, 16, 3.4); el(12, 29, 5, 5, 0, g); g.fill(); g.restore(); q(); LK(g, null); }
  else if (k === 'jean') { const a = [[-11, 0], [11, 0], [14, 38], [3, 38], [0, 13], [-3, 38], [-14, 38]]; p(a); line([[-12, 9], [-6, 9]], 1.4, d, g); line([[6, 9], [12, 9]], 1.4, d, g); line([[0, 2], [0, 12]], 1.6, d, g); g.fillStyle = '#7a4a2a'; g.fillRect(-11, 0, 22, 3); el(9, 26, 3, 4, 0, g); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(); }
  else if (k === 'towel') { const a = [[-13, 0], [13, 0], [13, 36], [-13, 36]]; p(a); clipIn(a, () => { g.fillStyle = d; g.fillRect(-14, 4, 28, 3); g.fillRect(-14, 28, 28, 4); T(msg('clothArt.2'), 0, 17, 9.4, { fill: d }, g); }); for (let x = -11; x < 13; x += 4) line([[x, 36], [x, 39]], 1.2, INK, g); }
  else if (k === 'skirt') { const a = [[-8, 0], [8, 0], [17, 33], [-17, 33]]; p(a); clipIn(a, () => { for (const x of [-10, -4, 4, 10]) line([[x * .5, 3], [x * 1.4, 34]], 1.4, d, g); g.fillStyle = d; g.fillRect(-18, 27, 36, 3); if (o.sq) for (let i = 0; i < 14; i++) { el(-12 + (i * 7) % 25, 8 + (i * 11) % 20, 1.4, 1.4, 0, g); g.fillStyle = '#fff6a8'; g.fill(); } g.fillStyle = d; g.fillRect(-18, 0, 36, 4); }); }
  else if (k === 'apron') { line([[-7, 8], [-4, 0], [4, 0], [7, 8]], 2.4, d, g); const a = [[-7, 7], [7, 7], [9, 17], [15, 18], [14, 38], [-14, 38], [-15, 18], [-9, 17]]; p(a); rr(-8, 24, 16, 9, 2, g); LK(g, d, 1.5); T(o.x || '', 0, 15.5, 7.4, { fill: d, max: 15 }, g); }
  else if (k === 'vest') { const a = [[-8, 0], [8, 0], [11, 12], [11, 36], [-11, 36], [-11, 12]]; p(a); poly([[-5, 0], [5, 0], [0, 12]], g); LK(g, '#fff6e0', 1.5); line([[0, 12], [0, 36]], 1.6, INK, g); T(o.x || '', 0, 24, 8.4, { fill: d, st: '#fff', lw: 1.6 }, g); }
  else { // 長袖：西裝、外套、帽T、毛衣
    const a = [[-8, 0], [-18, 7], [-21, 34], [-14, 35], [-11, 16], [-11, 37], [11, 37], [11, 16], [14, 35], [21, 34], [18, 7], [8, 0]]; const s = k === 'sweater' ? .82 : 1; g.save(); g.scale(s, s); p(a, c, 2.2 / s); clipIn(a, () => { if (o.leo) for (let i = 0; i < 26; i++) { el(-18 + (i * 13) % 38, 4 + (i * 17) % 33, 2.4, 1.9, i, g); LK(g, '#a85f1a', 1.4); } if (k === 'sweater') for (let y = 10; y < 36; y += 8) { g.beginPath(); for (let x = -22; x < 24; x += 5) g.lineTo(x, y + ((x + 22) / 5 % 2 ? 3 : 0)); g.strokeStyle = d; g.lineWidth = 2.2; g.stroke(); } });
    if (k === 'suit') { poly([[-5, 0], [5, 0], [0, 18]], g); LK(g, '#fff', 1.4); poly([[-1.6, 2], [1.6, 2], [2, 12], [0, 15], [-2, 12]], g); LK(g, d, 1); rr(4, 17, 5, 3, 1, g); LK(g, '#ff6fa0', 1); } else if (k === 'jacket') { line([[0, 2], [0, 37]], 1.8, INK, g); rr(-9, 22, 7, 7, 1, g); LK(g, d, 1.3); rr(3, 22, 7, 7, 1, g); LK(g, d, 1.3); } else if (k === 'hoodie') { el(0, 2, 8, 5, 0, g); LK(g, d, 1.6); if (o.x) T(o.x, 0, 19, 8.4, { fill: d, max: 18 }, g); rr(-7, 25, 14, 8, 3, g); LK(g, null, 1.4); } else { el(0, 1, 6, 3, 0, g); LK(g, d, 1.5); } g.restore(); }
}
const CO = CL.map(q => ({ k: q[0], c: q[1], d: q[2] })); CO.push({ k: 'leo', c: '#f0b04a', d: '#c8782a' }); const LEO = CO.length - 1; SPEC.forEach(s => CO.push(s)); const SP0 = LEO + 1;
const pin = g => { rr(-2.4, -6, 4.8, 10, 1.4, g); LK(g, '#ff8fb8', 1.3); };
const hangImg = i => bake('hc' + i, 52, 96, g => { clothArt(g, CO[i]); pin(g); }, 3);
// 摺好（其實是塞）進籃子的樣子
const foldImg = i => bake('fd' + i, 48, 24, g => { const o = CO[i], q = i * 37 % 7; g.beginPath(); g.moveTo(-17, 5); g.quadraticCurveTo(-22, -5, -12, -6); g.quadraticCurveTo(0, -9, 12, -6); g.quadraticCurveTo(22, -4, 17, 5); g.quadraticCurveTo(0, 8, -17, 5); g.closePath(); LK(g, o.c, 2.2); g.save(); g.clip(); g.fillStyle = o.d; if (q % 3 === 0) for (let x = -18; x < 20; x += 8) g.fillRect(x, -9, 3, 18); else if (q % 3 === 1) g.fillRect(-20, -1, 40, 3); else for (let x = -14; x < 18; x += 9) { el(x, -1, 2.4, 2, 0, g); g.fill(); } g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-20, -8, 40, 3); g.restore(); if (q === 2) { poly([[12, 0], [21, 2], [20, 10], [13, 8]], g); LK(g, o.c, 1.7); } if (q === 5) { poly([[-12, 1], [-21, 3], [-19, 11], [-12, 8]], g); LK(g, o.c, 1.7); } }, 3);

// ---------- 主角 ----------
const umbArt = (g, bust) => { line([[0, 6], [0, -44]], 3.6, INK, g); line([[0, 6], [0, -44]], 1.6, '#e8d8b0', g); const n = 6, R = 40; if (bust) { g.beginPath(); g.moveTo(-34, -78); g.quadraticCurveTo(-22, -46, 0, -44); g.quadraticCurveTo(22, -46, 34, -78); g.quadraticCurveTo(24, -66, 14, -74); g.quadraticCurveTo(8, -62, 0, -72); g.quadraticCurveTo(-8, -62, -14, -74); g.quadraticCurveTo(-24, -66, -34, -78); g.closePath(); LK(g, '#e85d8a', 2.4); return; }
  g.beginPath(); g.moveTo(-R, -42); g.bezierCurveTo(-R + 4, -78, R - 4, -78, R, -42); for (let i = n; i > 0; i--) { const x = -R + (i - .5) * 2 * R / n, e = -R + (i - 1) * 2 * R / n; g.quadraticCurveTo(x, -49, e, -42); } g.closePath(); LK(g, '#e85d8a', 2.6); g.save(); g.clip(); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(0, -70); g.quadraticCurveTo(-15, -60, -13, -42); g.lineTo(13, -42); g.quadraticCurveTo(15, -60, 0, -70); g.globalAlpha = .9; g.fill(); g.globalAlpha = 1; for (const [x, y, c] of [[-25, -52, '#fff'], [0, -57, '#e85d8a'], [25, -52, '#fff'], [-13, -63, '#fff'], [14, -62, '#fff']]) { for (let i = 0; i < 5; i++) { el(x + Math.cos(i * 1.257) * 3, y + Math.sin(i * 1.257) * 3, 2.3, 2.3, 0, g); g.fillStyle = c; g.fill(); } } g.restore(); line([[0, -72], [0, -78]], 3, INK, g); };
const umbImg = b => bake('umb' + b, 96, 170, g => umbArt(g, b), 3);
const basketImg = () => bake('bsk', 50, 40, g => { poly([[-19, -13], [19, -13], [15, 14], [-15, 14]], g); LK(g, '#ff7fae', 2.6); g.save(); g.clip(); g.fillStyle = '#c8447c'; for (let y = -6; y < 12; y += 6.5) for (let x = -15; x < 16; x += 7) g.fillRect(x, y, 4, 3.6); g.restore(); rr(-21, -16, 42, 6, 3, g); LK(g, '#ff9fc4', 2.4); }, 3);
const TH = 4.9, towerH = n => n < 34 ? n * TH : 34 * TH + (n - 34) * 2.2;
// 衣服山：從籃口 (0,0) 往上疊。sw 是搖晃
function towerDraw(L, sw, t, s = 1) { const n = L.length, H = towerH(n), dy = n < 34 ? TH : 0; for (let i = 0; i < n; i++) { const y = i < 34 ? i * TH : 34 * TH + (i - 34) * 2.2, q = y / 100, x = sw * q * q * 16 + sw * q * 6 + ((L[i].i * 7 + i * 13) % 7 - 3) * .9; ctx.save(); ctx.translate(x * s, -y * s); ctx.rotate(sw * q * .18 + ((i * 5) % 5 - 2) * .03); ctx.scale(s * (L[i].t > 0 ? 1 + L[i].t : 1), s); const b = foldImg(L[i].i); ctx.drawImage(b.c, -b.w / 2, -b.h / 2, b.w, b.h); if (L[i].w) { ctx.globalAlpha = .4; el(0, 0, 18, 6); ctx.fillStyle = '#2f5a9a'; ctx.fill(); ctx.globalAlpha = 1; } ctx.restore(); } return H; }
// o: t step moving air umb(1開 2開花) mood tw sw fit quilt boxer phone wet
function heroDraw(o) {
  const f = FITS[o.fit || 0].o, sw = o.sw || 0; ctx.save(); if (o.rot) { ctx.translate(0, -34); ctx.rotate(o.rot); ctx.translate(0, 34); }
  const b = o.moving ? Math.abs(Math.cos(o.step * 2)) * 2.4 : 0;
  if (o.quilt) { ctx.save(); ctx.translate(2, -126 - b); towerDraw(o.tw || [], sw * .6, o.t); ctx.restore(); } if (!o.quilt) { ctx.save(); ctx.translate(-17, -47 - b); ctx.rotate(sw * .05); towerDraw(o.tw || [], sw, o.t); ctx.restore(); ctx.save(); ctx.translate(-17, -34 - b); ctx.rotate(-.06 + sw * .05); stamp(basketImg(), 0, 0); ctx.restore(); }
  const u = o.umb; folk(ctx, { ...f, mood: o.mood || 'ok', t: o.t, step: o.step, moving: o.moving, look: .6, talk: o.talk, sweat: o.sweat, armL: o.quilt ? -2.5 : o.air && !u ? -2.6 : 2.3, armR: o.quilt ? -1.3 : u ? -1.25 : o.phone ? -2.0 : o.air ? -.7 : undefined, hold: u ? g => { g.save(); g.rotate(.1); const q = umbImg(u === 2 ? 1 : 0); g.drawImage(q.c, -q.w / 2, -q.h / 2, q.w, q.h); g.restore(); } : o.phone ? g => { rr(-3, -9, 7, 13, 2, g); LK(g, '#3a3f5c', 1.6); } : null });
  if (!o.quilt) { line([[-9, -40 - b], [-3, -30 - b], [-9, -24 - b]], 3, '#c8447c'); }
  if (o.quilt) { ctx.save(); ctx.translate(2, -98 - b * 1.6); ctx.rotate(Math.sin(o.step * 2) * .06); ctx.scale(1.22, .92); bigQuilt(ctx, 1); ctx.restore(); }
  if (o.boxer) { ctx.save(); ctx.translate(0, -150 + Math.sin(o.t * 5) * 3); for (const x of [-44, 0, 44]) line([[x, 20], [2, 104]], 1.8, '#5b4a44'); ctx.scale(3.1, 2.5); stamp(bake('bigbox', 52, 60, g => clothArt(g, { k: 'boxer', c: '#6fa8dc', d: '#fff' }), 7), 0, -12); ctx.restore(); }
  ctx.restore();
}
const peony = (g, x, y, r, c = '#fff') => { for (const [q, n, col] of [[1, 8, c], [.62, 6, '#ff9fc4'], [.3, 1, '#ffd23f']]) for (let i = 0; i < n; i++) { const a = i * TAU / n; el(x + Math.cos(a) * r * q * .6, y + Math.sin(a) * r * q * .6, r * q * .46, r * q * .4, a, g); g.fillStyle = col; g.fill(); } };
const flowerCloth = (g, w, h) => { g.fillStyle = '#d92a45'; g.fillRect(-w / 2, -h / 2, w, h); let i = 0; for (let y = -h / 2 + 8; y < h / 2 + 10; y += 26) for (let x = -w / 2 + (i % 2 ? 4 : 22); x < w / 2 + 14; x += 40) { el(x + 13, y + 9, 9, 4, .7, g); g.fillStyle = '#2f9f5a'; g.fill(); el(x - 13, y + 8, 9, 4, -.7, g); g.fill(); peony(g, x, y, 13, (i + (x | 0)) % 2 ? '#ffd9e6' : '#fff'); i++; } };
function bigQuilt(g, s) { const b = bake('bq', 110, 86, q => { const p = () => { q.beginPath(); q.moveTo(-46, 14); q.bezierCurveTo(-54, -34, -20, -40, 0, -34); q.bezierCurveTo(26, -42, 54, -26, 46, 8); q.bezierCurveTo(50, 34, 20, 36, 4, 28); q.bezierCurveTo(-14, 38, -44, 36, -46, 14); q.closePath(); }; p(); LK(q, '#d92a45', 3); q.save(); p(); q.clip(); flowerCloth(q, 110, 86); for (const [a, c] of [[-20, 6], [14, -6]]) { q.beginPath(); q.moveTo(a, -40); q.quadraticCurveTo(a + c * 3, 0, a, 40); q.strokeStyle = 'rgba(90,0,20,.35)'; q.lineWidth = 4; q.stroke(); } q.restore(); p(); LK(q, null, 3); }, 3); g.drawImage(b.c, -b.w / 2 * s, -b.h / 2 * s, b.w * s, b.h * s); }

// ---------- 頂樓上的東西（腳底在原點） ----------
const shadowAt = (x, y, w) => { el(x, y, w, 3.4); ctx.fillStyle = 'rgba(20,10,30,.28)'; ctx.fill(); };
const PROP = {
  pot: ['pot', 60, 80, g => { for (const [a, l] of [[-.9, 26], [-.35, 34], [.2, 30], [.75, 25]]) { g.beginPath(); g.moveTo(0, 8); g.quadraticCurveTo(Math.sin(a) * l * .4, 8 - l * .8, Math.sin(a) * l, 8 - Math.cos(a) * l); g.strokeStyle = INK; g.lineWidth = 6.4; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#4fae5c'; g.lineWidth = 3.4; g.stroke(); } for (const [x, y] of [[8, -20], [-11, -13], [17, -8]]) { for (let i = 0; i < 5; i++) { el(x + Math.cos(i * 1.257 - 1.5) * 4, y + Math.sin(i * 1.257 - 1.5) * 4, 3.4, 3, 0, g); LK(g, '#ff9fd0', 1.1); } el(x, y, 2, 2, 0, g); g.fillStyle = '#ffd23f'; g.fill(); } poly([[-14, 10], [14, 10], [10, 39], [-10, 39]], g); LK(g, '#c8583a', 2.6); rr(-16.5, 6, 33, 8, 2, g); LK(g, '#e2714e', 2.4); T(msg('prop.pot'), 0, 26, 11, { fill: '#ffd9a0' }, g); }],
  ac: ['ac', 70, 64, g => { rr(-26, -14, 52, 40, 4, g); LK(g, '#eceee6', 2.8); el(-6, 6, 15, 15, 0, g); LK(g, '#b9c2c4', 2.2); for (let i = 0; i < 4; i++) { g.save(); g.translate(-6, 6); g.rotate(i * 1.57 + .4); el(7, 0, 6.6, 3.2, .4, g); LK(g, '#7f8b90', 1.3); g.restore(); } for (let y = -6; y < 22; y += 5) line([[14, y], [22, y]], 2, '#7f8b90', g); g.fillStyle = INK; g.fillRect(-22, 26, 8, 5); g.fillRect(14, 26, 8, 5); }],
  tank: ['tank', 76, 84, g => { for (const x of [-20, 20]) line([[x, 20], [x, 41]], 5, INK, g); line([[-22, 32], [22, 32]], 3, INK, g); rr(-26, -26, 52, 50, 10, g); LK(g, '#c9d4da', 2.8); g.save(); g.clip(); g.fillStyle = '#eef4f6'; g.fillRect(-18, -30, 9, 60); g.fillStyle = '#93a3ad'; g.fillRect(16, -30, 12, 60); for (const y of [-12, 2, 14]) line([[-26, y], [26, y]], 1.6, '#7f919c', g); g.restore(); el(0, -27, 12, 5, 0, g); LK(g, '#dfe8ec', 2.2); T(msg('prop.tank'), 0, 2, 17, { fill: '#2f73b0', st: '#eef4f6', lw: 3 }, g); }],
  ant: ['ant', 70, 90, g => { line([[0, 43], [0, -38]], 5, INK, g); line([[0, 43], [0, -38]], 2.2, '#c9d4da', g); for (const [y, w] of [[-34, 14], [-26, 18], [-18, 22], [-10, 26]]) { line([[-w, y - 3], [w, y + 3]], 4, INK, g); line([[-w, y - 3], [w, y + 3]], 1.8, '#dfe8ec', g); } rr(-10, 34, 20, 9, 2, g); LK(g, '#9aa5a8', 2.2); line([[0, 10], [-14, 40]], 1.6, INK, g); line([[0, 10], [14, 40]], 1.6, INK, g); }],
  gas: ['gas', 44, 62, g => { rr(-14, -10, 28, 38, 9, g); LK(g, '#8f9aa3', 2.8); rr(-14, 4, 28, 8, 1, g); LK(g, '#e3503e', 1.8); rr(-8, -22, 16, 13, 4, g); LK(g, null, 3); g.fillStyle = INK; g.fillRect(-2.5, -18, 5, 9); el(-7, -3, 3, 6, .2, g); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); }],
  chair: ['chair', 60, 60, g => { for (const x of [-15, 15]) line([[x * .8, -8], [x, 26]], 7, INK, g), line([[x * .8, -8], [x, 26]], 3.4, '#e3362b', g); line([[-13, 12], [13, 12]], 5, INK, g); line([[-13, 12], [13, 12]], 2.4, '#e3362b', g); rr(-17, -16, 34, 10, 4, g); LK(g, '#ff5b4a', 2.6); el(0, -11, 4, 2, 0, g); g.fillStyle = INK; g.fill(); }],
  sheet: ['sheetm', 100, 50, g => { poly([[-44, -8], [-20, -16], [14, -8], [44, -15], [40, 10], [10, 16], [-18, 9], [-41, 15]], g); LK(g, '#5fae94', 2.8); for (let x = -34; x < 40; x += 10) line([[x, -9], [x + 1, 10]], 2, '#3b7f6a', g); el(-30, 2, 4, 3, 0, g); LK(g, '#b0683a', 1); }],
  basin: ['basin', 60, 40, g => { g.beginPath(); g.moveTo(-24, -8); g.lineTo(24, -8); g.quadraticCurveTo(20, 14, 0, 14); g.quadraticCurveTo(-20, 14, -24, -8); LK(g, '#4fb0d9', 2.6); el(0, -8, 24, 5, 0, g); LK(g, '#8fd3f0', 2.4); }],
  radish: ['rad', 120, 40, g => { el(0, 6, 52, 10, 0, g); LK(g, '#c99a5a', 2.6); el(0, 4, 47, 7.4, 0, g); LK(g, '#e8c488', 1.4); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26); g.save(); g.translate(Math.cos(a) * r * 41, 3 + Math.sin(a) * r * 5); g.rotate(a); rr(-6.5, -2.2, 13, 4.4, 2, g); LK(g, i % 3 ? '#fff3c9' : '#f3d98a', 1.1); g.restore(); } }],
  mat: ['mat', 104, 44, g => { rr(-44, -10, 88, 24, 7, g); LK(g, '#ffe3c4', 2.8); g.save(); g.clip(); g.fillStyle = '#e8a0b4'; for (let x = -40; x < 44; x += 15) g.fillRect(x, -12, 5, 28); g.restore(); rr(-44, -10, 88, 9, 5, g); LK(g, '#fff6e0', 2.2); for (const x of [-26, 0, 26]) { el(x, -6, 2, 1.6, 0, g); g.fillStyle = '#c8447c'; g.fill(); } }],
  quilt: ['qlt', 108, 82, g => { for (const x of [-42, 42]) line([[x, -26], [x, 40]], 6, INK, g), line([[x, -26], [x, 40]], 2.8, '#d9b06a', g); const p = () => { g.beginPath(); g.moveTo(-38, -30); g.quadraticCurveTo(0, -36, 38, -30); g.lineTo(37, 26); g.quadraticCurveTo(20, 34, 0, 27); g.quadraticCurveTo(-18, 34, -37, 26); g.closePath(); }; p(); LK(g, '#d92a45', 2.8); g.save(); p(); g.clip(); flowerCloth(g, 90, 80); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-46, -40, 92, 10); g.restore(); p(); LK(g, null, 2.8); }],
  clip: ['clipd', 44, 44, g => { g.save(); g.rotate(.5); for (const s of [1, -1]) { poly([[s * 1.5, -17], [s * 7, -16], [s * 6, 0], [s * 9, 15], [s * 4, 16], [s * 1.5, 2]], g); LK(g, '#ff6fa0', 2.2); } el(0, -2, 4, 4, 0, g); LK(g, '#dfe8ec', 1.8); g.restore(); }],
  slip: ['slp', 44, 28, g => { g.beginPath(); g.moveTo(-15, 6); g.bezierCurveTo(-18, -2, -8, -3, 0, -1); g.bezierCurveTo(8, 1, 16, -1, 17, 4); g.quadraticCurveTo(16, 8, -15, 6); LK(g, '#f7f7f2', 2.2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(6, -11, 13, 1); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#2f73d9'; g.lineWidth = 3.8; g.stroke(); }],
};
const propImg = k => { const p = PROP[k]; return bake('p' + p[0], p[1], p[2], p[3], 3); };
const prop = (k, x, y, a = 0, s = 1, sy = s) => { const b = propImg(k); stamp(b, x, y - b.h / 2 * sy + 2, a, s, sy); };
const doveImg = f => bake('dove' + f, 46, 40, g => { if (f === 2) { el(0, 6, 12, 8.4, 0, g); LK(g, '#9fa9bd', 2.1); poly([[-9, 3], [-20, 6], [-9, 10]], g); LK(g, '#6d7890', 1.7); el(-1, 6, 8, 5, .1, g); LK(g, '#7f8aa3', 1.6); line([[-2, 14], [-2, 18]], 1.8, '#e0604a', g); line([[3, 14], [3, 18]], 1.8, '#e0604a', g); el(11, -2, 5.4, 5.6, 0, g); LK(g, '#8f9ab0', 2); el(9, 3, 4, 2.6, .6, g); g.fillStyle = '#6fbf9a'; g.fill(); } else { el(0, 0, 13, 6.6, -.15, g); LK(g, '#9fa9bd', 2.1); poly([[-11, 0], [-21, 2], [-11, 5]], g); LK(g, '#6d7890', 1.7); poly(f ? [[-5, -3], [5, -3], [-3, -18], [-9, -14]] : [[-5, 1], [6, 1], [-2, 17], [-9, 12]], g); LK(g, '#7f8aa3', 1.8); el(13, -4, 5.2, 5, 0, g); LK(g, '#8f9ab0', 2); } const hx = f === 2 ? 11 : 13, hy = f === 2 ? -2 : -4; poly([[hx + 4.4, hy - 1.4], [hx + 10, hy + 1], [hx + 4.4, hy + 2.4]], g); LK(g, '#ffb03a', 1.1); el(hx + 1.6, hy - 1.4, 1.7, 1.7, 0, g); LK(g, '#ff7a2f', .8); g.fillStyle = INK; el(hx + 1.8, hy - 1.4, .7, .7, 0, g); g.fill(); }, 3);
const dogImg = f => bake('dog' + f, 70, 56, g => { const s = f ? 6 : -6; for (const [x, q] of [[-13, s], [-7, -s], [9, -s], [15, s]]) { line([[x, 8], [x + q, 21]], 7, INK, g); line([[x, 8], [x + q, 21]], 3.8, '#e0a860', g); } g.beginPath(); g.moveTo(18, 0); g.quadraticCurveTo(30, -4, 27, -15); g.strokeStyle = INK; g.lineWidth = 7.4; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#e0a860'; g.lineWidth = 4; g.stroke(); el(1, 4, 20, 10, 0, g); LK(g, '#e0a860', 2.5); el(2, 9, 13, 4, 0, g); g.fillStyle = '#fff3dc'; g.fill(); el(-20, -7, 11, 10, 0, g); LK(g, '#e8b46e', 2.5); poly([[-15, -15], [-9, -22], [-8, -9]], g); LK(g, '#a86a34', 2); poly([[-24, -16], [-25, -24], [-17, -17]], g); LK(g, '#a86a34', 2); el(-29, -4, 6, 4.6, 0, g); LK(g, '#fff3dc', 1.9); el(-33.5, -6, 2.4, 2, 0, g); g.fillStyle = INK; g.fill(); g.beginPath(); g.moveTo(-33, 0); g.quadraticCurveTo(-29, 6, -24, 0); LK(g, '#c8352a', 1.6); el(-22, -9, 1.9, 2.2, 0, g); g.fillStyle = INK; g.fill(); line([[-13, 0], [-17, 3]], 4, '#e3362b', g); }, 3);
function balloonDraw(x, y, i, sq, t) { const c = ['#ff5b6e', '#ffd23f', '#5bbf8a', '#5aa5e6'][i % 4]; ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.moveTo(0, 28); ctx.quadraticCurveTo(8 * Math.sin(t * 2 + i), 60, 0, 96); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.stroke(); ctx.scale(1 + sq * .4, 1 - sq * .45); el(0, 0, 27, 30); ink(c, 2.8); poly([[-5, 34], [5, 34], [0, 28]]); ink(c, 2); el(-9, -11, 5, 9, .5); ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fill(); T(words('balloonDraw')[i % 4], 2, 3, i % 4 === 3 ? 14 : 21, { fill: '#fff', st: INK, lw: 3 }); ctx.restore(); }

// ---------- 房子 ----------
const winImg = (i, lit) => bake(`win${i}${lit}`, 84, 92, g => {
  const G1 = lit ? '#ffd98a' : '#9cc7d6', grid = c => { for (let x = -24; x <= 24; x += 8) line([[x, -30], [x, 22]], 1.8, c, g); for (const y of [-20, -4, 12]) line([[-28, y], [28, y]], 1.8, c, g); };
  if (i === 0) { rr(-26, -28, 52, 48, 2, g); LK(g, '#6a7f8c', 2.6); rr(-23, -25, 22, 42, 1, g); LK(g, G1, 1.6); rr(1, -25, 22, 42, 1, g); LK(g, G1, 1.6); poly([[-32, -34], [32, -34], [32, 24], [-32, 24]], g); LK(g, null, 3); grid('#f2f4ef'); for (const x of [-16, 0, 16]) { el(x, -12, 5, 5, 0, g); g.strokeStyle = '#f2f4ef'; g.lineWidth = 1.8; g.stroke(); } rr(-32, 24, 64, 7, 1, g); LK(g, '#dfe3dc', 2.2); for (const [x, c] of [[-20, '#4fae5c'], [0, '#3f9a5a'], [19, '#5bbf6a']]) { el(x, 14, 9, 8, 0, g); LK(g, c, 1.7); poly([[x - 7, 18], [x + 7, 18], [x + 5, 26], [x - 5, 26]], g); LK(g, '#c8583a', 1.6); } }
  else if (i === 1) { rr(-28, -30, 56, 34, 2, g); LK(g, '#f4f1e6', 2.6); rr(-24, -26, 23, 26, 1, g); LK(g, G1, 1.7); rr(1, -26, 23, 26, 1, g); LK(g, G1, 1.7); line([[-20, -8], [-10, -22]], 2, 'rgba(255,255,255,.8)', g); rr(-24, 12, 40, 25, 3, g); LK(g, '#e4e7df', 2.4); el(-9, 24.5, 9, 9, 0, g); LK(g, '#aab4b6', 1.8); for (let y = 18; y < 34; y += 4.4) line([[6, y], [12, y]], 1.6, '#7f8b90', g); poly([[-34, -36], [34, -36], [39, -26], [-39, -26]], g); LK(g, '#5fae94', 2.3); }
  else if (i === 2) { rr(-34, -34, 68, 62, 2, g); LK(g, '#4a5468', 2.4); rr(-22, -28, 26, 56, 1, g); LK(g, G1, 1.8); rr(6, -28, 20, 30, 1, g); LK(g, G1, 1.8); line([[-34, -20], [34, -20]], 1.4, '#fff', g); for (const [x, c] of [[-26, '#ff8a5c'], [-14, '#fff'], [14, '#ffd23f'], [26, '#7fb8e8']]) { rr(x - 5, -20, 10, 15, 1.5, g); LK(g, c, 1.5); } rr(-38, 8, 76, 28, 2, g); LK(g, '#f1ece0', 2.6); for (let x = -31; x < 36; x += 9) line([[x, 12], [x, 32]], 2.4, '#b9a98f', g); }
  else if (i === 3) { rr(-28, -32, 56, 60, 2, g); LK(g, '#8b2a20', 2.8); g.save(); g.clip(); g.fillStyle = '#5a1512'; g.fillRect(-24, -28, 48, 52); el(0, -4, 26, 24, 0, g); g.fillStyle = 'rgba(255,90,50,.45)'; g.fill(); g.restore(); rr(-20, 6, 40, 10, 1, g); LK(g, '#a8482a', 1.8); for (const x of [-14, 14]) { el(x, -4, 5.6, 8, 0, g); LK(g, '#ff4a34', 1.7); el(x, -5, 2, 4, 0, g); g.fillStyle = '#ffe9a8'; g.fill(); line([[x, 4], [x, 7]], 2, '#ffd23f', g); } rr(-7, -16, 14, 21, 1, g); LK(g, '#ffd23f', 1.6); T(msg('winimg'), 0, -6, 9, { fill: '#c8352a' }, g); poly([[-34, -38], [34, -38], [30, -32], [-30, -32]], g); LK(g, '#c8352a', 2.2); }
  else if (i === 5) { rr(-30, -32, 60, 58, 2, g); LK(g, '#f4f1e6', 2.6); g.save(); rr(-26, -28, 52, 50, 1, g); LK(g, lit ? '#ffe0a0' : '#bfe0e6', 1.8); g.clip(); g.translate(2, 34); folk(g, { ...FOLKS.boss, mood: 'sleepy', half: 1, look: -.6 }); g.restore(); rr(-34, 14, 68, 14, 2, g); LK(g, '#c8583a', 2.2); poly([[-36, -40], [36, -40], [40, -30], [-40, -30]], g); LK(g, '#ffd23f', 2.2); }
  else { rr(-24, -26, 48, 42, 2, g); LK(g, '#f4f1e6', 2.6); g.save(); rr(-20, -22, 40, 34, 1, g); LK(g, lit ? '#ffd98a' : '#cfe0dc', 1.8); g.clip(); el(4, 6, 8, 10, 0, g); g.fillStyle = lit ? '#b0703a' : '#8fa9a6'; g.fill(); el(4, -7, 6, 6, 0, g); g.fill(); g.restore(); line([[0, -22], [0, 12]], 2, INK, g); poly([[-31, -32], [31, -32], [36, -20], [-36, -20]], g); LK(g, '#e3503e', 2.3); for (let x = -24; x < 30; x += 12) { poly([[x, -32], [x + 6, -32], [x + 7, -20], [x, -20]], g); g.fillStyle = '#fff3dc'; g.fill(); } }
}, 2.6);
const PAINT = words('paint');
const SIGNS = [[msg('signs'), '#ffd23f', '#c8352a'], [msg('signs.2'), '#fff', '#2f73b0'], [msg('signs.3'), '#e3362b', '#fff'], [msg('signs.4'), '#ff9fc4', '#7a1f4a'], [msg('signs.5'), '#2f8f5a', '#fff'], [msg('signs.6'), '#fff', '#c8352a'], [msg('signs.7'), '#ff8a3c', '#fff'], [msg('signs.8'), '#3a5fa8', '#ffd23f'], [msg('signs.9'), '#5bbfd0', '#fff'], [msg('signs.10'), '#c8352a', '#ffd23f'], [msg('signs.11'), '#6a4a9a', '#ffd23f'], [msg('signs.12'), '#ffd23f', '#3a221c']];
const vsign = i => bake('vs' + i, 40, 104, g => { const s = SIGNS[i % SIGNS.length], n = [...s[0]]; rr(-16, -48, 32, 96, 4, g); LK(g, s[1], 3); rr(-12, -44, 24, 88, 3, g); g.strokeStyle = s[2]; g.lineWidth = 1.6; g.stroke(); n.forEach((c, k) => T(c, 0, (k - (n.length - 1) / 2) * (n.length > 2 ? 27 : 34), n.length > 2 ? 22 : 25, { fill: s[2] }, g)); }, 2.6);
const hsign = i => bake('hsn' + i, 190, 56, g => { const s = [[msg('hsign'), '#ffd23f', '#c8352a'], [msg('hsign.2'), '#e3362b', '#fff'], [msg('hsign.3'), '#2f73b0', '#fff'], [msg('hsign.4'), '#ff8a3c', '#fff'], [msg('hsign.5'), '#fff', '#c8352a']][i % 5]; rr(-88, -20, 176, 40, 5, g); LK(g, s[1], 3.2); rr(-82, -14.5, 164, 29, 3, g); g.strokeStyle = s[2]; g.lineWidth = 2; g.stroke(); T(s[0], 0, 1, 23, { fill: s[2], max: 150 }, g); }, 2.6);
function houseDraw(p, bot, si, vx0, vx1) {
  const st = STAGES[si], x = p.x, y = p.y, w = p.w, s = p.s, x0 = Math.max(x, vx0 - 10), x1 = Math.min(x + w, vx1 + 10); if (x1 <= x0) return;
  if (p.kind === 'tarp') { const d = p.sq * 16, n = 6; for (const X of [x + 5, x + w - 5]) { line([[X, y], [X, bot]], 7, INK); line([[X, y], [X, bot]], 3.4, '#b9c2c8'); } ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.quadraticCurveTo(x + w / 2, y + 12 + d * 2, x + w + 4, y); ctx.lineTo(x + w + 4, y + 20); for (let i = n * 2; i > 0; i--) { const e = x - 4 + (i - 1) * (w + 8) / (n * 2); ctx.quadraticCurveTo(e + (w + 8) / (n * 4), y + 32 + d, e, y + 20 + d * Math.sin(Math.PI * (i - 1) / (n * 2))); } ctx.closePath(); ink('#fff6e0', 0); ctx.save(); ctx.clip(); ctx.fillStyle = p.c || '#3f8fd0'; for (let i = 0; i < n * 2; i += 2) ctx.fillRect(x - 4 + i * (w + 8) / (n * 2), y - 10, (w + 8) / (n * 2), 90); ctx.restore(); ink(null, 2.8); return; }
  if (p.kind === 'rack') { line([[x, y + 4], [x + w, y + 4]], 11, INK); line([[x, y + 4], [x + w, y + 4]], 6, '#dba24a'); for (const X of [x + 10, x + w - 10]) { line([[X, y + 8], [X, p.to]], 7, INK); line([[X, y + 8], [X, p.to]], 3.4, '#dba24a'); } line([[x + 10, p.to], [x + w - 10, y + 10]], 2.4, INK); return; }
  const wall = st.wall[s % st.wall.length], brick = p.kind === 'brick', tin = p.kind === 'tin'; ctx.fillStyle = brick ? '#b05a42' : wall; ctx.fillRect(x, y, w, bot - y);
  // 磁磚、紅磚
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y, x1 - x0, bot - y); ctx.clip(); ctx.beginPath(); const gy = brick ? 11 : 15; for (let Y = y + 20; Y < bot; Y += gy) { ctx.moveTo(x0, Y); ctx.lineTo(x1, Y); } ctx.strokeStyle = brick ? 'rgba(255,220,190,.3)' : 'rgba(255,255,255,.34)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.fillStyle = 'rgba(40,20,60,.13)'; ctx.fillRect(x + w - 16, y, 16, bot - y); ctx.fillStyle = 'rgba(40,20,60,.2)'; ctx.fillRect(x, y + 10, w, 12);
  const n = Math.max(1, Math.floor((w - 22) / 92)), gap = w / n; for (let i = 0; i < n; i++) { const X = x + gap * (i + .5); if (X < vx0 - 60 || X > vx1 + 60) continue; for (let f = 0; f < 4; f++) { const Y = y + 74 + f * 104; if (Y > bot + 50) break; const q = (s * 7 + i * 5 + f * 3 + (i * f)) % 13; if (q === 5) { ctx.save(); ctx.translate(X, Y); ctx.rotate(-.04); T(PAINT[(s + i) % PAINT.length], 0, -4, 25, { fill: brick || st.lit ? 'rgba(255,240,215,.75)' : 'rgba(200,53,42,.72)' }); ctx.restore(); continue; } const k = q === 3 ? 3 : q === 9 ? 5 : [0, 1, 2, 4, 1, 4, 0, 2][(q + s * 3 + (f > 1 ? 1 : 0)) % 8]; stamp(winImg(k, (st.lit && (s + i * 2 + f) % 3) ? 1 : 0), X, Y); } }
  if (si === 1 || si === 2) if (w > 200) { const X = x + w - 22; if (X < vx1 + 40) stamp(vsign(s), X, y + 84); }
  ctx.restore(); line([[x, y], [x, bot]], 3, INK); line([[x + w, y], [x + w, bot]], 3, INK);
  if (tin) { ctx.save(); ctx.beginPath(); ctx.rect(x0 - 8, y - 4, x1 - x0 + 16, 26); ctx.clip(); poly([[x - 7, y], [x + w + 7, y], [x + w + 3, y + 17], [x - 3, y + 17]]); ink(si === 2 ? '#8a5a4a' : si === 3 ? '#5f7f78' : '#4f9f7e', 0); ctx.beginPath(); for (let X = x + 5 + Math.floor((x0 - x) / 9) * 9; X < x1; X += 9) { ctx.moveTo(X, y + 1); ctx.lineTo(X, y + 16); } ctx.strokeStyle = 'rgba(20,40,40,.4)'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - 6, y + 1, w + 12, 3); ctx.restore(); poly([[x - 7, y], [x + w + 7, y], [x + w + 3, y + 17], [x - 3, y + 17]]); ink(null, 2.8); }
  else if (brick) { ctx.fillStyle = '#6b6472'; ctx.fillRect(x - 7, y, w + 14, 15); ctx.beginPath(); for (let X = x - 7 + Math.max(0, Math.floor((x0 - x) / 14) * 14); X < x1 + 7; X += 14) { ctx.moveTo(X + 14, y + 14); ctx.arc(X + 7, y + 14, 7, 0, Math.PI); } ctx.fillStyle = '#857d8e'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); line([[x - 7, y], [x + w + 7, y]], 3.4, INK); line([[x - 5, y + 4], [x + w + 5, y + 4]], 2.4, '#a79fb0'); }
  else { rr(x - 6, y, w + 12, 13, 3); ink('#e9e0d0', 2.8); ctx.fillStyle = '#fffaf0'; ctx.fillRect(x - 4, y + 1.5, w + 8, 3.6); }
}
// 頂樓後排的雜物：淡色、沒有黑邊，跟會撞到的東西分得開
const DEC = {
  wall: null, tank: ['dtank', 70, 100, (g, c) => { g.fillStyle = c[1]; for (const x of [-22, 18]) g.fillRect(x, 20, 5, 30); g.fillStyle = c[0]; rr(-28, -44, 56, 68, 12, g); g.fill(); g.fillStyle = c[2]; g.fillRect(-20, -40, 9, 60); }], shed: ['dshed', 120, 120, (g, c) => { g.fillStyle = c[0]; g.fillRect(-50, -46, 100, 106); g.fillStyle = c[1]; g.fillRect(-56, -56, 112, 12); g.fillRect(-14, -20, 34, 80); g.fillStyle = c[2]; g.fillRect(-42, -26, 20, 20); }],
  coop: ['dcoop', 110, 120, (g, c) => { g.fillStyle = c[1]; for (const x of [-40, 34]) g.fillRect(x, 20, 6, 40); g.fillStyle = c[0]; g.fillRect(-46, -30, 92, 56); poly([[-54, -30], [0, -56], [54, -30]], g); g.fillStyle = c[1]; g.fill(); g.fillStyle = c[2]; for (const x of [-34, -8, 18]) for (const y of [-20, 2]) g.fillRect(x, y, 16, 16); }], ant: ['dant', 60, 130, (g, c) => { g.strokeStyle = c[1]; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 65); g.lineTo(0, -58); for (const [y, w] of [[-52, 16], [-42, 21], [-32, 26]]) { g.moveTo(-w, y); g.lineTo(w, y); } g.stroke(); }], plant: ['dpl', 90, 70, (g, c) => { for (const x of [-28, 0, 28]) { g.fillStyle = c[3]; for (let i = 0; i < 5; i++) { el(x + Math.cos(i * 1.3) * 9, 2 + Math.sin(i * 1.3) * 10 - 6, 9, 8, 0, g); g.fill(); } g.fillStyle = c[1]; poly([[x - 10, 12], [x + 10, 12], [x + 7, 34], [x - 7, 34]], g); g.fill(); } }],
};
const DC = [['#dcd6cc', '#b9b2ae', '#f4f0e6', '#a9cfa8'], ['#e2cfae', '#c4a888', '#f6ead0', '#b5cb98'], ['#8a5f8a', '#6c4878', '#c98a8a', '#6f7a6e'], ['#737f8a', '#59646f', '#94a0a8', '#64786f']];
const decImg = (k, si) => bake(DEC[k][0] + si, DEC[k][1], DEC[k][2], g => DEC[k][3](g, DC[si]), 2);
function backWall(x, y, w, si) { ctx.fillStyle = DC[si][1]; ctx.fillRect(x + 4, y - 26, w - 8, 27); ctx.fillStyle = DC[si][0]; ctx.fillRect(x + 1, y - 30, w - 2, 6); ctx.fillStyle = DC[si][2]; const n = Math.max(1, Math.round(w / 60)); for (let i = 0; i < n; i++) ctx.fillRect(x + 14 + i * (w - 20) / n, y - 18, (w - 20) / n - 14, 11); }

// ---------- 遠景（可以左右接起來） ----------
const BW = 780;
const farImg = (si, L) => bake(`far${si}${L}`, BW, L === 2 ? 480 : 260, g => {
  const st = STAGES[si]; let sd = 7 + si * 31 + L * 13; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, W2 = BW / 2, wrap = (x, w, f) => { f(x); if (x + w > W2) f(x - BW); };
  if (L === 0) { const m = (c, b, a, q) => { g.beginPath(); g.moveTo(-W2, 130); for (let i = 0; i <= 78; i++) { const u = i / 78 * TAU; g.lineTo(-W2 + i * 10, b - Math.sin(u * 2 + q) * a - Math.sin(u * 5 + q * 2) * a * .4 - Math.abs(Math.sin(u * 3 + q)) * a * .7); } g.lineTo(W2, 130); g.closePath(); g.fillStyle = c; g.fill(); }; m(st.hill[0], 6, 44, 1); m(st.hill[1], 62, 28, 3); if (si === 0) { for (let i = 0; i < 5; i++) { el(-300 + i * 150, 78, 4, 11, 0, g); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); } } }
  if (L === 1) for (const pass of [0, 1]) for (let x = -W2; x < W2 - 20;) { const w = 46 + r() * 56, h = (pass ? 70 : 120) + r() * 90, lit = r(), hr = r(), c = st.city[pass]; const X = x; wrap(X, w, q => { g.fillStyle = c; g.fillRect(q, 130 - h, w + 1, h); g.fillStyle = pass ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.05)'; g.fillRect(q, 130 - h, 5, h); if (hr < .4) { rr(q + w * .3, 130 - h - 18, 18, 14, 4, g); g.fillStyle = c; g.fill(); g.fillRect(q + w * .3 + 2, 130 - h - 6, 2, 6); g.fillRect(q + w * .3 + 13, 130 - h - 6, 2, 6); } else if (hr < .7) { g.fillRect(q + w * .5, 130 - h - 24, 2, 24); g.fillRect(q + w * .5 - 7, 130 - h - 20, 16, 2); g.fillRect(q + w * .5 - 5, 130 - h - 14, 12, 2); } else { poly([[q - 3, 130 - h], [q + w * .5, 130 - h - 16], [q + w + 3, 130 - h]], g); g.fillStyle = st.city[1 - pass]; g.fill(); } for (let Y = 130 - h + 12, k = 0; Y < 126; Y += 16) for (let Q = q + 9; Q < q + w - 10; Q += 14, k++) { const on = st.lit && (k * 7 + (lit * 50 | 0)) % 5 < 2; g.fillStyle = on ? '#ffd98a' : pass ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.2)'; g.fillRect(Q, Y, 7, 8); } }); x += w; }
  if (L === 2) { g.fillStyle = st.alley; g.fillRect(-W2, -180, BW, 440); for (let x = -W2, i = 0; x < W2 - 10; i++) { const w = i === 6 ? W2 - x : 110 + r() * 30, h = r() * 60; g.fillStyle = 'rgba(255,255,255,.07)'; if (i % 2) g.fillRect(x, -180, w, 420); g.clearRect(x, -242, w, 62 + h); g.fillStyle = 'rgba(20,10,40,.25)'; g.fillRect(x, -180 + h, w, 6); for (let y = -140 + h; y < 240; y += 62) for (let q = x + 14; q < x + w - 34; q += 46) { const on = r(); g.fillStyle = st.lit && on < .5 ? '#ffc870' : 'rgba(20,16,50,.28)'; g.fillRect(q, y, 28, 30); g.fillStyle = 'rgba(255,255,255,.14)'; for (let e = 4; e < 28; e += 6) g.fillRect(q + e, y - 2, 1.6, 34); if (on > .8) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(q - 2, y + 34, 24, 14); } } x += w; if (i > 9) break; } }
}, L === 1 ? 2 : 1.5);
function strip(si, L, sx, y, s = 1) { const b = farImg(si, L), w = BW * s; let x = -(((sx % w) + w) % w); while (x > -bleedX) x -= w; for (; x < fullWidth - bleedX; x += w) ctx.drawImage(b.c, x, y, w + 1, b.h * s); }

// ---------- 烏雲媽媽 ----------
// 臉在原點，半徑大約 70；a 生氣程度 0..1；lk 往哪看
function cloudMom(x, y, s, t, a, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 1.3) * .03); const c0 = o.dark || '#4d4570', c1 = '#655c8c', c2 = '#8078a8', w = i => Math.sin(t * 2.2 + i * 1.7) * 2.4;
  const puff = [[-96, 22, 38], [-70, -34, 40], [-26, -70, 42], [30, -70, 42], [74, -34, 40], [98, 20, 36], [62, 52, 38], [0, 62, 42], [-60, 54, 38], [-6, -102, 27], [16, -118, 17]]; // 上面那坨是髮髻
  for (const pass of [0, 1]) for (let i = 0; i < puff.length; i++) { const [px, py, r] = puff[i]; el(px + w(i), py + w(i + 3), r + (pass ? 0 : 4.2)); ctx.fillStyle = pass ? c0 : INK; ctx.fill(); } el(0, 0, 88, 74); ctx.fillStyle = c0; ctx.fill();
  for (const [px, py, r] of [[-74, -44, 20], [-30, -82, 21], [28, -84, 21], [-100, 14, 17], [-10, -108, 11]]) { el(px + w(px), py + w(py), r); ctx.fillStyle = c1; ctx.fill(); }
  // 臉
  el(4, 4, 66, 56); ctx.fillStyle = c2; ctx.fill(); el(-16, -12, 34, 20, -.3); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill(); for (const X of [-36, 46]) { el(X, 22, 12, 7); ctx.fillStyle = 'rgba(255,90,110,.45)'; ctx.fill(); }
  const lx = 5 * (o.lk === undefined ? 1 : o.lk), ly = o.ly || 2; for (const [X, d] of [[-18, -1], [28, 1]]) { el(X, -4, 14, 15 + a * 2); ink('#fff', 3.4); el(X + lx, -4 + ly, 5.6, 6); ctx.fillStyle = INK; ctx.fill(); el(X + lx + 2, -6 + ly, 1.8, 2); ctx.fillStyle = '#fff'; ctx.fill(); line([[X + d * 13, -25 - a * 9], [X - d * 11, -20 + a * 7]], 7.5, INK); }
  const m = o.talk ? Math.abs(Math.sin(t * 13)) : .35 + a * .3; if (a < .3 && !o.talk) { ctx.beginPath(); ctx.moveTo(-8, 28); ctx.quadraticCurveTo(6, 22, 20, 28); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); } else { ctx.beginPath(); ctx.moveTo(-16, 24); ctx.quadraticCurveTo(6, 14, 28, 24); ctx.quadraticCurveTo(26, 32 + m * 26, 6, 32 + m * 26); ctx.quadraticCurveTo(-14, 32 + m * 26, -16, 24); ctx.closePath(); ink('#7a1420', 3.4); ctx.save(); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(-16, 16, 46, 9); el(6, 36 + m * 24, 14, 9); ctx.fillStyle = '#ff6f7f'; ctx.fill(); ctx.restore(); }
  if (a > .55) { ctx.save(); ctx.translate(62, -40); ctx.scale(1.2 + Math.sin(t * 14) * .12, 1.2); for (const q of [0, 1.57, 3.14, 4.71]) { ctx.save(); ctx.rotate(q + .4); ctx.beginPath(); ctx.arc(8, 8, 6, Math.PI, Math.PI * 1.5); ctx.strokeStyle = '#ff4a3a'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); } ctx.restore(); }
  // 伸手指人
  if (o.arm) { ctx.save(); ctx.translate(74, 30); ctx.rotate(o.arm + Math.sin(t * 9) * .05); for (const [f, e] of [[INK, 4], [c0, 0]]) { ctx.fillStyle = f; for (const [q, r] of [[0, 22], [22, 19], [44, 17], [64, 20]]) { el(q, Math.sin(q) * 3, r + e, r + e); ctx.fill(); } } rr(70, -9, 46, 14, 7); ink(c1, 3.4); for (const q of [8, 20]) { rr(66, q - 7, 22, 11, 5); ink(c1, 3); } ctx.restore(); }
  ctx.restore();
}
function bolt(x, y, s, a = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s); poly([[6, 0], [-14, 34], [-3, 34], [-16, 72], [16, 26], [4, 26], [20, 0]]); ink('#ffe03f', 3.4 / s); ctx.restore(); }
// ---------- 冰箱 ----------
const phoneIcon = (x, y, a, s = 1) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s); rr(-13, -21, 26, 42, 5); ink('#3a3f5c', 3); rr(-10, -16, 20, 27, 2); ink('#8fe0a0', 1.6); ctx.translate(-1, -1); ctx.scale(.52, .52); headArt(ctx, { ...FOLKS.mom, mood: 'angry' }); ctx.restore(); };

// ---------- 遊戲規則 ----------
// 世界座標：x 往右、y 往下，屋頂大約在 y=0。主角的腳在 p.x,p.y
let G = null, mode = 'title', paused = false, R = null;
const IN = { hold: false };
const GR = 1520, JV = 640, UMB = 1.05;
const jumpF = n => 1 - Math.min(.17, n * .0042);
const freshP = () => ({ x: 0, y: 0, v: 0, vy: 0, gr: 1, coy: 0, buf: 0, umb: UMB, open: 0, jmp: 0, jf: 1, led: 0, lift: 0, ev: '', step: 0 });

// 純物理：真人跟測試機器人用同一套。p.ev 是這一步發生的事
function press(p) { if (p.led > 0) return 0; if (p.slide > 0) { p.buf = .12; return 0; } if (p.gr || p.coy > 0) { p.vy = -JV * p.jf; p.gr = 0; p.coy = 0; p.jmp = 1; p.buf = 0; return 1; } p.buf = .13; if (p.umb > .04) { p.open = 1; if (p.vy > 60) p.vy = 60; return 2; } return 0; }
function move(p, dt, hold, pls) {
  p.ev = ''; const ox = p.x; p.coy -= dt; p.buf -= dt;
  if (p.led > 0) { p.led -= dt; if (p.led <= 0) { p.y = p.ledY; p.x += 16; p.gr = 1; p.vy = 0; p.umb = UMB; p.ev = 'up'; } return; }
  p.x += p.v * dt;
  if (p.gr) { let on = null; for (const q of pls) if (Math.abs(q.y - p.y) < 1 && p.x + 9 > q.x && p.x - 9 < q.x + q.w) { on = q; break; } if (!on) { p.gr = 0; p.coy = .1; p.vy = 0; p.jmp = 0; } else { p.umb = UMB; p.open = 0; if (p.buf > 0 && !(p.slide > 0)) { press(p); p.ev = 'jump'; } } }
  if (!p.gr) {
    if (!hold) p.open = 0; if (p.open && p.umb > 0) { if (!p.lift) p.umb -= dt; const c = p.lift ? -230 : 66; p.vy += (c - p.vy) * Math.min(1, dt * (p.lift ? 5 : p.vy > c ? 14 : 3)); if (p.umb <= 0) { p.open = 0; p.ev = 'bust'; } }
    else { if (!hold && p.jmp && p.vy < -250) p.vy = -250; p.vy = Math.min(840, p.vy + GR * (p.vy > 0 ? 1.1 : 1) * dt); }
    const oy = p.y; p.y += p.vy * dt;
    if (p.vy >= 0) for (const q of pls) if (oy <= q.y + 3 && p.y >= q.y && p.x + 10 > q.x && p.x - 10 < q.x + q.w) { p.y = q.y; if (q.kind === 'tarp') { p.vy = -(hold ? 720 : 590); p.jmp = 0; p.open = 0; p.umb = UMB; q.sq = 1; p.ev = 'boing'; } else { p.gr = 1; p.fv = p.vy; p.vy = 0; p.open = 0; p.umb = UMB; p.ev = 'land'; if (p.buf > 0 && !(p.slide > 0)) { press(p); p.ev = 'jump'; } } break; }
  }
  if (!p.gr) for (const q of pls) { if (q.thin) continue; const d = p.y - q.y; if (d > 3 && p.x + 11 > q.x && ox + 11 <= q.x + 14 && p.x < q.x + 30) { if (p.vy < -200) p.x = q.x - 12; else if (d <= 22) { p.y = q.y; p.gr = 1; p.vy = 0; p.open = 0; p.umb = UMB; p.ev = 'land'; } else if (d < 84) { p.x = q.x - 12; p.y = q.y + 46; p.vy = 0; p.led = .62; p.ledY = q.y; p.open = 0; p.ev = 'ledge'; } else { p.x = q.x - 12; if (p.vy < 0) p.vy = 0; } } }
}

// ---------- 蓋房子：每一段都是手工設計，隨機接起來 ----------
const B = { x: 0, y: 0, o: 0, r0: 0, top: 0 };
const kx = v => v * G.k;
function roof(w, y = 0, o = {}) { if (!B.set) { B.o = clamp(B.y + rnd(-44, 58), -96, 96) - y; B.set = 1; } const kind = o.kind || pick(G.si === 0 ? ['tile', 'tile', 'tile', 'tin'] : G.si === 1 ? ['tile', 'tin', 'tin'] : G.si === 2 ? ['brick', 'brick', 'tin', 'tile'] : ['tile', 'tin', 'brick']); B.r0 = B.x; B.top = B.o + y; B.y = B.top; const q = { x: B.x, w: kx(w), y: B.top, kind, s: Math.random() * 997 | 0, sq: 0 }; G.pl.push(q); B.x += q.w; if (kind !== 'tarp' && !o.bare) deco(q); return q; }
function deco(q) { const a = G.si === 2 ? ['plant', 'ant', 'tank'] : ['tank', 'shed', 'coop', 'ant', 'plant', 'plant']; q.bw = q.kind === 'tile' || q.kind === 'tin' ? 1 : 0; for (let x = q.x + rnd(60, 130); x < q.x + q.w - 70; x += rnd(150, 300)) { const k = pick(a); G.dec.push({ k, x, y: q.y, s: rnd(.8, 1.05) }); } }
const tarp = (w, y, c) => { const q = roof(w, y, { kind: 'tarp' }); q.c = c || pick(['#3f8fd0', '#e3503e', '#3f9a5a', '#e89a2f']); return q; };
const rack = (x, w, h) => G.pl.push({ x: B.r0 + kx(x), w: kx(w), y: B.top - h, kind: 'rack', thin: 1, to: B.top, s: 0, sq: 0 });
const gapX = w => { B.x += kx(w); };
const ob = (t, x, o = {}) => { const q = { t, x: B.r0 + kx(x), y: B.top, ...o }; G.ob.push(q); return q; };
const rndC = () => Math.random() * CL.length | 0;
const cloth = (x, y, i, o = {}) => {
  if (G.mission && i === undefined && ++G.mSpawn % 4 === 0) {
    i = pick(CL.map((q, j) => q[0] === G.mission.kind ? j : -1).filter(j => j >= 0));
  }
  const c = { x, y, i: i === undefined ? rndC() : i, ph: rnd(TAU), ...o }; G.cl.push(c); return c; };
// 曬衣繩：h 是繩子的高度；wrong 是別人家的
function rope(x, n, h = 78, o = {}) { const x0 = B.r0 + kx(x), sp = 31, id = { n: 0, got: 0, x: x0 - 16, w: (n - 1) * sp + 32, y: B.top - h, b: B.top, bar: o.bar || Math.random() < .4 }; G.rope.push(id); for (let i = 0; i < n; i++) { const wr = o.wrong && o.wrong.includes(i); if (!wr) id.n++; cloth(x0 + i * sp, B.top - h, wr ? LEO : undefined, { rope: id, wr, up: wr && o.hop ? 1 : 0 }); } }
// 被風吹在半空的一串
function arc(x0, x1, h, rise, n, o = {}) { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : .5; cloth(B.r0 + kx(lerp(x0, x1, u)), B.top - h - rise * 4 * u * (1 - u) + (o.drop || 0) * u, undefined, { air: 1 }); } }
function spec(x, h) { if (G.mission) return; const L = [0, 1, 2, 3].map(i => G.si * 4 + i), un = L.filter(i => !SV.spec[SPEC[i].saveKey] && !G.spq.includes(i)); if (G.spq.length >= 3 || (un.length === 0 && Math.random() < .6)) return; const i = un.length ? pick(un) : pick(L); if (G.spq.includes(i)) return; G.spq.push(i); cloth(B.r0 + kx(x), B.top - h, SP0 + i, { air: 1, sp: 1 }); }
const hint = (x, s, ic) => { if (G.tut) G.hints.push({ x: B.r0 + kx(x), s, ic }); };

const SEC = {
  intro() { B.o = 0; B.set = 1; roof(760, 0, { kind: 'tile' }); rope(290, 5, 76); hint(330, msg('sec'), 0); ob('pot', 610); hint(440, msg('sec.2'), 1); },
  intro2() { gapX(80); roof(560, 0); arc(-70, 0, 60, 26, 3); hint(-190, msg('sec.3'), 1); rope(270, 5, 168); hint(110, msg('sec.4'), 2); },
  intro3() { gapX(258); roof(520, 10); arc(-240, -20, 104, 34, 8); hint(-430, msg('sec.5'), 3); rope(200, 5, 76); },
  dad() { gapX(74); roof(520, 0, { kind: 'tile' }); rope(60, 4, 76); ob('dad', 330); if (G.t > 20 && Math.random() < .5) ob('clip', 450, { h: 74 }); },
  // --- 自己家這排 ---
  pots() { gapX(84); roof(800); ob(pick(['pot', 'ac']), 190); rope(250, 4, 166); ob(pick(['pot', 'gas']), 490); arc(440, 560, 96, 36, 4); rope(640, 4, 76); },
  gaps() { gapX(96); roof(330); rope(80, 5, 76); gapX(108); roof(340, -14); arc(-120, 0, 70, 36, 4); ob('pot', 160); gapX(116); roof(340, 10); arc(-120, 0, 70, 30, 4); rope(110, 5, 76); },
  steps() { gapX(80); roof(270); arc(180, 270, 84, 26, 3); roof(270, -46); arc(180, 270, 84, 26, 3); roof(330, -92); rope(90, 6, 76); spec(300, 190); gapX(90); roof(330, 20); arc(-110, 40, 70, 20, 5, { drop: 40 }); ob('ac', 220); },
  float() { gapX(90); roof(320); rope(70, 5, 76); gapX(246); roof(400, 14); arc(-236, -10, 112, 40, 9); if (Math.random() < .5) spec(-110, 214); ob('pot', 230); },
  quilt() { gapX(80); roof(860); ob(pick(['quilt', 'mat']), 210); arc(250, 470, 130, 110, 8); spec(370, 262); ob('tank', 640); rope(710, 3, 76); },
  aunt() { gapX(86); roof(860); rope(80, 5, 76); ob('aunt', 380); rope(330, 5, 176); ob('pot', 630); rope(700, 4, 76); },
  radish() { gapX(90); roof(620); rope(60, 4, 76); ob('radish', 330); arc(270, 400, 78, 36, 4); gapX(128); roof(420); arc(-128, 0, 74, 34, 4); rope(150, 5, 76); },
  rack() { gapX(84); roof(820); rack(150, 170, 66); rack(330, 190, 128); rope(370, 5, 78 + 128); ob(pick(['ac', 'gas']), 300); ob('pot', 480); rope(560, 6, 76); spec(505, 250); },
  tanks() { gapX(88); roof(940, 0, { kind: 'tile' }); ob('tank', 200); arc(140, 270, 104, 34, 4); ob('ant', 460); arc(400, 520, 104, 34, 4); rope(570, 4, 76); ob('gas', 730); arc(690, 780, 90, 20, 3); },
  aunt2() { gapX(92); roof(880); ob('aunt', 230); arc(160, 300, 104, 34, 5); rope(360, 4, 76); ob('aunt', 610); arc(540, 690, 104, 36, 5); },
  // --- 菜市場 ---
  tarps() { gapX(66); tarp(130, 30); arc(90, 220, 150, 70, 6); gapX(110); tarp(130, 10); arc(90, 220, 150, 70, 6); gapX(110); tarp(130, 30); arc(100, 250, 140, 60, 6); spec(170, 236); gapX(120); roof(360, 0); rope(120, 5, 76); },
  sign() { gapX(86); roof(1000); rope(50, 5, 76); ob('sign', 300, { w: kx(170), h: 116, s: Math.random() * 9 | 0 }); rope(310, 4, 74); ob('pot', 590); ob('sign', 730, { w: kx(150), h: 116, s: Math.random() * 9 | 0 }); rope(740, 4, 74); },
  pigeon() { gapX(90); roof(780); ob('pig', 280, { n: 5 }); arc(230, 380, 158, 20, 5); rope(300, 5, 76); ob('pig', 600, { n: 4 }); rope(590, 4, 76); },
  wrong() { gapX(88); roof(760); rope(110, 7, 76, { wrong: [3, 4] }); arc(190, 260, 150, 10, 3); rope(450, 7, 76, { wrong: [2, 3, 4] }); arc(490, 580, 150, 16, 4); },
  dog() { gapX(90); roof(900); rope(80, 4, 76); ob('dog', 640); arc(300, 420, 104, 34, 4); ob('gas', 560); rope(660, 5, 76); },
  balloon() { gapX(100); roof(280); gapX(640); ob('bal', 420, { y: B.top + 2, s: 0 }); ob('bal', 605, { y: B.top - 14, s: 1 }); ob('bal', 790, { y: B.top - 8, s: 2 }); arc(440, 585, 130, 50, 5); arc(625, 770, 146, 50, 5); arc(810, 900, 116, 36, 3); spec(697, 256); roof(440, 0); rope(150, 5, 76); },
  boxer() { gapX(90); roof(560); rope(60, 4, 76); ob('boxer', 330, { h: 96 }); gapX(96); roof(400); gapX(150); roof(420, 10); gapX(150); roof(420, -10); rope(160, 4, 76); },
  low() { gapX(90); roof(430); ob('sign', 170, { w: kx(180), h: 114, s: 3 }); rope(180, 5, 74); gapX(112); roof(600, -6); arc(-116, 0, 70, 34, 4); ob('ac', 240); ob('radish', 420); },
  // --- 夜市 ---
  tai() { gapX(90); roof(1160); ob('tai', 300, { i: 0 }); ob('tai', 500, { i: 1 }); ob('tai', 700, { i: 2 }); arc(330, 470, 148, 50, 5); arc(530, 670, 148, 50, 5); arc(730, 860, 150, 50, 5); spec(600, 262); rope(890, 3, 76); },
  holes() { gapX(84); for (let i = 0; i < 4; i++) { roof([300, 190, 210, 340][i], 0, { kind: 'tin', bare: i > 0 }); if (i < 3) { ob('hole', [300, 190, 210][i], { w: kx([84, 100, 116][i]) }); arc([300, 190, 210][i] - 8, [300, 190, 210][i] + 100, 74, 30, 4); gapX([84, 100, 116][i]); } } rope(130, 5, 76); },
  wires() { gapX(90); roof(1080); ob('wire', 120, { w: kx(260), h: 118 }); rope(150, 6, 74); ob('tai', 520, { i: 1 }); ob('wire', 760, { w: kx(200), h: 118 }); ob('radish', 860); rope(640, 3, 76); rope(930, 3, 76); },
  smoke() { gapX(90); roof(320); rope(80, 5, 76); gapX(335); ob('smoke', 355, { w: kx(120) }); ob('smoke', 515, { w: kx(120) }); arc(350, 450, 128, 0, 4, { drop: -70 }); arc(480, 650, 186, 46, 7); spec(580, 276); roof(500, 0); ob('pot', 290); rope(350, 3, 76); },
  sheets() { gapX(90); roof(880); ob('sheet', 520, { h: 112 }); rope(130, 5, 76); ob('pot', 330); ob('sheet', 940, { h: 100 }); ob('gas', 610); rope(680, 5, 76); },
  gossip() { gapX(92); roof(940); ob('aunt', 230); rope(180, 4, 176); ob('dog', 760); ob('aunt', 560, { i: 1 }); arc(500, 640, 104, 36, 5); rope(720, 5, 76); },
  zig() { gapX(96); roof(240, 0); arc(200, 330, 80, 40, 4); gapX(114); roof(230, -24); arc(190, 320, 80, 40, 4); gapX(112); roof(300, 0); ob('pot', 120); gapX(116); roof(360, -20); arc(-120, 0, 76, 40, 4); rope(130, 5, 76); },
  // --- 颱風 ---
  debris() { gapX(96); roof(980); ob('fly', 620, { k: 'chair', h: 0 }); ob('fly', 960, { k: 'sheet', h: 92 }); ob('fly', 1240, { k: 'basin', h: 0 }); rope(120, 5, 76); rope(420, 5, 166); rope(740, 5, 76); },
  storm() { gapX(104); roof(500); ob('pot', 210); rope(270, 4, 76); gapX(236); roof(620, 10); arc(-230, -10, 112, 40, 8); ob('fly', 640, { k: 'sheet', h: 92 }); ob('tai', 340, { i: 2 }); },
};
const POOL = [['pots', 'gaps', 'steps', 'float', 'quilt', 'aunt', 'radish', 'rack', 'tanks'], ['tarps', 'sign', 'pigeon', 'wrong', 'dog', 'balloon', 'boxer', 'low', 'quilt', 'aunt', 'float', 'tanks'], ['tai', 'holes', 'wires', 'smoke', 'sheets', 'gossip', 'zig', 'wrong', 'pigeon', 'low', 'boxer', 'radish'], ['debris', 'storm', 'zig', 'holes', 'sheets', 'gossip', 'balloon', 'tarps', 'low', 'wires', 'smoke', 'pigeon', 'dog', 'boxer', 'tai', 'wrong', 'float']];
function addSec(n) { B.set = 0; SEC[n](); G.secs.push([n, B.x]); }
function endSec() { // 最後衝刺：大棉被，然後是媽媽
  B.set = 0; gapX(80); B.set = 0; const q = roof(2000, 0, { kind: 'tile' }); q.home = 1; rope(60, 5, 76); G.goal = { q: B.r0 + kx(330), door: B.r0 + kx(1850), y: B.top }; G.genDone = 1; G.dec = G.dec.filter(d => d.x < B.r0 + kx(1650)); gapX(60); B.set = 0; roof(900, 40);
}
function gen() {
  while (!G.genDone && B.x < G.p.x + 1900) {
    if (!G.st.loop && B.x > G.len) { endSec(); break; }
    if (G.intro.length) { addSec(G.intro.shift()); continue; }
    G.sinceDad++; if (G.sinceDad >= (G.st.loop ? 6 : 5)) { G.sinceDad = 0; addSec('dad'); continue; }
    if (!G.bag.length) { G.bag = shuffle(POOL[G.si].slice()); if (G.bag[G.bag.length - 1] === G.lastS) G.bag.reverse(); } G.lastS = G.bag.pop(); addSec(G.lastS);
  }
}
function newRun(si, mission = null) {
  const base = STAGES[si], st = mission ? { ...base, ...mission, n: missionName(mission), loop: 0 } : base;
  G = { si, st, mission, mSpawn: 0, bankTarget: 0, t: 0, V: st.V, k: 1 + (st.V / 226 - 1) * .62, len: st.V * st.T, pl: [], ob: [], cl: [], rope: [], dec: [], hints: [], secs: [], fly: [], off: [], bag: [], spq: [], got: [], intro: [], sinceDad: 0, p: freshP(), W: 0, tw: [], bank: 0, bankW: 0, n: 0, combo: 0, maxT: 0, rows: 0, phase: 'run', pt: 0, inv: 0, stun: 0, boost: 0, slide: 0, face: 0, wet: 0, sw: 0, swv: 0, clip: 0, box: 0, hero: null, mom: null, ring: null, ringT: st.call * .8, calm: 0, rage: 0, talk: null, owner: null, gust: null, gustT: 14, hint: null, cam: { x: 0, y: 0 }, tai: 0, aunts: 0, falls: 0, wrong: 0, slips: 0, miss: 0, calls: 0, birds: 0, hits: 0, umbT: 0, lost: 0, wetN: 0, dash: 0, tut: !mission && si === 0 && SV.wins === 0 ? 1 : 0, talkI: Math.random() * 4 | 0, mash: 0, rainT: 0, zap: 6 };
  B.x = -500; B.y = 0; B.set = 1; B.o = 0; roof(500 / G.k + 260, 0, { kind: 'tile' }); if (si === 0) G.intro = ['intro', 'intro2', G.tut ? 'intro3' : 'float']; else if (si === 3) G.intro = ['pots', 'debris'];
  if (si === 1) G.intro = ['pots', 'tarps', 'wrong']; if (si === 2) G.intro = ['gaps', 'tai', 'wires'];
  G.p.v = G.V; G.W = -st.L; if (!mission) SV.runs++; mode = 'play'; paused = false; IN.hold = false; FX.p = []; FX.f = []; gen(); momSay('open', 2.6); G.hero = null;
}

// ---------- 反應 ----------
const bankT = () => G.bank + G.tw.filter(c => !c.w).length + G.fly.length;
const isTarget = c => !c.w && CO[c.i].k === G.mission.kind;
const targetDry = () => G.bankTarget + G.tw.filter(isTarget).length + G.fly.filter(isTarget).length;
const lead = () => G.p.x - G.W;
function heroSay(k, t = 1.3) { G.hero = { s: Array.isArray(SAY[k]) ? pick(SAY[k]) : k, t, k: 0 }; }
function momSay(k, t = 2.4) { const a = SAY[k]; let s = pick(a); if (s === (G.lastM || '')) s = pick(a); G.lastM = s; G.mom = { s, t, T: t }; }
function say(o, k, t = 1.5) { o.say = pick(SAY[k]); o.sayT = t; }
function lose(n, x = G.p.x, y = G.p.y - 90) { if (G.clip > 0 && n > 1) { G.clip--; pop(SAY.clip[0], G.p.x, y - 30, '#ff9fc4', 17); sfx('clipd'); return; } for (let i = 0; i < n && G.tw.length; i++) { const c = G.tw.pop(); G.lost++; if (c.w) G.wetN--; G.off.push({ i: c.i, x: G.p.x - 17 + rnd(-8, 8), y: G.p.y - 50 - towerH(G.tw.length), vx: rnd(-260, 40) + G.p.v * .5, vy: rnd(-380, -150), a: rnd(TAU), w: rnd(-8, 8), t: 0 }); } }
function hit(o, sk, n = 2, snd = 'pot') { const p = G.p; if (G.inv > 0) return false; G.hits++; G.stun = .55; G.inv = 1.25; G.combo = 0; G.boost = 0; lose(n + Math.floor(G.tw.length * .13)); sfx(snd); sfx('bonk'); shake(10); stopFor(.07); buzz(40); G.swv -= 9; if (sk) heroSay(sk); spark(p.x + 10, p.y - 24, 12, ['#fff', '#ffd23f', '#e2714e'], { v: 230 }); pop(pick(words('hit')), p.x + 14, p.y - 96, '#ffd23f', 24); return true; }
function collect(c) {
  const p = G.p; c.got = 1;
  if (c.wr) { G.wrong++; G.combo = 0; sfx('no'); shake(5); pop(msg('collect'), c.x, c.y - 10, '#ff5b6e', 20); heroSay('oops'); G.owner = { t: 0, say: pick(SAY.wrong), sayT: 1.7, sh: 0, g: p.gr ? p.y : B.y, seed: G.wrong }; G.owner.g = groundAt(p.x) ?? p.y; sfx('aunt', 1.2); return; }
  G.combo++; G.n++; sfx('cloth', Math.min(23, (G.combo - 1) % 24)); G.fly.push({ i: c.i, x: c.x, y: c.y + 14, t: 0 }); spark(c.x, c.y + 14, 3, [CO[c.i].c, '#fff'], { v: 90, r: 3, T: .35 }); G.swv += .35;
  if (c.sp) { const s = SPEC[c.i - SP0], nw = !SV.spec[s.saveKey]; if (nw) { SV.spec[s.saveKey] = 1; SV.save(); } G.got.push({ n: s.n, nw }); sfx('spec'); flash(.35, '#fff6c0'); stopFor(.09); spark(c.x, c.y + 14, 22, ['#ffd23f', '#fff', '#ff9fc4'], { k: 'star', v: 260, r: 7 }); G.card = { i: c.i, t: 2.3, nw }; }
  if (c.rope) { c.rope.got++; if (c.rope.got === c.rope.n) { G.rows++; G.boost = 1; sfx('row'); pop(pick(SAY.row), p.x + 20, p.y - 118, '#ffe27a', 27); spark(p.x, p.y - 60, 14, ['#ffd23f', '#fff', '#8fe0ff'], { k: 'star', v: 240 }); shake(3); } }
  if (G.combo > 9 && G.combo % 10 === 0) pop(msg('collect.format', { combo: G.combo }), p.x + 10, p.y - 144, '#8fe8ff', 22);
}
const groundAt = x => { let y = null; for (const q of G.pl) if (!q.thin && x > q.x - 4 && x < q.x + q.w + 4) y = q.y; return y; };
function fallNow(hole) { const p = G.p; G.phase = 'fall'; G.pt = 0; G.falls++; G.hits++; G.combo = 0; G.boost = 0; lose(3 + Math.floor(G.tw.length * .22)); sfx('fall'); buzz(70); G.fallS = pick(SAY[hole ? 'hole' : 'fall']); G.fx = p.x; IN.hold = false; }
function respawn() {
  const p = G.p; let q = G.pl.find(q => !q.thin && q.kind !== 'tarp' && q.x + q.w > p.x + 200 && q.w > 170) || G.pl.find(q => !q.thin && q.x > p.x); if (!q) q = { x: p.x, y: B.y, w: 400 }; const nx = Math.max(p.x, q.x + 34); G.W = nx - Math.max(-20, lead() - G.st.fall); for (const o of G.ob) if (o.x > nx - 60 && o.x < nx + G.V * 1.15 && !['dad', 'clip', 'boxer', 'bal', 'smoke', 'sign', 'wire', 'hole'].includes(o.t)) o.off = 1;
  Object.assign(p, freshP(), { x: nx, y: q.y - 210, vy: 60, gr: 0, jf: p.jf, v: G.V, umb: .8, open: 1 }); G.inv = 1.9; G.phase = 'run'; G.auto = .7; sfx('boing', 1.2); G.stun = 0; G.slide = 0; p.slide = 0; heroSay(G.fallS, 1.7);
}
function phone(ok) { if (!G.ring) return; G.ring = null; G.ringT = G.st.call * rnd(.85, 1.2); if (ok) { G.calls++; G.calm = 3; G.W -= 46; sfx('pick'); setTalk('ok'); G.phoneT = 1; momSay(near() > .65 ? 'near' : near() > .35 ? 'mid' : 'calm'); sfx('mom'); pop(msg('phone'), G.p.x, G.p.y - 130, '#8fe8ff', 18); } else { G.miss++; G.rage = 2.8; momSay('miss', 2.6); sfx('thunder'); shake(9); flash(.5, '#dfe6ff'); sfx('mom', 1.3); } }
const setTalk = k => heroSay(k, 1.2);
const near = () => clamp(1 - lead() / G.st.L, 0, 1);

// ---------- 每一步 ----------
function tapDown() { // 按下去
  if (!G || mode !== 'play' || paused) return; IN.hold = true; const p = G.p;
  if (G.talk) { G.talk.got++; G.talk.sh = 1; sfx('mash', G.talk.got); spark(p.x + 20, p.y - 60, 3, ['#fff', '#ffd23f'], { v: 160 }); return; }
  if (G.phase === 'dash') { G.mash = Math.min(1.15, G.mash + .165); sfx('mash', 2 + G.mash * 6); spark(p.x - 10, p.y - 4, 3, ['#fff', '#d8c9b8'], { v: 130, a: Math.PI }); return; }
  if (G.phase !== 'run') return; if (G.box > 0) { p.vy = -190; sfx('umb'); return; } const r = press(p); if (r === 1) { sfx('jump'); spark(p.x - 4, p.y, 5, ['#fff', '#e8dcc8'], { v: 90, up: 10, r: 4, T: .3 }); G.swv += 2.6; } else if (r === 2) sfx('umb');
}
function tapUp() { IN.hold = false; }
function step(dt) {
  const p = G.p, st = G.st; G.t += dt; G.pt += dt; gen(); G.inv -= dt; G.stun -= dt; G.boost -= dt; G.face -= dt; G.calm -= dt; G.rage -= dt; if (G.phoneT > 0) G.phoneT -= dt; if (G.auto > 0) G.auto -= dt;
  if (G.hero && (G.hero.t -= dt, G.hero.k += dt * 5, G.hero.t <= 0)) G.hero = null; if (G.mom && (G.mom.t -= dt) <= 0) G.mom = null; if (G.card && (G.card.t -= dt) <= 0) G.card = null; if (G.hint && (G.hint.t -= dt) <= 0) G.hint = null;
  for (const h of G.hints) if (!h.on && p.x > h.x) { h.on = 1; G.hint = { s: h.s, ic: h.ic, t: 2.3, T: 2.3 }; }
  if (st.loop) { G.V = Math.min(390, st.V + G.t * .52); G.k = 1 + (G.V / 226 - 1) * .62; } else { G.V = st.V * (1 + (st.up || 0) * clamp(p.x / G.len, 0, 1)); G.k = 1 + (G.V / 226 - 1) * .62; } p.jf = jumpF(G.tw.length);
  // 雨
  const ld = lead(); let wv = G.V * (st.c + (st.loop ? Math.min(.16, G.t * .001) : (st.cu || 0) * clamp(p.x / G.len, 0, 1))) * (G.rage > 0 ? 1.28 : 1) * (G.calm > 0 ? .8 : 1); if (G.talk) wv *= .8; if (G.phase === 'fall' || G.phase === 'home' || G.phase === 'dead') wv = 0; G.W += wv * dt; if (lead() > st.L) G.W = p.x - st.L; if (G.phase !== 'dead' && lead() < -80) G.W = p.x + 80;
  const inR = lead() < 0 && G.phase !== 'home' && G.phase !== 'dead'; G.inRain = inR; if (inR) { G.wet += dt / st.soak; G.rainT += dt; if (G.rainT > .26) { G.rainT = 0; for (let i = G.tw.length - 1; i >= 0; i--) if (!G.tw[i].w) { G.tw[i].w = 1; G.wetN++; break; } } if (!G.wetS) { G.wetS = 1; heroSay('wet', 1.6); sfx('thunder'); flash(.4, '#cfe0ff'); shake(8); } if (G.wet >= 1 && G.phase !== 'fall') return die(); } else { G.wet = Math.max(0, G.wet - dt * .07); if (lead() > 60) G.wetS = 0; }
  G.zap -= dt * (.3 + near() * 1.4); if (G.zap < 0) { G.zap = rnd(4, 8); flash(.22 + near() * .3, '#e6ecff'); sfx('thunder'); G.bolt = { t: .3, x: rnd(-30, 60) }; } if (G.bolt && (G.bolt.t -= dt) <= 0) G.bolt = null;
  // 電話
  if (G.phase === 'run' && !G.talk) { if (G.ring) { G.ring.t -= dt; G.ring.s -= dt; if (G.ring.s <= 0) { G.ring.s = .9; sfx('ring'); } if (G.ring.t <= 0) phone(false); } else if ((G.ringT -= dt) <= 0) { if (!G.genDone) G.ring = { t: 4.4, s: 0 }; else G.ringT = 99; } }
  if (!G.mom && !G.ring && Math.random() < dt * .1) { momSay(near() > .65 ? 'near' : near() > .35 ? 'mid' : 'calm'); sfx('mom'); }
  // 風
  G.wind = 0; if ((st.loop || st.wind) && G.phase === 'run') { if (G.gust) { G.gust.t += dt; const q = G.gust.t; if (q > 1.1) { G.wind = Math.min(1, (q - 1.1) * 4) * (q > 3.4 ? 0 : 1); if (Math.random() < dt * 1.5 && G.tw.length > 4) lose(1); } if (q > 3.5) { G.gust = null; G.gustT = rnd(8, 13) - Math.min(4, G.t * .03); } } else if ((G.gustT -= dt) <= 0) { G.gust = { t: 0 }; sfx('wind'); pop(pick(SAY.wind), p.x + 40, p.y - 150, '#bfefff', 26); } }
  // 主角
  if (G.phase === 'fall') { if (p.y < 640) { p.vy = Math.min(900, p.vy + GR * dt); p.y += p.vy * dt; p.x += 30 * dt; } if (G.pt > .95) respawn(); }
  else if (G.phase === 'dead') { p.vy += 0; if (G.pt > 1.5) return finish(false); }
  else if (G.phase === 'home') { p.v = 0; if (G.pt > 1.9) return finish(true); }
  else if (G.talk) { const a = G.talk; a.t += dt; a.sh = Math.max(0, a.sh - dt * 6); if (a.t % .7 < dt) sfx('aunt', 1); if (a.got >= a.need || a.t > a.max) { G.talk = null; G.inv = 1.3; G.stun = 0; a.o.done = 1; say(a.o, 'auntb', 1.6); heroSay('bye', 1.5); sfx('whoosh'); G.boost = .7; p.v = G.V; } }
  else run(dt);
  things(dt); G.swv += (-G.sw * 34 - G.swv * 3.4) * dt; if (p.gr && p.v > 60 && G.phase === 'run') G.swv += Math.sin(p.step * 2) * dt * 5; G.sw = clamp(G.sw + G.swv * dt, -3.4, 3.4);
  for (const f of G.fly) { f.t += dt / .24; if (f.t >= 1) { G.tw.push({ i: f.i, w: 0, t: .5 }); G.maxT = Math.max(G.maxT, G.tw.length); if (G.tw.length === 26 || G.tw.length === 40) heroSay('tower'); } } G.fly = G.fly.filter(f => f.t < 1); for (const c of G.tw) if (c.t > 0) c.t -= dt * 4;
  for (const c of G.off) { c.t += dt; c.vy += 620 * dt; c.vx *= 1 - dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.w * dt; } G.off = G.off.filter(c => c.t < 1.8);
  const cut = p.x - 1100; if (G.pl[0] && G.pl[0].x + G.pl[0].w < cut) G.pl.shift(); if (G.cl.length && Math.random() < .1) G.cl = G.cl.filter(c => !c.got && c.x > p.x - 420); if (Math.random() < .05) { G.ob = G.ob.filter(o => !o.gone && o.x > p.x - 700); G.rope = G.rope.filter(r => r.x + r.w > p.x - 700); G.dec = G.dec.filter(r => r.x > p.x - 700); }
}
function run(dt) {
  const p = G.p, st = G.st; let v = G.V; if (G.stun > 0) v *= .34; else if (G.slide > 0) v *= 1.36; else if (G.boost > 0) v *= 1.13; if (G.inRain) v *= 1.13; if (G.wind) v *= p.open ? .5 : .87;
  if (G.phase === 'dash') { G.mash = Math.max(0, G.mash - dt * .84); v = G.V * (.5 + G.mash * .72); }
  p.v += (v - p.v) * Math.min(1, dt * (G.stun > 0 ? 18 : 6)); if (G.slide > 0) { G.slide -= dt; p.slide = G.slide; if (Math.random() < dt * 40) spark(p.x - 12, p.y - 2, 1, ['#fff3c9', '#f3d98a'], { v: 120, a: -2.4, r: 4 }); }
  p.lift = 0; for (const o of G.ob) if (o.t === 'smoke' && p.x > o.x && p.x < o.x + o.w && p.y > o.y - 330) p.lift = 1; if (p.lift && p.open && Math.random() < dt * 14) spark(p.x, p.y - 20, 1, ['#fff', '#ffe9c0'], { v: 60, g: -200, r: 6 });
  if (G.box > 0) { G.box -= dt; const tgt = (groundAt(p.x + 30) ?? B.y) - 150; p.vy += (clamp((tgt - p.y) * 2.4, -200, 120) - p.vy) * Math.min(1, dt * 3.4); p.x += p.v * dt; p.y += p.vy * dt; p.gr = 0; p.umb = UMB; p.jmp = 0; if (G.box <= 0) { p.open = IN.hold ? 1 : 0; pop(msg('run'), p.x, p.y - 150, '#fff', 18); } }
  else { const w = move(p, dt, IN.hold || G.auto > 0, G.pl); if (p.open) G.umbT += dt; if (p.ev === 'land') { sfx('land', Math.min(1.6, (p.fv || 0) / 420)); G.swv -= clamp((p.fv || 0) / 150, 0, 4.4); if (p.fv > 260) spark(p.x, p.y, 7, ['#fff', '#e8dcc8'], { v: 130, up: 20, r: 5, T: .35 }); } else if (p.ev === 'jump') { sfx('jump'); G.swv += 2; } else if (p.ev === 'boing') { sfx('boing'); G.swv -= 5; pop(msg('run.2'), p.x, p.y - 20, '#fff', 20); spark(p.x, p.y, 8, ['#fff', '#8fd3f0'], { v: 180 }); } else if (p.ev === 'bust') { sfx('bust'); pop(pick(SAY.bust), p.x + 30, p.y - 110, '#ff9fc4', 22); G.bust = .6; } else if (p.ev === 'ledge') { G.combo = 0; G.hits++; sfx('bonk'); shake(7); heroSay('ledge', 1); } else if (p.ev === 'up') { sfx('jump'); G.stun = 0; } }
  if (G.bust > 0) G.bust -= dt; if (p.gr) { const o = p.step; p.step += p.v * dt * .052; if (Math.floor(o * 2 / Math.PI) !== Math.floor(p.step * 2 / Math.PI)) { sfx('flip'); if (Math.random() < .5) spark(p.x - 8, p.y, 1, ['#fff'], { v: 50, r: 3, T: .25 }); } }
  if (p.y > (B.lowY || 0) + 330) { const h = G.ob.find(o => o.t === 'hole' && p.x > o.x - 20 && p.x < o.x + o.w + 30); if (G.phase === 'run') fallNow(!!h); }
  // 收衣服
  const top = p.y - Math.max(74, 52 + towerH(G.tw.length)), big = G.box > 0 ? 120 : 0; for (const c of G.cl) if (!c.got && Math.abs(c.x - p.x) < 24 + big + (c.sp ? 8 : 0)) { const cy = c.y + 18; if (cy > top - 20 - big && cy < p.y + 14 + big && !(c.wr && (big || cy < p.y - 72 || p.y < c.y + 30))) collect(c); }
  // 終點
  if (G.goal) { if (G.phase === 'run' && p.x > G.goal.q) { G.phase = 'dash'; G.pt = 0; G.mash = .7; G.ring = null; G.slide = 0; G.W = p.x - Math.min(lead(), 300); sfx('boxer'); sfx('thunder'); shake(12); flash(.5, '#fff'); stopFor(.12); heroSay('bigq', 1.4); G.n++; G.bank++; momSay('near', 3); } if (p.x > G.goal.door - 44) { G.phase = 'home'; G.pt = 0; p.v = 0; sfx('win'); shake(6); spark(p.x, p.y - 70, 26, ['#ffd23f', '#fff', '#ff9fc4', '#8fe0ff'], { k: 'star', v: 300, r: 7 }); } }
}
const NEEDJ = { pot: [15, 36], ac: [25, 38], tank: [25, 60], ant: [10, 62], gas: [13, 40] };
function boxHit(o, w, h, p) { return p.x + 11 > o.x - w && p.x - 11 < o.x + w && p.y > o.y - h && p.y - 64 < o.y; }
function things(dt) {
  const p = G.p, act = (G.phase === 'run') && !G.talk && G.box <= 0; for (const q of G.pl) if (q.sq > 0) q.sq = Math.max(0, q.sq - dt * 3.4);
  for (const o of G.ob) {
    if (o.gone) continue; if (o.sayT > 0) o.sayT -= dt; if (o.sq > 0) o.sq -= dt * 3; const d = o.x - p.x; if (d > 1100) continue; if (o.broke !== undefined) o.broke += dt;
    if (NEEDJ[o.t]) { const [w, h] = NEEDJ[o.t]; if (act && !o.off && !o.broke && boxHit(o, w, h - 5, p) && G.inv <= 0) { if (hit(o, o.t, 2, o.t === 'pot' ? 'pot' : 'clang')) { o.broke = .001; o.off = 1; } } }
    else if (o.t === 'aunt') { if (!o.off && !o.done && d < 300 && !o.hi) { o.hi = 1; o.say = pick(words('things')); o.sayT = 1.3; sfx('aunt', 1.1); } if (act && !o.off && !o.done && G.inv <= 0 && boxHit(o, 19, 58, p)) { const n = G.aunts++; const q = SAY.aunt[(G.talkI + n) % SAY.aunt.length]; G.talk = { o, q, got: 0, need: Math.min(15, 8 + n * 2 + G.si), t: 0, max: 3.6, sh: 0 }; G.combo = 0; p.v = 0; IN.hold = false; sfx('aunt'); sfx('bonk'); shake(6); buzz(50); G.stun = 0; p.vy = 0; const gy = o.y; p.y = gy; p.gr = 1; } }
    else if (o.t === 'tai') { o.b = Math.max(0, (o.b || 0) - dt * 3); if (act && !o.off && p.vy > 0 && Math.abs(d) < 34 && p.y > o.y - 86 && p.y < o.y - 40) { p.y = o.y - 74; p.vy = IN.hold ? -700 : -600; p.jmp = 0; p.open = 0; p.umb = UMB; o.b = 1; G.tai++; say(o, 'tai'); sfx('boing', 1.3); sfx('uncle'); spark(p.x, p.y, 10, ['#ffd23f', '#fff'], { k: 'star' }); pop(G.tai === 1 ? msg('things.2') : msg('things.format', { tai: G.tai }), p.x + 20, p.y - 40, '#ffd23f', 20); shake(4); G.swv -= 4; } else if (act && !o.off && G.inv <= 0 && p.gr && Math.abs(d) < 26) { say(o, 'push'); o.b = 1; hit(o, null, 1, 'whoosh'); p.vy = -430; p.gr = 0; p.jmp = 0; G.stun = .4; o.off = 1; sfx('uncle'); } }
    else if (o.t === 'radish') { if (act && !o.broke && p.gr && Math.abs(d) < 46 && G.slide <= 0) { o.broke = .001; G.slide = .62; p.slide = .62; G.slips++; sfx('slide'); say(o, 'radish', 1.6); pop(msg('things.3'), p.x, p.y - 100, '#fff3c9', 26); spark(o.x, o.y - 6, 16, ['#fff3c9', '#f3d98a', '#fff'], { v: 260, up: 130, r: 6 }); G.swv -= 5; lose(1); } }
    else if (o.t === 'mat' || o.t === 'quilt') { if (act && p.vy >= 0 && Math.abs(d) < 44 && p.y > o.y - (o.t === 'quilt' ? 66 : 24) && !(o.cd > G.t)) { o.cd = G.t + .5; o.sq = 1; p.y = o.y - (o.t === 'quilt' ? 66 : 20); p.vy = IN.hold ? -880 : -790; p.gr = 0; p.jmp = 0; p.open = 0; p.umb = UMB; p.buf = 0; sfx('boing', .8); shake(5); pop(msg('things.4'), o.x, o.y - 80, '#fff', 26); spark(o.x, o.y - 50, 14, ['#fff', '#ffd9e6', '#ff9fc4'], { v: 260 }); G.swv -= 6; } }
    else if (o.t === 'bal') { const by = o.y + Math.sin(G.t * 2 + o.s) * 5; o.by = by; if (act && p.vy > -60 && Math.abs(d) < 44 && p.y > by - 42 && p.y < by + 38 && !(o.cd > G.t)) { o.cd = G.t + .35; o.sq = 1; p.y = by - 30; p.vy = IN.hold ? -660 : -600; p.jmp = 0; p.open = 0; p.umb = UMB; sfx('boing', 1.5); spark(o.x, by - 20, 8, ['#fff', '#ffd23f'], { v: 170 }); G.swv -= 3; } }
    else if (o.t === 'sign' || o.t === 'wire') { const by = o.y - o.h; if (G.phase === 'run' && G.box <= 0 && p.x + 8 > o.x && p.x - 26 < o.x + o.w) { const hy = p.y - 70; if (p.x < o.x + o.w && hy < by && p.y > by - 30 && p.vy < 0) { p.vy = 60; o.sh = 1; sfx('clang'); pop(msg('things.5'), p.x + 6, by, '#fff', 20); shake(4); lose(1); } const room = Math.max(0, p.y - 50 - by), keep = Math.max(3, room < 0 ? 0 : Math.floor(room / TH)); if (G.tw.length > keep + 1 && p.y > by + 40) { if (!o.cut) { o.cut = 1; o.sh = 1; sfx(o.t === 'sign' ? 'clang' : 'bust'); pop(o.t === 'sign' ? pick(SAY.sign) : msg('things.6'), p.x, by + 4, '#ffd23f', 22); G.combo = 0; } if ((o.cutN || 0) < 8 && Math.random() < dt * 38) { o.cutN = (o.cutN || 0) + 1; const c = G.clip; G.clip = 0; lose(1); G.clip = c; } } } if (o.sh > 0) o.sh -= dt * 2; }
    else if (o.t === 'pig') { if (!o.fly && d < 230 && d > -60) { o.fly = .0001; sfx('flap'); o.say = pick(SAY.pig); o.sayT = .9; o.px = []; for (let i = 0; i < o.n; i++) o.px.push({ x: o.x + (i - o.n / 2) * 25, y: o.y - 14, vx: rnd(-50, 40), vy: -rnd(150, 230), d: i * .05 }); } if (o.fly) { o.fly += dt; for (const b of o.px) { if (o.fly < b.d) continue; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 70 * dt; if (act && !o.hitd && G.inv <= 0 && !p.gr && Math.abs(b.x - p.x) < 22 && b.y > p.y - 74 && b.y < p.y + 4) { o.hitd = 1; G.birds++; G.inv = .6; lose(2); p.vy = Math.max(p.vy, 120); p.open = 0; sfx('coo'); pop(msg('things.7'), b.x, b.y - 10, '#fff', 26); spark(b.x, b.y, 14, ['#c5cbd8', '#fff', '#9fa9bd'], { k: 'paper', v: 200, g: 160, T: 1 }); shake(6); G.combo = 0; } } if (o.fly > 3) o.gone = 1; } }
    else if (o.t === 'dog') { if (d < 520 && !o.wake) { o.wake = 1; sfx('dog'); say(o, 'dog', 1); } if (o.wake && G.phase !== 'fall' && !G.talk) o.x -= (o.done ? -G.V * 1.2 : 86) * dt; if (act && !o.off && !o.done && G.inv <= 0 && boxHit(o, 22, 30, p)) { hit(o, null, 2, 'dog'); o.done = 1; o.sock = 1; o.say = msg('things.8'); o.sayT = 1.4; o.dy = 0; } if (o.wake) { const g = groundAt(o.x); if (g !== null && Math.abs(g - o.y) < 10) o.y = g; else if (!o.done) o.x += 86 * dt; else o.gone = 1; } }
    else if (o.t === 'sheet') { if (d < 620) { o.x -= 90 * dt; o.wy = Math.sin(G.t * 2.6 + o.y) * 9; if (act && !o.done && Math.abs(o.x - p.x) < 24 && p.y - 60 < o.y - o.h + 34 + o.wy && p.y > o.y - o.h - 6 + o.wy) { o.done = 1; o.gone = 1; faceOn(); } } }
    else if (o.t === 'fly') { if (d < 760) { o.x -= (o.h ? 150 : 128) * dt; o.a = (o.a || 0) - dt * (o.h ? 5 : 7); const by = o.y - o.h; if (act && !o.done && Math.abs(o.x - p.x) < 25 && p.y > by - (o.h ? 4 : 30) && p.y - 66 < by + (o.h ? 6 : 0)) { if (hit(o, null, 2, 'clang')) { o.done = 1; o.vy = -300; } } if (o.done) { o.vy += 900 * dt; o.y += o.vy * dt; } } }
    else if (o.t === 'dad') { if (d < 330 && !o.hi) { o.hi = 1; say(o, 'dad', 1.6); } if (!o.done && d < 10 && G.phase === 'run') { o.done = 1; const n = G.tw.length; if (n) { const dry = G.tw.filter(c => !c.w).length; G.bank += dry; G.bankW += n - dry; if (G.mission) G.bankTarget += G.tw.filter(isTarget).length; o.fl = G.tw.map((c, i) => ({ i: c.i, t: -i * .016 })); G.tw = []; o.n = n; o.sq = 1; sfx('bank'); pop(msg('things.format.2', { n }), o.x, o.y - 110, '#ffe27a', 30); pop(msg('things.9'), p.x, p.y - 140, '#8fe8ff', 17, { T: 1.2 }); say(o, 'dad', 1.7); G.boost = .9; } } if (o.fl) for (const f of o.fl) f.t += dt / .34; }
    else if (o.t === 'clip') { if (Math.abs(d) < 32 && Math.abs(o.y - o.h - (p.y - 40)) < 60 && G.phase === 'run') { o.gone = 1; G.clip = Math.min(2, G.clip + 1); sfx('clipd'); pop(msg('things.10'), p.x, p.y - 110, '#ff9fc4', 20); spark(o.x, o.y - o.h, 10, ['#ff9fc4', '#fff'], { k: 'star' }); } }
    else if (o.t === 'boxer') { if (Math.abs(d) < 38 && Math.abs(o.y - o.h - (p.y - 40)) < 80 && G.phase === 'run') { o.gone = 1; G.box = 4.3; p.gr = 0; p.vy = -330; sfx('boxer'); heroSay('boxer', 1.6); shake(9); flash(.35); stopFor(.1); for (let i = 0; i < 26; i++) { const x = p.x + 150 + i * G.V * .145; cloth(x, (groundAt(x) ?? B.y) - 190 - Math.sin(i * .55) * 52, undefined, { air: 1 }); } } }
    else if (o.t === 'slip') { o.x += o.vx * dt; o.a = (o.a || 0) + dt * 16; if (act && !o.done && G.inv <= 0 && Math.abs(o.x - p.x) < 20 && Math.abs(o.y - 16 - (p.y - 16)) < 26) { o.done = 1; o.gone = 1; hit(o, null, 2, 'slap'); pop(msg('things.11'), p.x - 14, p.y - 60, '#ff5b6e', 30); } if (o.x > p.x + 700) o.gone = 1; }
  }
  const w = G.owner; if (w) { w.t += dt; if (w.sayT > 0) w.sayT -= dt; if (!w.sh && w.t > 1 && G.phase === 'run') { w.sh = 1; sfx('throw'); sfx('whoosh'); G.ob.push({ t: 'slip', x: p.x - 170, y: groundAt(p.x) ?? p.y, vx: G.V + 330 }); } if (w.t > 2.4) G.owner = null; }
}
function faceOn() { G.face = 1.15; G.fc = rndC(); sfx('splat'); sfx('cloth', 3); heroSay('sheet', 1.2); shake(5); G.n++; G.tw.push({ i: G.fc, w: 0, t: .5 }); }
function die() { const g = groundAt(G.p.x); if (g !== null && G.p.y < g) G.p.y = g; else if (g === null) { const q = G.pl.find(q => !q.thin && q.x > G.p.x - 20); if (q) { G.p.x = q.x + 20; G.p.y = q.y; } } G.p.gr = 1; G.p.led = 0; G.phase = 'dead'; G.pt = 0; G.wet = 1; G.ring = null; sfx('thunder'); sfx('lose'); flash(.7, '#e6ecff'); shake(16); for (const c of G.tw) if (!c.w) { c.w = 1; G.wetN++; } G.hero = { s: msg('die'), t: 1.5, k: 0 }; buzz(120); }

// ---------- 結算：冰箱上的紙條 ----------
function finish(home) {
  const st = G.st, dry = bankT(), wet = G.tw.filter(c => c.w).length + G.bankW, m = Math.floor(G.p.x / 46);
  const mission = G.mission, target = mission ? targetDry() : 0;
  const win = home && dry >= st.need && (!mission || target >= mission.count);
  const records = mission ? (SV.missionRecords ||= {}) : SV.best, b = records[st.id] || { n: 0, m: 0, win: 0 };
  const sc = st.loop ? m : dry, rec = st.loop ? m > b.m : home && dry > b.n;
  records[st.id] = { ...b, n: Math.max(b.n, home || st.loop ? dry : 0), m: Math.max(b.m, m), win: b.win || win ? 1 : 0 };
  if (mission && home) records[st.id].target = Math.max(b.target || 0, target);
  let unlock = ''; if (win && !mission) { SV.wins++; if (SV.stage < G.si + 1 && G.si < 3) { SV.stage = G.si + 1; unlock = STAGES[G.si + 1].n; } }
  const c = { pride: win && G.hits === 0 && !G.miss, neat: win && dry >= st.need * 1.25, wet: G.phase === 'dead' && !(st.loop && m >= 500), thief: G.wrong >= 2, tai: G.tai >= 3, godson: G.aunts >= 2, first: G.falls >= 3, radish: G.slips >= 2, read: G.miss >= 2, mount: G.maxT >= 85, pilot: G.umbT >= 10, close: home && !win && st.need - dry <= 5, pigeon: G.birds >= 2, rows: G.rows >= 24, god: st.loop && m >= 1000, type: st.loop && m >= 500, wait: G.phase === 'dead', hanger: true };
  const L = TTL.filter(t => c[t[0]]); let ti = L[0]; const fresh = L.find(t => !SV.ttl[t[0]] && t[0] !== 'hanger' && t[0] !== 'wait'); if (c.god) ti = TTL.find(t => t[0] === 'god'); else if (fresh && !c.pride) ti = fresh; const nt = !mission && !SV.ttl[ti[0]]; if (!mission) SV.ttl[ti[0]] = 1;
  const no = mission ? msg(win ? 'mission.result.win' : 'mission.result.try') : !home ? pick(words('finish')) : !win ? pick(words('finish.2')) : G.hits === 0 ? msg('finish.3') : pick(words('finish.4'));
  const fitN = (mission ? [] : [0, 1, 2, 3]).filter(i => [0, 1, 2, 3].every(j => SV.spec[SPEC[i * 4 + j].saveKey]) && !SV['f' + i]); for (const i of fitN) SV['f' + i] = 1;
  SV.save(); R = { win, home, dry, wet, m, rec, unlock, mission, target, ti, nt, no, t: 0, sc, si: G.si, need: st.need, aunts: G.aunts, miss: G.miss, falls: G.falls, sock: pick(SOCK), ps: pick(words('finish.5')), got: G.got.slice(), fit: fitN.length ? fitN[0] + 1 : 0, sec: Math.floor(G.t) }; mode = 'result'; sfx('note'); if (win) sfx('cheer');
  try {
    if (!mission && G.si === 0 && !G.tut && home) window.GameCabinet?.submit('mario-like', sc, { board: 'main' });
  } catch {}
}

// ---------- 畫面 ----------
let clock = 0, titleT = 0, selS = Math.min(SV.stage, 3), Z = 1, zq = 0, closetSel = -1, resetFX = 0;
const instant = new Set(['phone']);
const mixC = (a, b, t) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
const heroX = () => VW < 520 ? VW * .245 : Math.min(VW * .32, 380), groundY = () => VH * (VW < 520 ? .635 : .66);
const sx = x => (x - G.cam.x) * Z + heroX(), sy = y => (y - G.cam.y) * Z + groundY();
let gloom = 0;

function sky(st, q) { const g = ctx.createLinearGradient(0, 0, 0, VH * .72); g.addColorStop(0, mixC(st.sky[0], '#2b2547', q)); g.addColorStop(1, mixC(st.sky[1], '#77729c', q * .9)); ctx.fillStyle = g; fillScreen(-20, -20, VW + 40, VH + 40); }
function clouds(t, q, cx) { for (let i = 0; i < 6; i++) { const s = 1 + (i % 3) * .35, w = VW + 260, x = ((i * 197 - cx * (.05 + i * .012) - t * (6 + i * 3)) % w + w) % w - 130, y = VH * (.1 + (i * 37 % 30) / 100); ctx.fillStyle = q > .5 ? 'rgba(60,52,92,.55)' : `rgba(255,255,255,${.75 - q})`; ctx.beginPath(); for (const [a, b, r] of [[-34, 4, 17], [-12, -8, 24], [16, -4, 21], [38, 5, 15]]) { ctx.moveTo(x + (a + r) * s, y + b * s); ctx.ellipse(x + a * s, y + b * s, r * s, r * s * .8, 0, 0, TAU); } ctx.fill(); } }
function backdrop(si, camx, camy, q, t) {
  const st = STAGES[si], gy = groundY(); sky(st, q); if (q < .5 && si !== 3) { const a = 1 - q * 2; ctx.globalAlpha = a; if (si === 2) { el(VW * .7, VH * .43, 46, 46); ctx.fillStyle = '#ffdf8a'; ctx.fill(); } else { el(VW * .82, VH * .2, 34, 34); ctx.fillStyle = '#fff2a8'; ctx.fill(); el(VW * .82, VH * .2, 46, 46); ctx.fillStyle = 'rgba(255,242,168,.35)'; ctx.fill(); } ctx.globalAlpha = 1; }
  clouds(t, q, camx); const yy = gy - camy * .25; strip(si, 0, camx * .06, yy - 300); strip(si, 1, camx * .16, yy - 206); const s2 = 1; strip(si, 2, camx * .42, gy - camy * .6 - 100, s2); const by = gy - camy * .6 - 100 + 478; if (by < fullHeight - bleedY) { ctx.fillStyle = st.alley; ctx.fillRect(-bleedX, by, fullWidth, fullHeight - by); }
  if (q > .02) { ctx.fillStyle = `rgba(38,30,74,${q * .34})`; fillScreen(-20, -20, VW + 40, VH + 40); }
}
// 雨：從左邊到 X（螢幕座標）
function rainCurtain(X, t, a = 1) {
  if (X < -30 - bleedX) return; const g = 34; ctx.fillStyle = `rgba(48,58,112,${.42 * a})`; ctx.beginPath(); ctx.moveTo(-30 - bleedX, -30 - bleedY); ctx.lineTo(X + 34, -30 - bleedY); for (let y = 0, i = 0; y <= fullHeight + 40; y += 40, i++) ctx.lineTo(X + 34 - (y + 30) / (VH) * 60 + Math.sin(t * 9 + i * 2.1) * 7, y); ctx.lineTo(-30 - bleedX, fullHeight + 40); ctx.closePath(); ctx.fill(); ctx.beginPath(); const n = Math.min(110, 24 + X / 7 | 0); for (let i = 0; i < n; i++) { const u = (i * .6180339) % 1, x = u * (X + 40) - 10, v = 900 + (i % 5) * 160, y = ((i * 137.5 + t * v) % (VH + 120)) - 60; ctx.moveTo(x + 34 - y / VH * 60, y); ctx.lineTo(x + 34 - (y + g) / VH * 60, y + g); } ctx.strokeStyle = 'rgba(205,228,255,.72)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); for (let i = 0; i < 26; i++) { const y = ((i * 71 + t * 1300) % (VH + 80)) - 40, x = X + 34 - y / VH * 60 + Math.sin(i * 9) * 9; ctx.moveTo(x, y); ctx.lineTo(x - 3.4, y + 44); } ctx.strokeStyle = '#eaf4ff'; ctx.lineWidth = 3; ctx.stroke();
}
function drizzle(t, a) { if (a <= 0) return; ctx.beginPath(); const n = 34 * a | 0; for (let i = 0; i < n; i++) { const x = (i * 97.3 + t * 40) % (VW + 60) - 20, y = (i * 173 + t * (760 + i % 4 * 90)) % (VH + 60) - 40; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 20); } ctx.strokeStyle = 'rgba(220,235,255,.42)'; ctx.lineWidth = 1.6; ctx.stroke(); }

const bubW = (s, x, y, o) => { ctx.save(); const k = 1; bubble(s, x, y, o); ctx.restore(); };
let SAYS = [];
function world(dt) {
  const p = G.p, st = G.st; zq += ((G.talk ? 1 : 0) - zq) * Math.min(1, dt * 7); Z = (VW < 520 ? .93 : .98) * (1 + zq * .2);
  const gy = (p.gr ? p.y : clamp(groundAt(p.x) ?? G.cam.ty ?? p.y, p.y - 10, p.y + 190)); G.cam.ty = gy; const ty = gy + Math.min(0, p.y - gy + 150) * .75; if (!G.cam.on) { G.cam.y = ty; G.cam.on = 1; } if (G.phase !== 'fall') G.cam.y += (ty - G.cam.y) * (1 - Math.exp(-dt * 4.4)); const tx = p.x + (G.phase === 'home' ? 60 : 0); G.cam.x = G.phase === 'home' ? lerp(G.cam.x, tx, Math.min(1, dt * 4)) : p.led > 0 || Math.abs(p.x - G.cam.x) > 14 ? lerp(G.cam.x, p.x, Math.min(1, dt * 9)) + (Math.abs(p.x - G.cam.x) > 14 ? 0 : 0) : p.x; if (G.p.gr && Math.abs(p.x - G.cam.x) < 26 && G.phase !== 'home') G.cam.x = p.x;
  const prog = st.loop ? .75 : clamp(p.x / (G.len || 1), 0, 1), q = clamp((st.loop ? .5 : prog * .55) + near() * .5, 0, 1); gloom += (q - gloom) * Math.min(1, dt * 2 + (G.cam.g === undefined ? 1 : 0)); G.cam.g = 1; const t = G.t;
  shakeOn(); backdrop(G.si, G.cam.x, G.cam.y, gloom, clock);
  // 烏雲媽媽
  const rx = sx(G.W), a = clamp(near() * 1.15 + (G.rage > 0 ? .5 : 0) - (G.calm > 0 ? .4 : 0), 0, 1), cs0 = lerp(.62, .92, near()) * (VW < 520 ? 1 : 1.25), cx = Math.max(rx - 20, VW < 520 ? 24 : 80), cy = VH * (VW < 520 ? .27 : .3) + Math.sin(clock * 1.6) * 6; const dq = G.phase === 'dead' ? ease(G.pt * 1.4) : 0, cX = lerp(Math.min(cx, heroX() + 40), CX, dq), cs = cs0 * (1 + dq * .5);
  if (G.bolt) bolt(cX + 40 + G.bolt.x, cy + 60 * cs, 2.6, -.2); cloudMom(cX, cy, cs, clock, a, { talk: !!G.mom && G.mom.t > .5, lk: 1, ly: 5, arm: near() > .6 ? .5 : 0 });
  // 世界
  SAYS = []; ctx.save(); ctx.translate(heroX() - G.cam.x * Z, groundY() - G.cam.y * Z); ctx.scale(Z, Z); const L = G.cam.x - (heroX() + bleedX) / Z - 20, Rr = L + fullWidth / Z + 40, bot = G.cam.y + (fullHeight - bleedY - groundY()) / Z + 20;
  for (const h of G.pl) if (h.bw && h.x < Rr && h.x + h.w > L) backWall(h.x, h.y, h.w, G.si); for (const d of G.dec) if (d.x > L - 80 && d.x < Rr + 80) { const b = decImg(d.k, G.si); ctx.drawImage(b.c, d.x - b.w / 2 * d.s, d.y - b.h * d.s + 4, b.w * d.s, b.h * d.s); }
  for (const o of G.ob) if (o.t === 'hole' && o.x < Rr && o.x + o.w > L) { ctx.fillStyle = '#2a1c2e'; ctx.fillRect(o.x - 4, o.y + 2, o.w + 8, bot - o.y); ctx.fillStyle = '#ffd98a'; ctx.globalAlpha = .55; ctx.fillRect(o.x, o.y + 96, o.w, bot - o.y); ctx.globalAlpha = 1; ctx.save(); ctx.translate(o.x + o.w / 2, o.y + 190); el(0, 0, 40, 12); ink('#e3503e', 2.6); el(-12, -8, 11, 5); ink('#fff', 2); el(12, -6, 11, 5); ink('#fff', 2); for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 34, 16); ctx.scale(s * -.9, .9); headArt(ctx, { ...(s < 0 ? FOLKS.dad : FOLKS.ama), mood: G.phase === 'fall' ? 'shock' : 'happy', t: clock }); ctx.restore(); } ctx.restore(); }
  for (const h of G.pl) if (h.x < Rr + 20 && h.x + h.w > L - 20) houseDraw(h, h.kind === 'tarp' ? bot : bot, G.si, L, Rr);
  for (const o of G.ob) if (o.t === 'hole' && o.x < Rr && o.x + o.w > L) for (const [X, s] of [[o.x, 1], [o.x + o.w, -1]]) { poly([[X - s * 8, o.y], [X + s * 9, o.y + 2], [X + s * 2, o.y + 9], [X + s * 12, o.y + 15], [X - s * 8, o.y + 20]]); ink('#7f5a4a', 2.4); }
  { const y1 = G.cam.y + 40, k = `${VH | 0}`; if (G.shK !== k) { G.shK = k; G.shG = ctx.createLinearGradient(0, 0, 0, 330); G.shG.addColorStop(0, 'rgba(44,30,80,0)'); G.shG.addColorStop(1, 'rgba(44,30,80,.5)'); } ctx.save(); ctx.translate(0, y1); ctx.fillStyle = G.shG; ctx.fillRect(L - 20, 0, Rr - L + 40, bot - y1 + 40); ctx.restore(); }
  // 夜市燈串
  if (G.si === 2) for (let X = Math.floor(L / 170) * 170; X < Rr; X += 170) { const y0 = -250; ctx.beginPath(); ctx.moveTo(X, y0); ctx.quadraticCurveTo(X + 85, y0 + 46, X + 170, y0); ctx.strokeStyle = 'rgba(40,20,50,.8)'; ctx.lineWidth = 2; ctx.stroke(); for (let i = 1; i < 6; i++) { const u = i / 6, y = y0 + 92 * u * (1 - u); el(X + u * 170, y + 6, 11, 11); ctx.fillStyle = 'rgba(255,200,90,.25)'; ctx.fill(); el(X + u * 170, y + 6, 4.6, 5.6); ctx.fillStyle = ['#ffe27a', '#ff8a5c', '#8fe0c0'][(i + X / 170) % 3 | 0] || '#ffe27a'; ctx.fill(); } }
  // 曬衣繩
  for (const r of G.rope) if (r.x < Rr && r.x + r.w > L) { for (const X of [r.x, r.x + r.w]) { line([[X, r.y - 6], [X, r.b]], 6.4, INK); line([[X, r.y - 6], [X, r.b]], 3.2, r.bar ? '#d9b45a' : '#9fb0b8'); line([[X - 9, r.b - 1], [X + 9, r.b - 1]], 5, INK); } if (r.bar) { line([[r.x - 8, r.y], [r.x + r.w + 8, r.y]], 7.6, INK); line([[r.x - 8, r.y], [r.x + r.w + 8, r.y]], 4.2, '#e6c469'); } else { ctx.beginPath(); ctx.moveTo(r.x, r.y - 3); ctx.quadraticCurveTo(r.x + r.w / 2, r.y + 3, r.x + r.w, r.y - 3); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke(); } }
  const wd = G.wind ? -.7 : -.08 - near() * .22; for (const c of G.cl) if (!c.got && c.x > L - 30 && c.x < Rr + 30) { if (G.mission && !c.wr && isTarget(c)) { el(c.x, c.y + 14, 22, 25); ctx.fillStyle = 'rgba(255,219,90,.55)'; ctx.fill(); } const b = hangImg(c.i), an = wd * (.6 + .4 * Math.sin(t * 7 + c.ph)) + Math.sin(t * 3 + c.ph) * .09; if (c.air) { ctx.save(); ctx.translate(c.x, c.y + 12 + Math.sin(t * 3 + c.ph) * 5); if (c.sp) { ctx.save(); ctx.rotate(t); ctx.fillStyle = 'rgba(255,240,150,.55)'; for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); poly([[-5, 0], [5, 0], [0, -44]]); ctx.fill(); } ctx.restore(); el(0, 4, 27, 29); ctx.fillStyle = 'rgba(255,250,210,.8)'; ctx.fill(); ctx.scale(1.12, 1.12); } ctx.rotate(Math.sin(t * 2.4 + c.ph) * .3); ctx.drawImage(b.c, -b.w / 2, -b.h / 2 - 16, b.w, b.h); ctx.restore(); } else { if (c.wr) { rr(c.x - 17, c.y - 9, 34, 46, 8); ctx.fillStyle = `rgba(255,60,80,${.3 + .2 * Math.sin(t * 9)})`; ctx.fill(); } stamp(b, c.x, c.y + (c.wr ? 0 : 0), an); if (c.wr) { ctx.save(); ctx.translate(c.x, c.y - 16 + Math.sin(t * 9) * 2); el(0, 0, 9, 9); ink('#e3362b', 2); line([[-3.6, -3.6], [3.6, 3.6]], 2.6, '#fff'); line([[3.6, -3.6], [-3.6, 3.6]], 2.6, '#fff'); ctx.restore(); } } }
  for (const o of G.ob) if (!o.gone && o.x > L - 320 && o.x < Rr + 120) obDraw(o, t, dt);
  if (G.goal) goalDraw(t);
  for (const c of G.off) { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a); const b = hangImg(c.i); ctx.globalAlpha = Math.min(1, (1.8 - c.t) * 2); ctx.drawImage(b.c, -b.w / 2, -b.h / 2 - 16, b.w, b.h); ctx.restore(); }
  // 物主
  if (G.owner) { const w = G.owner, k = ease(w.t * 3) * (w.t > 2 ? clamp(1 - (w.t - 2) * 3, 0, 1) : 1), ox = p.x - 104 - (1 - k) * 130, g = groundAt(ox) ?? w.g; w.g += (g - w.g) * Math.min(1, dt * 12); ctx.save(); ctx.translate(ox, w.g); folk(ctx, { ...FOLKS.auntie, tc: '#7a5ad0', hc: '#5b2f1a', mood: 'shout', t: clock, moving: 1, step: p.step * 1.1, armR: w.sh ? .2 : -1.9, armL: -2.4, hold: w.sh ? null : q => { const b = propImg('slip'); q.drawImage(b.c, -b.w / 2, -b.h / 2 - 8, b.w, b.h); } }); ctx.restore(); if (w.sayT > 0) SAYS.push([w.say, ox, w.g - 84, 14.5]); }
  heroNow(t);
  for (const f of G.fly) { const u = f.t * f.t, ex = p.x - 17, ey = p.y - 54 - towerH(G.tw.length), X = lerp(f.x, ex, u), Y = lerp(f.y, ey, u) - Math.sin(u * Math.PI) * 26, b = hangImg(f.i); ctx.save(); ctx.translate(X, Y); ctx.rotate(-f.t * 5); ctx.scale(1 - u * .3, 1 - u * .3); ctx.drawImage(b.c, -b.w / 2, -b.h / 2 - 16, b.w, b.h); ctx.restore(); }
  const fl = FX.fl; FX.fl = 0; fxDraw(); FX.fl = fl; ctx.restore();
  // 雨幕、泡泡
  if (G.phase === 'dead') rainCurtain(VW * ease(G.pt * 1.6) + 40, clock); else rainCurtain(rx, clock); drizzle(clock, clamp((gloom - .45) * 2, 0, 1)); if (G.wind) { ctx.beginPath(); for (let i = 0; i < 16; i++) { const y = (i * 61.7) % VH, x = VW - ((clock * (900 + i * 40) + i * 210) % (VW + 300)); ctx.moveTo(x, y); ctx.lineTo(x + 90 + i * 5, y - 5); } ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke(); }
  for (const [s, x, y, z, c] of SAYS) { const X = sx(x); if (X > -60 && X < VW + 60) bubble(s, clamp(X, 20, VW - 20), Math.max(150, sy(y)), { size: z || 14.5, max: 176, fill: c }); }
  if (G.hero && G.phase !== 'home') { const u = p.open ? 1 : 0; bubble(G.hero.s, sx(p.x + 24 + u * 34), Math.max(170, sy(p.y - 72)), { size: 15, k: G.hero.k, dir: 1, fill: '#fff6c9' }); }
  if (G.mom) { const X = cX + 34 * cs, Y = cy - 62 * cs; bubble(G.mom.s, X, Math.max(148, Y), { size: 16.5, max: Math.min(210, VW * .5), dir: 1, k: Math.min(1, (G.mom.T - G.mom.t) * 5), fill: a > .55 ? '#ffd6cf' : '#fff', col: a > .55 ? '#a81f1f' : INK }); }
  shakeOff(); if (FX.fl > 0) { ctx.globalAlpha = Math.min(1, FX.fl); ctx.fillStyle = FX.flc; fillScreen(-60, -60, VW + 120, VH + 120); ctx.globalAlpha = 1; }
  if (G.face > 0) faceDraw(); if (G.wet > 0 && G.phase !== 'home') { const g = Math.min(.55, G.wet * .6); ctx.strokeStyle = `rgba(80,130,220,${g})`; ctx.lineWidth = 34; ctx.strokeRect(-6 - bleedX, -6 - bleedY, fullWidth + 12, fullHeight + 12); }
}
function heroNow(t) {
  const p = G.p, dead = G.phase === 'dead'; if (G.phase === 'home') { const k = ease(G.pt * 1.5); ctx.save(); ctx.translate(p.x, p.y); heroDraw({ t: clock, fit: SV.fit, mood: 'happy', quilt: 1, step: 0 }); ctx.restore(); return; }
  if (G.phase !== 'fall' && !p.led) { const g = groundAt(p.x); if (g !== null && g >= p.y - 2) { el(p.x, g + 3, 17 * clamp(1 - (g - p.y) / 300, .3, 1), 3.4); ctx.fillStyle = 'rgba(20,10,30,.3)'; ctx.fill(); } }
  ctx.save(); ctx.translate(p.x, p.y); if (G.inv > 0 && !G.talk && G.phase === 'run' && Math.sin(clock * 34) > .3) ctx.globalAlpha = .55; const air = !p.gr, stun = G.stun > 0;
  heroDraw({ t: clock, fit: SV.fit, step: air ? .78 : p.step, moving: !G.talk && !dead && !p.led ? 1 : 0, air: air || G.slide > 0 || p.led > 0, umb: G.box > 0 ? 0 : p.open ? 1 : G.bust > 0 ? 2 : 0, tw: G.tw, sw: G.sw + (G.wind ? -1.4 : 0), quilt: G.phase === 'dash', boxer: G.box > 0, phone: G.phoneT > 0 && p.gr, mood: dead ? 'sad' : G.talk ? 'scared' : stun ? 'shock' : G.phase === 'fall' ? 'shock' : G.slide > 0 ? 'shout' : G.inRain ? 'scared' : G.box > 0 ? 'happy' : G.boost > 0 ? 'happy' : near() > .7 ? 'scared' : 'ok', talk: G.hero && G.hero.t > .3 && !stun ? 1 : 0, sweat: near() > .5, rot: G.phase === 'fall' ? G.pt * 4 : stun ? .3 : G.slide > 0 ? -.42 : air && !p.open ? clamp(p.vy / 2600, -.13, .16) : 0 });
  if (G.clip > 0) for (let i = 0; i < G.clip; i++) stamp(propImg('clip'), -32 - i * 9, -46, .4, .6); ctx.restore();
  if (G.wet > .02) { const w = 52; bar(p.x - 26, p.y + 12, w, 9, G.wet, G.wet > .6 ? '#ff5b6e' : '#5aa5f0'); T(msg('heroNow'), p.x - 30, p.y + 17, 13, { al: 'right', st: INK, lw: 3.4 }); }
}
function obDraw(o, t, dt) {
  const x = o.x, y = o.y; if (NEEDJ[o.t]) { shadowAt(x, y + 2, 20); if (o.broke !== undefined) { const b = Math.min(1, o.broke * 2); if (o.t === 'pot') { if (o.broke < .6) { ctx.globalAlpha = 1 - o.broke / .6; prop('pot', x + 30 * b, y - Math.sin(b * 3.1) * 30, b * 2.4); ctx.globalAlpha = 1; } } else prop(o.t, x + 34 * b, y - Math.sin(b * 3.1) * 22, b * .5); } else prop(o.t, x, y); if (o.t === 'ac' && !o.broke && Math.sin(t * 3 + x) > .4) { el(x + 30, y - 18, 3, 2); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(); } }
  else if (o.t === 'aunt') { const tk = G.talk && G.talk.o === o; ctx.save(); ctx.translate(x + (tk ? 14 * zq : 0), y); shadowAt(0, 2, 18); ctx.scale(-1, 1); folk(ctx, { ...(o.i ? FOLKS.ama : FOLKS.auntie), mood: tk ? 'love' : o.done ? 'smug' : 'happy', talk: tk || o.sayT > 0 ? 1 : 0, t: clock, seed: x, armR: tk ? -.1 + Math.sin(clock * 9) * .25 : -.8 + Math.sin(clock * 7) * .5, hold: o.i ? null : g => { g.save(); g.translate(0, -7); line([[0, 6], [0, -3]], 3, INK, g); el(0, -11, 9, 9, 0, g); LK(g, '#ffd9a0', 2); T(msg('obDraw'), 0, -10.5, 9, { fill: '#c8352a' }, g); g.restore(); } }); ctx.restore(); if (tk) SAYS.push([G.talk.q, x, y - 82, 18]); else if (o.sayT > 0) SAYS.push([o.say, x, y - 82]); if (!o.done && !tk) { const X = x, yy = y - 100 + Math.sin(t * 9) * 3; if (!(o.sayT > 0)) { el(X, yy, 11, 11); ink('#ff5b6e', 2.4); T(msg('obDraw.2'), X, yy + .5, 13); } } }
  else if (o.t === 'tai') { ctx.save(); ctx.translate(x, y); shadowAt(0, 2, 18); const q = Math.sin(t * 1.6 + o.i * 1.2), b = o.b || 0; ctx.scale(-1 - b * .14, 1 - b * .24); folk(ctx, { ...FOLKS.agong, ...[{ top: 'tank' }, { hair: 'cap', capc: '#f4f1e6', top: 'tee', tc: '#fff', txt: msg('obDraw.3') }, { hair: 'short', hc: '#d8d3c8', top: 'vest', tc: '#5aa5c6' }][o.i || 0], shoe: 'shoe', sc: '#2a2a34', mood: b > .2 ? 'happy' : 'smug', t: clock, armR: -.35 + q * .5, armL: 2.9 - q * .45, tilt: q * .05 }); ctx.restore(); if (!o.off && !b) { const yy = y - 98 + Math.abs(Math.sin(t * 5)) * -7; poly([[x - 8, yy - 8], [x + 8, yy - 8], [x, yy + 4]]); ink('#ffd23f', 2.4); } if (o.sayT > 0) SAYS.push([o.say, x, y - 84]); }
  else if (o.t === 'radish') { if (o.broke === undefined) prop('radish', x, y + 6); else { const b = Math.min(1, o.broke * 1.6); ctx.globalAlpha = 1 - b * .5; prop('radish', x - 60 * b, y + 6 - Math.sin(b * 3.1) * 40, -b * 2); ctx.globalAlpha = 1; } if (o.sayT > 0) SAYS.push([o.say, x, y - 30]); }
  else if (o.t === 'mat') { shadowAt(x, y + 2, 44); prop('mat', x, y, 0, 1 + Math.max(0, o.sq || 0) * .14, 1 - Math.max(0, o.sq || 0) * .4); } else if (o.t === 'quilt') { shadowAt(x, y + 2, 42); prop('quilt', x, y, 0, 1 + Math.max(0, o.sq || 0) * .12, 1 - Math.max(0, o.sq || 0) * .32); }
  else if (o.t === 'bal') balloonDraw(x, o.by || y, o.s, Math.max(0, o.sq || 0), t);
  else if (o.t === 'sign') { const by = y - o.h, sh = o.sh > 0 ? Math.sin(t * 40) * 3 * o.sh : 0; for (const X of [x + 5, x + o.w - 5]) { line([[X, by - 44], [X, y]], 8, INK); line([[X, by - 44], [X, y]], 4, '#9fb0b8'); } ctx.save(); ctx.translate(x + o.w / 2, by - 21 + sh); ctx.scale(o.w / 178, 1); stamp(hsign(o.s), 0, 0); ctx.restore(); for (let i = 0; i < o.w / 24; i++) { poly([[x + 6 + i * 24, by], [x + 18 + i * 24, by], [x + 12 + i * 24, by + 7]]); ctx.fillStyle = '#e3362b'; ctx.fill(); } }
  else if (o.t === 'wire') { const by = y - o.h, sh = o.sh > 0 ? Math.sin(t * 40) * 4 * o.sh : 0; for (const X of [x - 4, x + o.w + 4]) { line([[X, by - 8], [X, y]], 7, INK); line([[X, by - 8], [X, y]], 3.2, '#8a6a4a'); } ctx.beginPath(); ctx.moveTo(x - 4, by - 4); ctx.quadraticCurveTo(x + o.w / 2, by + 6 + sh, x + o.w + 4, by - 4); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); const n = Math.round(o.w / 34); for (let i = 0; i <= n; i++) { const u = i / n, X = x + u * o.w, Y = by - 4 + 20 * u * (1 - u) + sh; el(X, Y + 8, 15, 15); ctx.fillStyle = 'rgba(255,200,90,.28)'; ctx.fill(); el(X, Y + 8, 6.4, 8); ink(['#ff5b4a', '#ffd23f', '#5bd08a'][i % 3], 2.2); } }
  else if (o.t === 'pig') { const f = Math.sin(clock * 34) > 0 ? 1 : 0; if (!o.fly) for (let i = 0; i < o.n; i++) stamp(doveImg(2), x + (i - o.n / 2) * 25, y - 17 - (Math.sin(t * 6 + i * 2) > .7 ? 3 : 0)); else for (const b of o.px) stamp(doveImg(o.fly < b.d ? 2 : f), b.x, b.y, 0, 1.1); if (o.sayT > 0) SAYS.push([o.say, x, o.y - 40]); }
  else if (o.t === 'dog') { shadowAt(x, y + 2, 20); ctx.save(); ctx.translate(x, y - 24 - (o.wake ? Math.abs(Math.sin(t * 14)) * 5 : 0)); if (o.done) ctx.scale(-1, 1); const b = dogImg(o.wake && Math.sin(t * 22) > 0 ? 1 : 0); ctx.drawImage(b.c, -b.w / 2, -b.h / 2, b.w, b.h); if (o.sock) { ctx.translate(-32, 2); ctx.scale(.6, .6); const h = hangImg(4); ctx.drawImage(h.c, -h.w / 2, -h.h / 2, h.w, h.h); } ctx.restore(); if (o.sayT > 0) SAYS.push([o.say, x, y - 54]); }
  else if (o.t === 'sheet') { ctx.save(); ctx.translate(x, y - o.h + (o.wy || 0)); ctx.rotate(Math.sin(t * 4) * .3); const b = hangImg(8); ctx.scale(1.25, 1.25); ctx.drawImage(b.c, -b.w / 2, -b.h / 2 - 8, b.w, b.h); ctx.restore(); for (let i = 0; i < 3; i++) line([[x + 34 + i * 8, y - o.h - 8 + i * 12], [x + 62 + i * 12, y - o.h - 8 + i * 12]], 2.4, 'rgba(255,255,255,.6)'); }
  else if (o.t === 'fly') { const by = y - o.h - (o.h ? 0 : 22 + Math.abs(Math.sin(t * 8)) * 12), X = sx(x); if (o.h === 0) shadowAt(x, y + 2, 18); stamp(propImg(o.k), x, by, o.a || 0, 1.05); if (X > VW - 6 && X < VW + 240) SAYS.push([msg('hazard'), x - (X - VW + 30) / Z, by - 10, 20, '#ffd23f']); }
  else if (o.t === 'slip') { stamp(propImg('slip'), x, y - 16, o.a || 0, 1.15); for (let i = 0; i < 3; i++) line([[x - 24 - i * 6, y - 26 + i * 9], [x - 54 - i * 9, y - 26 + i * 9]], 2.4, 'rgba(255,255,255,.7)'); if (x < G.p.x - 20) T(msg('obDraw.4'), G.p.x - 34, G.p.y - 84, 34 + Math.sin(t * 30) * 5, { fill: '#ff4a3a', st: '#fff', lw: 6 }); }
  else if (o.t === 'smoke') { const w = o.w; for (const [q, a] of [[0, .3], [1, .22]]) { ctx.beginPath(); ctx.moveTo(x - 6, y + 260); for (let i = 0; i <= 10; i++) ctx.lineTo(x + Math.sin(t * 3 + i * .9 + q) * 9 - i * 1.4 + q * 14, y + 260 - i * 58); for (let i = 10; i >= 0; i--) ctx.lineTo(x + w + Math.sin(t * 3 + i * .9 + 2 + q) * 9 + i * 1.4 - q * 14, y + 260 - i * 58); ctx.closePath(); ctx.fillStyle = `rgba(255,240,215,${a})`; ctx.fill(); } for (let i = 0; i < 6; i++) { const u = (t * .7 + i / 6) % 1, Y = y + 240 - u * 540; el(x + w / 2 + Math.sin(i * 5 + t * 2) * w * .32, Y, 11 + u * 12, 10 + u * 9); ctx.fillStyle = `rgba(255,255,255,${.4 * (1 - u)})`; ctx.fill(); poly([[x + w / 2 - 10, Y - 40], [x + w / 2 + 10, Y - 40], [x + w / 2, Y - 54]]); ctx.fillStyle = `rgba(255,226,122,${.8 * (1 - u)})`; ctx.fill(); } if (o.x - G.p.x < 420) T(msg('obDraw.5'), x + w / 2, y + 74, 14, { st: INK, lw: 4 }); }
  else if (o.t === 'dad') { ctx.save(); ctx.translate(x, y); // 樓梯間
    rr(-58, -128, 116, 130, 3); ink('#f7efdc', 3); ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let Y = -112; Y < 0; Y += 15) ctx.fillRect(-56, Y, 112, 1.5); rr(-66, -140, 132, 15, 3); ink('#c8583a', 3); rr(-30, -92, 60, 94, 2); ink('#3a2a3a', 3); line([[-30, -92], [-46, -86], [-46, 0]], 2.6, INK); poly([[-30, -92], [-46, -86], [-46, 1], [-30, 1]]); ink('#7fb09a', 2.6); T(msg('obDraw.6'), 0, -109, 13, { fill: INK }); const h = Math.sin(t * 5) * .1; ctx.save(); ctx.translate(14, 0); ctx.scale(-1, 1); folk(ctx, { ...FOLKS.dad, top: 'tank', bot: 'check', bc: '#5a8fd0', shoe: 'slip', mood: o.done && o.n ? 'shock' : 'happy', t: clock, talk: o.sayT > 0 ? 1 : 0, armR: -.3 + h, armL: 2.9 }); ctx.restore(); const q = Math.min(1.5, 1 + (o.n || 0) * .016) + Math.max(0, o.sq || 0) * .2; ctx.save(); ctx.translate(-20, 0); ctx.scale(q, q); poly([[-22, -2], [-26, -34], [-14, -30], [0, -37], [14, -30], [26, -35], [22, -2]]); ink('#ffd23f', 2.6); T(msg('obDraw.7'), 0, -15, 14, { fill: '#c8352a' }); if (o.n) for (let i = 0; i < 4; i++) stamp(foldImg(i * 3 + 1), -12 + i * 8, -38 - (i % 2) * 5, .3 - i * .2, .7); ctx.restore(); if (!o.done) { const yy = -160 - Math.abs(Math.sin(t * 5)) * 8; tag(msg('obDraw.8'), 0, yy, 14, { bg: '#2f8f5a', fill: '#fff', lw: 2.4 }); } ctx.restore(); if (o.fl) for (const f of o.fl) if (f.t > 0 && f.t < 1) stamp(foldImg(f.i), lerp(x + 6, x - 20, f.t), y - 60 - Math.sin(f.t * 3.1) * 90 + f.t * 30, f.t * 6); if (o.sayT > 0) SAYS.push([o.say, x - 10, y - 88]); }
  else if (o.t === 'clip' || o.t === 'boxer') { const Y = y - o.h + Math.sin(t * 4) * 6; el(x, Y, 32, 32); ctx.fillStyle = 'rgba(255,250,200,.5)'; ctx.fill(); if (o.t === 'clip') stamp(propImg('clip'), x, Y, Math.sin(t * 3) * .3, 1.2); else { ctx.save(); ctx.translate(x, Y); ctx.rotate(Math.sin(t * 3) * .15); ctx.scale(1.7, 1.7); const b = hangImg(1); ctx.drawImage(b.c, -b.w / 2, -b.h / 2 - 14, b.w, b.h); ctx.restore(); T(msg('obDraw.9'), x, Y - 42, 15, { fill: '#ffd23f', st: INK, lw: 4 }); } }
}
function goalDraw(t) {
  const g = G.goal, y = g.y; if (G.phase === 'run') { for (const s of [-1, 1]) { line([[g.q + s * 62, y], [g.q + s * 62, y - 170]], 8, INK); line([[g.q + s * 62, y], [g.q + s * 62, y - 170]], 4.4, '#d9b45a'); } line([[g.q - 74, y - 160], [g.q + 74, y - 160]], 9, INK); line([[g.q - 74, y - 160], [g.q + 74, y - 160]], 5, '#e6c469'); ctx.save(); ctx.translate(g.q, y - 86); ctx.transform(1, 0, Math.sin(t * 3) * .06, 1, 0, 0); const b = bake('gq', 112, 150, q => { rr(-50, -72, 100, 140, 6, q); LK(q, '#d92a45', 3.4); q.save(); q.clip(); flowerCloth(q, 112, 150); q.restore(); rr(-50, -72, 100, 140, 6, q); LK(q, null, 3.4); }, 2.4); ctx.drawImage(b.c, -b.w / 2, -b.h / 2, b.w, b.h); ctx.restore(); tag(msg('goalDraw'), g.q, y - 196 + Math.sin(t * 7) * 4, 18, { bg: '#c8352a', fill: '#fff', lw: 2.6 }); }
  const x = g.door, D = G.p.x > x - 700; if (!D) return; ctx.save(); ctx.translate(x, y); rr(-20, -176, 170, 178, 4); ink('#f7efdc', 3.4); ctx.fillStyle = 'rgba(90,60,60,.14)'; for (let Y = -160; Y < 0; Y += 15) ctx.fillRect(-18, Y, 166, 1.6); rr(-34, -192, 198, 20, 4); ink('#c8583a', 3.4); for (const X of [-20, 118]) { ctx.save(); ctx.translate(X, -158); el(0, 0, 11, 14); ink('#ff4a34', 2.6); T(msg('goalDraw.2'), 0, 1, 12, { fill: '#ffe9a8' }); ctx.restore(); } rr(14, -112, 72, 114, 2); ink('#4a2a2a', 3.2); ctx.fillStyle = '#ffd98a'; ctx.fillRect(18, -108, 64, 108); T(msg('goalDraw.2'), 50, -136, 25, { fill: '#c8352a' });
  const hm = G.phase === 'home', ok = bankT() >= G.st.need; ctx.save(); ctx.translate(20, 0); ctx.scale(-1.18, 1.18); folk(ctx, { ...FOLKS.mom, mood: hm ? (ok ? 'smug' : 'angry') : 'shout', t: clock, talk: hm ? 1 : 1, armR: hm ? -.4 : -1.2 + Math.sin(t * 10) * .4, armL: 2.4, hold: q => { const b = propImg('slip'); if (!hm) q.drawImage(b.c, -b.w / 2, -b.h / 2 - 8, b.w, b.h); } }); ctx.restore(); ctx.restore(); SAYS.push([hm ? (ok ? msg('goalDraw.3') : msg('goalDraw.4')) : pick2(t, words('goalDraw.5')), x + 14, y - 102, 17]);
}
const pick2 = (t, a) => a[Math.floor(t / .8) % a.length];
function faceDraw() { const q = G.face, k = q > .95 ? ease((1.15 - q) * 6) : q < .3 ? q / .3 : 1, S = Math.min(VW, VH) / 40; ctx.save(); ctx.translate(heroX() + VW * .2 + (q < .3 ? (1 - k) * -VW : 0), VH * .3 - (1 - k) * 60); ctx.rotate(Math.sin(clock * 9) * .05 - (1 - k) * .8); ctx.globalAlpha = .96; const s = S * (q > .95 ? 1.5 - k * .4 : 1.1); ctx.scale(s, s); clothArt(ctx, { k: 'floral', c: '#d9477e', d: '#ffd23f' }); ctx.restore(); T(msg('faceDraw'), CX, VH * .52, 40, { fill: '#fff', st: INK, lw: 11 }); }

// ---------- 遊戲中的介面 ----------
function hand(x, y, dn) { ctx.save(); ctx.translate(x, y + (dn ? 0 : -8)); ctx.rotate(-.25); rr(-8, -4, 17, 44, 8); ink('#ffe0c2', 3); rr(-20, 24, 46, 34, 14); ink('#ffe0c2', 3); ctx.fillStyle = '#ffe0c2'; ctx.fillRect(-6, 18, 13, 20); line([[-5, 0], [5, 0]], 0, INK); rr(-5, -1, 11, 9, 4); ink('#fff', 1.8); ctx.restore(); }
function hud(dt) {
  const st = G.st, p = G.p, x = 34, w = VW - 34 - 86, y = 19, h = 14; UI.push({ id: 'pause', x: VW - 60, y: 0, w: 60, h: 62 }); pauseBtn();
  const Lg = st.loop ? st.L : (G.goal ? G.goal.door : G.len + kx(2450)), hp = st.loop ? clamp(lead() / st.L, 0, 1) : clamp(p.x / Lg, 0, 1), rp = st.loop ? 0 : clamp(G.W / Lg, 0, 1); rr(x, y, w, h, 7); ink('#fff6e0', 3); if (!st.loop) { ctx.save(); rr(x, y, w, h, 7); ctx.clip(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x, y, w * hp, h); ctx.fillStyle = '#4d5a9a'; ctx.fillRect(x, y, w * rp, h); ctx.restore(); rr(x, y, w, h, 7); ink(null, 3); poly([[x + w - 4, y + 2], [x + w + 12, y - 12], [x + w + 28, y + 2]]); ink('#e3503e', 2.6); rr(x + w, y + 2, 24, 17, 2); ink('#fff6e0', 2.6); T(msg('hud'), x + w + 12, y + 10.5, 13, { fill: INK }); } else { ctx.save(); rr(x, y, w, h, 7); ctx.clip(); ctx.fillStyle = hp < .3 ? '#ff5b6e' : hp < .6 ? '#ffb03a' : '#7fd08a'; ctx.fillRect(x, y, w * hp, h); ctx.restore(); rr(x, y, w, h, 7); ink(null, 3); }
  ctx.save(); ctx.translate(x + w * rp - 6, y + 6); for (const [a, b, r] of [[-9, 2, 8], [0, -5, 10], [10, 2, 8]]) { el(a, b, r + 2.2); ctx.fillStyle = INK; ctx.fill(); } for (const [a, b, r] of [[-9, 2, 8], [0, -5, 10], [10, 2, 8]]) { el(a, b, r); ctx.fillStyle = '#6a608f'; ctx.fill(); } for (const s of [-3.4, 4]) { el(s, -2, 2.3, 2.6); ctx.fillStyle = '#fff'; ctx.fill(); } ctx.restore(); ctx.save(); ctx.translate(x + w * hp, y + 7); ctx.scale(.78, .78); headArt(ctx, { ...FITS[SV.fit].o, mood: near() > .6 ? 'scared' : 'ok', t: clock }); ctx.restore();
  // 件數
  const n = bankT(), ok = n >= st.need, k = 1 + Math.max(0, .2 - (clock - (G.nT || 0))) * 1.6; if (G.nL !== n) { G.nL = n; G.nT = clock; } ctx.font = `900 25px ${FONT}`; const cw0 = ctx.measureText(n).width;
  const [prefix, suffix] = (st.loop ? msg('hud.2') : msg('hud.format', { need: st.need })).split('{count}'); ctx.font = `900 13px ${FONT}`; const chip = 66 + cw0 + ctx.measureText(prefix).width + ctx.measureText(suffix).width; rr(12, 46, chip, 44, 13); ink(ok ? '#d5f5c8' : '#fff6e0', 3); stamp(basketImg(), 33, 69, 0, .58); ctx.save(); ctx.translate(58, 68); ctx.scale(k, k);
  if (prefix) {
    T(prefix, 0, 3, 13, { al: 'left', fill: '#6b4a40' });
    ctx.translate(ctx.measureText(prefix).width + 2, 0);
  }
  T(n, 0, 0, 25, { al: 'left', fill: ok ? '#2f8f4a' : '#c8352a' }); ctx.font = `900 25px ${FONT}`; const nw = ctx.measureText(n).width; T(suffix, nw + 2, 3, 13, { al: 'left', fill: '#6b4a40' }); ctx.restore(); if (st.loop) T(msg('hud.format.2', { count: Math.floor(p.x / 46) }), chip + 24, 68, 26, { al: 'left', st: INK, lw: 6, fill: '#fff' });
  if (G.mission) {
    const m = G.mission, got = targetDry();
    tag(msg('mission.progress', { kind: missionKind(m), got, count: m.count }), 12 + Math.min(128, VW / 3), 109, 15, { bg: got >= m.count ? '#2f8f5a' : '#5a4a7a', fill: '#fff', max: VW - 28 });
  }
  if (G.tw.length > 12 && !st.loop) { const q = clamp(G.tw.length / 40, 0, 1); T(msg('hud.3'), chip + 22, 57, 13, { al: 'left', st: INK, lw: 3.4 }); T(msg('hud.format.3', { length: G.tw.length }), chip + 22, 76, 17, { al: 'left', st: INK, lw: 4.4, fill: q > .65 ? '#ff9f6a' : '#fff' }); }
  // 電話
  if (G.ring) { const s = 88, X = VW - s - 14, Y = VH - s - 34, r = G.ring.t / 4.4; const k2 = Math.sin(clock * 40) * (Math.sin(clock * 5) > 0 ? .13 : .02); el(X + s / 2, Y + s / 2, 54 + Math.sin(clock * 9) * 6, 54 + Math.sin(clock * 9) * 6); ctx.fillStyle = 'rgba(120,240,150,.4)'; ctx.fill(); button('phone', X, Y, s, s, '', { fill: '#4fc46a', dk: '#22753a', r: 26 }); phoneIcon(X + s / 2, Y + s / 2 - 7, k2, 1.12); T(msg('hud.4'), X + s / 2, Y + s - 11, 15, { st: INK, lw: 4 }); rr(X, Y - 18, s, 10, 5); ink('#4a3630', 2.4); rr(X + 1, Y - 17, (s - 2) * r, 8, 4); ctx.fillStyle = r < .35 ? '#ff5b6e' : '#ffd23f'; ctx.fill(); tag(msg('hud.5'), X + s / 2 - 4, Y - 36, 15, { bg: '#c8352a', fill: '#fff' }); }
  if (G.talk) { const a = G.talk, Y = VH - 150; hand(CX + 78, Y + 30, Math.sin(clock * 26) > 0); T(msg('hud.6'), CX - 14, Y, 38 + a.sh * 6, { fill: '#ffd23f', st: INK, lw: 11 }); bar(CX - 110, Y + 34, 170, 18, a.got / a.need, '#ff7a2f'); }
  if (G.phase === 'dash' && G.pt > .2) { const Y = VH - 140; hand(CX + 96, Y + 20, Math.sin(clock * 26) > 0); T(msg('hud.7'), CX - 16, Y, 40 + Math.sin(clock * 20) * 2, { fill: '#ffd23f', st: INK, lw: 12 }); bar(CX - 120, Y + 36, 190, 20, G.mash / 1.15, G.mash > .7 ? '#ff5b3a' : '#5aa5f0'); }
  if (G.hint) { const q = Math.min(1, (G.hint.T - G.hint.t) * 6, G.hint.t * 4), Y = VH * .81; ctx.globalAlpha = q; const ic = G.hint.ic, ph = clock * (ic === 1 ? 2.4 : 1.1) % 1, dn = ic === 0 ? 0 : ic === 1 ? ph < .3 : ic === 3 ? ph < .2 || ph > .4 : ph < .7; if (ic) { if (dn) { el(CX, Y + 62, 32, 13); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); } hand(CX, Y + 62, dn); } T(G.hint.s, CX, Y + 22, 27, { fill: '#fff', st: INK, lw: 9, max: VW - 24 }); ctx.globalAlpha = 1; }
  if (G.card) { const c = G.card, s = SPEC[c.i - SP0], q = Math.min(1, (2.3 - c.t) * 6, c.t * 5), nw = VW < 600, w2 = 226, Y = nw ? VH - 86 : 104, X = nw ? 12 - (1 - q) * 260 : VW - w2 - 12 + (1 - q) * 260; panel(X, Y, w2, 62, { fill: '#fff3b8' }); ctx.save(); ctx.translate(X + 32, Y + 14); ctx.scale(.98, .98); clothArt(ctx, s); ctx.restore(); T(c.nw ? msg('hud.8') : msg('hud.9'), X + 62, Y + 14, 13, { al: 'left', fill: '#c8352a' }); T(s.n, X + 62, Y + 31, 16, { al: 'left', fill: INK, max: 156 }); T(s.s, X + 62, Y + 49, 13, { al: 'left', fill: '#7a5a48', w: 700, max: 156 }); }
  if (G.t < 1.9) { const q = back(G.t * 3), o = G.t > 1.5 ? (1.9 - G.t) / .4 : 1; ctx.globalAlpha = o; ctx.save(); ctx.translate(CX, VH * .4); ctx.scale(q, q); T(st.n, 0, 0, 44, { fill: '#fff', st: INK, lw: 13, max: VW - 40 }); tag(st.loop ? msg('hud.10') : msg('hud.format.4', { need: st.need }), 0, 42, 17); ctx.restore(); ctx.globalAlpha = 1; }
}

// ---------- 標題 ----------
const TTW = Array.from({ length: 58 }, (_, i) => ({ i: (i * 7 + 3) % CL.length, w: 0, t: 0 }));
function titleUI(dt) {
  titleT += dt; const t = titleT, S = STAGES[selS], wide = VW > 560, lock = selS > SV.stage, bh = 304, y0 = VH - bh, gy = y0 - (VH > 760 ? 44 : 14), hx = wide ? CX + 250 : CX + 78;
  sky(STAGES[0], .28); clouds(t, .12, t * 60); strip(0, 0, t * 12, gy - 276); strip(0, 1, t * 28, gy - 196); ctx.fillStyle = 'rgba(60,40,90,.14)'; fillScreen();
  // 雨從左邊來
  const cS = wide ? 1.4 : clamp((gy - 150) / 260, .8, 1.16), cX = wide ? CX - 310 : CX - 112, cY = wide ? gy - 176 : Math.max(host ? 188 + 78 * cS : 264, gy - 216);
  rainCurtain(cX + 58 * cS, t); if (Math.sin(t * 1.9) > .55) bolt(cX - 30, cY + 60 * cS, 2.3, .12);
  // 屋頂
  ctx.save(); const run = t * 210, hw = 560; for (let i = -1; i < VW / hw + 2; i++) { const X = i * hw - run % hw, id = Math.floor(run / hw) + i; houseDraw({ x: X, y: gy, w: hw - 46, kind: id % 3 === 1 ? 'tin' : 'tile', s: 5 + ((id % 7) + 7) % 7 * 3, sq: 0 }, fullHeight, 0, -10 - bleedX, fullWidth + 10); } ctx.restore();
  cloudMom(cX, cY, cS, t, .8, { talk: Math.sin(t * 1.1) > -.2, lk: 1, ly: 4, arm: wide ? .06 : 0 });
  // 主角跟衣服山
  const q = ((run + hx + 23) % hw + hw) % hw, jump = q > hw - 120 || q < 60 ? Math.sin(((q + 120) % hw) / 180 * Math.PI) : 0, py = gy - Math.max(0, jump) * 54, hs = wide ? 1.7 : 1.42, sw = Math.sin(t * 2.3) * .55 + .55; ctx.save(); ctx.translate(hx, py); ctx.scale(hs, hs); shadowAt(0, (gy - py) / hs + 2, 18); heroDraw({ t, tw: TTW, sw, step: jump > 0 ? .78 : t * 10, moving: 1, air: jump > 0, mood: 'scared', sweat: 1, fit: SV.fit }); ctx.restore();
  for (let i = 0; i < 5; i++) { const u = (t * .42 + i * .2) % 1, X = hx + 20 + u * (wide ? 420 : 190), Y = gy - 230 - Math.sin(u * 3 + i) * 70 - i * 16 + (wide ? 60 : 0); ctx.save(); ctx.translate(X, Y); ctx.rotate(Math.sin(t * 3 + i * 2) * .9); ctx.globalAlpha = Math.min(1, (1 - u) * 3, u * 6); const b = hangImg([1, 10, 4, 0, 5][i]); ctx.scale(1.25, 1.25); ctx.drawImage(b.c, -b.w / 2, -b.h / 2 - 16, b.w, b.h); ctx.restore(); }
  bubble(pick2(t / 3, words('titleUI')), cX + (wide ? -50 : 34) * cS, cY - 78 * cS, { size: wide ? 26 : 18, dir: wide ? -.6 : .2, max: 240 });
  logo(msg('titleUI.logo'), CX, wide ? 66 : 62, wide ? 92 : 84, t, { fill: '#ffd23f', mid: '#fff', max: UW - 30 }); if (!wide || VH > 0) tag(msg('titleUI.2'), CX, wide ? 128 : 122, 15.5, { max: UW - 30, bg: '#c8352a', fill: '#fff' });
  button('missions', CX - 108, y0 - 50, 216, 44, msg('mission.menu'), { size: 19, fill: '#3f9a5a', dk: '#22643a' });
  // 選關：掛在曬衣繩上的四件衣服
  const px = CX - UW / 2, g = ctx.createLinearGradient(0, y0 - 10, 0, y0 + 40); ctx.fillStyle = '#5a4a7a'; ctx.fillRect(-bleedX, y0 + 2, fullWidth, fullHeight - y0); ctx.fillStyle = '#6a5a8c'; for (let X = -bleedX; X < fullWidth - bleedX; X += 26) ctx.fillRect(X, y0 + 2, 13, fullHeight - y0); line([[-10 - bleedX, y0 + 2], [fullWidth + 10, y0 + 2]], 5, INK); ctx.beginPath(); ctx.moveTo(px - (wide ? 40 : 0), y0 + 16); ctx.quadraticCurveTo(CX, y0 + 32, px + UW + (wide ? 40 : 0), y0 + 16); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  const sc = Math.min(1, UW / 390), cw = (UW - 16) / 4; for (let i = 0; i < 4; i++) { const X = px + 8 + cw * (i + .5), Y = y0 + 21 + (i === 1 || i === 2 ? 4 : 0), on = i === selS, lk = i > SV.stage, c = ['#ffd23f', '#5bbf8a', '#ff8a5c', '#8a9ab8'][i], an = Math.sin(t * 2.2 + i) * .05; UI.push({ id: 'st' + i, x: X - cw / 2 + 2, y: y0 + 8, w: cw - 4, h: 92 }); ctx.save(); ctx.translate(X, Y); ctx.rotate(an); const s = (on ? 2.3 : 1.95) * sc; ctx.scale(s, s); clothArt(ctx, { k: i === 3 ? 'hoodie' : 'tee', c: lk ? '#8f86a0' : c, d: lk ? '#8f86a0' : c }); ctx.restore(); ctx.save(); ctx.translate(X, Y); ctx.rotate(an); T(S && STAGES[i].s, 0, 44 * sc, on ? 20 : 17, { fill: lk ? '#d8d0e0' : '#fff', st: INK, lw: 4.6, max: 44 }); if (lk) { rr(-9, 60 * sc, 18, 14, 3); ink('#ffd23f', 2.2); ctx.beginPath(); ctx.arc(0, 60 * sc, 5.5, Math.PI, 0); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); } else { const b = SV.best[STAGES[i].id]; if (b && b.win) { T(msg('titleUI.3'), 0, 66 * sc, 12, { fill: '#d5ffc8', st: INK, lw: 3.4 }); } } for (const e of [-1, 1]) { ctx.save(); ctx.translate(e * 12 * sc, 0); ctx.scale(1.3, 1.3); pin(ctx); ctx.restore(); } if (on) { poly([[-9, 92 * sc], [9, 92 * sc], [0, 82 * sc]]); ink('#ffd23f', 2.4); } ctx.restore(); }
  const b = SV.best[S.id], yy = y0 + 122; T(S.n, CX, yy, 23, { st: INK, lw: 6, fill: '#ffd23f' }); T(lock ? msg('titleUI.format', { n: STAGES[selS - 1].n }) : b && (b.n || b.m) ? (S.loop ? msg('titleUI.format.2', { m: b.m }) : b.n ? msg('titleUI.format.3', { n: b.n, need: S.need }) : S.sub) : S.sub, CX, yy + 22, 13.5, { st: INK, lw: 4, w: 700, max: UW - 30 });
  button('go', CX - 124, yy + 38, 248, 60, lock ? msg('titleUI.4') : msg('titleUI.5'), { size: 30, off: lock }); const y3 = yy + 108, bh2 = 52, bw = (UW - 40) / 3, x = px + 12, sn = SPEC.filter(s => SV.spec[s.saveKey]).length; button('home', x, y3, bw, bh2, msg('button.home'), { size: 15, fill: '#8d7a80', dk: '#54424a' }); button('closet', x + bw + 8, y3, bw, bh2, msg('titleUI.format.4', { sn }), { size: 16, fill: '#3f9a5a', dk: '#22643a' }); button('sound', x + bw * 2 + 16, y3, bw, bh2, SV.sound ? msg('titleUI.6') : msg('titleUI.7'), { size: 16, fill: '#4a90d9', dk: '#26578c' });
}

function missionsUI() {
  sky(STAGES[0], .3); clouds(clock, .15, clock * 45);
  const w = Math.min(UW - 20, 440), x = CX - w / 2, y = Math.max(36, (VH - 396) / 2);
  panel(x, y, w, 396, { fill: '#fff6e0' });
  T(msg('mission.menu'), CX, y + 29, 29, { fill: INK, max: w - 24 });
  T(msg('mission.help'), CX, y + 56, 15, { fill: '#6b4a40', max: w - 24 });
  MISSIONS.forEach((m, i) => {
    const Y = y + 76 + i * 85, rec = SV.missionRecords?.[m.id];
    button('ms' + i, x + 12, Y, w - 24, 75, '', { fill: ['#3f9a5a', '#4a90d9', '#7960a0'][i], dk: ['#22643a', '#26578c', '#463060'][i] });
    const icon = CL.findIndex(q => q[0] === m.kind);
    ctx.save(); ctx.translate(x + 43, Y + 17); ctx.scale(1.05, 1.05); clothArt(ctx, CO[icon]); ctx.restore();
    const X = CX + 14, W = w - 74;
    T(missionName(m), X, Y + 19, 20, { st: INK, lw: 4, max: W });
    T(msg('mission.require', { kind: missionKind(m), count: m.count, total: m.need }), X, Y + 41, 15, { st: INK, lw: 3.4, max: W });
    T(rec ? msg('mission.best', { n: rec.n, target: rec.target || 0 }) : msg('mission.noRecord'), X, Y + 59, 13, { st: INK, lw: 3, max: W });
  });
  button('title', CX - 74, y + 344, 148, 42, msg('button.title.2'), { size: 16, fill: '#8d7a80', dk: '#54424a' });
}
// ---------- 衣櫃 ----------
function closetUI() {
  ctx.fillStyle = '#8a5a3a'; fillScreen(); ctx.fillStyle = 'rgba(60,25,10,.16)'; for (let x = -bleedX; x < fullWidth - bleedX; x += 44) ctx.fillRect(x, -bleedY, 3, fullHeight); const w = Math.min(VW - 16, 520), x = CX - w / 2; rr(x, 58, w, VH - 232, 10); ink('#5a3422', 4); T(msg('closetUI'), CX, 31, 30, { fill: '#ffd23f', st: INK, lw: 8 }); const H = (VH - 232 - 8) / 4, cw = (w - 12) / 4;
  for (let r = 0; r < 4; r++) { const y = 58 + 6 + r * H; ctx.fillStyle = r % 2 ? 'rgba(255,220,170,.08)' : 'rgba(255,220,170,.14)'; ctx.fillRect(x + 4, y - 2, w - 8, H - 2); line([[x + 4, y + 9], [x + w - 4, y + 9]], 6, INK); line([[x + 4, y + 9], [x + w - 4, y + 9]], 3, '#c9d4da'); for (let c = 0; c < 4; c++) { const i = r * 4 + c, s = SPEC[i], got = SV.spec[s.saveKey], X = x + 6 + cw * (c + .5), on = closetSel === i; UI.push({ id: 'cl' + i, x: X - cw / 2, y, w: cw, h: H - 6 }); const q = Math.min(cw / 46, (H - 44) / 42, 2.6); ctx.save(); ctx.translate(X, y + 15); if (on) ctx.rotate(Math.sin(clock * 8) * .1); ctx.beginPath(); ctx.arc(0, -8, 4, Math.PI * .8, Math.PI * 2.2); ctx.strokeStyle = '#dfe8ec'; ctx.lineWidth = 2; ctx.stroke(); ctx.scale(q, q); if (got) clothArt(ctx, s); else { ctx.globalAlpha = .55; clothArt(ctx, { ...s, c: '#3a2218', d: '#3a2218', x: '', leo: 0, sq: 0, fur: 0 }); ctx.globalAlpha = 1; T(msg('closetUI.2'), 0, 20, 17, { fill: '#a07a5a' }); } ctx.restore(); T(got ? s.n : STAGES[r].s, X, y + H - 15, 12, { fill: got ? '#fff' : '#b08a6a', st: got ? INK : null, lw: 3.4, max: cw - 6 }); } }
  const y = VH - 166; const s = SPEC[closetSel]; T(s ? (SV.spec[s.saveKey] ? msg('closet.item', { name: s.n, detail: s.s }) : msg('closetUI.format', { n: STAGES[closetSel / 4 | 0].n })) : msg('closetUI.format.2', { length: Object.keys(SV.ttl).length, length1: TTL.length }), CX, y + 10, 14, { st: INK, lw: 4, max: VW - 20 });
  const fw = Math.min(76, (VW - 16) / 5); FITS.forEach((f, i) => { const X = CX + (i - 2) * fw, ok = i === 0 || [0, 1, 2, 3].every(j => SV.spec[SPEC[(i - 1) * 4 + j].saveKey]); rr(X - fw / 2 + 3, y + 24, fw - 6, 78, 9); ink(SV.fit === i ? '#ffd23f' : ok ? '#f3e2c4' : '#6b4a38', 2.8); UI.push({ id: 'fit' + i, x: X - fw / 2 + 3, y: y + 24, w: fw - 6, h: 78, off: !ok }); ctx.save(); ctx.translate(X, y + 98); ctx.scale(.9, .9); if (ok) folk(ctx, { ...f.o, t: clock + i, mood: SV.fit === i ? 'happy' : 'ok' }); else { T(msg('closetUI.2'), 0, -34, 30, { fill: '#a07a5a' }); } ctx.restore(); }); button('title', CX - 80, VH - 58, 160, 52, msg('button.title'), { fill: '#8d7a80', dk: '#54424a', size: 18 });
}

// ---------- 結算：冰箱上的紙條 ----------
function resultUI(dt) {
  R.t += dt; const t = R.t; ctx.fillStyle = '#a9d8c6'; fillScreen(); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(-bleedX, -bleedY, fullWidth * .1, fullHeight); ctx.fillRect(fullWidth * .14 - bleedX, -bleedY, 6, fullHeight); const seam = VH < 740 ? 34 : 50; line([[-bleedX, seam], [fullWidth, seam]], 5, '#4f8a78'); line([[-bleedX, seam + 4], [fullWidth, seam + 4]], 2, 'rgba(255,255,255,.6)'); rr(VW - 26, seam + 60, 14, 150, 7); ink('#e8eef0', 3);
  const w = Math.min(UW - 34, 356), H = Math.min(VH - (host && VH > 790 && VW <= 700 ? 344 : 198), 520), y = seam + 24, k = back(t * 2.6); ctx.save(); ctx.translate(CX - 4, y + H / 2); ctx.rotate(-.022 + (1 - Math.min(1, t * 2.6)) * -.3); ctx.scale(k, k); ctx.translate(-w / 2, -H / 2); ctx.fillStyle = 'rgba(30,60,50,.3)'; ctx.fillRect(7, 9, w, H); poly([[0, 0], [w, 0], [w, H - 26], [w - 28, H], [0, H]]); ink('#fff8cf', 3); poly([[w, H - 26], [w - 28, H], [w - 25, H - 24]]); ink('#ecdf9f', 2.4); ctx.beginPath(); const lh = (H - 60) / 12; for (let i = 1; i < 13; i++) { ctx.moveTo(10, 36 + i * lh); ctx.lineTo(w - 10, 36 + i * lh); } ctx.strokeStyle = 'rgba(90,150,210,.32)'; ctx.lineWidth = 1.4; ctx.stroke(); line([[34, 4], [34, H - 4]], 1.4, 'rgba(230,90,90,.5)');
  const P = '#2f4a9a', RD = '#c8352a'; let i = 0; const row = (s, o = {}) => { const a = t - .25 - i * .11; if (a > 0) { ctx.save(); ctx.translate(44, 36 + (i + .55) * lh); ctx.rotate((i % 3 - 1) * .008); ctx.globalAlpha = Math.min(1, a * 6); T(s, 0, 0, o.s || 17, { al: 'left', fill: o.c || P, max: w - 58 }); if (o.u) line([[0, (o.s || 17) * .62], [Math.min(w - 60, o.u), (o.s || 17) * .62 + 2]], 2.6, o.c || P); ctx.restore(); } i++; };
  row(R.mission ? missionName(R.mission) : R.si ? msg('board.note') : R.win ? msg('resultUI') : msg('resultUI.2'), { s: 18 }); const S = STAGES[R.si]; if (S.loop) row((R.rec ? msg('resultUI.format', { m: R.m }) : msg('resultUI.format.2', { m: R.m })), { c: RD, s: 21 }); row(S.loop ? msg('resultUI.format.3', { dry: R.dry }) : !R.home ? (R.rec ? msg('resultUI.format.4', { dry: R.dry }) : msg('resultUI.format.5', { dry: R.dry })) : R.dry >= R.need ? (R.rec ? msg('resultUI.format.6', { dry: R.dry }) : msg('resultUI.format.7', { dry: R.dry })) : (R.rec ? msg('resultUI.format.8', { dry: R.dry, need: R.need }) : msg('resultUI.format.9', { dry: R.dry, need: R.need })), { c: S.loop ? P : R.win ? '#2f8f4a' : RD, s: S.loop ? 17 : 21 }); row(R.mission ? msg('mission.progress', { kind: missionKind(R.mission), got: R.target, count: R.mission.count }) : R.wet ? msg('resultUI.format.10', { wet: R.wet }) : msg('resultUI.3'), { c: R.mission && R.target < R.mission.count ? RD : P }); row(R.aunts ? msg('resultUI.format.11', { aunts: R.aunts }) : msg('resultUI.4')); row(R.miss ? msg('resultUI.format.12', { miss: R.miss }) : R.falls ? msg('resultUI.5') : msg('resultUI.6')); if (R.falls) row(msg('resultUI.format.13', { falls: R.falls })); row(msg('resultUI.format.14', { sock: R.sock })); if (R.got.length) row(msg('resultUI.format.15', { n: R.got[0].n }), { c: '#a0522d' }); if (!R.mission && !S.loop && !R.falls && !R.got.length) row(msg('resultUI.7')); i = 9; const big = R.no; const a = t - 1.5; if (a > 0) { ctx.globalAlpha = Math.min(1, a * 5); const L = wrapText(big, 19.5, w - 62, 900); L.slice(0, 2).forEach((l, n) => T(l, 44, 36 + (9.1 + n * 1.02) * lh, 19.5, { al: 'left', fill: RD })); ctx.globalAlpha = 1; } i = 10.35; row(msg('resultUI.format.16', { ps: R.ps }), { s: 15.5 });
  // 稱號印章
  const st = t - 2; if (st > 0) { if (!R.st) { R.st = 1; sfx('stamp'); shake(6); if (R.nt) sfx('good'); } const q = 1 + Math.max(0, .22 - st) * 7; ctx.save(); ctx.translate(w - 84, H - 10); ctx.rotate(-.13); ctx.scale(q, q); ctx.font = `900 20px ${FONT}`; const s = R.mission ? msg(R.win ? 'mission.stamp.win' : 'mission.stamp.try') : R.ti[1], tw = Math.min(170, ctx.measureText(s).width) + 26; rr(-tw / 2 - 14, -27, tw, 54, 8); ink('#fff8cf', 0); rr(-tw / 2 - 14, -27, tw, 54, 8); ink(null, 4, '#d92a45'); T(R.mission ? msg('mission.menu') : R.nt ? msg('resultUI.8') : R.ti[2], -14, -15, 13, { fill: '#d92a45', max: tw - 12 }); T(s, -14, 7, 20, { fill: '#d92a45', max: 170 }); ctx.restore(); }
  ctx.restore();
  // 磁鐵
  const mg = (x, y, c, s) => { el(x, y + 2, 15, 15); ctx.fillStyle = 'rgba(30,60,50,.35)'; ctx.fill(); el(x, y, 15, 15); ink(c, 3); el(x - 5, y - 5, 4, 3); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(); T(s, x, y + 1, 14, { fill: '#fff', st: INK, lw: 3 }); }; if (t > .3) { mg(CX - w * .34, y + 8, '#e3503e', msg('resultUI.9')); mg(CX + w * .32, y + 2, '#3f9a5a', msg('resultUI.10')); }
  const yb = VH - 118; if (VH > 790 || VW > 700) { const wd = VW > 700, sc = wd ? 2.7 : 1.35, hy = wd ? VH - 40 : VH - 128, X = wd ? w / 2 + 170 : 62; ctx.save(); ctx.translate(CX - X, hy); ctx.scale(sc, sc); shadowAt(0, 1, 18); folk(ctx, { ...FITS[SV.fit].o, mood: R.win ? 'happy' : 'sad', t: clock, armR: R.win ? -1.4 : 1.4, armL: R.win ? -1.9 : 1.8 }); if (!R.home) for (let i = 0; i < 5; i++) { const u = (t * 1.3 + i * .2) % 1; el(-14 + i * 8, -60 + u * 58, 1.7, 2.8); ink('#8fd3f0', 1); } ctx.restore(); ctx.save(); ctx.translate(CX + X, hy); ctx.scale(-sc, sc); shadowAt(0, 1, 18); folk(ctx, { ...FOLKS.mom, mood: R.win ? 'smug' : 'shout', talk: Math.sin(t * 1.4) > 0 ? 1 : 0, t: clock, armR: R.win ? 1 : -.5 + Math.sin(t * 9) * .3, armL: 2.4, hold: R.win ? null : g => { const b = propImg('slip'); g.drawImage(b.c, -b.w / 2, -b.h / 2 - 8, b.w, b.h); } }); ctx.restore(); if (!wd) stamp(basketImg(), CX, hy - 18, 0, 1.2), [0, 1, 2, 3].forEach(i => stamp(foldImg((R.dry + i * 3) % 16), CX, hy - 40 - i * 6, 0, 1.2)); } if (t > .8) { if (R.unlock) tag(msg('resultUI.format.17', { unlock: R.unlock }), CX, yb + 15, 17, { bg: '#c8352a', fill: '#fff', lw: 2.6, max: UW - 20 }); else if (R.fit) tag(msg('resultUI.format.18', { n: FITS[R.fit].n }), CX, yb + 15, 16, { bg: '#2f8f5a', fill: '#fff', lw: 2.6, max: UW - 20 }); else T(R.win ? '' : R.tip || (R.tip = pick(TIPS)), CX, yb + 12, 14, { fill: '#fff', st: INK, lw: 4.4, max: UW - 20 }); }
  if (t > .5) { const bw = (w - 10) / 2, x = CX - w / 2; button('again', x, VH - 88, bw + 20, 58, R.unlock ? msg('resultUI.11') : R.win ? msg('resultUI.12') : msg('resultUI.13'), { size: 22 }); button('title', x + bw + 30, VH - 88, bw - 20, 58, msg('button.title.2'), { size: 19, fill: '#4a90d9', dk: '#26578c' }); }
  fxDraw();
}

// ---------- 每一格、輸入 ----------
function frame(dt) {
  const language = document.getElementById('language');
  if (language) language.hidden = mode !== 'title' || !language.lang;
  clock += dt; const g = fxStep(dt); if (mode === 'title') { A.play(SONGS.title); shakeOn(); titleUI(dt); shakeOff(); fxDraw(); return; } if (mode === 'missions') { A.play(SONGS.title); return missionsUI(); } if (mode === 'closet') { A.play(SONGS.title); return closetUI(); } if (mode === 'result') { A.play(SONGS.end); shakeOn(); resultUI(dt); shakeOff(); return; }
  if (!paused) { SONGS.play.bpm = 138 + near() * 44 + (G.phase === 'dash' ? 26 : 0); A.play(G.phase === 'dead' || G.phase === 'home' ? null : SONGS.play); if (g > 0) { step(g * (G.phase === 'dead' ? .8 : 1)); if (mode === 'result') { FX.p = []; FX.f = []; resultUI(0); return; } } if (near() > .3 && !A.gap('rn', .42)) sfx('rain', .03 + near() * .13); }
  world(paused ? 0 : dt); hud(dt); if (paused) { UI = []; pauseUI(msg('frame'), msg('frame.2'), !!SV.sound); }
}
function onDown() { if (mode === 'play' && !paused) tapDown(); else if (mode === 'title') sfx('coin'); }
function onDown2() { if (mode === 'play' && !paused) { tapUp(); tapDown(); } }
function onUp() { tapUp(); }
function onHide() { if (mode === 'play') paused = true; tapUp(); }
function onFit() { }
function onUI(id) {
  if (host && id === 'home') {
    if (mode === 'title') host.exit();
    return;
  }
  if (id === 'phone') return phone(true); if (id !== 'go' && id !== 'again') sfx('click');
  if (id === 'pause') { paused = true; tapUp(); } else if (id === 'resume') paused = false; else if (id === 'again') { sfx('whoosh'); if (mode === 'result' && R.mission) return newRun(R.mission.si, R.mission); if (mode === 'result') selS = R.unlock ? R.si + 1 : R.si; newRun(selS); } else if (id === 'sound') { SV.sound = SV.sound ? 0 : 1; A.mute(!!SV.sound); SV.save(); } else if (id === 'quit' || id === 'title') { mode = 'title'; paused = false; titleT = 1; FX.p = []; FX.f = []; } else if (id === 'home') goHome(); else if (id === 'missions') { mode = 'missions'; } else if (id.startsWith('ms')) { const m = MISSIONS[+id.slice(2)]; if (m) newRun(m.si, m); } else if (id === 'closet') { mode = 'closet'; closetSel = -1; } else if (id === 'go') { if (selS <= SV.stage) { sfx('great'); newRun(selS); } } else if (id.startsWith('st')) { selS = +id[2]; if (selS > SV.stage) sfx('no'); } else if (id.startsWith('cl')) closetSel = +id.slice(2); else if (id.startsWith('fit')) { SV.fit = +id[3]; SV.save(); sfx('cloth', 5); }
}
function onKey(k) {
  if (mode === 'play') { if (k === 'p' || k === 'P' || k === 'Escape') { paused = !paused; tapUp(); return true; } if (paused) { if (k === ' ' || k === 'Enter') paused = false; return true; } if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') { tapDown(); KEY.jump = k; return true; } if (k === 'e' || k === 'E' || k === 'Enter') { phone(true); return true; } return k.startsWith('Arrow'); }
  if (k === ' ' || k === 'Enter') { if (mode === 'title') onUI('go'); else if (mode === 'result' && R.t > .5) onUI('again'); else if (mode === 'closet') onUI('title'); return true; } if (mode === 'title' && (k === 'ArrowLeft' || k === 'ArrowRight')) { onUI('st' + clamp(selS + (k === 'ArrowLeft' ? -1 : 1), 0, 3)); return true; } if (k === 'Escape' && mode !== 'title') { onUI('title'); return true; } return false;
}
window.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') tapUp(); });
A.on = !!SV.sound; if (selS > SV.stage) selS = SV.stage; boot();
const BTN = { mat: 'stitch', q: ['#5d7f97', '#33506a'], main: ['#ff7a2f', '#a33a12'] }; // 按鈕的材質和安靜色，見 kit.js

})();
