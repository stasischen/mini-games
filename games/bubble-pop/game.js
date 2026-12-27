"use strict";(function startBubblePop() {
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
const zhContentReady = () => window.MGI18N?.contentVersions?.['bubble-pop.zh-Hant'] === 'precision-1';
const enContentReady = () => window.MGI18N?.lang !== 'en' || MGI18N.contentVersions?.['bubble-pop.en'] === 'precision-1';
// A pre-i18n page can receive this new script through the old worker.
if (!window.MGI18N?.has('bubble-pop') || MGI18N.boardLabels !== 'bubble-pop' || !zhContentReady() || !enContentReady() || !MGI18N.has('score')) {
  if (document.readyState !== 'loading') return mgLoadFailed();
  if (!window.MGI18N) document.write('<script src="../../i18n.js"><\/script>');
  if (!window.MGI18N?.has('score')) document.write('<script src="../../lang/score/zh-Hant.js"><\/script>');
  if (!window.MGI18N?.has('bubble-pop') || MGI18N.boardLabels !== 'bubble-pop' || !zhContentReady()) document.write('<script src="lang/zh-Hant.js?v=20261228j"><\/script>');
  if (!enContentReady()) document.write('<script src="lang/en.js?v=20261228j"><\/script>');
  document.addEventListener('DOMContentLoaded', startBubblePop, { once: true });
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
let covered = 'title';
window.cabinetGame = {
  state() {
    if (mode === 'play') return paused ? 'pause' : 'play';
    if (mode === 'title' || mode === 'result') return mode;
    return covered;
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
  c.font = `${w} ${size}px ${FONT}`; const out = []; for (const para of String(s).split('\n')) { let line = ''; for (const ch of para) { if (c.measureText(line + ch).width > max && line) { if ('，。！？、」：）'.includes(ch)) { line += ch; out.push(line); line = ''; continue; } out.push(line); line = ch; } else line += ch; } if (line) out.push(line); } return out;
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

// ---------- 老闆你這槍歪的 資料：槍、獎品、關卡、台詞、稱號。改字改數字就好 ----------
// 槍的歪法：q 抗議時的選項文字；n 被拆穿後的真名；s 說明
const D8 = { L: [-1, 0, '偏左', msg('d8.L')], R: [1, 0, '偏右', msg('d8.R')], U: [0, -1, '偏上', msg('d8.U')], D: [0, 1, '偏下', msg('d8.D')], UL: [-.74, -.74, '偏左上', msg('d8.UL')], UR: [.74, -.74, '偏右上', msg('d8.UR')], DL: [-.74, .74, '偏左下', msg('d8.DL')], DR: [.74, .74, '偏右下', msg('d8.DR')] };
const KINDS = {
  rec: { q: '越射越高', n: msg('kinds.rec.n') }, alt: { q: '左右輪流歪', n: msg('kinds.alt.n') }, mir: { q: '左右相反', n: msg('kinds.mir.n') }, slow: { q: '慢半拍', n: msg('kinds.slow.n') }, blank: { q: '會放空槍', n: msg('kinds.blank.n') },
  jit: { q: '準星在抖', n: msg('kinds.jit.n') }, cen: { q: '都往中間跑', n: msg('kinds.cen.n') }, str: { q: '其實沒有歪', n: msg('kinds.str.n') },
};
// ---------- 獎品：v 真正的價值（元）；t 等級；s 說明 ----------
const PRIZE = {
  eraser: { n: msg('prize.eraser.n'), v: 3, t: 0, s: msg('prize.eraser.s') }, tissue: { n: msg('prize.tissue.n'), v: 5, t: 0, s: msg('prize.tissue.s') }, keyring: { n: msg('prize.keyring.n'), v: 12, t: 0, s: msg('prize.keyring.s') }, fan: { n: msg('prize.fan.n'), v: 6, t: 0, s: msg('prize.fan.s') },
  band: { n: msg('prize.band.n'), v: 15, t: 1, s: msg('prize.band.s') }, hen: { n: msg('prize.hen.n'), v: 25, t: 1, s: msg('prize.hen.s') }, cup: { n: msg('prize.cup.n'), v: 20, t: 1, s: msg('prize.cup.s') }, taro: { n: msg('prize.taro.n'), v: 45, t: 2, s: msg('prize.taro.s') },
  onigiri: { n: msg('prize.onigiri.n'), v: 60, t: 2, s: msg('prize.onigiri.s') }, bitter: { n: msg('prize.bitter.n'), v: 55, t: 2, s: msg('prize.bitter.s') }, tang: { n: msg('prize.tang.n'), v: 80, t: 3, s: msg('prize.tang.s') }, frog: { n: msg('prize.frog.n'), v: 88, t: 3, s: msg('prize.frog.s') },
  what: { n: msg('prize.what.n'), v: 95, t: 3, s: msg('prize.what.s') }, dump: { n: msg('prize.dump.n'), v: 299, t: 4, s: msg('prize.dump.s') }, duck: { n: msg('prize.duck.n'), v: 350, t: 4, s: msg('prize.duck.s') }, dusty: { n: msg('prize.dusty.n'), v: 19, t: 5, s: msg('prize.dusty.s') },
};
const PK = Object.keys(PRIZE);
// ---------- 關卡 ----------
// cash 帶多少錢（一面牆 50，加子彈 50）；mag 歪多少；ghost 粉筆叉叉留幾個；time 每面牆幾秒（0 不限時）；tier 兌換券到幾張換哪一級
const LEVELS = [
  { id: 'school', n: msg('levels.n'), sub: msg('levels.sub'), cash: 250, mag: [54, 58], ghost: 3, time: 0, tier: [0, 300, 600, 920], cand: 5,
    walls: [{ q: 5, a: 9, p: 'grid', g: ['L', 'R'] }, { q: 7, a: 8, p: 'bob', g: ['UR', 'UL', 'DR'], ama: 1 }, { q: 8, a: 7, p: 'hide', g: ['D', 'L', 'R', 'DL'], ev: [['wipe', 3]] }, { q: 8, a: 8, p: 'mix', g: ['UL', 'DR', 'U', 'DL'], ev: [['wipe', 3], ['wipe', 7]] }] },
  { id: 'temple', n: msg('levels.n.2'), sub: msg('levels.sub.2'), cash: 250, mag: [48, 60], ghost: 1, time: 46, tier: [0, 300, 600, 850, 1100], cand: 3,
    walls: [{ q: 8, a: 8, p: 'wheel', g: ['L', 'R', 'DR', 'UL'], ev: [['wipe', 4]] }, { q: 9, a: 7, p: 'rows', g: ['rec', 'alt'], ev: [['smoke', 2], ['defl', 5]] }, { q: 8, a: 7, p: 'catwheel', g: ['blank', 'slow'], ev: [['wipe', 3], ['defl', 5]] }, { q: 9, a: 7, p: 'pops', g: ['alt', 'rec', 'U', 'DL'], ev: [['smoke', 2], ['wipe', 4], ['defl', 6]] }] },
  { id: 'sea', n: msg('levels.n.3'), sub: msg('levels.sub.3'), cash: 250, mag: [46, 64], ghost: 0, time: 40, wind: 1, tier: [0, 300, 600, 850, 1050], cand: 2,
    walls: [{ q: 8, a: 8, p: 'sway', g: ['mir', 'UR', 'DL'], ev: [['gull', 3], ['wipe', 5]] }, { q: 9, a: 8, p: 'searows', g: ['jit', 'slow', 'alt'], ev: [['wipe', 3], ['gull', 5]] }, { q: 9, a: 8, p: 'twowheel', g: ['rec', 'mir', 'blank'], ev: [['gull', 2], ['swap', 5]] }, { q: 10, a: 8, p: 'seapops', g: ['alt', 'mir', 'jit', 'cen'], ev: [['wipe', 3], ['swap', 5], ['gull', 6]] }] },
  { id: 'hell', n: msg('levels.n.4'), sub: msg('levels.sub.4'), cash: 100, mag: [44, 70], ghost: 0, time: 34, hell: 1, tier: [0, 450, 900, 1400], cand: 1, walls: [] },
];
// ---------- 台詞 ----------
const SAY = {
  hi: words('say.hi'),
  miss: words('say.miss'),
  far: words('say.far'), duck: words('say.duck'),
  hit: words('say.hit'), streak: words('say.streak'), chain: words('say.chain'), water: words('say.water'), lid: words('say.lid'),
  cat: words('say.cat'), jug: words('say.jug'), blank: words('say.blank'), slow: words('say.slow'),
  ok: words('say.ok'), okstr: words('say.okstr'), no: words('say.no'),
  wipe: words('say.wipe'), wiped: words('say.wiped'),
  butt: words('say.butt'), pot: words('say.pot'), back: words('say.back'),
  anger: words('say.anger'), kick: words('say.kick'), defl: words('say.defl'), smoke: words('say.smoke'), swap: words('say.swap'), gull: words('say.gull'),
  idle: words('say.idle'), low: words('say.low'), out: words('say.out'), broke: words('say.broke'), time: words('say.time'),
  clear: words('say.clear'), win: words('say.win'),
  kid: words('say.kid'), kidhit: words('say.kidhit'), girl: words('say.girl'), girlhit: words('say.girlhit'), boy: words('say.boy'),
  ama: words('say.ama'), note: words('say.note').map((text, i) => ({
    text, ammo: i === 0 ? 2 : 0, tickets: i === 5 ? 10 : 0
  })),
};
// ---------- 結算：獎品兌換券，老闆手寫 ----------
const RANKS = [
  ['夜市永久黑名單', r => r.kick, msg('ranks')], ['私人收藏終結者', r => r.hell && r.wall >= 9, msg('ranks.2')], ['讓老闆提早收攤', r => r.win && r.extra === 0 && r.acc >= .7, msg('ranks.3')], ['槍械鑑定師', r => r.pok >= 4 && r.pno === 0, msg('ranks.4')], ['消保官派來的', r => r.pok >= 3, msg('ranks.5')], ['專打屁股的人', r => r.butt >= 4, msg('ranks.6')], ['一串一串來', r => r.chain >= 3, msg('ranks.7')], ['什麼都怪槍', r => r.pno >= 4, msg('ranks.8')], ['鍋蓋鼓手', r => r.lid >= 4, msg('ranks.9')], ['貓的敵人', r => r.cat >= 2, msg('ranks.10')], ['弄壞保溫瓶的人', r => r.jug >= 2, msg('ranks.11')], ['打板子專家', r => r.shots >= 12 && r.acc < .25, msg('ranks.12')], ['越歪越會射', r => r.win && r.acc >= .6, msg('ranks.13')], ['提款機常客', r => r.extra >= 3, msg('ranks.14')], ['今晚的苦主', r => !r.win && !r.hell && r.wall === 0, msg('ranks.15')], ['收藏室的迷路人', r => r.hell, msg('ranks.16')], ['夜市小神槍', r => r.win, msg('ranks.17')], ['差一點點先生', () => true, msg('ranks.18')],
];
const NOTE = {
  win: words('note.win'), lose: words('note.lose'), kick: words('note.kick'), hell: words('note.hell'), broke: words('note.broke'),
};
const FINE = words('fine');

// ---------- 音效：啵、咚、叮，全部用算的 ----------
const SFX = {
  shot(p = 1) { A.hiss(.06, .5, 2600 * p, 'bandpass', 700); A.tone(520 * p, .07, .3, 'square', 130); A.tone(120, .09, .4, 'sine', 60); }, cork() { A.tone(300, .12, .3, 'sine', 700); A.hiss(.2, .16, 500, 'lowpass', 200, .05); }, cock() { A.hiss(.03, .3, 3200); A.tone(900, .03, .12, 'square', 0, .05); A.hiss(.03, .3, 2200, 'bandpass', 0, .07); }, lift() { A.tone(420, .04, .1, 'square', 560); },
  burst(p = 1) { A.hiss(.09, .8, 1800 * p, 'bandpass', 500); A.tone(300 * p, .08, .6, 'square', 70); A.tone(1300 * p, .05, .2, 'sine', 400); A.hiss(.2, .12, 5200, 'highpass', 0, .03); }, wood(p = 1) { A.tone(420 * p, .06, .35, 'triangle', 220); A.hiss(.03, .35, 1500, 'bandpass'); }, cloth() { A.hiss(.12, .35, 600, 'lowpass'); A.tone(120, .12, .3, 'sine', 70); }, ding(p = 1) { A.tone(1900 * p, .5, .2, 'sine'); A.tone(2870 * p, .35, .14, 'sine'); A.tone(4100 * p, .15, .08, 'triangle'); A.hiss(.03, .3, 5000, 'highpass'); },
  splash() { A.hiss(.3, .5, 900, 'bandpass', 2400); A.hiss(.2, .3, 400, 'lowpass', 200, .05); for (let i = 0; i < 5; i++) A.tone(500 + Math.random() * 700, .07, .1, 'sine', 1200, .05 + i * .05); }, gold() { [1047, 1319, 1568, 2093].forEach((f, i) => A.tone(f, .14, .16, 'square', 0, i * .05)); }, note() { A.hiss(.12, .25, 3000, 'bandpass', 1300); A.tone(880, .1, .15, 'triangle', 1175, .05); }, meow() { A.tone(520, .32, .22, 'sawtooth', 390, 0, null, .04); A.tone(1040, .28, .1, 'triangle', 760, .02); }, crash() { A.tone(700, .2, .3, 'square', 200); A.hiss(.3, .4, 3000, 'highpass'); A.tone(180, .3, .3, 'triangle', 90, .1); },
  yelp(p = 1) { A.tone(420 * p, .12, .3, 'sawtooth', 980 * p, 0, null, .03); A.tone(980 * p, .3, .26, 'sawtooth', 520 * p, .11, null, .06); A.hiss(.06, .5, 1400); }, boing() { for (let i = 0; i < 4; i++) A.tone(300 + i * 50, .08, .16 - i * .03, 'triangle', 560 - i * 40, i * .07); }, wipe() { if (A.gap('wp', .16)) return; A.hiss(.13, .13, 1500 + Math.random() * 900, 'bandpass', 3000); }, squeak() { A.hiss(.5, .12, 4200, 'bandpass', 2500); }, protest() { A.tone(440, .08, .26, 'square'); A.tone(660, .16, .26, 'square', 0, .09); A.hiss(.1, .3, 900, 'lowpass'); }, right() { [523, 659, 784, 1047, 1319].forEach((f, i) => A.tone(f, .2, .18, 'square', 0, i * .06)); for (let i = 0; i < 5; i++) A.hiss(.4, .08, 1100 + i * 450, 'bandpass', 0, .15 + i * .03); }, wrong() { for (let i = 0; i < 6; i++) A.tone(i % 2 ? 300 : 370, .09, .2, 'sawtooth', i % 2 ? 260 : 330, i * .1); },
  gull() { if (A.gap('gl', .6)) return; A.tone(1300, .16, .14, 'sawtooth', 900); A.tone(1400, .22, .14, 'sawtooth', 800, .2); }, fuse() { for (let i = 0; i < 10; i++) A.hiss(.05, .3, 1200 + Math.random() * 1800, 'bandpass', 0, i * .06 + Math.random() * .02); }, off() { A.tone(1200, .04, .12, 'square', 500); }, money() { A.hiss(.1, .3, 2600, 'bandpass', 1300); A.tone(1319, .06, .16, 'square', 0, .06); A.tone(1760, .16, .14, 'square', 0, .11); }, stamp() { A.tone(120, .16, .6, 'square', 60); A.hiss(.05, .5, 900, 'lowpass'); }, tear() { A.hiss(.3, .35, 2200, 'bandpass', 4200); }, count() { A.tone(990, .04, .12, 'square'); }, inflate(p = 1) { if (A.gap('if', .05)) return; A.tone(300 * p, .09, .12, 'sine', 620 * p); }, defl() { A.hiss(.7, .2, 3800, 'bandpass', 1200); A.tone(900, .6, .06, 'sawtooth', 300); }, warn() { A.tone(740, .08, .2, 'square'); A.tone(740, .08, .2, 'square', 0, .14); },
  boss(p = 1) { if (A.gap('b', .35)) return; A.talk(6, 175 * p, .13, 'sawtooth', .082); }, laugh() { for (let i = 0; i < 6; i++) A.tone(230 - i * 8, .08, .16, 'sawtooth', 170 - i * 6, i * .12); }, kid() { if (A.gap('k', .3)) return; A.talk(5, 540, .09, 'triangle', .07); }, girl() { if (A.gap('k', .3)) return; A.talk(5, 420, .09, 'triangle', .075); }, boy() { if (A.gap('k', .3)) return; A.talk(4, 230, .09, 'triangle', .09); }, ama() { A.talk(6, 330, .13, 'sawtooth', .085); },
};
// ---------- 配樂：夜市電子琴加鼓機（自己編的） ----------
const keys2 = (f, d, at, M) => { A.tone(f, d * .82, .12, 'square', 0, at, M, .01); A.tone(f * 1.006, d * .82, .1, 'sawtooth', 0, at, M); A.tone(f * 2, .07, .09, 'triangle', 0, at, M); }, brass = (f, d, at, M) => { A.tone(f, d * .7, .13, 'sawtooth', 0, at, M, .012); A.tone(f / 2, d * .7, .1, 'square', 0, at, M); }, steel = (f, d, at, M) => { A.tone(f, .4, .18, 'triangle', 0, at, M); A.tone(f * 2.76, .12, .07, 'sine', 0, at, M); A.tone(f * 2, .2, .07, 'sine', 0, at, M); };
const kick = (at, M, v = .5) => A.tone(150, .11, v, 'sine', 45, at, M), snare = (at, M, v = .26) => { A.hiss(.1, v, 1900, 'bandpass', 0, at, M); A.tone(210, .06, v * .6, 'triangle', 120, at, M); }, hat = (at, M, v = .1) => A.hiss(.03, v, 7800, 'highpass', 0, at, M), tomm = (f, at, M) => A.tone(f, .13, .3, 'sine', f * .5, at, M);
const nightB = o => (c, i, at, M, st, bar) => {
  const [r, t, f] = chord(c), fill = bar % 4 === 3 && i > 4; if (i % 2 === 0) kick(at, M, o.k || .46); else for (const q of [r, t, f]) A.tone(q * 2, st * .42, .036, 'square', 0, at, M); hat(at, M, i % 2 ? .13 : .06); hat(at + st * .5, M, .05); if (i % 4 === 2) snare(at, M); if (fill) tomm([330, 240, 170][i - 5], at + st * .5, M);
  A.tone([r, r, f, r, t, t, f, f * 2][i] / 2, st * .7, .24, o.b || 'triangle', 0, at, M); if (o.gong && i === 0 && bar % 2 === 0) { A.tone(196, .6, .14, 'triangle', 180, at, M); A.hiss(.3, .07, 2400, 'bandpass', 900, at, M); } if (o.gong && [0, 3, 6].includes(i)) tomm(120, at, M); if (o.sea && i % 8 === 0) A.hiss(st * 6, .07, 500, 'lowpass', 1500, at, M); if (o.low && i % 2) A.tone(r / 4, st * .5, .2, 'sawtooth', 0, at, M);
};
const TUNE = seq(`G4 . A4 C5 . C5 D5 .  E5 . D5 C5 . A4 G4 -  A4 . A4 C5 . A4 G4 .  E4 . . G4 . . - -  G4 . A4 C5 . C5 D5 .  E5 . G5 E5 . D5 C5 -  D5 . D5 E5 . D5 A4 .  C5 . . C5 C5 - - -
 A5 . . G5 . E5 . .  G5 . . E5 . D5 . .  E5 . D5 C5 . A4 C5 .  D5 . . . - . G4 -  A5 . . G5 . E5 . .  G5 . E5 . D5 . C5 .  A4 . C5 D5 . E5 D5 .  C5 . C5 . C5 - - -`);
const TCH = ['C', 'C', 'F', 'C', 'C', 'Am', 'G', 'C', 'F', 'C', 'Am', 'G', 'F', 'C', 'G', 'C'];
const LANT = seq(`D5 . E5 D5 . B4 A4 .  G4 . A4 B4 . . D5 .  E5 . E5 G5 . E5 D5 .  B4 . . - . . . -  A4 . B4 A4 . G4 E4 .  G4 . A4 B4 . D5 B4 .  A4 . G4 E4 . G4 A4 .  G4 . . G4 G4 - - -`), LCH = ['G', 'G', 'C', 'G', 'Am', 'G', 'D', 'G'];
const WAVE = seq(`E5 . . D5 . . C5 .  A4 . C5 . . G4 . .  F4 . A4 C5 . . D5 .  C5 . . . - . . -  E5 . . D5 . . C5 .  E5 . G5 . . E5 . .  D5 . . C5 . A4 B4 .  C5 . . - . C5 - -`), WCH = ['C', 'Am', 'F', 'C', 'C', 'Em', 'G', 'C'];
const HELL = seq(`A4 . A4 C5 . A4 G#4 .  A4 . E5 . D#5 . E5 -  F5 . E5 D5 . C5 B4 .  A4 . B4 . G#4 . E4 -  A4 . A4 C5 . E5 A5 .  G#5 . E5 . B4 . D5 -  C5 . B4 A4 . B4 G#4 .  A4 . A4 . A4 - - -`), HCH = ['Am', 'Am', 'Dm', 'E', 'Am', 'E', 'E', 'Am'];
const SONGS = { title: { bpm: 132, lead: TUNE, chords: TCH, inst: keys2, back: nightB({}) }, school: { bpm: 126, lead: TUNE, chords: TCH, inst: steel, back: nightB({ k: .38 }) }, temple: { bpm: 134, lead: LANT, chords: LCH, inst: (f, d, at, M) => suona(f, d, at, M), back: nightB({ gong: 1 }) }, sea: { bpm: 116, lead: WAVE, chords: WCH, inst: steel, back: nightB({ sea: 1, k: .36 }), swing: .16 }, hell: { bpm: 150, lead: HELL, chords: HCH, inst: brass, back: nightB({ low: 1, b: 'sawtooth' }) } };

// ---------- 圖：老闆、歪槍、氣球、獎品，全部用程式畫 ----------
const hs = n => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };
const kit2 = g => ({ I: (f, w = 2.4) => ink(f, w, INK, g), L: (p, w, c = INK) => line(p, w, c, g), E: (x, y, a, b = a, r = 0) => el(x, y, a, b, r, g), R: (x, y, w, h, r = 2) => rr(x, y, w, h, r, g), P: p => poly(p, g), C: (d, f, w = 2.4) => { g.beginPath(); g.moveTo(d[0], d[1]); for (let i = 2; i < d.length; i += 6) g.bezierCurveTo(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5]); g.closePath(); if (f !== undefined) ink(f, w, INK, g); }, S: (d, w, c = INK) => { g.beginPath(); g.moveTo(d[0], d[1]); for (let i = 2; i < d.length; i += 4) g.quadraticCurveTo(d[i], d[i + 1], d[i + 2], d[i + 3]); g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); }, sh: (x, y, a, b, r = 0, c = 'rgba(255,255,255,.7)') => { el(x, y, a, b, r, g); g.fillStyle = c; g.fill(); } });
const SKIN = '#e9ab72', SHIRT = '#ffc83a';
// 手：pose thumb 比讚、open 攤手、fist、point。原點在手腕，手往上
function handArt(g, pose, sk = SKIN) {
  const { I, R, E, L, P } = kit2(g); if (pose === 'thumb') { g.save(); g.rotate(-.12); R(-7, -32, 13, 24, 6.5); I(sk, 2.8); g.restore(); R(-14, -15, 27, 23, 9); I(sk, 2.8); for (let i = 0; i < 3; i++) L([[2, -8 + i * 6], [11, -8 + i * 6]], 2); return; }
  if (pose === 'point') { R(-4, -30, 9, 22, 4.5); I(sk, 2.6); R(-11, -13, 23, 19, 8); I(sk, 2.6); L([[1, -6], [8, -6]], 1.8); L([[1, 0], [8, 0]], 1.8); return; }
  if (pose === 'open') { for (const [x, r] of [[-9, -.5], [-3.4, -.16], [3, .14], [9, .46]]) { g.save(); g.translate(x, -8); g.rotate(r); R(-3.2, -15, 6.6, 18, 3.3); I(sk, 2.4); g.restore(); } g.save(); g.translate(-11, 0); g.rotate(-1.1); R(-3, -12, 6.4, 15, 3.2); I(sk, 2.4); g.restore(); E(0, 0, 11.5, 10); I(sk, 2.4); g.fillStyle = sk; g.fillRect(-9, -7, 18, 8); return; }
  E(0, -2, 12, 11); I(sk, 2.6); for (let i = 0; i < 3; i++) L([[-5 + i * 5, -9], [-5 + i * 5, -4]], 1.8);
}
// 老闆的頭：眼鏡歪、髮線歪、笑也歪。頭中心在原點，寬約 64
function bossHead(g, o = {}) {
  const { I, L, E, R, C, S, sh } = kit2(g), m = o.mood || 'smug', t = o.t || 0, lk = o.look || 0, ly = o.lookY || 0; g.save(); g.rotate(-.12 + (o.tilt || 0));
  for (const s of [-1, 1]) { E(s * 31, 4, 7, 9); I(SKIN, 2.8); S([s * 32, 0, s * 35, 4, s * 31, 8], 1.8, '#a8633a'); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { E(s * (29 + i * 1.5), -8 - i * 5, 5.4, 5); I('#2b2036', 2.2); }
  C([-24, -20, -20, -40, 20, -40, 25, -18, 34, 0, 40, 32, 0, 33, -40, 32, -34, 0, -24, -20], SKIN, 3.2); E(6, 24, 20, 7); g.fillStyle = 'rgba(70,60,90,.2)'; g.fill(); sh(12, -27, 6, 3, .3); for (const s of [-1, 1]) sh(s * 21, 11, 6, 4, 0, 'rgba(240,80,70,.35)');
  // 三根頭髮，很努力
  const hb = Math.sin(t * 3) * 1.5 + (o.hair || 0) * 12; for (let i = 0; i < 4; i++) S([-27 + i, -15 - i * 3, -8 + i * 3, -44 + i * 3 - (o.hair || 0) * 16, 24 + i * 2, -21 - i * 2 + (i % 2 ? hb : -hb * .4)], 2.6, '#2b2036');
  // 眼睛：在厚鏡片裡放大
  g.save(); g.translate(1, -3); g.rotate(.2 + (o.gl || 0)); const wide = ['shock', 'yelp', 'angry'].includes(m), EX = [-13.5, 14];
  EX.forEach((x, i) => { const rx = 12.6, ry = i ? 11 : 12.4; R(x - rx, -ry, rx * 2, ry * 2, 7); g.fillStyle = '#eef9ff'; g.fill(); g.save(); R(x - rx, -ry, rx * 2, ry * 2, 7); g.clip();
    if (m === 'laugh' || m === 'happy') { S([x - 7, 3, x, -7, x + 7, 3], 3.2); } else if (m === 'yelp') { L([[x - 6, -5], [x + (i ? -3 : 4), 0], [x - 6, 5]].map(([a, b]) => [i ? 2 * x - a : a, b]), 3.4); } else if (m === 'cry') { S([x - 7, 0, x, 6, x + 7, 0], 3); sh(x, 9, 4, 6, 0, '#6cc7f5'); } else { const px = x + lk * 5, py = ly * 5 + (m === 'smug' ? 1.5 : 0); E(px, py, wide ? 3.6 : 5.4, wide ? 4 : 6); g.fillStyle = INK; g.fill(); sh(px + 1.8, py - 2.4, 1.7, 1.9, 0, '#fff'); if (m === 'smug' || m === 'inno') { g.fillStyle = SKIN; g.fillRect(x - 14, -14, 28, m === 'smug' ? 10.5 : 7); L([[x - 13, m === 'smug' ? -3.6 : -7], [x + 13, m === 'smug' ? -3.6 : -7]], 2.2); } if (m === 'angry') { g.fillStyle = SKIN; g.beginPath(); g.moveTo(x - 14, i ? -4 : -14); g.lineTo(x + 14, i ? -14 : -4); g.lineTo(x + 14, -16); g.lineTo(x - 14, -16); g.fill(); L([[x - 13, i ? -4 : -13], [x + 13, i ? -13 : -4]], 2.6); } }
    g.restore(); R(x - rx, -ry, rx * 2, ry * 2, 7); g.strokeStyle = INK; g.lineWidth = 4.4; g.stroke(); L([[x - 8, -ry + 5], [x - 4, -ry + 4]], 2.4, '#fff'); });
  L([[-1.5, -2], [2, -2]], 4.4); R(-3, -5, 7, 6, 1); I('#fff', 1.6); L([[-26, -2], [-32, -4]], 3.4); L([[26, -2], [32, -1]], 3.4); g.restore();
  const by = m === 'shock' || m === 'yelp' || m === 'cry' ? -7 : 0; S([-24, -17 + by, -16, -24 + by, -7, m === 'angry' ? -14 : -19 + by], 4.4, '#2b2036'); S([10, m === 'angry' ? -13 : -20 + by, 18, -23 + by - (m === 'smug' ? 4 : 0), 26, -14 + by], 4.4, '#2b2036');
  E(2, 10, 8, 6.4); I('#dd8f55', 2.4); sh(0, 8, 2.4, 1.6);
  const q = o.talk ? Math.abs(Math.sin(t * 15)) : 0; // 嘴
  if (m === 'yelp' || m === 'shock') { E(5, 23, 8, 7 + q * 2); I('#7c1530', 2.6); E(5, 27, 5, 3); g.fillStyle = '#ff7f8f'; g.fill(); } else if (m === 'cry') { S([-6, 26, 4, 17, 14, 26], 3.2); } else if (m === 'inno') { E(7, 21, 3.6 + q, 3.6 + q * 2); I('#7c1530', 2.4); } else if (m === 'angry') { S([-8, 24, -3, 18, 2, 23, 7, 27, 13, 20], 3.2); if (q) { E(4, 22, 7, 3 + q * 4); I('#7c1530', 2.4); } }
  else { g.beginPath(); g.moveTo(-10, 18); g.quadraticCurveTo(8, 26, 20, 11); g.quadraticCurveTo(19, 27 + q * 6 + (m === 'laugh' ? 6 : 0), 4, 28 + q * 6 + (m === 'laugh' ? 5 : 0)); g.quadraticCurveTo(-6, 26, -10, 18); g.closePath(); I('#fff', 2.6); L([[-2, 21], [-1, 26]], 1.5); g.save(); g.translate(8, 21); R(-3.2, -2.8, 6.6, 6.6, 1.5); I('#ffb52e', 1.6); g.restore(); if (Math.sin(t * 1.7) > .93) { g.save(); g.translate(10, 21); g.rotate(t * 3); g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(Math.cos(i * TAU / 8) * (i % 2 ? 2 : 9), Math.sin(i * TAU / 8) * (i % 2 ? 2 : 9)); g.closePath(); I('#fff', 1.2); g.restore(); } }
  if (o.sweat || m === 'shock') { sh(-30, -20, 4, 6.4, -.4, '#7fd0f5'); sh(33, -12, 3.4, 5.4, .4, '#7fd0f5'); } if (m === 'angry' || o.red) { g.save(); g.translate(24, -30); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * 1.571 + .4); g.beginPath(); g.arc(6, 6, 4.4, Math.PI, Math.PI * 1.5); g.strokeStyle = '#ff2f4f'; g.lineWidth = 3; g.stroke(); g.restore(); } g.restore(); } g.restore();
}
const flower = (g, x, y, r, c = '#ef3340') => { for (let i = 0; i < 5; i++) { el(x + Math.cos(i * 1.257) * r, y + Math.sin(i * 1.257) * r, r * .72, r * .72, 0, g); g.fillStyle = c; g.fill(); } el(x, y, r * .5, r * .5, 0, g); g.fillStyle = '#fff3c0'; g.fill(); };
function limb(g, p, c1, w = 17, cut = .5) { const [a, b, c] = p; line(p, w + 5.4, INK, g); line(p, w, SKIN, g); const m = [lerp(a[0], b[0], cut), lerp(a[1], b[1], cut)]; line([a, m], w + 8.4, INK, g); line([a, m], w + 3, c1, g); }
// 老闆正面：原點在腰（攤位檯面），高約 135。arms: hip thumb shrug cover up point rub
function bossFront(g, o = {}) {
  const { I, L, E, R, C, P, S } = kit2(g), t = o.t || 0, a = o.arms || 'hip', br = Math.sin(t * 2.4) * 1.2; g.save(); g.rotate(o.lean === undefined ? .05 : o.lean); const arm = (p, pose, rot = 0, sx = 1) => { limb(g, p, SHIRT); g.save(); g.translate(p[2][0], p[2][1]); g.rotate(rot); g.scale(sx, 1); handArt(g, pose); g.restore(); };
  if (a === 'shrug') { arm([[-34, -56], [-58, -34], [-70, -58]], 'open', -.7); arm([[34, -56], [58, -34], [70, -58]], 'open', .7, -1); } if (a === 'thumb') arm([[-34, -54], [-58, -32], [-34, -14]], 'fist'); if (a === 'hip' || a === 'point' || a === 'cover') arm([[-34, -54], [-60, -34], [-38, -12]], 'fist'); if (a === 'hip' || a === 'rub') { if (a === 'hip') arm([[34, -54], [60, -34], [38, -12]], 'fist'); }
  if (a === 'up') { const w = Math.sin(t * 22) * 6; arm([[-34, -54], [-60, -70], [-54 + w, -108]], 'open', -.2); arm([[34, -54], [60, -70], [54 + w, -108]], 'open', .2, -1); }
  C([-26, -66, -52, -60, -50, -20, -50, 6, -50, 6, 50, 6, 50, 6, 50, -20, 52, -60, 26, -66, 10, -72, -10, -72, -26, -66], SHIRT, 3.4); g.save(); C([-26, -66, -52, -60, -50, -20, -50, 6, -50, 6, 50, 6, 50, 6, 50, -20, 52, -60, 26, -66, 10, -72, -10, -72, -26, -66]); g.clip(); for (const [x, y, r, c] of [[-34, -44, 7, 0], [-20, -16, 6, 1], [30, -40, 7, 1], [36, -10, 6, 0], [-42, -8, 5, 1], [16, -20, 5, 0]]) flower(g, x, y, r, c ? '#2f62e0' : '#ef3340');
  E(4, -8 + br * .4, 34, 24); g.fillStyle = 'rgba(180,90,0,.13)'; g.fill(); L([[2, -60], [4, 8]], 2); for (let i = 0; i < 3; i++) { E(3, -40 + i * 17, 2.3); I('#fff', 1.4); } g.restore(); P([[-12, -70], [2, -48], [16, -70]]); I(SKIN, 2.4); // 毛巾、霹靂腰包、名牌
  g.save(); g.translate(0, br * .3); for (const s of [-1, 1]) { P([[s * 12, -74], [s * 28, -68], [s * 27, -24], [s * 14, -24]]); I('#fff', 2.8); L([[s * 14.6, -32], [s * 26.4, -32]], 3, '#ff5a8c'); L([[s * 14.6, -38], [s * 26.4, -38]], 1.6, '#ff5a8c'); } g.restore(); g.save(); g.translate(-34, -28); g.rotate(-.22); R(-13, -8, 26, 16, 2); I('#fff', 2); T(msg('bossFront'), 0, .6, 10.5, { fill: '#d11f3a' }, g); g.restore(); L([[-50, -2], [50, -2]], 9); L([[-49, -2], [49, -2]], 4, '#33406a'); R(-6, -11, 36, 19, 5); I('#33406a', 2.8); L([[-2, -5], [26, -5]], 1.8, '#ffd23f'); if (o.wad) for (let i = 0; i < 3; i++) { g.save(); g.translate(4 + i * 7, -13); g.rotate(-.2 + i * .2); R(-6, -9, 13, 16, 1); I('#ff9fb8', 1.6); g.restore(); }
  g.save(); g.translate((o.hx || 0), -93 + br + (o.hy || 0)); bossHead(g, o); g.restore();
  if (a === 'thumb') arm([[34, -54], [62, -40], [64, -72]], 'thumb', .1); if (a === 'point') { arm([[34, -54], [58, -44], [66, -70]], 'point', .5); } if (a === 'cover') arm([[34, -54], [48, -48], [22, -74]], 'fist', -.6); if (a === 'rub') { const w = Math.sin(t * 9) * 4; arm([[-34, -54], [-46, -26], [-8 + w, -24]], 'fist', .9); arm([[34, -54], [46, -26], [12 - w, -28]], 'fist', -.9); } g.restore();
}
// 老闆背面：站在紅塑膠椅上擦板子。原點在屁股中心
function bossBack(g, o = {}) {
  const { I, L, E, R, C, P, S } = kit2(g), t = o.t || 0, w = o.w || 0, j = o.yelp || 0, st = Math.sin(t * 13) * (j ? 7 : 0); g.save();
  for (const s of [-1, 1]) { const kx = s * 20 + st * s, fy = 78 - (j ? Math.abs(st) * 1.5 : 0); line([[s * 17, 26], [kx, fy]], 20, INK, g); line([[s * 17, 26], [kx, fy]], 14.6, SKIN, g); R(kx - 12, fy - 2, 24, 9, 4); I('#2f62e0', 2.4); if (!j) for (let i = 0; i < 3; i++) L([[kx - 5 + i * 5, 48 + i * 3], [kx - 3 + i * 5, 52 + i * 3]], 1.2, '#7a4522'); }
  if (o.stool) { P([[-32, 88], [32, 88], [38, 130], [28, 130], [24, 100], [-24, 100], [-28, 130], [-38, 130]]); I('#ef2f4a', 3); E(0, 87, 34, 7); I('#ff5a70', 3); }
  const aL = j ? [[-34, -62], [-60, -74], [-56 + st, -108]] : [[-34, -60], [-56, -44], [-44, -20]], aR = j ? [[34, -62], [60, -74], [56 + st, -108]] : [[34, -62], [58, -78], [54 + w * 26, -104 + Math.abs(w) * 8]]; limb(g, aL, SHIRT); limb(g, aR, SHIRT); for (const [p, r] of [[aL, j ? -.3 : 2.6], [aR, .2]]) { g.save(); g.translate(...p[2]); g.rotate(r); handArt(g, j ? 'open' : 'fist'); g.restore(); } if (!j && !o.noRag) { g.save(); g.translate(...aR[2]); g.rotate(w * .5); C([-20, -14, -8, -22, 10, -12, 20, -16, 24, 0, 16, 10, 14, 12, 0, 8, -10, 16, -18, 10, -24, 0, -18, -8, -20, -14], '#8fe0f0', 2.6); L([[-10, -6], [8, -4]], 1.6, '#fff'); g.restore(); }
  C([-28, -74, -52, -66, -48, -30, -44, -8, -20, 2, 20, 2, 44, -8, 48, -30, 52, -66, 28, -74, 10, -80, -10, -80, -28, -74], SHIRT, 3.4); for (const [x, y, r, c] of [[-26, -50, 7, 0], [22, -56, 6, 1], [28, -26, 7, 0], [-28, -20, 6, 1], [0, -34, 6, 0]]) flower(g, x, y, r, c ? '#2f62e0' : '#ef3340');
  // 褲子：不小心補了一塊很像靶的布
  const bo = j ? Math.sin(t * 30) * 2 : Math.sin(t * 5) * 2.4, sx = j ? 1 + Math.sin(t * 40) * .05 : 1; g.save(); g.translate(bo, 0); g.scale(sx, 1 / sx); const pant = o.boxer ? '#fff' : '#b99a5e'; C([-38, -14, -52, 10, -44, 34, -34, 38, -20, 42, -4, 40, 0, 30, 4, 40, 20, 42, 34, 38, 44, 34, 52, 10, 38, -14, 20, -8, -20, -8, -38, -14], pant, 3.4); if (o.boxer) for (const [x, y] of [[-26, 4], [-14, 24], [16, 2], [28, 20], [-34, 24], [2, 12]]) { g.save(); g.translate(x, y); g.scale(.8, .8); g.beginPath(); g.moveTo(0, 6); g.bezierCurveTo(-12, -3, -5, -10, 0, -4); g.bezierCurveTo(5, -10, 12, -3, 0, 6); g.fillStyle = '#ff3d7f'; g.fill(); g.restore(); }
  L([[0, -6], [0, 29]], 2.2); if (!o.boxer) { E(18, 13, 14, 14); I('#fff', 2.4); E(18, 13, 9.4, 9.4); g.fillStyle = '#ef3340'; g.fill(); E(18, 13, 4.6, 4.6); g.fillStyle = '#fff'; g.fill(); E(18, 13, 1.8); g.fillStyle = '#ef3340'; g.fill(); for (let i = 0; i < 8; i++) { const a = i * .785; L([[18 + Math.cos(a) * 12.4, 13 + Math.sin(a) * 12.4], [18 + Math.cos(a) * 16.6, 13 + Math.sin(a) * 16.6]], 1.5); } } g.restore(); L([[-42, -10], [42, -10]], 9); L([[-41, -10], [41, -10]], 4, '#33406a');
  if (o.pot) { g.save(); g.translate(bo, 10); E(0, 0, 38, 36); I('#c9d2de', 3.6); E(0, 0, 28, 26); g.strokeStyle = '#8b97aa'; g.lineWidth = 2.4; g.stroke(); E(0, 0, 7); I('#3a3140', 2.4); S([-24, -14, -16, -26, -2, -27], 3.4, '#fff'); g.restore(); }
  g.save(); g.translate(0, -100); g.rotate(-.1 + (j ? Math.sin(t * 26) * .12 : 0)); for (const s of [-1, 1]) { E(s * 28, 4, 6, 8); I(SKIN, 2.6); } C([-24, -16, -20, -36, 20, -36, 24, -16, 32, 2, 34, 26, 0, 27, -34, 26, -32, 2, -24, -16], SKIN, 3.2); C([-31, 0, -36, 28, 36, 28, 31, 0, 24, 10, -24, 10, -31, 0], '#2b2036', 2.6); for (let i = 0; i < 4; i++) S([-27, -8 - i * 3, -6 + i * 4, -38 + i * 2 - j * 10, 26, -12 - i * 3], 2.6, '#2b2036'); L([[-30, -2], [-34, 0]], 3.4); L([[30, 0], [34, 2]], 3.4); R(-22, 22, 44, 10, 4); I('#fff', 2.6); g.restore(); g.restore();
}
// ---------- 槍：從後面看，槍口在上。bend 是槍口歪多少（-1..1, -1..1） ----------
function gunArt(g, o = {}) {
  const { I, L, E, R, P, C, S } = kit2(g), [bx, by] = o.bend || [0, 0], c = o.c || GUNC[0], mx = bx * 13, my = -104 - by * -8; // 槍口
  g.beginPath(); g.moveTo(-13, 0); g.bezierCurveTo(-12, -44, -9 + mx * .1, -66, -8 + mx, my); g.lineTo(8 + mx, my); g.bezierCurveTo(9 + mx * .1, -66, 12, -44, 13, 0); g.closePath(); I(c[1], 3.4); S([-4, -8, -3.4, -56, -2.6 + mx, my + 6], 3, 'rgba(255,255,255,.55)');
  for (const [y, w] of [[-34, 14], [-72, 11]]) { const x = y < -60 ? mx * .25 : 0; g.save(); g.translate(x, y); g.rotate(-.1); R(-w, -6, w * 2, 12, 2); I('#e9e2d0', 2.4); L([[-w + 3, -2], [w - 4, -1]], 1.2, '#b7ad95'); g.restore(); } R(-10 + mx, my - 6, 20, 12, 4); I('#ff7a1f', 3); E(mx, my - 5, 5.4, 2.6); I('#2a1712', 1); g.save(); g.translate(mx, my - 8); g.rotate(-.14); P([[-3, 0], [3, 0], [1.6, -10], [-1.6, -10]]); I('#ef3340', 2); g.restore();
  R(-20, -8, 40, 50, 9); I(c[0], 3.4); R(-14, -2, 28, 14, 3); I('#fff', 2.2); T(o.txt || msg('gunArt'), 0, 5.6, 10.5, { fill: '#d11f3a', max: 25 }, g); E(0, 27, 7.5); I(c[1], 2.4); L([[-4, 27], [4, 27]], 2); C([-20, 36, -26, 60, -30, 80, -26, 110, -10, 116, 10, 116, 26, 110, 30, 80, 26, 60, 20, 36], c[0], 3.4); L([[-14, 52], [14, 52]], 2.2, 'rgba(40,20,20,.4)'); L([[-16, 60], [16, 60]], 2.2, 'rgba(40,20,20,.4)');
}
const GUNC = [['#25b8c9', '#6fe0e6'], ['#8f5be8', '#c5a4ff'], ['#ff5b9a', '#ffb0cf'], ['#5bc04a', '#b2ec94'], ['#ff9d2e', '#ffd48a'], ['#4a7cf0', '#a8c6ff'], ['#e9493f', '#ffa79c'], ['#e8c21f', '#fff0a0']];
// ---------- 氣球：圓心在原點，半徑 26 ----------
const BC = [['#ff4d8f', '#ff96bd', '#c81f60'], ['#36c6e8', '#97e8f8', '#1488a8'], ['#ffc629', '#ffe891', '#d08a00'], ['#5fce57', '#aeefa2', '#2f8f33'], ['#a06bf0', '#cdb0ff', '#6b38ba'], ['#ff7a3a', '#ffba93', '#c84710']];
function balArt(g, c, k) {
  const { I, E, P, sh, C, S, L } = kit2(g), q = k === 'water' ? ['#4aa8ff', '#b7e2ff', '#1c62b8'] : k === 'gold' ? ['#ffd22e', '#fff3a8', '#c98a00'] : BC[c]; P([[-6, 33], [0, 24], [6, 33], [0, 31]]); I(q[2], 2.4); C([0, 28, -22, 26, -28, 6, -26, -6, -24, -30, 24, -30, 26, -6, 28, 6, 22, 26, 0, 28], q[0], 3.2); g.save(); C([0, 28, -22, 26, -28, 6, -26, -6, -24, -30, 24, -30, 26, -6, 28, 6, 22, 26, 0, 28]); g.clip(); E(8, 14, 26, 22); g.fillStyle = 'rgba(60,0,60,.13)'; g.fill(); if (k === 'water') { g.beginPath(); g.moveTo(-30, 4); g.quadraticCurveTo(-14, -4, 0, 4); g.quadraticCurveTo(14, 12, 30, 4); g.lineTo(30, 34); g.lineTo(-30, 34); g.closePath(); g.fillStyle = '#1f7ae0'; g.fill(); S([-30, 4, -14, -4, 0, 4, 14, 12, 30, 4], 2.6, '#d8f2ff'); } g.restore();
  g.save(); g.rotate(-.5); sh(-3, -17, 8, 4.4, 0, q[1]); g.restore(); sh(-15, -2, 2.4, 3.4, .3, q[1]); if (k === 'water') T(msg('balArt'), 1, 13, 14, { fill: '#fff' }, g); if (k === 'gold') { g.beginPath(); for (let i = 0; i < 10; i++) g.lineTo(Math.cos(i * TAU / 10 - 1.57) * (i % 2 ? 6 : 13), 3 + Math.sin(i * TAU / 10 - 1.57) * (i % 2 ? 6 : 13)); g.closePath(); I('#ff7a1f', 2.2); } if (k === 'note') { g.save(); g.translate(1, 5); g.rotate(-.2); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(-9, -8, 18, 16); L([[-6, -3], [6, -3]], 1.6, 'rgba(60,20,60,.5)'); L([[-6, 2], [3, 2]], 1.6, 'rgba(60,20,60,.5)'); g.restore(); }
}
const balB = (c, k) => bake(`bal${k}${c}`, 64, 74, g => { g.translate(0, -1); balArt(g, c, k); }, 3);
const lidB = () => bake('lid', 72, 72, g => { const { I, E, S, L } = kit2(g); E(0, 2, 30); I('#aab6c8', 3.4); E(0, 0, 30); I('#d5dde8', 3.4); E(0, 0, 22); g.strokeStyle = '#93a0b5'; g.lineWidth = 2.6; g.stroke(); S([-22, -10, -14, -24, 2, -24], 4, '#fff'); E(0, 0, 8); I('#3a3140', 2.8); E(-2, -2, 2.4); g.fillStyle = '#fff'; g.fill(); L([[-13, 14], [-9, 18]], 2, '#93a0b5'); }, 3);
const jugB = () => bake('jug', 60, 84, g => { const { I, R, L, S } = kit2(g); S([16, -10, 30, 0, 16, 16], 9); S([16, -10, 30, 0, 16, 16], 4, '#ff5a8c'); R(-17, -22, 34, 54, 8); I('#ff5a8c', 3.2); R(-17, 0, 34, 16, 0); I('#fff', 2.2); T(msg('jugb'), 0, 8.6, 9.6, { fill: '#d11f3a' }, g); R(-13, -34, 26, 14, 5); I('#fff', 3); L([[-10, -16], [-10, -6]], 3, 'rgba(255,255,255,.7)'); }, 3);
function catArt(g, o = {}) { const { I, E, P, S, L, C } = kit2(g), t = o.t || 0, a = o.mad; g.save(); g.scale(1, 1 + Math.sin(t * 2.2) * .03); S([24, 14, 42, 10, 34, -6 + Math.sin(t * 2) * 4], 10); S([24, 14, 42, 10, 34, -6 + Math.sin(t * 2) * 4], 5, '#ff9f45'); C([-30, 18, -34, -8, 10, -18, 28, 2, 36, 18, 20, 20, -30, 18], '#ff9f45', 3); for (const x of [2, 11, 20]) S([x, -7 + x * .15, x + 2, 0, x, 5], 2.6, '#d1701c'); for (const s of [-1, 1]) { P([[-20 + s * 13, -8], [-20 + s * 11, -22], [-20 + s * 3, -13]]); I('#ff9f45', 2.6); } E(-20, 0, 15, 13); I('#ffb263', 2.8); if (a) for (const s of [-1, 1]) { E(-20 + s * 6, -2, 4.4, 4.8); I('#d9ff7a', 1.8); L([[-20 + s * 6, -5], [-20 + s * 6, 1]], 2.2); } else for (const s of [-1, 1]) S([-20 + s * 6 - 3.4, -2, -20 + s * 6, 2, -20 + s * 6 + 3.4, -2], 2); P([[-22, 3], [-18, 3], [-20, 5.4]]); I('#ff6f8f', 1); for (const s of [-1, 1]) L([[-20 + s * 8, 5], [-20 + s * 17, 4 + s]], 1.2); g.restore(); }
function gullArt(g, o = {}) { const { I, E, P, S, C } = kit2(g), f = Math.sin((o.t || 0) * 11); P([[-20, 2], [-36, -3], [-34, 8]]); I('#fff', 2.4); C([-24, 2, -14, -14, 14, -14, 24, -4, 26, 12, -10, 16, -24, 2], '#fff', 2.8); g.save(); g.translate(-2, -4); g.scale(1, f); C([-10, 0, -18, -26, -30, -38, -40, -38, -26, -26, 4, -22, 12, 0], '#c4cddc', 2.6); g.restore(); E(24, -8, 10, 9); I('#fff', 2.6); E(27, -10, 2.2, 2.6); g.fillStyle = INK; g.fill(); S([23, -15, 27, -14, 31, -13], 2.4); P([[32, -9], [45, -4], [32, -2]]); I('#ffb52e', 2.2); }
// ---------- 獎品，畫在 48x48 裡面 ----------
function prizeArt(g, k) {
  const { I, L, E, R, P, C, S, sh } = kit2(g), eye = (x, y, r = 2) => { E(x, y, r); g.fillStyle = INK; g.fill(); sh(x + r * .35, y - r * .35, r * .35, r * .35, 0, '#fff'); };
  switch (k) {
    case 'eraser': g.save(); g.rotate(-.25); R(-20, -9, 40, 20, 3); I('#fff'); R(-20, -9, 26, 20, 3); I('#2f62e0'); L([[-20, -2], [6, -2]], 3, '#fff'); g.restore(); L([[12, 18], [18, 16], [20, 19]], 2, '#888'); break;
    case 'tissue': R(-20, -8, 40, 24, 3); I('#ff9fc4'); T(msg('prizeArt'), 0, 6, 10, { fill: '#fff', st: INK, lw: 2.4 }, g); C([-10, -8, -16, -26, -2, -18, 0, -24, 6, -30, 12, -18, 10, -8], '#fff'); break;
    case 'keyring': E(-6, -11, 10); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#c9d2de'; g.stroke(); L([[0, -3], [6, 5]], 4); E(9, 12, 11, 10); I('#ffd23f'); eye(5, 11, 1.8); eye(13, 11, 1.8); S([6, 16, 9, 18, 12, 16], 1.8); break;
    case 'fan': L([[0, 8], [0, 24]], 7); L([[0, 8], [0, 24]], 3, '#fff'); E(0, -6, 20, 18); I('#7be0b0'); E(0, -6, 14, 12); I('#fff', 1.6); T(msg('prizeArt.2'), 0, -5, 15, { fill: '#ef3340' }, g); break;
    case 'band': g.beginPath(); g.arc(0, 14, 19, Math.PI, TAU); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#ff4d8f'; g.stroke(); for (const s of [-1, 1]) { L([[s * 8, -3], [s * 12, -14]], 2.4); g.save(); g.translate(s * 13, -18); g.beginPath(); for (let i = 0; i < 10; i++) g.lineTo(Math.cos(i * TAU / 10 - 1.57) * (i % 2 ? 4 : 8.4), Math.sin(i * TAU / 10 - 1.57) * (i % 2 ? 4 : 8.4)); g.closePath(); I('#ffe14d', 2); g.restore(); } break;
    case 'hen': C([-10, 20, -22, 6, -12, -4, -6, -8, -8, -26, 10, -26, 8, -10, 16, 2, 18, 14, 8, 20], '#ffe14d'); for (const x of [-4, 1, 6]) { E(x, -22, 3.4, 4); I('#ef3340', 1.8); } eye(-1, -13, 2.6); eye(7, -14, 2.6); P([[2, -9], [16, -8], [4, -2]]); I('#ff8a2e', 2); L([[-4, 20], [-6, 25]], 2.4); L([[4, 20], [6, 25]], 2.4); break;
    case 'cup': P([[-14, -16], [14, -16], [10, 18], [-10, 18]]); I('#8fe0f0'); R(-16, -20, 32, 7, 3); I('#fff'); eye(-5, -3); eye(5, -3); S([-4, 4, 0, 1, 4, 4], 2); for (const [x, y] of [[-13, 12], [14, 16], [-6, 23]]) sh(x, y, 2.4, 3.4, 0, '#2f8fe0'); break;
    case 'taro': C([0, -20, 20, -18, 22, 20, 0, 21, -22, 20, -20, -18, 0, -20], '#b48ad6'); for (let i = 0; i < 6; i++) L([[-10 + i * 4, -12 + (i % 3) * 12], [-7 + i * 4, -12 + (i % 3) * 12]], 1.6, '#7c4fa8'); S([0, -20, -4, -27, -12, -26], 4, '#4a9a3f'); S([0, -20, 4, -28, 12, -25], 4, '#4a9a3f'); L([[-10, -1], [-3, -1]], 2.6); L([[4, -1], [11, -1]], 2.6); S([-4, 9, 1, 6, 6, 9], 2); for (const s of [-1, 1]) S([s * 18, 2, s * 25, 6, s * 23, 12], 3.4); break;
    case 'onigiri': for (const s of [-1, 1]) { S([s * 5, 8, s * 10, 16, s * 6, 24], 4); L([[s * 6, 24], [s * 12, 24]], 4); } C([0, -24, 8, -24, 20, 2, 16, 9, 10, 12, -10, 12, -16, 9, -20, 2, -8, -24, 0, -24], '#fff'); R(-7, 0, 14, 12, 1); I('#2f4a3a', 2); eye(-6, -7); eye(6, -7); E(0, -3, 2.6, 1.8); g.fillStyle = '#ff6f8f'; g.fill(); break;
    case 'bitter': g.save(); g.rotate(.2); C([0, -24, 14, -20, 14, 16, 0, 23, -14, 16, -14, -20, 0, -24], '#7fcf5f'); for (const x of [-7, 7]) for (let i = 0; i < 5; i++) { E(x + (i % 2) * 1.5, -13 + i * 7, 2.6, 3); I('#a5e58a', 1.2); } eye(-3, -6, 2.4); eye(5, -6, 2.4); S([-5, 6, 1, -1, 7, 6], 2.4); sh(-5, 0, 1.6, 3, 0, '#4ab8f0'); L([[0, -23], [2, -28]], 4, '#4a7a30'); g.restore(); break;
    case 'tang': E(0, 2, 21, 19); I('#fff'); E(4, 12, 14, 7); g.fillStyle = 'rgba(255,120,160,.25)'; g.fill(); L([[-12, -7], [-3, -3]], 3.4); L([[13, -7], [4, -3]], 3.4); eye(-6, 1, 2.6); eye(7, 1, 2.6); S([-6, 12, 0, 6, 7, 12], 2.8); g.save(); g.translate(15, -14); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * 1.571); g.beginPath(); g.arc(4, 4, 3, Math.PI, Math.PI * 1.5); g.strokeStyle = '#ef3340'; g.lineWidth = 2.4; g.stroke(); g.restore(); } g.restore(); break;
    case 'frog': E(0, 8, 21, 15); I('#5fce57'); for (const [x, y] of [[-13, -9], [0, -15], [13, -9]]) { E(x, y, 7.4); I('#5fce57'); E(x, y, 4.8); I('#fff', 1.6); } eye(-12, -8, 2.2); eye(2, -16, 2.2); eye(11, -10, 2.2); S([-12, 8, 0, 17, 13, 6], 2.8); sh(-14, 10, 3.4, 2.2, 0, '#ff9fb8'); sh(15, 9, 3.4, 2.2, 0, '#ff9fb8'); break;
    case 'what': C([-16, 18, -28, 4, -14, -4, -12, -14, -16, -30, 2, -22, 6, -16, 24, -22, 20, -4, 16, 6, 26, 14, 14, 20, 4, 14, -4, 24, -12, 22, -16, 18], '#c9a0ff'); eye(-6, -9, 3.4); eye(9, -3, 1.8); S([-8, 5, 0, 12, 4, 3], 2.6); L([[2, 5.6], [3, 10]], 3, '#fff'); S([-14, 0, -26, -6, -24, -16], 4); E(12, -17, 4, 6, .6); I('#ff8a2e', 2); T(msg('prizeArt.3'), 14, 12, 11, { fill: INK }, g); break;
    case 'dump': C([-23, 8, -22, -22, 22, -22, 23, 8, 12, 18, -12, 18, -23, 8], '#fff3d6', 2.8); for (let i = 0; i < 6; i++) S([-17 + i * 7, -9 + Math.abs(i - 2.5) * 2.4, -14 + i * 7, -14 + Math.abs(i - 2.5) * 2, -11 + i * 7, -9 + Math.abs(i - 2.5) * 2.4], 2, '#c99a5a'); eye(-7, 2, 2.2); eye(7, 2, 2.2); S([-3, 7, 0, 10, 3, 7], 2.2); sh(-13, 6, 3.4, 2, 0, '#ffb0a0'); sh(13, 6, 3.4, 2, 0, '#ffb0a0'); sh(-12, -6, 2, 1.4, 0, '#6fbf5a'); break;
    case 'duck': for (const x of [-4, 5]) { L([[x, 8], [x, 25]], 4.4); L([[x, 8], [x, 24]], 2, '#ff8a2e'); L([[x - 1, 25], [x + 5, 25]], 3.4, '#ff8a2e'); } E(0, 4, 13, 9); I('#ffe14d'); L([[4, -2], [4, -18]], 10.4); L([[4, 0], [4, -18]], 6, '#ffe14d'); E(4, -20, 8, 7); I('#ffe14d'); eye(6, -22, 1.8); P([[11, -21], [21, -19], [11, -16]]); I('#ff8a2e', 2); S([-8, 2, -3, 8, 4, 4], 2); break;
    case 'dusty': for (const s of [-1, 1]) { E(s * 14, -17, 7); I('#9a94a8'); L([[s * 16, 4], [s * 23, 13]], 8); L([[s * 16, 4], [s * 23, 13]], 4, '#9a94a8'); } C([0, -24, 22, -22, 24, 22, 0, 23, -24, 22, -22, -22, 0, -24], '#a9a3b5', 2.8); E(1, 11, 11, 9); g.fillStyle = '#c4bfcd'; g.fill(); E(-7, -6, 4.4); I('#fff', 1.8); eye(-6, -5, 1.6); L([[5, -9], [12, -2]], 2.4); L([[12, -9], [5, -2]], 2.4); S([-4, 4, 1, 1, 6, 5], 2.2); L([[8, 12], [14, 17]], 1.6, '#6b6478'); L([[13, 12], [9, 17]], 1.6, '#6b6478'); for (const [x, y] of [[-20, -26], [20, -24], [-24, 2], [25, -2]]) sh(x, y, 2.6, 2.2, 0, 'rgba(220,214,230,.8)'); S([-14, -20, -4, -27, 10, -22], 3, '#d9d4e0'); break;
  }
}
const prize = (k, x, y, s = 1, dark = 0) => stamp(bake(`pz${k}${dark ? 'x' : ''}`, 60, 66, g => { prizeArt(g, k); if (dark) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#4a3a78'; g.fillRect(-40, -40, 80, 80); } }, 4), x, y, 0, s);

// ---------- 場景：夜空、隔壁攤、帆布棚、板子、檯面 ----------
const PAL = [
  { s1: '#170f45', s2: '#5a2590', s3: '#ff5fa8', bd: '#fff0d2', bd2: '#ffdcb6', fr: '#ff4d8f', fr2: '#c81f60', ln: '#3b2184', ln2: '#5231a8', ct: '#f0385a', ct2: '#c41e42', stripe: ['#ef3340', '#fff6ea', '#2f62e0', '#fff6ea'], hot: '#ff4d8f', glow: '#ffe28a' },
  { s1: '#3a0a30', s2: '#a01f3c', s3: '#ff9a3c', bd: '#fff3cf', bd2: '#ffdf93', fr: '#d9242f', fr2: '#8f1220', ln: '#7a1534', ln2: '#a3264a', ct: '#f2a81d', ct2: '#c47a08', stripe: ['#d9242f', '#ffcf4a'], hot: '#ff7a3a', glow: '#ffd45a' },
  { s1: '#04254a', s2: '#0f7a96', s3: '#7fe6e0', bd: '#eafcff', bd2: '#c3edf4', fr: '#1fb4c8', fr2: '#0b7488', ln: '#0c3f6b', ln2: '#14639a', ct: '#2f62e0', ct2: '#1d43a8', stripe: ['#1fb4c8', '#fff6ea', '#ff7a5a', '#fff6ea'], hot: '#ff7a5a', glow: '#fff0a8' },
  { s1: '#0d0618', s2: '#47126a', s3: '#4dffa6', bd: '#eee2ff', bd2: '#d3bcf7', fr: '#6d2fb8', fr2: '#3f1478', ln: '#1f0d36', ln2: '#3a1a62', ct: '#3a1a62', ct2: '#250e44', stripe: ['#23103a', '#8a3fe0'], hot: '#4dffa6', glow: '#b8ffd9' },
];
const SHOPS = [[msg('shops'), '#36c6e8'], [msg('shops.2'), '#ffb52e'], [msg('shops.3'), '#5fce57'], [msg('shops.4'), '#ff9fc4'], [msg('shops.5'), '#ff7a3a'], [msg('shops.6'), '#ff8f5a'], [msg('shops.7'), '#e9493f'], [msg('shops.8'), '#8fd8ff']];
const vgrad = (g, y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
function awn(g, x0, x1, y, h, cols, n, sc = 10) { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(x0 + i * w + (i - n / 2) * -.9, y); g.lineTo(x0 + (i + 1) * w + (i + 1 - n / 2) * -.9, y); g.lineTo(x0 + (i + 1) * w, y + h); g.quadraticCurveTo(x0 + (i + .5) * w, y + h + sc * 1.7, x0 + i * w, y + h); g.closePath(); ink(cols[i % cols.length], 2.6, INK, g); } g.fillStyle = 'rgba(30,0,40,.16)'; g.fillRect(x0, y + h - 9, x1 - x0, 7); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x0 + 6, y + 4, x1 - x0 - 12, 5); }
const bulb = (g, x, y, on = 1, r = 5.4, c = '#fff2b0') => { if (on) { el(x, y + 4, r * 2.4, r * 2.4, 0, g); g.fillStyle = 'rgba(255,225,120,.24)'; g.fill(); } rr(x - 3, y - 5, 6, 6, 1.4, g); ink('#3a3140', 1.6, INK, g); el(x, y + 4, r, r * 1.1, 0, g); ink(on ? c : '#5a5070', 2, INK, g); if (on) { el(x - 1.6, y + 2, 1.4, 1.8, 0, g); g.fillStyle = '#fff'; g.fill(); } };
// 遠景
function skyline(g, li, W, H, hz) {
  const P = PAL[li]; g.fillStyle = vgrad(g, 0, hz + 60, P.s1, P.s2, P.s3); g.fillRect(0, 0, host ? W + 1 : W, host ? H + 1 : H); for (let i = 0; i < W / 14; i++) { el(hs(i) * W, hs(i + 99) * hz * .7, .7 + hs(i + 7) * 1.3, undefined, 0, g); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); }
  const mx = W * .86, my = 90; if (li !== 1) { el(mx, my, 34, 34, 0, g); g.fillStyle = 'rgba(255,240,180,.25)'; g.fill(); el(mx, my, 25, 25, 0, g); g.fillStyle = '#fff3c4'; g.fill(); }
  if (li === 0) { g.fillStyle = '#2a1766'; g.fillRect(0, hz - 150, W, 200); for (let x = -20; x < W; x += 210) { rr(x, hz - 230 - hs(x) * 30, 190, 260, 3, g); ink('#33207a', 2.4, '#1a1146', g); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { g.fillStyle = hs(x + r * 9 + c) > .72 ? '#ffe28a' : '#241560'; g.fillRect(x + 14 + c * 29, hz - 208 + r * 40, 19, 24); } if (hs(x + 5) > .4) { rr(x + 60, hz - 266, 74, 26, 4, g); ink('#ff4d8f', 2.4, '#1a1146', g); T(msg('skyline'), x + 97, hz - 252, 14, {}, g); } } }
  if (li === 1) for (let x = W * .5 % 420 - 420; x < W + 200; x += 420) { const y = hz - 96; g.fillStyle = '#5a0f28'; g.fillRect(x - 120, y, 240, 160); for (const [w, yy] of [[170, y], [118, y - 56]]) { g.beginPath(); g.moveTo(x - w, yy + 6); g.quadraticCurveTo(x - w * .9, yy - 2, x - w * .72, yy - 34); g.lineTo(x + w * .72, yy - 34); g.quadraticCurveTo(x + w * .9, yy - 2, x + w, yy + 6); g.quadraticCurveTo(x, yy + 20, x - w, yy + 6); g.closePath(); ink('#e8742a', 3, '#3a0a1c', g); for (let i = -6; i <= 6; i++) line([[x + i * w * .115, yy - 32], [x + i * w * .13, yy + 9]], 2, '#a83c12', g); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * w * .72, yy - 34); g.quadraticCurveTo(x + s * w * .92, yy - 44, x + s * w * .88, yy - 62); g.strokeStyle = '#ffcf4a'; g.lineWidth = 6; g.lineCap = 'round'; g.stroke(); } } el(x, y - 104, 9, 9, 0, g); ink('#ffcf4a', 2.6, '#3a0a1c', g); }
  if (li === 2) { g.fillStyle = '#0a5a7a'; g.fillRect(0, hz - 70, W, H); for (let i = 0; i < W / 9; i++) line([[hs(i) * W, hz - 64 + hs(i + 50) * 90], [hs(i) * W + 20, hz - 64 + hs(i + 50) * 90]], 2, 'rgba(180,240,250,.4)', g); const x = W * .1; poly([[x - 16, hz - 60], [x + 16, hz - 60], [x + 10, hz - 190], [x - 10, hz - 190]], g); ink('#fff', 3, INK, g); poly([[x - 14, hz - 95], [x + 14, hz - 95], [x + 12, hz - 125], [x - 12, hz - 125]], g); ink('#ff5a5a', 2, INK, g); rr(x - 11, hz - 212, 22, 22, 2, g); ink('#ffe28a', 3, INK, g); poly([[x + 10, hz - 206], [W * .62, hz - 280], [W * .62, hz - 200], [x + 10, hz - 196]], g); g.fillStyle = 'rgba(255,240,170,.14)'; g.fill(); g.fillStyle = '#e8c98a'; g.fillRect(0, hz + 36, W, H); }
  if (li === 3) { for (let x = 30; x < W; x += 62) for (let y = 40; y < hz; y += 96) { g.save(); g.translate(x + (y % 5) * 5, y); g.rotate(-1 + hs(x + y) * .7); g.globalAlpha = .5; line([[-20, 0], [18, 0], [24, hs(x * y) > .5 ? 9 : -9]], 6, '#7a3fc0', g); rr(-28, -5, 16, 14, 3, g); g.fillStyle = '#7a3fc0'; g.fill(); g.restore(); } }
}
// 隔壁攤和路人（寬畫面才看得到）
function neighbours(g, li, W, H, X, hz) {
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const w = 218, x = X + s * (316 + i * 236), k = (i * 2 + (s > 0 ? 1 : 0) + li * 3) % SHOPS.length, [n, c] = SHOPS[k]; if (x < -w || x > W + w) continue; const top = hz - 178 - (i % 2) * 16; g.save(); g.fillStyle = 'rgba(255,220,130,.20)'; g.fillRect(x - w / 2 + 10, top + 40, w - 20, 170); for (const q of [-1, 1]) { rr(x + q * (w / 2 - 12) - 5, top + 20, 10, 260, 2, g); ink('#7a5a9a', 2.6, INK, g); } const y = hz + 34, f = { ...rndFolk(k * 7 + li + 3), t: k, mood: ['happy', 'ok', 'sleepy', 'smug'][k % 4], look: s * -.4, top: 'apron', txt: '' }; g.save(); g.translate(x + (i % 2 ? 22 : -22), y + 42); g.scale(1.9, 1.9); folk(g, f); g.restore();
    rr(x - w / 2 + 2, y, w - 4, 92, 4, g); ink(li === 3 ? '#3a1a62' : c, 3, INK, g); for (let q = 0; q < 6; q++) { el(x - w / 2 + 26 + q * 34, y - 4, 12, 8, 0, g); ink([c, '#fff', '#ffe28a'][q % 3], 2.4, INK, g); } rr(x - w / 2 - 4, y - 2 + 8, w + 8, 9, 3, g); ink('#fff6ea', 2.6, INK, g); awn(g, x - w / 2, x + w / 2, top, 34, [c, '#fff6ea'], 8, 9); rr(x - 62, top - 38, 124, 36, 6, g); ink(INK, 3, c, g); T(n, x, top - 19, 24, { fill: '#fff6c4', st: c, lw: 4, max: 112 }, g); T(words('neighbours')[(i + (s > 0 ? 2 : 0)) % 4], x, y + 52, 19, { st: INK, lw: 4 }, g); g.restore(); }
  g.fillStyle = li === 2 ? '#d9b46e' : ['#2c1a5e', '#4a1026', '', '#150822'][li]; g.fillRect(0, hz + 118, W, H); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = X + s * (258 + i * 92), y = H - 14 + (i % 2) * 8; if (x < -40 || x > W + 40) continue; el(x, y - 2, 40, 8, 0, g); g.fillStyle = 'rgba(10,0,20,.35)'; g.fill(); g.save(); g.translate(x, y); g.scale(2.05 * -s, 2.05); folk(g, { ...rndFolk(i * 3 + (s > 0 ? 40 : 0) + li * 11), t: i, mood: ['happy', 'ok', 'smug', 'shock', 'happy', 'ok'][i], look: .5, armR: i % 3 === 0 ? -.5 : undefined }); g.restore(); }
  for (let x = -20, k = 0; x < W + 60; x += 40, k++) { const q = (x % 240) / 240, y = 26 + Math.sin(((x + 1200) % 240) / 240 * Math.PI) * 22; if (Math.abs(x - X) > 215) { if (li === 1) { line([[x, y - 12], [x, y]], 1.6, INK, g); el(x, y + 9, 12, 11, 0, g); ink('#ef3340', 2.4, INK, g); g.fillStyle = '#ffcf4a'; g.fillRect(x - 6, y - 4, 12, 3); g.fillRect(x - 6, y + 19, 12, 3); } else bulb(g, x, y, 1, 5.4, ['#fff2b0', '#ffb0d0', '#a8f0ff'][k % 3]); } }
}
// 板子（含框）。局部座標：板子左上在 (0,0)
function boardArt(g, li, w, h) {
  const P = PAL[li]; rr(-9, -9, w + 18, h + 18, 9, g); ink(P.fr2, 3.4, INK, g); rr(-9, -9, w + 18, h + 12, 9, g); ink(P.fr, 3, INK, g); rr(0, 0, w, h, 3, g); ink(P.bd, 2.8, INK, g); g.save(); rr(1, 1, w - 2, h - 2, 3, g); g.clip(); g.fillStyle = P.bd2; if (li === 2) { for (let y = 0; y < h; y += 46) { g.fillRect(0, y, w, 2.6); for (let i = 0; i < 6; i++) g.fillRect(hs(y + i) * w, y + 8 + hs(y * 3 + i) * 32, 26 + hs(i + y) * 40, 2); } } else if (li === 1) { for (let y = 0; y < h + 30; y += 34) for (let x = (y / 34 % 2) * 26; x < w + 30; x += 52) { g.beginPath(); for (let r = 3; r > 0; r--) { g.moveTo(x + r * 7, y); g.arc(x, y, r * 7, 0, Math.PI, true); } g.strokeStyle = P.bd2; g.lineWidth = 2.6; g.stroke(); } } else for (let r = 0; r * 29 < h + 30; r++) for (let x = (r % 2) * 29; x < w + 30; x += 58) { const q = li === 3 ? 13 : 20, y = r * 29; poly([[x, y - q], [x + q, y], [x, y + q], [x - q, y]], g); g.fill(); }
  g.fillStyle = vgrad(g, 0, 34, 'rgba(60,10,70,.36)', 'rgba(60,10,70,0)'); g.fillRect(0, 0, w, 34); for (let i = 0; i < 26; i++) { const x = hs(i * 3 + li) * w, y = hs(i * 5 + li) * h; el(x, y, 1.6, 1.6, 0, g); g.fillStyle = 'rgba(90,40,60,.28)'; g.fill(); } g.restore(); for (const [x, y] of [[-4, -4], [w + 4, -4], [-4, h + 4], [w + 4, h + 4]]) { el(x, y, 2.6, 2.6, 0, g); ink('#ffe28a', 1.6, INK, g); }
}
// 檯面後面：獎品架（老闆站的地方）
function laneArt(g, li, w, h) { const P = PAL[li]; g.fillStyle = P.ln; g.fillRect(-w / 2, 0, w, h); g.fillStyle = P.ln2; for (let x = -w / 2; x < w / 2; x += 30) g.fillRect(x, 0, 15, h); g.fillStyle = 'rgba(10,0,30,.35)'; g.fillRect(-w / 2, 0, w, 12); const sy = h - 12; rr(-w / 2 + 6, sy - 3, w - 12, 9, 2, g); ink('#d99a5a', 2.6, INK, g); const L = ['tissue', 'eraser', 'keyring', 'fan', 'hen', 'cup', 'band']; L.forEach((k, i) => { g.save(); g.translate(-w / 2 + 84 + i * 43, sy - 25); g.scale(.82, .82); prizeArt(g, k); g.restore(); }); }
// 檯面前面
function counterArt(g, li, w, h) { const P = PAL[li]; rr(-w / 2, 6, w, h, 0, g); ink(P.ct, 3, INK, g); g.fillStyle = P.ct2; for (let x = -w / 2; x < w / 2; x += 44) { poly([[x, 14], [x + 22, 14], [x + 22, h + 10], [x, h + 10]], g); g.fill(); } g.fillStyle = 'rgba(20,0,30,.3)'; g.fillRect(-w / 2, 12, w, 9); rr(-w / 2 - 6, -5, w + 12, 16, 4, g); ink('#e8b06a', 3, INK, g); line([[-w / 2, -.5], [w / 2, -.5]], 2, '#ffd9a0', g);
  g.save(); g.translate(76, h - 124); g.rotate(-.07); rr(-40, -23, 80, 46, 4, g); ink('#fffbe8', 2.8, INK, g); T(msg('counterArt'), 0, -9, 14.5, { fill: '#c81f3a', max: 72 }, g); T(msg('counterArt.2'), 0, 11, 14.5, { fill: INK, max: 72 }, g); for (const q of [-35, 35]) { el(q, -18, 1.8, 1.8, 0, g); g.fillStyle = INK; g.fill(); } g.restore(); }
// 高畫面才有：板子上方的獎品吊桿
function shelfArt(g, li, y, h) { const P = PAL[li]; g.fillStyle = P.ln; g.fillRect(9, y, 372, h); g.fillStyle = P.ln2; for (let x = 9; x < 381; x += 24) g.fillRect(x, y, 12, h); g.fillStyle = 'rgba(10,0,30,.4)'; g.fillRect(9, y, 372, 9); const z = clamp((h - 6) / 60, .5, 1.05); ['duck', 'dump', 'what', 'dusty', 'taro', 'onigiri', 'frog'].forEach((k, i) => { const x = 47 + i * 49.4, yy = y + h * .56; line([[x, y], [x, yy - 16 * z]], 2, '#ffe28a', g); g.save(); g.translate(x, yy); g.rotate((hs(i + 4) - .5) * .24); g.scale(z * (k === 'dusty' ? 1.12 : .92), z * (k === 'dusty' ? 1.12 : .92)); prizeArt(g, k); g.restore(); }); }
// 靜態的東西整張先畫好：遠景＋攤子的框
let bgKey = ''; function bgDraw(li, title = 0) {
  const key = `bg${li}${title}`; if (bgKey !== key) { for (const k in BK) if (k.startsWith('bg')) delete BK[k]; bgKey = key; } const res = Math.min(2, Math.max(1, DPR * SC)), hz = title ? VH * .62 : VH - Y.bot - 60;
  const b = bake(key, fullWidth, fullHeight, g => {
    g.translate(-fullWidth / 2, -fullHeight / 2);
    skyline(g, li, fullWidth, fullHeight, hz + bleedY);
    neighbours(g, li, fullWidth, fullHeight, CX + bleedX, hz + bleedY);
    if (title) return;
    g.save();
    g.translate(OX + bleedX, bleedY);
    const w = 390; g.save(); g.translate(195, Y.b1 + 4); g.beginPath(); g.rect(-w / 2, 0, w, Y.ln + 4); g.clip(); laneArt(g, li, w, Y.ln + 2); g.restore(); for (const x of [-3, 379]) { rr(x, Y.aw + 20, 14, VH - Y.bot - Y.aw - 18, 3, g); ink(PAL[li].fr2, 3, INK, g); } g.fillStyle = 'rgba(15,0,35,.6)'; g.fillRect(9, Y.aw + 20, 372, Y.b1 - Y.aw - 10); if (Y.sh > 30) shelfArt(g, li, Y.b0 - Y.sh - 14, Y.sh + 6); g.save(); g.translate(X0, Y.b0); boardArt(g, li, X1 - X0, Y.b1 - Y.b0); g.restore(); g.save(); g.translate(195, VH - Y.bot); counterArt(g, li, 394, Y.bot + 20 + (fullHeight - VH - bleedY)); g.restore(); awn(g, -12, 402, Y.aw, Y.b0 - Y.sh - Y.aw - 14, PAL[li].stripe, 16, 9); g.restore(); }, res); stamp(b, fullWidth / 2 - bleedX, fullHeight / 2 - bleedY);
}

// ---------- 規則（不碰畫面，機器人可以直接跑）。場地座標寬 390 ----------
const SV = store('crooked-gun-v1', { lv: 0, open: 0, best: {}, star: {}, got: {}, sound: 1, tut: 0, runs: 0, guns: {}, titles: {} });
const X0 = 21, X1 = 369, R0 = 26; let G = null, R = null, mode = 'title', paused = false, clock = 0, OX = 0, PT = 'touch'; const Y = { aw: 46, sh: 0, b0: 98, b1: 440, ln: 92, bot: 176 };
function layout() { const e = clamp((VH - 700) / 144, 0, 1.7); Y.aw = 52 + e * 4; Y.sh = clamp((VH - 750) * .8, 0, 76); if (Y.sh < 34) Y.sh = 0; Y.b0 = 104 + e * 10 + Y.sh; Y.bot = 172 + e * 24; Y.ln = 92 + e * 22; Y.b1 = VH - Y.bot - Y.ln; }
const onFit = () => { layout(); bgKey = ''; OX = (VW - 390) / 2; }; window.addEventListener('pointerdown', e => { PT = e.pointerType || 'touch'; }, true); window.addEventListener('pointermove', e => { PT = e.pointerType || PT; }, true);
const sp = (x, y, ...a) => spark(x + OX, y, ...a), clean = s => s.replace('{shots}', G.wshots);
// 飄字：先看會不會疊到別的字，會就往上讓
function ft(s, x, y, col = '#fff', z = 22, T = .95) { const w = s.length * z * .52; x = clamp(x, w + 6 - OX, 390 + OX - w - 6); for (let n = 0; n < 8; n++) { const o = FX.f.find(f => f.t < f.T * .8 && Math.abs(f.x - OX - x) < w + f.s.length * f.size * .52 && Math.abs(f.y - y) < (z + f.size) * .56); if (!o) break; y = o.y - (z + o.size) * .58; } if (y < Y.b0 + 6) return; pop(s, x + OX, y, col, z, { T, vy: -26 }); }
const uX = u => 195 + u * 150, vY = v => Y.b0 + 42 + v * (Y.b1 - Y.b0 - 88);
// ---------- 誰在講話：一次只有一個人講 ----------
function talk(who, s, t, force) { if (!s || (G.say && !force && (G.say.pr || G.say.t > .45))) return; t = t || clamp(.9 + s.length * .1, 1.3, 2.6); G.say = { who, s: clean(s), t, T: t, pr: force ? 1 : 0 }; sfx(who === 'boss' ? 'boss' : who); }
const lines = {}; function line2(k) { const a = SAY[k]; if (!lines[k] || !lines[k].length) lines[k] = shuffle(a.slice()); return lines[k].pop(); }
const bs = (k, f = 0) => talk('boss', line2(k), 0, f), face = (m, t = 1.4) => { G.mood = m; G.moodT = t; }, crowd = (k, m, t = 1.6) => { G.cm[k] = m; G.ct[k] = t; };
// ---------- 開局 ----------
function precisionWalls() {
  return [
    { q: 5, a: 8, p: 'grid', g: ['L','R','U','D'], time: 0 },
    { q: 6, a: 9, p: rg(['bob','sway']), g: ['L','R','U','D','alt'], time: 48 },
    { q: 7, a: 10, p: rg(['wheel','rows','twowheel']), g: ['L','R','alt','mir'], time: 42 },
  ];
}
const challengeColor = () => words('challenge.colors')[G.challenge.color];
function newRun(li, precision = false) {
  const L = precision ? { ...LEVELS[0], cash: 150, mag: [32,40], ghost: 1, n: msg('challenge.menu'), walls: precisionWalls() } : LEVELS[li];
  G = { li, L, challenge: precision ? { color: -1, total: 0, walls: 0, bestStreak: 0 } : null, w: -1, cash: L.cash, spent: 0, tix: 0, time: 0, ph: 'intro', pt: 0, items: [], shots: [], marks: [], gh: [], ammo: 0, need: 0, got: 0, gun: null, say: null, mood: 'smug', moodT: 0, cm: ['ok', 'ok', 'ok'], ct: [0, 0, 0], ax: 195, ay: (Y.b0 + Y.b1) / 2, rx: 195, ry: (Y.b0 + Y.b1) / 2, aim: 0, cd: 0, rec: 0, fx: 0, fy: 0, anger: 0, boss: { st: 'lane', x: 70, t: 0, y: 0 }, ev: [], tm: 0, combo: 0, idle: 0, wind: 0, windT: 0, gull: null, smoke: [], ban: null, shotsN: 0, hits: 0, extra: 0, pok: 0, pno: 0, butt: 0, chain: 0, lid: 0, cat: 0, jug: 0, wshots: 0, miss: 0, prot: 0, seen: [], tip: 0, maxc: 0, duck: 0, best1: 0, kick: 0, nn: 0 };
  paused = false; mode = 'play'; if (!precision) { SV.lv = li; SV.runs++; } FX.p = []; FX.f = []; FX.sh = FX.hs = FX.fl = 0; nextWall();
}
const rg = a => a[Math.random() * a.length | 0];
function mkGun(id, soft = 1) { const L = G.L, g = { id, n: 0, m: lerp(L.mag[0], L.mag[1], Math.random()) * soft, c: G.nn++ % 8, txt: rg(words('mkGun')) }; if (D8[id]) { g.k = 'dir'; g.d = D8[id]; g.q = g.d[2]; g.name = g.d[3]; } else { g.k = id; g.q = KINDS[id].q; g.name = KINDS[id].n; } if (id === 'alt') g.s0 = Math.random() < .5 ? 0 : 1; return g; }
// 這把槍現在瞄 (x,y) 會打到哪裡
function land(g, x, y, i = g.n) { let tx = x, ty = y; if (g.k === 'dir') { tx += g.d[0] * g.m; ty += g.d[1] * g.m; } else if (g.k === 'rec') ty -= Math.min(i, 6) * g.m * .3; else if (g.k === 'alt') tx += (i + g.s0) % 2 ? g.m : -g.m; else if (g.k === 'mir') tx = 390 - x; else if (g.k === 'cen') { tx = lerp(x, 195, .45); ty = lerp(y, (Y.b0 + Y.b1) / 2, .45); } return [tx + G.wind * 26, ty]; }
const flight = g => g.k === 'slow' ? .8 : .19, dud = g => g.k === 'blank' && g.n % 3 === 2;
function hellWall(r) { const a = ['grid', 'bob', 'rows', 'wheel', 'sway', 'pops', 'mix', 'twowheel', 'legs', 'hide'], b = ['L', 'R', 'UL', 'DR', 'UR', 'DL', 'rec', 'alt', 'mir', 'slow', 'jit', 'blank', 'cen', 'U', 'D']; const g = []; for (let i = 0; i < 6; i++) g.push(rg((r < 2 ? b.slice(0, 9) : b).filter(q => q !== g[i - 1]))); const T = shuffle(['wipe', 'defl', 'smoke', 'gull', 'wipe']); return { q: Math.min(11, 6 + r), a: Math.max(7, 9 - (r >> 2)), p: r === 0 ? 'bob' : rg(a.filter(q => q !== G.lastP)), g, ev: T.slice(0, Math.min(3, 1 + (r >> 1))).map((e, i) => [e, 2 + i * 3]) }; }
function nextWall() {
  const L = G.L, w = ++G.w; if (!L.hell && w >= L.walls.length) return finish(true); if (w > 0) G.anger = Math.max(0, G.anger - 1); if (G.cash < 50 && !L.hell) return finish(false, 'broke'); if (!L.hell || w === 0) { G.cash -= 50; G.spent += 50; } else if (w % 4 === 0) G.cash = Math.min(150, G.cash + 50);
  const W = G.W = L.hell ? hellWall(w) : L.walls[w]; G.lastP = W.p; G.ammo = W.a; G.need = W.q; G.got = 0; G.wshots = 0; G.miss = 0; G.shots = []; G.marks = []; G.gh = []; G.tm = G.challenge ? W.time : L.time ? L.time * (L.hell ? Math.max(.5, 1 - w * .06) : 1) : 0; G.tm0 = G.tm; G.ev = (W.ev || []).map(e => ({ k: e[0], s: e[1], t: 2 + e[1] * 3.2 })); G.wt = 0; G.ph = 'intro'; G.pt = 0; G.prot = 0; G.idle = 0; G.combo = 0; G.smoke = []; G.gull = null; G.boss = { st: 'lane', x: G.boss.x, t: 0, y: 0, hitW: 0 }; G.gq = L.hell ? W.g.slice() : null; let id = L.hell ? G.gq.shift() : rg(W.g); if (!L.hell && w > 0 && G.gun && G.gun.id === id && W.g.length > 1) id = rg(W.g.filter(q => q !== id)); G.gun = mkGun(id, L.hell ? Math.min(1.1, .85 + w * .04) : 1); if (L.wind || L.hell && w > 2 && w % 2) { G.wind = rnd(-1, 1); G.windT = 5; } else G.wind = 0;
  build(W.p);
  if (G.challenge) {
    G.challenge.color = rg([0,1,2,3,4,5].filter(c => c !== G.challenge.color));
    const balloons = G.items.filter(isB);
    for (const b of balloons) {
      b.k = 'n'; delete b.ch;
      if (b.c === G.challenge.color) b.c = (b.c + 1) % 6;
    }
    const targets = shuffle(balloons.filter(b => b.z === 1)).slice(0, W.q);
    for (const b of targets) { b.target = 1; b.c = G.challenge.color; }
    G.need = targets.length;
  }
  G.ban = { s: L.hell ? msg('nextWall.format', { count: w + 1 }) : msg('nextWall.format.2', { count: w + 1, length: L.walls.length }), sub: G.challenge ? msg('challenge.aim', { color: challengeColor() }) : msg('nextWall.format.3', { q: W.q }), t: 1.25, T: 1.25 }; face('smug', 2); talk('boss', L.hell ? rg(SAY.hi[3]) : SAY.hi[G.li][w % SAY.hi[G.li].length], 2.3, 1); if (W.ama) { G.ama = { t: 0, sh: 0 }; }
}
// ---------- 牆上掛什麼 ----------
function build(p) {
  const B = G.items = [], add = (k, u, v, o = {}) => { const b = { k, c: B.length % 6, u, v, r: R0, x: 0, y: 0, on: 1, z: 1, defl: 1, wob: 0, ph: rnd(TAU), bt: B.length * .045 + .1, age: 0, ...o }; if (k === 'small') { b.k = 'n'; b.r = 17; } B.push(b); return b; }, hell = G.L.hell, U = [-.86, -.29, .29, .86];
  const sprinkle = (...ks) => { const N = shuffle(B.filter(b => b.k === 'n' && b.z === 1 && !b.ch)); ks.forEach((k, i) => { if (N[i]) N[i].k = k; }); }, chain = (arr, id) => arr.forEach(b => { b.ch = id; });
  if (p === 'grid') { for (let r = 0; r < 3; r++) for (const u of U) add('n', u, r * .5); if (hell) sprinkle('water', 'note'); }
  else if (p === 'bob') { for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) add('n', U[c], .1 + r * .4, { mv: 'bob', A: 20, w: 1.3, ph: c * 1.4 }); const q = B.filter((_, i) => i % 3 === 1); chain(q, 1); sprinkle('note', 'water'); }
  else if (p === 'hide') { for (const [u, v] of [[-.72, .12], [0, .05], [.72, .12], [-.42, .55], [.42, .55]]) { add('small', u, v, { z: 0 }); add('n', u, v, { r: 31, mv: 'side', A: 30, w: .9, ph: u * 3 }); } add('n', -.85, .92); add('jug', 0, .9, { r: 24 }); add('n', .85, .92); sprinkle('note'); }
  else if (p === 'mix') { for (const u of [-.8, -.27, .27, .8]) add('n', u, .02, { mv: 'row', s: .16 }); for (const u of [-.8, -.27, .27, .8]) add('n', u, .4, { mv: 'row', s: -.2 }); const q = [-.86, -.52, .52, .86].map(u => add('n', u, .93)); chain(q.slice(0, 2), 1); chain(q.slice(2), 2); add('jug', 0, .9, { r: 24 }); sprinkle('water', 'note'); add('gold', 0, .67, { mv: 'side', A: 120, w: 1.5, r: 19 }); }
  else if (p === 'wheel' || p === 'catwheel') { const n = 7; for (let i = 0; i < n; i++) add('n', 0, .44, { mv: 'wheel', a: i * TAU / n, w: .62, rad: 108 }); if (p === 'wheel') { add('gold', 0, .44, { r: 21 }); for (const u of [-1, 1]) for (const v of [0, .95]) add('n', u * .95, v); sprinkle('water', 'note'); } else { add('cat', 0, .46, { r: 30 }); for (const [u, v] of [[-.95, 0], [.95, 0], [-.95, .95], [.95, .95], [0, .97]]) add('n', u, v); for (const s of [-1, 1]) add('lid', 0, .44, { mv: 'wheel', a: s * 1.571, w: -.8, rad: 56, r: 18, z: 2 }); sprinkle('water', 'water'); } }
  else if (p === 'rows' || p === 'searows') { const s = p === 'rows' ? 1 : 1.25; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) add('n', -1.1 + i * .59, .06 + r * .42, { mv: 'row', s: (r % 2 ? -.3 : .22) * s }); add('lid', -.4, .28, { mv: 'row', s: .4 * s, r: 24, z: 2 }); add('lid', .5, .7, { mv: 'row', s: -.44 * s, r: 24, z: 2 }); chain(B.slice(4, 6), 1); sprinkle('water', 'note', 'gold'); }
  else if (p === 'pops' || p === 'seapops') { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) add('n', U[i], .06 + r * .43, { mv: 'pop', w: p === 'pops' ? .95 : 1.15, ph: i * 1.7 + r * 2.3 }); if (p === 'pops') { add('cat', .575, .93, { r: 28, z: 2 }); } else add('jug', 0, .9, { r: 24, z: 2 }); sprinkle('note', 'water', 'gold'); }
  else if (p === 'sway') { for (let r = 0; r < 3; r++) for (const u of U) add('n', u * .92, r * .48, { mv: 'sway', A: 26, w: 1.8, ph: r * 1.1 }); chain(B.slice(4, 7), 1); sprinkle('note', 'water', 'gold'); }
  else if (p === 'twowheel') { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) add('n', s * .56, s < 0 ? .27 : .7, { mv: 'wheel', a: i * TAU / 5, w: s * .95, rad: 60 }); add('gold', -.56, .27, { r: 20 }); add('cat', .56, .7, { r: 27 }); add('n', .8, 0); add('n', -.8, .96); add('lid', 0, .5, { mv: 'bob', A: 90, w: 1.1, r: 24, z: 2 }); sprinkle('water', 'note'); }
  else if (p === 'legs') { for (let r = 0; r < 3; r++) for (const u of U) add('n', u * .9, .08 + r * .42, { mv: 'legs', dx: 0, dy: 0 }); add('lid', 0, .3, { mv: 'side', A: 110, w: 1.3, r: 25, z: 2 }); sprinkle('water', 'gold'); }
  for (const b of B) { if (b.k === 'gold') b.r = Math.min(b.r, 22); if (hell) b.r *= .92; place(b, 0); }
}
function place(b, dt) {
  const t = G.wt + b.ph, bx = uX(b.u), by = vY(b.v), ox = b.x, oy = b.y; b.vis = 1; if (b.mv === 'bob') { b.x = bx; b.y = by + Math.sin(G.wt * b.w + b.ph) * b.A; } else if (b.mv === 'side') { b.x = bx + Math.sin(G.wt * b.w + b.ph) * b.A; b.y = by; } else if (b.mv === 'row') { let u = b.u + b.s * G.wt; u = ((u + 1.2) % 2.4 + 2.4) % 2.4 - 1.2; b.x = uX(u); b.y = by; if (Math.abs(b.x - ox) > 100) { b.x0 = 1; } } else if (b.mv === 'wheel') { const a = b.a + b.w * G.wt; b.x = bx + Math.cos(a) * b.rad; b.y = by + Math.sin(a) * b.rad; } else if (b.mv === 'sway') { const g = .6 + .5 * Math.sin(G.wt * .7); b.x = bx + Math.sin(G.wt * b.w + b.ph) * b.A * g + G.wind * 14; b.y = by + Math.cos(G.wt * b.w + b.ph) * 5; } else if (b.mv === 'pop') { const q = Math.sin(G.wt * b.w + b.ph); b.vis = clamp(q * 2.2 + .75, 0, 1); b.x = bx; b.y = by + (1 - b.vis) * 58; } else if (b.mv === 'legs') { if (G.aim && dt) { const dx = b.x - G.rx, dy = b.y - G.ry, d = Math.hypot(dx, dy) || 1; b.run = d < 74 && G.aimT > .35 ? 1 : 0; if (b.run) { b.dx += dx / d * 34 * dt; b.dy += dy / d * 26 * dt; } } b.dx = clamp(b.dx * (1 - dt * .35), -46, 46); b.dy = clamp(b.dy * (1 - dt * .35), -34, 34); b.x = clamp(bx + b.dx, X0 + 24, X1 - 24); b.y = clamp(by + b.dy, Y.b0 + 30, Y.b1 - 34); } else { b.x = bx; b.y = by; }
  if (b.wob > 0) b.wob = Math.max(0, b.wob - dt); if (dt > 0) { b.vx = (b.x - ox) / dt; b.vy = (b.y - oy) / dt; if (Math.abs(b.vx) > 900) b.vx = 0; }
}
const isB = b => ['n', 'water', 'note', 'gold'].includes(b.k), inB = (x, y) => x > X0 && x < X1 && y > Y.b0 && y < Y.b1, live = () => G.items.filter(b => b.on && isB(b)), plank = b => vY(b.v) + 27;
// ---------- 射破 ----------
function burst(b, how = 'shot', d = 0) {
  if (!b.on || !isB(b)) return; b.on = 0; const c = b.k === 'water' ? '#4aa8ff' : b.k === 'gold' ? '#ffd22e' : BC[b.c][0], c2 = b.k === 'gold' ? '#fff3a8' : BC[b.c][1], { x, y } = b; G.pops = G.pops || []; G.pops.push({ x, y, t: 0, c, r: b.r }); sp(x, y, 13, [c, c, c2], { v: 300, r: 7, k: 'paper', T: .75, up: 90 }); sp(x, y, 6, ['#fff', c2], { v: 220, r: 3.6, T: .4 }); sfx('burst', rnd(.9, 1.2) + (how === 'chain' ? d * .09 : 0)); buzz(18); shake(how === 'end' ? 2 : 5); if (how === 'shot') stopFor(.05);
  for (const o of G.items) if (o.on && o !== b && Math.hypot(o.x - x, o.y - y) < 95) o.wob = .5; const v = b.k === 'gold' ? 40 : b.r < 20 ? 20 : b.mv ? 14 : 10; if (G.challenge && !b.target) {
    G.combo = 0; ft(msg('challenge.wrong'), x, y - 32, '#ff9ab0', 19); return;
  }
  if (G.challenge) G.challenge.total++;
  G.got += b.k === 'gold' ? 2 : 1; G.pt2 = 0; let add = v; if (how !== 'end') { G.combo++; G.maxc = Math.max(G.maxc, G.combo); if (G.challenge) G.challenge.bestStreak = Math.max(G.challenge.bestStreak, G.combo); add += Math.min(6, G.combo - 1) * 3; } G.tix += add; G.lastPop = { x, y }; if (how !== 'end') { G.sum = (G.sum || 0) + add; G.sumN = (G.sumN || 0) + 1; G.sumT = .13; G.sumXY = [x, y - 20]; }
  if (b.k === 'gold') { sfx('gold'); sp(x, y, 14, ['#ffd22e', '#fff'], { k: 'star', r: 7, v: 260, T: .8 }); } if (b.k === 'note') { sfx('note'); const note = line2('note'); G.paper = { x, y, s: note.text, t: 0 }; G.ammo += note.ammo; G.tix += note.tickets; }
  if (b.k === 'water') { sfx('splash'); sp(x, y, 22, ['#4aa8ff', '#b7e2ff', '#fff'], { v: 330, r: 6, T: .7 }); G.wet = { x, y, t: 0 }; let n = 0; for (const o of live()) if (Math.hypot(o.x - x, o.y - y) < 96 && o.vis > .4) { o.fuse = .1 + n++ * .06; o.fd = n; } if (Math.random() < .6) bs('water'); }
  if (b.ch) { const m = G.items.filter(o => o.on && o.ch === b.ch && o.fuse === undefined).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y)); if (m.length) { m[0].fuse = .09; m[0].fd = (b.fd || 0) + 1; if (how !== 'chain') { G.chain++; bs('chain'); face('shock', 1.4); } } }
}
const mark = (x, y) => { G.marks.push({ x, y, n: G.wshots, a: 1 }); if (G.marks.length > 40) G.marks.shift(); };
function fire() {
  const g = G.gun; if (G.ph !== 'play' || G.cd > 0 || G.ammo <= 0) return false; G.cd = .3; G.rec = 1; G.ammo--; G.wshots++; G.shotsN++; G.idle = 0; G.aimT = 0; const x = G.rx, y = G.ry; if (dud(g)) { g.n++; sfx('cork'); G.cork = { t: 0 }; G.combo = 0; if (Math.random() < .8) bs('blank'); face('inno', 1.4); G.miss++; tail(); return true; }
  const [tx, ty] = land(g, x, y); g.n++; g.nx = 1; G.seen.push(g.id); const j = G.li === 0 ? 2.4 : 4; G.shots.push({ ax: x, ay: y, tx: tx + rnd(-j, j), ty: ty + rnd(-j, j), t: 0, T: flight(g), s: g.k === 'slow' }); sfx('shot', g.k === 'slow' ? .6 : rnd(.94, 1.08)); buzz(12); shake(2.5); G.lastA = { x, y, n: G.wshots, t: 0 }; if (G.L.ghost) { G.gh.push({ x, y, n: G.wshots }); if (G.gh.length > G.L.ghost) G.gh.shift(); } if (g.k === 'slow' && Math.random() < .5) bs('slow'); tail(); return true;
}
function tail() { if (G.ammo === 2 && Math.random() < .7) bs('low'); if (G.L.hell && G.wshots % 5 === 0 && G.gq) { const id = G.gq.shift() || rg(['L', 'R', 'U', 'alt', 'mir']); G.newgun = { id, t: .55 }; } }
function giveGun(id, soft = 1) { G.gun = mkGun(id, soft); G.gh = []; G.lastA = null; G.gunT = 0; sfx('cock'); }
const bossR = () => { const b = G.boss; return b.st === 'wipe' || b.st === 'yelp' ? { x: b.x, y: b.y, r: 45 } : null; };
function hitAt(tx, ty, ric) {
  const b = G.boss, w = b.st === 'wipe'; if (w && !ric) { const dx = tx - b.x, dy = ty - (b.y + 14); if (Math.abs(dx) < 47 && dy > -34 && dy < 32) { buttHit(tx, ty, 1); return; } if (Math.abs(dx) < 46 && dy >= -140 && dy <= -34 || Math.abs(dx) < 30 && dy >= 32 && dy < 74) { buttHit(tx, ty, 0); return; } }
  const gl = G.gull; if (gl && gl.st !== 'gone' && Math.hypot(tx - gl.x, ty - gl.y) < 32) { gl.st = 'gone'; gl.vy = -190; sfx('gull'); sp(gl.x, gl.y, 8, ['#fff', '#c4cddc'], { k: 'paper', r: 5 }); if (gl.b) { const o = gl.b; gl.b = null; o.held = 0; o.on = 1; o.x = gl.x; o.y = gl.y + 30; burst(o); ft(msg('hitAt'), gl.x, gl.y - 26, '#8ff0ff', 20); } bs('gull'); G.hits++; return; }
  const L = G.items.filter(o => o.on && !o.held && o.vis > .25 && G.wt > o.bt).sort((p, q) => q.z - p.z); for (const o of L) { const r = o.r * (o.defl < 1 ? .45 + .55 * o.defl : 1); if (Math.hypot(tx - o.x, (ty - o.y) * .95) > r + 3.5) continue; if (o.mv === 'pop' && ty > plank(o)) continue;
    if (isB(o)) { G.hits++; G.miss = 0; mark(tx, ty); const cv0 = G.cm; crowd(0, 'love', 2); crowd(1, 'happy', 2); crowd(2, 'happy', 2); burst(o); face(G.combo > 3 ? 'cry' : 'shock', 1.1); if (G.combo === 3) { ft(msg('hitAt.2'), tx, ty - 46, '#ffe14d', 26); bs('streak', 1); } else if (G.combo === 6) { ft(msg('hitAt.3'), tx, ty - 46, '#ff8fd0', 28); bs('streak', 1); } else if (!G.say || G.say.t < .4) { const q = Math.random(); if (q < .3) bs('hit'); else if (q < .45) talk('kid', line2('kidhit')); else if (q < .62) talk('girl', line2('girlhit')); } return; }
    if (o.k === 'lid') { G.lid++; sfx('ding', rnd(.9, 1.15)); o.wob = .5; sp(tx, ty, 8, ['#fff', '#ffe14d'], { k: 'star', r: 5 }); if (!ric) { let dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy); if (d < 4) { dx = 0; dy = -1; d = 1; } G.shots.push({ ric: 1, x: o.x + dx / d * (o.r + 7), y: o.y + dy / d * (o.r + 7), vx: dx / d * 430, vy: dy / d * 430, t: 0, T: .75, from: o }); if (Math.random() < .5) bs('lid'); } return; }
    if (o.k === 'cat') { G.cat++; o.mad = 2.4; o.wob = .5; sfx('meow'); G.combo = 0; G.ammo = Math.max(0, G.ammo - 1); ft(msg('hitAt.4'), o.x, o.y - 34, '#ffb0c8', 20); bs('cat', 1); return; }
    if (o.k === 'jug') { G.jug++; o.on = 0; sfx('crash'); G.combo = 0; const c = Math.min(50, G.cash); G.cash -= c; G.spent += c; shake(8); sp(o.x, o.y, 18, ['#ff5a8c', '#fff', '#c98a4e'], { v: 260 }); ft(c ? msg('hitAt.format', { c }) : msg('hitAt.5'), o.x, o.y - 30, '#ff8f9f', 24); bs('jug', 1); face('angry', 2); return; } }
  if (ric) return; G.combo = 0; G.miss++; if (inB(tx, ty)) { mark(tx, ty); sfx('wood', rnd(.85, 1.1)); sp(tx, ty, 6, ['#d9a86a', '#fff0d2'], { v: 110, r: 3.4, T: .4 }); near(tx, ty); } else { sfx('cloth'); if (ty >= Y.b1 && ty < VH - Y.bot && Math.abs(tx - b.x) < 60 && b.st === 'lane') { G.duck = .9; bs('duck', 1); } else if (Math.random() < .7) bs('far'); sp(tx, ty, 5, ['#fff', '#ef3340'], { v: 90, r: 3 }); ft(msg('hitAt.6'), tx, clamp(ty, Y.b0 + 30, VH), '#fff', 18); }
  crowd(0, G.miss > 2 ? 'sad' : 'shock'); crowd(1, 'scared'); crowd(2, 'smug'); if (G.moodT < .3) face(G.miss > 2 ? 'laugh' : 'smug', 1.4);
}
function near(tx, ty) { const o = live().find(o => Math.hypot(o.x - tx, o.y - ty) < o.r + 15); if (o) o.wob = .4; if (G.li === 0 && G.w === 0 && !SV.tut && G.wshots < 3) return; const q = Math.random(); if (G.miss >= 2 && q < .22) talk('kid', line2('kid')); else if (q < .36) talk('girl', line2('girl')); else if (q < .48) talk('boy', line2('boy')); else if (q < .86) bs('miss'); }
function buttHit(tx, ty, butt) {
  const b = G.boss; G.hits++; if (butt && b.pot) { sfx('ding', .7); shake(4); sp(tx, ty, 9, ['#fff', '#ffe14d'], { k: 'star', r: 6 }); ft(msg('buttHit'), tx, ty - 26, '#fff', 24); bs('pot', 1); b.potN = (b.potN || 0) + 1; const s = tx < b.x ? -1 : 1; G.shots.push({ ric: 1, x: b.x + s * 56, y: ty, vx: s * 400, vy: -90, t: 0, T: .8 }); return; }
  b.st = 'yelp'; b.t = 0; b.butt = butt; G.anger++; sfx('yelp', rnd(.9, 1.2)); sfx('boing'); shake(9); stopFor(.08); buzz(45); face('yelp', 2); crowd(0, 'happy', 2.4); crowd(1, 'love', 2.4); crowd(2, 'happy', 2.4); sp(tx, ty, 14, ['#ffe14d', '#fff', '#ff8fb8'], { k: 'star', r: 8, v: 280, T: .8 }); if (butt) { G.butt++; b.box = G.butt % 3 === 0 ? 1 : 0; G.ammo += 2; ft(msg('buttHit.2'), b.x, b.y - 156, '#ffe14d', 22, 1.3); for (let i = 0; i < 2; i++) (G.drop = G.drop || []).push({ x: b.x + i * 12, y: b.y, t: -i * .12 }); bs('butt', 1); } else bs('back', 1);
  if (G.anger >= 5) { G.ph = 'kick'; G.pt = 0; talk('boss', SAY.kick[0], 3, 1); face('angry', 4); } else if (G.anger === 4) G.warn = 1.3;
}
// ---------- 抗議：老闆，這槍歪的！ ----------
const canP = () => G && !G.challenge && G.ph === 'play' && G.gun && G.gun.n > 0 && !G.prot && !G.shots.length && !G.newgun;
function protest() {
  if (!canP()) { sfx('no'); return; } const g = G.gun; G.ph = 'ask'; G.pt = 0; G.aim = 0; sfx('protest'); const all = Object.values(D8).map(d => d[2]), ks = Object.values(KINDS).map(k => k.q); let P; if (g.k === 'dir') { const i = Object.keys(D8), a = D8[g.id]; const far = i.filter(k => k !== g.id && D8[k][0] * a[0] + D8[k][1] * a[1] < (G.li === 0 ? .4 : .8)).map(k => D8[k][2]); P = shuffle(far).slice(0, G.li === 0 ? 3 : 2); if (G.li) P.push(rg(ks.slice(0, 5))); } else { P = shuffle(ks.filter(q => q !== g.q)).slice(0, 2); P.push(rg(all)); } G.opt = shuffle([g.q, ...P]); if (G.say && G.say.pr) G.say.pr = 0;
}
function answer(i) {
  const g = G.gun, ok = G.opt[i] === g.q; G.prot = 1; G.ph = 'rep'; G.pt = 0; G.rep = { ok, g, i }; if (ok) { G.pok++; SV.guns[g.id] = 1; SV.save(); G.ammo += 3; G.tix += 30; sfx('right'); shake(6); face(g.k === 'str' ? 'cry' : 'shock', 3); talk('boss', line2(g.k === 'str' ? 'okstr' : 'ok'), 2.4, 1); crowd(0, 'love', 3); crowd(1, 'happy', 3); crowd(2, 'happy', 3); }
  else { G.pno++; G.ammo = Math.max(0, G.ammo - 1); sfx('wrong'); sfx('laugh'); face('laugh', 2.4); talk('boss', line2('no'), 2.2, 1); crowd(0, 'shock', 2.4); crowd(1, 'sad', 2.4); }
}
function repEnd() { const r = G.rep; G.ph = 'play'; G.pt = 0; G.rep = null; if (r.ok) { const P = (G.L.hell ? ['L', 'R', 'U', 'D', 'alt'] : G.li === 0 ? ['L', 'R', 'U', 'D'] : ['L', 'R', 'U', 'D', 'UL', 'DR', 'rec', 'str']).filter(k => k !== r.g.id); giveGun(rg(P), .8); } }
// ---------- 老闆的小動作 ----------
function doEv(k) {
  const b = G.boss; if (k === 'wipe') { if (b.st !== 'lane') return false; const M = G.marks.filter(m => m.a > .5); const mx = M.length ? M.reduce((s, m) => s + m.x, 0) / M.length : rnd(120, 270); b.st = 'wipe'; b.t = 0; b.x = clamp(mx, 96, 294); b.bx = b.x; b.y = Y.b1 + 90; b.ty = clamp(M.length ? M.reduce((s, m) => s + m.y, 0) / M.length + 46 : Y.b1 - 150, Y.b0 + 150, Y.b1 - 78); b.pot = G.butt >= 2 && Math.random() < (G.li > 1 ? .6 : .4) ? 1 : 0; b.dur = 4.2; bs('wipe', 1); sfx('squeak'); return true; }
  if (k === 'defl') { const o = rg(live().filter(o => o.r > 20 && o.k === 'n')); if (o && b.st === 'lane') { b.st = 'defl'; b.t = 0; b.o = o; b.x = clamp(o.x, 60, 330); bs('defl', 1); sfx('defl'); return true; } return !o; }
  if (k === 'smoke') { for (let i = 0; i < 9; i++) G.smoke.push({ x: -60 - i * 36, y: Y.b0 + 50 + hs(i + G.w) * (Y.b1 - Y.b0 - 90), r: 46 + hs(i * 3) * 24, t: 0 }); bs('smoke', 1); sfx('fuse'); return true; }
  if (k === 'swap') { if (G.shots.length || G.aim) return false; b.st = 'swap'; b.t = 0; bs('swap', 1); return true; }
  if (k === 'gull') { const o = rg(live().filter(o => o.k === 'n' && o.mv !== 'pop')); if (!o || G.gull) return !o; G.gull = { st: 'in', x: 430, y: Y.b0 + 20, t: 0, o }; sfx('gull'); return true; } return true;
}
function bossStep(dt) {
  const b = G.boss; b.t += dt; if (b.st === 'lane') { const wx = 66 + Math.sin(G.time * .55) * 8; b.x += (wx - b.x) * Math.min(1, dt * 3); b.y = 0; }
  else if (b.st === 'wipe') { if (b.t < .55) b.y = lerp(Y.b1 + 120, b.ty, ease(b.t / .55)); else if (b.t < b.dur - .5) { b.x = b.bx + Math.sin((b.t - .55) * 2) * 42; b.y = b.ty; b.w = Math.sin(b.t * 9); sfx('wipe'); const hx = b.x + 54 + b.w * 26, hy = b.y - 104; for (const m of G.marks) if (Math.hypot(m.x - hx, m.y - hy) < 52 || Math.hypot(m.x - b.x, m.y - b.y + 30) < 78) m.a = Math.max(0, m.a - dt * 2.4); } else b.y = lerp(b.ty, Y.b1 + 130, clamp((b.t - b.dur + .5) / .5, 0, 1) ** 2); if (b.t >= b.dur) { b.st = 'lane'; b.t = 0; for (const m of G.marks) m.a *= .25; G.gh = []; bs('wiped'); } }
  else if (b.st === 'yelp') { b.y = b.ty - Math.sin(clamp(b.t / .4, 0, 1) * Math.PI) * 34 + Math.max(0, b.t - .75) ** 2 * 900; if (b.t > 1.4) { b.st = 'lane'; b.t = 0; b.x = 30; if (G.warn) bs('anger', 1); G.warn = 0; } }
  else if (b.st === 'defl') { const o = b.o; b.x = lerp(b.x, clamp(o.x, 50, 340), Math.min(1, dt * 6)); if (b.t > .4 && o.on) o.defl = Math.max(.12, o.defl - dt * .8); if (b.t > 1.5 || !o.on) { b.st = 'lane'; b.t = 0; } } else if (b.st === 'swap') { if (b.t > .55 && !b.done) { b.done = 1; const P = (G.L.hell ? ['L', 'R', 'alt', 'mir', 'rec'] : G.W.g.concat(['L', 'R', 'U'])).filter(k => k !== G.gun.id); giveGun(rg(P)); G.prot = 0; } if (b.t > 1.1) { b.st = 'lane'; b.done = 0; b.t = 0; } }
}
function gullStep(dt) { const g = G.gull; if (!g) return; g.t += dt; if (g.st === 'in') { const o = g.o; if (!o.on) { g.st = 'gone'; g.vy = -80; return; } const dx = o.x + 6 - g.x, dy = o.y - 34 - g.y, d = Math.hypot(dx, dy); const v = 150 * dt; if (d < 10) { g.st = 'grab'; g.b = o; o.held = 1; g.t = 0; sfx('gull'); } else { g.x += dx / d * v; g.y += dy / d * v; } } else if (g.st === 'grab') { g.x -= 62 * dt; g.y -= 22 * dt; const o = g.b; if (o) { o.hx = g.x + 4; o.hy = g.y + 38; } if (g.x < -30 || g.y < Y.b0 - 60) { if (o) { o.on = 0; o.gone = 1; } G.gull = null; } } else { g.x -= 130 * dt; g.y += (g.vy || -150) * dt; if (g.t > 4 || g.y < -60 || g.x < -60) G.gull = null; } }
// ---------- 每格 ----------
function step(dt) {
  G.time += dt; G.pt += dt; if (G.say) { G.say.t -= dt; if (G.say.t <= 0) G.say = null; } if (G.moodT > 0) { G.moodT -= dt; if (G.moodT <= 0) G.mood = 'smug'; } for (let i = 0; i < 3; i++) if (G.ct[i] > 0) { G.ct[i] -= dt; if (G.ct[i] <= 0) G.cm[i] = 'ok'; } if (G.ban) { G.ban.t -= dt; if (G.ban.t <= 0) G.ban = null; } G.duck = Math.max(0, G.duck - dt); G.rec = Math.max(0, G.rec - dt * 5); G.cd = Math.max(0, G.cd - dt); if (G.gunT !== undefined && G.gunT < 1) G.gunT += dt; if (G.lastA) G.lastA.t += dt; if (G.warn) G.warn -= dt;
  if (G.pops) { for (const p of G.pops) p.t += dt; G.pops = G.pops.filter(p => p.t < .3); } if (G.wet) { G.wet.t += dt; if (G.wet.t > .5) G.wet = null; } if (G.paper) { G.paper.t += dt; if (G.paper.t > 2) G.paper = null; } if (G.cork) { G.cork.t += dt; if (G.cork.t > .9) G.cork = null; } if (G.drop) { for (const d of G.drop) d.t += dt; G.drop = G.drop.filter(d => d.t < .9); }
  if (G.sumT > 0) { G.sumT -= dt; if (G.sumT <= 0) { ft(G.sumN > 1 ? msg('step.format', { sumN: G.sumN, sum: G.sum }) : `+${G.sum}`, G.sumXY[0], G.sumXY[1], G.sumN > 2 ? '#ff9fe0' : G.sumN > 1 ? '#8ff0ff' : '#ffe98a', G.sumN > 2 ? 28 : G.sumN > 1 ? 24 : 20); G.sum = 0; G.sumN = 0; } }
  if (G.ph === 'ask') return; if (G.ph === 'rep') { if (G.pt > (G.rep.ok ? 2.3 : 1.6)) repEnd(); return; } if (G.ph === 'out') return; if (G.ph === 'kick') { bossStep(dt); if (G.pt > 2.4) finish(false, 'kick'); return; } if (G.ph === 'broke') { if (G.pt > 2) finish(false, 'broke'); return; }
  G.wt += dt; for (const b of G.items) if (b.on && !b.held) place(b, dt); else if (b.held && b.hx) { b.x = b.hx; b.y = b.hy; } for (const b of G.items) if (b.fuse !== undefined && b.on) { b.fuse -= dt; if (b.fuse <= 0) { b.fuse = undefined; burst(b, 'chain', b.fd || 1); } } for (const b of G.items) if (b.mad > 0) b.mad -= dt;
  if (G.newgun && !G.shots.length) { G.newgun.t -= dt; if (G.newgun.t <= 0) { giveGun(G.newgun.id, Math.min(1.1, .85 + G.w * .04)); G.newgun = null; G.prot = Math.min(G.prot, G.prot); } }
  aimStep(dt); shotStep(dt); bossStep(dt); gullStep(dt); if (G.smoke.length) { for (const s of G.smoke) s.x += dt * 52; G.smoke = G.smoke.filter(s => s.x < 460); } if (G.L.wind || G.wind) { G.windT -= dt; if (G.windT <= 0) { G.windT = rnd(4.5, 7); G.wt0 = rnd(-1, 1); if (Math.abs(G.wt0) < .35) G.wt0 = Math.sign(G.wt0 || 1) * .5; } if (G.wt0 !== undefined) G.wind += (G.wt0 - G.wind) * Math.min(1, dt * 1.6); }
  if (G.ph === 'intro') { if (G.ama && G.pt > .8) { amaStep(dt); return; } if (G.pt > (G.ama ? 9 : .95)) { G.ph = 'play'; G.pt = 0; } return; }
  if (G.ph === 'clear') { clearStep(dt); return; } if (G.ph !== 'play') return;
  if (G.got >= G.need) { G.ph = 'clear'; G.pt = 0; G.cl = { n: G.ammo, t: .5, k: 0 }; G.aim = 0; sfx('win'); flash(.3, '#fff3c0'); face('cry', 4); bs('clear', 1); crowd(0, 'love', 4); crowd(1, 'happy', 4); crowd(2, 'happy', 4); for (let i = 0; i < 26; i++) sp(rnd(30, 360), Y.b0 + 20, 1, ['#ff4d8f', '#ffe14d', '#36c6e8', '#5fce57'], { k: 'paper', r: 6, v: 90, up: -20, T: 1.8, g: 260 }); if (!G.challenge && G.li === 0 && G.w === 0) { SV.tut = 1; SV.save(); } return; }
  if (G.tm0) { const q = Math.ceil(G.tm); G.tm -= dt; if (G.tm < 6 && Math.ceil(G.tm) !== q && G.tm > 0) sfx('tick'); if (G.tm <= 0 && !G.shots.length) { G.tm = 0; G.ammo = 0; sfx('off'); bs('time', 1); return out(1); } }
  G.idle += dt; if (G.idle > 6.5) { G.idle = 0; bs('idle'); face('angry', 1.4); } for (const e of G.ev) if (!e.d && (G.wshots >= e.s || G.wt > e.t) && G.wt > 1.6) { if (doEv(e.k)) e.d = 1; break; }
  if (G.ammo <= 0 && !G.shots.length && !G.items.some(b => b.on && b.fuse !== undefined)) { G.idle = 0; out(0); }
}
function out(time) { G.aim = 0; G.outT = time; if (!G.challenge && G.cash >= 50) { G.ph = 'out'; G.pt = 0; if (!time) bs('out', 1); face('smug', 9); sfx('warn'); } else { G.ph = 'broke'; G.pt = 0; if (!time) bs('broke', 1); face('laugh', 3); sfx('lose'); crowd(0, 'sad', 4); crowd(1, 'sad', 4); } }
function more() { if (G.ph !== 'out' || G.cash < 50) return; G.cash -= 50; G.spent += 50; G.extra++; G.ammo += 6; if (G.tm0) G.tm = Math.max(G.tm, 20); G.ph = 'play'; G.pt = 0; G.idle = 0; sfx('money'); face('happy', 1.6); ft(msg('more'), 195, Y.b1 - 40, '#ffe14d', 26); }
function aimStep(dt) { if (G.aim) G.aimT = (G.aimT || 0) + dt; const j = G.gun && G.gun.k === 'jit' && G.ph === 'play' ? 1 : 0, a = 30 * j; G.jt = (G.jt || 0) + dt; const tx = G.ax + Math.sin(G.jt * 5.1) * a + Math.sin(G.jt * 11.3) * a * .3, ty = G.ay + Math.cos(G.jt * 3.7) * a, f = Math.min(1, dt * 30); G.rx += (tx - G.rx) * f; G.ry += (ty - G.ry) * f; }
const setAim = (x, y) => { G.ax = clamp(x, 6, 384); G.ay = clamp(y, Y.b0 - 46, Y.b1 + 70); };
function shotStep(dt) {
  const S = G.shots; for (const s of S) { s.t += dt; if (s.ric) { s.x += s.vx * dt; s.y += s.vy * dt; if (s.t >= s.T || !inB(s.x, s.y)) { s.d = 1; continue; } const o = live().find(o => o !== s.from && !o.held && o.vis > .5 && Math.hypot(o.x - s.x, o.y - s.y) < o.r + 4); if (o) { s.d = 1; burst(o); ft(msg('shotStep'), o.x, o.y - 34, '#8ff0ff', 24); } } else if (s.t >= s.T) { s.d = 1; hitAt(s.tx, s.ty); } } G.shots = G.shots.filter(s => !s.d);
}
function amaStep(dt) { // 阿嬤示範：故意瞄歪，一發全中
  const a = G.ama; a.t += dt; const o = G.items.filter(b => b.on && b.ch === 1).sort((p, q) => p.y - q.y)[1] || live()[0]; if (!a.said) { a.said = 1; talk('ama', SAY.ama[0], 1.5, 1); } if (!a.sh && o) { const [dx, dy] = land(G.gun, 0, 0); a.x = o.x - dx; a.y = o.y - dy; if (a.t > 1.1) { G.ax = a.x; G.ay = a.y; } if (a.t > 2.1) { a.sh = 1; G.rec = 1; sfx('shot'); G.lastA = { x: a.x, y: a.y, n: 0, t: 0 }; G.rx = G.ax = a.x; G.ry = G.ay = a.y; G.shots.push({ ax: a.x, ay: a.y, tx: o.x, ty: o.y, t: 0, T: .19 }); G.shotsN++; } } else if (a.sh === 1 && a.t > 3) { a.sh = 2; talk('ama', SAY.ama[1], 1.7, 1); G.cm = ['shock', 'shock', 'shock']; G.ct = [2, 2, 2]; } if (a.t > 4.8 || !o) { G.ama = null; G.ph = 'play'; G.pt = 0; G.combo = 0; }
}
function clearStep(dt) {
  if (G.challenge) {
    if (G.pt > 1.7) { G.challenge.walls++; G.tix += G.ammo * 5; nextWall(); }
    return;
  }
  const c = G.cl; c.t -= dt; if (c.k === 0 && c.t <= 0) { const L = live().filter(b => !b.held); if (c.n > 0 && L.length) { c.n--; G.ammo--; c.t = .1; const o = rg(L); G.pops = G.pops || []; burst(o, 'end'); } else { c.k = 1; c.t = 1.1; if (G.ammo > 0) { G.tix += G.ammo * 5; } } } else if (c.k === 1 && c.t <= 0 && G.pt > 1.7) nextWall(); }
// ---------- 結算 ----------
function finish(win, why = '') {
  if (G.challenge) {
    const ch = G.challenge, old = SV.precisionBest || { walls: 0, total: 0, streak: 0, tix: 0 };
    const completed = Math.max(ch.walls, Math.min(G.L.walls.length, G.w + (G.got >= G.need ? 1 : 0)));
    const rec = completed > old.walls || (completed === old.walls && (ch.total > old.total || ch.total === old.total && G.tix > old.tix));
    if (rec) SV.precisionBest = { walls: completed, total: ch.total, streak: ch.bestStreak, tix: G.tix };
    R = { challenge: true, li: 0, win, completed, total: ch.total, streak: ch.bestStreak, tix: G.tix, shots: G.shotsN, rec, t: 0 };
    SV.save(); mode = 'result'; G.say = null; sfx(win ? 'great' : 'lose');
    return;
  }
  const L = G.L, kick = why === 'kick', wall = G.w; if (win) G.tix += Math.floor(G.cash / 50) * 40; let tier = 0; if (!kick) { L.tier.forEach((q, i) => { if (G.tix >= q) tier = i; }); if (win && !L.hell) tier = Math.max(tier, G.li + 1); else if (!L.hell) tier = Math.max(0, tier - 1); if (L.hell) tier = Math.min(4, tier + 1); } let P = PK.filter(k => PRIZE[k].t === Math.min(4, tier)); const fresh = P.filter(k => !SV.got[k]); let k = rg(fresh.length ? fresh : P); if (L.hell && wall >= 6) k = 'dusty';
  R = { li: G.li, hell: !!L.hell, win, why, kick, wall, spent: G.spent, tix: Math.round(G.tix), extra: G.extra, acc: G.shotsN ? Math.min(1, G.hits / G.shotsN) : 0, shots: G.shotsN, hits: G.hits, pok: G.pok, pno: G.pno, butt: G.butt, chain: G.chain, lid: G.lid, cat: G.cat, jug: G.jug, time: G.time, prize: kick ? null : k, isNew: !kick && !SV.got[k], t: 0, no: SV.runs, fine: rg(FINE) };
  const rank = RANKS.find(q => q[1](R)); R.rank = rank[0]; R.label = rank[2]; R.newT = !SV.titles[R.rank]; SV.titles[R.rank] = 1; R.note = rg(kick ? NOTE.kick : win ? NOTE.win : L.hell ? NOTE.hell : why === 'broke' && Math.random() < .5 ? NOTE.broke : NOTE.lose); if (R.prize) SV.got[k] = 1; const s = L.hell ? wall : R.tix, id = L.id; R.rec = s > (SV.best[id] || 0) && s > 0; SV.best[id] = Math.max(SV.best[id] || 0, s); R.star = win ? (G.extra === 0 ? 3 : G.extra === 1 ? 2 : 1) : 0; SV.star[id] = Math.max(SV.star[id] || 0, R.star); if (win && G.li < 3 && SV.open < G.li + 1) { SV.open = G.li + 1; R.openL = LEVELS[SV.open].n; } SV.save(); mode = 'result'; G.say = null; sfx(win || L.hell && wall > 2 ? 'great' : 'lose');
  try {
    if (L.id === 'school' && s > 0) window.GameCabinet?.submit('bubble-pop', s, { board: 'main' });
  } catch {}
}

// ---------- 畫面 ----------
const bk = t => Math.max(0, back(t));
const instant = new Set(['prot', 'more']); let selL = Math.min(SV.lv, SV.open), titleT = 0, bookSel = 'keyring', page = 0;
const bal = (s, z, max) => { ctx.font = `900 ${z}px ${FONT}`; const w = ctx.measureText(s).width; if (w <= max) return [s]; const n = Math.ceil(w / Math.max(60, max)), ch = [...s]; let c = ch.length / n, best = Math.round(c); for (let d = 0; d < 4; d++) for (const i of [Math.round(c) + d, Math.round(c) - d]) if ('，。？！'.includes(ch[i - 1]) && i < ch.length && n === 2) { return [ch.slice(0, i).join(''), ch.slice(i).join('')].map(q => q); } if ('，。？！'.includes(ch[best])) best++; const L = []; for (let i = 0; i < ch.length; i += best) L.push(ch.slice(i, i + best).join('')); return L; };
// 老闆的話：框在他旁邊
function sideBub(s, x, y, k, o = {}) { const z = o.z || 17, L = bal(s, z, o.max || 226), d = o.dir || 1; ctx.font = `900 ${z}px ${FONT}`; const w = Math.max(...L.map(l => ctx.measureText(l).width)) + 24, h = L.length * z * 1.3 + 15; ctx.save(); ctx.translate(x, y); ctx.scale(bk(k), bk(k)); const bx = d > 0 ? 13 : -13 - w; rr(bx, -h / 2, w, h, 13); ink(o.fill || '#fff', 3); poly([[d * 15, -7], [-d * 5, 3], [d * 15, 8]]); ctx.fillStyle = o.fill || '#fff'; ctx.fill(); line([[d * 14, -8], [-d * 5, 3], [d * 14, 9]], 3, INK); L.forEach((l, i) => T(l, bx + w / 2, -h / 2 + 8 + (i + .5) * z * 1.3, z, { fill: INK })); ctx.restore(); }
const star5 = (x, y, r, f, lw = 2) => { ctx.beginPath(); for (let i = 0; i < 10; i++) ctx.lineTo(x + Math.cos(i * TAU / 10 - 1.571) * (i % 2 ? r * .46 : r), y + Math.sin(i * TAU / 10 - 1.571) * (i % 2 ? r * .46 : r)); ctx.closePath(); ink(f, lw); };
const arrow = (x, y, a, s = 1, c = '#fff') => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s); poly([[-13, -4.5], [1, -4.5], [1, -11], [14, 0], [1, 11], [1, 4.5], [-13, 4.5]]); ink(c, 2.6); ctx.restore(); };
function hand2(x, y, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-.25); handArt(ctx, 'point', '#ffe0c0'); ctx.restore(); }
// ---------- 板子上的東西 ----------
function markDraw(m) { if (m.a <= .03) return; ctx.globalAlpha = Math.min(1, m.a); el(m.x, m.y, 6.4, 6.4); ctx.fillStyle = 'rgba(90,40,70,.35)'; ctx.fill(); el(m.x, m.y, 4.2, 4.2); ctx.fillStyle = '#2a1230'; ctx.fill(); for (let i = 0; i < 5; i++) { const a = i * 1.257 + m.x; line([[m.x + Math.cos(a) * 5, m.y + Math.sin(a) * 5], [m.x + Math.cos(a) * (8 + (i % 2) * 3), m.y + Math.sin(a) * (8 + (i % 2) * 3)]], 1.6, '#2a1230'); } ctx.globalAlpha = 1; }
function xMark(x, y, c = '#ff2f7d', r = 7) { for (const [w, k] of [[6.4, '#fff'], [3.2, c]]) { line([[x - r, y - r], [x + r, y + r]], w, k); line([[x + r, y - r], [x - r, y + r]], w, k); } }
function itemDraw(b) {
  const t = clamp((G.wt - b.bt + (G.ph === 'intro' ? .3 : .3)) / .25, 0, 1); if (t <= 0) return; if (b.vis <= .02) return; const w = b.wob > 0 ? Math.sin(b.wob * 34) * b.wob * .42 : Math.sin(clock * 2 + b.ph) * .03, s = bk(t) * b.r / 26; ctx.save(); if (b.mv === 'pop') { ctx.beginPath(); ctx.rect(b.x - 50, b.y - 90, 100, plank(b) - b.y + 90); ctx.clip(); }
  if (b.k === 'lid') { if (b.mv) line([[b.x, b.y - 24], [b.x, b.y - 34]], 3, INK); stamp(lidB(), b.x, b.y, w * 2, s * .88); } else if (b.k === 'jug') stamp(jugB(), b.x, b.y, w, s * .95); else if (b.k === 'cat') { ctx.translate(b.x, b.y + 8); ctx.scale(s, s); el(0, 20, 38, 9); ink('#ff5a8c', 3); catArt(ctx, { t: clock, mad: b.mad > 0 }); if (!(b.mad > 0)) T(msg('itemDraw'), 2 + Math.sin(clock * 2) * 3, -26 - (clock * 9 % 9), 14, { fill: '#5b2a9a' }); }
  else { const d = b.defl, sy = .45 + .55 * d, dz = b.defl < 1 ? Math.sin(clock * 50) * (b.defl > .13 ? 1.6 : 0) : 0; if (b.mv === 'legs') { const q = b.run ? clock * 22 : 0; for (const k of [-1, 1]) line([[b.x + k * 7, b.y + 24], [b.x + k * 8 + Math.sin(q + k) * (b.run ? 6 : 0), b.y + 36]], 3.4, INK), line([[b.x + k * 8 + Math.sin(q + k) * (b.run ? 6 : 0), b.y + 36], [b.x + k * 8 + 5 + Math.sin(q + k) * (b.run ? 6 : 0), b.y + 36]], 4, INK); } stamp(balB(b.c, b.k), b.x + dz, b.y + 3 * s, w, s * (.55 + .45 * d), s * sy); if (b.mv === 'legs') for (const k of [-6, 6]) { el(b.x + k, b.y - 2, 4.6, 5.4); ink('#fff', 1.8); el(b.x + k + (b.run ? 1.6 : 0), b.y - 1, 2, 2.4); ctx.fillStyle = INK; ctx.fill(); } }
  if (b.target) {
    el(b.x, b.y + 3, b.r + 4, b.r + 6); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.8; ctx.stroke();
    star5(b.x, b.y - b.r - 4, 8, '#ffe14d', 1.8);
  }
  ctx.restore();
}
function chainDraw() { const by = {}; for (const b of G.items) if (b.on && b.ch && !b.held && G.wt > b.bt) (by[b.ch] = by[b.ch] || []).push(b); for (const k in by) { const L = by[k].sort((p, q) => p.x - q.x); for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1]; if (Math.hypot(a.x - b.x, a.y - b.y) > 215) continue; for (const [w, c] of [[7, INK], [3.4, '#ffe14d']]) { ctx.beginPath(); ctx.moveTo(a.x, a.y + 28); ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 56, b.x, b.y + 28); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(c === INK ? [] : [7, 5]); ctx.stroke(); } ctx.setLineDash([]); } } }
function boardDraw() {
  ctx.save(); ctx.beginPath(); ctx.rect(X0 + 1, Y.b0 + 1, X1 - X0 - 2, Y.b1 - Y.b0 - 2); ctx.clip(); if (G.L.wind) { const a = G.wind; for (let i = 0; i < 7; i++) { const sx = ((hs(i) * 460 + clock * a * 190) % 460 + 460) % 460 - 40, sy = Y.b0 + 24 + hs(i + 9) * (Y.b1 - Y.b0 - 40); ctx.globalAlpha = Math.min(.8, Math.abs(a)); line([[sx, sy], [sx + 40 * Math.abs(a) + 6, sy]], 3, '#8fd2e2'); ctx.globalAlpha = 1; } }
  for (const m of G.marks) markDraw(m); const B = G.items.filter(b => b.on && !b.held); if (B.some(b => b.mv === 'wheel')) { const seen = new Set(); for (const b of B) if (b.mv === 'wheel') { const k = b.u + '_' + b.v + '_' + b.rad; line([[uX(b.u), vY(b.v)], [b.x, b.y]], 9, INK); line([[uX(b.u), vY(b.v)], [b.x, b.y]], 4, '#ffb0cf'); if (!seen.has(k)) { seen.add(k); el(uX(b.u), vY(b.v), b.rad, b.rad); ctx.strokeStyle = 'rgba(120,40,90,.28)'; ctx.lineWidth = 3; ctx.stroke(); } } for (const b of B) if (b.mv === 'wheel') { el(uX(b.u), vY(b.v), 9, 9); ink('#ffe14d', 3); break; } }
  for (const z of [0, 1, 2]) { if (z === 1) chainDraw(); for (const b of B) if (b.z === z) itemDraw(b); } if (/pops/.test(G.W.p)) for (const v of new Set(G.items.filter(b => b.mv === 'pop').map(b => b.v))) { const y = vY(v) + 27; rr(X0 - 4, y, X1 - X0 + 8, 15, 2); ink(PAL[G.li].fr, 3); line([[X0, y + 4], [X1, y + 4]], 2, 'rgba(255,255,255,.45)'); }
  for (const p of G.pops || []) { const q = p.t / .3; ctx.globalAlpha = 1 - q; el(p.x, p.y, p.r * (.7 + q * 1.7), p.r * (.7 + q * 1.7)); ctx.strokeStyle = '#fff'; ctx.lineWidth = 9 * (1 - q) + 1; ctx.stroke(); ctx.strokeStyle = p.c; ctx.lineWidth = 4 * (1 - q) + 1; ctx.stroke(); if (q < .35) { ctx.beginPath(); for (let i = 0; i < 20; i++) ctx.lineTo(p.x + Math.cos(i * TAU / 20) * p.r * (i % 2 ? .9 : 1.7), p.y + Math.sin(i * TAU / 20) * p.r * (i % 2 ? .9 : 1.7)); ctx.closePath(); ink('#fff', 3, p.c); } ctx.globalAlpha = 1; }
  if (G.wet) { const q = G.wet.t / .5; ctx.globalAlpha = .6 * (1 - q); el(G.wet.x, G.wet.y, 96 * ease(q * 2), 96 * ease(q * 2)); ctx.fillStyle = '#7fc8ff'; ctx.fill(); ctx.strokeStyle = '#1c62b8'; ctx.lineWidth = 4; ctx.stroke(); ctx.globalAlpha = 1; }
  for (const s of G.smoke) { const a = clamp((s.x + 60) / 90, 0, 1) * clamp((450 - s.x) / 90, 0, 1); ctx.globalAlpha = .93 * a; el(s.x, s.y + Math.sin(clock + s.r) * 6, s.r, s.r * .86); ctx.fillStyle = '#d8ccd6'; ctx.fill(); el(s.x - s.r * .25, s.y - s.r * .3, s.r * .6, s.r * .48); ctx.fillStyle = '#f3ecf2'; ctx.fill(); ctx.globalAlpha = 1; } ctx.restore();
  if (G.gull) { const g = G.gull; if (g.b) { line([[g.x + 2, g.y + 10], [g.hx || g.x + 4, g.y + 26]], 3, INK); stamp(balB(g.b.c, g.b.k), g.x + 4, g.y + 40, Math.sin(clock * 5) * .15, .95); } ctx.save(); ctx.translate(g.x, g.y); ctx.scale(-1.05, 1.05); gullArt(ctx, { t: clock }); ctx.restore(); }
}
function guide() { // 彈痕線索：瞄的位置（叉）與打到的位置（洞）
  for (const q of G.gh) { ctx.globalAlpha = q.n === G.wshots ? 1 : .5; xMark(q.x, q.y); ctx.globalAlpha = 1; } const a = G.lastA, m = G.marks[G.marks.length - 1]; if (!a || G.li || a.t > 3 || !m || m.n !== a.n || a.n === 0 && !G.ama) return; if (G.shots.length) return; const q = clamp((a.t - .2) / .25, 0, 1); if (q <= 0) return; const dx = m.x - a.x, dy = m.y - a.y, d = Math.hypot(dx, dy); if (d < 18) return; ctx.save(); ctx.setLineDash([6, 6]); ctx.lineDashOffset = -clock * 26; const e = [a.x + dx * q, a.y + dy * q]; line([[a.x, a.y], e], 7, '#fff'); line([[a.x, a.y], e], 3.6, '#ff2f7d'); ctx.setLineDash([]); ctx.restore();
  if (G.w < 1 && G.wshots < 4) { const s = dy < -12 ? -1 : 1; T(msg('guide'), clamp(a.x, 46, 344), a.y - 37 * s, 15, { fill: '#ff2f7d', st: '#fff', lw: 5 }); if (q >= 1) T(msg('guide.2'), clamp(m.x, 46, 344), m.y + (Math.abs(dx) < 30 ? 21 : 24) * s, 15, { fill: INK, st: '#fff', lw: 5 }); }
}
// ---------- 老闆 ----------
function laneDraw() {
  const b = G.boss, top = VH - Y.bot, m = b.st === 'yelp' ? 'yelp' : G.mood, z = clamp(Y.ln / 118, .78, 1.05); if (b.st === 'wipe' || b.st === 'yelp') { ctx.save(); ctx.beginPath(); ctx.rect(-OX - 60, 0, VW + 120, top - 5); ctx.clip(); ctx.translate(b.x, b.y); bossBack(ctx, { t: clock, w: b.w || 0, yelp: b.st === 'yelp' ? 1 : 0, pot: b.pot, boxer: b.box && b.st === 'yelp', stool: 1 }); ctx.restore(); return; }
  const arms = b.st === 'defl' ? 'cover' : b.st === 'swap' ? 'rub' : G.ph === 'clear' ? 'up' : m === 'laugh' ? 'cover' : m === 'angry' ? 'point' : m === 'cry' ? 'shrug' : m === 'shock' ? 'shrug' : m === 'happy' ? 'rub' : G.say && G.say.who === 'boss' ? (G.say.T * 10 | 0) % 2 ? 'thumb' : 'hip' : 'hip'; ctx.save(); ctx.beginPath(); ctx.rect(-OX - 60, 0, VW + 120, top - 5); ctx.clip(); ctx.translate(b.x, top - 3 + (G.duck > 0 ? 66 * Math.min(1, G.duck * 5) : 0)); ctx.scale(z, z); bossFront(ctx, { t: clock, mood: m, arms, talk: G.say && G.say.who === 'boss' ? 1 : 0, look: clamp((G.rx - b.x) / 150, -1, 1), lookY: -.7, sweat: G.got >= G.need - 1, red: G.anger >= 3 }); ctx.restore();
  if (b.st === 'defl' && b.o && b.o.on && b.t > .3) { const o = b.o; line([[b.x + 26, top - 60], [o.x, o.y + 26]], 6, INK); line([[b.x + 26, top - 60], [o.x, o.y + 26]], 2.6, '#8ff0ff'); for (let i = 0; i < 3; i++) { const q = (clock * 2.4 + i / 3) % 1; ctx.globalAlpha = 1 - q; T(msg('laneDraw'), o.x + 24 + q * 22, o.y + (i - 1) * 16, 15, { fill: '#fff', st: INK, lw: 4 }); ctx.globalAlpha = 1; } }
}
function sayDraw() {
  const s = G.say; if (!s || G.ph === 'ask') return; const k = (s.T - s.t) / .15, top = VH - Y.bot; if (s.who === 'boss') { const b = G.boss; if (b.st === 'wipe' || b.st === 'yelp') { const L = bal(s.s, 17, 230), y = Y.b1 + 26; bubDown(L, clamp(b.x, 120, 270), y, k, b.x); } else { const z = 40 * clamp(Y.ln / 118, .78, 1.05), d = b.x > 200 ? -1 : 1; sideBub(s.s, b.x + z * d, Y.b1 + Y.ln * .42, k, { max: (d > 0 ? 390 - b.x : b.x) - 88, dir: d }); } return; }
  const x = { girl: 40, boy: 92, kid: 350, ama: 300 }[s.who], c = { girl: '#ffe3ef', boy: '#e2f3ff', kid: '#fff3c0', ama: '#f0e2ff' }[s.who]; bubble(bal(s.s, 15.5, 150).join('\n'), x + OX, VH - (s.who === 'kid' ? 126 : s.who === 'ama' ? 166 : 144), { size: 15.5, max: 190, k, fill: c, dir: x > 200 ? -.5 : .5 });
}
function bubDown(L, x, y, k, tx) { const z = 17; ctx.font = `900 ${z}px ${FONT}`; const w = Math.max(...L.map(l => ctx.measureText(l).width)) + 26, h = L.length * z * 1.3 + 14; x = clamp(x, w / 2 + 8, 382 - w / 2); ctx.save(); ctx.translate(x, y + h / 2); ctx.scale(bk(k), bk(k)); rr(-w / 2, -h / 2, w, h, 13); ink('#fff', 3); const q = clamp(tx - x, -w / 2 + 20, w / 2 - 20); poly([[q - 8, -h / 2 + 2], [q, -h / 2 - 12], [q + 8, -h / 2 + 2]]); ctx.fillStyle = '#fff'; ctx.fill(); line([[q - 8, -h / 2], [q, -h / 2 - 12], [q + 8, -h / 2]], 3, INK); L.forEach((l, i) => T(l, 0, -h / 2 + 7.5 + (i + .5) * z * 1.3, z, { fill: INK })); ctx.restore(); }
// ---------- 後面的人 ----------
const GIRL = { ...FOLKS.girl, hair: 'long', hc: '#5b2a1a', top: 'tee', tc: '#ff8fb8', bot: 'skirt', bc: '#fff', lash: 1, lip: 1 }, BOY = { hair: 'spike', hc: '#22181a', glasses: 1, top: 'polo', tc: '#5fd0e8', bot: 'pants', bc: '#33406a' }, KID = { hair: 'cap', capc: '#5fce57', capc2: '#ffe14d', top: 'uniform', tc: '#fff', tc2: '#8fb3d9', bot: 'shorts', bc: '#3a5a8a' };
function crowdDraw() { const y = VH - 14, f = (x, o, k, s, who) => { const m = G.cm[k], j = m === 'happy' || m === 'love' ? -Math.abs(Math.sin(clock * 9 + k)) * 6 : 0; ctx.save(); ctx.translate(x, y + j); ctx.scale(s, s); folk(ctx, { ...o, t: clock + k, mood: m, talk: G.say && G.say.who === who ? 1 : 0, look: clamp((G.rx - x) / 160, -1, 1) * (o.face || 1), armR: m === 'happy' || m === 'love' ? -1.1 : undefined, armL: k === 0 && m === 'love' ? -2 : undefined, half: 1 }); ctx.restore(); }; f(92, BOY, 1, 1.62, 'boy'); f(40, GIRL, 0, 1.62, 'girl'); f(350, { ...KID, face: -1 }, 2, 1.4, 'kid'); const a = G.ama; if (a || G.amaOut > 0) { const q = a ? ease(a.t / .5) : 1; ctx.save(); ctx.translate(lerp(440, 300, q), y); ctx.scale(-1.75, 1.75); folk(ctx, { ...FOLKS.ama, half: 1, t: clock, mood: a && a.sh ? 'smug' : 'ok', talk: G.say && G.say.who === 'ama' ? 1 : 0, look: .8 }); ctx.restore(); } }
// ---------- 槍與準星 ----------
function gunDraw() {
  const g = G.gun; if (!g) return; const q = bk((G.gunT === undefined ? 1 : G.gunT) / .35), gx = 195 + (G.rx - 195) * .16, gy = VH - 82 + (1 - q) * 190 + G.rec * 16, a = Math.atan2(G.rx - gx, gy - G.ry) * .62; const B = g.k === 'dir' ? [g.d[0] * .5, g.d[1] * .5] : g.k === 'rec' ? [0, -Math.min(1, g.n * .14)] : [.12, 0]; ctx.save(); ctx.translate(gx, gy); ctx.rotate(a + (g.k === 'jit' ? Math.sin(clock * 38) * .04 : 0)); ctx.scale(.96, .96 - G.rec * .07); gunArt(ctx, { c: GUNC[g.c], txt: g.txt, bend: B }); if (G.rec > .55) { ctx.translate(B[0] * 13, -116); for (let i = 0; i < 5; i++) { ctx.save(); ctx.rotate((i - 2) * .5); line([[0, -4], [0, -20 * G.rec]], 5, i % 2 ? '#ffe14d' : '#fff'); ctx.restore(); } } if (G.cork) { const t = G.cork.t; ctx.translate(B[0] * 13 + t * 30, -112 - Math.sin(Math.min(1, t / .6) * Math.PI) * 46 + t * 40); ctx.rotate(t * 9); rr(-5, -6, 10, 12, 2); ink('#d9a05a', 2.4); } ctx.restore(); if (G.cork && G.cork.t < .8) ft1(msg('gunDraw'), gx + 34, gy - 134, G.cork.t);
}
const ft1 = (s, x, y, t) => T(s, x, y - t * 20, 24 * bk(t / .12), { fill: '#fff', st: INK, lw: 6 });
function reticle() { if (G.boss.st === 'yelp' && !G.aim || !['play', 'intro'].includes(G.ph) || G.ph === 'intro' && !(G.ama && G.ama.t > 1.05)) return; const x = G.rx, y = G.ry, on = G.aim || G.ama, r = 19 - (on ? Math.min(4, (G.aimT || 0) * 14) : 0) + G.rec * 10, c = G.cancel ? '#9a90a8' : PAL[G.li].hot === '#4dffa6' ? '#0fae62' : '#ff1f6d'; ctx.save(); ctx.translate(x, y); ctx.rotate(.14); ctx.globalAlpha = on ? 1 : .62; for (const [w, k] of [[8, '#fff'], [4, c]]) { el(0, 0, r, r); ctx.strokeStyle = k; ctx.lineWidth = w; ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * 1.571); line([[0, -r - 9], [0, -r + 6]], w, k); ctx.restore(); } } el(0, 0, 4.4, 4.4); ink(c, 2.4, '#fff'); ctx.restore(); ctx.globalAlpha = 1; }
function shotsDraw() { for (const s of G.shots) { if (s.ric) { line([[s.x, s.y], [s.x - s.vx * .05, s.y - s.vy * .05]], 5, 'rgba(255,255,255,.8)'); el(s.x, s.y, 6, 6); ink('#ffe14d', 2.6); continue; } const q = clamp(s.t / s.T, 0, 1), gx = 195 + (s.ax - 195) * .3, gy = VH - 190, h = Math.sin(q * Math.PI) * (s.s ? 60 : 10), p = k => [lerp(gx, s.tx, k), lerp(gy, s.ty, k) - Math.sin(k * Math.PI) * (s.s ? 60 : 10)], a = p(q), b = p(Math.max(0, q - .25)); line([b, a], 5, 'rgba(255,255,255,.75)'); const r = lerp(12, 5.5, q); el(a[0], a[1], r, r); ink('#ffe14d', 3); if (s.s) { for (const k of [-1, 1]) { el(a[0] + k * r * 1.2, a[1] - r * .7, r * .8, r * .4, k * -.5 + Math.sin(clock * 40) * .3); ink('#fff', 1.6); } } } for (const d of G.drop || []) if (d.t > 0) { const q = d.t / .9, x = lerp(d.x, 60, q), y = lerp(d.y, VH - 40, q) - Math.sin(q * Math.PI) * 90; el(x, y, 8, 8); ink('#ffe14d', 3); } }
// ---------- 上面的牌子、燈泡、風 ----------
function chip(x, w, s, o = {}) { rr(x, 9, w, 36, 11); ink(o.bg || '#2a1650', 3); T(s, x + (o.ic ? w / 2 + 12 : w / 2), 28, 18.5, { fill: o.fill || '#fff', max: w - (o.ic ? 34 : 12) }); }
function hud() {
  const left = Math.max(0, G.need - G.got), P = PAL[G.li]; chip(6, 128, left ? msg('hud.format', { left }) : msg('hud'), { ic: 1, bg: G.pt2 !== undefined && G.pt2 < .3 ? '#b0124f' : '#2a1650', fill: '#ffe14d' }); if (G.pt2 !== undefined) G.pt2 += .016; stamp(balB(G.challenge?.color ?? 0, 'n'), 23, 27, Math.sin(clock * 3) * .1, .44); if (G.challenge) chip(140, 96, msg('challenge.round', { count: G.w + 1 }), { bg: '#1f5a4a' }); else { chip(140, 96, msg('hud.format.2', { cash: G.cash }), { ic: 1, fill: G.cash < 50 ? '#ff9ab0' : '#fff', bg: '#1f5a4a' }); el(157, 27, 9.5, 9.5); ink('#ffd23f', 2.4); T(msg('hud.2'), 157, 27.6, 10.5, { fill: '#8a5a00' }); } chip(242, 92, msg('hud.format.3', { tix: G.tix }), { bg: '#8a1f5a' }); button('pause', 340, 5, 44, 44, '', { fill: '#5a3f9a', dk: '#2a1650', r: 11 }); ctx.fillStyle = '#fff'; ctx.fillRect(355, 18, 5, 17); ctx.fillRect(365, 18, 5, 17);
  const n = 11, on = G.tm0 ? Math.ceil(G.tm / G.tm0 * n) : n, by = Y.b0 - Y.sh - 11, low = G.tm0 && G.tm < 7; for (let i = 0; i < n; i++) bulb(ctx, 30 + i * 33, by - 3 + Math.sin(i / (n - 1) * Math.PI) * 5, i < on && !(low && i === on - 1 && Math.sin(clock * 16) > 0), 5.6, low ? '#ff8fa0' : (i + (clock * 2 | 0)) % 2 ? '#fff2b0' : '#ffd97a');
  const sy = Y.aw + 18, lab = G.L.hell ? msg('hud.format.4', { n: G.L.n, total: G.w + 1 }) : msg('hud.format.5', { n: G.L.n, total: G.w + 1, length: G.L.walls.length }); if (G.L.wind || Math.abs(G.wind) > .05) { const w = G.wind, k = Math.abs(w) > .66 ? 3 : Math.abs(w) > .33 ? 2 : Math.abs(w) > .1 ? 1 : 0; tag(lab, 110, sy, 15.5, { bg: '#fff6ea', fill: '#c81f3a', lw: 2.6 }); rr(212, sy - 14, 132, 28, 8); ink(INK, 0); T(msg('hud.3'), 232, sy + 1, 17, { fill: '#8ff0ff' }); for (let i = 0; i < 3; i++) { ctx.globalAlpha = i < k ? 1 : .18; arrow(w > 0 ? 262 + i * 30 : 322 - i * 30, sy + Math.sin(clock * 8 + i) * 1.5, w > 0 ? 0 : Math.PI, .82, '#8ff0ff'); } ctx.globalAlpha = 1; } else { ctx.save(); ctx.translate(195, sy); ctx.rotate(-.025); tag(lab, 0, 0, 16.5, { bg: '#fff6ea', fill: '#c81f3a', lw: 2.6 }); ctx.restore(); }
}
function lowBar() {
  const y = VH - 66, g = G.gun, n = G.ammo; rr(8, y, 120, 56, 13); ink(n <= 2 && Math.sin(clock * 9) > 0 ? '#c81f3a' : '#2a1650', 3); const c = Math.min(n, 12); for (let i = 0; i < c; i++) { el(21 + (i % 6) * 12.4, y + 19 + (i / 6 | 0) * 17, 5, 5); ink('#ffe14d', 1.8); } T(n, 110, y + 24, n > 9 ? 22 : 26, { fill: '#fff', max: 28 }); T(msg('lowBar'), 110, y + 44, 12.5, { fill: '#ffd9ee' });
  if (G.challenge) {
    panel(136, y, 246, 56, { fill: '#2a1650' });
    T(msg('challenge.aim', { color: challengeColor() }), 259, y + 17, 17, { fill: '#ffe14d', max: 226 });
    T(msg('challenge.streak', { count: G.combo }), 259, y + 39, 16, { fill: '#fff', max: 226 });
    return;
  }
  const ok = canP(), used = G.prot, pls = ok && g.n >= 2 && G.li === 0 && G.pok + G.pno === 0; if (pls) { ctx.globalAlpha = .4 + .4 * Math.sin(clock * 6); rr(131, y - 5, 256, 70, 18); ink(null, 6, '#ffe14d'); ctx.globalAlpha = 1; } button('prot', 136, y, 246, 52, used ? msg('lowBar.2') : msg('lowBar.3'), { fill: used ? '#7a6a9a' : ok || G.shots.length ? '#ff2f7d' : '#b04a86', dk: used ? '#4a3a6a' : '#9a0f4a', size: used ? 18 : 23, off: used ? 1 : 0, sub: used ? '' : ok ? msg('lowBar.4') : g && !g.n ? msg('lowBar.5') : msg('lowBar.4') });
  if (G.anger > 0) { const ay = VH - Y.bot + 23; rr(244, ay - 11, 138, 22, 8); ink(G.anger >= 4 && Math.sin(clock * 10) > 0 ? '#c81f3a' : '#2a1650', 2.4); T(msg('lowBar.6'), 279, ay + .5, 13, { fill: '#fff' }); for (let i = 0; i < 5; i++) { el(317 + i * 13, ay, 4.6, 4.6); ink(i < G.anger ? '#ff3f5f' : '#5a4a7a', 1.8); } }
}
// ---------- 抗議面板、拆穿、加五十 ----------
const optionLabels = {
  '偏左': msg('d8.L.label'),
  '偏右': msg('d8.R.label'),
  '偏上': msg('d8.U.label'),
  '偏下': msg('d8.D.label'),
  '偏左上': msg('d8.UL.label'),
  '偏右上': msg('d8.UR.label'),
  '偏左下': msg('d8.DL.label'),
  '偏右下': msg('d8.DR.label'),
  '越射越高': msg('kinds.rec.q.label'),
  '左右輪流歪': msg('kinds.alt.q.label'),
  '左右相反': msg('kinds.mir.q.label'),
  '慢半拍': msg('kinds.slow.q.label'),
  '會放空槍': msg('kinds.blank.q.label'),
  '準星在抖': msg('kinds.jit.q.label'),
  '都往中間跑': msg('kinds.cen.q.label'),
  '其實沒有歪': msg('kinds.str.q.label')
};
const ICON = { '偏左': Math.PI, '偏右': 0, '偏上': -1.571, '偏下': 1.571, '偏左上': -2.356, '偏右上': -.785, '偏左下': 2.356, '偏右下': .785 };
function optIcon(q, x, y) { if (ICON[q] !== undefined) return arrow(x, y, ICON[q], .9, '#ffe14d'); const L = (p, w = 3.4, c = '#ffe14d') => { line(p, w + 3, INK); line(p, w, c); }; if (q === '越射越高') { for (let i = 0; i < 3; i++) { el(x - 9 + i * 9, y + 8 - i * 8, 4, 4); ink('#ffe14d', 2); } } else if (q === '左右輪流歪') { arrow(x, y - 7, 0, .62, '#ffe14d'); arrow(x, y + 8, Math.PI, .62, '#ffe14d'); } else if (q === '左右相反') { L([[x, y - 12], [x, y + 12]], 2.4); arrow(x - 11, y, Math.PI, .55, '#ffe14d'); arrow(x + 11, y, 0, .55, '#ffe14d'); } else if (q === '慢半拍') { el(x, y, 11, 11); ink('#fff', 2.8); line([[x, y - 7], [x, y], [x + 5, y + 2]], 2.6, INK); } else if (q === '會放空槍') { el(x, y, 9, 9); ink('#fff', 2.8); line([[x - 9, y + 9], [x + 9, y - 9]], 4, '#ff2f7d'); } else if (q === '準星在抖') { for (const d of [-6, 0, 6]) { el(x + d, y, 8, 8); ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2.4; ctx.stroke(); } } else if (q === '都往中間跑') { arrow(x - 10, y, 0, .6, '#ffe14d'); arrow(x + 10, y, Math.PI, .6, '#ffe14d'); } else { L([[x, y - 12], [x, y + 12]], 4, '#8ff0a8'); } }
function askDraw() { ctx.fillStyle = 'rgba(20,5,40,.35)'; ctx.fillRect(-OX - bleedX - 60, Y.b1 + 8, fullWidth + 120, fullHeight); const h = 236, y = VH - h - 6 + (1 - ease(G.pt / .15)) * 200; panel(6, y, 378, h, { fill: '#fff3fa' }); T(msg('askDraw'), 195, y + 24, 21, { fill: '#e0145f' }); T(msg('askDraw.2'), 195, y + 48, 14.5, { fill: '#5a2a60', w: 700 }); G.opt.forEach((q, i) => { const x = 14 + (i % 2) * 184, yy = y + 64 + (i / 2 | 0) * 60; button('o' + i, x, yy, 178, 50, '', { fill: '#7a3fd0', dk: '#43207a' }); const p = held === 'o' + i ? 4 : 0; optIcon(q, x + 28, yy + 26 + p); T(optionLabels[q], x + 106, yy + 26 + p, 20, { st: INK, lw: 4.5, max: 122 }); }); button('noask', 118, y + 184, 154, 44, msg('button.noask'), { fill: '#8a7a98', dk: '#54485f', size: 17 }); }
function repDraw() {
  const r = G.rep, t = G.pt, cy = (Y.b0 + Y.b1) / 2 - 6; if (r.ok) { ctx.save(); ctx.beginPath(); ctx.rect(X0, Y.b0, X1 - X0, Y.b1 - Y.b0); ctx.clip(); ctx.globalAlpha = .93; ctx.translate(195, cy); ctx.rotate(clock * .5); ctx.fillStyle = '#ff4d8f'; ctx.fillRect(-500, -500, 1000, 1000); ctx.fillStyle = '#ff7fb0'; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 500, i * TAU / 12, (i + .5) * TAU / 12); ctx.closePath(); ctx.fill(); } ctx.restore(); const k = bk(t / .3), g = r.g, B = g.k === 'dir' ? [g.d[0] * 4.4, g.d[1] * 2.2] : g.k === 'str' ? [0, 0] : [Math.sin(clock * 9) * 3.4, 0]; ctx.save(); ctx.translate(195, cy + 62); ctx.scale(k * 1.05, k * 1.05); ctx.rotate(Math.sin(clock * 3) * .05); ctx.save(); ctx.beginPath(); ctx.rect(-190, -190, 380, 236); ctx.clip(); gunArt(ctx, { c: GUNC[g.c], txt: g.txt, bend: B }); ctx.restore(); ctx.restore(); T(g.k === 'str' ? msg('repDraw') : msg('repDraw.2'), 195, Y.b0 + 34, 30 * k, { fill: '#ffe14d', st: INK, lw: 8, max: 330 }); if (t > .35) tag(msg('repDraw.format', { name: g.name }), 195, cy + 104, 19 * bk((t - .35) / .2), { bg: '#fff', fill: '#c81f5a', lw: 3 }); if (t > .6) T(msg('repDraw.3'), 195, cy + 138, 20 * bk((t - .6) / .2), { fill: '#fff', st: INK, lw: 6 }); }
  else { const k = bk(t / .25); ctx.save(); ctx.beginPath(); ctx.rect(X0, Y.b0, X1 - X0, Y.b1 - Y.b0); ctx.clip(); ctx.fillStyle = 'rgba(40,10,70,.55)'; ctx.fillRect(X0, Y.b0, 400, 500); ctx.translate(195, Y.b1 + 20 - k * 118); ctx.scale(2.5, 2.5); ctx.rotate(Math.sin(clock * 16) * .06); bossHead(ctx, { mood: 'laugh', talk: 1, t: clock }); ctx.restore(); for (let i = 0; i < 3; i++) T(msg('repDraw.4'), [92, 296, 200][i], Y.b0 + [96, 80, 46][i], (28 + i * 5) * bk((t - .1 - i * .12) / .2), { fill: '#ffe14d', st: INK, lw: 7 }); if (t > .3) { tag(msg('repDraw.5'), 195, Y.b1 - 22, 19, { bg: '#c81f3a', fill: '#fff', lw: 3 }); } }
}
function outDraw() { const h = 178, y = VH - h - 6 + (1 - ease(G.pt / .18)) * 200, left = G.need - G.got; panel(6, y, 378, h, { fill: '#fff3c4' }); T(G.outT ? msg('outDraw') : msg('outDraw.2'), 195, y + 25, 23, { fill: '#c81f3a' }); const poor = !G.L.hell && G.cash - 50 < (G.L.walls.length - G.w - 1) * 50; T((poor ? msg('outDraw.format', { left, cash: G.cash }) : msg('outDraw.format.2', { left, cash: G.cash })), 195, y + 51, 15.5, { fill: poor ? '#c81f3a' : '#5a2a30', w: 700, max: 350 }); button('more', 18, y + 68, 354, 54, msg('button.more'), { fill: '#ff2f7d', dk: '#9a0f4a', size: 25 }); button('quitrun', 105, y + 128, 180, 42, msg('button.quitrun'), { fill: '#8a7a98', dk: '#54485f', size: 17 }); }
function bannerDraw() { const b = G.ban; if (!b) return; const q = b.T - b.t, k = bk(q / .22), o = b.t < .2 ? b.t / .2 : 1, y = (Y.b0 + Y.b1) / 2; ctx.save(); ctx.globalAlpha = o; ctx.translate(195, y); ctx.rotate(-.045); ctx.scale(k, 1); ctx.fillStyle = INK; ctx.fillRect(-240, -46, 480, 92); ctx.fillStyle = PAL[G.li].fr; ctx.fillRect(-240, -41, 480, 82); T(b.s, 0, -12, 33, { fill: '#fff', st: INK, lw: 7, max: 330 }); T(b.sub, 0, 23, 21, { fill: '#ffe14d', st: INK, lw: 5 }); ctx.restore(); }
function tutor() {
  if (G.challenge || G.li || G.w || SV.tut || G.ph !== 'play') return; const y = Y.b0 + (Y.b1 - Y.b0) * (G.aim && G.ry < (Y.b0 + Y.b1) / 2 ? .69 : .315) - 30; if (G.wshots === 0) { if (!G.aim) { const q = (clock % 2.4) / 2.4, o = live()[5] || live()[0]; const x = lerp(90, o ? o.x : 195, ease(q * 1.6)), yy = lerp(Y.b1 - 20, (o ? o.y : 280) + 84, ease(q * 1.6)); hand2(x + 4, yy, 1.35); } tag(G.aim ? msg('tutor') : msg('tutor.2'), 195, y + 30, 18, { bg: '#2a1650', fill: '#ffe14d', lw: 3, max: 270 }); } else if (G.got === 0 && G.wshots >= 1 && G.wshots < 5 && !G.shots.length && G.lastA && G.lastA.t > .9 && G.lastA.t < 5 && !G.aim) tag(msg('tutor.3'), 195, y + 30, 16, { bg: '#2a1650', fill: '#ffe14d', lw: 3, max: 270 });
}
function amaDraw() { if (!G.ama) return; if (G.ama.t > .9 && G.ama.t < 2.6) tag(msg('amaDraw'), 195, Y.b1 - 20, 16.5, { bg: '#2a1650', fill: '#ffe14d', lw: 3 }); }
function paperDraw() { const p = G.paper; if (!p) return; const k = bk(p.t / .2), a = p.t > 1.7 ? (2 - p.t) / .3 : 1, s = p.s; ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(clamp(p.x, 100, 290), Math.min(p.y + 26 + p.t * 10, Y.b1 - 26)); ctx.rotate(Math.sin(p.t * 4) * .06); ctx.scale(k, k); ctx.font = `900 16px ${FONT}`; const w = ctx.measureText(s).width + 26; rr(-w / 2, -16, w, 32, 2); ink('#fffbe0', 2.6); T(s, 0, 1, 16, { fill: '#2f4fb0' }); ctx.restore(); }
function playDraw() {
  bgDraw(G.li); if (OX > 60) sideLive(); shakeOn(); ctx.save(); ctx.translate(OX, 0); boardDraw(); guide(); laneDraw(); crowdDraw(); reticle(); shotsDraw(); gunDraw(); hud(); if (G.ph === 'rep') repDraw(); paperDraw(); amaDraw(); bannerDraw(); if (G.ph === 'kick') { const y = (Y.b0 + Y.b1) / 2; tag(msg('playDraw'), 195, y, 34 * bk(G.pt / .3), { bg: '#c81f3a', fill: '#fff', lw: 4 }); } if (G.ph === 'clear' && G.pt > .3) { const k = bk((G.pt - .3) / .3); ctx.save(); ctx.translate(195, Y.b0 + 58); ctx.rotate(-.05); T(msg('playDraw.2'), 0, 0, 52 * k, { fill: '#ffe14d', st: INK, lw: 13 }); ctx.restore(); } lowBar(); tutor(); sayDraw(); if (G.warn > 0) tag(msg('playDraw.3'), 195, Y.b0 + 26, 17, { bg: '#c81f3a', fill: '#fff', lw: 3 }); if (G.cancel && G.aim) tag(msg('playDraw.4'), 195, Y.b1 - 24, 17, { bg: '#fff', fill: INK, lw: 3 }); if (G.ph === 'ask') askDraw(); if (G.ph === 'out') outDraw(); if (G.ph === 'broke') { panel(6, VH - 150, 378, 142, { fill: '#fff3c4' }); T(msg('playDraw.5'), 195, VH - 98, 34, { fill: '#c81f3a' }); T(msg('playDraw.6'), 195, VH - 55, 19, { fill: '#5a2a30', w: 700 }); } ctx.restore(); fxDraw(); shakeOff();
  // The play controls are drawn in the translated stall, including pause.
  if (host) for (const control of UI) control.x += OX;
}
function sideLive() { const L = words('sideLive'), i = Math.floor(clock / 3.2) % 6, s = i % 2 ? 1 : -1, x = CX + s * (258 + (i >> 1) * 92); if (x > 90 && x < VW - 90 && clock % 3.2 < 2.4) bubble(L[i], x, VH - 178, { size: 15.5, max: 170, k: (clock % 3.2) / .2 }); }
// ---------- 標題 ----------
function bigGun(x, y, s, t) { // 打了一個結的槍，槍口朝天
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const w = Math.sin(t * 3) * 3, pth = () => { ctx.beginPath(); ctx.moveTo(-10, 0); ctx.bezierCurveTo(-70, 6, -128, 8, -124, -40 + w); ctx.bezierCurveTo(-120, -78 + w, -62, -76 + w, -64, -38 + w); ctx.bezierCurveTo(-66, -6 + w, -128, -30 + w, -108 + w, -122); }; for (const [q, c] of [[27, INK], [20, '#6fe0e6'], [5, 'rgba(255,255,255,.65)']]) { ctx.save(); if (q === 5) ctx.translate(-3, -4); pth(); ctx.strokeStyle = c; ctx.lineWidth = q; ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore(); } ctx.save(); ctx.translate(-107 + w, -126); ctx.rotate(.2); rr(-15, -9, 30, 18, 4); ink('#ff7a1f', 3.4); el(0, -9, 8, 4); ink(INK, 0); ctx.restore();
  for (const [a, b, r] of [[-56, 2, .05], [-122, -34, 1.4], [-104, -72, 1.7]]) { ctx.save(); ctx.translate(a, b); ctx.rotate(r); rr(-9, -14, 18, 28, 2); ink('#f1ead8', 2.8); line([[-5, -9], [-4, 9]], 1.4, '#b7ad95'); ctx.restore(); } ctx.beginPath(); ctx.moveTo(-22, -17); ctx.lineTo(54, -20); ctx.quadraticCurveTo(98, -16, 104, 18); ctx.lineTo(82, 34); ctx.quadraticCurveTo(66, 14, 48, 16); ctx.lineTo(42, 52); ctx.lineTo(20, 52); ctx.lineTo(18, 17); ctx.lineTo(-22, 17); ctx.closePath(); ink('#25b8c9', 4); ctx.beginPath(); ctx.arc(8, 22, 11, 0, Math.PI); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); rr(-15, -11, 68, 23, 3); ink('#fff', 2.8); T(msg('bigGun'), 19, 1.6, 15, { fill: '#d11f3a' }); ctx.restore();
}
function heroDraw(cx, y0, h, t) { // 主視覺：老闆比讚，槍打了結，玩家一臉懷疑
  const s = clamp(Math.min(h / 236, VW / 2 / 166), .8, 1.45), by = y0 + h; ctx.save(); ctx.translate(cx, by); ctx.scale(s, s); el(0, -118, 172, 132); ctx.fillStyle = 'rgba(255,226,138,.22)'; ctx.fill(); el(0, -112, 128, 104); ctx.fillStyle = 'rgba(255,226,138,.28)'; ctx.fill(); for (const [x, y, c, r] of [[-140, -146, 1, .72], [140, -206, 2, .8], [146, -40, 4, .78]]) stamp(balB(c, 'n'), x, y + Math.sin(t * 1.8 + x) * 4, Math.sin(t * 1.3 + c) * .1, r);
  { const q = (t * .42) % 1, pt = k => { const a = k * 5.2; return [-72 - Math.sin(a) * 30 * k - k * 44, -170 - k * 40 + (1 - Math.cos(a)) * 16 * k]; }; for (let i = 0; i < 13; i++) { const p = pt(i / 13); el(p[0], p[1], 2.4, 2.4); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill(); } const p = pt(Math.min(1, q * 1.5)), e = pt(1); if (q < .66) { stamp(balB(0, 'n'), e[0] - 10, e[1] - 4, .1, .74); el(p[0], p[1], 6, 6); ink('#ffe14d', 2.8); } else { const k = (q - .66) / .34; ctx.globalAlpha = 1 - k; ctx.beginPath(); for (let i = 0; i < 20; i++) ctx.lineTo(e[0] - 10 + Math.cos(i * TAU / 20) * (i % 2 ? 16 : 34) * (.8 + k * .4), e[1] - 4 + Math.sin(i * TAU / 20) * (i % 2 ? 16 : 34) * (.8 + k * .4)); ctx.closePath(); ink('#fff', 3, '#ff4d8f'); T(msg('heroDraw'), e[0] - 10, e[1] - 3, 17, { fill: '#ff2f7d' }); ctx.globalAlpha = 1; } }
  ctx.save(); ctx.translate(38, -6); ctx.scale(1.3, 1.3); const say = t % 5 < 2.6; bossFront(ctx, { t, mood: 'smug', arms: 'thumb', look: -.6, lean: .09, talk: say ? 1 : 0 }); ctx.restore(); bigGun(30, -46, 1, t); ctx.save(); ctx.translate(61, -16); ctx.rotate(-1.3); handArt(ctx, 'fist'); ctx.restore();
  ctx.save(); ctx.translate(-117, 52); ctx.scale(2.2, 2.2); folk(ctx, { ...BOY, half: 1, mood: 'ok', look: .9, t, tilt: -.1, brow: 3.4 }); ctx.restore(); T(msg('heroDraw.2'), -150, -112 + Math.sin(t * 3) * 3, 30, { fill: '#ffe14d', st: INK, lw: 7 }); if (say) { ctx.save(); ctx.translate(54, -184); bubTo(words('heroDraw.3')[Math.floor(t / 5) % 4], (t % 5) / .2); ctx.restore(); } ctx.restore();
}
function bubTo(s, k) { const z = 19; ctx.font = `900 ${z}px ${FONT}`; const w = ctx.measureText(s).width + 26, h = 35; k = bk(k); ctx.scale(k, k); rr(-w / 2, -h - 10, w, h, 14); ink('#fff', 3); poly([[-8, -12], [0, 1], [8, -12]]); ctx.fillStyle = '#fff'; ctx.fill(); line([[-8, -10], [0, 1], [8, -10]], 3, INK); T(s, 0, -h / 2 - 9.5, z, { fill: INK }); }
function title(dt) {
  titleT += dt; const t = titleT, L = LEVELS[selL], P = PAL[selL]; bgDraw(selL, 1); if (VW > 470) { ctx.fillStyle = 'rgba(15,5,40,.35)'; ctx.fillRect(CX - 222, -bleedY, 444, fullHeight); } awn(ctx, CX - 226, CX + 226, -8 - bleedY, 22 + bleedY, P.stripe, 16, 9); for (let i = 0; i < 12; i++) bulb(ctx, CX - 200 + i * 36.4, 34 + Math.sin(i / 11 * Math.PI) * 5, (i + (clock * 3 | 0)) % 4 > 0, 5.6, '#fff2b0');
  const e = clamp((VH - 700) / 144, 0, 1.4), y1 = 80 + e * 10; logo(msg('title.logo'), CX - 62 - e * 4, y1, 62 + e * 10, t, { fill: '#fff', mid: '#ff4d8f', edge: INK, max: 250 }); ctx.save(); ctx.translate(CX + 10, y1 + 78 + e * 14); ctx.rotate(.055 + Math.sin(t * 2.2) * .012); logo(msg('title.logo.2'), 0, 0, 76 + e * 12, t - .15, { fill: '#ffe14d', mid: '#fff', edge: INK, max: 352, tilt: 1.8 }); ctx.restore(); if (t > .6) { ctx.save(); ctx.translate(CX + 118, y1 - 16); ctx.rotate(.12); tag(msg('title.2'), 0, 0, 18 * bk((t - .6) / .2), { bg: '#2fae5a', fill: '#fff', lw: 3 }); ctx.restore(); }
  const yT = VH - 262, h0 = y1 + 121 + e * 22; heroDraw(CX, h0, yT - h0 - 4, clock); // 檯面蓋住腳
  rr(CX - 260, yT - 4, 520, 14, 3); ink('#e8b06a', 3); ctx.fillStyle = P.ct; ctx.fillRect(CX - (VW > 470 ? 222 : VW / 2), yT + 10, VW > 470 ? 444 : VW, VH); ctx.fillStyle = P.ct2; for (let i = -5; i < 5; i++) if (Math.abs(i * 44 + 11) < 222) ctx.fillRect(CX + i * 44, yT + 10, 22, VH);
  button('precision', CX - 117, yT - 53, 234, 44, msg('challenge.menu'), { fill: '#238b79', dk: '#14594b', size: 18, sub: msg('challenge.best', { count: SV.precisionBest?.walls || 0 }) });
  LEVELS.forEach((l, i) => { const x = CX - 186 + i * 94, on = selL === i, lock = i > SV.open, y = yT + 18 - (on ? 5 : 0); button('l' + i, x, y, 90, 62, '', { fill: on ? '#ffe14d' : lock ? '#6a5a86' : '#fff3e0', dk: on ? '#a87a00' : '#3a2a5a', r: 10 }); const p = held === 'l' + i ? 4 : 0; if (lock) { ctx.save(); ctx.translate(x + 45, y + 21 + p); rr(-9, -4, 18, 14, 3); ink('#d5cbe6', 2.4); ctx.beginPath(); ctx.arc(0, -4, 6, Math.PI, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); } else if (i < 3) for (let k = 0; k < 3; k++) star5(x + 25 + k * 20, y + 20 + p, 9, k < (SV.star[l.id] || 0) ? '#ff2f7d' : '#cfc0d6'); else T(msg('title.format', { count: SV.best.hell || 0 }), x + 45, y + 20 + p, 17, { fill: '#c81f5a' }); T(l.n, x + 45, y + 45 + p, 19.5, { fill: lock ? '#e6dcf6' : INK, max: 80 }); });
  T(selL > SV.open ? msg('title.format.2', { n: LEVELS[selL - 1].n }) : L.sub, CX, yT + 98, 16.5, { fill: '#fff', st: INK, lw: 5, max: 370 }); button('go', CX - 148, yT + 114, 296, 62, selL > SV.open ? msg('title.3') : msg('title.4'), { fill: '#ff2f7d', dk: '#9a0f4a', size: 28, off: selL > SV.open }); const b = yT + 188; button('home', CX - 188, b, 122, 46, msg('button.home'), { fill: '#7a3fd0', dk: '#43207a', size: 17 }); button('book', CX - 61, b, 122, 46, msg('title.format.3', { length: Object.keys(SV.got).length, length1: PK.length }), { fill: '#1f9e6a', dk: '#0f5a3a', size: 17 }); button('sound', CX + 66, b, 122, 46, SV.sound ? msg('title.5') : msg('title.6'), { fill: '#2f7ae0', dk: '#194a94', size: 17 });
}
// ---------- 獎品牆 ----------
function book() {
  const li = Math.min(selL, SV.open); bgDraw(li, 1); ctx.fillStyle = 'rgba(20,5,45,.62)'; fillScreen(); const w = 372, x = CX - w / 2, top = 74, H = Math.min(VH - 74 - 74, 640), rows = 4, dh = 92, ch = (H - dh - 48) / rows; awn(ctx, x - 6, x + w + 6, 20, 26, PAL[li].stripe, 14, 9); ctx.save(); ctx.translate(CX, 34); ctx.rotate(-.03); tag(msg('book'), 0, 0, 25, { bg: '#ffe14d', fill: '#c81f3a', lw: 3.4 }); ctx.restore(); panel(x, top, w, H, { fill: '#5231a8' });
  PK.forEach((k, i) => { const cx = x + 8 + (i % 4) * 89.5, cy = top + 8 + (i >> 2) * ch, got = SV.got[k], on = bookSel === k; UI.push({ id: 'p:' + k, x: cx, y: cy, w: 86, h: ch - 5 }); rr(cx, cy, 86, ch - 5, 8); ink(on ? '#ffe14d' : got ? '#fff0d2' : '#3b2184', on ? 3.6 : 2.4); if (k === 'dusty' && got) { ctx.globalAlpha = .5; el(cx + 43, cy + ch * .42, 34, 28); ctx.fillStyle = '#d5cfe0'; ctx.fill(); ctx.globalAlpha = 1; } prize(k, cx + 43, cy + ch / 2 - (got ? 11 : 2), Math.min(1.12, ch / 76), !got); if (got) T(PRIZE[k].n, cx + 43, cy + ch - 17, 13.5, { fill: INK, max: 80 }); });
  const p = PRIZE[bookSel], got = SV.got[bookSel], y = top + H - dh - 34; rr(x + 8, y, w - 16, dh - 6, 10); ink('#fff', 2.8); prize(bookSel, x + 52, y + 43, 1.25, !got); if (got) { T(p.n, x + 98, y + 24, 20, { fill: '#c81f3a', al: 'left', max: 170 }); T(msg('book.format', { v: p.v }), x + w - 20, y + 24, 16, { fill: '#1f7a4a', al: 'right' }); TW(p.s, x + 98, y + 54, 16.5, w - 124, { fill: INK, al: 'left' }); } else { T(msg('book.2'), x + 98, y + 26, 20, { fill: '#7a6a90', al: 'left' }); T(p.t === 5 ? msg('book.3') : words('book.4')[p.t], x + 98, y + 55, 15.5, { fill: '#5a4a70', al: 'left', max: w - 122, w: 700 }); }
  T(msg('book.format.2', { length: Object.keys(SV.guns).length, length1: Object.keys(SV.titles).length, length2: RANKS.length }), CX, top + H - 19, 16, { fill: '#ffe14d' }); button('back', CX - 90, VH - 62, 180, 52, msg('button.back'), { fill: '#ff2f7d', dk: '#9a0f4a' });
}
// ---------- 結算：夜市獎品兌換券 ----------
function precisionResult(dt) {
  R.t += dt; bgDraw(0, 1); dim(.45);
  const w = Math.min(VW - 24, 392), x = CX - w / 2, y = (VH - 362) / 2;
  panel(x, y, w, 362, { fill: '#fff3d5' });
  T(R.win ? msg('challenge.win') : msg('challenge.try'), CX, y + 35, 29, { fill: '#c81f3a', max: w - 24 });
  const rows = [
    [msg('challenge.walls'), R.completed + '/3'],
    [msg('challenge.targets'), R.total + '/18'],
    [msg('challenge.streak', { count: R.streak }), ''],
    [msg('challenge.shots', { count: R.shots }), ''],
    [msg('challenge.points'), String(R.tix)],
  ];
  rows.forEach(([label, value], i) => { const yy = y + 77 + i * 39; T(label, x + 24, yy, 19, { fill: INK, al: 'left', max: w - 100 }); T(value, x + w - 24, yy, 23, { fill: '#15784e', al: 'right', max: 80 }); });
  if (R.rec) T(msg('challenge.record'), CX, y + 284, 21, { fill: '#c81f3a' });
  button('again', x + 12, y + 304, w * .58 - 16, 46, msg('result.23'), { fill: '#ff2f7d', dk: '#9a0f4a', size: 18 });
  button('quit', x + w * .58 + 4, y + 304, w * .42 - 16, 46, msg('button.quit'), { fill: '#7a3fd0', dk: '#43207a', size: 17 });
}
function result(dt) {
  if (R.challenge) return precisionResult(dt);
  R.t += dt; const t = R.t, w = 366, x = CX - w / 2, avail = VH - 134, h = 556, y = clamp(avail - h - 16, 8, 104), P = PAL[R.li]; bgDraw(R.li, 1); ctx.fillStyle = 'rgba(20,5,45,.5)'; fillScreen(); ctx.save(); const q0 = ease(t / .35); ctx.translate(CX, y + h / 2 + (1 - q0) * 500); ctx.rotate(-.012); ctx.translate(-CX, -(y + h / 2)); if (y > 46) { ctx.save(); ctx.translate(CX - 96, y + 26 - Math.min(60, y - 8) * ease((t - .5) / .4)); bossHead(ctx, { mood: R.kick ? 'angry' : R.win ? 'cry' : 'laugh', t: clock, look: .4 }); ctx.restore(); for (const k of [-54, 54]) { rr(CX - 96 + k - 9, y - 7, 18, 20, 8); ink(SKIN, 2.8); } }
  // 票的形狀：左右有撕線的齒
  const shape = d => { ctx.beginPath(); ctx.moveTo(x, y + d); ctx.lineTo(x + w, y + d); for (let i = 0; i < 23; i++) ctx.arc(x + w, y + d + 12 + i * (h - 24) / 22, 5.4, -Math.PI / 2, Math.PI / 2, true); ctx.lineTo(x + w, y + h + d); ctx.lineTo(x, y + h + d); for (let i = 22; i >= 0; i--) ctx.arc(x, y + d + 12 + i * (h - 24) / 22, 5.4, Math.PI / 2, -Math.PI / 2, true); ctx.closePath(); }; shape(7); ctx.fillStyle = 'rgba(15,0,30,.5)'; ctx.fill(); shape(0); ink('#ffd9e8', 3.4); const l = x + 20, r = x + w - 20; rr(l - 6, y + 10, w - 28, h - 20, 6); ink('#fffaf0', 2.6, '#e0145f'); rr(l - 6, y + 10, w - 28, 48, 6); ink('#b80f4c', 2.6, '#b80f4c'); T(msg('result'), l + 6, y + 35, 25, { fill: '#fff', al: 'left' }); T(R.li ? msg('board.note') : msg('result.format', { count: String(R.no).padStart(6, '0') }), r - 2, y + 26, 13, { fill: '#ffe9f2', al: 'right' }); T(R.hell ? msg('result.format.2', { n: LEVELS[R.li].n, wall: R.wall }) : R.win ? msg('result.format.3', { n: LEVELS[R.li].n }) : msg('result.format.4', { n: LEVELS[R.li].n, wall: R.wall }), r - 2, y + 44, 14, { fill: '#ffe14d', al: 'right' });
  const pz = R.prize && PRIZE[R.prize], py = y + 128; ctx.save(); ctx.translate(l + 64, py); for (let i = 0; i < 14; i++) { ctx.save(); ctx.rotate(i * TAU / 14 + t * .2); poly([[0, 0], [-9, -58], [9, -58]]); ctx.fillStyle = i % 2 ? '#ffe9a8' : '#ffc7dc'; ctx.fill(); ctx.restore(); } el(0, 0, 44, 44); ink(R.prize ? '#fff' : '#e6dff0', 3); ctx.restore(); const kz = bk((t - .45) / .35); if (R.prize) { if (t > .45) prize(R.prize, l + 64, py, 1.45 * kz); } else { ctx.save(); ctx.translate(l + 64, py + 8); ctx.scale(.86, .86); bossHead(ctx, { mood: 'angry', t: clock }); ctx.restore(); } if (R.isNew && t > .8) { ctx.save(); ctx.translate(l + 24, py - 44); ctx.rotate(-.2); tag(msg('result.2'), 0, 0, 15, { bg: '#15784e', fill: '#fff', lw: 2.4 }); ctx.restore(); }
  const mx = l + 128, mw = r - mx; T(msg('result.3'), mx, y + 78, 13.5, { fill: '#8a5a78', al: 'left', w: 700 }); T(pz ? pz.n : msg('result.4'), mx, y + 102, 26, { fill: '#c81f3a', al: 'left', max: mw }); if (pz) { TW(pz.s, mx, y + 130, 15, mw, { fill: '#5a3a50', al: 'left' }); T(msg('result.format.5', { v: pz.v }), mx, y + 176, 17, { fill: '#1f7a4a', al: 'left' }); } else TW(msg('result.5'), mx, y + 132, 15, mw - 10, { fill: '#5a3a50', al: 'left' });
  const cy = y + 196, cn = Math.round(R.spent * clamp((t - .6) / .6, 0, 1)); rr(l, cy, w - 40, 62, 9); ink('#ffe14d', 2.8); T(msg('result.format.6', { cn }), CX, cy + 20, 20, { fill: INK, max: w - 60 }); T(pz ? msg('result.format.7', { v: pz.v }) : msg('result.6'), CX, cy + 44, 18.5, { fill: '#c81f3a', max: w - 60 });
  const S = [[msg('result.7'), `${Math.round(R.acc * 100)}%`, msg('result.format.8', { hits: R.hits, shots: R.shots })], [msg('result.8'), msg('result.format.9', { pok: R.pok }), msg('result.format.10', { pno: R.pno })], [msg('result.9'), msg('result.format.11', { butt: R.butt }), R.butt ? msg('result.10') : msg('result.11')], [msg('result.12'), `${R.tix}`, R.hell ? msg('result.format.12', { count: SV.best.hell || 0 }) : msg('result.format.13', { count: SV.best[LEVELS[R.li].id] || 0 })]], sy = cy + 72; S.forEach((s, i) => { const cw = (w - 40) / 4, sx = l + cw * (i + .5); if (i) line([[l + cw * i, sy + 6], [l + cw * i, sy + 56]], 1.6, '#f0b8cc'); T(s[0], sx, sy + 10, 13, { fill: '#8a5a78', w: 700 }); T(s[1], sx, sy + 31, 20, { fill: INK, max: cw - 8 }); T(s[2], sx, sy + 51, 12.5, { fill: '#8a5a78', w: 700, max: cw - 6 }); });
  const ry = sy + 68; rr(l, ry, w - 40, 48, 9); ink('#f1e6ff', 2.6, '#7a3fd0'); T(msg('result.13'), l + 28, ry + 25, 14.5, { fill: '#7a3fd0' }); if (t > .9) T(R.label, (l + 52 + r) / 2, ry + 25, 24 * bk((t - .9) / .25), { fill: '#5a1fb0', max: w - 110 });
  const ny = ry + 60; T(msg('result.14'), l + 2, ny + 6, 13.5, { fill: '#8a5a78', al: 'left', w: 700 }); ctx.save(); ctx.translate(l + 6, ny + 32); ctx.rotate(-.025); bal(R.note, 19, w - 56).slice(0, 2).forEach((s, i) => { T(s, 0, i * 27, 19, { fill: '#2347a8', al: 'left', max: w - 50 }); }); T(msg('result.15'), w - 48, 58, 13.5, { fill: '#2347a8', al: 'right', w: 700 }); ctx.restore();
  const by = y + h - 66; ctx.setLineDash([7, 6]); line([[l - 6, by], [r + 6, by]], 2, '#e0145f'); ctx.setLineDash([]); if (!R.hell && R.win) for (let i = 0; i < 3; i++) { const k = bk((t - 1.1 - i * .16) / .2); if (t > 1.1 + i * .16) star5(l + 18 + i * 32, by + 25, 14 * Math.max(.01, k), i < R.star ? '#ffc629' : '#e0d3dc', 2.6); } else T(R.hell ? msg('result.format.14', { wall: R.wall }) : msg('result.format.15', { wall: LEVELS[R.li].walls.length - R.wall }), l + 2, by + 25, 18, { fill: INK, al: 'left' }); T(R.rec ? msg('result.16') : R.newT ? msg('result.17') : '', r - 4, by + 25, 19, { fill: '#e0145f', al: 'right' }); if (!R.openL) T(R.fine, CX, by + 47, 12.5, { fill: '#7a5068', w: 700 });
  if (t > 1.25) { if (!R.stp) { R.stp = 1; sfx('stamp'); shake(6); } const z = 1 + (1 - ease((t - 1.25) / .16)) * 1.5, s = R.kick ? msg('result.18') : R.win ? msg('result.19') : R.hell ? msg('result.20') : msg('result.21'); ctx.save(); ctx.translate(r - 38, y + 168); ctx.rotate(-.2); ctx.scale(z, z); ctx.globalAlpha = .82; rr(-39, -17, 78, 34, 5); ink(null, 4, '#e0253f'); T(s, 0, 1, 21, { fill: '#e0253f', max: 66 }); ctx.restore(); } ctx.restore();
  const b = VH - 122; if (R.openL && t > 1.3) tag(msg('result.format.16', { openL: R.openL }), CX, b - 14, 17.5 * bk((t - 1.3) / .25), { bg: '#15784e', fill: '#fff', lw: 3 }); button('again', CX - 150, b, 300, 58, R.win ? msg('result.22') : msg('result.23'), { fill: '#ff2f7d', dk: '#9a0f4a', size: 27 }); button('quit', CX - 150, b + 68, 145, 46, msg('button.quit'), { fill: '#7a3fd0', dk: '#43207a', size: 18 }); if (R.win && R.li < 3) button('nextL', CX + 5, b + 68, 145, 46, msg('result.format.17', { n: LEVELS[R.li + 1].n }), { fill: '#ff9a1f', dk: '#a35a0a', size: 18 }); else button('book', CX + 5, b + 68, 145, 46, msg('result.format.18', { length: Object.keys(SV.got).length, length1: PK.length }), { fill: '#1f9e6a', dk: '#0f5a3a', size: 18 }); fxDraw();
}
// ---------- 主迴圈 ----------
function frame(dt) {
  const language = document.getElementById('language');
  if (language) language.hidden = mode !== 'title' || !language.lang;
  A.on = !!SV.sound; clock += dt; const g = fxStep(paused ? 0 : dt); A.play(mode === 'play' ? SONGS[G.L.id] : SONGS.title); if (mode === 'play') { if (!paused && g > 0) { keyAim(g); step(g); } if (mode === 'play') { playDraw(); if (paused) { UI = []; pauseUI(msg('frame'), msg('frame.2'), SV.sound); } } } if (mode === 'title') title(dt); else if (mode === 'book') book(); else if (mode === 'result') { shakeOn(); result(dt); shakeOff(); }
}
function go(li) { selL = li; newRun(li); }
function onUI(id) {
  if (host && id === 'home') {
    if (mode === 'title') host.exit();
    return;
  }
  if (host && id === 'book') covered = mode;
  if (id === 'prot') { if (!paused) protest(); return; } if (id === 'more') { if (!paused && G.ph === 'out' && G.pt > .35) more(); return; } if (/^o\d$/.test(id)) { if (G && G.ph === 'ask' && !paused) answer(+id[1]); return; } sfx('click'); if (id === 'noask') { if (G.ph === 'ask') { G.ph = 'play'; G.pt = 0; } } else if (id === 'go') { if (selL <= SV.open) go(selL); } else if (id === 'precision') newRun(0, true); else if (id === 'again') { if (mode === 'result' ? R?.challenge : G?.challenge) newRun(0, true); else go(paused ? G.li : R.li); } else if (id === 'nextL') go(Math.min(3, R.li + 1)); else if (/^l\d$/.test(id)) { selL = +id[1]; } else if (id === 'home') goHome(); else if (id === 'book') mode = 'book'; else if (id === 'back' || id === 'quit') { mode = 'title'; paused = false; titleT = 0; if (id === 'quit') selL = Math.min(selL, SV.open); FX.p = []; FX.f = []; } else if (id === 'quitrun') finish(false, 'quit'); else if (id === 'sound') { SV.sound = SV.sound ? 0 : 1; A.on = !!SV.sound; A.mute(A.on); SV.save(); } else if (id === 'pause') { if (mode === 'play') { paused = true; G.aim = 0; } } else if (id === 'resume') paused = false; else if (id.startsWith('p:')) bookSel = id.slice(2);
}
const offY = () => PT === 'mouse' ? 0 : 84, aimAt = (x, y) => { setAim(x - OX, y - offY()); G.cancel = PT !== 'mouse' && y > VH - 58; };
function onDown(x, y) { if (mode !== 'play' || paused || !G) return; if (G.ph === 'clear' && G.pt > 1.2) { G.cl.k = 1; G.cl.t = 0; return; } if (G.ph === 'intro' && G.ama && G.ama.sh === 2 && G.ama.t > 3.4) { G.ama.t = 9; return; } if (G.ph !== 'play') return; G.aim = 1; G.aimT = 0; aimAt(x, y); if (G.gun.k !== 'jit') { G.rx = lerp(G.rx, G.ax, .5); G.ry = lerp(G.ry, G.ay, .5); } sfx('lift'); }
function onMove(x, y) { if (mode !== 'play' || paused || !G || G.ph !== 'play') return; if (G.aim || PT === 'mouse') aimAt(x, y); }
function onUp() { if (mode !== 'play' || paused || !G || !G.aim) return; G.aim = 0; if (G.cancel) { G.cancel = 0; return; } if (G.gun.k !== 'jit') { G.rx = G.ax; G.ry = G.ay; } fire(); }
function keyAim(dt) { if (!G || G.ph !== 'play') return; const v = 300 * dt, dx = (KEY.ArrowRight || KEY.d ? 1 : 0) - (KEY.ArrowLeft || KEY.a ? 1 : 0), dy = (KEY.ArrowDown || KEY.s ? 1 : 0) - (KEY.ArrowUp || KEY.w ? 1 : 0); if (dx || dy) setAim(G.ax + dx * v, G.ay + dy * v); }
function onHide() { if (mode === 'play') { paused = true; if (G) G.aim = 0; } }
function onKey(k) {
  if (mode === 'play') { if (k === 'Escape' || k === 'p') { paused = !paused; return true; } if (paused) { if (k === 'Enter' || k === ' ') paused = false; return true; } if (G.ph === 'ask') { if (/^[1-4]$/.test(k)) answer(k - 1); else if (k === 'x') onUI('noask'); return true; } if (G.ph === 'out') { if (k === 'Enter' || k === ' ') more(); return true; } if (k === ' ' || k === 'Enter') { G.cancel = 0; fire(); return true; } if (k === 'x') { protest(); return true; } return k.startsWith('Arrow'); }
  if (mode === 'title') { if (k === 'ArrowLeft') selL = Math.max(0, selL - 1); else if (k === 'ArrowRight') selL = Math.min(3, selL + 1); else if (k === 'Enter' || k === ' ') onUI('go'); else return false; return true; } if (mode === 'result') { if (k === 'Enter' || k === ' ') onUI('again'); else if (k === 'Escape') onUI('quit'); return true; } if (mode === 'book' && k === 'Escape') { onUI('back'); return true; } return false;
}
boot();
const BTN = { mat: 'ticket', q: ['#6a4a9e', '#3a2468'], main: ['#ff2f7d', '#9a0f4a'] }; // 按鈕的材質和安靜色，見 kit.js

})();
