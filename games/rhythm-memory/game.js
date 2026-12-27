"use strict";(function startRhythmMemory() {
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
// A pre-i18n page can receive this new script through the old worker.
const zhReady=()=>window.MGI18N?.contentVersions?.['rhythm-memory.zh-Hant']==='regulars-1';
const enReady=()=>window.MGI18N?.lang!=='en'||MGI18N.contentVersions?.['rhythm-memory.en']==='regulars-1';
if (!window.MGI18N?.has('rhythm-memory') || !MGI18N.has('score') || !zhReady() || !enReady()) {
  if (document.readyState !== 'loading') return mgLoadFailed();
  window.breakfastPending=true;
  if (!window.MGI18N) document.write('<script src="../../i18n.js"><\/script>');
  if (!window.MGI18N?.has('score')) document.write('<script src="../../lang/score/zh-Hant.js"><\/script>');
  if (!window.MGI18N?.has('rhythm-memory')||!zhReady()) document.write('<script src="lang/zh-Hant.js?v=20261228z"><\/script>');
  if(!enReady())document.write('<script src="lang/en.js?v=20261228z"><\/script>');
  document.addEventListener('DOMContentLoaded', startRhythmMemory, { once: true });
  return;
}
window.breakfastPending=false;window.breakfastTrials=true;
const { t: translateText, get: words } = MGI18N;
// English wraps by word and lays a few signs out differently; Traditional Chinese drawing is unchanged.
const EN = MGI18N.lang === 'en';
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
    if (mode === 'note') return 'play';
    return mode === 'album' ? albBack : mode;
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
  c.font = `${w} ${size}px ${FONT}`; const out = []; for (const para of String(s).split('\n')) { let line = ''; for (const ch of (EN ? para.match(/\S+\s*/g) || [] : para)) { if (c.measureText(EN ? (line + ch).trimEnd() : line + ch).width > max && line) { if ('，。！？、」：）'.includes(ch)) { line += ch; out.push(line); line = ''; continue; } out.push(line); line = ch; } else line += ch; } if (line) out.push(line); } return out;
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
function pauseUI(title, sub, soundOn) { dim(.68); const y = VH * .22, x = CX - 120; T(title, CX, y, 38, { fill: '#ffd23f', st: INK, lw: 10, max: VW - 30 }); T(sub, CX, y + 40, 16, { st: INK, lw: 4.5, w: 700, max: VW - 30 }); const b = VH * .22 + 74; const M = btnOpt(), qq = M.q || ['#3f9a5a', '#22643a'], mm = M.main || []; button('resume', x, b, 240, 56, translateText('pauseUI.resume'), { fill: mm[0], dk: mm[1] }); button('again', x, b + 68, 240, 50, translateText('pauseUI.again'), { fill: qq[0], dk: qq[1] }); button('sound', x, b + 130, 240, 50, soundOn ? translateText('soundOn') : translateText('soundOff'), { fill: '#4a90d9', dk: '#26578c' }); button('quit', x, b + 192, 240, 50, translateText('pauseUI.quit'), { fill: '#8a7078', dk: '#54424a' }); }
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

// 跟昨天一樣 資料：食物、常客、台詞、每一天。改字改數字都在這裡
// ---------- 食物：p 價錢，c 煎多久（0 是飲料，直接上盤） ----------
const FOOD = {
  A: { n: translateText('FOOD.A.n'), p: 35, c: 2.4 }, B: { n: translateText('FOOD.B.n'), p: 45, c: 2.9 }, T: { n: translateText('FOOD.T.n'), p: 25, c: 1.9 }, E: { n: translateText('FOOD.E.n'), s: translateText('FOOD.E.s'), p: 15, c: 2.1 }, H: { n: translateText('FOOD.H.n'), p: 20, c: 2.5 },
  R: { n: translateText('FOOD.R.n'), p: 35, c: 3.0 }, N: { n: translateText('FOOD.N.n'), p: 60, c: 3.3 }, S: { n: translateText('FOOD.S.n'), p: 20, c: 0 }, M: { n: translateText('FOOD.M.n'), p: 30, c: 0 }, K: { n: translateText('FOOD.K.n'), p: 20, c: 0 },
};
const FORDER = ['A', 'B', 'T', 'E', 'H', 'R', 'N', 'S', 'M', 'K'], isDrink = f => !FOOD[f].c, fname = f => FOOD[f].s || FOOD[f].n;
const CALLS = ['帥哥', '美女', '同學', '老闆'];
const callLabel = id => words('calls')[CALLS.indexOf(id)];
const gradeLabel = id => words('grades')['甲乙丙丁'.indexOf(id)];
// ---------- 十個常客。o 老樣子；c 想被怎麼叫；w 叫錯的反應；bonus 叫錯但他更開心 ----------
const REGS = {
  ol: { n: translateText('REGS.ol.n'), tag: translateText('REGS.ol.tag'), o: ['A', 'M'], c: '美女', f: { hair: 'long', hc: '#3a221c', top: 'shirt', tc: '#ffb9c8', tc2: '#fff', lany: 1, bot: 'skirt', bc: '#3b4256', shoe: 'shoe', lash: 1, lip: 1 },
    intro: translateText('REGS.ol.intro'), hurt: translateText('REGS.ol.hurt'), ok: words('REGS.ol.ok'), no: translateText('REGS.ol.no'), leave: translateText('REGS.ol.leave'), r: translateText('REGS.ol.r'),
    w: { 帥哥: translateText('REGS.ol.w.handsome'), 同學: translateText('REGS.ol.w.student'), 老闆: translateText('REGS.ol.w.boss') }, good: translateText('REGS.ol.good'), bad: translateText('REGS.ol.bad'), secret: translateText('REGS.ol.secret') },
  twin: { n: translateText('REGS.twin.n'), tag: translateText('REGS.twin.tag'), o: ['H', 'H', 'S'], c: '同學', twin: 1, f: { hair: 'buzz', top: 'uniform', tc: '#f6f3e6', tc2: '#ffd23f', bot: 'shorts', bc: '#3a5a8a', shoe: 'shoe', sc: '#fff', blush: 1 },
    intro: translateText('REGS.twin.intro'), hurt: translateText('REGS.twin.hurt'), ok: words('REGS.twin.ok'), no: translateText('REGS.twin.no'), leave: translateText('REGS.twin.leave'), r: translateText('REGS.twin.r'),
    w: { 帥哥: translateText('REGS.twin.w.handsome'), 美女: translateText('REGS.twin.w.pretty'), 老闆: translateText('REGS.twin.w.boss') }, good: translateText('REGS.twin.good'), bad: translateText('REGS.twin.bad'), secret: translateText('REGS.twin.secret') },
  gym: { n: translateText('REGS.gym.n'), tag: translateText('REGS.gym.tag'), o: ['E', 'E', 'E'], c: '帥哥', f: { hair: 'buzz', hc: '#22181a', skin: '#d9a070', top: 'tank', tc: '#ff5b3a', bot: 'shorts', bc: '#2b2b33', brow: 3.4, fat: 1, shoe: 'shoe' },
    intro: translateText('REGS.gym.intro'), hurt: translateText('REGS.gym.hurt'), ok: words('REGS.gym.ok'), no: translateText('REGS.gym.no'), leave: translateText('REGS.gym.leave'), r: translateText('REGS.gym.r'),
    w: { 美女: translateText('REGS.gym.w.pretty'), 同學: translateText('REGS.gym.w.student'), 老闆: translateText('REGS.gym.w.boss') }, good: translateText('REGS.gym.good'), bad: translateText('REGS.gym.bad'), secret: translateText('REGS.gym.secret') },
  late: { n: translateText('REGS.late.n'), tag: translateText('REGS.late.tag'), o: ['B', 'M'], c: '帥哥', f: { hair: 'spike', hc: '#2d1c1a', top: 'uniform', tc: '#f6f3e6', tc2: '#3a7ab0', bot: 'pants', bc: '#3b4256', shoe: 'shoe', sc: '#fff', sweat: 1 },
    intro: translateText('REGS.late.intro'), hurt: translateText('REGS.late.hurt'), ok: words('REGS.late.ok'), no: translateText('REGS.late.no'), leave: translateText('REGS.late.leave'), r: translateText('REGS.late.r'), short: 1,
    w: { 美女: translateText('REGS.late.w.pretty'), 同學: translateText('REGS.late.w.student'), 老闆: translateText('REGS.late.w.boss') }, good: translateText('REGS.late.good'), bad: translateText('REGS.late.bad'), secret: translateText('REGS.late.secret') },
  gong: { n: translateText('REGS.gong.n'), tag: translateText('REGS.gong.tag'), o: ['R', 'S'], c: '帥哥', bonus: '同學', f: { hair: 'bald', hc: '#b9b2aa', old: 1, top: 'tank', bot: 'shorts', bc: '#6d7a55', brow: 3 },
    intro: translateText('REGS.gong.intro'), hurt: translateText('REGS.gong.hurt'), ok: words('REGS.gong.ok'), no: translateText('REGS.gong.no'), leave: translateText('REGS.gong.leave'), r: translateText('REGS.gong.r'),
    w: { 美女: translateText('REGS.gong.w.pretty'), 同學: translateText('REGS.gong.w.student'), 老闆: translateText('REGS.gong.w.boss') }, good: translateText('REGS.gong.good'), bad: translateText('REGS.gong.bad'), secret: translateText('REGS.gong.secret') },
  dog: { n: translateText('REGS.dog.n'), tag: translateText('REGS.dog.tag'), o: ['T', 'H', 'S'], c: '美女', dog: 1, f: { hair: 'perm', hc: '#8a7a96', old: 1, top: 'floral', tc: '#4a7ab0', tc2: '#ffd23f', bot: 'pants', bc: '#5b4a72', lip: 1, ear: 1 },
    intro: translateText('REGS.dog.intro'), hurt: translateText('REGS.dog.hurt'), ok: words('REGS.dog.ok'), no: translateText('REGS.dog.no'), leave: translateText('REGS.dog.leave'), r: translateText('REGS.dog.r'),
    w: { 帥哥: translateText('REGS.dog.w.handsome'), 同學: translateText('REGS.dog.w.student'), 老闆: translateText('REGS.dog.w.boss') }, good: translateText('REGS.dog.good'), bad: translateText('REGS.dog.bad'), secret: translateText('REGS.dog.secret') },
  noodle: { n: translateText('REGS.noodle.n'), tag: translateText('REGS.noodle.tag'), o: ['N', 'K'], c: '老闆', towel: 1, f: { hair: 'side', hc: '#22181a', stache: 1, skin: '#e6b183', top: 'tee', tc: '#7fb5a0', bot: 'shorts', bc: '#3a4a6a', fat: 1, brow: 3 },
    intro: translateText('REGS.noodle.intro'), hurt: translateText('REGS.noodle.hurt'), ok: words('REGS.noodle.ok'), no: translateText('REGS.noodle.no'), leave: translateText('REGS.noodle.leave'), r: translateText('REGS.noodle.r'),
    w: { 帥哥: translateText('REGS.noodle.w.handsome'), 美女: translateText('REGS.noodle.w.pretty'), 同學: translateText('REGS.noodle.w.student') }, good: translateText('REGS.noodle.good'), bad: translateText('REGS.noodle.bad'), secret: translateText('REGS.noodle.secret') },
  teach: { n: translateText('REGS.teach.n'), tag: translateText('REGS.teach.tag'), o: ['T', 'E', 'K'], c: '同學', f: { hair: 'bun', hc: '#4a2e22', glasses: 1, top: 'polo', tc: '#5a8f6a', tc2: '#e8f2e0', bot: 'pants', bc: '#4b4440', shoe: 'shoe' },
    intro: translateText('REGS.teach.intro'), hurt: translateText('REGS.teach.hurt'), ok: words('REGS.teach.ok'), no: translateText('REGS.teach.no'), leave: translateText('REGS.teach.leave'), r: translateText('REGS.teach.r'),
    w: { 帥哥: translateText('REGS.teach.w.handsome'), 美女: translateText('REGS.teach.w.pretty'), 老闆: translateText('REGS.teach.w.boss') }, good: translateText('REGS.teach.good'), bad: translateText('REGS.teach.bad'), secret: translateText('REGS.teach.secret') },
  nurse: { n: translateText('REGS.nurse.n'), tag: translateText('REGS.nurse.tag'), o: ['B', 'E', 'S'], c: '美女', base: 'sleepy', f: { hair: 'pony', hc: '#2d1c1a', top: 'tee', tc: '#6fcfc0', tc2: '#fff', bot: 'pants', bc: '#6fcfc0', lash: 1, shoe: 'shoe', sc: '#fff' },
    intro: translateText('REGS.nurse.intro'), hurt: translateText('REGS.nurse.hurt'), ok: words('REGS.nurse.ok'), no: translateText('REGS.nurse.no'), leave: translateText('REGS.nurse.leave'), r: translateText('REGS.nurse.r'),
    w: { 帥哥: translateText('REGS.nurse.w.handsome'), 同學: translateText('REGS.nurse.w.student'), 老闆: translateText('REGS.nurse.w.boss') }, good: translateText('REGS.nurse.good'), bad: translateText('REGS.nurse.bad'), secret: translateText('REGS.nurse.secret') },
  mgr: { n: translateText('REGS.mgr.n'), tag: translateText('REGS.mgr.tag'), o: ['R', 'A', 'K'], c: '老闆', base: 'smug', f: { hair: 'side', hc: '#22181a', top: 'suit', tc: '#4a4f78', tc2: '#ff8fb0', bot: 'pants', bc: '#3a3f5c', shoe: 'shoe', fat: 1, glasses: 1 },
    intro: translateText('REGS.mgr.intro'), hurt: translateText('REGS.mgr.hurt'), ok: words('REGS.mgr.ok'), no: translateText('REGS.mgr.no'), leave: translateText('REGS.mgr.leave'), r: translateText('REGS.mgr.r'),
    w: { 帥哥: translateText('REGS.mgr.w.handsome'), 美女: translateText('REGS.mgr.w.pretty'), 同學: translateText('REGS.mgr.w.student') }, good: translateText('REGS.mgr.good'), bad: translateText('REGS.mgr.bad'), secret: translateText('REGS.mgr.secret') },
};
const REG_IDS = Object.keys(REGS);
// 工地八人團
const CREW = { n: translateText('CREW.n'), tag: translateText('CREW.tag'), f: { hair: 'helmet', capc: '#ffd23f', hc: '#22181a', stache: 1, skin: '#d99a68', top: 'vest', tc: '#ff7a2f', stripe: '#e8f06a', bot: 'pants', bc: '#4a5a80', shoe: 'boot', fat: 1, brow: 3 }, intro: words('CREW.intro'), ok: words('CREW.ok'), leave: translateText('CREW.leave'), hurt: translateText('CREW.hurt'), no: translateText('CREW.no') };
// ---------- 說法 ----------
const SAY = {
  usual: words('SAY.usual'), nod: words('SAY.nod'), yest: words('SAY.yest'),
  any: words('SAY.any'), same: words('SAY.same'), again: words('SAY.again'),
  hurry: words('SAY.hurry'),
};
const SAYS = {
  ok: words('SAYS.ok'), no: words('SAYS.no'), leave: words('SAYS.leave'), hurt: words('SAYS.hurt'),
  wait: words('SAYS.wait'), empty: words('SAYS.empty'), eat: words('SAYS.eat'), air: words('SAYS.air'),
  full: words('SAYS.full'), tray: words('SAYS.tray'), noCall: words('SAYS.noCall'), glare: words('SAYS.glare'),
};
const GOSSIP = words('GOSSIP'), YEAH = words('YEAH');
const PAPERS = [words('PAPERS'), words('PAPERS.2'), words('PAPERS.3'), words('PAPERS.4')];
const MILK = words('MILK'), WCSAY = words('WCSAY'), RELIEF = words('RELIEF');
// ---------- 每一天。gap 幾秒來一個；pat 耐心秒數；pw 完美範圍；k 說法的比重；cs 喊人時全世界變多慢 ----------
const DAYS = [
  { n: translateText('DAYS.n'), s: translateText('DAYS.s'), sub: translateText('DAYS.sub'), dur: 75, gap: 4.6, pat: 20, pw: .17, say: 2.0, callT: 1.9, cs: .15, food: 'ABEHSM', old: [], neu: ['ol', 'twin', 'gym', 'late'], str: .42, k: { again: 1 }, re: { again: 1 }, ev: [], mail: translateText('DAYS.mail') },
  { n: translateText('DAYS.n.2'), s: translateText('DAYS.s.2'), sub: translateText('DAYS.sub.2'), dur: 80, gap: 3.8, pat: 14, pw: .16, say: 1.8, callT: 1.7, cs: .2, food: 'ABTEHRSM', old: ['ol', 'twin', 'gym', 'late'], neu: ['gong', 'dog'], str: .32, k: { usual: 1 }, re: { again: 1, usual: 1 }, ev: [[20, 'hurry'], [38, 'jam'], [62, 'hurry']], note: 16, mail: translateText('DAYS.mail.2') },
  { n: translateText('DAYS.n.3'), s: translateText('DAYS.s.3'), sub: translateText('DAYS.sub.3'), dur: 85, gap: 3.5, pat: 12.8, pw: .15, say: 1.7, callT: 1.55, cs: .25, food: 'ABTEHRNSMK', old: ['ol', 'twin', 'gym', 'late', 'gong', 'dog'], neu: ['noodle', 'teach'], str: .25, k: { usual: 1, mod: 2.2 }, re: { again: 1, mod: 2 }, ev: [[16, 'gossip'], [36, 'crew'], [54, 'jam'], [68, 'gossip'], [76, 'hurry']], note: 18, mail: translateText('DAYS.mail.3') },
  { n: translateText('DAYS.n.4'), s: translateText('DAYS.s.4'), sub: translateText('DAYS.sub.4'), dur: 88, gap: 3.1, pat: 11.8, pw: .14, say: 1.6, callT: 1.4, cs: .3, food: 'ABTEHRNSMK', old: ['ol', 'twin', 'gym', 'late', 'gong', 'dog', 'noodle', 'teach'], neu: ['nurse', 'mgr'], str: .22, k: { usual: 1, yest: 1.4, mod: 1.4, same: 1.6 }, re: { again: 1, mod: 1, same: 1 }, ev: [[14, 'paper'], [30, 'gas'], [44, 'hurry'], [56, 'gossip'], [70, 'crew'], [80, 'jam']], note: 20, mail: translateText('DAYS.mail.4') },
  { n: translateText('DAYS.n.5'), s: translateText('DAYS.s.5'), sub: translateText('DAYS.sub.5'), dur: 90, gap: 2.8, pat: 11.4, pw: .13, say: 1.45, callT: 1.3, cs: .35, food: 'ABTEHRNSMK', old: REG_IDS, neu: [], str: .2, k: { usual: .7, yest: 1.3, mod: 1.4, same: 1.2, any: 1.8 }, re: { again: 1, mod: 1.2, same: 1, any: 1 }, ev: [[12, 'gossip'], [24, 'hurry'], [34, 'gas'], [48, 'paper'], [58, 'crew'], [70, 'jam'], [78, 'gossip'], [84, 'hurry']], note: 20, mail: translateText('DAYS.mail.5') },
  { n: translateText('DAYS.n.6'), s: translateText('DAYS.s.6'), sub: translateText('DAYS.sub.6'), dur: 95, gap: 2.7, pat: 11.4, pw: .125, say: 1.4, callT: 1.25, cs: .4, food: 'ABTEHRNSMK', old: REG_IDS, neu: [], str: .18, sport: 1, k: { usual: 1.4, yest: 1.2, mod: 1.2, same: 1.1, any: 1 }, re: { again: 1, mod: 1, same: 1, any: 1 }, ev: [[10, 'relay'], [20, 'crew'], [34, 'gossip'], [44, 'relay'], [52, 'gas'], [62, 'crew'], [74, 'relay'], [80, 'jam'], [88, 'hurry']], note: 18, mail: translateText('DAYS.mail.6') },
  { n: translateText('DAYS.n.7'), s: translateText('DAYS.s.7'), sub: translateText('DAYS.sub.7'), dur: 1e9, gap: 3.0, pat: 12.6, pw: .115, say: 1.3, callT: 1.15, cs: .5, food: 'ABTEHRNSMK', old: REG_IDS, neu: [], str: .22, hell: 1, k: { usual: 1, yest: 1.2, mod: 1.5, same: 1.2, any: 1 }, re: { again: 1, mod: 1.5, same: 1, any: 1 }, ev: [[10, 'hurry'], [18, 'gossip'], [30, 'gas'], [42, 'crew'], [54, 'paper'], [62, 'jam'], [74, 'hurry'], [84, 'gossip'], [96, 'crew']], loop: 100, note: 15, mail: translateText('DAYS.mail.7') },
];
const BAN = { jam: words('BAN.jam'), gas: words('BAN.gas'), gossip: words('BAN.gossip'), paper: words('BAN.paper'), crew: words('BAN.crew'), relay: words('BAN.relay') };
// ---------- 稱號：由上往下找第一個符合的 ----------
const TITLES = [
  [translateText('TITLES'), translateText('TITLES.2'), s => s.hell && s.t >= 150], [translateText('TITLES.3'), translateText('TITLES.4'), s => s.win && !s.ask && !s.wrong && !s.lost && s.served > 9], [translateText('TITLES.5'), translateText('TITLES.6'), s => s.milk >= 5], [translateText('TITLES.7'), translateText('TITLES.8'), s => s.win && s.callOk >= 6 && !s.callNo], [translateText('TITLES.9'), translateText('TITLES.10'), s => s.callNo >= 4],
  [translateText('TITLES.11'), translateText('TITLES.12'), s => s.ask >= 5], [translateText('TITLES.13'), translateText('TITLES.14'), s => s.burn >= 5], [translateText('TITLES.15'), translateText('TITLES.16'), s => s.eat >= 5], [translateText('TITLES.17'), translateText('TITLES.18'), s => s.perf >= 24], [translateText('TITLES.19'), translateText('TITLES.20'), s => s.gos >= 6 && s.win],
  [translateText('TITLES.21'), translateText('TITLES.22'), s => s.win && s.lost < 1], [translateText('TITLES.23'), translateText('TITLES.24'), s => s.win], [translateText('TITLES.25'), translateText('TITLES.26'), s => s.hell], [translateText('TITLES.27'), translateText('TITLES.28'), s => s.served >= 5], [translateText('TITLES.29'), translateText('TITLES.30'), () => 1],
];
const LOSEL = words('LOSEL'), WINL = words('WINL');
const TIPS = words('TIPS');

// ---------- 音效：鏟子、油、封口機；配樂：清晨口琴 ----------
const SFX = {
  sizz(p = 1) { if (A.gap('siz', .06)) return; A.hiss(.5, .22, 5200 * p, 'highpass', 3000); A.hiss(.12, .3, 2600, 'bandpass', 900); }, fry() { if (A.gap('fry', .3)) return; A.hiss(.34, .045, 6200, 'highpass'); if (Math.random() < .5) A.hiss(.03, .12, 3000, 'bandpass', 0, .1); },
  clang(p = 1) { A.tone(1960 * p, .4, .2, 'triangle'); A.tone(2937 * p, .28, .13, 'sine'); A.tone(4310 * p, .16, .07, 'sine'); A.hiss(.04, .5, 4200, 'highpass'); A.tone(180, .09, .35, 'square', 80); }, flip() { A.tone(700, .06, .2, 'triangle', 1000); A.hiss(.06, .3, 2400); }, raw() { A.hiss(.09, .3, 900, 'bandpass', 400); A.tone(260, .12, .22, 'triangle', 170); }, burn() { A.hiss(.7, .3, 1400, 'bandpass', 300); A.tone(200, .3, .16, 'sawtooth', 90); }, scrape() { for (let i = 0; i < 3; i++) A.hiss(.06, .4, 3200, 'bandpass', 1400, i * .06); },
  pour() { A.tone(300, .22, .2, 'sine', 760); A.hiss(.2, .14, 2200, 'bandpass', 3400); A.tone(1300, .05, .12, 'square', 0, .2); A.hiss(.05, .3, 3000, 'bandpass', 0, .2); }, burp() { A.tone(130, .3, .4, 'sawtooth', 75, 0, null, .12); A.tone(90, .24, .3, 'square', 60, .05); }, smack() { A.hiss(.06, .7, 1200); A.tone(150, .14, .6, 'square', 55); },
  come() { A.tone(988, .09, .12, 'triangle'); A.tone(1319, .13, .12, 'triangle', 0, .08); }, say(p = 1) { if (A.gap('say', .12)) return; A.talk(4, 230 * p, .1, 'triangle', .075); }, hey() { A.talk(3, 330, .2, 'sawtooth', .1); }, heart() { A.tone(520, .16, .24, 'triangle', 420); A.tone(392, .4, .24, 'triangle', 250, .16); A.hiss(.12, .2, 4000, 'highpass', 0, .14); }, leave() { A.tone(330, .16, .26, 'sawtooth', 230); A.tone(220, .34, .28, 'sawtooth', 110, .14); }, wrong() { A.tone(200, .11, .26, 'square', 180); A.tone(160, .2, .26, 'square', 130, .12); },
  tick2() { A.tone(1100, .03, .12, 'square'); }, soul() { [392, 494, 587, 784, 988, 1175].forEach((f, i) => { A.tone(f, .5, .16, 'triangle', 0, i * .07, null, .02); A.tone(f / 2, .5, .1, 'sawtooth', 0, i * .07); }); A.tone(110, 1.1, .4, 'sine', 220); }, dash() { for (let i = 0; i < 9; i++) A.tone(i % 2 ? 210 : 260, .05, .2, 'square', 0, i * .075); A.tone(900, .5, .1, 'sine', 1500, .1, null, .05); }, door() { A.tone(140, .12, .5, 'square', 60); A.hiss(.08, .4, 700, 'lowpass'); }, flush() { A.hiss(.9, .24, 1600, 'bandpass', 300); },
  gas() { A.tone(420, .06, .3, 'square', 380); A.tone(1240, .1, .16, 'triangle', 900); A.hiss(.09, .3, 3000); }, gasok() { A.hiss(.6, .5, 500, 'lowpass', 1800); A.tone(90, .4, .4, 'sine', 180); }, off() { A.tone(320, .6, .24, 'sine', 50); A.hiss(.4, .2, 900, 'lowpass', 120); }, paper() { A.hiss(.16, .4, 3600, 'highpass'); A.hiss(.1, .3, 2000, 'bandpass', 0, .09); }, blab() { A.talk(7, 380, .1, 'sawtooth', .07); }, yum() { for (let i = 0; i < 3; i++) A.hiss(.05, .3, 1100, 'bandpass', 600, i * .09); }, stamp() { A.tone(95, .2, .7, 'sine', 40); A.hiss(.06, .5, 900, 'lowpass'); }, whistle() { A.tone(2350, .3, .16, 'square', 0, 0, null, .05); A.tone(2350, .5, .16, 'square', 0, .36, null, .05); }, egg() { A.hiss(.08, .4, 2200, 'bandpass', 700); A.tone(500, .12, .2, 'triangle', 200); }, wind() { A.hiss(.9, .3, 500, 'bandpass', 1900); },
};
const harp = (f, d, at, M) => { A.tone(f, d * .95, .13, 'square', 0, at, M, .014); A.tone(f * 2, d * .85, .07, 'sawtooth', 0, at, M, .014); A.tone(f * 1.5, d * .7, .03, 'square', 0, at, M); A.hiss(.04, .05, f * 3, 'bandpass', 0, at, M); };
// 伴奏：手風琴一搭一搭，鏟子敲在二、四拍
const morning = (c, i, at, M, st) => { const [r, t, f] = chord(c); if (i === 0 || i === 4) A.tone(i ? f / 2 : r / 2, st * 1.5, .34, 'triangle', 0, at, M); if (i % 4 === 2) for (const q of [r * 2, t * 2, f * 2]) A.tone(q, st * .7, .045, 'sawtooth', 0, at, M); if (i % 4 === 2) { A.tone(3300, .1, .05, 'triangle', 0, at, M); A.hiss(.03, .2, 5200, 'highpass', 0, at, M); } A.hiss(.03, i % 2 ? .04 : .08, 8000, 'highpass', 0, at, M); };
const rush = (c, i, at, M, st) => { morning(c, i, at, M, st); const [r] = chord(c); if (i % 2 === 1) A.tone(r, st * .5, .12, 'square', 0, at, M); if (i % 4 === 0) A.tone(120, .1, .4, 'sine', 46, at, M); if (i % 4 === 2) A.hiss(.06, .2, 1800, 'bandpass', 0, at, M); };
const LEAD1 = seq(`E5 . G5 . C6 . G5 .  A5 . G5 E5 G5 . . .  F5 . A5 . G5 . E5 .  D5 . E5 D5 C5 . . -  E5 . G5 . C6 . G5 .  A5 . B5 C6 D6 . . .  C6 . A5 . G5 . E5 .  D5 . G4 B4 C5 . . -
 F5 . F5 A5 C6 . A5 .  G5 . E5 G5 C5 . . .  D5 . D5 F5 A5 . F5 .  G5 A5 G5 E5 D5 . . .  F5 . F5 A5 C6 . A5 .  G5 . E5 G5 E5 . . .  D5 . E5 F5 G5 . B4 .  C5 . . - G4 - C5 -`);
const CH1 = ['C', 'C', 'F', 'G', 'C', 'G', 'F', 'C', 'F', 'C', 'Dm', 'G', 'F', 'C', 'G', 'C'];
const LEAD2 = seq(`C5 C5 E5 G5 C6 . G5 .  A5 A5 F5 A5 G5 . . .  F5 F5 A5 F5 E5 . C5 .  D5 E5 D5 B4 G4 . . -  C5 C5 E5 G5 C6 . G5 .  A5 A5 C6 A5 G5 . E5 .  F5 A5 G5 F5 E5 D5 B4 D5  C5 . C5 . C5 . . -`);
const CH2 = ['C', 'F', 'F', 'G', 'C', 'F', 'G', 'C'];
const LEAD3 = seq(`A5 . E5 . A5 B5 C6 .  B5 . G5 . E5 . . .  F5 . A5 . F5 E5 D5 .  E5 G#4 B4 E5 E5 . . -  A5 . E5 . A5 B5 C6 .  D6 . B5 . G5 . . .  F5 E5 D5 F5 E5 C5 B4 G#4  A4 . A4 . A4 . . -`);
const CH3 = ['Am', 'G', 'Dm', 'E', 'Am', 'G', 'E', 'Am'];
const SONGS = { title: { bpm: 100, lead: LEAD1, chords: CH1, inst: harp, back: morning, swing: .16 }, day: { bpm: 120, lead: LEAD1, chords: CH1, inst: harp, back: morning }, busy: { bpm: 134, lead: LEAD1, chords: CH1, inst: harp, back: rush }, sport: { bpm: 144, lead: LEAD2, chords: CH2, inst: harp, back: rush }, hell: { bpm: 154, lead: LEAD3, chords: CH3, inst: harp, back: rush } };

// ---------- 圖：食物、客人、店面、煎台，全部用程式畫 ----------
const C = { mint: '#8fd3bd', mint2: '#6fb9a2', mintD: '#2f6b5c', red: '#e8432e', yolk: '#ffc62e', cream: '#fff6e0', steel: '#c3ccd2', steel2: '#98a4ad', steelD: '#5d6870', dark: '#1f3b36' };
const bakeBox = (k, w, h, fn, res) => bake(k, w, h, g => { g.translate(-w / 2, -h / 2); fn(g); }, res);
const cupArt = (g, w, h, liq, o = {}) => { const p = () => { g.beginPath(); g.moveTo(-w, -h); g.lineTo(w, -h); g.lineTo(w * .78, h); g.quadraticCurveTo(0, h + 3, -w * .78, h); g.closePath(); }; if (o.straw) { line([[w * .3, -h], [w * .55, -h - 11]], 6, INK, g); line([[w * .3, -h], [w * .55, -h - 11]], 3, o.straw, g); } p(); ink('#f4fbff', 2.4, INK, g); g.save(); p(); g.clip(); g.fillStyle = liq; g.fillRect(-w, -h + 5, w * 2, h * 2 + 4); if (o.ice) for (const [x, y, a] of [[-w * .4, -h + 12, .3], [w * .3, -h + 10, -.4], [-w * .05, -h + 21, .7], [w * .4, -h + 24, .2]]) { g.save(); g.translate(x, y); g.rotate(a); rr(-4.4, -4.4, 8.8, 8.8, 2, g); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1; g.stroke(); g.restore(); } g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-w * .72, -h, 3.4, h * 2); g.restore(); p(); ink(null, 2.4, INK, g); rr(-w - 2, -h - 3, w * 2 + 4, 6, 2.5, g); ink(o.lid || C.red, 2, INK, g); if (o.t) { rr(-w * .55, -1, w * 1.1, 12, 2, g); g.fillStyle = o.tb || 'rgba(255,255,255,.85)'; g.fill(); T(o.t, 0, 5.4, 9, { fill: o.tc || C.red }, g); } };
const browned = (g, pts, c = 'rgba(178,96,30,.75)') => { for (const [x, y, a, b, r] of pts) { el(x, y, a, b, r || 0, g); g.fillStyle = c; g.fill(); } };
// 每個食物畫在 ±24 裡
const FART = {
  A(g) { for (let i = 0; i < 3; i++) { const x = -15 + i * 14.5; g.save(); g.translate(x, i === 1 ? 1 : 0); rr(-8.5, -13, 16, 26, 6, g); ink('#f7dfa2', 2.3, INK, g); browned(g, [[-2, -7, 4, 2, .3], [3, 6, 3, 2, -.3]], 'rgba(196,122,40,.6)'); g.restore(); } g.save(); g.translate(20, 2); el(0, 0, 6, 12, 0, g); ink('#ffcf45', 2.2, INK, g); g.beginPath(); g.ellipse(0, 0, 3.2, 7.4, 0, 0, 5); g.strokeStyle = '#f7ecca'; g.lineWidth = 2.2; g.stroke(); for (const [x, y] of [[-1, -4], [1.5, 1], [-1, 5]]) { el(x, y, 1.3, 1.3, 0, g); g.fillStyle = '#4f9a4a'; g.fill(); } g.restore(); g.beginPath(); g.moveTo(-21, -5); g.bezierCurveTo(-14, 4, -10, -8, -3, 0); g.bezierCurveTo(3, 7, 6, -7, 13, 0); g.strokeStyle = '#7a3412'; g.lineWidth = 3; g.lineCap = 'round'; g.stroke(); for (const [x, y] of [[-17, 7], [-4, -8], [-1, 8], [9, -8]]) { el(x, y, 1.3, 1.3, 0, g); g.fillStyle = '#4f9a4a'; g.fill(); } },
  B(g) { rr(-19, 6, 38, 10, 5, g); ink('#e9a550', 2.3, INK, g); g.beginPath(); g.moveTo(-21, 5); for (let i = 0; i < 6; i++) g.quadraticCurveTo(-17.5 + i * 7, i % 2 ? 1 : 11, -14 + i * 7, 5); g.lineTo(21, 1); g.lineTo(-21, 1); g.closePath(); ink('#7cc254', 2, INK, g); rr(-20, -3, 40, 6, 3, g); ink('#7a3f22', 2, INK, g); poly([[-19, -4], [19, -4], [11, 2], [4, -3], [-5, 3], [-11, -3]], g); ink('#ffd23f', 1.5, INK, g); g.beginPath(); g.moveTo(-20, -5); g.bezierCurveTo(-20, -23, 20, -23, 20, -5); g.closePath(); ink('#f0ae54', 2.4, INK, g); el(-6, -14, 7, 2.4, -.35, g); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill(); for (const [x, y, a] of [[-10, -10, .4], [-1, -14, 0], [7, -11, -.5], [12, -9, .3], [2, -9, .2]]) { el(x, y, 2, 1.1, a, g); g.fillStyle = '#fff4d2'; g.fill(); } },
  T(g) { for (const [dx, dy] of [[5, -4], [-4, 2]]) { g.save(); g.translate(dx, dy); poly([[-19, 13], [0, -15], [19, 13]], g); ink('#fff3d8', 2.4, INK, g); g.save(); poly([[-19, 13], [0, -15], [19, 13]], g); g.clip(); g.fillStyle = '#c9803a'; g.fillRect(-20, 10, 40, 5); g.fillStyle = '#ffd23f'; g.fillRect(-20, 1, 40, 4); g.fillStyle = '#ff9aa0'; g.fillRect(-20, 5, 40, 3); g.restore(); g.restore(); } browned(g, [[-6, -3, 3, 2, .4]], 'rgba(214,150,70,.5)'); },
  E(g) { g.beginPath(); g.moveTo(-20, 2); g.bezierCurveTo(-23, -13, -7, -10, -3, -16); g.bezierCurveTo(4, -21, 9, -12, 15, -11); g.bezierCurveTo(26, -7, 20, 5, 17, 9); g.bezierCurveTo(12, 19, 3, 12, -5, 15); g.bezierCurveTo(-14, 18, -18, 10, -20, 2); g.closePath(); ink('#fffdf4', 2.6, INK, g); g.save(); g.clip(); g.strokeStyle = 'rgba(205,130,50,.6)'; g.lineWidth = 6; g.stroke(); g.restore(); g.beginPath(); el(-1, -1, 9.5, 8.6, 0, g); ink(C.yolk, 2, INK, g); el(-4, -4, 3.2, 2, -.5, g); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); },
  H(g) { for (const [y, s] of [[-6, 1], [7, -1]]) { g.save(); g.translate(0, y); g.rotate(-.18); rr(-22, -6.4, 44, 12.8, 6.4, g); ink('#d9542c', 2.5, INK, g); g.save(); rr(-22, -6.4, 44, 12.8, 6.4, g); g.clip(); g.fillStyle = 'rgba(255,220,180,.4)'; g.fillRect(-20, -5, 40, 3); g.restore(); for (let i = -2; i < 3; i++) line([[i * 8 - 3, 3], [i * 8 + 2, -3]], 2.2, '#8a2a12', g); g.restore(); } },
  R(g) { for (const [dx, dy] of [[3, -8], [-2, 6]]) { g.save(); g.translate(dx, dy); poly([[-20, -4], [15, -7], [20, 1], [-15, 5]], g); ink('#fbf4e2', 2.4, INK, g); poly([[-15, 5], [20, 1], [20, 6], [-15, 10]], g); ink('#e3d2ac', 2, INK, g); browned(g, [[-8, -1, 6, 2, -.1], [6, -3, 5, 2, -.1], [12, 0, 3, 1.4, 0]], 'rgba(205,130,46,.85)'); for (const [x, y] of [[-13, 1], [0, 1], [10, -5]]) { el(x, y, 1.2, .9, 0, g); g.fillStyle = '#d9542c'; g.fill(); } g.restore(); } g.beginPath(); g.moveTo(-8, -10); g.bezierCurveTo(0, -4, 6, -14, 14, -8); g.strokeStyle = '#5a2410'; g.lineWidth = 3; g.lineCap = 'round'; g.stroke(); },
  N(g) { rr(-24, 4, 48, 11, 4, g); ink('#b9783c', 2.3, INK, g); el(0, 2, 22, 12, 0, g); ink('#39424a', 2.5, INK, g); g.save(); el(0, 1, 18, 9.4, 0, g); g.clip(); g.fillStyle = '#8a4a1e'; g.fillRect(-20, -12, 40, 26); for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-20, -8 + i * 2.6); g.bezierCurveTo(-8, -14 + i * 2.8, 6, 2 + i * 2, 20, -9 + i * 2.5); g.strokeStyle = i % 2 ? '#f3cf74' : '#e2ac48'; g.lineWidth = 2.2; g.stroke(); } g.restore(); el(6, -4, 9, 6.4, 0, g); ink('#fffdf4', 1.9, INK, g); el(7, -4.6, 4, 3.4, 0, g); ink(C.yolk, 1.4, INK, g); for (const [x, y] of [[-10, -2], [-5, 4], [-13, 3], [2, 6]]) { el(x, y, 1.8, 1.8, 0, g); ink('#7cc254', 1, INK, g); } line([[-24, 2], [-30, 1]], 4, INK, g); line([[24, 2], [30, 1]], 4, INK, g); },
  S(g) { cupArt(g, 13, 18, '#fbeccb', { t: translateText('FART.t'), tc: '#a5642a', lid: '#7cc254', straw: '#7cc254' }); },
  M(g) { g.translate(0, 1); cupArt(g, 17, 21, '#d8a873', { t: translateText('FART.t.2'), tc: '#fff', tb: '#a05a2a', ice: 1, lid: C.red, straw: C.red }); },
  K(g) { cupArt(g, 13, 18, '#c4502a', { t: translateText('FART.t.3'), ice: 1, lid: '#ffb52e', straw: '#ffb52e' }); },
};
const fimg = (f, st = '') => bake('f' + f + st, 68, 64, g => { FART[f](g); if (st) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = st === 'raw' ? 'rgba(255,238,214,.62)' : st === 'burnt' ? 'rgba(24,12,10,.84)' : 'rgba(255,255,255,.9)'; g.fillRect(-60, -60, 120, 120); } }, 3);
const food = (f, x, y, s = 1, a = 0, st = '', sy = s) => stamp(fimg(f, st), x, y, a, s, sy);
// ---------- 客人 ----------
const sportF = (f, no) => ({ ...f, hair: 'cap', capc: '#e8432e', capt: '', top: 'tee', tc: '#fffdf4', tc2: '#e8432e', txt: no, lany: 0, bot: 'shorts', bc: '#2f73d9' });
const dogArt = (g, t = 0, happy = 0) => { const w = Math.sin(t * (happy ? 16 : 5)) * (happy ? .5 : .2); g.save(); g.translate(-15, -4); g.rotate(-.6 + w); el(-6, 0, 9, 4.4, 0, g); ink('#e0a052', 2, INK, g); g.restore(); el(0, 4, 14, 11, 0, g); ink('#e0a052', 2.2, INK, g); g.save(); g.translate(8, -8 + Math.sin(t * 3) * .6); for (const s of [-1, 1]) { poly([[s * 5, -7], [s * 12, -17], [s * 12, -3]], g); ink('#c07a34', 2, INK, g); } el(0, 0, 12.5, 11, 0, g); ink('#e8ae62', 2.3, INK, g); el(2, 5, 7.4, 5.4, 0, g); g.fillStyle = '#fff3d8'; g.fill(); for (const s of [-4.4, 5.6]) { el(s, -1.6, 1.8, 2.2, 0, g); g.fillStyle = INK; g.fill(); el(s, -6, 1.6, 1.1, 0, g); g.fillStyle = '#fff3d8'; g.fill(); } el(2, 2.6, 2.6, 1.9, 0, g); g.fillStyle = INK; g.fill(); if (happy) { el(3, 9, 2.8, 4, 0, g); ink('#ff7f8f', 1.4, INK, g); } else { g.beginPath(); g.arc(0, 5, 2.4, .2, 2.6); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke(); } g.restore(); line([[2, 3], [13, 3]], 4, C.red, g); };
const HOLDS = { gym(g) { line([[-13, -4], [13, -4]], 5, INK, g); for (const x of [-13, 13]) { rr(x - 4, -12, 8, 16, 2, g); ink('#4b555c', 1.8, INK, g); } }, gong(g) { g.save(); g.translate(3, -5); g.rotate(-.1); rr(-15, -11, 28, 21, 1, g); ink('#efe9d6', 1.8, INK, g); T(translateText('HOLDS'), -5, -5, 6.4, { fill: INK }, g); for (const y of [0, 3.5, 7]) line([[-12, y], [10, y]], 1, '#9a917f', g); g.restore(); }, mgr(g) { rr(-9, -3, 20, 15, 3, g); ink('#7a3f22', 1.8, INK, g); rr(-3, -7, 8, 5, 2, g); ink(null, 1.8, INK, g); }, teach(g) { line([[0, 2], [7, -12]], 4.4, INK, g); line([[0, 2], [7, -12]], 2.4, C.red, g); }, ol(g) { rr(-4, -11, 9, 14, 2, g); ink('#2b2b33', 1.6, INK, g); rr(-2.6, -9, 6, 9, 1, g); g.fillStyle = '#9fe0ff'; g.fill(); }, noodle(g) { line([[0, 3], [2, -13]], 4, INK, g); line([[0, 3], [2, -13]], 2, '#b9783c', g); el(3, -16, 6, 4, .2, g); ink('#c3ccd2', 1.8, INK, g); } };
// 畫一個客人（腳底在原點，由櫃台遮住下半身）。o:{mood,talk,t,look,no}
function person(g, id, o = {}) {
  const R = REGS[id], base = o.f || (R ? R.f : CREW.f), f = o.no ? sportF(base, o.no) : base, mood = o.mood && o.mood !== 'ok' ? o.mood : (R && R.base) || 'ok', q = { ...f, mood, talk: o.talk, t: o.t || 0, look: o.look, tilt: o.tilt, armL: o.armL, armR: o.armR, moving: o.moving, step: o.step, face: o.face, sweat: o.sweat || f.sweat };
  if (R && R.twin) { g.save(); g.scale(.76, .76); g.save(); g.translate(-16, o.moving ? 0 : Math.max(0, Math.sin((o.t || 0) * 5)) * -2.4); folk(g, { ...q, look: (o.look || 0) + .3, talk: o.talk && Math.sin((o.t || 0) * 5) > 0 }); g.restore(); g.save(); g.translate(16, o.moving ? 0 : Math.max(0, -Math.sin((o.t || 0) * 5)) * -2.4); folk(g, { ...q, face: o.moving ? o.face : -1, look: .3, talk: o.talk && Math.sin((o.t || 0) * 5) < 0, tc2: o.no ? q.tc2 : '#7cc254', seed: 2 }); g.restore(); g.restore(); return; }
  if (R && HOLDS[id] && !o.no && o.armR === undefined) { q.hold = HOLDS[id]; q.armR = id === 'gym' ? -.5 + Math.sin((o.t || 0) * 3) * .5 : id === 'mgr' ? 1.2 : -.35; }
  folk(g, q); if (R && R.towel && !o.no) { line([[-8, -43], [-9, -30]], 7, INK, g); line([[-8, -43], [-9, -30]], 4.4, '#fffdf4', g); line([[11, -43], [12, -30]], 7, INK, g); line([[11, -43], [12, -30]], 4.4, '#fffdf4', g); }
  if (R && R.dog && !o.nodog) { g.save(); g.translate(27, o.moving ? -13 : -25); g.scale(.92, .92); if (o.moving && o.face < 0) g.scale(-1, 1); dogArt(g, o.t || 0, mood === 'happy' || mood === 'love'); g.restore(); }
}
// 只有頭（紙條、圖鑑、泡泡用）
function face(g, id, o = {}) { const R = REGS[id], b = o.f || (R ? R.f : CREW.f), f = { ...(o.no ? sportF(b, o.no) : b), mood: o.mood || (R && R.base) || 'ok', t: o.t || 0, look: o.look || 0, talk: o.talk }; if (R && R.twin) { for (const s of [-1, 1]) { g.save(); g.translate(s * 9.5, s * 1); g.scale(.72 * -s, .72); headArt(g, f); g.restore(); } return; } headArt(g, f); if (R && R.dog) { g.save(); g.translate(16, 6); g.scale(.5, .5); dogArt(g, f.t); g.restore(); } }
// ---------- 店面（由裡往外看）----------
const slipV = (g, x, y, s, bg = '#fff6e0', col = C.red) => { if (EN) { g.font = `900 12px ${FONT}`; const l = Math.min(84, g.measureText(s).width + 14); rr(x - 11, y, 22, l, 2, g); ink(bg, 2, INK, g); g.save(); g.translate(x, y + l / 2 + 1); g.rotate(Math.PI / 2); T(s, 0, 0, 12, { fill: col, max: l - 8 }, g); g.restore(); el(x, y + 2, 2, 2, 0, g); ink('#c9a24a', 1, INK, g); return; } const h = [...s].length * 15 + 12; rr(x - 11, y, 22, h, 2, g); ink(bg, 2, INK, g); [...s].forEach((c, i) => T(c, x, y + 14 + i * 15, 13.5, { fill: col }, g)); el(x, y + 2, 2, 2, 0, g); ink('#c9a24a', 1, INK, g); };
const tiles = (g, x, y, w, h, s, c1, c2) => { g.fillStyle = c1; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = c2; g.lineWidth = 1.6; for (let i = x; i <= x + w; i += s) line([[i, y], [i, y + h]], 1.6, c2, g); for (let j = y; j <= y + h; j += s) line([[x, j], [x + w, j]], 1.6, c2, g); g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = x, a = 0; i < x + w; i += s, a++) for (let j = y, b = 0; j < y + h; j += s, b++) if ((a * 7 + b * 3) % 5 === 0) g.fillRect(i + 3, j + 3, s - 6, 4); g.restore(); };
const scooter = (g, x, y, c, s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); for (const q of [-19, 19]) { el(q, -7, 7.6, 7.6, 0, g); ink('#2b2b33', 2, INK, g); el(q, -7, 2.8, 2.8, 0, g); ink(C.steel, 1, INK, g); } g.beginPath(); g.moveTo(-27, -14); g.quadraticCurveTo(-24, -28, -8, -26); g.lineTo(0, -14); g.lineTo(9, -14); g.lineTo(13, -34); g.quadraticCurveTo(21, -32, 22, -15); g.lineTo(14, -7); g.lineTo(-10, -7); g.closePath(); ink(c, 2.2, INK, g); rr(-26, -31, 21, 6, 3, g); ink('#2b2b33', 1.8, INK, g); line([[13, -34], [6, -39]], 3.4, INK, g); line([[13, -34], [16, -43]], 2, INK, g); el(17, -45, 3.4, 2.6, .3, g); ink('#cfe3ec', 1.4, INK, g); el(20, -27, 2.6, 3, 0, g); ink('#fff3b0', 1.2, INK, g); g.restore(); };
const stool = (g, x, y, s = 1, c = C.red) => { g.save(); g.translate(x, y); g.scale(s, s); for (const q of [-9, -3, 4, 10]) line([[q * .8, -20], [q * 1.15, 0]], 4.6, INK, g); for (const q of [-9, -3, 4, 10]) line([[q * .8, -20], [q * 1.15, 0]], 2.4, c, g); rr(-11.5, -26, 23, 7, 3, g); ink(c, 2, INK, g); el(0, -23, 3, 1.4, 0, g); g.fillStyle = INK; g.fill(); g.restore(); };
const terrazzo = (g, x, y, w, h) => { g.fillStyle = '#d9d2c0'; g.fillRect(x, y, w, h); let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const n = w * h / 60; for (let i = 0; i < n; i++) { el(x + r() * w, y + r() * h, .8 + r() * 2.2, .6 + r() * 1.3, r() * 3, g); g.fillStyle = ['#a9b7a6', '#8d7f74', '#fffaf0', '#c98a74', '#6f7f7a'][r() * 5 | 0]; g.fill(); } for (let i = x + 60; i < x + w; i += 118) line([[i, y], [i - 14, y + h]], 1.6, '#b39a5a', g); };
const BG = { wl: 62, wr: 74, fl: 0 };
function bgGeom(w, cy) { const wide = w > 600; BG.wl = wide ? Math.max(150, w * .27) : w * .17; BG.wr = wide ? Math.max(170, w * .29) : w * .22; BG.fl = cy - Math.max(74, cy * .24); BG.door = wide ? BG.wl - 74 : BG.wl * .5 - 1; BG.dw = wide ? 58 : 48; BG.tv = [w - (wide ? 96 : BG.wr * .5 + 1), wide ? 112 : 106]; }
function bgArt(g, w, cy) {
  const wide = w > 600, { wl, wr, fl } = BG, sx = wl, sw = w - wl - wr;
  // 街景
  g.save(); g.beginPath(); g.rect(sx, 0, sw, fl + 2); g.clip(); const q = g.createLinearGradient(0, 40, 0, fl); q.addColorStop(0, '#8fd8ee'); q.addColorStop(.6, '#ffe9b0'); q.addColorStop(1, '#ffd089'); g.fillStyle = q; g.fillRect(sx, 0, sw, fl); el(sx + sw * .72, 78, 22, 22, 0, g); g.fillStyle = '#fff6cf'; g.fill();
  const bh = fl - 14, cols = ['#efc7a0', '#cfe0d8', '#f3dca0', '#dcb8a8', '#c9d3e0'], sg = words('bgArt'); const bw = 92, n = Math.ceil(sw / bw) + 1; for (let i = 0; i < n; i++) { const x = sx - 18 + i * bw, top = 74 + (i * 37 % 40), c = cols[i % 5]; g.fillStyle = c; g.fillRect(x, top, bw, bh - top); line([[x, bh], [x, top], [x + bw, top], [x + bw, bh]], 2.2, INK, g); if (i % 2) { rr(x + 20, top - 15, 26, 15, 3, g); ink('#b9c6cc', 1.8, INK, g); } else line([[x + 60, top], [x + 60, top - 18], [x + 50, top - 12], [x + 70, top - 12]], 1.6, INK, g);
    for (let r = 0; top + 14 + r * 38 < bh - 58; r++) for (const k of [0, 1]) { const X = x + 10 + k * 40, Y = top + 12 + r * 38; rr(X, Y, 30, 24, 1, g); ink('#6a8a9c', 1.7, INK, g); for (let b = 1; b < 5; b++) line([[X + b * 6, Y - 1], [X + b * 6, Y + 27]], 1.2, '#f4f4ee', g); line([[X - 2, Y + 27], [X + 32, Y + 27]], 2.4, '#f4f4ee', g); if ((i + r + k) % 3 === 0) { el(X + 9, Y + 23, 4, 4, 0, g); g.fillStyle = '#5a9a4a'; g.fill(); el(X + 18, Y + 23, 4, 3, 0, g); g.fillStyle = C.red; g.fill(); } }
    rr(x + 3, bh - 50, bw - 6, 36, 1, g); ink('#8b9aa2', 1.8, INK, g); for (let y = bh - 46; y < bh - 14; y += 5) line([[x + 5, y], [x + bw - 5, y]], 1, '#6d7b83', g); rr(x + 6, bh - 66, bw - 12, 16, 2, g); ink([C.red, '#2f73d9', '#2f8f5a'][i % 3], 1.8, INK, g); T(sg[i % 5], x + bw / 2, bh - 57.5, 12, { fill: '#fff' }, g); }
  line([[sx, 88], [sx + sw * .5, 98], [sx + sw, 84]], 1.4, INK, g); line([[sx, 96], [sx + sw * .5, 108], [sx + sw, 94]], 1.4, INK, g); g.fillStyle = '#9aa0a0'; g.fillRect(sx, bh - 14, sw, 40); g.fillStyle = '#f4f0dc'; for (let i = sx; i < sx + sw; i += 26) g.fillRect(i, bh - 4, 14, 3);
  const sc = ['#e8432e', '#4a90d9', '#ffc62e', '#fffdf4', '#7a5ad0', '#2f8f5a']; for (let i = 0, x = sx + 26; x < sx + sw; i++, x += 56) scooter(g, x, bh + 4, sc[i % 6], .94); g.restore();
  // 地板
  terrazzo(g, 0, fl, w, cy - fl + 14); line([[0, fl], [w, fl]], 3, INK, g);
  // 左牆：廁所門
  for (const [x, W] of [[0, wl], [w - wr, wr]]) { g.fillStyle = '#fbf0d4'; g.fillRect(x, 0, W, fl + 1); tiles(g, x, fl - 62, W, 62, 15.5, '#a8dfca', '#e8fbf2'); line([[x, fl - 62], [x + W, fl - 62]], 3, C.mintD, g); } line([[wl, 0], [wl, fl]], 4, INK, g); line([[w - wr, 0], [w - wr, fl]], 4, INK, g); g.fillStyle = 'rgba(60,30,10,.12)'; g.fillRect(0, fl, w, 7);
  if (wide) { // 價目表
    const mx = 18, mw = BG.door - BG.dw / 2 - 36, mh = fl - 78 - 60 < 90 ? 96 : fl - 150; rr(mx, 60, mw, mh + 18, 5, g); ink('#c23a26', 3, INK, g); rr(mx + 5, 65, mw - 10, mh + 8, 3, g); ink('#fffdf4', 1.6, INK, g); T(translateText('bgArt.2'), mx + mw / 2, 77, 15, { fill: C.red }, g); const nn = Math.floor((mh - 14) / 17); FORDER.slice(0, nn).forEach((f, i) => { T(FOOD[f].n, mx + 14, 97 + i * 17, 13, { al: 'left', fill: INK, max: EN ? mw - 56 : undefined }, g); T(FOOD[f].p, mx + mw - 14, 97 + i * 17, 13, { al: 'right', fill: C.red }, g); if (!EN) line([[mx + 62, 100 + i * 17], [mx + mw - 38, 100 + i * 17]], 1, '#c9b9a0', g); });
    const X = w - wr + 22; rr(X, 66, 74, 92, 3, g); ink('#fffdf4', 2.4, INK, g); g.fillStyle = C.red; g.fillRect(X + 1.5, 67.5, 71, 16); T(translateText('bgArt.3'), X + 37, 76, 11.5, {}, g); T(translateText('calendar'), X + 37, 109, 36, { fill: C.red }, g); T(translateText('bgArt.4'), X + 37, 134, 11.5, { fill: INK }, g); T(translateText('bgArt.5'), X + 37, 149, 11.5, { fill: INK }, g); }
  if (!wide) { const X = 9, W = wl - 20; rr(X, 66, W, 56, 2, g); ink('#fffdf4', 2, INK, g); g.fillStyle = C.red; g.fillRect(X + 1, 67, W - 2, 12); T(translateText('bgArt.6'), X + W / 2, 96, 21, { fill: C.red, max: W - 6 }, g); T(translateText('bgArt.7'), X + W / 2, 113, 11, { fill: INK, max: W - 4 }, g); }
  // 廁所門
  const dx = BG.door, dw = BG.dw, dh = 92; rr(dx - dw / 2 - 4, fl - dh - 4, dw + 8, dh + 5, 2, g); ink('#7a5a3a', 2.4, INK, g); rr(dx - dw / 2, fl - dh, dw, dh, 1, g); ink('#4a7f9a', 2.2, INK, g); rr(dx - dw / 2 + 7, fl - dh + 26, dw - 14, 22, 2, g); ink('#3d6c84', 1.6, INK, g); rr(dx - dw / 2 + 7, fl - dh + 54, dw - 14, 28, 2, g); ink('#3d6c84', 1.6, INK, g); el(dx + dw / 2 - 7, fl - 40, 2.8, 2.8, 0, g); ink(C.yolk, 1.4, INK, g); rr(dx - 18, fl - dh + 5, 36, 16, 3, g); ink('#fffdf4', 1.8, INK, g); T(translateText('bgArt.8'), dx, fl - dh + 13.5, 12, { fill: '#26578c' }, g);
  // 右邊：折疊桌、紅椅子
  const tx = w - (wide ? wr * .5 : wr * .42), ty = fl + 26; stool(g, tx - 40, ty + 6, 1); rr(tx - 28, ty - 38, 62, 7, 2, g); ink('#d9e4e6', 2.2, INK, g); line([[tx - 22, ty - 31], [tx + 24, ty + 4]], 3, INK, g); line([[tx + 26, ty - 31], [tx - 18, ty + 4]], 3, INK, g); rr(tx + 4, ty - 53, 10, 15, 2, g); ink(C.red, 1.8, INK, g); T(translateText('bgArt.9'), tx + 9, ty - 45, 9, {}, g); el(tx - 12, ty - 42, 8, 3.4, 0, g); ink('#fffdf4', 1.6, INK, g); if (wide) { stool(g, tx + 52, ty + 8, 1); stool(g, tx - 78, ty + 2, .96, '#2f73d9'); const lx = 70; stool(g, lx, fl + 30, 1); stool(g, lx + 34, fl + 34, 1); }
  // 上緣：鐵捲門、紅白遮雨棚、菜單紙條
  g.fillStyle = '#9fb0b6'; g.fillRect(0, 0, w, 30); for (let y = 5; y < 30; y += 6) line([[0, y], [w, y]], 1.6, '#76868d', g); for (let i = 0, x = 0; x < w; i++, x += 24) { g.beginPath(); g.moveTo(x, 28); g.lineTo(x + 24, 28); g.lineTo(x + 24, 44); g.arc(x + 12, 44, 12, 0, Math.PI); g.closePath(); ink(i % 2 ? '#fffdf4' : C.red, 2, INK, g); }
}
const tvArt = (g, on, t) => { rr(-36, -27, 72, 50, 6, g); ink('#2b2b33', 2.6, INK, g); rr(-31, -22, 62, 40, 3, g); ink('#6fb4d8', 1.6, INK, g); g.save(); rr(-31, -22, 62, 40, 3, g); g.clip(); g.save(); g.translate(-6, -5); g.scale(.56, .56); headArt(g, { hair: 'long', hc: '#5b3320', lip: 1, lash: 1, talk: 1, t, mood: 'ok' }); g.restore(); g.fillStyle = '#c23a26'; g.fillRect(-31, 6, 62, 13); g.restore(); };
// ---------- 廚房這邊：煎台底座、磁磚、桌機兩側的雜物 ----------
function kitchenArt(g, w, h, L) { // 原點在 (0, L.cy)
  tiles(g, 0, 0, w, h, 22, '#8fd3bd', '#c9f0e2'); const top = L.gy - L.cy - 8;
  // 櫃台檯面
  g.fillStyle = '#dfe6ea'; g.fillRect(0, 0, w, top); g.fillStyle = '#f7fafb'; g.fillRect(0, 3, w, 5); line([[0, 0], [w, 0]], 4, INK, g); g.fillStyle = 'rgba(120,140,150,.35)'; for (let i = 0; i < w; i += 37) { g.fillRect(i, 34 + (i * 7 % 23), 18, 1.6); } line([[0, top], [w, top]], 4, INK, g); g.fillStyle = 'rgba(20,50,44,.22)'; g.fillRect(0, top + 2, w, 7);
  if (w > 600) { const l = L.x - 14, r = L.x + L.w + 14, b = h; // 左：瓦斯、蛋、豆漿桶
    g.fillStyle = '#b8c4cb'; g.fillRect(0, b - 150, l - 10, 12); line([[0, b - 150], [l - 10, b - 150], [l - 10, b - 138], [0, b - 138]], 2.6, INK, g); for (const x of [18, l - 26]) line([[x, b - 138], [x, b]], 7, INK, g);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { el(34 + i * 15, b - 160 - k * 17, 7, 8, 0, g); ink('#f3cda0', 1.6, INK, g); if (i === 4) { rr(24, b - 158 - k * 17, 82, 9, 2, g); ink('#a8927a', 1.8, INK, g); } }
    if (l > 190) { rr(126, b - 212, 58, 62, 6, g); ink('#e6edf0', 2.6, INK, g); el(155, b - 212, 29, 7, 0, g); ink('#fbeccb', 2.4, INK, g); T(translateText('kitchenArt'), 155, b - 180, 16, { fill: '#a5642a' }, g); } const gx = l * .5 - 6; rr(gx - 26, b - 98, 52, 96, 16, g); ink('#9aa8b0', 3, INK, g); rr(gx - 12, b - 114, 24, 18, 5, g); ink('#7d8b93', 2.4, INK, g); T(translateText('kitchenArt.2'), gx, b - 52, 17, { fill: C.red, st: '#fff', lw: 4 }, g); rr(gx + 46, b - 62, 50, 58, 5, g); ink(C.red, 2.6, INK, g); T(translateText('kitchenArt.3'), gx + 71, b - 34, 14, {}, g);
    g.fillStyle = '#b8c4cb'; g.fillRect(r + 10, b - 150, w - r, 12); line([[w, b - 150], [r + 10, b - 150], [r + 10, b - 138], [w, b - 138]], 2.6, INK, g); for (const x of [r + 28, w - 18]) line([[x, b - 138], [x, b]], 7, INK, g);
    const sx = r + 60; rr(sx - 34, b - 244, 68, 94, 8, g); ink('#ff8f4a', 2.8, INK, g); rr(sx - 24, b - 232, 48, 18, 3, g); ink('#39424a', 2, INK, g); T(translateText('kitchenArt.4'), sx, b - 222.5, 13, { fill: '#9fe89a' }, g); rr(sx - 22, b - 206, 44, 44, 4, g); ink('#fff6e0', 2, INK, g); g.save(); g.translate(sx, b - 182); g.scale(.8, .8); FART.K(g); g.restore(); const sc = [['#e8432e', translateText('kitchenArt.5')], ['#3a1c12', translateText('kitchenArt.6')], ['#ffc62e', translateText('kitchenArt.7')], ['#7cc254', translateText('kitchenArt.8')]]; sc.forEach(([c, s], i) => { const X = r + 118 + i * 30; if (X > w - 14) return; rr(X - 10, b - 186, 20, 36, 5, g); ink(c, 2.2, INK, g); poly([[X - 5, b - 186], [X + 5, b - 186], [X, b - 200]], g); ink(c, 2, INK, g); T(s, X, b - 167, 13, { st: INK, lw: 3 }, g); });
    for (let i = 0; i < 6; i++) { rr(r + 40, b - 24 - i * 13, 56, 14, 4, g); ink(i % 2 ? '#fffdf4' : '#ffe0d6', 2, INK, g); } rr(r + 120, b - 88, 64, 84, 5, g); ink('#4a90d9', 2.6, INK, g); T(translateText('kitchenArt.9'), r + 152, b - 48, 17, { st: INK, lw: 4 }, g); }
}
function griddleArt(g, w, h) { rr(2, 6, w - 4, h - 6, 12, g); ink('#4a545b', 3.4, INK, g); rr(2, 2, w - 4, h - 12, 12, g); ink('#7f8d96', 3.4, INK, g); rr(10, 9, w - 20, h - 27, 8, g); ink('#aab6bd', 2, '#5d6870', g); g.save(); rr(10, 9, w - 20, h - 27, 8, g); g.clip(); g.strokeStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < 26; i++) { const x = (i * 83) % w, y = 12 + (i * 47) % (h - 32); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y - 8); g.stroke(); } poly([[w * .08, 0], [w * .2, 0], [w * .06, h], [-w * .06, h]], g); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill(); poly([[w * .55, 0], [w * .6, 0], [w * .46, h], [w * .41, h]], g); g.fill(); for (let i = 0; i < 4; i++) { const x = 10 + (w - 20) * (i + .5) / 4; el(x, h / 2 - 4, 37, 34, 0, g); g.fillStyle = 'rgba(70,74,78,.24)'; g.fill(); el(x + 5, h / 2 + 2, 24, 18, .4, g); g.fillStyle = 'rgba(90,60,30,.16)'; g.fill(); } g.restore(); for (const x of [w * .14, w * .38, w * .62, w * .86]) { el(x, h - 7, 5, 4.4, 0, g); ink(C.red, 1.8, INK, g); line([[x, h - 7], [x + 2, h - 10]], 1.4, '#fff', g); } }
const spatArt = g => { line([[-46, 26], [-8, 4]], 9, INK, g); line([[-46, 26], [-8, 4]], 5.4, '#b9783c', g); line([[-12, 6], [2, -2]], 6, INK, g); line([[-12, 6], [2, -2]], 3, C.steel, g); g.save(); g.translate(12, -8); g.rotate(-.5); rr(-13, -14, 28, 28, 3, g); ink('#dfe6ea', 2.8, INK, g); for (const y of [-6, 0, 6]) line([[-6, y], [8, y]], 2, '#8b9aa2', g); g.restore(); };
const gasArt = g => { rr(-30, -32, 60, 80, 18, g); ink('#a9b7bf', 3.4, INK, g); rr(-13, -48, 26, 20, 6, g); ink('#7d8b93', 2.8, INK, g); el(0, -52, 14, 5, 0, g); ink(C.red, 2.6, INK, g); rr(-22, -20, 8, 52, 4, g); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill(); T(translateText('gasArt'), 2, 8, 20, { fill: C.red, st: '#fff', lw: 5 }, g); T(translateText('gasArt.2'), 2, 30, 14, { fill: INK }, g); };
const handArt = g => { g.beginPath(); g.moveTo(-5, 26); g.lineTo(-13, 10); g.quadraticCurveTo(-16, 3, -10, 3); g.lineTo(-5, 8); g.lineTo(-5, -13); g.quadraticCurveTo(-1, -20, 3, -13); g.lineTo(3, -1); g.quadraticCurveTo(8, -4, 10, 1); g.quadraticCurveTo(15, -1, 16, 4); g.quadraticCurveTo(20, 4, 19, 10); g.lineTo(15, 26); g.closePath(); ink('#fff', 3, INK, g); };

// ---------- 遊戲規則（不碰畫面，機器人可以直接跑 step(dt)） ----------
const campaignSave = store('breakfast-v1', { day: 0, best: [], grade: [], snd: 1, aff: {}, call: {}, met: {}, sec: {}, yest: {}, tut: 0, runs: 0, hellT: 0 });
let SV=campaignSave,trial=null,lastRoster=[];
const trialSave=store('breakfast-regulars-v1',{clears:0});
function trialValue(){return trial.kind==='memory'?Object.keys(G.st.good).length:G.st.callOk;}
function trialLabel(n=0){return translateText('trial.'+trial.kind,{n,goal:trial.goal});}
function chooseTrial(fresh){
  if(fresh||!trial){
    let roster=shuffle(REG_IDS.slice()).slice(0,4);
    if(roster.every(id=>lastRoster.includes(id)))roster[3]=REG_IDS.find(id=>!roster.includes(id));
    lastRoster=roster.slice();
    const kind=trial?.kind==='memory'?'call':trial?.kind==='call'?'memory':pick(['memory','call']);
    trial={roster,kind,goal:kind==='memory'?3:4};
  }
  SV=campaignSave;mode='trialBrief';G=null;paused=false;
}
function launchTrial(){
  SV=JSON.parse(JSON.stringify(campaignSave));SV.save=()=>{};SV.tut=1;
  const D={...DAYS[2],n:translateText('trial.title'),sub:trialLabel(),dur:72,old:trial.roster,neu:[],str:0,k:{usual:1},re:{usual:1,mod:.5},ev:[],pat:20,gap:5,callT:3};
  start(2,Object.fromEntries(trial.roster.map(id=>[id,REGS[id].o])),D);
}
function leaveTrial(){trial=null;SV=campaignSave;}
function trialBrief(){
  fridge();panel(CX-174,VH*.10,348,VH*.68,{fill:'#fffdf0'});
  T(translateText('trial.title'),CX,VH*.10+34,32,{fill:INK,max:310});
  T(translateText('trial.study'),CX,VH*.10+78,17,{fill:INK,max:308});
  for(let i=0;i<trial.roster.length;i++){
    const r=REGS[trial.roster[i]],y=VH*.10+120+i*72;
    T(r.n+' · '+callLabel(r.c),CX,y,20,{fill:C.red,max:310});
    T(r.o.map(fname).join(' / '),CX,y+27,17,{fill:INK,max:302});
  }
  T(trialLabel(),CX,VH*.73,21,{fill:INK,max:310});
  button('trialStart',CX-128,VH*.82,256,52,translateText('trial.start'),{size:24,fill:C.red,dk:'#8f2415'});
  button('title',CX-110,VH*.91,220,42,translateText('resultUI.title'),{size:17});
}
let G = null, mode = 'title', paused = false, clock = 0, selD = Math.min(SV.day, 6), R = null, noteT = 0, noteFly = 0;
const L = {};
function lay() { const w = VW > 600 ? 640 : Math.min(VW, 430), ex = clamp(VH - 700, 0, 200), pad = 12 + ex * .05; L.w = w; L.x = CX - w / 2; L.wide = VW > 600; L.fh = 64 + ex * .09; L.gh = 124 + ex * .15; L.th = 60 + ex * .04; L.nh = 27; L.fy = VH - pad - 2 * L.fh - 9; L.gy = L.fy - 11 - L.gh; L.ty = L.gy - 9 - L.th; L.cy = L.ty - L.nh - 7; L.s = 2.24 + ex * .0032; L.tx = L.x + 8; L.tw = w - 16 - 74; L.cell = Math.min(52, (L.tw - 12) / 6); }
const slotX = i => CX + (i - 1) * L.w / 3, panX = i => L.x + 10 + (L.w - 20) * (i + .5) / 4, panY = () => L.gy + L.gh / 2 - 4, trayX = i => L.tx + 6 + L.cell * (i + .5) + (L.tw - 12 - L.cell * 6) / 2, trayY = () => L.ty + L.th / 2 - 2;
function onFit() { lay(); bgGeom(VW, L.cy); for (const k in BK) if (k.startsWith('bg') || k.startsWith('kt') || k.startsWith('gr')) delete BK[k]; }
const foods = () => FORDER.filter(f => G.D.food.includes(f));
const cnt = a => { const m = {}; for (const f of a) m[f] = (m[f] || 0) + 1; return m; }, same = (a, b) => [...a].sort().join('') === [...b].sort().join('');
const aff = id => SV.aff[id] || 0, addAff = (id, n) => { SV.aff[id] = Math.min(10, aff(id) + n); };

// ---------- 開一天 ----------
function mkMod(base, F, allowAir) { // 但是……：不要／多一份／換飲料
  const m = cnt(base), ks = Object.keys(m), r = Math.random(), dr = ks.filter(isDrink), solid = F.filter(f => !isDrink(f));
  if (r < .42 && (ks.length > 1 || allowAir)) { const f = m.E && Math.random() < .6 ? 'E' : pick(ks); return { items: base.filter(x => x !== f), but: translateText('mkMod.but', { value: fname(f) }), x: f, op: '-' }; }
  if (r < .66 && dr.length && F.filter(isDrink).length > 1) { const f = dr[0], t = pick(F.filter(x => isDrink(x) && x !== f)); return { items: base.map(x => x === f ? t : x), but: translateText('mkMod.but.2', { value: fname(f), value2: fname(t) }), x: t, from: f, op: '>' }; }
  if (base.length < 5) { const f = pick(solid); return { items: [...base, f], but: translateText('mkMod.but.3', { value: fname(f) }), x: f, op: '+' }; }
  const f = pick(ks); return ks.length > 1 ? { items: base.filter(x => x !== f), but: translateText('mkMod.but', { value: fname(f) }), x: f, op: '-' } : { items: [...base, 'S'], but: translateText('mkMod.but.4'), x: 'S', op: '+' };
}
function prepDay(d) { // 昨天吃了什麼：存檔有就用，星期四以後至少有幾個人跟老樣子不一樣
  const D = DAYS[d], y = {}, F = [...D.food]; for (const id of D.old) y[id] = d <= 2 ? REGS[id].o : SV.yest[id] || REGS[id].o; if (d >= 3) { const need = d === 3 ? 3 : 4; let diff = D.old.filter(id => !same(y[id], REGS[id].o)); while (diff.length < need) { const id = pick(D.old.filter(q => !diff.includes(q))); y[id] = mkMod(REGS[id].o, F).items; diff.push(id); } while (diff.length > 5) { const id = diff.splice(Math.random() * diff.length | 0, 1)[0]; y[id] = REGS[id].o; } for (const id of D.old) SV.yest[id] = y[id]; SV.save(); } return y;
}
function openDay(d) { const y = prepDay(d); G = null; NOTE = { d, y }; if (DAYS[d].note) { mode = 'note'; noteT = DAYS[d].note; noteFly = 0; A.play(SONGS.title); } else start(d, y); }
let NOTE = null;
function start(d, y, custom) {
  const D = custom || DAYS[d]; const tutorial = d === 0 && !SV.tut; G = { d, D, tutorial, t: 0, real: 0, slots: [null, null, null], pans: [null, null, null, null], tray: [], hearts: 3, money: 0, combo: 0, best: 0, soul: 0, soulT: 0, next: 1.1, n: 0, sinceStr: 1, bag: d === 0 ? ['ol', 'twin', 'gym', 'late'] : null, seen: {}, last: {}, yest: y || prepDay(d), prev: null, ev: 0, loop: 0, jam: 0, gas: 0, gos: [], paper: null, relay: null, force: [], walk: [], milk: [], wc: 0, call: null, ban: null, over: 0, overT: 0, tut: tutorial ? 1 : 0, bibs: {}, served: 0, foods: {}, spat: null, tip: null, shy: 0, st: { ask: 0, wrong: 0, lost: 0, perf: 0, burn: 0, eat: 0, callOk: 0, callNo: 0, milk: 0, gos: 0, served: 0, asked: {}, good: {} } };
  if (D.sport) { const nos = shuffle([...Array(40)].map((_, i) => i + 1)); REG_IDS.forEach((id, i) => { G.bibs[id] = nos[i]; }); } if (!G.bag) G.bag = refill(true); mode = 'play'; paused = false; FX.p = []; FX.f = []; SV.runs++; banner(D.n, D.sub, 2.4); A.play(D.hell ? SONGS.hell : D.sport ? SONGS.sport : d >= 3 ? SONGS.busy : SONGS.day);
}
const banner = (s, sub = '', t = 2, c = '#ffd23f') => { if (G) G.ban = { s, sub, t, T: t, c }; };
function refill(first) { const D = G.D, all = [...D.old, ...D.neu], here = G.slots.filter(Boolean).map(c => c.id); if (first) { const o = shuffle([...D.old]); D.neu.forEach((id, i) => o.splice(Math.min(o.length, 1 + i * 3), 0, id)); return o; } const o = shuffle(all.filter(id => !here.includes(id))); return o.length ? o : shuffle(all); }
const wpick = w => { let s = 0; for (const k in w) s += w[k]; let r = Math.random() * s; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return Object.keys(w)[0]; };
const hardness = () => G.D.hell ? Math.min(1.4, G.t / 110) : 0;

// ---------- 客人 ----------
function newCust(slot) {
  const D = G.D, F = foods(); let id, k, items, but = null, text, T0, f, ref = null, crew = 0, base = null, hurry = G.force[0] === 'hurry' ? 1 : 0;
  if (G.force[0] === 'crew') { G.force.shift(); id = 'crew'; crew = 1; f = CREW.f; k = 'full'; const a = pick(F.filter(x => !isDrink(x) && x !== 'N')), b = pick(F.filter(isDrink)), n = pick([2, 3, 4]); items = [...Array(n).fill(a), ...Array(6 - n).fill(b)]; if (D.hell || D.sport) { const c = pick(F.filter(x => !isDrink(x) && x !== a && x !== 'N')); items[0] = c; } text = pick(CREW.intro); }
  else if (G.sinceStr > 1 && Math.random() < D.str && G.n > 0) { id = 's' + G.n; f = D.hell && Math.random() < .55 ? pick([{ ...FOLKS.student, seed: rnd(9) }, { ...FOLKS.girl, seed: rnd(9) }, { ...FOLKS.mom, seed: rnd(9) }, FOLKS.dad]) : rndFolk(Math.random() * 999); G.sinceStr = 0; if (G.prev && G.prev.items.length && G.prev.items.length < 5 && D.k.same && Math.random() < .4) k = 'same'; else k = 'full'; const n = D.hell ? 3 : G.d < 1 ? 2 : pick([2, 2, 3]), s = shuffle(F.filter(x => !isDrink(x))); items = [...s.slice(0, n - 1), pick(F.filter(isDrink))]; if (Math.random() < .2) items[1 % (n - 1)] = items[0]; text = ''; }
  else {
    if (!G.bag.length) G.bag = refill(); const here = G.slots.filter(Boolean).map(c => c.id); let i = G.bag.findIndex(q => !here.includes(q)); if (i < 0) i = 0; id = G.bag.splice(i, 1)[0]; const r = REGS[id]; f = r.f; G.sinceStr++;
    const fresh = D.neu.includes(id) && !G.seen[id]; k = fresh ? 'full' : G.seen[id] ? wpick(D.re) : wpick(D.k); if (k === 'same' && (!G.prev || G.prev.id === id || !G.prev.items.length || G.prev.items.length > 4)) k = G.seen[id] ? 'again' : 'usual'; if (k === 'again' && !G.last[id]) k = 'usual';
    items = r.o; if (k === 'full') text = r.intro; if (k === 'yest') items = G.yest[id] || r.o; if (k === 'again') items = G.last[id];
    if (k === 'usual') text = pick(G.d >= 4 && Math.random() < .4 ? SAY.nod : SAY.usual); if (k === 'yest') text = pick(SAY.yest); if (k === 'any') text = pick(SAY.any); if (k === 'again') text = pick(SAY.again);
    if (k === 'mod') { base = G.seen[id] && Math.random() < .5 ? 'again' : D.k.yest && Math.random() < .5 ? 'yest' : G.d === 2 ? 'yest' : 'usual'; const b = base === 'again' ? G.last[id] : base === 'yest' ? G.yest[id] || r.o : r.o; but = mkMod(b.length ? b : r.o, F, id === 'gym' && G.d >= 4); items = but.items; text = base === 'again' ? translateText('newCust') : base === 'yest' ? translateText('newCust.2') : translateText('newCust.3'); }
  }
  if (k === 'same') { ref = { id: G.prev.id, f: G.prev.f, no: G.prev.no }; items = G.prev.items; text = pick(SAY.same); }
  if (hurry) { G.force.shift(); if (k === 'full') text = pick(SAY.hurry); }
  const r = REGS[id], h = hardness(); let pat = (D.pat - h * 6) * (crew ? 1.75 : 1) * (hurry ? .62 : 1) * (r && r.short ? .88 : 1) + Math.max(0, items.length - 2) * 1.4;
 T0 = Math.max(.85, (D.say - h * .35) + Math.max(0, cnt(items) && Object.keys(cnt(items)).length - 2) * .35 + (but ? .35 : 0) + (crew ? .5 : 0));
  const c = { id, r, k, items: [...items], but, base, text, ref, crew, hurry, f, no: D.sport && r ? G.bibs[id] : 0, slot, x: slot === 0 ? -1 : 1, st: 'in', t: 0, sayT: 0, sayD: T0, pat, patM: pat, asked: 0, tries: 0, react: null, mood: 'ok', moodT: 0, hop: 0, nag: rnd(5, 9), n: G.n };
  G.slots[slot] = c; G.n++; G.prev = { id, f, no: c.no, items: c.items }; if (r) { G.seen[id] = 1; G.last[id] = c.items; SV.met[id] = 1; } sfx('come'); return c;
}
const react = (c, s, mood, t = 1.7) => { c.react = { s, t: 0, T: t }; c.mood = mood; c.moodT = t; sfx('say', c.r ? 1 : .9); };
function leave(i, happy) { const c = G.slots[i]; c.st = 'out'; c.t = 0; c.happy = happy; }
function breakEgg(x, y) { G.hearts--; G.combo = 0; shake(11); flash(.35, '#ff5b3a'); sfx('egg'); buzz(80); spark(x, y, 16, ['#fffdf4', '#ffc62e', '#fff'], { v: 230 }); if (G.hearts <= 0 && !G.over) { G.over = 1; G.overT = 1.5; G.win = false; } }

// ---------- 事件 ----------
const EVS = {
  hurry() { G.force.push('hurry'); }, crew() { G.force.unshift('crew'); banner(...BAN.crew, 2.2); sfx('whistle'); }, jam() { G.jam = 3; banner(...BAN.jam, 2.6, '#8fe0ff'); sfx('burp'); }, gas() { G.gas = 8; banner(...BAN.gas, 2.6, '#ff9a5a'); sfx('off'); },
  gossip() { banner(...BAN.gossip, 2); sfx('blab'); const n = 3 + (G.d > 3) + (G.D.hell ? 1 : 0), s = shuffle([...GOSSIP]); for (let i = 0; i < n; i++) G.gos.push({ s: s[i], t: -i * .55, x: L.x + L.w * [.28, .72, .5, .26, .74][i], y: lerp(L.ty + 40, L.fy + L.fh * 1.5, [.12, .34, .58, .8, .95][i]), a: rnd(-.05, .05), life: 10 }); },
  paper() { banner(...BAN.paper, 1.8); sfx('paper'); G.paper = { t: 0, p: pick(PAPERS), life: 9 }; }, relay() { banner(...BAN.relay, 2.2); sfx('whistle'); G.relay = { x: L.x - 90, t: 0, cheer: 0, took: null, f: rndFolk(rnd(99)) }; },
};
// ---------- 每一格 ----------
function step(dt) {
  G.real += dt; if (G.ban && (G.ban.t -= dt) <= 0) G.ban = null; if (G.over) { G.overT -= dt; if (G.overT <= 0) finish(); return; }
  if (G.call) { const q = G.call; q.t += dt; if (q.t >= q.T) callDone(-1); } const w = dt * (G.call ? G.D.cs : 1); G.t += w; if (G.soulT > 0) G.soulT -= w;
  // 事件
  const E = G.D.ev; if (G.ev < E.length && G.t - G.loop * (G.D.loop || 0) >= E[G.ev][0]) { EVS[E[G.ev][1]](); G.ev++; } if (G.ev >= E.length && G.D.loop && G.t >= (G.loop + 1) * G.D.loop) { G.loop++; G.ev = 0; }
  // 下一位
  if (G.t < G.D.dur) { G.next -= w * (G.tut && G.n > 0 ? 0 : 1); if (G.next <= 0) { const free = [1, 0, 2].filter(i => !G.slots[i]); if (free.length) { newCust(free[0]); G.next = (G.D.gap - hardness() * 1.4) * rnd(.85, 1.15) * (G.t < 12 ? 1.25 : 1); } else G.next = .4; } } else if (!G.slots.some(Boolean) && !G.call) { G.over = 1; G.overT = .9; G.win = true; sfx('win'); banner(translateText('step'), translateText('step.2'), 2); return; }
  for (let i = 0; i < 3; i++) { const c = G.slots[i]; if (!c) continue; c.t += w; if (c.react && (c.react.t += dt) > c.react.T) c.react = null; if (c.moodT > 0 && (c.moodT -= dt) <= 0) c.mood = 'ok'; c.hop = Math.max(0, c.hop - dt * 3);
    if (c.st === 'in') { if (c.t > .42) { c.st = 'say'; c.t = 0; sfx('say'); } } else if (c.st === 'say') { if (!(G.tut === 1) && c.t > c.sayD) { c.st = 'wait'; c.t = 0; } } if (c.st === 'say' || c.st === 'wait') { if (!G.tut && !(G.soulT > 0)) c.pat -= w * (c.st === 'say' ? .35 : 1); c.nag -= w; if (c.st === 'wait' && c.nag <= 0 && !c.react && c.pat < c.patM * .7) { c.nag = rnd(6, 11); react(c, pick(SAYS.wait), 'ok', 1.3); } if (c.pat <= 0) { G.st.lost++; react(c, c.crew ? CREW.leave : c.r ? c.r.leave : pick(SAYS.leave), 'shout', 1.4); leave(i, 0); sfx('leave'); breakEgg(slotX(i), L.cy - 60); pop(translateText('step.3'), slotX(i), L.cy - 40, '#ff6b4a', 24); } } else if (c.st === 'out' && c.t > (c.happy ? .75 : .9)) { G.slots[i] = null; if (c.happy && c.ate.includes('M')) G.milk.push({ f: c.f, id: c.id, no: c.no, t: rnd(4.6, 6) }); } }
  // 煎台
  if (!G.gas) for (let i = 0; i < 4; i++) { const p = G.pans[i]; if (!p) continue; p.t += w; if (G.soulT > 0 && !p.burnt && p.t >= p.T && G.tray.length < 6) { tapPan(i, true); continue; } if (!p.burnt && p.t > p.T + 1.25) { p.burnt = 1; G.st.burn++; G.combo = 0; sfx('burn'); pop(translateText('step.4'), panX(i), panY() - 34, '#ff6b4a', 20); if (G.tut) p.bt = 0; } if (!p.burnt) sfx('fry'); }
  for (const f of G.tray) f.t += dt; if (G.spat && (G.spat.t += dt) > .28) G.spat = null;
  // 雜事
  for (const q of G.gos) q.t += dt; G.gos = G.gos.filter(q => q.t < q.life); if (G.paper && ((G.paper.t += dt) > G.paper.life || G.paper.out && (G.paper.out += dt) > .4)) G.paper = null;
  if (G.relay) { const r = G.relay; r.t += dt; r.x += dt * 215; const h = G.tray.findIndex(f => f.f === 'H'); if (!r.did && r.x > L.tx + 60) { r.did = 1; if (r.cheer) { G.money += 15; pop('+15', r.x, L.ty - 60, '#ffd23f', 20); } else if (h >= 0) { G.tray.splice(h, 1); r.took = 1; sfx('whoosh'); pop(translateText('step.5'), trayX(h), L.ty - 18, '#ff6b4a', 22); } } if (r.x > L.x + L.w + 110) G.relay = null; }
  for (const m of G.milk) if ((m.t -= w) <= 0) { G.st.milk++; G.walk.push({ ...m, x: VW + 40, dir: -1, st: 'dash', say: pick(MILK), t: 0 }); sfx('dash'); } G.milk = G.milk.filter(m => m.t > 0); G.wc = Math.max(0, G.wc - dt);
  for (const q of G.walk) { q.t += dt; if (q.st === 'dash') { const wait = G.walk.filter(z => z !== q && (z.st === 'hop')).length, tx = BG.door + (G.wc > 0 ? 40 + wait * 34 : 0); q.x -= dt * 260; if (q.x <= tx) { q.x = tx; if (G.wc <= 0 && !wait) { q.st = 'in'; q.t = 0; G.wc = 3.2; sfx('door'); } else { q.st = 'hop'; q.t = 0; q.say = pick(WCSAY); } } } else if (q.st === 'hop') { if (G.wc <= 0) { q.st = 'dash'; q.say = ''; } } else if (q.st === 'in') { if (q.t > 2.7) { q.st = 'relief'; q.t = 0; q.say = pick(RELIEF); sfx('flush'); } } else if (q.st === 'relief') { if (q.t > .5) q.x -= dt * 90; if (q.t > 2.2) q.gone = 1; } } G.walk = G.walk.filter(q => !q.gone);
}

// ---------- 玩家的動作 ----------
function beatFix(d) { if (!A.x || !A.on || !A.song || A.x.state !== 'running') return d; const st = 30 / A.song.bpm; let n = A.next - A.x.currentTime; if (A.i % 2) n += st; const b = st * 2; let k = Math.round((d - n) / b), v = n + k * b; while (v < d * .8) v += b; return v; } // 讓圈圈剛好縮在拍子上
function addFood(f) {
  if (G.over || G.call || !G.D.food.includes(f)) return false; const b = L.tiles && L.tiles[f], sx = b ? b.x + b.w / 2 : CX, sy = b ? b.y + b.h / 2 : L.fy;
  if (isDrink(f)) { if (G.jam > 0) { G.jam--; sfx('smack'); shake(5); spark(sx, sy - 10, 8, ['#8fe0ff', '#fff']); if (G.jam) { sfx('burp'); pop(pick(words('addFood')), sx, sy - 34, '#8fe0ff', 20); } else { sfx('good'); pop(translateText('addFood.2'), CX, L.fy + L.fh, '#fff', 20); G.ban = null; } return true; } if (G.tray.length >= 6) return full(); G.tray.push({ f, q: 1, t: 0, sx, sy }); sfx('pour'); pop(FOOD[f].n, sx, sy - 34, '#fff', 15, { T: .5 }); tutNext(); return true; }
  const i = G.pans.findIndex(p => !p); if (i < 0) { sfx('no'); pop(pick(SAYS.full), CX, L.gy + 10, '#ff8f6a', 20); shake(3); return false; } if (G.gas) { sfx('gas'); pop(translateText('addFood.3'), panX(i), panY() - 20, '#ff9a5a', 20); return false; }
  G.pans[i] = { f, t: -.16, T: beatFix(FOOD[f].c), sx, sy }; sfx('sizz'); spark(panX(i), panY() + 8, 7, ['#fff', '#ffe9b0', '#dfe6ea'], { v: 120, up: 60 }); tutNext(); return true;
}
const full = () => { sfx('no'); pop(pick(SAYS.tray), CX - 30, L.ty - 6, '#ff8f6a', 19); shake(3); return false; };
function tapPan(i, auto) {
  if (G.over || G.call) return false; if (G.gas > 0) { G.gas--; sfx('gas'); shake(4); G.spat = { i, t: 0 }; spark(CX + rnd(-30, 30), panY(), 6, ['#ffb52e', '#8fc4ef', '#fff']); if (!G.gas) { sfx('gasok'); pop(translateText('tapPan'), CX, panY(), '#ffb52e', 26); flash(.3, '#8fc4ef'); G.ban = null; } return true; }
  const p = G.pans[i]; G.spat = { i, t: 0 }; if (!p || p.t < 0) { sfx('tick2'); return false; } const x = panX(i), y = panY(), d = p.t - p.T;
  if (p.burnt) { G.pans[i] = null; sfx('scrape'); spark(x, y, 14, ['#2b2b33', '#5d5048', '#8b7a6a'], { v: 200 }); pop(translateText('tapPan.2'), x, y - 26, '#d8c8b8', 18); return true; }
  if (d < -.42) { p.t = Math.max(0, p.t - .55); p.raw = .5; G.combo = 0; sfx('raw'); pop(translateText('tapPan.3'), x, y - 34, '#ffe9b0', 18); shake(2); return false; }
  if (G.tray.length >= 6) return full(); const perf = auto || Math.abs(d) <= G.D.pw; G.pans[i] = null; G.tray.push({ f: p.f, q: perf ? 2 : 1, dark: d > .6, t: 0, sx: x, sy: y }); G.foods[p.f] = (G.foods[p.f] || 0) + 1;
  if (perf) { G.st.perf++; G.soul = Math.min(1, G.soul + (auto ? 0 : .06)); G.pk = (G.rt && G.real - G.rt < 3 ? Math.min(7, (G.pk || 0) + 1) : 0); G.rt = G.real; sfx('clang', 1 + G.pk * .06); stopFor(.045); shake(4); spark(x, y, 14, ['#fff', '#ffe27a', '#dfe6ea'], { k: 'star', v: 240 }); pop(pick(words('tapPan.4')), x, y - 34, '#ffd23f', 25); buzz(12); } else { sfx('flip'); pop(d > 0 ? (d > .6 ? translateText('tapPan.5') : translateText('tapPan.6')) : translateText('tapPan.7'), x, y - 32, '#fff', 16); } tutNext(); return true;
}
function eatTray(i) { const f = G.tray[i]; if (!f || G.over || G.call) return; G.tray.splice(i, 1); G.st.eat++; sfx('yum'); pop(pick(SAYS.eat), trayX(i), L.ty - 8, '#fff', 16); spark(trayX(i), trayY(), 8, ['#ffe9b0', '#fff', '#ffc62e'], { v: 120 }); }
function give(i) {
  const c = G.slots[i]; if (!c || G.over || G.call || (c.st !== 'wait' && c.st !== 'say')) return false; const x = slotX(i), y = L.cy - 50, air = !c.items.length;
  if (!G.tray.length && !air) { sfx('no'); react(c, pick(SAYS.empty), 'ok', 1.2); return false; }
  const t = G.tray.map(f => f.f); if (!same(t, c.items)) { // 不對：告訴他對了幾樣
    const a = cnt(c.items), b = cnt(t); let hit = 0; for (const k in b) hit += Math.min(b[k], a[k] || 0); c.tries++; G.st.wrong++; G.combo = 0; c.pat -= c.patM * (G.d < 1 ? .1 : .22); c.asked = Math.max(c.asked, .5); sfx('wrong'); shake(7); c.hop = 1; react(c, c.crew ? CREW.no : c.r ? c.r.no : pick(SAYS.no), 'angry', 1.8); const more = c.items.length - hit, ex = t.length - hit; pop(ex && more ? translateText('give', { ex, more }) : ex ? translateText('give.2', { ex }) : translateText('give.3', { more }), x, L.cy + 8, '#ff8f6a', 18, { T: 1.4 }); return false; }
  // 對了
  let pr = 0, q = 0; for (const f of G.tray) { pr += FOOD[f.f].p; q += f.q; if (isDrink(f.f)) G.foods[f.f] = (G.foods[f.f] || 0) + 1; } q = G.tray.length ? q / G.tray.length : 1; c.ate = t; G.fly = { t: 0, items: G.tray.map(f => f.f), x, y }; G.tray = []; const pq = clamp(c.pat / c.patM, 0, 1); let tip = Math.round((4 + pr * .22) * (.4 + pq) * (.6 + q * .4)) * (c.asked ? .4 : 1) * (c.hurry ? 2 : 1); tip = Math.round(tip * (1 + Math.min(1, G.combo * .08))); G.money += pr + tip; G.served++; G.st.served++; if (c.asked) G.combo = 0; else { G.combo++; G.best = Math.max(G.best, G.combo); if (G.combo % 8 === 0 && G.hearts < 3) { G.hearts++; pop(translateText('give.4'), CX, L.cy - 130, '#ffd23f', 24); sfx('great'); } }
  c.ok = !c.asked; G.soul = Math.min(1, G.soul + (c.asked ? .04 : .12)); sfx('coin'); sfx('good', 1 + Math.min(8, G.combo) * .05); stopFor(.05); pop(`+${pr + tip}`, x, y - 66, '#ffd23f', 26); if (G.combo > 2) pop(translateText('give.5', { combo: G.combo }), x, y - 34, '#8ff0c0', 18); spark(x, y, 14, ['#ffd23f', '#fff', '#ff8f6a', '#8fd3bd'], { v: 260 }); react(c, air ? pick(SAYS.air) : c.crew ? pick(CREW.ok) : c.r ? pick(c.r.ok) : pick(SAYS.ok), 'happy', 1.5); if (c.r && c.ok) { addAff(c.id, 1); G.st.good[c.id] = 1; }
  if (c.r) { const o = c.r.c, wr = pick(CALLS.filter(q2 => q2 !== o)), op = Math.random() < .5 ? [o, wr] : [wr, o]; c.st = 'call'; G.call = { i, c, op, ok: op.indexOf(o), t: 0, T: G.D.callT * (G.tut || (G.d === 0 && G.served < 3) ? 2.6 : 1) }; } else leave(i, 1); if (G.tut) G.tut = c.r ? 5 : 0; return true;
}
function callDone(k) {
  const q = G.call; if (!q || G.over) return; G.call = null; const c = q.c, x = slotX(q.i), y = L.cy - 60; let mood = 'happy'; if (G.tut) { G.tut = 0; SV.tut = 1; SV.save(); G.next = 1.6; banner(translateText('callDone'), translateText('callDone.2'), 2.6); }
  if (k < 0) { react(c, pick(SAYS.noCall), 'ok', 1.3); sfx('no'); mood = 'ok'; } else { const w = q.op[k]; sfx('hey'); pop(translateText('callDone.3', { value: callLabel(w) }), CX, L.gy + 10, '#fff', 30, { T: .7 }); if (k === q.ok) { G.st.callOk++; const t = 10 + Math.min(10, G.combo * 2); G.money += t; addAff(c.id, 1); SV.call[c.id] = 1; G.soul = Math.min(1, G.soul + .1); react(c, c.r.r, 'love', 2); pop(translateText('callDone.4', { t }), x, y - 70, '#ff8fb0', 21); spark(x, y - 30, 12, ['#ff4d6d', '#ff8fb0', '#fff'], { k: 'text', s: '♥', v: 170, up: 120, g: 160, T: 1 }); sfx('great'); mood = 'love'; } else if (c.r.bonus === w) { G.money += 60; G.st.callOk++; addAff(c.id, 2); react(c, c.r.w[w], 'love', 2.2); pop(translateText('callDone.5'), CX, y - 90, '#ffd23f', 24, { T: 1.5 }); spark(x, y - 30, 24, ['#ffd23f', '#ff8fb0', '#8fe0ff'], { k: 'paper', v: 300 }); sfx('win'); mood = 'love'; } else { G.st.callNo++; react(c, c.r.w[w], c.r.base === 'smug' ? 'shock' : 'shock', 2.1); sfx('wrong'); mood = 'shock'; if (c.r.c) pop(translateText('callDone.6', { value: callLabel(c.r.c) }), x, L.cy + 10, '#fff', 14, { T: 1.6 }); } }
  leave(q.i, 1); c.outMood = mood; c.t = -.55;
}
function ask(i) { const c = G.slots[i]; if (!c || G.over || G.call || c.st !== 'wait') return false; c.asked = 1; G.st.ask++; G.combo = 0; if (c.r) G.st.asked[c.id] = 1; c.pat = Math.max(c.pat - c.patM * .3, Math.min(c.pat, 4)); react(c, c.crew ? CREW.hurt : c.r ? c.r.hurt : pick(SAYS.hurt), 'sad', 1.7); c.st = 'say'; c.t = -1.1; c.told = 1; c.sayD = Math.max(1.5, c.sayD); sfx('heart'); shake(4); spark(slotX(i), L.cy - 80, 8, ['#ff4d6d', '#b8324a'], { k: 'text', s: '♥', v: 130, r: 4 }); pop(translateText('ask'), slotX(i), L.cy - 118, '#ff8fb0', 20); return true; }
function soulOn() { if (G.soul < 1 || G.over || G.soulT > 0 || G.call) return false; G.soul = 0; G.soulT = 7; sfx('soul'); flash(.6, '#ffe9a0'); shake(9); banner(translateText('soulOn'), translateText('soulOn.2'), 2, '#ff8fb0'); return true; }
function tutNext() { /* 教學的箭頭由畫面自己看狀態決定 */ }
function finish() {
  if(trial){
    const n=trialValue(),win=G.win&&n>=trial.goal;
    if(win){trialSave.clears++;trialSave.save();}
    R={win,value:n,d:G.d,t:0};
    mode='result';A.play(SONGS.title);if(!win)sfx('lose');return;
  }
  const s = G.st, D = G.D; s.win = G.win; s.hell = D.hell; s.t = G.t; s.served = G.served; const nb = !(SV.best[G.d] >= G.money); const pb = SV.best[G.d] || 0; if (nb) SV.best[G.d] = G.money; if (D.hell && G.t > SV.hellT) SV.hellT = Math.round(G.t);
  const clean = G.served ? 1 - (s.ask + s.wrong + s.lost * 2) / (G.served + s.lost) : 0, gr = !G.win && !D.hell ? '丁' : clean > .9 ? '甲' : clean > .65 ? '乙' : '丙'; if (G.win) { for (const id in G.last) if (G.last[id].length) SV.yest[id] = G.last[id]; if (SV.day < 6 && G.d === SV.day) { SV.day++; } if (!SV.grade[G.d] || '甲乙丙丁'.indexOf(gr) < '甲乙丙丁'.indexOf(SV.grade[G.d])) SV.grade[G.d] = gr; }
  const news = REG_IDS.filter(id => aff(id) >= 10 && !SV.sec[id]); for (const id of news) SV.sec[id] = 1; const tt = TITLES.find(q => q[2](s)); const rv = []; for (const id of shuffle(Object.keys(G.seen))) { if (s.asked[id]) rv.unshift({ id, s: REGS[id].bad, bad: 1 }); else if (s.good[id]) rv.push({ id, s: REGS[id].good }); } const g1 = rv.filter(q => !q.bad), b1 = rv.filter(q => q.bad);
  R = { d: G.d, win: G.win, hell: D.hell, money: G.money, nb, pb, gr, title: tt, rv: [...b1.slice(0, 1), ...g1].slice(0, 2), foods: G.foods, served: G.served, s, t: 0, best: G.best, time: G.t, news, line: pick(G.win ? WINL : LOSEL) }; SV.save(); mode = 'result'; if (!G.win) sfx('lose'); A.play(SONGS.title);
  try {
    if (G.d === 0 && !G.tutorial) window.GameCabinet?.submit('rhythm-memory', R.money, { board: 'main' });
  } catch {}
}

// ---------- 畫面 ----------
A.on = !!SV.snd; let titleT = 0, albSel = 'gong', albBack = 'title', KEYED = 0; const EYE = {};
const instant = new Set(['c0', 'c1', 'c2', 'q0', 'q1', 'q2', 'p0', 'p1', 'p2', 'p3', 't0', 't1', 't2', 't3', 't4', 't5', 'call0', 'call1', 'soul', 'paper', 'relay', ...FORDER.map(f => 'f' + f), ...[...Array(9)].map((_, i) => 'g' + i)]);
const zone = (id, x, y, w, h, off) => UI.push({ id, x, y, w, h, off });
const hand = (x, y, s, o = {}) => { const b = Math.sin(clock * 9) * 6, up = o.up; ctx.save(); ctx.translate(x, y + (up ? -b - 30 : b + 14)); if (up) ctx.scale(1, -1); stamp(bake('hand', 60, 64, handArt, 3), 6, 8, -.12, 1); ctx.restore(); const ty = up ? y - 78 : y + 62; ctx.font = `900 17px ${FONT}`; const w = ctx.measureText(s).width + 26, X = clamp(x, w / 2 + 8, VW - w / 2 - 8); rr(X - w / 2, ty - 16, w, 32, 11); ink('#fff', 3); T(s, X, ty + 1, 17, { fill: C.red }); };
const icons = (a, x, y, s, gap = 26) => { const m = cnt(a), k = FORDER.filter(f => m[f]); let w = 0; const W = k.map(f => gap + (m[f] > 1 ? 15 * Math.max(.8, s * 1.4) : 0)); for (const q of W) w += q; let X = x - w / 2; k.forEach((f, i) => { food(f, X + gap / 2, y, s); if (m[f] > 1) T('×' + m[f], X + gap - 1, y + 5, 19 * Math.max(.65, s), { al: 'left', fill: C.red, st: '#fff', lw: 3.4 }); X += W[i]; }); return w; };
const iconsW = (a, s, gap) => { const m = cnt(a); return Object.keys(m).reduce((q, f) => q + gap + (m[f] > 1 ? 15 * Math.max(.8, s * 1.4) : 0), 0); };

function scene(dt) {
  if (host) {
    ctx.fillStyle = '#8fd8ee';
    fillScreen();
  }
  const bg = bakeBox('bg' + (VW | 0) + 'x' + (L.cy | 0), VW, L.cy + 14, g => bgArt(g, VW, L.cy), Math.min(2.4, DPR * SC)); ctx.drawImage(bg.c, -bleedX, -bleedY, fullWidth, L.cy + 14 + bleedY);
  // 電視
  const [tx, ty] = BG.tv, gos = G && mode === 'play' && G.gos.length > 0; ctx.save(); ctx.translate(tx, ty); if (gos) ctx.rotate(Math.sin(clock * 20) * .02); line([[0, -60], [0, -20]], 5, INK); tvArt(ctx, 1, clock); ctx.save(); ctx.beginPath(); ctx.rect(-31, 6, 62, 13); ctx.clip(); const nx = 40 - (clock * 26 % 190); T(translateText('scene'), nx, 13, 11, { al: 'left' }); ctx.restore(); ctx.restore();
  // 電風扇
  if (L.wide) { ctx.save(); ctx.translate(BG.wl + 40, 92); ctx.rotate(Math.sin(clock * .8) * .1); line([[0, -56], [0, -12]], 6, INK); el(0, 0, 25, 25); ink('#e9f6f4', 3); for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(clock * 11 + i * TAU / 3); el(0, -11, 7, 11, .4); ink('#6fcfc0', 1.8); ctx.restore(); } el(0, 0, 4.6, 4.6); ink(C.yolk, 1.8); ctx.restore(); }
}
const kitchen = () => {
  const h = fullHeight - bleedY - L.cy;
  const layout = host ? { ...L, x: L.x + bleedX } : L;
  const k = bakeBox('kt' + (VW | 0) + 'x' + (VH | 0), fullWidth, h, g => kitchenArt(g, fullWidth, h, layout), Math.min(2.4, DPR * SC));
  ctx.drawImage(k.c, -bleedX, L.cy, fullWidth, h);
};
function menuStrips() { const list = L.wide ? words('menuStrips') : words('menuStrips.2'); const x0 = BG.wl + (L.wide ? 90 : 20), x1 = VW - BG.wr - (L.wide ? 30 : 18); list.forEach((s, i) => { const x = lerp(x0, x1, i / (list.length - 1)); ctx.save(); ctx.translate(x, 54); ctx.rotate(Math.sin(clock * 1.6 + i) * .035); slipV(ctx, 0, 0, s, i % 3 === 1 ? '#ffe27a' : '#fff6e0'); ctx.restore(); }); }
function walkers() {
  const s = 1.3, y = BG.fl + 24; for (const q of G.walk) { if (q.st === 'in') { const k = Math.sin(clock * 30) * 1.4; ctx.save(); ctx.translate(BG.door + k, BG.fl - 46); T(translateText('walkers'), 0, 0, 12, { fill: '#fff', st: C.red, lw: 5 }); ctx.restore(); continue; } const hop = q.st === 'hop' ? Math.abs(Math.sin(q.t * 11)) * 5 : 0; ctx.save(); ctx.translate(q.x, y - hop); el(0, hop, 20, 5); ctx.fillStyle = 'rgba(30,14,6,.25)'; ctx.fill(); ctx.scale(s, s); const run = q.st === 'dash', out = q.st === 'relief'; person(ctx, q.id, { f: q.f, no: q.no, mood: out ? 'happy' : run ? 'shout' : 'scared', t: clock, moving: 1, step: q.st === 'hop' ? clock * 9 : run ? clock * 10 : clock * 4, face: -1, sweat: !out, armL: out ? undefined : 1.0, armR: out ? undefined : 2.1, nodog: 1 }); ctx.restore(); if (run) for (let i = 0; i < 3; i++) line([[q.x + 26 + i * 6, y - 22 - i * 17], [q.x + 54 + i * 6, y - 22 - i * 17]], 2.4, 'rgba(255,255,255,.8)'); if (q.say && q.t < 1.8) bubble(q.say, q.x + 8, y - 100, { size: 13, max: 130, k: q.t / .15, dir: 1 }); }
}
// ---------- 櫃台前的客人 ----------
const headY = () => L.cy - 50 * L.s;
function custs() {
  for (let i = 0; i < 3; i++) { const c = G.slots[i]; if (!c) continue; const X = slotX(i), far = L.wide ? 210 : 190; let x = X, y = L.cy + 26 * L.s, mv = 0, fc = 1, sc = L.s; if (c.st === 'in') { const k = ease(c.t / .42); x = X + (i === 0 ? -1 : 1) * far * (1 - k); y += (1 - k) * 10; mv = 1; fc = i === 0 ? 1 : -1; } else if (c.st === 'out' && c.t > 0) { const k = clamp(c.t / .75, 0, 1); x = X + (i === 2 ? 1 : i === 0 ? -1 : c.n % 2 ? 1 : -1) * far * 1.15 * k * k; mv = 1; fc = x >= X ? 1 : -1; if (!c.happy) y -= Math.abs(Math.sin(c.t * 14)) * 7; }
    const pq = c.pat / c.patM, urg = c.st === 'wait' && pq < .3, mood = c.st === 'out' ? (c.happy ? (c.t < 0 && c.outMood) || 'happy' : 'shout') : c.mood !== 'ok' ? c.mood : urg ? 'angry' : c.k === 'any' && c.st === 'say' ? 'angry' : c.st === 'wait' && pq < .55 ? 'sad' : 'ok', talk = c.react && c.react.t < .9 || (c.st === 'say' && c.t > 0 && c.t < c.sayD * .8);
    ctx.save(); ctx.translate(x + (urg ? Math.sin(clock * 40) * 1.6 : 0), y - Math.sin(c.hop * Math.PI) * 12); const br = 1 + Math.sin(clock * 3 + i) * .008; ctx.scale(sc, sc * br); person(ctx, c.id, { f: c.f, no: c.no, mood, talk: talk ? 1 : 0, t: clock, look: c.st === 'call' ? 0 : (CX - X) / 400, moving: mv, step: clock * 8, face: mv ? fc : 1, armR: c.happy && c.st === 'out' ? -.9 : c.crew && c.st === 'say' ? -1.2 : undefined }); ctx.restore();
    if (c.happy && c.st === 'out' && c.ate && c.ate.length) { ctx.save(); ctx.translate(x + fc * 30, L.cy - 38); ctx.rotate(Math.sin(clock * 12) * .12); rr(-19, -16, 38, 36, 5); ink('#ffd9d2', 2.6); line([[-9, -16], [-5, -27], [5, -27], [9, -16]], 2.4, INK); food(c.ate[0], 0, 3, .62); ctx.restore(); }
    if (c.st === 'wait' || c.st === 'say') zone('c' + i, X - L.w / 6 + 3, headY() - 6, L.w / 3 - 6, L.cy - headY() + 4); }
}
// 名牌、耐心、「？」
function plates() {
  const w = Math.min(L.w / 3, 176); for (let i = 0; i < 3; i++) { const c = G.slots[i], X = slotX(i), y = L.cy + 5; if (!c || c.st === 'in' || c.st === 'out') { rr(X - w / 2 + 8, y + 1, w - 48, 22, 6); ctx.fillStyle = 'rgba(70,90,100,.16)'; ctx.fill(); continue; }
    const q = clamp(c.pat / c.patM, 0, 1), col = q > .55 ? '#58c46a' : q > .3 ? '#ffb52e' : C.red, bx = X - w / 2 + 6, bw = w - 46; rr(bx, y, bw, 23, 7); ink('#4a3630', 2.6); if (q > .02) { ctx.save(); rr(bx, y, bw, 23, 7); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(bx, y, bw * q, 23); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(bx, y + 1, bw * q, 7); ctx.restore(); rr(bx, y, bw, 23, 7); ink(null, 2.6); }
    const nm = c.crew ? translateText('plates') : c.r ? (c.no ? translateText('plates.2', { no: c.no }) : c.r.n) : translateText('plates.3'); T(nm, bx + bw / 2, y + 12.5, 14.5, { st: INK, lw: 4, max: bw - 10 }); if (c.hurry) { ctx.save(); ctx.translate(bx + 8, y - 5); ctx.rotate(-.12); tag(translateText('plates.4'), 6, 0, 13, { bg: C.red, fill: '#fff', lw: 2 }); ctx.restore(); }
    const ax = X + w / 2 - 21, on = c.st === 'wait'; zone('q' + i, ax - 21, y - 14, 42, 46, !on); const p = held === 'q' + i ? 2 : 0; el(ax, y + 14, 15.5, 15.5); ink(on ? '#8a2a44' : '#5b5450', 2.6); el(ax, y + 11 + p, 15.5, 15.5); ink(on ? '#ff8fb0' : '#a59c94', 2.6); T(translateText('plates.5'), ax + .5, y + 11.5 + p, 17, { st: INK, lw: 4 }); }
}
function orderB(c, x, y) { // 他說的話：文字＋圖示
  const k = back(clamp(c.t / .2, 0, 1)) * (c.st === 'say' && c.t > c.sayD - .12 && G.tut !== 1 ? clamp((c.sayD - c.t) / .12, 0, 1) : 1), full = c.told || c.k === 'full', mx = L.wide ? 180 : 115; let rows = []; const is = .66, gap = 34;
  const txt = full ? c.told && c.k !== 'full' ? translateText('orderB') : c.text : c.text; let w = 60, h = 10; const size = full || c.but || c.ref ? 14 : 17; const TL = txt ? wrapText(txt, size, mx, 900) : []; ctx.font = `900 ${size}px ${FONT}`; for (const l of TL) w = Math.max(w, ctx.measureText(l).width); h += TL.length * size * 1.28; const iw = full ? (c.items.length ? iconsW(c.items, is, gap) : 60) : c.but ? 92 : c.ref ? 88 : 0; if (iw) { w = Math.max(w, iw); h += full ? 38 : 44; } if (c.k === 'any' && !full) { h += 17; w = Math.max(w, 104); } w += 20; h += 6;
  const bx = clamp(x - w / 2, 5, VW - w - 5) - x, by = -h - 11; ctx.save(); ctx.translate(x, Math.max(y, h + 62)); ctx.scale(k, k); rr(bx, by, w, h, 13); const fill = c.told ? '#ffe3ea' : c.hurry ? '#ffe6a8' : '#fff'; ink(fill, 3); poly([[-7, by + h - 1.8], [0, 0], [9, by + h - 1.8]]); ctx.fillStyle = fill; ctx.fill(); line([[-7, by + h], [0, 0], [9, by + h]], 3, INK); let Y = by + 6 + size * .68; const cx = bx + w / 2; for (const l of TL) { T(l, cx, Y, size, { fill: INK }); Y += size * 1.28; }
  if (c.k === 'any' && !full) T(translateText('orderB.2'), cx, Y + 1, 13, { fill: '#b82c1c' });
  Y += -size * .6 + 21; if (full) { if (c.items.length) icons(c.items, cx, Y, is, gap); else T(translateText('orderB.3'), cx, Y, 13, { fill: C.red }); } else if (c.but) { const b = c.but; if (b.op === '>') { food(b.from, cx - 27, Y, .56); line([[cx - 8, Y], [cx + 6, Y]], 4, C.red); poly([[cx + 4, Y - 6], [cx + 13, Y], [cx + 4, Y + 6]]); ink(C.red, 0); food(b.x, cx + 28, Y, .62); } else { food(b.x, cx - 25, Y, .66); if (b.op === '-') { el(cx - 25, Y, 17, 17); ink(null, 4.4, C.red); line([[cx - 37, Y - 12], [cx - 13, Y + 12]], 4.4, C.red); T(translateText('orderB.4'), cx + 22, Y + 1, 18, { fill: C.red }); } else T(translateText('orderB.5'), cx + 23, Y + 1, 15, { fill: C.red }); } } else if (c.ref) { T('＝', cx - 21, Y, 20, { fill: C.red }); ctx.save(); ctx.translate(cx + 16, Y + 1); ctx.scale(.94, .94); face(ctx, c.ref.id, { f: c.ref.f, no: c.ref.no, t: clock }); ctx.restore(); }
  ctx.restore();
}
function talkB() {
  const y = headY() - 4; for (let i = 0; i < 3; i++) { const c = G.slots[i]; if (!c) continue; const x = slotX(i); if (G.soulT > 0 && (c.st === 'wait' || c.st === 'say')) { const s = 1 + Math.sin(clock * 5 + i) * .03, w = Math.max(70, iconsW(c.items, .66, 34) + 22), cx = clamp(x, w / 2 + 6, VW - w / 2 - 6); for (const [dx, dy, r] of [[4, -8, 4], [0, -18, 6]]) { el(x + dx, y + dy, r, r); ink('#fff0c0', 2.4); } ctx.save(); ctx.translate(cx, y - 48); ctx.scale(s, s); ctx.beginPath(); for (let a = 0; a < 9; a++) { const q = a * TAU / 9; ctx.lineTo(0, 0); ctx.ellipse(Math.cos(q) * w * .4, Math.sin(q) * 14, w * .16, 15, 0, 0, TAU); } ink(null, 6); ctx.fillStyle = '#fff0c0'; ctx.fill(); rr(-w * .42, -15, w * .84, 30, 10); ctx.fill(); if (c.items.length) icons(c.items, 0, 0, .66, 34); else T(translateText('talkB'), 0, 0, 14, { fill: C.red }); ctx.restore(); continue; }
    if (c.react) bubble(c.react.s, x, y, { size: 14.5, max: L.wide ? 190 : 116, k: c.react.t / .16, fill: c.mood === 'angry' || c.mood === 'shout' ? '#ffd9d0' : c.mood === 'love' ? '#ffe3ea' : '#fff' }); else if (c.st === 'say' && c.t > 0) orderB(c, x, y); }
}
// ---------- 盤子、煎台、按鈕 ----------
function trayUI() {
  const y = L.ty, h = L.th; rr(L.tx, y + 5, L.tw, h - 2, 14); ink('#8f2415', 3); rr(L.tx, y, L.tw, h - 2, 14); ink('#ee5a3f', 3); rr(L.tx + 6, y + 5, L.tw - 12, h - 13, 10); ink('#f77f63', 1.6, '#b53a26');
  if (!G.tray.length) T(translateText('trayUI'), L.tx + L.tw / 2, y + h / 2 - 1, 15, { fill: '#5a1408', max: L.tw - 30 }); G.tray.forEach((f, i) => { const X = trayX(i), Y = trayY(), k = clamp(f.t / .3, 0, 1); zone('t' + i, X - L.cell / 2, y - 2, L.cell, h + 4); if (k < 1) { const e = ease(k); food(f.f, lerp(f.sx, X, e), lerp(f.sy, Y, e) - Math.sin(k * Math.PI) * 62, .96 - .14 * e, isDrink(f.f) ? 0 : k * TAU); } else { const b = 1 + Math.max(0, .45 - f.t) * .9; food(f.f, X, Y, .82 / Math.sqrt(b), 0, '', .82 * b); if (f.q === 2) T('★', X + 15, Y - 17, 12, { fill: '#ffd23f', st: INK, lw: 3 }); if (f.dark) { ctx.globalAlpha = .45; food(f.f, X, Y, .82, 0, 'burnt'); ctx.globalAlpha = 1; } } });
  // 附身
  const bx = L.x + L.w - 40, by = y + h / 2 - 2, R0 = Math.min(31, h / 2 + 1), full = G.soul >= 1, on = G.soulT > 0; zone('soul', bx - 34, y - 4, 68, h + 8, !full); const p = full ? 1 + Math.sin(clock * 9) * .06 : 1; if (full) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + clock * 2; line([[bx + Math.cos(a) * (R0 + 3), by + Math.sin(a) * (R0 + 3)], [bx + Math.cos(a) * (R0 + 10), by + Math.sin(a) * (R0 + 10)]], 4, C.yolk); } el(bx, by + 4, R0 * p, R0 * p); ink('#7a2a44', 3); el(bx, by, R0 * p, R0 * p); ink('#7d6a70', 3); ctx.save(); el(bx, by, R0 * p - 1.4, R0 * p - 1.4); ctx.clip(); const qv = on ? G.soulT / 7 : G.soul; ctx.fillStyle = on || full ? '#ffc62e' : '#ff8fb0'; ctx.fillRect(bx - 40, by + R0 - R0 * 2 * qv, 80, 80); ctx.translate(bx - 2, by + 3); ctx.scale(1.12, 1.12); ctx.globalAlpha = full || on ? 1 : .75; headArt(ctx, { ...FOLKS.auntie, mood: full || on ? 'happy' : 'sleepy', t: clock }); ctx.restore(); T(full ? translateText('trayUI.2') : on ? Math.ceil(G.soulT) : translateText('trayUI.3'), bx, by + R0 - 3, full ? 15 : 13, { st: INK, lw: 4.4, fill: full ? '#ffd23f' : '#fff' });
}
function pansUI() {
  const gb = bakeBox('gr' + (L.w | 0) + 'x' + (L.gh | 0), L.w, L.gh, g => griddleArt(g, L.w, L.gh), 2.4); ctx.drawImage(gb.c, L.x, L.gy, L.w, L.gh); const cw = (L.w - 20) / 4, R1 = 32, R0 = Math.min(56, cw / 2 + 4, L.gh / 2 - 6), Y = panY();
  for (let i = 0; i < 4; i++) { const p = G.pans[i], X = panX(i); zone('p' + i, L.x + 10 + cw * i, L.gy, cw, L.gh - 4); if (L.wide || KEYED) T(words('play.keys')[i], X, L.gy + L.gh - 24, 12, { fill: '#eef3f5', st: INK, lw: 3 }); if (!p) continue; if (p.t < 0) { const k = 1 + p.t / .16; food(p.f, lerp(p.sx, X, k), lerp(p.sy, Y, k) - Math.sin(k * Math.PI) * 30, .9, 0, 'raw'); continue; }
    const d = p.t - p.T, q = clamp(p.t / p.T, 0, 1), jx = G.gas ? 0 : Math.sin(clock * 31 + i) * .7, sq = 1 + Math.sin(clock * 12 + i * 2) * .02; if (!G.gas && !p.burnt) for (let k = 0; k < 5; k++) { const a = clock * 2 + k * 1.3 + i, r = 21 + (k * 7 + clock * 30) % 9; el(X + Math.cos(a * 1.7 + k) * r, Y + 8 + Math.sin(a * 2.3 + k) * r * .55, 1.7, 1.7); ctx.fillStyle = 'rgba(255,250,220,.85)'; ctx.fill(); }
    if (p.burnt) { food(p.f, X, Y, .9, 0, 'burnt'); for (let k = 0; k < 4; k++) { const z = (clock * .8 + k * .25) % 1; ctx.globalAlpha = (1 - z) * .55; el(X + Math.sin(z * 6 + k) * 9, Y - 12 - z * 44, 7 + z * 13, 6 + z * 10); ctx.fillStyle = '#3a3430'; ctx.fill(); } ctx.globalAlpha = 1; T(translateText('pansUI'), X, Y + 27, 15, { fill: '#ffb59a', st: INK, lw: 4.4 }); continue; }
    food(p.f, X + jx, Y, .9 / sq, 0, 'raw', .9 * sq); ctx.globalAlpha = Math.min(1, q * 1.05); food(p.f, X + jx, Y, .9 / sq, 0, '', .9 * sq); if (d > .15) { ctx.globalAlpha = clamp((d - .15) * .55, 0, .6); food(p.f, X + jx, Y, .9, 0, 'burnt'); } ctx.globalAlpha = 1;
    for (let k = 0; k < 2; k++) { const z = (clock * .7 + k * .5 + i * .3) % 1; ctx.globalAlpha = (1 - z) * .34 * q; el(X + Math.sin(z * 5 + k * 2) * 8, Y - 14 - z * 34, 5 + z * 10, 4 + z * 8); ctx.fillStyle = '#fff'; ctx.fill(); } ctx.globalAlpha = 1;
    const hot = Math.abs(d) <= G.D.pw, r = d < 0 ? lerp(R0, R1, q) : R1 - Math.min(8, d * 9), col = hot ? '#ffd23f' : d > .6 ? '#ff4a2e' : d > 0 ? '#ff9a3a' : d > -.42 ? '#c8ffd9' : '#fff'; el(X, Y, R1, R1); ctx.strokeStyle = 'rgba(30,20,16,.55)'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = hot ? '#fff' : '#eaf2f4'; ctx.lineWidth = 2.6; ctx.stroke(); if (hot) { el(X, Y, R1 + 3, R1 + 3); ctx.strokeStyle = 'rgba(255,210,63,.65)'; ctx.lineWidth = 9; ctx.stroke(); } el(X, Y, r, r); ctx.strokeStyle = INK; ctx.lineWidth = 7.4; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 4.2; ctx.stroke(); if (d > .6) T(translateText('pansUI.2'), X, Y - 34, 14, { fill: '#ff8f6a', st: INK, lw: 4 }); }
  if (G.spat) { const k = G.spat.t / .28, X = panX(G.spat.i), a = -.9 * Math.sin(k * Math.PI); ctx.save(); ctx.globalAlpha = k > .75 ? (1 - k) * 4 : 1; stamp(bake('spat', 120, 90, spatArt, 3), X - 10, Y + 16 - Math.sin(k * Math.PI) * 12, a + .1, .92); ctx.restore(); }
  if (G.gas > 0) { rr(L.x + 5, L.gy + 5, L.w - 10, L.gh - 14, 10); ctx.fillStyle = 'rgba(24,34,44,.66)'; ctx.fill(); const s = 1 + Math.sin(clock * 10) * .03; stamp(bake('gas', 90, 120, gasArt, 3), L.x + L.w * .24, Y + 3 + Math.sin(clock * 24) * 1.4, Math.sin(clock * 9) * .06, L.gh / 128 * s); T(translateText('pansUI.3'), L.x + L.w * .64, Y - 14, 23, { fill: '#ffd23f', st: INK, lw: 6 }); bar(L.x + L.w * .43, Y + 10, L.w * .42, 17, 1 - G.gas / 8, '#ff9a3a'); }
}
function foodsUI() {
  const F = foods(), cols = Math.ceil(F.length / 2), g = 6, w = (L.w - 14 - g * (cols - 1)) / cols, h = L.fh; L.tiles = {}; F.forEach((f, i) => { const x = L.x + 7 + (i % cols) * (w + g), y = L.fy + (i / cols | 0) * (h + 9), dr = isDrink(f), jam = dr && G.jam > 0, sh = jam ? Math.sin(clock * 38) * 2 : 0, p = held === 'f' + f; L.tiles[f] = { x, y, w, h }; button('f' + f, x + sh, y, w, h - 5, '', { fill: jam ? '#ffb0a0' : dr ? '#d8f1ff' : '#fff6e0', dk: jam ? '#a82f1f' : dr ? '#5a9ac0' : '#cfa86a', r: 13 }); const Y = y + (p ? 4 : 0), s = Math.min(1.1, (h - 22) / 50, w / 62) * (f === 'M' ? .9 : 1); food(f, x + w / 2 + sh, Y + (h - 5) * .39, s * (p ? .92 : 1)); T(FOOD[f].n, x + w / 2 + sh, Y + h - 15, cols > 4 && !L.wide ? 13.5 : 15, { fill: INK, max: w - 6 }); if (L.wide || KEYED) T((i + 1) % 10, x + 12, Y + 13, 12, { fill: '#a07a5a' }); if (jam) { T(pick([translateText('foodsUI'), translateText('foodsUI.2')]), x + w - 14, Y + 14, 16, { fill: C.red, st: '#fff', lw: 4 }); } });
}
function overlays() {
  G.gos.forEach((q, i) => { if (q.t < 0 || i > 8) return; const k = back(clamp(q.t / .2, 0, 1)) * Math.min(1, (q.life - q.t) * 5), w = Math.min(214, L.w * .54), LN = wrapText(q.s, 16, w - 62, 900), h = Math.max(62, LN.length * 21 + 24), x = clamp(q.x, L.x + w / 2 + 4, L.x + L.w - w / 2 - 4), y = q.y + Math.sin(clock * 3 + i * 2) * 3; zone('g' + i, x - w / 2, y - h / 2, w, h); ctx.save(); ctx.translate(x, y); ctx.rotate(q.a); ctx.scale(k, k); rr(-w / 2, -h / 2 + 5, w, h, 18); ctx.fillStyle = 'rgba(30,12,6,.35)'; ctx.fill(); rr(-w / 2, -h / 2, w, h, 18); ink(['#fff0f4', '#fffbe0', '#eafff2'][i % 3], 3.2); ctx.save(); ctx.translate(-w / 2 + 25, 3); ctx.scale(1.04, 1.04); headArt(ctx, { ...(i % 2 ? FOLKS.auntie : FOLKS.ama), talk: 1, t: clock + i, mood: i % 3 ? 'ok' : 'happy' }); ctx.restore(); LN.forEach((l, j) => T(l, -w / 2 + 50, (j - (LN.length - 1) / 2) * 21, 16, { al: 'left', fill: INK })); ctx.restore(); });
  if (G.paper) { const P = G.paper, k = ease(P.t / .3), o = P.out || 0, x = CX + o * 900, y = (L.gy + L.fy) / 2 - 14, w = Math.min(L.w - 26, 390), h = L.fy - L.ty + 40; if (!P.out) zone('paper', x - w / 2, y - h / 2, w, h); ctx.save(); ctx.translate(x, y + (1 - k) * 300); ctx.rotate(-.03 + o * 1.4); rr(-w / 2, -h / 2 + 7, w, h, 3); ctx.fillStyle = 'rgba(30,12,6,.4)'; ctx.fill(); rr(-w / 2, -h / 2, w, h, 3); ink('#efe9d6', 3.4); line([[0, -h / 2], [0, h / 2]], 2, '#bdb39a'); T(translateText('overlays'), -w * .25, -h / 2 + 25, 24, { fill: C.red }); T(P.p[0], 0, -h / 2 + 62, 28, { fill: INK, max: w - 30 }); T(P.p[1], 0, -h / 2 + 95, 18, { fill: '#5c4034', max: w - 30 }); for (let i = 0; i < 7; i++) { const Y = -h / 2 + 120 + i * 14; if (Y > h / 2 - 14) break; line([[-w / 2 + 16, Y], [-w * .06, Y]], 3, '#c9bfa8'); if (i > 4 || Y > h / 2 - 50) line([[w * .06, Y], [w / 2 - 16, Y]], 3, '#c9bfa8'); } rr(w * .07, -h / 2 + 116, w * .36, Math.max(30, Math.min(66, h - 160)), 2); ink('#d8d0ba', 1.8, '#8d8068'); food('M', w * .25, -h / 2 + 148, .85); for (const s of [-1, 1]) { for (let j = 0; j < 3; j++) { el(s * (w / 2 - 2), -14 + j * 13, 13, 7.4); ink('#f2c39a', 2.6); } } ctx.restore(); if (!P.out) { ctx.save(); ctx.translate(CX + w * .24, y - h / 2 + 24); ctx.rotate(.05); tag(translateText('overlays.2'), 0, Math.sin(clock * 8) * 3, 15, { bg: C.red, fill: '#fff', lw: 2.4 }); ctx.restore(); } }
  if (G.relay) { const r = G.relay; zone('relay', r.x - 54, L.cy - 100, 108, 190); ctx.save(); ctx.translate(r.x, L.ty + 34); ctx.scale(2.2, 2.2); const f = { ...r.f, hair: 'cap', capc: '#2f73d9', top: 'tee', tc: '#ffe27a', tc2: C.red, txt: translateText('overlays.txt'), bot: 'shorts', bc: C.red, shoe: 'shoe', sc: '#fff' }; folk(ctx, { ...f, t: clock, moving: 1, step: clock * 11, mood: r.cheer || r.took ? 'happy' : 'shout', armR: -.4, hold: g => { if (r.took) { g.save(); g.scale(.55, .55); FART.H(g); g.restore(); } else if (r.cheer) { line([[-4, 5], [6, -9]], 7, INK, g); line([[-4, 5], [6, -9]], 4, C.red, g); } } }); ctx.restore(); if (!r.did) bubble(r.cheer ? translateText('overlays.3') : translateText('overlays.4'), clamp(r.x, 60, VW - 60), L.ty - 112, { size: 15 }); }
}
function callUI() {
  const q = G.call; if (!q) return; ctx.fillStyle = 'rgba(20,8,6,.5)'; ctx.fillRect(-bleedX, L.cy + 2, fullWidth, fullHeight); const x = slotX(q.i), h = 84, y = L.gy + L.gh / 2 - 26, w = L.w / 2 - 18, k = back(clamp(q.t / .16, 0, 1)); T(q.c.r.twin ? translateText('callUI') : translateText('callUI.2'), CX, L.ty + 24, 25, { fill: '#ffd23f', st: INK, lw: 8 }); { const z = Math.sin(clock * 14) * 3, ay = L.cy + 6 + z; poly([[x, ay], [x + 17, ay + 18], [x + 6, ay + 18], [x + 6, ay + 28], [x - 6, ay + 28], [x - 6, ay + 18], [x - 17, ay + 18]]); ink('#ffd23f', 3); } bar(CX - L.w * .36, L.ty + 47, L.w * .72, 14, 1 - q.t / q.T, q.t / q.T > .65 ? C.red : '#ffc62e'); ctx.save(); ctx.translate(CX, y + h / 2); ctx.scale(k, k); ctx.translate(-CX, -y - h / 2); q.op.forEach((s, i) => { button('call' + i, CX + (i ? 7 : -w - 7), y, w, h, translateText('callUI.3', { value: callLabel(s) }), { size: 32, fill: i ? '#3fa58a' : '#ff7a4a', dk: i ? '#1d5f4d' : '#9c3316', r: 20 }); }); ctx.restore(); if (L.wide || KEYED) { T('←', CX - w / 2 - 7, y + h + 18, 18, { st: INK, lw: 5 }); T('→', CX + w / 2 + 7, y + h + 18, 18, { st: INK, lw: 5 }); }
  if (SV.call[q.c.id] === undefined) T(translateText('callUI.4'), CX, y + h + (EN && (L.wide || KEYED) ? 46 : 28), 15, { st: INK, lw: 4.4, max: EN ? VW - 24 : undefined });
}
const dayTile = (x, y, w, h, s, o = {}) => { rr(x, y + 4, w, h, 7); ink('#5a3a2a', 2.6); rr(x, y, w, h, 7); ink(o.fill || '#fffdf4', 2.8); ctx.save(); rr(x, y, w, h, 7); ctx.clip(); ctx.fillStyle = o.top || C.red; ctx.fillRect(x, y, w, h * .26); ctx.restore(); rr(x, y, w, h, 7); ink(null, 2.8); for (const q of [.3, .7]) { el(x + w * q, y + h * .12, 2.2, 2.2); ink('#fff', 1.2); } T(s, x + w / 2, y + h * .64, h * .5, { fill: o.col || INK }); };
const hhmm = m => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
function hud() {
  const x = L.x + 8, D = G.D; dayTile(x, 8, 36, 38, D.s, { col: D.hell ? C.red : INK }); const q = D.hell ? (G.t % 100) / 100 : clamp(G.t / D.dur, 0, 1), left = D.dur - G.t; rr(x + 43, 9, 92, 22, 7); ink('rgba(255,253,244,.95)', 2.4); if (!D.hell) { ctx.save(); rr(x + 43, 9, 92, 22, 7); ctx.clip(); ctx.fillStyle = left < 12 ? '#ff9a7a' : '#9fe0c8'; ctx.fillRect(x + 43, 9, 92 * q, 22); ctx.restore(); rr(x + 43, 9, 92, 22, 7); ink(null, 2.4); } T(D.hell ? translateText('hud', { value: Math.floor(G.t) }) : G.t >= D.dur ? translateText('hud.2') : hhmm(360 + q * 240), x + 89, 20.5, 15, { fill: INK }); for (let i = 0; i < 3; i++) stamp(fimg('E', i < G.hearts ? '' : 'burnt'), x + 156 + i * 28, 21, 0, i < G.hearts ? .58 + (G.hearts === 1 ? Math.sin(clock * 10) * .05 : 0) : .46);
  const mx = L.x + L.w - 58; T(trial?trialLabel(trialValue()):'$' + G.money, mx, 22, trial?13:23, { al: 'right', fill: '#ffd23f', st: INK, lw: 6,max:trial?105:undefined }); if (G.combo > 1) T(translateText('hud.3', { combo: G.combo }), mx, 43, 14, { al: 'right', fill: '#8ff0c0', st: INK, lw: 4 }); pauseBtn(L.x + L.w - 49, 8);
  if (G.ban) { const b = G.ban, s = back((b.T - b.t) * 5), a = Math.min(1, b.t * 4); ctx.globalAlpha = a; ctx.save(); const lo = VH < 780; ctx.translate(CX, lo ? 59 : 74); ctx.scale(s, s); T(b.s, 0, 0, lo ? 27 : 30, { fill: b.c, st: INK, lw: lo ? 8 : 10, max: L.w - 30 }); if (b.sub) T(b.sub, 0, lo ? 24 : 28, lo ? 15 : 16, { st: INK, lw: 5, max: L.w - 30 }); ctx.restore(); ctx.globalAlpha = 1; }
}
function tutUI() {
  if (!G.tut || G.over) return; const c = G.slots.find(q => q && (q.st === 'say' || q.st === 'wait')); if (G.tut === 5) return; if (!c || c.st === 'in' || c.t < .5 && c.st === 'say') return; const need = c.items, tr = G.tray.map(f => f.f), a = cnt(need), b = cnt(tr), ex = tr.findIndex((f, i) => tr.slice(0, i + 1).filter(z => z === f).length > (a[f] || 0)); if (ex >= 0) return hand(trayX(ex), L.ty + L.th - 6, translateText('tutUI'));
  const miss = need.find(f => (b[f] || 0) < a[f]), pi = G.pans.findIndex(p => p && p.f === miss); if (!miss) return hand(slotX(c.slot), L.cy - 40, translateText('tutUI.2')); if (pi >= 0) { const p = G.pans[pi]; if (p.burnt) return hand(panX(pi), L.gy + L.gh - 28, translateText('tutUI.3')); return hand(panX(pi), L.gy + L.gh - 26, p.t > p.T - .16 ? translateText('tutUI.4') : translateText('tutUI.5')); } const t = L.tiles[miss]; hand(t.x + t.w / 2, t.y + 4, isDrink(miss) ? translateText('tutUI.6', { name: FOOD[miss].n }) : translateText('tutUI.7', { name: FOOD[miss].n }), { up: 1 });
}
function auntieGhost() { if (!(G.soulT > 0)) return; const q = Math.min(1, (7 - G.soulT) * 3, G.soulT * 2), s = L.cy / 78, gh = bake('ghost', 110, 100, g => { g.translate(0, 48); folk(g, { ...FOLKS.auntie, txt: translateText('auntieGhost.txt'), mood: 'happy', armL: -2.4, armR: -.8, hold: z => { z.save(); z.scale(.42, .42); z.rotate(-1.2); spatArt(z); z.restore(); } }); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,236,150,.42)'; g.fillRect(-90, -140, 200, 200); }, 5); ctx.save(); ctx.globalAlpha = .5 * q; ctx.translate(CX, L.cy * .5); for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); poly([[0, 0], [-34, -700], [34, -700]]); ctx.fillStyle = i % 2 ? '#fff0a8' : '#ffd23f'; ctx.fill(); } ctx.restore(); ctx.globalAlpha = .88 * q; stamp(gh, CX, L.cy - 24 * s + 4 + (1 - q) * 90, Math.sin(clock * 5) * .05, s, s * (1 + Math.sin(clock * 7) * .02)); ctx.globalAlpha = 1; }

function play(dt) { const d = fxStep(dt); if (!paused && d > 0) step(d); if (mode !== 'play') return; shakeOn(); scene(dt); menuStrips(); walkers(); auntieGhost(); custs(); kitchen(); plates(); trayUI(); pansUI(); foodsUI(); if (G.fly) { G.fly.t += dt; if (G.fly.t > .3) G.fly = null; else { const k = ease(G.fly.t / .3); G.fly.items.forEach((f, i) => food(f, lerp(trayX(i), G.fly.x, k), lerp(trayY(), G.fly.y + 26, k), .8 * (1 - k * .4), k * 2)); } } overlays(); callUI(); talkB(); shakeOff(); hud(); fxDraw(); tutUI(); if (G.over && !G.win) { dim(.35 * (1.5 - G.overT)); T(translateText('play'), CX, VH * .4, 44 * back((1.5 - G.overT) * 3), { fill: '#ff8f6a', st: INK, lw: 12, max: VW - 30 }); } if (paused) { UI = []; pauseUI(translateText('play.2'), translateText('pause.tip', { day: G.D.n, tip: pauseTip }), A.on); } }
let pauseTip = '';

// ---------- 阿姨的紙條 ----------
function fridge() { ctx.fillStyle = '#9fdcc8'; fillScreen(); const w = Math.min(VW - 6, 560), x = CX - w / 2; tiles(ctx, -bleedX, -bleedY, fullWidth, fullHeight, 26, '#ffe9b8', '#fff7e0'); rr(x, -20 - bleedY, w, fullHeight + 60, 20); ink('#8fd3bd', 4); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x + 8, -bleedY, 10, fullHeight); line([[x, VH * .9], [x + w, VH * .9]], 4, INK); rr(x + w - 22, VH * .3, 12, 130, 6); ink('#f4f7f8', 3); }
function noteUI(dt) {
  const D = DAYS[NOTE.d], ids = D.old; if (!noteFly) { noteT -= dt; if (noteT <= 0) { noteFly = .001; sfx('wind'); } if (noteT < 4 && Math.ceil(noteT) !== EYE.n) { EYE.n = Math.ceil(noteT); sfx('tick2'); } } else { noteFly += dt; if (noteFly > .55) { start(NOTE.d, NOTE.y); return; } } fridge(); const w = Math.min(L.w - 16, 460), h = Math.min(VH - 108, 100 + 5 * 104), x = CX - w / 2, y = Math.max(14, (VH - 82 - h) / 2), k = noteFly / .55; ctx.save(); ctx.translate(CX + k * k * 700, y + h / 2 - k * k * 300); ctx.rotate(k * 1.6 - .008 + (noteT < 4 ? Math.sin(clock * 30) * .006 : 0)); ctx.translate(-CX, -y - h / 2);
  rr(x + 4, y + 7, w, h, 4); ctx.fillStyle = 'rgba(20,50,44,.35)'; ctx.fill(); rr(x, y, w, h, 4); ink('#fffbe8', 3); ctx.save(); rr(x, y, w, h, 4); ctx.clip(); for (let i = y + 78; i < y + h; i += 22) line([[x, i], [x + w, i]], 1, 'rgba(90,150,190,.28)'); line([[x + 20, y], [x + 20, y + h]], 1.4, 'rgba(230,70,50,.4)'); ctx.restore(); for (const [q, c] of [[.12, C.red], [.88, '#4a90d9']]) { el(x + w * q, y + 6, 11, 11); ink(c, 2.8); el(x + w * q - 3, y + 3, 3, 2.4); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(); }
  T(translateText('noteUI'), CX, y + 27, 25, { fill: C.red }); const s1 = translateText('noteUI.2'), s2 = translateText('noteUI.3'), s3 = translateText('noteUI.4'); ctx.font = `700 14px ${FONT}`; const w1 = ctx.measureText(s1).width, w2 = ctx.measureText(s2).width, w3 = ctx.measureText(s3).width; let px = CX - (w1 + w2 + w3 + 16) / 2; for (const [s, W, z] of [[s1, w1, EN ? ctx.measureText('3 days').width : 28], [s2, w2, EN ? w2 : 28], [s3, w3, 0]]) { T(s, px, y + 53, 14, { al: 'left', w: 700, fill: z ? '#6a5a4c' : INK }); if (z) line([[px + W - z, y + 55], [px + W + 1, y + 51]], 2.4, C.red); px += W + 8; } T(D.mail, CX, y + 73, 15, { fill: '#26578c', max: w - 30 });
  const rows = Math.ceil(ids.length / 2), newb = D.neu.length ? 32 : 0, ch = Math.min(112, (h - 92 - newb) / rows), cw = (w - 24) / 2; ids.forEach((id, i) => { const X = x + 14 + (i % 2) * cw, Y = y + 88 + (i / 2 | 0) * ch, r = REGS[id], u = r.o, ye = NOTE.y[id], df = !same(u, ye); ctx.save(); ctx.translate(X + 27, Y + ch * .5 - 6); ctx.scale(1.22, 1.22); face(ctx, id, { t: clock + i }); ctx.restore(); T(r.n, X + 27, Y + ch * .5 + 27, 13, { fill: INK, max: 50 }); const ix = X + 58, iw = cw - 64, sz = .66, gp = 31, ty = df ? Y + ch * .27 : Y + ch * .5 - 3; const put = (a, yy) => { const W = iconsW(a, sz, gp), q = Math.min(1, iw / W); ctx.save(); ctx.translate(ix, yy); ctx.scale(q, q); icons(a, W / 2, 0, sz, gp); ctx.restore(); }; put(u, ty); if (df) { const y2 = Y + ch * .73; line([[ix, Y + ch * .5], [ix + iw - 8, Y + ch * .5]], 1.4, 'rgba(232,67,46,.5)'); rr(ix - 6, y2 - 10, 34, 20, 5); ink('#c8321f', 0); T(translateText('noteUI.5'), ix + 11, y2 + .5, 12.5, {}); ctx.save(); const W = iconsW(ye, .6, 28), q = Math.min(1, (iw - 32) / W); ctx.translate(ix + 30, y2); ctx.scale(q, q); if (ye.length) icons(ye, W / 2, 0, .6, 28); else T(translateText('noteUI.6'), 16, 0, 13, { fill: INK }); ctx.restore(); } if (i % 2 === 0 && i < ids.length - 1) line([[X + cw - 7, Y + 6], [X + cw - 7, Y + ch - 8]], 1.2, 'rgba(120,90,60,.3)'); });
  if (newb) T(translateText('noteUI.7', { value: D.neu.map(q => REGS[q].n).join(translateText('listSeparator')) }), CX, y + h - 17, 14, { fill: '#2f6b5c', max: w - 24 }); ctx.restore(); if (!noteFly) { const by = y + h + 14; bar(CX - w / 2 + 6, by + 14, w * .4, 18, noteT / D.note, noteT < 4 ? C.red : '#ffb52e', {}); T(noteT < 4 ? translateText('noteUI.8') : translateText('noteUI.9'), CX - w / 2 + 6 + w * .2, by + 45, 13, { fill: INK, w: 700 }); button('ready', CX + w / 2 - w * .5, by, w * .5 - 4, 50, translateText('noteUI.ready'), { size: 20 }); }
}

// ---------- 標題 ----------
const hs = n => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };
// 店裡的牆：黃油漆、木頭壓條、一排排手寫價目紙
function shopWall(t) {
  ctx.fillStyle = '#ffd766'; fillScreen(); ctx.fillStyle = '#f7c94f'; for (let i = 0; i < VW / 90 + 1; i++) { el(i * 90 + hs(i) * 50, VH * (.12 + hs(i + 7) * .4), 26 + hs(i + 2) * 30, 10 + hs(i + 4) * 9, .1); ctx.fill(); }
  const M = words('shopWall'), y1 = VH * .165, st = 47, n = Math.ceil(VW / st) + 1, x0 = CX - (n - 1) * st / 2; for (const [r, yy] of [[0, y1], [1, y1 + 92]]) { ctx.fillStyle = '#b0713a'; ctx.fillRect(-4 - bleedX, yy - 5, fullWidth + 8, 6); ctx.fillStyle = INK; ctx.fillRect(-4 - bleedX, yy + 1, fullWidth + 8, 2); for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(x0 + i * st + (r ? st / 2 : 0), yy); ctx.rotate(Math.sin(t * 1.5 + i + r * 2) * .03); slipV(ctx, 0, 0, M[(i * 3 + r * 2) % 8], (i + r) % 3 === 1 ? '#ffb8a0' : '#fff6e0'); ctx.restore(); } }
  ctx.fillStyle = 'rgba(255,215,102,.4)'; ctx.fillRect(-bleedX, y1 - 6, fullWidth, 190);
}
function titleUI(dt) {
  titleT += dt; const t = titleT, W = L.wide; shopWall(t); const fy = VH < 760 ? VH * .555 : VH * .585; tiles(ctx, -bleedX, fy, fullWidth, fullHeight - fy, 26, '#8fd3bd', '#c9f0e2'); line([[-bleedX, fy], [fullWidth, fy]], 4, INK);
  // 遮雨棚
  for (let i = 0, x = CX % 26 - 26 - bleedX; x < fullWidth - bleedX; i++, x += 26) { ctx.beginPath(); ctx.moveTo(x, -4 - bleedY); ctx.lineTo(x + 26, -4 - bleedY); ctx.lineTo(x + 26, 13); ctx.arc(x + 13, 13, 13, 0, Math.PI); ctx.closePath(); ink(i % 2 ? '#fffdf4' : C.red, 2.4); }
  // 十個人盯著你
  const s = W ? 2.0 : Math.min(1.62, VW / 240), gy = fy + 6, order = ['gym', 'nurse', 'mgr', 'late', 'dog', 'gong', 'teach', 'ol', 'twin', 'noodle'], pos = []; if (W) { const sc = 2.05, sp = Math.min(158, (VW - 60) / 6.2); [['gym', 'nurse', 'mgr', 'late', 'ol'], ['gong', 'teach', '', 'noodle', 'dog', 'twin']].forEach((row, r) => { const n = r ? 5 : 5; row.filter(q => r ? 1 : q).forEach((id, i) => { if (id) pos.push([id, CX + (r ? (i < 2 ? i - 2.55 : i - 2.1) * sp * .98 - (id === 'dog' ? 14 : 0) : (i - (n - 1) / 2) * sp * 1.02), fy + (r ? 24 : -43) * sc, sc]); }); }); } else { const rowH = (fy - 172) / 3, sc = clamp(rowH / 46, 1.35, 2.15), sp = Math.min(VW / 4.05, sc * 48); [['late', 'nurse', 'mgr', 'ol'], ['gym', 'gong', 'teach', 'noodle'], ['twin', 'dog']].forEach((row, r) => row.forEach((id, i) => { const k = row.length === 2 ? (i ? 1.42 : -1.42) : i - 1.5 + (r ? 0 : 0); pos.push([id, CX + k * sp - (id === 'dog' ? 22 : 0), fy + 26 * sc - (2 - r) * rowH - 2, sc]); })); }
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VW, fy + 2); ctx.clip(); pos.forEach(([id, x, y, sc], i) => { const k = back((t - .25 - i * .05) / .4); ctx.save(); ctx.translate(x, y + (1 - k) * 160); ctx.scale(sc, sc); person(ctx, id, { t: clock, look: clamp((CX - x) / 90, -1, 1), tilt: clamp((CX - x) / 900, -.12, .12), mood: id === 'nurse' ? 'sleepy' : id === 'twin' ? 'ok' : 'smug', nodog: 0 }); ctx.restore(); }); ctx.restore();
  // 你：袖套、圍裙、鏟子
  const ys = W ? 2.5 : clamp(fy / 235, 1.7, 2.1), yx = CX, yy = fy + (W ? 74 : 56) * 1; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VW, fy + (W ? 32 : 28)); ctx.clip(); ctx.translate(yx, yy + Math.sin(t * 22) * .8); ctx.scale(ys, ys); youArt(ctx, clock); ctx.restore(); const cy = fy + (W ? 28 : 24); rr(-10 - bleedX, cy, fullWidth + 20, 13, 0); ink('#e6edf0', 3.4);
  // 每個人都說老樣子
  for (const [o, per] of [[0, 3.3], [1.1, 3.3], [2.2, 3.3]]) { const tt = t - .9 - o; if (tt < 0) continue; const n = Math.floor(tt / per), q = tt % per, j = o / 1.1 | 0, i0 = W ? [0, 7, 4, 5, 8, 6, 4, 0, 9, 6, 4, 7][(n * 3 + j) % 12] : [0, 2, 1][j] + (n % 2 ? 1 : 0) & 3, p = pos[i0]; if (q < 2.9 && (W || j < 2)) bubble(words('titleUI')[(n * 3 + (o / 1.1 | 0) * 2) % 7], p[1], p[2] - 74 * p[3], { size: 16, k: q > 2.75 ? (2.9 - q) / .15 : q / .15, max: 160 }); }
  const ly = W ? 78 : 62; if (EN && !W) { const o = { max: Math.min(VW - 40, 380), fill: C.red, mid: '#fff', edge: INK }; logo('Same as', CX, ly - 24, 46, t, o); logo('Yesterday', CX, ly + 16, 46, t, o); } else logo(translateText('titleUI.2'), CX, ly, W ? 82 : 66, t, { max: Math.min(VW - 26, 560), fill: C.red, mid: '#fff', edge: INK }); tag(translateText('titleUI.3'), CX, ly + (W ? 57 : 50), W ? 18 : 16, { bg: C.dark, fill: '#ffe9a0', max: VW - 40 });
  // 選哪一天
  const by = cy + 24, n = 7, bw = Math.min(56, (Math.min(VW, 480) - 20) / 7 - 5), bh = Math.min(54, bw * 1.06), x0 = CX - (n * (bw + 5) - 5) / 2; DAYS.forEach((D, i) => { const lock = i > SV.day, sel = i === selD, X = x0 + i * (bw + 5), Y = by - (sel ? 5 : 0); zone('day' + i, X, by - 6, bw, bh + 12, lock); ctx.globalAlpha = lock ? .55 : 1; dayTile(X, Y, bw, bh, lock ? translateText('titleUI.4') : D.s, { fill: sel ? '#ffe27a' : '#fffdf4', top: i === 6 ? '#2b2b33' : C.red, col: i > 4 ? C.red : INK }); ctx.globalAlpha = 1; if (SV.grade[i]) { el(X + bw - 5, Y + bh - 4, 10, 10); ink(C.red, 2); T(gradeLabel(SV.grade[i]), X + bw - 5, Y + bh - 3.5, 12); } });
  const D = DAYS[selD], ty = by + bh + 22; T(translateText('day.label', { day: D.n, description: D.sub }), CX, ty, 16.5, { st: INK, lw: 5, max: VW - 24 }); const b = SV.best[selD]; T(D.hell ? (SV.hellT ? translateText('titleUI.5', { hellT: SV.hellT, value: b || 0 }) : translateText('titleUI.6')) : b ? translateText('titleUI.7', { b }) : translateText('titleUI.8'), CX, ty + 21, 14, { fill: '#ffe27a', st: INK, lw: 4.4 });
  const gyy = ty + 38, rest = VH - gyy - 22, gh = clamp(rest - 64, 46, 66), sh2 = 44; button('go', CX - 174, gyy, 170, gh, translateText('titleUI.go'), { size: 28, fill: C.red, dk: '#8f2415' }); button('trial',CX+4,gyy,170,gh,translateText('trial.title'),{size:20,fill:'#3fa58a',dk:'#1d5f4d'}); const sy = Math.min(gyy + gh + 15, VH - 28 - sh2); const bw3 = Math.min(118, (VW - 40) / 3); button('album', CX - bw3 * 1.5 - 8, sy, bw3, sh2, translateText('titleUI.album'), { size: 17, fill: '#3fa58a', dk: '#1d5f4d' }); button('snd', CX - bw3 / 2, sy, bw3, sh2, A.on ? translateText('titleUI.9') : translateText('titleUI.10'), { size: 17, fill: '#4a90d9', dk: '#26578c' }); button('home', CX + bw3 / 2 + 8, sy, bw3, sh2, translateText('titleUI.home'), { size: 16, fill: '#8a7078', dk: '#54424a' });
}
function youArt(g, t) { folk(g, { hair: 'side', hc: '#5b3320', top: 'apron', tc: '#ffc62e', tc2: '#fffdf4', txt: translateText('youArt.txt'), mood: 'scared', t, look: Math.sin(t * 1.3) * .8, sweat: 1, armL: 2.3, armR: -.85, bot: 'pants', bc: '#4a5a80', hold: q => { q.save(); q.scale(.46, .46); q.rotate(-1.25); spatArt(q); q.restore(); } }); for (const [x, a] of [[-10, 2.3], [10, -.85]]) { const c = Math.cos(a), s = Math.sin(a); line([[x + c * 4, -38 + s * 4], [x + c * 11, -38 + s * 11]], 9.4, INK, g); line([[x + c * 4, -38 + s * 4], [x + c * 11, -38 + s * 11]], 6.8, '#ff8fb0', g); for (const k of [5, 9]) { el(x + c * k, -38 + s * k, 1.1, 1.1, 0, g); g.fillStyle = '#fff'; g.fill(); } } }

// ---------- 常客簿 ----------
function hearts(x, y, n, s = 13) { for (let i = 0; i < 5; i++) { const q = clamp(n - i * 2, 0, 2); T('♥', x + i * s * 1.12, y, s, { fill: q === 2 ? '#ff4d6d' : q === 1 ? '#ffb0c0' : '#e2d3c0' }); } }
function albumUI() {
  ctx.fillStyle = '#c65a3c'; fillScreen(); for (let i = -bleedX; i < fullWidth + fullHeight; i += 34) line([[i, -bleedY], [i - fullHeight, fullHeight - bleedY]], 9, 'rgba(255,220,180,.08)'); const w = Math.min(L.w - 14, 460), x = CX - w / 2, h = VH - 92; panel(x, 12, w, h, { fill: '#fffbe8' }); T(translateText('albumUI'), CX, 40, 27, { fill: C.red }); T(translateText('albumUI.2'), CX, 65, 13.5, { fill: '#5c4034', w: 700, max: w - 20 });
  const cw = (w - 20) / 5, ch = Math.min(92, (h - 300) / 2 + 20); REG_IDS.forEach((id, i) => { const X = x + 10 + (i % 5) * cw, Y = 80 + (i / 5 | 0) * (ch + 5), met = SV.met[id], sel = albSel === id; zone('al_' + id, X + 2, Y, cw - 4, ch); rr(X + 2, Y, cw - 4, ch, 9); ink(sel ? '#ffe27a' : '#fff', 2.6); ctx.save(); ctx.translate(X + cw / 2, Y + ch * .4 + 2); ctx.scale(1.3, 1.3); if (met) face(ctx, id, { t: clock + i, mood: aff(id) >= 10 ? 'happy' : undefined }); else { T(translateText('albumUI.3'), 0, 0, 26, { fill: '#cdbfa8' }); } ctx.restore(); T(met ? REGS[id].n : translateText('albumUI.4'), X + cw / 2, Y + ch - 20, 13, { fill: INK, max: cw - 8 }); hearts(X + cw / 2 - 20, Y + ch - 7, aff(id), 9); });
  const r = REGS[albSel], y = 80 + 2 * (ch + 5) + 8, met = SV.met[albSel], ph = 12 + h - y - 12; rr(x + 10, y, w - 20, ph, 12); ink('#fff2cf', 2.8); if (!met) { T(translateText('albumUI.5'), CX, y + ph / 2, 18, { fill: '#6a5a4c' }); } else { ctx.save(); rr(x + 10, y, w - 20, ph, 12); ctx.clip(); const s = Math.min(1.9, ph / 130), sh = clamp(ph - 160, 0, 130), py = y + ph - sh - 12; ctx.save(); ctx.translate(x + 66, ph > 190 ? py + 6 : y + ph - 4); ctx.scale(s, s); person(ctx, albSel, { t: clock, mood: aff(albSel) >= 10 ? 'happy' : 'ok' }); ctx.restore(); ctx.restore(); const X = x + 166; T(r.n, X, y + 25, 24, { al: 'left', fill: INK }); T(r.tag, X, y + 47, 14, { al: 'left', fill: '#8b6a4a', w: 700 }); hearts(X + 8, y + 68, aff(albSel), 18); T(translateText('albumUI.6'), X, y + 97, 13, { al: 'left', fill: C.red }); const iw = iconsW(r.o, .58, 30); icons(r.o, X + 48 + iw / 2, y + 97, .58, 30); T(translateText('albumUI.7'), X, y + 128, 13, { al: 'left', fill: C.red }); T(SV.call[albSel] ? translateText('albumUI.8', { value: callLabel(r.c) }) : translateText('albumUI.9'), X + 46, y + 128, 16, { al: 'left', fill: SV.call[albSel] ? INK : '#7d6850' }); const sy = py, full = aff(albSel) >= 10; if (ph > 190) { rr(x + 18, sy, w - 36, sh, 9); ink(full ? '#ffdfe6' : '#efe2c4', 2.2); T(full ? translateText('albumUI.10') : translateText('albumUI.11'), CX, sy + 17, 14, { fill: full ? '#c23a5a' : '#6a5a4c' }); if (full) { const LN = wrapText(r.secret, 15.5, w - 60, 700); LN.forEach((l, i) => T(l, CX, sy + 40 + i * 21, 15.5, { fill: INK, w: 700 })); } else T(translateText('albumUI.12', { value: aff(albSel) }), CX, sy + 44, 14.5, { fill: '#7d6850', w: 700, max: w - 50 }); } }
  button('back', CX - 100, VH - 66, 200, 50, translateText('albumUI.back'), { fill: '#3fa58a', dk: '#1d5f4d' });
}

// ---------- 結算：早點單 ----------
function zheng(x, y, n, s, c = C.red) { if (EN) { for (let k = 0; k * 5 < n && k < 3; k++) { const X = x + k * s * 1.4; for (let i = 0; i < Math.min(4, n - k * 5); i++) line([[X + i * s * .28, y], [X + i * s * .28, y + s]], 2, c); if (n - k * 5 >= 5) line([[X - s * .14, y + s * .8], [X + s, y + s * .2]], 2, c); } return; } const S = [[0, 0, 1, 0], [.52, 0, .52, 1], [.52, .5, .92, .47], [.18, .45, .18, 1], [-.06, 1, 1.06, .98]]; for (let k = 0; k * 5 < n && k < 5; k++) for (let i = 0; i < Math.min(5, n - k * 5); i++) { const q = S[i], X = x + k * s * 1.4; line([[X + q[0] * s, y + q[1] * s], [X + q[2] * s, y + q[3] * s]], 2.4, c); } }
function resultUI(dt) {
  if(trial){
    fridge();panel(CX-174,VH*.22,348,210,{fill:'#fffdf0'});
    T(translateText(R.win?'trial.clear':'trial.fail'),CX,VH*.22+38,32,{fill:R.win?'#176044':C.red,max:310});
    T(trialLabel(R.value),CX,VH*.22+98,22,{fill:INK,max:306});
    T(translateText('trial.total',{n:trialSave.clears}),CX,VH*.22+160,22,{fill:INK,max:306});
    button('again',CX-174,VH-155,170,58,translateText('trial.retry'),{size:22});
    button('trial',CX+4,VH-155,170,58,translateText('trial.new'),{size:20,fill:'#3fa58a',dk:'#1d5f4d'});
    button('title',CX-128,VH-84,256,52,translateText('resultUI.title'),{size:22});return;
  }
  const r = R, D = DAYS[r.d]; r.t += dt; const t = r.t; tiles(ctx, -bleedX, -bleedY, fullWidth, fullHeight, 30, '#e2ebe4', '#f8fcf9'); for (let i = 0; i < 9; i++) stamp(fimg(FORDER[i]), (i * 137 + 40) % VW, (i * 211 + 60) % VH, i, .9); ctx.fillStyle = 'rgba(31,59,54,.35)'; fillScreen();
  const w = Math.min(L.w - 18, 420), x = CX - w / 2, bh = 74, h = Math.min(VH - bh - 24, 534 + (r.news.length ? 36 : 0)), y0 = Math.max(12, (VH - bh - h) / 2), y = y0 + (1 - ease(t / .35)) * 500; ctx.save(); ctx.translate(CX, y + h / 2); ctx.rotate(-.006); ctx.translate(-CX, -y - h / 2); rr(x + 4, y + 7, w, h, 3); ctx.fillStyle = 'rgba(20,20,10,.4)'; ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y + 6); for (let i = 0; i <= 30; i++) ctx.lineTo(x + w * i / 30, y + (i % 2 ? 0 : 6)); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ink('#fff4f2', 3);
  const red = '#d43a2c'; T(translateText('resultUI'), CX, y + 32, 28, { fill: red }); T(translateText('resultUI.2', { name: D.n }), x + 16, y + 58, 14, { al: 'left', fill: red, w: 700 }); T(r.hell ? translateText('resultUI.3', { value: Math.floor(r.time) }) : r.win ? translateText('resultUI.4') : translateText('resultUI.5'), x + w - 16, y + 58, 14, { al: 'right', fill: red, w: 700 });
  const ty = y + 70, rh = 25, cw = (w - 24) / 2; for (let i = 0; i <= 5; i++) line([[x + 12, ty + i * rh], [x + w - 12, ty + i * rh]], 1.4, red); for (const q of [0, 1, 2]) line([[x + 12 + q * cw, ty], [x + 12 + q * cw, ty + rh * 5]], 1.4, red); FORDER.forEach((f, i) => { const X = x + 12 + (i / 5 | 0) * cw, Y = ty + (i % 5) * rh, n = r.foods[f] || 0, sh = Math.floor(clamp((t - .5 - i * .07) * 14, 0, n)); T(FOOD[f].n, X + (EN ? 4 : 8), Y + rh / 2 + 1, 14.5, { al: 'left', fill: red, w: 700, max: EN ? 55 : undefined }); line([[X + 62, Y], [X + 62, Y + rh]], 1, red); if (n) { if (n <= 15) zheng(X + 71, Y + 6, sh, 13.5, '#26578c'); else { zheng(X + 71, Y + 6, Math.min(sh, 10), 13.5, '#26578c'); T('×' + n, X + 118, Y + rh / 2 + 1, 15, { al: 'left', fill: '#26578c' }); } } if (r.t < 3 && sh > (r['k' + f] || 0)) { r['k' + f] = sh; sfx('tick2'); } });
  let Y = ty + rh * 5 + 24; T(translateText('resultUI.6', { served: r.served, best: r.best }), x + 16, Y, 14, { al: 'left', fill: INK, w: 700 }); T(translateText('resultUI.7', { value: Math.floor(r.money * clamp((t - .4) / 1, 0, 1)) }), x + w - 16, Y + 2, 25, { al: 'right', fill: red }); if (r.nb && t > 1.4) T(translateText('resultUI.8'), x + w - 16, Y + 23, 14, { al: 'right', fill: '#1f7044' }); else if (!r.nb) T(translateText('resultUI.9', { pb: r.pb }), x + w - 16, Y + 23, 13, { al: 'right', fill: '#6a5a4c', w: 700 }); Y += 44;
  const k = clamp((t - 1.25) / .16, 0, 1); if (k > 0) { if (!r.st) { r.st = 1; sfx('stamp'); shake(6); buzz(30); } ctx.save(); ctx.translate(x + 52, Y + 26); ctx.rotate(-.2); const s = 2.2 - 1.2 * k; ctx.scale(s, s); ctx.globalAlpha = k; el(0, 0, 32, 32); ink(null, 4.4, red); el(0, 0, 26, 26); ink(null, 1.6, red); T(gradeLabel(r.gr), 0, 1.5, 33, { fill: red }); ctx.restore(); ctx.globalAlpha = 1; } if (t > 1.4) { T(r.title[0], x + 98, Y + 13, 25, { al: 'left', fill: INK, max: w - 112 }); T(r.title[1], x + 98, Y + 40, 14, { al: 'left', fill: '#5c4034', w: 700, max: w - 112 }); } Y += 66;
  line([[x + 14, Y], [x + w - 14, Y]], 1.6, red); T(translateText('resultUI.10'), x + 16, Y + 16, 13, { al: 'left', fill: red }); Y += 28; r.rv.forEach((q, i) => { if (t < 1.7 + i * .25) return; ctx.save(); ctx.translate(x + 36, Y + 22 + i * 54); ctx.scale(1.12, 1.12); face(ctx, q.id, { t: clock, mood: q.bad ? 'sad' : 'happy' }); ctx.restore(); const LN = wrapText(translateText('result.quote', { comment: q.s }), 15, w - 88, 700); LN.forEach((l, j) => T(l, x + 68, Y + 12 + i * 54 + j * 20 + (LN.length === 1 ? 10 : 0), 15, { al: 'left', fill: q.bad ? '#8a2a1a' : INK, w: 700 })); }); if (!r.rv.length) T(translateText('resultUI.11'), CX, Y + 28, 15, { fill: '#6a5a4c', w: 700 }); Y += Math.max(1, r.rv.length) * 54 + 6;
  if (t > 2.1 && Y + 44 < y + h) { rr(x + 12, Y, w - 24, 42, 9); ink('#e3f6ec', 2.2, '#2f6b5c'); ctx.save(); ctx.translate(x + 38, Y + 23); ctx.scale(.9, .9); headArt(ctx, { ...FOLKS.auntie, t: clock, talk: t < 3.4, mood: r.win ? 'happy' : 'shock' }); ctx.restore(); T(translateText('resultUI.12', { line: r.line }), x + 62, Y + 22, 14.5, { al: 'left', fill: '#1f3b36', max: w - 84 }); Y += 54; } if (r.news.length && t > 2.5 && Y + 30 < y + h) { const s = 1 + Math.sin(clock * 6) * .03; ctx.save(); ctx.translate(CX, Y + 13); ctx.scale(s, s); tag(translateText('resultUI.13', { name: REGS[r.news[0]].n }), 0, 0, 14.5, { bg: '#c23a5a', fill: '#fff', max: w - 24 }); ctx.restore(); }
  ctx.restore(); const by = Math.min(VH - 66, y0 + h + 14), nx = r.win && r.d < 6, bw = (Math.min(L.w - 18, 420) - 16) / 3; if (nx) { button('next', x, by, bw * 1.35, 52, translateText('resultUI.next'), { size: 21 }); button('again', x + bw * 1.35 + 8, by, bw * .82, 52, translateText('resultUI.again'), { size: 18, fill: '#3fa58a', dk: '#1d5f4d' }); button('title', x + bw * 2.17 + 16, by, bw * .83, 52, translateText('resultUI.title'), { size: 16, fill: '#8a7078', dk: '#54424a' }); } else { button('again', x, by, bw * 1.35, 52, translateText('resultUI.again.2'), { size: 21 }); button('album', x + bw * 1.35 + 8, by, bw * .82, 52, translateText('resultUI.album'), { size: 16, fill: '#3fa58a', dk: '#1d5f4d' }); button('title', x + bw * 2.17 + 16, by, bw * .83, 52, translateText('resultUI.title'), { size: 16, fill: '#8a7078', dk: '#54424a' }); }
  fxStep(dt); fxDraw();
}

// ---------- 主迴圈與輸入 ----------
const language = document.getElementById('language');
function frame(dt) { clock += dt; if (language) language.hidden = mode !== 'title' || !language.lang; if (mode === 'title') { A.play(SONGS.title); titleUI(dt); fxStep(dt); fxDraw(); } else if(mode==='trialBrief')trialBrief(); else if (mode === 'note') noteUI(dt); else if (mode === 'play') play(dt); else if (mode === 'album') albumUI(); else if (mode === 'result') resultUI(dt); if (mode === 'play' && !G.fly && UI.length === 0) return; }
const setSnd = () => { SV.snd = A.on ? 0 : 1; A.mute(!!SV.snd);campaignSave.snd=SV.snd;campaignSave.save(); }, pauseOn = () => { if (mode === 'play' && !paused && !G.over) { paused = true; pauseTip = pick(TIPS); A.play(null); } }, songNow = () => { const D = G.D; A.play(D.hell ? SONGS.hell : D.sport ? SONGS.sport : G.d >= 3 ? SONGS.busy : SONGS.day); };
function onUI(id) {
  if (host && id === 'home') {
    if (mode === 'title') host.exit();
    return;
  }
  if (id[0] === 'f' && FOOD[id[1]] && id.length === 2) return addFood(id[1]); if (/^p\d$/.test(id)) return tapPan(+id[1]); if (/^t\d$/.test(id)) return eatTray(+id[1]); if (/^c\d$/.test(id)) return give(+id[1]); if (/^q\d$/.test(id)) return ask(+id[1]); if (/^call\d$/.test(id)) return callDone(+id[4]);
  if (/^g\d$/.test(id)) { const q = G.gos[+id[1]]; if (q) { G.gos.splice(+id[1], 1); G.st.gos++; G.money += 2; sfx('pop'); sfx('blab'); pop(pick(YEAH), q.x, q.y, '#fff', 24); spark(q.x, q.y, 10, ['#fff', '#ffe27a', '#ffb0c0']); } return; } if (id === 'paper') { if (G.paper && !G.paper.out) { G.paper.out = .001; sfx('paper'); pop(translateText('onUI'), CX, L.gy + 30, '#fff', 22); } return; } if (id === 'relay') { if (G.relay && !G.relay.cheer && !G.relay.did) { G.relay.cheer = 1; sfx('hey'); pop(translateText('onUI.2'), clamp(G.relay.x, 50, VW - 50), L.cy - 40, '#ffd23f', 26); } return; } if (id === 'soul') return soulOn();
  sfx('click'); if (id === 'pause') pauseOn(); else if (id === 'resume') { paused = false; songNow(); } else if (id === 'sound' || id === 'snd') setSnd(); else if (id === 'trial') chooseTrial(true); else if(id==='trialStart')launchTrial(); else if (id === 'quit' || id === 'title') { leaveTrial();mode = 'title'; paused = false; titleT = 0; selD = Math.min(SV.day, 6); G = null; FX.p = []; FX.f = []; } else if (id === 'go') openDay(selD); else if (id === 'again') {if(trial)chooseTrial(false);else openDay(mode === 'result' ? R.d : G.d);} else if (id === 'next') { selD = R.d + 1; openDay(R.d + 1); } else if (id.startsWith('day')) { selD = +id.slice(3); sfx('pop'); } else if (id === 'home') goHome(); else if (id === 'album') { albBack = mode; mode = 'album'; const n = R && mode && R.news && R.news[0]; albSel = n || REG_IDS.find(q => SV.met[q]) || 'ol'; } else if (id === 'back') { mode = albBack; if (mode === 'result') R.t = Math.max(R.t, 3); } else if (id === 'ready') { if (!noteFly) { noteFly = .001; sfx('wind'); } } else if (id.startsWith('al_')) { albSel = id.slice(3); sfx('say'); }
}
const onHide = () => pauseOn();
function onKey(k) {
  const q = k.length === 1 ? k.toLowerCase() : k; if (mode === 'title') { if (k === 'Enter' || k === ' ') onUI('go'); else if (k === 'ArrowLeft') selD = Math.max(0, selD - 1); else if (k === 'ArrowRight') selD = Math.min(SV.day, 6, selD + 1); else return false; return true; } if(mode==='trialBrief'){if(k==='Enter'||k===' ')launchTrial();else if(k==='Escape')onUI('title');else return false;return true;} if (mode === 'note') { if (k === 'Enter' || k === ' ') { onUI('ready'); return true; } return false; } if (mode === 'result') { if (k === 'Enter' || k === ' ') { onUI(R.win && R.d < 6 ? 'next' : 'again'); return true; } if (k === 'Escape') { onUI('title'); return true; } return false; } if (mode === 'album') { if (k === 'Escape' || k === 'Enter') { onUI('back'); return true; } return false; }
  if (mode !== 'play') return false; KEYED = 1; if (q === 'Escape' || q === 'p') { paused ? onUI('resume') : pauseOn(); return true; } if (paused) return false; if (G.call) { if (q === 'ArrowLeft') callDone(0); else if (q === 'ArrowRight') callDone(1); else return false; return true; }
  if (q >= '0' && q <= '9') { const f = foods()[(+q + 9) % 10]; if (f) addFood(f); return true; } let i = 'qwer'.indexOf(q); if (i >= 0) { tapPan(i); return true; } i = 'asd'.indexOf(q); if (i >= 0) { give(i); return true; } i = 'zxc'.indexOf(q); if (i >= 0) { ask(i); return true; } if (q === ' ') { if (G.paper) onUI('paper'); else if (G.gos.length) onUI('g0'); else soulOn(); return true; } if (q === 'Backspace') { eatTray(G.tray.length - 1); return true; } if (q === 'Enter') { soulOn(); return true; } return false;
}
boot();
const BTN = { mat: 'sign', q: ['#9a6a3a', '#5c3a1a'], main: ['#e8432e', '#8f2415'] }; // 按鈕的材質和安靜色，見 kit.js

})();
