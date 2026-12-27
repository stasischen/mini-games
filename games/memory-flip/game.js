"use strict";(function startMemoryFlip() {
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
const zhReady=()=>window.MGI18N?.contentVersions?.['memory-flip.zh-Hant']==='trials-1';
const enReady=()=>window.MGI18N?.lang!=='en'||MGI18N.contentVersions?.['memory-flip.en']==='trials-1';
if (!window.MGI18N?.has('memory-flip') || MGI18N.boardLabels !== 'memory-flip' || !MGI18N.has('score') || !zhReady() || !enReady()) {
  if (document.readyState !== 'loading') return mgLoadFailed();
  window.memoryPending=true;
  if (!window.MGI18N) document.write('<script src="../../i18n.js"><\/script>');
  if (!window.MGI18N?.has('score')) document.write('<script src="../../lang/score/zh-Hant.js"><\/script>');
  if (!window.MGI18N?.has('memory-flip') || MGI18N.boardLabels !== 'memory-flip' || !zhReady()) document.write('<script src="lang/zh-Hant.js?v=20261228x"><\/script>');
  if(!enReady())document.write('<script src="lang/en.js?v=20261228x"><\/script>');
  document.addEventListener('DOMContentLoaded', startMemoryFlip, { once: true });
  return;
}
window.memoryPending=false;window.memoryTrials=true;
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
  c.font = `${w} ${size}px ${FONT}`; const out = [];
  if (MGI18N.lang === 'en') { for (const para of String(s).split('\n')) { let line = ''; for (const word of para.split(' ')) { const next = line ? line + ' ' + word : word; if (line && c.measureText(next).width > max) { out.push(line); line = word; } else line = next; } if (line) out.push(line); } return out; }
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
const pop = (s, x, y, col = '#fff', size = 22, o = {}) => { FX.f.push({ s, x, y, col, size, waiting: o.waiting, t: 0, T: o.T || .9, vy: o.vy === undefined ? -46 : o.vy, st: o.st || INK }); if (FX.f.length > 40) FX.f.shift(); };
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

// ---------- 大獎呢？ 資料：獎品、大獎、關卡、台詞、稱號。改字改數字就好 ----------
// n 名稱；v 得意分數；s 戳到時的說明
const ITEM = {
  robot: { n: msg('item.robot.n'), v: 40, s: msg('item.robot.s') }, doll: { n: msg('item.doll.n'), v: 30, s: msg('item.doll.s') }, pog: { n: msg('item.pog.n'), v: 25, s: msg('item.pog.s') }, band: { n: msg('item.band.n'), v: 5, s: msg('item.band.s') },
  nut: { n: msg('item.nut.n'), v: 5, s: msg('item.nut.s') }, candy: { n: msg('item.candy.n'), v: 10, s: msg('item.candy.s') }, spring: { n: msg('item.spring.n'), v: 35, s: msg('item.spring.s') }, ring: { n: msg('item.ring.n'), v: 30, s: msg('item.ring.s') },
  roach: { n: msg('item.roach.n'), v: 20, s: msg('item.roach.s') }, car: { n: msg('item.car.n'), v: 35, s: msg('item.car.s') }, cracker: { n: msg('item.cracker.n'), v: 15, s: msg('item.cracker.s') }, note: { n: msg('item.note.n'), v: 10, s: msg('item.note.s') },
  marble: { n: msg('item.marble.n'), v: 15, s: msg('item.marble.s') }, copter: { n: msg('item.copter.n'), v: 25, s: msg('item.copter.s') }, whistle: { n: msg('item.whistle.n'), v: 20, s: msg('item.whistle.s') }, top: { n: msg('item.top.n'), v: 30, s: msg('item.top.s') },
  balloon: { n: msg('item.balloon.n'), v: 5, s: msg('item.balloon.s') }, sticker: { n: msg('item.sticker.n'), v: 15, s: msg('item.sticker.s') }, yoyo: { n: msg('item.yoyo.n'), v: 30, s: msg('item.yoyo.s') }, watch: { n: msg('item.watch.n'), v: 35, s: msg('item.watch.s') },
  soap: { n: msg('item.soap.n'), v: 25, s: msg('item.soap.s') }, sock: { n: msg('item.sock.n'), v: 5, s: msg('item.sock.s') }, button: { n: msg('item.button.n'), v: 5, s: msg('item.button.s') }, plane: { n: msg('item.plane.n'), v: 15, s: msg('item.plane.s') }, duck: { n: msg('item.duck.n'), v: 25, s: msg('item.duck.s') },
  again: { n: msg('item.again.n'), v: 10, s: msg('item.again.s') }, oar: { n: msg('item.oar.n'), v: 60, s: msg('item.oar.s') }, teeth: { n: msg('item.teeth.n'), v: 1, s: msg('item.teeth.s') },
};
const NORMAL = Object.keys(ITEM).slice(0, 25);
// 大獎：名字很威風，打開才知道
const JACK = {
  bigdoll: { n: msg('jack.bigdoll.n'), lines: words('jack.bigdoll.s') }, rc: { n: msg('jack.rc.n'), lines: words('jack.rc.s') }, bike: { n: msg('jack.bike.n'), lines: words('jack.bike.s') }, box: { n: msg('jack.box.n'), lines: words('jack.box.s') },
  tv: { n: msg('jack.tv.n'), lines: words('jack.tv.s') }, gold: { n: msg('jack.gold.n'), lines: words('jack.gold.s') }, rocket: { n: msg('jack.rocket.n'), lines: words('jack.rocket.s') }, abacus: { n: msg('jack.abacus.n'), lines: words('jack.abacus.s') },
};
const JK = Object.keys(JACK), ALLK = Object.keys(ITEM).concat(JK);
// ---------- 關卡 ----------
// cols rows 格子；coin 一開始幾枚；give 每盤阿公再給幾枚；show 看幾秒；n 換幾次、d 每次幾秒（第一盤→最後一盤）；set 成套的獎品；steal 每盤偷拿機率；imp 發呆幾秒老闆就動手；tr 每盤會出的招
const LEVELS = [
  { id: 'uncle', n: msg('levels.n'), sub: msg('levels.sub'), who: msg('levels.who'), cols: 4, rows: 3, rounds: 5, coin: 5, give: 1, jk: .8, show: 4.6, sw: [3, 13], d: [.7, .31], gap: [.2, .1], set: [2, 2, 2], again: 1, oar: 0, teeth: 0, steal: [0, 0, 1, .35, 1], win: 1.15, tell: .95, imp: 13, impN: 1, kid: [0, 1, 0, .3, .3], hon: 1, tr: [[], [], [], ['look'], ['fake', 'look']] },
  { id: 'aunt', n: msg('levels.n.2'), sub: msg('levels.sub.2'), who: msg('levels.who.2'), cols: 5, rows: 4, rounds: 5, coin: 7, give: 1, jk: .7, red: 1, show: 4.8, sw: [5, 12], d: [.52, .34], gap: [.1, .05], set: [3, 2, 2, 2], again: 1, oar: 1, teeth: 1, steal: [0, 1, .5, .6, 1], win: .92, tell: .75, imp: 10, impN: 1, kid: [1, 1, .5, .5, .5], hon: .75, tr: [['row'], ['fake', 'dust'], ['block', 'row'], ['look', 'cyc', 'fake'], ['block', 'cyc', 'row', 'look']] },
  { id: 'night', n: msg('levels.n.3'), sub: msg('levels.sub.3'), who: msg('levels.who.3'), cols: 5, rows: 6, rounds: 5, coin: 7, give: 1, jk: .78, red: 1, show: 5, sw: [9, 16], d: [.43, .255], gap: [.07, .03], set: [3, 3, 3, 2, 2], again: 2, oar: 1, teeth: 2, steal: [1, .6, .7, .7, 1], win: .7, tell: .56, imp: 8.5, impN: 2, kid: [1, .5, .5, .4, .4], hon: .6, tr: [['dbl'], ['dbl', 'rot'], ['dark', 'dbl', 'dust'], ['rot', 'block', 'dbl', 'fake'], ['dark', 'rot', 'dbl', 'look', 'cyc']] },
  { id: 'hell', n: msg('levels.n.4'), sub: msg('levels.sub.4'), who: msg('levels.who.4'), cols: 5, rows: 5, rounds: 1e9, hell: 1, coin: 8, give: 2, jk: .75, red: 1, show: 4, sw: [8, 24], d: [.46, .2], gap: [.05, .01], set: [3, 3, 2, 2], again: 1, oar: 2, teeth: 3, steal: [.65], win: .74, tell: .5, imp: 6.5, impN: 2, kid: [.6], hon: .7, tr: [['dbl', 'fake', 'row'], ['rot', 'dbl', 'cyc'], ['dark', 'dbl', 'look'], ['block', 'rot', 'dust', 'dbl'], ['dark', 'rot', 'cyc', 'dbl', 'fake']] },
];
// ---------- 台詞 ----------
const SAY = {
  hi: words('say.hi'),
  mix: words('say.mix'),
  tell: words('say.tell'),
  got: words('say.got'),
  search: words('say.search'),
  no: words('say.no'),
  blank: words('say.blank'),
  prize: words('say.prize'),
  bite: words('say.bite'), oar: words('say.oar'), again: words('say.again'),
  set: words('say.set'), gone: words('say.gone'),
  imp: words('say.imp'),
  look: words('say.look'), back: words('say.back'),
  lose: words('say.lose'),
  fail: words('say.fail'),
  hit: words('say.hit'), miss: words('say.miss'),
  good: words('say.good'), lie: words('say.lie'), where: words('say.where'), cover: words('say.cover'),
  kidwin: words('say.kidwin'), kidbad: words('say.kidbad'), agong: words('say.agong'),
};
// 紙盒下面的小字
const FINE = words('fine');
// ---------- 結算：老師的聯絡簿 ----------
const RANKS = [
  [msg('ranks'), r => r.win && r.first >= 4], [msg('ranks.2'), r => r.bust >= 4 && r.wrong === 0], [msg('ranks.3'), r => r.bust >= 3], [msg('ranks.4'), r => r.hell && r.round >= 12], [msg('ranks.5'), r => r.blank >= 12], [msg('ranks.6'), r => r.search >= 2], [msg('ranks.7'), r => r.wrong >= 3], [msg('ranks.8'), r => r.set >= 5], [msg('ranks.9'), r => r.bite >= 2], [msg('ranks.10'), r => r.oar >= 2], [msg('ranks.11'), r => r.dodge >= 3], [msg('ranks.12'), r => r.lied >= 3], [msg('ranks.13'), r => r.hit >= 36], [msg('ranks.14'), r => r.win], [msg('ranks.15'), r => r.poke <= 9], [msg('ranks.16'), r => r.blank >= 7], [msg('ranks.17'), () => true],
];
const TEACH = {
  win: words('teach.win'),
  lose: words('teach.lose'), wrong: words('teach.wrong'), hell: words('teach.hell')
};
const PARENT = words('parent');
const GUNS = [{ id: 'water', n: msg('guns.n'), d: msg('guns.d'), c: 0 }, { id: 'band', n: msg('guns.n.2'), d: msg('guns.d.2'), c: 10 }, { id: 'powder', n: msg('guns.n.3'), d: msg('guns.d.3'), c: 18 }, { id: 'ball', n: msg('guns.n.4'), d: msg('guns.d.4'), c: 27 }];

// ---------- 音效：啵、嘶、咚，全部用算的 ----------
const SFX = {
  ready2() { [660, 880, 1320].forEach((f, i) => A.tone(f, .1, .16, 'square', 0, i * .06)); }, press() { A.hiss(.07, .16, 900, 'lowpass', 500); A.tone(170, .09, .16, 'sine', 120); }, poke(p = 1) { A.tone(230 * p, .07, .6, 'sine', 980 * p); A.hiss(.05, .5, 2400, 'bandpass', 900); A.hiss(.16, .16, 5200, 'highpass', 0, .03); A.tone(90, .1, .4, 'sine', 50); }, boing(p = 1) { for (let i = 0; i < 4; i++) A.tone((380 + i * 40) * p, .07, .15 - i * .03, 'triangle', (620 - i * 50) * p, .06 + i * .06); },
  swish(p = 1) { if (A.gap('sw', .04)) return; A.hiss(.13, .24, 900 * p, 'bandpass', 2300 * p); A.tone(240 * p, .08, .1, 'triangle', 420 * p); }, tap() { if (A.gap('tp', .03)) return; A.hiss(.03, .35, 1300, 'lowpass'); A.tone(320, .04, .18, 'square', 180); }, flip(p = 1) { if (A.gap('fl', .02)) return; A.hiss(.035, .22, 2600 * p, 'bandpass'); A.tone(500 * p, .03, .09, 'square'); },
  blank() { A.tone(330, .16, .2, 'triangle', 300); A.tone(262, .3, .2, 'triangle', 190, .15); }, prize(p = 1) { [784, 1047, 1319].forEach((f, i) => A.tone(f * p, .13, .15, 'triangle', 0, i * .05)); }, pair() { [659, 784, 988, 1319].forEach((f, i) => A.tone(f, .16, .17, 'square', 0, i * .055)); }, set() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => A.tone(f, .2, .15, 'square', 0, i * .05)); A.hiss(.3, .12, 6000, 'highpass', 0, .2); },
  jack() { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => { A.tone(f, .24, .19, 'square', 0, i * .085); A.tone(f / 2, .24, .15, 'triangle', 0, i * .085); }); for (let i = 0; i < 10; i++) A.hiss(.07, .22, 2000 + Math.random() * 3000, 'bandpass', 0, .2 + i * .06); }, tell() { A.tone(330, .12, .14, 'triangle', 415); A.tone(311, .22, .14, 'triangle', 233, .14); }, sneak() { [196, 208, 220, 233].forEach((f, i) => A.tone(f * 2, .08, .15, 'triangle', 0, i * .09)); }, hid() { A.hiss(.1, .2, 700, 'lowpass'); A.tone(1500, .1, .06, 'sine', 2300, .05); },
  bust() { A.hiss(.3, .6, 1200, 'lowpass', 180); A.tone(100, .4, .6, 'square', 40); [784, 740, 698, 1175].forEach((f, i) => A.tone(f, i === 3 ? .5 : .1, .24, 'sawtooth', 0, .06 + i * .1)); }, no2() { A.tone(196, .3, .28, 'sawtooth', 130); A.tone(147, .3, .22, 'square', 98, .12); }, bite() { A.hiss(.04, .6, 2600); A.tone(800, .04, .3, 'square', 300); A.hiss(.04, .6, 2600, 'bandpass', 0, .12); A.tone(800, .05, .3, 'square', 260, .12); },
  squirt(p = 1) { A.hiss(.16, .34, 1500 * p, 'bandpass', 3400); A.tone(700 * p, .1, .1, 'sine', 300); }, wet() { A.hiss(.12, .4, 800, 'bandpass', 260); A.tone(300, .1, .22, 'sine', 110); }, twang() { A.tone(160, .22, .3, 'sawtooth', 320); A.tone(640, .1, .12, 'triangle', 200); }, powder() { A.hiss(.3, .34, 2600, 'lowpass', 300); }, plane() { A.tone(130, 1.3, .22, 'sawtooth', 190); A.hiss(1.2, .13, 600, 'bandpass', 1500); }, back() { A.hiss(.12, .3, 2600, 'bandpass', 700); A.tone(500, .1, .2, 'square', 760); }, spin() { A.hiss(.5, .22, 500, 'bandpass', 1900); A.tone(200, .5, .16, 'triangle', 520); }, off() { A.tone(420, .35, .22, 'sine', 50); A.tone(90, .2, .25, 'square', 45, .03); }, feet() { for (let i = 0; i < 5; i++) A.tone(900 + (i % 2) * 260, .03, .1, 'square', 0, i * .06); }, coinin() { A.tone(1760, .05, .14, 'square'); A.tone(2349, .16, .11, 'square', 0, .05); }, count() { A.tone(880, .05, .13, 'square'); }, stamp() { A.tone(120, .16, .6, 'square', 60); A.hiss(.05, .5, 900, 'lowpass'); }, paper() { A.hiss(.2, .3, 3200, 'bandpass', 1200); },
  boss0() { if (A.gap('b', .4)) return; A.talk(5, 150, .12, 'sawtooth', .1); }, boss1() { if (A.gap('b', .4)) return; A.talk(7, 380, .11, 'triangle', .065); }, boss2() { if (A.gap('b', .4)) return; A.talk(8, 230, .12, 'square', .06); }, boss3() { if (A.gap('b', .4)) return; A.talk(4, 100, .16, 'sawtooth', .16); A.tone(75, .7, .2, 'sine', 65); }, kid(p = 1) { if (A.gap('k', .2)) return; A.talk(4, 560 * p, .1, 'triangle', .075); }, cry(p = 1) { A.talk(3, 420 * p, .16, 'sawtooth', .07); },
};
// ---------- 配樂：天真又賊賊的，老闆一動手鼓就多起來（自己編的） ----------
let heat = 0;
const kazoo = (f, d, at, M) => { A.tone(f, d * .85, .13, 'square', 0, at, M, .02); A.tone(f * 2.01, d * .5, .05, 'sawtooth', 0, at, M); A.tone(f / 2, d * .6, .08, 'triangle', 0, at, M); }, xylo = (f, d, at, M) => { A.tone(f * 2, .22, .2, 'sine', 0, at, M); A.tone(f * 6, .05, .06, 'sine', 0, at, M); A.hiss(.012, .12, 3500, 'bandpass', 0, at, M); };
const sneakB = (c, i, at, M, st, bar) => {
  const [r, t, f] = chord(c); if (i % 2 === 0) A.tone([r / 2, f / 2, r / 2, t / 2][i / 2], st * .8, .32, 'triangle', 0, at, M); if (i % 4 === 2) for (const q of [r, t, f]) A.tone(q * 2, st * .4, .045, 'square', 0, at, M); if (i === 7 && bar % 2) A.hiss(.04, .16, 1200, 'bandpass', 0, at, M);
  if (heat > .3) { A.tone(i % 2 ? 150 : 105, .08, i % 2 ? .2 : .42, 'sine', 48, at, M); A.hiss(.03, .17, 2600, 'bandpass', 0, at + st * .5, M); } if (heat > .7) { A.tone(125, .06, .25, 'sine', 55, at + st * .5, M); if (i % 4 === 3) A.hiss(.07, .25, 1900, 'bandpass', 0, at, M); } if (i % 4 === 0) A.hiss(.05, .13, 400, 'lowpass', 0, at, M);
};
const TUNE = seq(`E4 . F4 . F#4 . G4 .  C5 . . G4 . . E4 .  D4 . D#4 . E4 . A4 .  G4 . . - - . . .  E4 . F4 . F#4 . G4 .  D5 . . C5 . . A4 .  F4 A4 . C5 B4 . G4 .  C5 . . C4 C4 . - -
 A4 . C5 . A4 . E4 .  G#4 . B4 . G#4 . E4 .  A4 . C5 . E5 . D5 .  C5 . B4 . A4 . . -  F4 . F4 A4 . . C5 .  E4 . E4 G4 . . C5 .  D4 . F#4 . A4 . C5 .  B4 . . G4 . . - -`);
const TCH = ['C', 'C', 'D', 'G', 'C', 'D', 'F', 'C', 'Am', 'E', 'Am', 'Am', 'F', 'C', 'D', 'G'];
const DARK = seq(`A4 . . A4 G#4 . A4 .  B4 . . G#4 E4 . . .  A4 . . A4 C5 . B4 .  A4 . . - - . . .  D5 . . D5 C#5 . D5 .  E5 . . C5 A4 . . .  F5 . E5 . D#5 . E5 .  A4 . . A4 A4 . - -`), DCH = ['Am', 'E', 'Am', 'Am', 'Dm', 'Am', 'E', 'Am'];
const SONGS = { title: { bpm: 126, b0: 126, lead: TUNE, chords: TCH, inst: kazoo, back: sneakB, swing: .24 }, play: { bpm: 112, b0: 112, lead: TUNE, chords: TCH, inst: xylo, back: sneakB, swing: .24 }, night: { bpm: 124, b0: 124, lead: TUNE, chords: TCH, inst: (f, d, at, M) => { kazoo(f, d, at, M); xylo(f, d, at, M); }, back: sneakB, swing: .16 }, hell: { bpm: 128, b0: 128, lead: DARK, chords: DCH, inst: (f, d, at, M) => { suona(f, d, at, M); }, back: sneakB, swing: .12 } };

// ---------- 圖：獎品、老闆、手、格子、小孩，全部用程式畫 ----------
const hs = n => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); }, soft = (g, x, y, w, h = w * .3, a = .25) => { el(x, y, w, h, 0, g); g.fillStyle = `rgba(60,10,20,${a})`; g.fill(); };
const starP = (g, r, r2 = r * .48, n = 5) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r2 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };
// 網點：復古印刷的味道。fn(x,y) 回傳 0..1 的濃度
function dots(g, x0, y0, x1, y1, st, col, fn) { g.fillStyle = col; g.beginPath(); let r = 0; for (let y = y0; y < y1; y += st * .5) { r++; for (let x = x0 + (r % 2) * st * .5; x < x1; x += st) { const q = fn(x, y); if (q > .06) { const R = Math.min(1, q) * st * .44; g.moveTo(x + R, y); g.arc(x, y, R, 0, TAU); } } } g.fill(); }
// ---------- 獎品，畫在 40x40 裡面 ----------
function itemArt(g, k) {
  const I = (f, w = 2.2) => ink(f, w, INK, g), L = (p, w, c = INK) => line(p, w, c, g), E = (x, y, a, b = a, r = 0) => el(x, y, a, b, r, g), R = (x, y, w, h, r = 2) => rr(x, y, w, h, r, g), P = p => poly(p, g), shine = (x, y, a, b, r = 0) => { E(x, y, a, b, r); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); };
  switch (k) {
    case 'robot': L([[0, -15], [0, -20]], 2.2); E(0, -21, 2.2); I('#ff4d5e', 1.6); R(-9, -16, 18, 13, 3); I('#8fc7d6'); R(-11, -3, 22, 15, 3); I('#ff5a4d'); for (const s of [-1, 1]) { E(s * 4, -10, 2.6); I('#ffe14d', 1.5); L([[s * 12, 0], [s * 16, 6]], 5); L([[s * 12, 0], [s * 16, 6]], 2.4, '#8fc7d6'); R(s * 6 - 4, 12, 8, 7, 1.5); I('#5b7f92'); } L([[-4, -6], [4, -6]], 1.6); R(-6, 0, 12, 7, 1.5); I('#fff3c4', 1.4); L([[-3, 3.5], [0, 1.6], [3, 5]], 1.2, '#e0263a'); break;
    case 'doll': R(-13, -19, 26, 38, 3); I('#ffe0ec', 1.8); P([[-7, -2], [7, -2], [11, 15], [-11, 15]]); I('#ff6fa3', 2); E(0, -9, 7.5, 7); I('#ffd8b4', 2); g.beginPath(); g.moveTo(-8, -7); g.quadraticCurveTo(-8, -18, 0, -17); g.quadraticCurveTo(8, -18, 8, -7); g.quadraticCurveTo(4, -13, 0, -12); g.quadraticCurveTo(-4, -13, -8, -7); I('#7a3b22', 1.6); E(-2.6, -7.5, 1); E(2.6, -7.5, 1); g.fillStyle = INK; for (const x of [-2.6, 2.6]) { E(x, -8, 1.1, 1.5); g.fill(); } L([[-1.6, -4.4], [1.6, -4.4]], 1.2, '#e0263a'); for (const s of [-1, 1]) { R(s * 9 - 2.4, -3, 4.8, 4.8, .5); I('#fff', 1.1); } break;
    case 'pog': E(0, 0, 17); I('#ffd23f', 2.4); E(0, 0, 13); I('#3fa7c9', 1.4); starP(g, 11, 5.4); I('#fff', 1.6); T(msg('itemArt'), 0, 1, 7.4, { fill: '#e0263a' }, g); break;
    case 'band': g.beginPath(); g.moveTo(-13, 3); g.bezierCurveTo(-16, -16, 8, -14, 12, -6); g.bezierCurveTo(18, 6, 4, 8, 0, 2); g.bezierCurveTo(-4, -3, -10, 14, -13, 3); g.closePath(); g.lineWidth = 5.6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 2.6; g.strokeStyle = '#ff9a3c'; g.stroke(); break;
    case 'nut': g.save(); g.rotate(.5); g.beginPath(); g.moveTo(0, -20); g.bezierCurveTo(11, -20, 11, -6, 5, -2); g.bezierCurveTo(15, 3, 13, 20, 0, 20); g.bezierCurveTo(-13, 20, -15, 3, -5, -2); g.bezierCurveTo(-11, -6, -11, -20, 0, -20); g.closePath(); I('#f0c47c', 2.6); for (const x of [-4, 1, 6]) L([[x * .6, -15], [x * .4, -5], [x, 6], [x * .7, 15]], 1.4, '#b57a3a'); for (const y of [-11, 4, 11]) L([[-6, y], [6, y + 1]], 1.3, '#b57a3a'); g.restore(); break;
    case 'candy': for (const s of [-1, 1]) { P([[s * 8, 0], [s * 18, -8], [s * 15, 0], [s * 18, 8]]); I('#7fd6b0'); } E(0, 0, 10.5); I('#2fae88', 2.4); g.beginPath(); g.arc(0, 0, 6, .4, 5); g.strokeStyle = '#d8fff0'; g.lineWidth = 2.4; g.stroke(); L([[5, -13], [7, -17]], 1.3, '#6b8a3a'); L([[9, -12], [12, -15]], 1.3, '#6b8a3a'); break;
    case 'spring': ['#ff4d5e', '#ff9a3c', '#ffe14d', '#5fcf6a', '#3fa7ff', '#a06be0'].forEach((c, i) => { const a = Math.PI + i * .5; g.save(); g.translate(Math.cos(a) * 11, 8 + Math.sin(a) * 15); g.rotate(a + 1.57); E(0, 0, 7, 3.4); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.lineWidth = 2.8; g.strokeStyle = c; g.stroke(); g.restore(); }); break;
    case 'ring': E(0, 8, 9.5, 9); g.lineWidth = 6.4; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#ffc83d'; g.stroke(); g.beginPath(); g.moveTo(-9, -8); g.bezierCurveTo(-9, -21, 9, -21, 9, -8); g.lineTo(6, -5); g.lineTo(6, 1); g.lineTo(-6, 1); g.lineTo(-6, -5); g.closePath(); I('#dff7d0'); for (const s of [-1, 1]) { E(s * 3.6, -9, 2.6, 3); g.fillStyle = '#e0263a'; g.fill(); } for (const x of [-3, 0, 3]) L([[x, -3], [x, .4]], 1.2); break;
    case 'roach': for (const s of [-1, 1]) for (let i = 0; i < 3; i++) L([[s * 6, -4 + i * 6], [s * 14, -8 + i * 8], [s * 16, -4 + i * 9]], 1.7); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 2, -14); g.quadraticCurveTo(s * 6, -24, s * 13, -20); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); } E(0, 2, 8.6, 14); I('#a8542a', 2.4); L([[0, -5], [0, 15]], 1.4, '#6b2f14'); E(0, -11, 6.4, 5); I('#c9743a', 2); shine(-3.6, 0, 1.6, 5, .1); R(-6, 15, 12, 5, 1); I('#fff', 1); T(msg('itemArt.2'), 0, 17.7, 4.4, { fill: '#e0263a' }, g); break;
    case 'car': g.beginPath(); g.moveTo(-18, 6); g.lineTo(-17, -2); g.lineTo(-10, -4); g.quadraticCurveTo(-7, -13, 1, -13); g.quadraticCurveTo(8, -13, 11, -4); g.quadraticCurveTo(18, -3, 18, 6); g.closePath(); I('#ff4d5e', 2.4); P([[-6, -4], [-3, -9.6], [1, -9.6], [1, -4]]); I('#cdeefc', 1.4); P([[3.4, -4], [3.4, -9.6], [6, -9], [8, -4]]); I('#cdeefc', 1.4); E(-9, 7, 5); I('#3a2a2a', 1.8); E(-9, 7, 1.8); I('#ddd', 0); g.save(); g.translate(13, 12); g.rotate(.5); E(0, 0, 5, 4.2); I('#3a2a2a', 1.8); E(0, 0, 1.8); I('#ddd', 0); g.restore(); break;
    case 'cracker': for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { g.save(); g.translate(s * 6, -8 + i * 9); g.rotate(s * .5); R(-3.4, -5.4, 6.8, 11, 1.8); I('#e8283c', 1.8); g.fillStyle = '#ffd23f'; g.fillRect(-3.4, -3.6, 6.8, 1.8); g.restore(); } L([[0, -18], [0, 16]], 1.6, '#b57a2a'); L([[0, -18], [5, -21]], 1.6, '#b57a2a'); break;
    case 'note': g.save(); g.rotate(-.12); P([[-13, -15], [10, -15], [14, -10], [14, 15], [-13, 15]]); I('#fffbe6'); P([[10, -15], [10, -10], [14, -10]]); I('#e8dcb0', 1.4); for (let i = 0; i < 4; i++) L([[-9, -8 + i * 5], [i === 3 ? 1 : 9, -8 + i * 5]], 1.5, i === 1 ? '#e0263a' : '#7a93b8'); g.restore(); break;
    case 'marble': E(0, 0, 13); I('#bfeaf5', 2.4); g.beginPath(); g.moveTo(-9, 6); g.bezierCurveTo(-4, -12, 3, 10, 9, -6); g.lineWidth = 5; g.strokeStyle = '#ff5a8a'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#ffe14d'; g.stroke(); shine(-5, -6, 3, 2, -.6); break;
    case 'copter': L([[0, -10], [0, 18]], 5); L([[0, -10], [0, 18]], 2.4, '#e2b06a'); g.save(); g.translate(0, -11); g.rotate(-.18); g.beginPath(); g.moveTo(0, -1); g.quadraticCurveTo(-10, -8, -19, -2); g.quadraticCurveTo(-10, 3, 0, 2); g.quadraticCurveTo(10, 7, 19, 1); g.quadraticCurveTo(10, -4, 0, -1); g.closePath(); I('#8fd16a'); E(0, 0, 2.6); I('#ff4d5e', 1.5); g.restore(); break;
    case 'whistle': E(-5, 4, 10); I('#ffb52e', 2.4); g.beginPath(); g.moveTo(-5, -6); g.lineTo(17, -6); g.lineTo(17, 2); g.lineTo(4, 2); I('#ffb52e', 2.4); E(-5, 4, 4); I('#7a4a14', 1.6); L([[6, -6], [6, -2]], 2.4); L([[-13, 10], [-18, 16]], 2, '#3fa7c9'); for (const [a, b] of [[8, -12], [14, -13]]) L([[a, b], [a + 2, b - 5]], 1.7, '#e0263a'); break;
    case 'top': g.save(); g.rotate(.2); L([[0, -18], [0, -8]], 4); P([[-14, -7], [14, -7], [3, 14], [-3, 14]]); I('#ff7a3c', 2.4); P([[-14, -7], [14, -7], [11, -1], [-11, -1]]); I('#ffe14d', 1.6); L([[0, 14], [0, 20]], 3); E(0, -7, 14, 3.4); I('#3fa7c9', 2); g.restore(); break;
    case 'balloon': g.beginPath(); g.moveTo(-10, -9); g.lineTo(-5, -14); g.lineTo(-2, -9); g.lineTo(3, -16); g.lineTo(6, -8); g.lineTo(12, -9); g.quadraticCurveTo(12, 5, 2, 7); g.quadraticCurveTo(-11, 5, -10, -9); g.closePath(); I('#ff6fa3', 2.4); P([[-2, 11], [2, 6.4], [6, 11]]); I('#ff6fa3', 1.6); g.beginPath(); g.moveTo(2, 11); g.quadraticCurveTo(-6, 15, 2, 20); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke(); break;
    case 'sticker': g.save(); g.rotate(-.1); R(-15, -15, 30, 30, 3); I('#c9b8ff'); g.translate(-5, -5); starP(g, 7); I('#ffe14d', 1.5); g.translate(12, 1); E(0, 0, 4.6); I('#ff6fa3', 1.5); g.translate(-9, 11); E(0, 0, 4.6); I('#7fe0c0', 1.5); g.translate(10, 0); starP(g, 5); I('#fff', 1.4); g.restore(); break;
    case 'yoyo': L([[2, -20], [2, -4]], 1.8); E(2, -21, 2.6); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke(); E(2, 6, 12.6); I('#3fc08a', 2.4); E(2, 6, 7); I('#ffe14d', 1.8); T(msg('itemArt.3'), 2, 6.6, 8, { fill: '#e0263a' }, g); break;
    case 'watch': R(-5, -20, 10, 40, 3); I('#ff6fa3', 2.2); E(0, 0, 11); I('#fff', 2.4); L([[0, 0], [0, -6]], 1.8); L([[0, 0], [4, 2]], 1.8, '#e0263a'); for (let i = 0; i < 4; i++) { E(Math.cos(i * 1.571) * 8, Math.sin(i * 1.571) * 8, 1); g.fillStyle = INK; g.fill(); } break;
    case 'soap': R(-8, -4, 16, 22, 4); I('#5fc7f0', 2.4); R(-5, -11, 10, 7, 2); I('#ff6fa3', 2); R(-6, 3, 12, 8, 1); I('#fff', 1.3); T(msg('itemArt.4'), 0, 7.4, 6.6, { fill: '#1f7aa0' }, g); for (const [x, y, r] of [[8, -15, 4.4], [-9, -16, 3.2], [15, -6, 2.8]]) { E(x, y, r); I('rgba(220,245,255,.8)', 1.4); } break;
    case 'sock': g.beginPath(); g.moveTo(-6, -18); g.lineTo(6, -18); g.lineTo(6, 2); g.quadraticCurveTo(16, 4, 16, 11); g.quadraticCurveTo(14, 18, 2, 16); g.quadraticCurveTo(-7, 14, -6, 2); g.closePath(); I('#fffdf4', 2.4); g.fillStyle = '#3fa7c9'; g.fillRect(-5, -15, 10, 2.6); g.fillStyle = '#ff5a4d'; g.fillRect(-5, -10.6, 10, 2.6); E(11, 10, 3); I('#f2c39a', 1.6); break;
    case 'button': E(0, 0, 13); I('#7fc7e8', 2.4); E(0, 0, 9); g.lineWidth = 1.4; g.strokeStyle = 'rgba(42,23,18,.4)'; g.stroke(); for (const [x, y] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) { E(x, y, 1.9); g.fillStyle = INK; g.fill(); } L([[3.4, 3.4], [14, 14], [12, 19]], 1.6, '#fff'); break;
    case 'plane': P([[-18, 2], [18, -13], [2, 12]]); I('#fff', 2.2); P([[-18, 2], [18, -13], [-6, 6]]); I('#e6f0f5', 1.8); P([[-6, 6], [18, -13], [-3, 14]]); I('#c6d8e2', 1.8); T(msg('itemArt.5'), 5, 2, 7, { fill: '#e0263a' }, g); break;
    case 'duck': g.beginPath(); g.moveTo(-17, -1); g.quadraticCurveTo(-12, 4, -5, 0); g.quadraticCurveTo(-3, -5, -1, -5); g.bezierCurveTo(-5, -18, 13, -19, 11, -6); g.quadraticCurveTo(17, 2, 13, 9); g.quadraticCurveTo(7, 16, -6, 14); g.quadraticCurveTo(-17, 12, -17, -1); g.closePath(); I('#ffd92e', 2.4); P([[10, -11], [19, -8], [10, -5]]); I('#ff8f3a', 1.8); E(5.6, -11, 1.7, 2.1); g.fillStyle = INK; g.fill(); L([[3, -14.6], [8, -13.6]], 1.6); g.beginPath(); g.arc(-3, 5, 5.4, .1, 2.8); g.lineWidth = 1.7; g.stroke(); break;
    case 'again': g.save(); g.rotate(-.08); R(-18, -13, 36, 26, 3); I('#fff3c4'); T(msg('itemArt.6'), 0, -5, 10, { fill: '#e0263a' }, g); T(msg('itemArt.7'), 0, 6, 10, { fill: '#e0263a' }, g); g.restore(); break;
    case 'oar': g.save(); g.rotate(.62); L([[0, -20], [0, 4]], 6.4); L([[0, -20], [0, 4]], 3, '#d9a05a'); g.beginPath(); g.moveTo(-3, 2); g.quadraticCurveTo(-8, 8, -6, 18); g.quadraticCurveTo(0, 23, 6, 18); g.quadraticCurveTo(8, 8, 3, 2); g.closePath(); I('#c9843a', 2.2); L([[0, 7], [0, 17]], 1.5, '#8a5420'); g.restore(); R(-19, -19, 19, 13, 2); I('#ffd23f', 1.5); T(msg('itemArt.8'), -9.5, -12, 7.6, { fill: '#c8202f' }, g); break;
    case 'teeth': g.beginPath(); g.moveTo(-15, -2); g.bezierCurveTo(-14, -17, 14, -17, 15, -2); g.closePath(); I('#ff7f95', 2.2); g.beginPath(); g.moveTo(-15, 4); g.bezierCurveTo(-13, 17, 13, 17, 15, 4); g.closePath(); I('#ff7f95', 2.2); for (let i = 0; i < 6; i++) { R(-12 + i * 4, -7, 4, 6.4, 1.2); I(i === 4 ? '#ffd23f' : '#fff', 1.2); R(-12 + i * 4, 3, 4, 5.4, 1.2); I('#fff', 1.2); } break;
    // 大獎
    case 'bigdoll': R(-20, -17, 40, 34, 9); I('#ff9ec0', 2.6); for (const s of [-1, 1]) { E(s * 15, -17, 6); I('#ff7fae', 2.2); L([[s * 9 - 4, -4], [s * 9 + 4, -4]], 2.4); E(s * 13, 3, 3.6, 2); g.fillStyle = '#ff5a7a'; g.fill(); } E(0, 2, 4, 3); I('#fff', 1.6); L([[0, 5], [0, 8]], 1.6); g.beginPath(); g.moveTo(3, 8); g.quadraticCurveTo(14, 9, 13, 16); g.quadraticCurveTo(6, 17, 3, 8); I('#cfeeff', 1.4); T(msg('itemArt.9'), 19, -24, 8, { fill: '#fff', st: INK, lw: 2 }, g); break;
    case 'rc': R(-17, -4, 34, 20, 5); I('#3a4a6a', 2.4); L([[9, -4], [14, -21]], 3); E(14, -21, 2.4); I('#ff4d5e', 1.4); for (const s of [-1, 1]) { E(s * 9, 5, 5); I('#c9d4da', 1.8); L([[s * 9, 5], [s * 9 + s * 2, 0]], 3.6, '#e0263a'); } R(-3, 0, 6, 4, 1); I('#ffe14d', 1.2); E(0, 10, 1.8); I('#5fcf6a', 1); break;
    case 'bike': g.beginPath(); g.moveTo(-16, 6); g.bezierCurveTo(-16, -16, 16, -16, 16, 6); g.closePath(); I('#dfe7ea', 2.6); R(-19, 5, 38, 7, 3); I('#8fa3ad', 2.2); R(-4, 12, 8, 7, 1.5); I('#3a2a2a', 1.8); shine(-7, -4, 3, 6, .5); L([[13, 3], [22, -3]], 5); L([[13, 3], [22, -3]], 2.4, '#ff5a4d'); for (const [x, y, a, b] of [[-13, -13, -17, -18], [0, -15, 0, -21], [13, -13, 17, -18]]) L([[x, y], [a, b]], 2, '#e0263a'); break;
    case 'box': P([[-18, -6], [0, -14], [18, -6], [0, 2]]); I('#7a4a20', 2); P([[-18, -6], [0, 2], [0, 20], [-18, 11]]); I('#d99a52', 2.4); P([[18, -6], [0, 2], [0, 20], [18, 11]]); I('#c07f3a', 2.4); R(-6, -16, 12, 11, 1); I('#e8b06a', 1.8); T(msg('itemArt.10'), 0, -10, 9, { fill: '#e0263a' }, g); T(msg('itemArt.11'), -9, 7, 7, { fill: '#7a2a14' }, g); break;
    case 'tv': R(-19, -12, 38, 29, 3); I('#c98f4a', 2.6); L([[-6, -12], [-13, -22]], 2); L([[-2, -12], [6, -22]], 2); R(-15, -8, 24, 20, 2); I('#8fe0f0', 2); T(msg('itemArt.12'), -3, 2.4, 13, { fill: '#e0263a', st: '#fff', lw: 3 }, g); for (const y of [-4, 3]) { E(14, y, 2.4); I('#fff3c4', 1.4); } L([[11, 9], [17, 9]], 1.4); L([[11, 12], [17, 12]], 1.4); break;
    case 'gold': g.beginPath(); g.arc(0, -10, 15, .35, Math.PI - .35); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3.4; g.strokeStyle = '#ffc83d'; g.stroke(); E(0, 10, 11); I('#ffc83d', 2.4); T(msg('itemArt.13'), 0, 10.6, 11, { fill: '#a85a14' }, g); g.beginPath(); g.moveTo(-9, 15); g.quadraticCurveTo(-7, 24, -4, 19); g.quadraticCurveTo(0, 28, 4, 19); g.quadraticCurveTo(8, 22, 9, 14); g.quadraticCurveTo(0, 20, -9, 15); I('#7a4020', 1.6); break;
    case 'rocket': g.save(); g.rotate(.3); P([[-8, 8], [-16, 18], [-7, 15]]); I('#ff5a4d', 2); P([[8, 8], [16, 18], [7, 15]]); I('#ff5a4d', 2); R(-8, -10, 16, 26, 2); I('#a9bcc4', 2.4); P([[-9, -10], [0, -23], [9, -10]]); I('#ff5a4d', 2.2); E(0, -2, 4); I('#8fe0f0', 1.8); P([[-9, 6], [9, 3], [9, 7], [-9, 10]]); I('#c9a14a', 1.3); P([[-5, 17], [0, 26], [5, 17]]); I('#ffd23f', 1.8); g.restore(); break;
    case 'abacus': R(-20, -14, 40, 28, 2); I('#8a4a20', 2.6); R(-16, -10, 32, 20, 1); I('#fff3d0', 1.6); for (let i = 0; i < 5; i++) { const x = -12 + i * 6; L([[x, -10], [x, 10]], 1.1, '#8a4a20'); for (const y of [-6, 2, 6]) if (hs(i * 3 + y) > .22) { E(x, y, 2.7, 1.9); I('#e0263a', 1); } } L([[-16, -2.4], [16, -2.4]], 2, '#8a4a20'); break;
  }
}
const itImg = k => bake('it-' + k, 54, 54, g => itemArt(g, k), 4), icon = (k, x, y, s = 1, a = 0) => stamp(itImg(k), x, y, a, s);
// 格子裡看到的大獎：金色票券
function ticket(g, r = 1, s = msg('ticket')) { g.save(); g.scale(r, r); g.rotate(-.06); rr(-21, -14, 42, 28, 4, g); ink('#ffd21f', 2.6, INK, g); for (const x of [-21, 21]) { el(x, 0, 4, 4, 0, g); ink('#fff3d0', 2, INK, g); } rr(-16, -10.6, 32, 21.2, 2, g); g.setLineDash([2.4, 2]); g.strokeStyle = '#c8202f'; g.lineWidth = 1.2; g.stroke(); g.setLineDash([]); T(s, 0, 1, 14.5, { fill: '#d81e34' }, g); g.restore(); }

// ---------- 手和手臂 ----------
// 手：(0,0) 是手掌，手指朝下（+y）。pose：open 張開 grab 捏著 fist 握拳 point 指
function hand(g, pose, sk, o = {}) {
  const lw = 2.8, F = (x, y, w, h, r) => { g.save(); g.translate(x, y); g.rotate(r || 0); rr(-w / 2, 0, w, h, w / 2, g); ink(sk, lw, INK, g); g.restore(); };
  if (pose === 'grab') { F(-9, 0, 9, 17, .28); F(-3, 3, 9, 18, .12); F(4, 3, 9, 17, -.12); el(0, 0, 14, 11, 0, g); ink(sk, lw, INK, g); F(12, -4, 9, 17, -.12); }
  else if (pose === 'fist') { if (o.gold) { g.save(); g.translate(1, 21); g.rotate(.18); ticket(g, .92); g.restore(); } el(0, 0, 14.5, 12.5, 0, g); ink(sk, lw, INK, g); for (let i = 0; i < 4; i++) { rr(-13 + i * 6.6, 1, 6.8, 11, 3.2, g); ink(sk, 2.2, INK, g); } }
  else if (pose === 'point') { F(-1, 4, 9, 22, 0); el(0, 0, 13, 11.5, 0, g); ink(sk, lw, INK, g); F(9, -4, 8.5, 14, .3); for (let i = 0; i < 2; i++) line([[-9 + i * 14, 3], [-8 + i * 14, 9]], 2, 'rgba(90,40,20,.5)', g); }
  else { F(-10.4, 0, 8, 14, .2); F(-3.6, 3, 8, 15, .05); F(3.4, 3, 8, 15, -.05); F(10, 0, 8, 13, -.2); el(0, 0, 14, 10.5, 0, g); ink(sk, lw, INK, g); g.fillStyle = sk; g.fillRect(-10, 0, 20, 6); }
  if (o.ring) { rr(-14, -12, 28, 6, 3, g); ink('#4fc78a', 2.2, INK, g); }
}
function arm(g, sx, sy, hx, hy, o = {}) {
  const d = Math.hypot(hx - sx, hy - sy), b = o.bend || 1, cx = (sx + hx) / 2 + b * Math.max(12, 46 - d * .12), cy = (sy + hy) / 2 - 8 - Math.max(0, 20 - d * .1), w = o.w || 15, path = (a, z) => { g.beginPath(); for (let i = 0; i <= 14; i++) { const t = lerp(a, z, i / 14), u = 1 - t; g.lineTo(u * u * sx + 2 * u * t * cx + t * t * hx, u * u * sy + 2 * u * t * cy + t * t * hy); } }; g.lineCap = 'round'; g.lineJoin = 'round';
  path(0, 1); g.strokeStyle = INK; g.lineWidth = w + 5.4; g.stroke(); g.strokeStyle = o.skin; g.lineWidth = w; g.stroke(); const q = o.slv || 0; if (q) { g.lineCap = 'butt'; path(0, q + .012); g.strokeStyle = INK; g.lineWidth = w + 11; g.stroke(); path(0, q); g.strokeStyle = o.sc; g.lineWidth = w + 5.6; g.stroke(); }
  g.save(); g.translate(hx, hy); g.scale(o.hs || 1, o.hs || 1); g.rotate(clamp(Math.atan2(hy - cy, hx - cx) - Math.PI / 2, -.7, .7) * (o.straight ? .2 : 1)); hand(g, o.pose || 'open', o.skin, o); g.restore();
}
// ---------- 老闆：原點是頭的中心。wig 0..1 掀開；hid 藏了大獎；wet 濕掉 ----------
const BOSS = [
  { skin: '#efbf90', slv: .3, sc: '#1f9a94', sh: [-40, 40, 52], tell: [7, 9], hide: [0, -40] }, { skin: '#f6cfae', slv: .46, sc: '#c23a86', sh: [-38, 38, 52], tell: [9, 24], hide: [10, -50] }, { skin: '#d9a070', slv: .24, sc: '#2b2b3a', sh: [-42, 42, 54], tell: [26, 20], hide: [2, 66] }, { skin: '#f2cda6', slv: .55, sc: '#f0a81e', sh: [-42, 42, 54], tell: [8, 58], hide: [8, 62] },
];
function bossArt(g, b, o = {}) {
  const t = o.t || 0, S = 2.35, I = (f, w = 3) => ink(f, w, INK, g), wig = o.wig || 0, H = { ...o, t, skin: BOSS[b].skin, hair: 'none' }, bob = Math.sin(t * 2.4) * 1.4; g.save(); g.translate(0, bob);
  // 身體
  const body = (c, w = 50) => { g.beginPath(); g.moveTo(-w + 8, 44); g.quadraticCurveTo(0, 32, w - 8, 44); g.quadraticCurveTo(w + 2, 60, w, 130); g.lineTo(-w, 130); g.quadraticCurveTo(-w - 2, 60, -w + 8, 44); g.closePath(); I(c); };
  if (b === 3) { // 頭後面一圈戳戳樂光環
    for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + t * .25; g.save(); g.translate(Math.cos(a) * 62, -8 + Math.sin(a) * 62); g.rotate(a + 1.57); rr(-11, -11, 22, 22, 4, g); I(i % 3 ? '#e8283c' : '#ffd21f', 2.4); el(0, 0, 5.4, 5.4, 0, g); ink(i % 3 ? '#ff8fa3' : '#fff6cf', 0, INK, g); g.restore(); } }
  if (b === 1) { for (let i = 0; i < 11; i++) { const a = Math.PI * (.86 + i * 1.28 / 10); el(Math.cos(a) * 40, Math.sin(a) * 38 - 8, 17, 16, 0, g); I('#8a3f8f'); } if (o.hid) { g.save(); g.translate(14, -52 - wig * 14); g.rotate(.3); ticket(g, .72); g.restore(); } }
  g.save(); rr(-11, 24, 24, 24, 6, g); I(BOSS[b].skin); g.restore();
  if (b === 0) { body('#1f9a94'); g.save(); g.beginPath(); g.moveTo(-16, 42); g.quadraticCurveTo(2, 34, 20, 42); g.lineTo(24, 130); g.lineTo(-22, 130); g.closePath(); I('#fbfbf6', 2.6); el(2, 40, 13, 10, 0, g); I(BOSS[b].skin, 2.4); g.restore(); for (const [x, y] of [[-36, 62], [-30, 92], [38, 66], [34, 96], [-44, 104], [44, 110]]) { el(x, y, 4.4, 4.4, 0, g); g.fillStyle = '#ffd21f'; g.fill(); } rr(28, 72, 15, 17, 2, g); I('#17807b', 2); }
  if (b === 1) { body('#c23a86', 48); for (const [x, y] of [[-34, 58], [-38, 86], [36, 60], [40, 90], [-20, 50], [26, 48]]) for (let i = 0; i < 5; i++) { el(x + Math.cos(i * 1.257) * 4, y + Math.sin(i * 1.257) * 4, 3.2, 3.2, 0, g); g.fillStyle = i % 2 ? '#ffe08a' : '#fff'; g.fill(); } rr(-26, 60, 54, 80, 6, g); I('#ffd21f', 2.6); for (const s of [-1, 1]) line([[s * 20, 62], [s * 15, 42]], 6, INK, g), line([[s * 20, 62], [s * 15, 42]], 2.8, '#ffd21f', g); T(msg('bossArt'), 1, 82, 15, { fill: '#c8202f' }, g); }
  if (b === 2) { body('#ff7a2f', 52); poly([[-22, 40], [2, 62], [26, 40]], g); I('#2b2b3a', 2.4); g.beginPath(); g.moveTo(-34, 60); g.lineTo(36, 60); g.lineTo(40, 134); g.lineTo(-38, 134); g.closePath(); I('#2b2b3a'); for (const s of [-1, 1]) line([[s * 30, 62], [s * 22, 40]], 6, '#2b2b3a', g); const j = o.shy ? 3 : Math.sin(t * 1.7) > .3 ? 0 : 3, bul = Math.sin(t * 5) * (o.apron ? 3 : .8); el(2, 84 + bul, 24, 21, 0, g); I('#3c3c50', 2.4); rr(-14, 68 + bul, 32, 15, 7, g); I('#120d16', 2.2); for (const s of [-1, 1]) { el(2 + s * 6.4, 75 + bul + j, 4.4, 4.8 - j, 0, g); g.fillStyle = '#fff'; g.fill(); el(3 + s * 6.4, 75.4 + bul + j, 2, 2.2, 0, g); g.fillStyle = INK; g.fill(); } if (o.hid) { g.save(); g.translate(24, 74 + bul); g.rotate(-.5); ticket(g, .6); g.restore(); } T(msg('bossArt.2'), 1, 112, 13, { fill: '#ffd21f' }, g); }
  if (b === 3) { body('#f0a81e', 54); for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-40 + i * 18 + (r % 2) * 9, 74 + r * 15, 8, Math.PI, 0); g.strokeStyle = 'rgba(200,32,47,.55)'; g.lineWidth = 2; g.stroke(); } line([[-26, 44], [2, 74], [30, 44]], 12, INK, g); line([[-26, 44], [2, 74], [30, 44]], 7, '#c8202f', g); }
  // 頭
  g.save(); if (o.tilt) g.rotate(o.tilt); g.scale(S, S); headArt(g, { ...H, ...[{ old: 1, brow: 2.6, stache: 1, hc: '#7d746c' }, { lip: 1, ear: 1, brow: 1.4 }, { brow: 3, hc: '#2d1c1a' }, { old: 1, brow: .1 }][b] }); g.restore(); g.save(); if (o.tilt) g.rotate(o.tilt);
  if (b === 0) { g.save(); g.translate(-30, -20 - wig * 30); g.rotate(-wig * .55 + Math.sin(t * 3) * .02); g.translate(30, 20); if (o.hid || o.gold) { g.save(); g.translate(20, -34 + wig * 14); g.rotate(.4); ticket(g, .72); g.restore(); } g.beginPath(); g.moveTo(-40, -8); g.bezierCurveTo(-54, -58, 40, -70, 43, -12); g.quadraticCurveTo(34, -22, 24, -20); g.lineTo(18, -26); g.lineTo(8, -17); g.lineTo(0, -25); g.lineTo(-10, -15); g.lineTo(-20, -23); g.quadraticCurveTo(-34, -20, -40, -8); g.closePath(); I('#241a2a', 3.2); g.beginPath(); g.moveTo(-26, -38); g.quadraticCurveTo(-6, -52, 18, -44); g.strokeStyle = '#6a5a8a'; g.lineWidth = 4; g.stroke(); line([[30, -40], [40, -50]], 2.6, INK, g); line([[24, -46], [30, -56]], 2.6, INK, g); g.restore(); if (wig > .3) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-14 + i * 9, -36); g.quadraticCurveTo(-16 + i * 11, -48, -8 + i * 11, -50); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); } }
  if (b === 1) { g.save(); g.translate(0, -wig * 14); for (let i = 0; i < 6; i++) { el(-27 + i * 11, -32 - Math.sin(i / 5 * Math.PI) * 9, 13, 12, 0, g); I('#8a3f8f', 2.6); } for (const [x, y, r] of [[-26, -42, -.5], [0, -51, 0], [27, -40, .5]]) { g.save(); g.translate(x, y); g.rotate(r); rr(-12, -7, 24, 14, 5, g); I('#ff8fb8', 2.6); for (const q of [-6, 0, 6]) line([[q, -5], [q, 5]], 1.6, '#c94a78', g); g.restore(); } g.restore(); el(-37, 16, 5, 5, 0, g); I('#ffd21f', 2); for (const x of [-3.5, 20.7]) { el(x + (o.look || 0) * 5, 0, 12.6, 11, 0, g); g.fillStyle = 'rgba(255,220,240,.25)'; g.fill(); g.strokeStyle = '#e0263a'; g.lineWidth = 3.6; g.stroke(); } }
  if (b === 2) { g.beginPath(); g.moveTo(-38, -10); g.bezierCurveTo(-42, -56, 40, -58, 38, -12); g.quadraticCurveTo(0, -24, -38, -10); g.closePath(); I('#e8283c', 3); g.beginPath(); g.moveTo(6, -20); g.quadraticCurveTo(40, -30, 62, -12); g.quadraticCurveTo(36, -8, 6, -12); g.closePath(); I('#c01c30', 3); T(msg('bossArt.3'), -3, -36.5, 11.5, { fill: '#ffd21f' }, g); for (const s of [0, 1]) { rr(-22 + s * 24, -29, 20, 11, 5, g); I('#1a1420', 2.2); } g.beginPath(); g.moveTo(-38, 2); g.quadraticCurveTo(-32, 34, -6, 32); g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke(); el(-4, 31, 6, 5, .2, g); I('#3a3a4a', 2.2); el(-38, 2, 7, 10, 0, g); I('#3a3a4a', 2.6); line([[4, 33], [16, 33]], 2.4, INK, g); }
  if (b === 3) { g.beginPath(); g.moveTo(-33, 8); g.bezierCurveTo(-36, 40, -26 + wig * 8, 84, 4 + Math.sin(t * 2) * 4 + wig * 26, 92 - wig * 18); g.bezierCurveTo(30 + wig * 14, 80, 40, 40, 36, 8); g.quadraticCurveTo(24, 24, 20, 14); g.quadraticCurveTo(10, 10, 0, 14); g.quadraticCurveTo(-16, 24, -33, 8); g.closePath(); I('#fffaf0'); for (const x of [-16, 0, 16]) { g.beginPath(); g.moveTo(x, 34); g.quadraticCurveTo(x * .8 + 4, 56, x * .4 + 3, 76); g.strokeStyle = '#d8cdb8'; g.lineWidth = 2.6; g.stroke(); } if (o.talk || H.mood === 'shout' || H.mood === 'shock') { el(9, 22, 9, 4 + Math.abs(Math.sin(t * 16)) * 7, 0, g); I('#8b1d1d', 2.4); } if (o.hid) { g.save(); g.translate(12, 60); g.rotate(-.3); ticket(g, .62); g.restore(); } for (const s of [-1, 1]) { g.beginPath(); g.moveTo(9 + s * 4, -14); g.quadraticCurveTo(9 + s * 24, -26, 9 + s * 36, 6 + Math.sin(t * 3 + s) * 3); g.quadraticCurveTo(9 + s * 24, -10, 9 + s * 4, -8); g.closePath(); I('#fffaf0', 2.4); } g.beginPath(); g.moveTo(-38, -14); g.lineTo(-44, -36); g.lineTo(-22, -34); g.lineTo(2, -62); g.lineTo(26, -34); g.lineTo(46, -36); g.lineTo(39, -14); g.quadraticCurveTo(0, -28, -38, -14); g.closePath(); I('#ffd21f'); el(2, -38, 11, 11, 0, g); I('#e8283c', 2.4); T(msg('bossArt.4'), 2, -37.6, 13, { fill: '#fff' }, g); }
  if (o.sweat) for (let i = 0; i < 4; i++) { const q = (t * 1.1 + i * .27) % 1, x = [-30, 34, -40, 42][i], y = -16 + q * 44; g.save(); g.translate(x, y); g.globalAlpha = 1 - q * .6; g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(7, 2, 0, 6); g.quadraticCurveTo(-7, 2, 0, -9); I('#9fe0fa', 2); g.restore(); }
  if (o.wet) { g.globalAlpha = Math.min(1, o.wet); for (let i = 0; i < 9; i++) { const x = -36 + i * 9, y = -20 + hs(i) * 46 + ((t * 40 + hs(i + 3) * 30) % 20); el(x, y, 3, 5, 0, g); I(o.wc || '#9fe0fa', 1.6); } g.globalAlpha = 1; } g.restore(); g.restore();
}
// ---------- 弟弟妹妹：只露上半身，原點在頭中心。lolly=被老闆的糖收買 ----------
function kidArt(g, w, o = {}) {
  g.save(); g.scale(1.42, 1.42); const y = o.y || 0; g.translate(0, y); const c = w ? '#ff8fb8' : '#4fb7e8'; g.beginPath(); g.moveTo(-13, 14); g.quadraticCurveTo(0, 9, 13, 14); g.lineTo(17, 46); g.lineTo(-17, 46); g.closePath(); ink('#fff', 2.4, INK, g); poly([[-6, 12], [2, 22], [10, 12]], g); ink(c, 2, INK, g); rr(6, 24, 7, 8, 1, g); ink(c, 1.4, INK, g); for (const s of [-1, 1]) { line([[s * 13, 16], [s * 11, 44]], 5.4, INK, g); line([[s * 13, 16], [s * 11, 44]], 3, w ? '#c8202f' : '#2b4a8a', g); }
  if (w) for (const s of [-1, 1]) { g.save(); g.translate(s * 17, 2 + Math.sin((o.t || 0) * 5 + s) * .8); g.rotate(s * -.35); el(0, 6, 5, 10, 0, g); ink('#3a221c', 2.2, INK, g); el(0, -3, 3.4, 3, 0, g); ink('#ff4d6d', 1.8, INK, g); g.restore(); }
  headArt(g, { skin: w ? '#f8d3b0' : '#eebd8e', hair: w ? 'short' : 'cap', hc: '#3a221c', capc: '#ffd21f', capc2: '#ffb520', lash: w, blush: 1, ...o }); if (o.lolly) { line([[6, 9], [14, 13]], 3, INK, g); line([[6, 9], [14, 13]], 1.4, '#fff', g); el(17, 14, 6.6, 6.6, 0, g); ink('#ff4d8d', 2.2, INK, g); g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * .7 + (o.t || 0) * 2, r = i * .36; g.lineTo(17 + Math.cos(a) * r, 14 + Math.sin(a) * r); } g.strokeStyle = '#fff'; g.lineWidth = 1.7; g.stroke(); el(1, 6, 0, 0, 0, g); } g.restore();
}
// ---------- 格子 ----------
const PAL = [
  { box: '#ffd21f', edge: '#e8283c', cov: '#e8344f', cov2: '#ff8fa3', cin: '#fff3d0', ink2: '#c8202f', tray: '#b5162c', head: '#e8283c' }, { box: '#ff9ec4', edge: '#7a3aa0', cov: '#8a46b8', cov2: '#c99be8', cin: '#fff0f8', ink2: '#7a2a9a', tray: '#4f1f74', head: '#7a3aa0' },
  { box: '#25c0c9', edge: '#ff3f86', cov: '#ff3f86', cov2: '#ffa3c6', cin: '#fff6d8', ink2: '#d81e6a', tray: '#6a1048', head: '#1c2357' }, { box: '#ffcf3a', edge: '#7a1420', cov: '#b81a26', cov2: '#ffb52e', cin: '#fff3c4', ink2: '#a81420', tray: '#4a0c14', head: '#7a1420' },
];
function covArt(g, w, h, p) { const P = PAL[p], r = Math.min(9, h * .16), R = Math.min(w, h) * .33; rr(-w / 2, -h / 2, w, h, r, g); ink(P.cov, 2.8, INK, g); g.save(); rr(-w / 2 + 1.4, -h / 2 + 1.4, w - 2.8, h - 2.8, r - 1, g); g.clip(); dots(g, -w / 2, -h / 2, w / 2, h / 2, 7, P.cov2, (x, y) => (y / h + .5) * .55 + (x / w) * .2 - .12); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-w / 2, -h / 2, w, 4); g.restore(); rr(-w / 2 + 4.5, -h / 2 + 4.5, w - 9, h - 9, r - 3, g); g.strokeStyle = P.cin; g.lineWidth = 1.5; g.stroke(); el(0, 0, R, R, 0, g); g.fillStyle = P.cin; g.fill(); g.setLineDash([3, 2.6]); g.strokeStyle = P.ink2; g.lineWidth = 1.7; el(0, 0, R - 2.6, R - 2.6, 0, g); g.stroke(); g.setLineDash([]); T(msg('covArt'), 0, R * .05, R * 1.12, { fill: P.ink2, max: R * 1.7 }, g); }
function backArt(g, w, h, p) { const P = PAL[p], r = Math.min(9, h * .16); rr(-w / 2, -h / 2, w, h, r, g); ink(P.cin, 2.8, INK, g); rr(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, r - 3, g); g.strokeStyle = 'rgba(200,32,47,.28)'; g.lineWidth = 1.4; g.stroke(); }
// 破掉的紙洞
function holeArt(g, w, h, p) { const P = PAL[p], r = Math.min(9, h * .16), n = 11, rx = w * .4, ry = h * .4; rr(-w / 2, -h / 2, w, h, r, g); ink(P.cov, 2.8, INK, g); g.save(); rr(-w / 2, -h / 2, w, h, r, g); g.clip(); for (let i = 0; i < n; i++) { const a = i * TAU / n, q = .36, s = 1.1 + hs(i + 3) * .22; poly([[Math.cos(a - q) * rx * .92, Math.sin(a - q) * ry * .92], [Math.cos(a) * rx * s * 1.12, Math.sin(a) * ry * s * 1.12], [Math.cos(a + q) * rx * .92, Math.sin(a + q) * ry * .92]], g); ink(P.cin, 1.6, INK, g); } g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, q = i % 2 ? .9 : 1.03; g.lineTo(Math.cos(a) * rx * q, Math.sin(a) * ry * q); } g.closePath(); ink(P.tray, 2.2, INK, g); g.clip(); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-w / 2, -h / 2, w, h * .36); g.restore(); rr(-w / 2, -h / 2, w, h, r, g); ink(null, 2.8, INK, g); }
const blankArt = (g, s) => { g.save(); g.scale(s, s); g.rotate(-.05); rr(-19, -14, 38, 28, 2, g); ink('#eef3f5', 1.8, '#6b7a86', g); T(msg('blankart'), 0, -5.4, 11, { fill: '#6b7a86' }, g); T(msg('blankart.2'), 0, 6.6, 11, { fill: '#6b7a86' }, g); g.restore(); };
const iouArt = (g, s) => { g.save(); g.scale(s, s); g.rotate(.06); rr(-20, -15, 40, 30, 2, g); ink('#fff7b8', 2, INK, g); T(msg('iouart'), 0, -6, 10.5, { fill: INK }, g); T(msg('iouart.2'), 0, 6, 8.6, { fill: '#c8202f' }, g); g.restore(); };
const contImg = k => k === 'blank' ? bake('it-blank', 54, 54, g => blankArt(g, 1.05), 4) : k === 'jack' ? bake('it-jack', 54, 54, g => ticket(g, 1.1), 4) : k === 'gone' ? bake('it-gone', 54, 54, g => iouArt(g, 1.05), 4) : itImg(k);
// 戳下去的大手指：指尖在原點，手在下方
function finger(g, s = 1, sk = '#ffd9b5') { g.save(); g.scale(s, s); rr(-46, 96, 104, 130, 30, g); ink(sk, 4 / s ** .5, INK, g); for (const x of [18, 40]) { rr(x - 8, 84, 26, 62, 13, g); ink(sk, 4 / s ** .5, INK, g); } g.beginPath(); g.moveTo(-21, 112); g.lineTo(-19, 18); g.bezierCurveTo(-18, -6, 18, -6, 19, 18); g.lineTo(21, 112); ink(sk, 4 / s ** .5, INK, g); g.fillStyle = sk; g.fillRect(-19, 98, 38, 26); g.beginPath(); g.moveTo(-11, 26); g.bezierCurveTo(-12, 3, 12, 3, 11, 26); g.quadraticCurveTo(0, 33, -11, 26); g.closePath(); ink('#ffeee0', 2.6 / s ** .5, INK, g); for (const y of [56, 62]) line([[-9, y], [9, y + 1]], 2, 'rgba(120,60,30,.5)', g); rr(-58, 108, 34, 62, 16, g); ink(sk, 4 / s ** .5, INK, g); g.restore(); }
function coinArt(g, r) { el(0, 0, r, r, 0, g); ink('#e9eef2', Math.max(1.8, r * .2), INK, g); el(0, 0, r * .74, r * .74, 0, g); g.strokeStyle = '#9aa9b5'; g.lineWidth = r * .1; g.stroke(); T(msg('coinArt'), 0, r * .06, r * 1.05, { fill: '#5b6b78' }, g); }
const coin = (x, y, r = 11) => stamp(bake('coin' + r, r * 2.6, r * 2.6, g => coinArt(g, r), 4), x, y);

// ---------- 背景：校門口、騎樓、夜市、雲上面。畫一次存起來，全部有網點 ----------
const PC = ['#ff5a6e', '#ffd21f', '#3fb7c9', '#ff9ec4', '#6fcf7a', '#b48be8'];
// 吊著賣的零食玩具串
function strip(g, x, y, n, k = 0) { line([[x, y - 20], [x, y + n * 24]], 2.4, INK, g); rr(x - 17, y - 8, 34, 14, 3, g); ink(PC[k % 6], 2.2, INK, g); T(words('strip')[k % 6], x, y - .6, 7.6, { fill: '#fff', max: 30, st: INK, lw: 2 }, g); for (let i = 0; i < n; i++) { const c = PC[(i + k * 2 + 1) % 6], yy = y + 20 + i * 24, r = (hs(i * 3 + k) - .5) * .16; g.save(); g.translate(x, yy); g.rotate(r); rr(-15, -11, 30, 21, 3, g); ink(c, 2.2, INK, g); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-13, -9.6, 26, 5); g.scale(.4, .4); g.translate(0, 5); itemArt(g, NORMAL[(i * 5 + k * 7) % 25]); g.restore(); } }
function brick(g, x0, y0, x1, y1, c, c2) { g.fillStyle = c; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.fillStyle = c2; let r = 0; for (let y = y0; y < y1; y += 16) { r++; for (let x = x0 - (r % 2) * 22; x < x1; x += 44) g.fillRect(x + 1, y + 1, 41, 13); } }
function poster(g, x, y, w, h, L, c, r = 0, tc = '#fff', z = 12) { g.save(); g.translate(x, y); g.rotate(r); rr(-w / 2, -h / 2, w, h, 2, g); ink(c, 2.4, INK, g); L.forEach((s, i) => T(s, 0, (i - (L.length - 1) / 2) * z * 1.25 + 1, z, { fill: tc, max: w - 6 }, g)); g.restore(); }
function sceneArt(g, li, W, H, gy) { // gy：桌面的高度
  const cx = W / 2, X = x => cx - 195 + x, wide = W > 560;
  if (li === 0) { // 校門口，黃昏前
    g.fillStyle = '#ffdf6b'; g.fillRect(0, 0, W, H); dots(g, 0, 0, W, gy, 11, '#ffb52e', (x, y) => .75 - y / gy * .9); el(X(330), 66, 34, 34, 0, g); ink('#ff7a5a', 0, INK, g);
    const by = gy - 66; for (let x = -20; x < W; x += 236) { g.fillStyle = '#fff3d0'; g.fillRect(x, by - 96, 214, 100); g.strokeStyle = INK; g.lineWidth = 2.4; g.strokeRect(x, by - 96, 214, 100); g.fillStyle = '#e8344f'; g.fillRect(x - 5, by - 104, 224, 12); g.strokeRect(x - 5, by - 104, 224, 12); for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { rr(x + 12 + i * 41, by - 84 + r * 40, 28, 24, 2, g); ink('#7fd0dc', 2, INK, g); line([[x + 26 + i * 41, by - 84 + r * 40], [x + 26 + i * 41, by - 60 + r * 40]], 1.6, INK, g); if (hs(i * 3 + r + x) > .7) { el(x + 20 + i * 41, by - 66 + r * 40, 4, 5, 0, g); g.fillStyle = INK; g.fill(); } } g.fillStyle = 'rgba(42,23,18,.14)'; g.fillRect(x, by - 50, 214, 4); }
    for (let x = 14; x < W; x += 118) { el(x + 60, by - 14, 25, 22, 0, g); ink('#2fae7a', 2.4, INK, g); el(x + 40, by - 4, 18, 16, 0, g); ink('#4cc78e', 2.4, INK, g); } brick(g, 0, by, W, gy + 40, '#d8604f', '#ee7f68'); g.fillStyle = '#fff3d0'; g.fillRect(0, by - 4, W, 10); g.strokeStyle = INK; g.lineWidth = 2.4; g.strokeRect(-4, by - 4, W + 8, 10);
    poster(g, X(312), by + 30, 150, 26, words('sceneArt'), '#fffdf0', -.02, '#c8202f', 14.5); poster(g, X(42), by + 30, 56, 34, words('sceneArt.2'), '#3fb7c9', .05, '#fff', 11); if (wide) { poster(g, X(-150), by + 28, 130, 26, words('sceneArt.3'), '#fffdf0', .01, '#1f7a4a', 14); poster(g, X(560), by + 28, 130, 28, words('sceneArt.4'), '#ffd21f', -.02, INK, 13); }
  } else if (li === 1) { // 騎樓，老鐵窗花
    g.fillStyle = '#7fd3cf'; g.fillRect(0, 0, W, H); dots(g, 0, 0, W, gy, 11, '#4fb7b5', (x, y) => y / gy * .75 - .05); for (let x = -10; x < W; x += 170) { rr(x + 26, 54, 118, 94, 3, g); ink('#fff0d8', 3, INK, g); rr(x + 34, 62, 102, 78, 2, g); ink('#3a6f8a', 2.4, INK, g); g.save(); rr(x + 34, 62, 102, 78, 2, g); g.clip(); g.fillStyle = 'rgba(255,255,255,.14)'; poly([[x + 40, 140], [x + 80, 62], [x + 100, 62], [x + 60, 140]], g); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.6; for (let i = 0; i < 4; i++) for (let r = 0; r < 3; r++) { const q = x + 47 + i * 26, y = 75 + r * 26; for (let k = 0; k < 4; k++) { el(q + Math.cos(k * 1.571 + .785) * 6, y + Math.sin(k * 1.571 + .785) * 6, 6, 6, 0, g); g.stroke(); } } g.restore(); }
    g.fillStyle = '#ff8fb0'; g.fillRect(0, gy - 62, W, 120); for (let x = 0; x < W; x += 22) for (let y = 0; y < 5; y++) { g.fillStyle = (x / 22 + y) % 2 ? '#ffa8c2' : '#ff96b6'; g.fillRect(x + 1, gy - 61 + y * 22, 20, 20); } g.fillStyle = '#c8202f'; g.fillRect(0, gy - 66, W, 6); poster(g, X(300), gy - 40, 66, 32, words('sceneArt.5'), '#fffdf0', .03, '#7a3aa0', 11); poster(g, X(368), gy - 34, 46, 44, [msg('calendar.day'), msg('sceneArt.6')], '#fffdf0', -.03, '#c8202f', 15);
    // 一網子的球
    for (const q of wide ? [X(-60), X(446), X(20)] : [X(20)]) { line([[q, 0], [q, 40]], 2, INK, g); for (let i = 0; i < 7; i++) { el(q + [-9, 9, 0, -12, 12, -5, 7][i], 52 + [0, 0, 12, 16, 16, 29, 29][i], 10, 10, 0, g); ink(PC[i % 6], 2, INK, g); } g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.2; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(q, 38); g.quadraticCurveTo(q + i * 12, 64, q, 96); g.stroke(); } }
  } else if (li === 2) { // 夜市
    g.fillStyle = '#1c2357'; g.fillRect(0, 0, W, H); dots(g, 0, 0, W, gy, 11, '#4a2f8a', (x, y) => y / gy * .95 - .15); for (let i = 0; i < W / 74; i++) { const x = i * 78 - 10, h = 40 + hs(i) * 34, c = PC[i % 6]; rr(x, gy - 78 - h, 74, h, 3, g); ink('#2f2a6a', 2.4, INK, g); rr(x + 4, gy - 74 - h, 66, 23, 4, g); ink(c, 2.4, INK, g); T(words('sceneArt.7')[i % 8], x + 37, gy - 62 - h, 13, { fill: '#fff', st: INK, lw: 3.4, max: 60 }, g); g.fillStyle = '#ffe08a'; g.fillRect(x + 6, gy - 48 - h, 62, h - 34 > 0 ? h - 34 : 6); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < W / 30 + 1; i++) { const x = i * 30 + r * 15, y = gy - 42 + r * 14 + hs(i + r * 9) * 6, c = ['#3a2f6a', '#4a3a7a'][r]; el(x, y, 11, 12, 0, g); g.fillStyle = c; g.fill(); rr(x - 15, y + 9, 30, 60, 9, g); g.fill(); } for (let i = 0; i < W / 26 + 1; i++) { const x = i * 26, y = 50 + Math.sin(i * .62) * 9; el(x, y, 5, 6, 0, g); ink(i % 2 ? '#ffe14d' : '#ff8fb0', 1.8, INK, g); }
    for (const q of wide ? [X(-150), X(-40), X(430), X(540), X(24)] : [X(24)]) { line([[q, 40], [q, 62]], 2, INK, g); el(q, 82, 19, 22, 0, g); ink('#ff4d3f', 2.8, INK, g); for (const k of [-9, 0, 9]) { g.beginPath(); g.moveTo(q + k * .6, 61); g.quadraticCurveTo(q + k * 1.7, 82, q + k * .6, 103); g.strokeStyle = 'rgba(120,10,20,.5)'; g.lineWidth = 1.6; g.stroke(); } rr(q - 9, 57, 18, 6, 2, g); ink('#ffd21f', 2, INK, g); rr(q - 9, 101, 18, 6, 2, g); ink('#ffd21f', 2, INK, g); T(msg('sceneArt.8'), q, 83, 17, { fill: '#ffe08a' }, g); }
  } else { // 祖師爺：雲上面
    g.fillStyle = '#ff9a3c'; g.fillRect(0, 0, W, H); g.save(); g.translate(X(150), 116); g.fillStyle = '#ffc23d'; for (let i = 0; i < 20; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, W + H, i * TAU / 20, (i + .5) * TAU / 20); g.closePath(); g.fill(); } g.restore(); dots(g, 0, 0, W, gy + 40, 12, '#e8482f', (x, y) => y / gy * .8 - .22);
    const cloud = (x, y, s, c = '#fff3d0') => { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-50, 12); g.bezierCurveTo(-66, 12, -62, -10, -44, -8); g.bezierCurveTo(-42, -28, -12, -30, -6, -14); g.bezierCurveTo(4, -28, 32, -22, 28, -6); g.bezierCurveTo(48, -12, 58, 12, 40, 12); g.closePath(); ink(c, 3 / s, INK, g); for (const [a, b, r] of [[-36, 2, 7], [-8, -6, 9], [24, 2, 7]]) { g.beginPath(); for (let i = 0; i < 14; i++) { const q = i * .55; g.lineTo(a + Math.cos(q) * r * (1 - i / 16), b + Math.sin(q) * r * (1 - i / 16)); } g.strokeStyle = '#ff7a5a'; g.lineWidth = 2.4 / s; g.stroke(); } g.restore(); }; for (let i = 0; i < W / 90 + 1; i++) cloud(i * 104 - 14, gy - 26 + (i % 2) * 16, 1.05 + hs(i) * .3); cloud(X(352), 82, .62); cloud(X(16), 74, .5); if (wide) { cloud(X(-140), 110, 1); cloud(X(530), 96, .9); } for (const q of [X(14), X(376)]) { rr(q - 13, gy - 122, 26, 62, 3, g); ink('#c8202f', 2.6, INK, g); T(q < cx ? msg('sceneArt.9') : msg('sceneArt.10'), q, gy - 104, 17, { fill: '#ffd21f' }, g); T(q < cx ? msg('sceneArt.11') : msg('sceneArt.12'), q, gy - 80, 17, { fill: '#ffd21f' }, g); }
  }
  // 桌子
  const TC = [['#3fb7c9', '#2a94a6', '#fff3d0'], ['#8fd8c2', '#77c8b0', '#ffe0b0'], ['#e8283c', '#b5162c', '#ffd21f'], ['#c8202f', '#8a1420', '#ffd21f']][li], ty = gy + 14; g.fillStyle = TC[0]; g.fillRect(0, ty, W, H - ty); g.fillStyle = INK; g.fillRect(0, ty - 2, W, 3.4); if (li === 1) { g.fillStyle = TC[1]; for (let y = ty + 2, j = 0; y < H; y += 38, j++) for (let x = (j % 2) * 38; x < W; x += 76) g.fillRect(x, y, 38, 38); } else { g.strokeStyle = TC[1]; g.lineWidth = 7; const q = li === 0 ? 30 : 44; for (let x = -H; x < W; x += q) { g.beginPath(); g.moveTo(x, ty + 1); g.lineTo(x + (H - ty), H); g.stroke(); g.beginPath(); g.moveTo(x + (H - ty), ty + 1); g.lineTo(x, H); g.stroke(); } dots(g, 0, ty + 4, W, H, 14, li === 0 ? '#8fdfe8' : '#ff8f5a', (x, y) => (y - ty) / (H - ty) * .5 - .05); }
  if (wide) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = cx + s * (262 + i * 74), y = ty + 74 + i * 26; if (x < 20 || x > W - 20) continue; jar(g, x, y, i + (s > 0 ? 3 : 0)); }
  if (wide) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = cx + s * (240 + i * 62); if (x > 10 && x < W - 10 && li !== 2) strip(g, x, 26, 4 - (i % 2), i + (s > 0 ? 2 : 0)); } if (!wide && li !== 2 && li !== 3) { if (li === 0) { strip(g, X(18), 62, 3, 1); } }
}
function jar(g, x, y, n) { g.save(); g.translate(x, y); g.scale(1.5, 1.5); soft(g, 0, 26, 24, 6); rr(-20, -22, 40, 48, 8, g); ink('rgba(235,250,250,.75)', 2.4, INK, g); g.save(); rr(-19, -21, 38, 46, 7, g); g.clip(); for (let i = 0; i < 16; i++) { el(-15 + (i % 5) * 7.6, 21 - (i / 5 | 0) * 8, 4.6, 4.6, 0, g); ink(PC[(i + n) % 6], 1.4, INK, g); } g.restore(); rr(-22, -30, 44, 10, 3, g); ink('#e8283c', 2.4, INK, g); rr(-14, -12, 28, 12, 2, g); ink('#fff', 1.6, INK, g); T(words('jar')[n % 6], 0, -5.6, 8.6, { fill: '#c8202f', max: 38 }, g); g.restore(); }
// Leave room for camera shake and fractional pixels at the cached image edges.
const sceneMargin = host ? 24 : 0;
const bgImg = li => {
  const W = Math.ceil(fullWidth) + sceneMargin * 2;
  const H = Math.ceil(fullHeight) + sceneMargin * 2;
  return bake(`bg${li}`, W, H, g => {
    g.translate(-W / 2, -H / 2);
    sceneArt(g, li, W, H, Y.box + bleedY + sceneMargin);
  }, Math.min(2, DPR * SC));
};
// 紙盒（外框）
function boxArt(g, li, w, h, hd, ft) { const P = PAL[li]; soft(g, 0, h / 2 + 2, w * .5, 9, .35); rr(-w / 2, -h / 2 + 4, w, h, 10, g); ink('#7a1a1a', 3.2, INK, g); rr(-w / 2, -h / 2, w, h, 10, g); ink(P.box, 3.2, INK, g); g.save(); rr(-w / 2, -h / 2, w, h, 10, g); g.clip(); dots(g, -w / 2, -h / 2, w / 2, h / 2, 9, 'rgba(255,255,255,.55)', (x, y) => Math.abs(x / w) * .9 - .05); g.fillStyle = P.head; g.fillRect(-w / 2, -h / 2, w, hd); g.fillStyle = INK; g.fillRect(-w / 2, -h / 2 + hd - 1.4, w, 2.6); g.restore(); rr(-w / 2 + 6, -h / 2 + hd + 3, w - 12, h - hd - ft - 6, 6, g); ink(P.tray, 2.6, INK, g); rr(-w / 2, -h / 2, w, h, 10, g); ink(null, 3.2, INK, g); }

// ---------- 規則（不碰畫面，機器人可以直接跑）。場地座標寬 390 ----------
const campaignSave = store('poke-box-v1', { lv: 0, open: 0, best: {}, medal: {}, got: {}, gun: 0, sound: 1, tut: {}, runs: 0 });
let SV=campaignSave, trial=null, lastTrial=-1;
const trialSave=store('poke-box-trials-v1',{clears:0});
const trialKinds=['first','catch','blank'];
function trialValue(){return trial.kind==='catch'?G.bust+G.search:trial.kind==='first'?G.first:G.blank;}
function trialLabel(){return msg('trial.'+trial.kind,{n:trialValue()});}
function startTrial(fresh){
  if(fresh||!trial){const n=(lastTrial+1+Math.floor(Math.random()*2))%3;lastTrial=n;trial={kind:trialKinds[n],li:n===0?0:n===1?1:2};}
  SV=JSON.parse(JSON.stringify(campaignSave));SV.save=()=>{};
  SV.tut={steal:1,search:1,look:1,done:1};
  const base=LEVELS[trial.li];
  newRun(trial.li,{...base,rounds:3,coin:8,give:2,steal:trial.kind==='catch'?[1,1,1]:trial.kind==='first'?[0,0,0]:[0,.4,.5]});
}
function endTrial(){trial=null;SV=campaignSave;}
let G = null, R = null, mode = 'title', paused = false, clock = 0, OX = 0; const Y = { box: 214, hd: 32, ft: 17, g: 0, gb: 0, by: 118, bx: 146, bs: 1, bot: 0 };
function layout() { const e = clamp((VH - 700) / 144, 0, 1.5); Y.bs = 1 + e * .22; Y.by = 112 + e * 22; Y.box = 212 + e * 48; Y.bot = 112 + e * 14; Y.g = Y.box + Y.hd + 7; Y.gb = VH - Y.bot - Y.ft - 6; }
const onFit = () => {
  layout();
  for (const k in BK) if (/^(bg|box|cov|bck|hol)/.test(k)) delete BK[k];
  OX = (VW - 390) / 2;
  if (!host || mode !== 'play') return;

  // Keep slots and hit targets together even when paused midway through a swap.
  place();
  if (G.mv) {
    for (const move of G.mv.L) {
      const [cell, target] = move;
      [move[3], move[4]] = slotXY(cell.i);
      [move[5], move[6]] = slotXY(target);
      if (G.mv.rot) [cell.x, cell.y] = slotXY(cell.i);
    }
    mvStep(0);
  }
};
const gotN = () => Object.keys(SV.got).length, line1 = (a, b) => pick(Array.isArray(a[0]) ? a[b] : a);
const cw = () => 352 / G.L.cols, ch = () => (Y.gb - Y.g) / G.rows, slotXY = i => [19 + (i % G.L.cols + .5) * cw(), Y.g + ((i / G.L.cols | 0) + .5) * ch()];

function newRun(li, custom) {
  const L = custom || LEVELS[li]; G = { li, L, tutorial: li === 0 && !SV.tut.steal, b: L.boss === undefined ? li : L.boss, rows: L.rows, r: -1, coin: L.coin, score: 0, time: 0, cells: [], ph: 'intro', pt: 0, q: [], mv: null, st: null, stolen: 0, hidT: 0, H: [], say: null, kid: [null, null], ks: [{ m: 'ok', t: 0 }, { m: 'ok', t: 0 }], lolly: [1, 0], tip: [], chain: 0, last: null, press: null, cam: null, camY: 0, dark: 0, block: null, rot: 0, imp: 0, impW: 0, wig: 0, mood: 'smug', moodT: 0, spent: 0, poke: 0, blank: 0, bust: 0, search: 0, wrong: 0, set: 0, bite: 0, oar: 0, dodge: 0, lied: 0, hit: 0, first: 0, loot: [], shots: [], wet: 0, over: 0, cardT: 0, newN: 0, cur: 0, curOn: 0, ban: null, wrongT: 0, gt: 0, bail: 0, rh: 0, wigF: 0, jseq: shuffle(JK.slice()) };
  for (let k = 0; k < 4; k++) G.H.push({ x: 0, y: 0, pose: 'open', on: k < 2 || li > 1 }); FX.p = []; FX.f = []; FX.sh = FX.hs = FX.fl = 0; paused = false; mode = 'play'; SV.lv = li; heat = 0; nextRound(1); for (const h of G.H) h.x = undefined; hands(1);
}
const bsay = (s, t = 2.1) => { G.say = { s, t, T: t }; sfx('boss' + G.b); }, ksay = (k, s, t = 1.9) => { G.kid[k] = { s, t, T: t }; sfx('kid', k ? 1.2 : 1); }, mood = (m, t = 1.4) => { G.mood = m; G.moodT = t; }, banner = (s, sub = '', c = '#ffd21f', t = 1.5) => { G.ban = { s, sub, c, t, T: t }; };
const hot = q => { heat = q; for (const k in SONGS) SONGS[k].bpm = SONGS[k].b0 * (1 + q * .22); };

// ---------- 擺一盤新的 ----------
function nextRound(first) {
  const L = G.L, r = ++G.r; if (!L.hell && r >= L.rounds) return finish(true); if (L.hell) G.rows = r < 3 ? 4 : r < 7 ? 5 : 6; for (const k in BK) if (/^(cov|bck|hol)/.test(k) && L.hell) delete BK[k];
  G.k = L.hell ? Math.min(1, r / 14) : r / (L.rounds - 1); const n = L.cols * G.rows, P = [], pool = shuffle(NORMAL.slice()), fresh = pool.filter(k => !SV.got[k]), sets = L.set.slice(); if (L.hell && G.rows > 4) sets.push(2); if (L.hell && G.rows > 5) sets.push(3);
  P.push('jack'); for (const s of sets) { const av = pool.filter(k => !P.includes(k)), fr = av.filter(k => fresh.includes(k)), k = pick(fr.length && Math.random() < .6 ? fr : av); for (let i = 0; i < s; i++) P.push(k); } for (const k of ['again', 'oar', 'teeth']) for (let i = 0; i < L[k]; i++) P.push(k); while (P.length < n) P.push('blank'); P.length = n; shuffle(P);
  if (P.indexOf('jack') < 0) P[0] = 'jack'; G.sets = {}; for (const k of P) if (ITEM[k] && NORMAL.includes(k)) G.sets[k] = (G.sets[k] || 0) + 1;
  G.cells = P.map((k, i) => ({ i, k, open: 0, ot: 0, dent: 0, x: 0, y: 0, lift: 0, legs: 0, wob: 0, face: 1, id: i })); place(); G.jack = G.jseq[r % 8]; G.stolen = 0; G.hidT = 0; G.st = null; G.tip = []; G.chain = 0; G.last = null; G.press = null; G.mv = null; G.block = null; G.dark = 0; G.imp = 0; G.impW = 0; G.gone = 0; G.pk = 0; G.ph = 'intro'; G.pt = 0; G.how = ''; G.ktold = 0; G.wet = 0; G.rot = 0; G.cam = null;
  const ly = G.li === 0 ? 0 : G.li === 3 && Math.random() < .3 ? 2 : Math.random() < .5 ? 0 : 1; G.lolly = [ly !== 1 ? 1 : 0, ly !== 0 ? 1 : 0]; if (!first) { const gv = L.hell && r >= 8 ? 1 : L.give; G.coin += gv; G.agong = { t: 2.2, s: SAY.agong[(r - 1) % 5], n: gv }; sfx('coinin'); }
  G.ks[0].m = G.ks[1].m = 'ok'; mood('smug', 2); bsay(SAY.hi[G.b][L.hell ? r % 5 : r], 2.6); G.fine = FINE[(r + G.li * 3) % 8]; hot(0);
}
const place = () => { for (const c of G.cells) if (!c.mov) [c.x, c.y] = slotXY(c.i); };
const at = i => G.cells.find(c => c.i === i), jackC = () => G.cells.find(c => c.k === 'jack');
// ---------- 老闆這盤要出什麼招 ----------
function plan() {
  const L = G.L, k = G.k, n = Math.round(lerp(L.sw[0], L.sw[1], k)), d = lerp(L.d[0], L.d[1], k), gap = lerp(L.gap[0], L.gap[1], k), tr = L.tr[G.r % 5], q = []; for (let i = 0; i < n; i++) { let t = 'swap'; const x = Math.random(); if (tr.includes('dbl') && x < .5) t = 'dbl'; else if (tr.includes('cyc') && x < .62 && x >= .5) t = 'cyc'; else if (tr.includes('row') && x > .82) t = 'row'; else if (tr.includes('fake') && x > .66 && x <= .82) t = 'fake'; q.push({ t, d: d * (t === 'cyc' ? 1.35 : t === 'row' ? 1.25 : 1), gap }); }
  const ins = (o, a = .35, b = .85) => q.splice(Math.max(1, Math.round(q.length * rnd(a, b))), 0, o); if (tr.includes('look')) { ins({ t: 'look', d: Math.max(.3, d * .85), gap }); } if (tr.includes('rot')) { ins({ t: 'rot', d: lerp(1, .62, k), gap }, .3, .8); if (L.hell && k > .5) ins({ t: 'rot', d: .55, gap }, .6, 1); } if (tr.includes('block')) ins({ t: 'block', d, gap, n: 3 }, .2, .6); if (tr.includes('dark')) ins({ t: 'dark', d, gap, n: Math.round(n * .45) }, .1, .4); if (tr.includes('dust')) ins({ t: 'dust', gap }, .3, 1);
  const ps = L.hell ? L.steal[0] : L.steal[G.r]; if (Math.random() < ps) ins({ t: 'steal', gap: .15, par: G.li >= 2 && Math.random() < .5 }, .5, 1); return q;
}
const closed = () => G.cells.filter(c => !c.open && !c.mov);
function pickPair(noJack) { const A = closed().filter(c => !(noJack && c.k === 'jack') && !(G.st && c.k === 'jack')); if (A.length < 2) return null; const j = A.find(c => c.k === 'jack'), a = j && Math.random() < (G.L.jk || .56) ? j : pick(A); let B = A.filter(c => c !== a); const near = B.filter(c => Math.abs(c.x - a.x) < cw() * 2.4 && Math.abs(c.y - a.y) < ch() * 3.3); if (near.length && Math.random() < .75) B = near; return [a, pick(B)]; }
// L：[格子, 新位置, 弧度方向]
function move(L, d, o = {}) { for (const m of L) { const c = m[0]; c.mov = 1; [m[3], m[4]] = [c.x, c.y]; [m[5], m[6]] = slotXY(m[1]); } G.mv = { L, d, t: 0, ...o }; sfx(o.legs ? 'feet' : 'swish', rnd(.9, 1.2) + (o.fake ? .3 : 0)); }
function startAct(a) {
  if (a.t === 'swap' || a.t === 'fake') { const p = pickPair(); if (!p) return; move([[p[0], p[1].i, 1], [p[1], p[0].i, -1]], a.d * (a.t === 'fake' ? .9 : 1), { fake: a.t === 'fake', legs: a.legs, gap: a.gap }); }
  else if (a.t === 'dbl') { const p = pickPair(); if (!p) return; const o = closed().filter(c => !p.includes(c) && !(G.st && c.k === 'jack')); shuffle(o); const L = [[p[0], p[1].i, 1], [p[1], p[0].i, -1]]; if (o.length > 1) L.push([o[0], o[1].i, 1], [o[1], o[0].i, -1]); move(L, a.d * 1.15, { gap: a.gap }); }
  else if (a.t === 'cyc') { const p = pickPair(); if (!p) return; const o = pick(closed().filter(c => !p.includes(c) && !(G.st && c.k === 'jack'))); const L = [p[0], p[1], o]; move(L.map((c, i) => [c, L[(i + 1) % 3].i, 1]), a.d, { gap: a.gap }); }
  else if (a.t === 'row') { const C = G.L.cols, j = jackC(), r = j && !G.st && Math.random() < .6 ? j.i / C | 0 : Math.random() * G.rows | 0, s = Math.random() < .5 ? 1 : -1; if (G.st && j && (j.i / C | 0) === r) return; const L = []; for (let x = 0; x < C; x++) { const c = at(r * C + x); if (!c || c.open || c.mov) return; const nx = (x + s + C) % C; L.push([c, r * C + nx, Math.abs(nx - x) > 1 ? 2.2 : 0]); } move(L, a.d, { gap: a.gap, row: s }); }
  else if (a.t === 'rot') { const n = G.cells.length, L = G.cells.map(c => [c, n - 1 - c.i, 0]); if (G.st) return; move(L, a.d, { rot: 1, gap: a.gap }); sfx('spin'); banner(msg('startAct'), '', '#ffd21f', 1.1); }
  else if (a.t === 'look') { const k = G.r % 3; G.cam = { t: 0, k, n: 0 }; bsay(SAY.look[k], 2); mood('shout', 1); sfx('plane'); }
  else if (a.t === 'block') { const s = Math.random() < .5 ? 0 : 1; G.block = { t: 0, s, n: a.n, out: 0 }; sfx('paper'); bsay(pick(words('startAct.2')), 1.8); }
  else if (a.t === 'dark') { G.dark = a.n; G.darkT = 0; sfx('off'); bsay(pick(words('startAct.3')), 1.8); }
  else if (a.t === 'dust') { const A = closed(), c = jackC(); G.dust = { t: 0, c: c && !c.mov && Math.random() < .7 ? c : pick(A) }; bsay(pick(words('startAct.4')), 1.5); }
  else if (a.t === 'steal') { steal(a.par); }
}
function steal(par) { if (!jackC() || G.stolen || G.st) return; const k = G.k; G.st = { ph: 'tell', t: 0, par, W: G.L.win * (1 - .18 * k), T: G.L.tell * (1 - .15 * k), h: G.b === 2 ? 2 : 1, tut: G.li === 0 && !SV.tut.steal ? 1 : 0 }; bsay(SAY.tell[G.b][Math.random() * SAY.tell[G.b].length | 0], 1.6); sfx('tell'); }
function stealStep(dt) {
  const s = G.st; if (!s) return; if (s.ph === 'tell') { s.t += dt; if (s.t >= s.T) { const c = jackC(); if (!c || c.mov) return; s.ph = 'reach'; s.t = 0; s.c = c; } }
  else if (s.ph === 'reach') { s.t += dt; if (s.t >= .26) { s.ph = 'take'; s.t = 0; s.c.k = 'gone'; s.c.peel = 1; sfx('sneak'); mood('scared', s.W); } }
  else { s.t += dt * (s.tut ? .42 : 1); if (s.t >= s.W) { G.st = null; G.stolen = 1; G.hidT = 0; sfx('hid'); mood('smug', 1.5); if (Math.random() < .5) G.ks[G.lolly[0] ? 1 : 0].m = 'shock'; } }
}
const hideXY = () => { const h = BOSS[G.b].hide; return [Y.bx + h[0] * Y.bs, Y.by + h[1] * Y.bs]; };
const steps = { t: 0 };

// ---------- 換格子的動畫 ----------
function mvStep(dt) {
  const m = G.mv; if (!m) return; m.t += dt; const q = clamp(m.t / m.d, 0, 1), e = m.fake ? .46 * Math.sin(q * Math.PI) : q * q * (3 - 2 * q); if (m.rot) { G.rot = e * Math.PI; if (q >= 1) { for (const [c, i] of m.L) { c.i = i; c.mov = 0; } G.rot = 0; G.mv = null; place(); sfx('tap'); after(m); } return; }
  const up = Math.sin(e * Math.PI); for (const [c, , a, x0, y0, x1, y1] of m.L) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, w = up * (6 + Math.min(cw(), ch()) * .5) * a; c.x = lerp(x0, x1, e) - dy / l * w; c.y = lerp(y0, y1, e) + dx / l * w; c.lift = Math.sin(Math.min(1, q * 1.02) * Math.PI) * (a > 0 ? 1 : .55); c.legs = m.legs ? 1 : 0; }
  if (q >= 1) { for (const [c, i] of m.L) { if (!m.fake) c.i = i; c.mov = 0; c.lift = 0; c.legs = 0; c.wob = .2; } G.mv = null; place(); sfx('tap'); after(m); }
}
function after(m) { G.gt = m.gap || 0; if (G.dark > 0) { G.dark--; if (G.dark <= 0) { G.dark = 0; sfx('on'); } } if (G.block) { G.block.n--; if (G.block.n <= 0) G.block.out = .001; } if (G.cam && !G.cam.back) { G.cam.n++; } }

// ---------- 手要放哪裡 ----------
function hands(dt, snap) {
  const m = G.mv, s = G.st, S = BOSS[G.b].sh, B = (x, y) => [Y.bx + x * Y.bs, Y.by + y * Y.bs], want = [[58, Y.box - 14, 'open'], [238, Y.box - 14, 'open'], G.b === 2 ? [...B(2, 74), 'open'] : [26, Y.box - 34, 'open'], [272, Y.box - 34, 'open']]; let lock = [];
  if (m && !m.legs) { if (m.rot) { const a = G.rot, X = 195, YY = (Y.g + Y.gb) / 2; want[0] = [X + Math.cos(a + Math.PI) * 150, YY + Math.sin(a + Math.PI) * 60, 'grab']; want[1] = [X + Math.cos(a) * 150, YY + Math.sin(a) * 60, 'grab']; lock = [0, 1]; } else if (m.row) { const r = m.L[0]; want[m.row > 0 ? 0 : 1] = [m.row > 0 ? 14 + r[0].lift * 22 : 376 - r[0].lift * 22, r[4], 'grab']; lock = [m.row > 0 ? 0 : 1]; } else { const L = m.L.map(q => q[0]), o = L.slice(0, 2).sort((a, b) => (a.id < b.id ? -1 : 1)); if (m.L[0][3] > m.L[1][3]) o.sort((a, b) => a === L[1] ? -1 : 1); else o.sort((a, b) => a === L[0] ? -1 : 1); o.forEach((c, i) => { want[i] = [c.x, c.y - 4, 'grab']; }); lock = [0, 1]; if (L.length > 2 && G.li > 1) { want[2] = [L[2].x, L[2].y - 4, 'grab']; lock.push(2); if (L[3] && G.b === 3) { want[3] = [L[3].x, L[3].y - 4, 'grab']; lock.push(3); } } } }
  if (G.dust) { const c = G.dust.c; want[1] = [c.x + Math.sin(G.dust.t * 22) * 12, c.y, 'dust']; } if (G.cam && !G.cam.back) want[1] = [Y.bx + 120, Y.by - 46, 'open']; if (G.block) { if (!m) want[G.block.s] = [G.block.s ? 330 : 60, Y.g + 20, 'open']; }
  if (s) { const h = s.h, te = B(...BOSS[G.b].tell), hd = hideXY(); if (s.ph === 'tell') { const q = [te[0] + Math.sin(s.t * 26) * 3, te[1], 'point']; if (G.b === 2) want[1] = q; else want[h] = q; } else if (s.ph === 'reach') want[h] = [s.c.x, s.c.y, 'grab']; else { const q = ease(s.t / s.W * .9) * .55 + (s.t / s.W) * .45; want[h] = [lerp(s.c.x, hd[0], q) + Math.sin(q * 3.1) * 26, lerp(s.c.y, hd[1], q), 'gold']; s.x = want[h][0]; s.y = want[h][1]; lock.push(h); } }
  if (G.imp > 0 && G.impW && G.ph === 'poke') want[0] = [58, Y.box - 14 + Math.abs(Math.sin(clock * 14)) * -9, 'open']; const f = snap ? 1 : 1 - Math.exp(-dt * 24);
  G.H.forEach((h, i) => { const w = want[i]; if (h.x === undefined) { h.x = w[0]; h.y = w[1]; } const k = lock.includes(i) && h.lk > .06 ? 1 : f * (lock.includes(i) ? 1.4 : 1); h.lk = lock.includes(i) ? (h.lk || 0) + dt : 0; h.x += (w[0] - h.x) * Math.min(1, k); h.y += (w[1] - h.y) * Math.min(1, k); h.pose = w[2]; });
}

// ---------- 戳 ----------
const JX = c => [c.x, c.y];
function pressCell(c) { if (G.ph !== 'poke' || G.press || !c || c.open || G.over) return false; if (c.mov || G.mv && G.mv.rot) { sfx('no'); return false; } if (G.coin <= 0) { sfx('no'); return false; } G.press = { c, t: 0 }; G.imp = 0; G.impW = 0; sfx('press'); buzz(8); return true; }
function loot(k) { if (!SV.got[k]) { SV.got[k] = 1; G.newN++; SV.save(); return 1; } return 0; }
function pokeIt(c) {
  c.open = 1; c.ot = 0; c.dent = 0; G.coin--; G.spent += 5; G.poke++; G.pk++; G.pressed = c; const P = PAL[G.li], [x, y] = [c.x, c.y], w = cw(), k = c.k; sfx('poke', rnd(.9, 1.15)); buzz(22); shake(4.5); stopFor(.045); spark(x, y, 15, [P.cov, P.cov2, P.cin, '#fff'], { k: 'paper', v: 230, r: 5.4, T: .8 }); pop(msg('pokeIt'), clamp(x + w * .52, 40, 350), y - ch() * .42, '#fff', 21, { T: .55 }); G.tip = G.tip.filter(t => t.i !== c.i); const lied = G.tipLie === c.i;
  if (k !== G.last && NORMAL.includes(k)) { G.chain = 0; } const cx = clamp(x, 70, 320), up = y - ch() * .1;
  if (k === 'jack') return won('poke');
  if (k === 'blank' || k === 'gone') { G.chain = 0; G.last = null; }
  if (k === 'blank') { G.blank++; sfx('blank'); mood('happy', 1.4); if (G.coin > 0 && (Math.random() < .75 || G.pk === 1)) bsay(line1(SAY.blank, G.b), 1.9); kidMood(lied ? 0 : -1); if (lied) { G.lied++; ksay(G.lolly[0] ? 0 : 1, pick(words('pokeIt.2'))); } }
  else if (k === 'gone') { sfx('blank'); G.gone = 1; mood('scared', 1.6); bsay(pick(SAY.gone), 2.2); setTimeoutG(.7, () => { if (G.stolen) { ksay(G.lolly[0] ? 1 : 0, pick(SAY.where), 3); G.point = 3; } }); }
  else { const it = ITEM[k], nw = loot(k); G.loot.push(k); G.score += it.v; c.note = 1.5; G.shown = { k, t: 2.1, T: 2.1 }; if (nw) pop(msg('pokeIt.3'), cx, y + ch() * .4, '#ff9ec4', 17, { T: 1.1, vy: 0 }); sfx('boing', rnd(.9, 1.2)); if (k === 'again') { G.coin++; G.spent -= 5; sfx('coinin'); pop(msg('pokeIt.4'), cx, up - 26, '#ffe14d', 17); mood('angry', 1.2); bsay(pick(SAY.again), 1.7); } else if (k === 'oar') { G.oar++; mood('happy', 1.6); bsay(pick(SAY.oar), 2.2); sfx('prize', .8); } else if (k === 'teeth') { G.bite++; sfx('bite'); shake(9); flash(.25, '#ff5a6e'); if (G.coin > 0) { G.coin--; pop(msg('pokeIt.5'), cx, up - 26, '#ff8fa3', 19); } mood('shock', 1.6); bsay(pick(SAY.bite), 2); }
    else { G.chain = G.last === k ? G.chain + 1 : 1; G.last = k; const need = G.sets[k] || 2; sfx('prize', 1 + G.chain * .12); if (G.chain >= need && need > 1) { const back = need === 2 ? 2 : 4; G.set++; G.coin += back; G.score += need * 40; sfx('set'); sfx('coinin'); pop(need === 2 ? msg('pokeIt.6') : msg('pokeIt.7'), cx, up - 34, '#ffe14d', 24, { T: 1.2 }); pop(msg('pokeIt.format', { back }), 195, VH - Y.bot - 4, '#fff', 19, { T: 1.2 }); spark(cx, up, 22, ['#ffe14d', '#fff', '#ff9ec4', '#6fe0d0'], { k: 'star', v: 260 }); mood('angry', 1.5); bsay(pick(SAY.set), 2); G.chain = 0; G.last = null; kidMood(1); } else { if (G.chain > 1) pop(msg('pokeIt.8'), cx, up - 34, '#ffe14d', 18); if (Math.random() < .55) bsay(line1(SAY.prize, G.b), 1.7); } } }
  if (G.L.hell && G.k > .2 && Math.random() < .55 && closed().length > 3) G.q2 = { t: 'swap', d: .42, gap: 0, legs: 1 };
  if (G.coin <= 0) broke();
}
const kidMood = m => { for (const [i, k] of G.ks.entries()) { k.m = m > 0 ? 'happy' : m < 0 ? (G.lolly[i] ? 'smug' : 'sad') : k.m; k.t = 1.4; } };
const TM = []; function setTimeoutG(t, f) { TM.push({ t, f, g: G }); }
function broke() { if (G.li === 0 && G.r < 1 && !G.bail) { G.bail = 1; G.coin += 3; G.agong = { t: 2.6, s: msg('broke'), n: 3 }; sfx('coinin'); return; } if (G.over) return; G.over = 1; G.ph = 'fail'; G.pt = 0; hot(0); mood('happy', 9); bsay(line1(SAY.fail, G.b), 3); sfx('lose'); G.tip = []; kidMood(-1); for (const c of G.cells) if (c.k === 'jack' && !c.open) c.show = 1; }

// ---------- 抓 ----------
function grab() {
  if (mode !== 'play' || paused || G.over || !['shuf', 'poke'].includes(G.ph) || G.wrongT > 0) return false; const s = G.st;
  if (s && s.ph === 'take') { G.st = null; G.stolen = 0; G.bust++; SV.tut.steal = 1; return caught('red', s.x, s.y); } if (G.stolen) { G.stolen = 0; G.search++; SV.tut.search = 1; return caught('late', ...hideXY()); }
  if (G.cam && !G.cam.back) return camBack(); G.wrong++; G.wrongT = .8; G.coin--; G.spent += 5; sfx('no2'); shake(8); mood('angry', 1.8); bsay(line1(SAY.no, G.b), 2.2); pop(msg('grab'), 195, Y.g + (Y.gb - Y.g) * .4, '#ffb3c0', 30, { T: 1.2 }); kidMood(-1); if (G.coin <= 0) broke(); return false;
}
function caught(how, x, y) { G.ph = 'bust'; G.pt = 0; G.how = how; G.bx = x; G.by = y; G.q = []; G.mv = null; G.block = null; G.dark = 0; G.cam = null; G.camY = 0; G.dust = null; G.press = null; G.rot = 0; for (const c of G.cells) { c.mov = 0; c.lift = 0; c.legs = 0; } place(); G.tip = []; hot(0); sfx('bust'); stopFor(.12); shake(18); flash(.7); buzz(60); G.ex = line1(SAY.got, G.b); G.say = null; mood('shock', 9); G.score += how === 'red' ? 200 : 100; kidMood(1); G.shots = []; G.wet = 0; G.wigF = 0; G.rh = 0; return true; }
function shoot(x, y) { if (G.ph !== 'shoot' || G.pt > G.sT) return; const g = GUNS[SV.gun].id; G.shots.push({ x, y, t: 0, g, x0: 195 + (x - 195) * .25, y0: VH + 10 }); sfx(g === 'band' ? 'twang' : g === 'powder' ? 'powder' : 'squirt', rnd(.9, 1.2)); }
const bossX = () => 195 + Math.sin(G.pt * 3.1 + 1) * (62 + G.li * 9) * Math.min(1, G.pt * 1.5), bossY = () => VH * .4 + Math.sin(G.pt * 5.3) * 14;
function shotStep(dt) { for (const s of G.shots) { s.t += dt; if (s.t >= .15 && !s.d) { s.d = 1; const bx = bossX(), by = bossY(), ok = Math.abs(s.x - bx) < 84 && s.y > by - 110 && s.y < by + 170; if (ok) { G.rh++; G.hit++; G.score += 10; G.wet = 1; s.ok = 1; sfx('wet'); shake(5); stopFor(.03); const C = s.g === 'powder' ? ['#fff', '#ffe9f2'] : s.g === 'band' ? ['#ffb52e', '#ff7a3c'] : ['#9fe0fa', '#fff', '#5fc7f0']; spark(s.x, s.y, 16, C, { v: 300, r: 6 }); pop(msg('shotStep'), s.x + rnd(-14, 14), s.y - 30, '#ffe14d', 18, { T: .6 }); if (G.rh % 3 === 1) { G.ex = pick(SAY.hit); G.exT = 0; sfx('cry', G.b === 1 ? 1.4 : 1); } G.wigF = Math.min(1, G.rh / 7); } else spark(s.x, s.y, 6, ['#9fe0fa', '#fff'], { v: 140 }); } } G.shots = G.shots.filter(s => s.t < .42); }
function won(how) {
  const first = G.pk === 1 && how === 'poke'; G.ph = 'win'; G.pt = 0; G.how = how; G.tip = []; FX.f = []; hot(0); if (first) G.first++; const v = how === 'red' ? 300 : how === 'late' ? 200 : first ? 250 : 150; G.winV = v; G.score += v; G.nw = loot(G.jack); G.loot.push(G.jack); sfx('jack'); shake(14); flash(.8, '#fff3c4'); stopFor(.1); buzz(80); mood('shock', 9); if (how === 'red') { G.coin += L_red(); } bsay(line1(SAY.lose, G.b), 3); kidMood(1); G.ks[0].t = G.ks[1].t = 9; G.firstP = first; for (let i = 0; i < 3; i++) spark(195 + (i - 1) * 90, VH * .4, 24, ['#ffd21f', '#ff5a6e', '#6fe0d0', '#fff', '#ff9ec4'], { k: 'paper', v: 420, T: 1.6, r: 6, up: 160 });
}

// ---------- 看飛機 ----------
function camBack() { if (!G.cam || G.cam.back) return false; G.cam.back = 1; G.cam.t = 0; if (G.cam.up < .75) { G.dodge++; } SV.tut.look = 1; sfx('back'); pop(pick(SAY.back), 195, VH * .4, '#fff', 30, { T: .8 }); return true; }
function camStep(dt) { const c = G.cam; if (!c) return; c.t += dt; const T1 = VH * .62; if (!c.back) { c.up = c.t; G.camY += (T1 - G.camY) * (1 - Math.exp(-dt * 8)); if (!G.mv && c.t > .28 && c.n < 3) { G.gt -= dt; if (G.gt <= 0) { startAct({ t: 'swap', d: Math.max(.26, lerp(G.L.d[0], G.L.d[1], G.k) * .85), gap: .05 }); } } if (c.t > 2.1) { c.back = 2; c.t = 0; } } else { G.camY += (0 - G.camY) * (1 - Math.exp(-dt * 15)); if (G.camY < 2) { G.camY = 0; if (!G.mv) { G.cam = null; G.gt = .16; } } } }

// ---------- 小孩出主意 ----------
function tips(dt) {
  if (G.ktold) { for (const t of G.tip) t.t += dt; return; } if (G.pt < .55) return; G.ktold = 1; const L = G.L, p = L.kid[L.hell ? 0 : G.r]; if (Math.random() > p) return; G.tipLie = -1;
  [0, 1].forEach(k => { const ly = G.lolly[k]; if (ly) { if (G.stolen && Math.random() < .5) { ksay(k, pick(SAY.cover), 2.6); return; } const c = pick(G.cells.filter(c => c.k === 'blank' && !c.open)); if (c) { G.tip.push({ k, i: c.i, t: -.5 }); G.tipLie = c.i; ksay(k, pick(SAY.lie[k]), 2.6); } } else setTimeoutG(.35, () => { if (G.ph !== 'poke') return; if (G.stolen) { ksay(k, pick(SAY.where), 3.2); G.point = 3; return; } const j = jackC(), ok = Math.random() < L.hon; const c = ok && j ? j : pick(G.cells.filter(c => c.k !== 'jack' && !c.open)); if (c && !G.tip.some(t => t.i === c.i)) { G.tip.push({ k, i: c.i, t: 0 }); ksay(k, pick(SAY.good[k]), 2.6); } }); });
}
// ---------- 每一格時間 ----------
function step(dt) {
  if (mode !== 'play') return; G.time += dt; G.pt += dt; if (G.agong) { G.agong.t -= dt; if (G.agong.t <= 0) G.agong = null; } for (const q of TM) q.t -= dt; for (let i = TM.length - 1; i >= 0; i--) if (TM[i].t <= 0) { const q = TM.splice(i, 1)[0]; if (q.g === G && ['poke', 'shuf'].includes(G.ph)) q.f(); }
  for (const k of ['say', 'ban', 'shown']) if (G[k]) { G[k].t -= dt; if (G[k].t <= 0) G[k] = null; } G.kid.forEach((k, i) => { if (k) { k.t -= dt; if (k.t <= 0) G.kid[i] = null; } }); for (const k of G.ks) { if (k.t > 0) { k.t -= dt; if (k.t <= 0) k.m = 'ok'; } } G.moodT -= dt; if (G.moodT <= 0 && G.mood !== 'smug') G.mood = 'smug'; G.wrongT = Math.max(0, G.wrongT - dt); G.point = Math.max(0, (G.point || 0) - dt); if (G.stolen) G.hidT += dt; G.wet = Math.max(0, G.wet - dt * .8); G.wig += ((G.st && G.st.ph === 'take' && G.st.t > G.st.W * .55 ? 1 : 0) - G.wig) * Math.min(1, dt * 14);
  for (const c of G.cells) { if (c.open) c.ot += dt; c.wob = Math.max(0, c.wob - dt); if (c.peel) c.peel = Math.max(0, c.peel - dt * 1.4); }
  const L = G.L, ph = G.ph;
  if (ph === 'intro') { if (G.pt > (G.r ? .55 : .8)) { G.ph = 'show'; G.pt = 0; G.showT = Math.max(L.hell ? 1.7 : 2, L.show - (L.hell ? G.r * .16 : G.r * .12)); } for (const c of G.cells) c.face = 1; }
  else if (ph === 'show') { if (G.pt >= G.showT - 3 && Math.floor(G.pt * 1) !== Math.floor((G.pt - dt) * 1)) sfx('count'); if (G.pt >= G.showT) startClose(); }
  else if (ph === 'close') { G.cells.forEach(c => { const q = clamp((G.pt - (c.i % L.cols + (c.i / L.cols | 0)) * .035) / .2, 0, 1), o = c.face; c.face = 1 - q; if (o > .5 && c.face <= .5) sfx('flip', .8 + c.i * .02); }); if (G.pt > .62) { G.ph = 'shuf'; G.pt = 0; G.q = plan(); G.gt = .25; bsay(line1(SAY.mix, G.b), 1.7); hot(.5 + G.k * .5); } }
  else if (ph === 'shuf') {
    mvStep(dt); stealStep(dt); camStep(dt); if (G.dust) { G.dust.t += dt; if (G.dust.t > .85) G.dust = null; } if (G.block) { const b = G.block; b.t += dt; if (b.out) { b.out += dt; if (b.out > .3) G.block = null; } }
    if (!G.mv && !G.cam && !G.dust && !(G.st && !G.st.par) && !(G.st && G.st.tut)) { G.gt -= dt; if (G.gt <= 0) { const a = G.q.shift(); if (a) { G.gt = a.gap || 0; if (G.block && G.block.t < .3) { G.q.unshift(a); G.gt = .1; } else startAct(a); if (!G.mv && (a.t === 'block' || a.t === 'dark')) G.gt = .3; } else if (G.block) { G.block.out = G.block.out || .001; } else if (!G.st) { G.dark = 0; G.ph = 'poke'; G.pt = 0; G.imp = 0; hot(.12); sfx('ready2'); if (!SV.tut.poke) SV.tut.poke = 0; } } }
  } else if (ph === 'poke') {
    mvStep(dt); if (G.ph !== 'poke') return; tips(dt); if (G.press) { const p = G.press; p.t += dt; p.c.dent = Math.min(1, p.t / .12); if (p.t >= .125) { G.press = null; pokeIt(p.c); } } else if (G.q2 && !G.mv) { const a = G.q2; G.q2 = null; G.tip = []; startAct(a); }
    else { G.imp += dt; if (G.imp > L.imp - 2 && !G.impW) { G.impW = 1; bsay(line1(SAY.imp, G.b), 1.9); mood('angry', 2); } if (G.imp > L.imp && !G.mv) { G.impN = (G.impN || 0) + 1; G.tip = []; startAct({ t: 'swap', d: lerp(L.d[0], L.d[1], G.k) }); if (G.impN >= L.impN) { G.imp = 0; G.impW = 0; G.impN = 0; } } }
  } else if (ph === 'bust') { if (G.pt > 2.1) toShoot(); }
  else if (ph === 'shoot') { shotStep(dt); G.exT = (G.exT || 0) + dt; if (G.pt > G.sT + .3) won(G.how); }
  else if (ph === 'win') { if (G.pt > 2.9) nextRound(); }
  else if (ph === 'fail') { if (G.pt > 1.9) finish(false); }
}
const toShoot = () => { G.ph = 'shoot'; G.pt = 0; G.sT = G.how === 'red' ? 2.6 : 1.9; G.ex = msg('toshoot'); G.exT = 0; }, startClose = () => { G.ph = 'close'; G.pt = 0; };
function finish(win) {
  if(trial){
    const n=trialValue(), clear=win&&(trial.kind==='blank'?n<=2:n>=2);
    if(clear){trialSave.clears++;trialSave.save();}
    R={win:clear,at:clock,li:G.li,round:Math.min(3,G.r),value:n};
    mode='result';hot(0);sfx(clear?'win':'paper');return;
  }
  const id = G.L.id; G.left = Math.max(0, G.coin); if (win) G.score += G.left * 20; R = { win, li: G.li, hell: G.L.hell, round: G.r + (win ? 0 : 0), score: G.score, left: win ? G.left : 0, spent: G.spent, loot: G.loot, no: SV.runs + 1 }; for (const k of ['poke', 'blank', 'bust', 'search', 'wrong', 'set', 'bite', 'oar', 'dodge', 'lied', 'hit', 'first', 'newN']) R[k] = G[k];
  R.rec = G.score > (SV.best[id] || 0) && G.score > 0; R.medal = G.L.hell ? (R.round >= 12 ? 3 : R.round >= 7 ? 2 : R.round >= 3 ? 1 : 0) : !win ? 0 : G.left >= 9 ? 3 : G.left >= 5 ? 2 : 1; if (R.rec) SV.best[id] = G.score; SV.medal[id] = Math.max(SV.medal[id] || 0, R.medal); if (G.L.hell) SV.far = Math.max(SV.far || 0, R.round); if (win && G.li < 3 && SV.open < G.li + 1) { SV.open = G.li + 1; R.open = LEVELS[SV.open].n; } SV.runs++; SV.save();
  R.rank = RANKS.find(q => q[1](R))[0]; R.teach = pick(R.wrong >= 3 ? TEACH.wrong : R.hell ? (Math.random() < .5 ? TEACH.hell : TEACH.lose) : win ? TEACH.win : TEACH.lose); R.par = pick(PARENT); R.at = clock; R.jack = G.jack; mode = 'result'; hot(0); sfx(win ? 'win' : 'paper');
  try {
    if (G.li === 0 && !G.tutorial && R.score > 0) window.GameCabinet?.submit('memory-flip', R.score, { board: 'main' });
  } catch {}
}
const L_red = () => G.L.red === undefined ? 2 : G.L.red;

// ---------- 畫面、操作 ----------
const instant = new Set(['grab', 'pause', 'memo']); let selL = Math.min(SV.lv, SV.open), titleT = 0, resT = 0, bookSel = 'robot', tDent = 0;
const scr = fn => { ctx.save(); ctx.translate(-OX, 0); fn(); ctx.restore(); }, Bq = [], KX = [45, 345];
const bal = (s, z, m) => { if (MGI18N.lang === 'en') return wrapText(s, z, m, 900); ctx.font = `900 ${z}px ${FONT}`; const W = ctx.measureText(s).width, n = Math.ceil(W / m); if (n < 2) return [s]; const c = s.search(/[，。！？～](?=.)/); if (n === 2 && c > 0) { const a = s.slice(0, c + 1), b = s.slice(c + 1); if (ctx.measureText(a).width <= m && ctx.measureText(b).width <= m) return [a, b]; } return wrapText(s, z, Math.min(m, W / n + z * .9), 900); };
// 老闆的話：框在頭的右邊，尾巴指向嘴
function bossSay(s, k, x, y, o = {}) { const z = o.z || 16, L = bal(s, z, o.max || 146); ctx.font = `900 ${z}px ${FONT}`; const w = Math.max(...L.map(l => ctx.measureText(l).width)) + 24, h = L.length * z * 1.3 + 15, f = o.fill || '#fff'; ctx.save(); ctx.translate(x, y); ctx.scale(back(k), back(k)); rr(14, -h * .62, w, h, 13); ink(f, 2.8); poly([[16, -5], [-3, 4], [16, 8]]); ctx.fillStyle = f; ctx.fill(); line([[15, -6], [-3, 4], [15, 9]], 2.8, INK); L.forEach((l, i) => T(l, 14 + w / 2, -h * .62 + 7.5 + (i + .5) * z * 1.3, z, { fill: INK })); ctx.restore(); }
// ---------- 天上（老闆叫你看後面） ----------
function skyDraw() {
  const h = VH * .62, k = G.cam ? G.cam.k : 0, t = G.cam ? (G.cam.back ? 1.6 : G.cam.t) : 2; ctx.save(); ctx.translate(-OX, -h); const c = ['#8fdcf0', '#9be3dc', '#2a2f72', '#ffb84a'][G.li], c2 = ['#c4f0fa', '#c9f5ef', '#4a3f9a', '#ffd98a'][G.li]; ctx.fillStyle = c; ctx.fillRect(-bleedX, -60 - bleedY, fullWidth, h + 62 + bleedY); const im = bake('bgsky' + G.li, 390, 300, g => dots(g, -195, -150, 195, 150, 13, c2, (x, y) => (y + 150) / 300 * .95), 1); ctx.drawImage(im.c, -bleedX, h - 300, fullWidth, 300);
  for (let i = 0; i < 4; i++) { const x = ((i * 137 + clock * 9) % (VW + 160)) - 80, y = h * (.2 + (i % 3) * .24); for (const [a, b, r] of [[-22, 4, 14], [0, -5, 19], [23, 4, 14]]) { el(x + a, y + b, r, r * .8); ink('#fff', 2.6); } ctx.fillStyle = '#fff'; ctx.fillRect(x - 24, y - 3, 48, 12); }
  const q = clamp(t / 1.9, 0, 1.2), x = lerp(-90, VW * .5 + 150, q), y = h * .5 + Math.sin(clock * 4) * 9; ctx.save(); ctx.translate(x, y);
  if (k === 0) { line([[-48, 4], [-86, 8]], 2, INK); poly([[-86, -10], [-226, -8], [-214, 8], [-226, 24], [-86, 24]]); ink('#ffd21f', 3); T(msg('skyDraw'), -154, 8, 20, { fill: '#c8202f', max: 132 }); ctx.rotate(-.08); g747(); } else if (k === 1) { ctx.rotate(Math.sin(clock * 5) * .12); el(0, 14, 70, 17); ink('#b9c7cf', 3.4); for (let i = -2; i < 3; i++) { el(i * 25, 17, 6, 6); ink((clock * 6 + i | 0) % 2 ? '#ff5a6e' : '#ffe14d', 2); } ctx.beginPath(); ctx.arc(0, 8, 42, Math.PI, 0); ctx.closePath(); ink('#dfe8ec', 3.4); rr(-9, -46, 18, 12, 4); ink('#2b2b3a', 3); T(msg('skyDraw.2'), 0, -8, 14, { fill: '#7a8a94' }); } else { for (const s of [-1, 1]) { ctx.save(); ctx.scale(s, 1); ctx.rotate(Math.sin(clock * 13) * .3); ctx.beginPath(); ctx.moveTo(34, 0); ctx.quadraticCurveTo(64, -40, 92, -22); ctx.quadraticCurveTo(86, -4, 72, 2); ctx.quadraticCurveTo(66, 16, 34, 16); ctx.closePath(); ink('#fff', 3); ctx.restore(); } ctx.rotate(-.08); rr(-40, -50, 80, 104, 3); ink('#fffdf0', 3.2); T(msg('skyDraw.3'), -14, -34, 14, { fill: INK }); for (let i = 0; i < 4; i++) line([[-30, -4 + i * 13], [i % 2 ? 20 : 30, -4 + i * 13]], 2, '#a9bcc4'); T(msg('skyDraw.4'), 14, -22, 34, { fill: '#e0263a' }); line([[-6, -2], [34, -6]], 3, '#e0263a'); } ctx.restore();
  if (G.cam && !G.cam.back) { const b = 1 + Math.sin(clock * 11) * .05; tag(msg('skyDraw.5'), VW / 2, h * .8, 18 * b, { bg: '#c8202f', fill: '#fff', lw: 3, max: Math.min(VW - 20, 380) }); } ctx.restore();
}
function g747() { ctx.beginPath(); ctx.moveTo(-50, 0); ctx.quadraticCurveTo(-46, -15, -20, -16); ctx.lineTo(34, -16); ctx.quadraticCurveTo(60, -13, 62, 0); ctx.quadraticCurveTo(50, 14, 20, 14); ctx.lineTo(-30, 12); ctx.closePath(); ink('#fff', 3.2); poly([[-48, -6], [-62, -36], [-46, -36], [-26, -14]]); ink('#ff5a6e', 3); poly([[-8, 6], [-30, 34], [-10, 34], [22, 6]]); ink('#ff5a6e', 3); for (let i = 0; i < 4; i++) { el(-18 + i * 14, -5, 4, 4.6); ink('#8fdcf0', 2); } ctx.beginPath(); ctx.moveTo(42, -12); ctx.quadraticCurveTo(54, -9, 57, -3); ctx.lineTo(43, -3); ctx.closePath(); ink('#8fdcf0', 2.4); }
// ---------- 紙盒 ----------
const covB = () => bake('cov' + G.li, cw(), ch(), g => covArt(g, cw() - 6, ch() - 6, G.li), 3), bckB = () => bake('bck' + G.li, cw(), ch(), g => backArt(g, cw() - 6, ch() - 6, G.li), 3), holB = () => bake('hol' + G.li, cw(), ch(), g => holeArt(g, cw() - 6, ch() - 6, G.li), 3);
function cellDraw(c) {
  const w = cw() - 6, h = ch() - 6, s0 = Math.min(w / 47, h / 45, 1.62), wb = c.wob > 0 ? Math.sin(c.wob * 40) * c.wob * .2 : 0; ctx.save(); ctx.translate(c.x, c.y);
  if (c.lift > 0) { el(0, h * .5, w * .46, 7); ctx.fillStyle = 'rgba(30,0,10,.35)'; ctx.fill(); ctx.translate(0, -c.lift * 7); ctx.scale(1 + c.lift * .07, 1 + c.lift * .07); ctx.rotate(Math.sin(clock * 20 + c.id) * .03 * c.lift); }
  if (c.legs) for (const s of [-1, 1]) { const q = Math.sin(clock * 34) * s * 5; line([[s * w * .2, h * .4], [s * w * .22 + q, h * .5 + 13]], 6.4, INK); line([[s * w * .2, h * .4], [s * w * .22 + q, h * .5 + 13]], 3, '#ffd9b5'); el(s * w * .22 + q + 3, h * .5 + 14, 7, 4); ink('#e8283c', 2.4); } ctx.scale(1 + wb, 1 - wb);
  if (c.open) { stamp(holB(), 0, 0); const q = c.ot, z = c.k === 'blank' || c.k === 'gone' ? back(q / .22) : q < .5 ? lerp(.2, 1, back(q / .25)) * (1 + Math.sin(Math.min(1, q / .5) * Math.PI) * .75) : 1, up = c.k === 'blank' ? 0 : Math.sin(Math.min(1, q / .5) * Math.PI) * h * .5; stamp(contImg(c.k), 0, -up, q < .5 && c.k !== 'blank' ? Math.sin(q * 26) * .16 : 0, s0 * z * .86); }
  else { const f = c.show ? 1 : c.face, k = Math.abs(f * 2 - 1); ctx.scale(Math.max(.03, k), 1); if (f > .5) { stamp(bckB(), 0, 0); if (c.k === 'jack') { const p = Math.sin(clock * 9) * .5 + .5; ctx.save(); rr(-w / 2, -h / 2, w, h, 7); ctx.clip(); ctx.rotate(clock * .8); ctx.fillStyle = '#ffe98a'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, w, i * TAU / 8, (i + .5) * TAU / 8); ctx.closePath(); ctx.fill(); } ctx.restore(); rr(-w / 2, -h / 2, w, h, 7); ink(null, 3 + p * 2.6, '#e8283c'); stamp(contImg('jack'), 0, 0, 0, s0 * (1.02 + p * .1)); } else stamp(contImg(c.k), 0, 0, 0, s0 * (c.k === 'blank' ? .74 : .9)); }
    else { stamp(covB(), 0, 0, c.peel ? Math.sin(c.peel * 9) * .1 * c.peel : 0, 1 - c.dent * .05); if (c.dent) { const R = Math.min(w, h) * .33; for (let i = 3; i > 0; i--) { el(0, 1.5, R * c.dent * (.42 + i * .2), R * c.dent * (.38 + i * .19)); ctx.fillStyle = 'rgba(90,0,20,.2)'; ctx.fill(); } for (let i = 0; i < 7; i++) { const a = i * .9 + c.id; line([[Math.cos(a) * R * .55, Math.sin(a) * R * .55], [Math.cos(a + .1) * R * (.7 + c.dent * .55), Math.sin(a + .1) * R * (.7 + c.dent * .55)]], 1.8, 'rgba(90,0,20,.65)'); } } } }
  ctx.restore();
}
function status() { const p = G.ph, L = G.L; if (G.ban) return [G.ban.s, G.ban.c]; if (G.shown && p === 'poke') return null; if (p === 'intro') return [L.hell ? msg('status.format', { count: G.r + 1 }) : msg('status.format.2', { count: G.r + 1, rounds: L.rounds }), '#ffd21f']; if (p === 'show') return [msg('status.format.3', { count: Math.ceil(G.showT - G.pt) }), '#fff']; if (p === 'close' || p === 'shuf') return [G.cam ? msg('status') : G.dark ? msg('status.2') : words('status.3')[G.b], '#fff']; if (p === 'poke') return G.imp > L.imp - 2 ? [msg('status.4'), '#ffd21f'] : [msg('status.5'), '#ffe98a']; if (p === 'fail') return [msg('status.6'), '#fff']; return [msg('status.7'), '#ffd21f']; }
function boxDraw() {
  const by = Y.box, bh = VH - Y.bot - by, id = 'box' + G.li, im = bake(id, 390, bh + 20, g => boxArt(g, G.li, 372, bh, Y.hd, Y.ft), 2.5), in1 = G.ph === 'intro' ? (1 - back(G.pt / .4)) * -320 : 0; ctx.save(); ctx.translate(in1, 0); stamp(im, 195, by + bh / 2); for (const q of [28, 362]) { ctx.save(); ctx.translate(q, by + Y.hd / 2); ctx.rotate(clock * 1.2); starP(ctx, 8.5); ink('#ffd21f', 2); ctx.restore(); }
  T(G.fine, 195, by + bh - Y.ft / 2 - 1, 11.5, { fill: INK, w: 700 });
  ctx.save(); if (G.rot) { const cy = (Y.g + Y.gb) / 2, k = 1 - Math.sin(G.rot) * .34; ctx.translate(195, cy); ctx.scale(k, k); ctx.rotate(G.rot); ctx.translate(-195, -cy); } const A1 = G.cells.slice().sort((a, b) => a.lift - b.lift || a.id - b.id); for (const q of A1) if (!q.open || q.ot > .5) cellDraw(q); for (const q of A1) if (q.open && q.ot <= .5) cellDraw(q); ctx.restore(); ctx.restore();
  if (G.curOn && G.ph === 'poke') { const [x, y] = slotXY(G.cur); rr(x - cw() / 2 + 1, y - ch() / 2 + 1, cw() - 2, ch() - 2, 10); ink(null, 4 + Math.sin(clock * 9), '#fff'); }
}
// 盒子上面那條字，畫在手臂上面才看得到
function headDraw() {
  const by = Y.box; ctx.save(); if (G.ph === 'intro') ctx.translate((1 - back(G.pt / .4)) * -320, 0); const st = status(); if (!st) { const it = ITEM[G.shown.k], q = back((G.shown.T - G.shown.t) / .18); ctx.save(); ctx.translate(195, by + Y.hd / 2 + .5); ctx.scale(1, q); ctx.font = `900 16px ${FONT}`; const w1 = ctx.measureText(it.n).width; ctx.font = `700 15px ${FONT}`; const w2 = ctx.measureText(it.s).width, z = Math.min(1, 316 / (w1 + w2 + 34)); ctx.scale(z, z); const x = -(w1 + w2 + 34) / 2; icon(G.shown.k, x + 11, 0, .62); T(it.n, x + 26, 0, 16, { al: 'left', fill: '#ffd21f', st: INK, lw: 4 }); T(it.s, x + 34 + w1, 0, 15, { al: 'left', fill: '#fff', st: INK, lw: 3.6, w: 700 }); ctx.restore(); } const [s, c] = st || ['', '#fff']; T(s, 195, by + Y.hd / 2 + .5, 18.5, { fill: c, st: INK, lw: 4.6, max: 300 }); if (G.ph === 'show') { rr(60, by + Y.hd - 3, 270, 7, 3); ink('#fff', 2); rr(61, by + Y.hd - 2, 268 * (1 - G.pt / G.showT), 5, 2); ctx.fillStyle = '#e8283c'; ctx.fill(); } ctx.restore();
}
function blockDraw() { const b = G.block; if (!b) return; const q = b.out ? 1 - ease(b.out / .3) : back(b.t / .3), h = (Y.gb - Y.g) * (G.li === 1 ? .52 : .47), w = 236, x = b.s ? 390 - w / 2 + 10 : w / 2 - 10, y = Y.g + h * .62 + (b.s ? h * .5 : 0); ctx.save(); ctx.translate(x + (b.s ? 1 : -1) * (1 - q) * 330, y); ctx.rotate((b.s ? .05 : -.05) + Math.sin(clock * 5) * .012); rr(-w / 2, -h / 2 - 6, w, h + 12, 3); ink('#f3efe2', 3); T(msg('blockDraw'), -w / 2 + 54, -h / 2 + 12, 19, { fill: INK }); T(msg('blockDraw.2'), w / 2 - 50, -h / 2 + 12, 11, { fill: '#7a6a60', w: 700 }); line([[-w / 2 + 8, -h / 2 + 25], [w / 2 - 8, -h / 2 + 25]], 2, INK); T(msg('blockDraw.3'), 0, -h / 2 + 41, 16.5, { fill: '#c8202f', max: w - 20 }); for (let i = 0; i * 9 < h - 66; i++) for (const s of [-1, 0]) line([[s * w / 2 + 12, -h / 2 + 58 + i * 9], [s * w / 2 + w / 2 - 12, -h / 2 + 58 + i * 9]], 3, '#cfc8b8'); ctx.restore();
  // 報紙底下有東西在動
  if (G.mv) for (const m of G.mv.L) { const c = m[0]; if (Math.abs(c.x - x) < w / 2 - 14 && Math.abs(c.y - y) < h / 2) { el(c.x, c.y, cw() * .4, ch() * .36); ctx.fillStyle = 'rgba(60,40,30,.13)'; ctx.fill(); ctx.strokeStyle = 'rgba(60,40,30,.35)'; ctx.lineWidth = 2.4; ctx.stroke(); } } }
function armsDraw(front) {
  const B = BOSS[G.b], sh = B.sh, S = Y.bs, P = i => [Y.bx + sh[i % 2] * S, Y.by + sh[2] * S]; const one = (i, o = {}) => { const h = G.H[i]; if (!h || !h.on) return; const [sx, sy] = o.from || P(i), gold = h.pose === 'gold'; arm(ctx, sx, sy, h.x, h.y, { skin: B.skin, slv: B.slv, sc: B.sc, bend: i % 2 ? 1 : -1, ring: G.b === 1 && i === 0, w: 15 * S, hs: 1.04 * S, ...o, pose: gold ? 'fist' : h.pose === 'dust' ? 'grab' : h.pose, gold }); if (h.pose === 'dust') { ctx.save(); ctx.translate(h.x + 2, h.y + 16); ctx.rotate(Math.sin(clock * 20) * .3); rr(-19, -5, 38, 22, 5); ink('#8fe0d0', 2.6); for (const q of [-9, 0, 9]) line([[q, -2], [q, 14]], 2, '#4fb0a0'); ctx.restore(); if (Math.random() < .3) spark(h.x, h.y + 20, 1, ['#fff', '#e8dcc8'], { v: 60, r: 4 }); } };
  if (G.b === 3) { one(2, { from: [Y.bx - 30 * S, Y.by + 62 * S], bend: -1, slv: .5 }); one(3, { from: [Y.bx + 34 * S, Y.by + 62 * S], bend: 1, slv: .5 }); } one(0); one(1); if (G.b === 2) { const h = G.H[2], home = h.pose === 'open' && Math.abs(h.y - (Y.by + 74 * S)) < 6; if (!home) one(2, { from: [Y.bx + 3 * S, Y.by + 76 * S], skin: '#f6d2ab', slv: .16, sc: '#4fb7e8', w: 10, hs: .8, bend: 1 }); }
}
function bossDraw() { const s = G.st, hid = G.stolen, m = s && s.ph === 'tell' ? 'smug' : G.mood; ctx.save(); ctx.translate(Y.bx + (G.wrongT > 0 ? Math.sin(G.wrongT * 50) * 3 : 0), Y.by); ctx.scale(Y.bs, Y.bs); bossArt(ctx, G.b, { t: clock, mood: m, talk: G.say ? 1 : 0, look: G.ph === 'poke' ? .5 : s ? -.8 : Math.sin(clock * .9) * .5, wig: G.wig, hid, sweat: s && s.ph === 'take' || G.ph === 'win', apron: s && G.b === 2, tilt: Math.sin(clock * 1.3) * .02 }); if (s && s.ph === 'tell' && G.b === 2) for (let i = 0; i < 3; i++) { const q = (clock * 1.6 + i / 3) % 1; T(i % 2 ? '♪' : '♫', 40 + q * 40, 10 - q * 46, 17, { fill: '#ffe14d', st: INK, lw: 4 }); } if (hid) { const per = [1.5, 2, 2.6, 2.8][G.li], q = (G.hidT % per) / .5; if (q < 1) { const h = BOSS[G.b].hide; ctx.save(); ctx.translate(h[0] + 14, h[1] - 4); ctx.rotate(q * 2); const z = Math.sin(q * Math.PI) * 15; starP(ctx, z + .1, z * .3, 4); ink('#fff', 2, '#ffb520'); ctx.restore(); } } ctx.restore(); }
// ---------- 下面：弟弟妹妹、銅板、抓 ----------
function coinRow(x, y, n) { const k = Math.min(n, 9), gap = 12.5, w = Math.max(54, k * gap + 46); rr(x - w / 2, y - 13, w, 26, 13); ink(n <= 2 && Math.sin(clock * 9) > 0 ? '#a3182a' : '#2a1712', 2.4, '#fff3d0'); for (let i = 0; i < k; i++) coin(x - w / 2 + 15 + i * gap, y, 10.5); T('×' + n, x + w / 2 - 19, y + .5, 17, { fill: n <= 2 ? '#ff9aa8' : '#ffe98a' }); }
function kidsDraw() { const y = VH - 52, ks = G.ks; [0, 1].forEach(k => { const lo = G.lolly[k], tip = G.tip.find(t => t.k === k && t.t > 0), pt = G.point > 0 && !lo; ctx.save(); ctx.translate(KX[k], y + (ks[k].m === 'happy' ? -Math.abs(Math.sin(clock * 10)) * 6 : 0)); ctx.scale(k ? -1 : 1, 1); kidArt(ctx, k, { t: clock + k, mood: ks[k].m, talk: G.kid[k] ? 1 : 0, lolly: lo, look: .4 }); ctx.restore(); if (tip || pt) { const c = tip ? G.cells.find(c => c.i === tip.i) : null, tx = c ? c.x : Y.bx, ty = c ? c.y : Y.by, a = Math.atan2(ty - y, tx - KX[k]); ctx.save(); ctx.translate(KX[k] + (k ? -34 : 34), y - 2 + Math.sin(clock * 9) * 2); ctx.rotate(a - Math.PI / 2); ctx.scale(.86, .86); hand(ctx, 'point', k ? '#f8d3b0' : '#eebd8e'); ctx.restore(); } if (lo && G.ph !== 'win') { rr(KX[k] - 34, VH - 20, 68, 18, 5); ink('#b8124f', 1.8); T(msg('kidsDraw'), KX[k], VH - 10.5, 13, { fill: '#fff' }); } }); }
function tipsDraw() { for (const t of G.tip) { if (t.t <= 0) continue; const [x, y] = slotXY(t.i), k = back(t.t / .25), c = t.k ? '#ff7fb0' : '#4fb7e8', s = Math.sin(clock * 8) * 2; ctx.save(); ctx.setLineDash([9, 6]); ctx.lineDashOffset = -clock * 30; rr(x - cw() / 2 + 2 - s, y - ch() / 2 + 2 - s, cw() - 4 + s * 2, ch() - 4 + s * 2, 10); ink(null, 7, INK); ink(null, 3.6, c); ctx.setLineDash([]); ctx.translate(x + (t.k ? 1 : -1) * (cw() / 2 - 9), y - ch() / 2 + 7); ctx.scale(k, k); el(0, 0, 14, 14); ink(c, 2.6); ctx.scale(.62, .62); headArt(ctx, { skin: '#f6d2ab', hair: t.k ? 'pony' : 'cap', hc: '#3a221c', capc: '#ffd21f', mood: G.lolly[t.k] ? 'smug' : 'ok', t: clock }); ctx.restore(); } }
function kidBub() { [0, 1].forEach(k => { const b = G.kid[k]; if (b) bubble(bal(b.s, 14, 106).join('\n'), KX[k] + OX, VH - 84, { size: 14, max: 140, dir: k ? -.6 : .6, k: (b.T - b.t) / .15, fill: k ? '#ffe9f1' : '#e4f6ff' }); }); }
function gunArt(g, id) { if (id === 'water') { rr(-9, -34, 18, 30, 4, g); ink('#ff7a3c', 3, INK, g); rr(-5, -46, 10, 14, 2, g); ink('#ffd21f', 2.6, INK, g); rr(-15, -8, 30, 20, 6, g); ink('#3fb7c9', 3, INK, g); rr(-7, 8, 14, 22, 4, g); ink('#ff7a3c', 3, INK, g); el(0, -18, 4, 8, 0, g); g.fillStyle = '#bfeaf5'; g.fill(); } else if (id === 'band') { line([[0, 30], [0, 4], [-15, -20]], 11, INK, g); line([[0, 4], [15, -20]], 11, INK, g); line([[0, 30], [0, 4], [-15, -20]], 6, '#c98a4e', g); line([[0, 4], [15, -20]], 6, '#c98a4e', g); line([[-15, -20], [0, 2], [15, -20]], 4, '#e8283c', g); } else if (id === 'powder') { rr(-14, -20, 28, 48, 6, g); ink('#a8e6d8', 3, INK, g); rr(-10, -32, 20, 14, 4, g); ink('#fff', 3, INK, g); T(msg('gunArt'), 0, 5, 18, { fill: '#1f8a7a' }, g); for (const q of [-4, 0, 4]) { el(q, -26, 1.4, 1.4, 0, g); g.fillStyle = INK; g.fill(); } } else { el(0, 4, 20, 22, 0, g); ink('#ff6fa3', 3, INK, g); poly([[-6, -18], [0, -26], [6, -18]], g); ink('#ff6fa3', 2.6, INK, g); el(-7, -4, 4, 7, .4, g); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); } }
// ---------- 遊戲中 ----------
function hud() {
  rr(8, 9, 128, 29, 14); ink('#2a1712', 2.6, '#fff3d0'); const hell = G.L.hell; if (hell) T(msg('hud.format', { count: G.r + 1 }), 72, 24, 17, { fill: '#ffd21f' }); else { for (let i = 0; i < (trial?3:5); i++) { el(26 + i * 23, 23.5, 8.6, 8.6); ink(i < G.r || i === G.r && G.ph === 'win' ? '#ffd21f' : i === G.r ? '#d3233c' : '#5b4038', 2); T(i < G.r || i === G.r && G.ph === 'win' ? msg('hud') : String(i + 1), 26 + i * 23, 24, 11, { fill: i < G.r ? '#a81420' : '#fff' }); } }
  rr(144, 9, 118, 29, 14); ink('#2a1712', 2.6, '#fff3d0'); T(trial?trialLabel():msg('hud.format.2', { score: G.score }), 203, 24, 16.5, { fill: '#fff', max: 104 }); if (G.bust + G.search) { rr(270, 9, 64, 29, 14); ink('#c8202f', 2.6, '#fff3d0'); T(msg('hud.format.3', { search: G.bust + G.search }), 302, 24, 15, { fill: '#ffe98a' }); }
}
function hintHand(x, y, s = 1) { const b = Math.abs(Math.sin(clock * 6)) * 10; ctx.save(); ctx.translate(x, y + 6 + b); ctx.scale(s, s); finger(ctx, .3); ctx.restore(); }
function tutor() {
  if (G.li || G.over) return; const j = G.cells.find(c => c.k === 'jack'); if (G.r === 0 && G.ph === 'show' && G.pt > .5) { const [x, y] = slotXY(j.i); hintHand(x, y + 8, 1); }
  if (G.r === 0 && G.ph === 'poke' && !G.pk && G.pt > 1.2) { const c = j && !j.mov ? j : null; if (c && !SV.tut.done) hintHand(c.x, c.y + 6); }
  const s = G.st; if (s && s.tut && s.ph === 'take') { tag(msg('tutor'), 195, (s.y || 0) > (Y.g + Y.gb) / 2 ? Y.g + 26 : Y.gb - 30, 20 + Math.sin(clock * 16), { bg: '#c8202f', fill: '#fff', lw: 3, max: 350 }); el(s.x || 195, (s.y || 300) + 6, 34 + Math.sin(clock * 18) * 5, 34 + Math.sin(clock * 18) * 5); ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 6; ctx.stroke(); }
}
function playDraw(dt) {
  if (G.ph === 'bust') return bustDraw(); if (G.ph === 'shoot') return shootDraw(); shakeOn(); const im = bgImg(G.li); ctx.save(); ctx.translate(0, G.camY); ctx.drawImage(im.c, -bleedX - sceneMargin, -bleedY - sceneMargin, im.w, im.h); ctx.translate(OX, 0); if (G.camY > 1) skyDraw(); sideKids(); bossDraw(); boxDraw(); blockDraw();
  if (G.dark > 0) { const a = G.ph === 'shuf' ? (Math.sin(clock * 9) > .35 ? .12 : .74) : 0; ctx.fillStyle = `rgba(14,6,34,${a})`; ctx.fillRect(-OX - bleedX, Y.box, fullWidth, fullHeight); if (a > .5) { rr(150, Y.box - 24, 90, 20, 3); ink('#1f8a4a', 2.4); T(msg('playDraw'), 195, Y.box - 13.5, 13, { fill: '#eaffdf' }); } }
  armsDraw(); headDraw(); tipsDraw(); kidsDraw(); const bx = 113, bw = 164, by = VH - 66, ph = G.ph; coinRow(195, VH - 88, Math.max(0, G.coin)); ctx.restore(); ctx.save(); ctx.translate(OX, 0); if (G.camY < 30) scr(() => { if (ph === 'intro' || ph === 'show' || ph === 'close') button('memo', OX + bx, by, bw, 52, msg('button.memo'), { size: 24, fill: '#2fae7a', dk: '#176044', off: ph !== 'show' || G.pt < .5 }); else { const hot1 = G.st && G.st.ph === 'take' && (G.li === 0 || Math.sin(clock * 24) > 0); button('grab', OX + bx, by, bw, 52, G.cam && !G.cam.back ? msg('playDraw.2') : ph === 'poke' ? msg('playDraw.3') : msg('playDraw.4'), { size: 27, fill: hot1 && G.li === 0 ? (Math.sin(clock * 24) > 0 ? '#ffd21f' : '#ff3b4e') : '#e8283c', dk: '#8a1220', off: G.over || G.wrongT > 0 }); } });
  if (G.agong) { const a = G.agong, q = clamp((2.2 - a.t) / .2, 0, 1) * clamp(a.t / .2, 0, 1); ctx.save(); ctx.translate(195, VH - Y.bot + 21); ctx.scale(q, q); rr(-134, -21, 268, 42, 12); ink('#fff6df', 3); ctx.save(); ctx.translate(-110, 3); headArt(ctx, { ...FOLKS.agong, mood: 'happy', t: clock }); ctx.restore(); T(a.s, 20, -8.5, 15, { fill: INK, max: 216 }); for (let i = 0; i < a.n; i++) coin(-12 + i * 17, 10.5, 8); T(msg('playDraw.format', { n: a.n }), 60, 10.5, 14, { fill: '#c8202f' }); ctx.restore(); }
  if(!trial)tutor(); if (G.camY <= 60) hud(); if (G.say && !(G.cam && G.camY > 60)) bossSay(G.say.s, (G.say.T - G.say.t) / .15, Y.bx + 54 * Y.bs, Y.by + 6, { fill: G.mood === 'angry' ? '#ffe0dc' : '#fff', max: 390 - Y.bx - 54 * Y.bs - 46 }); ctx.restore(); if (G.cam && G.camY > 60) { ctx.save(); ctx.translate(OX, 0); hud(); ctx.restore(); } kidBub(); ctx.save(); ctx.translate(OX, 0); fxDraw(); ctx.restore();
  if (G.ph === 'win') winDraw(); if (G.ph === 'fail') { ctx.fillStyle = `rgba(30,6,20,${clamp(G.pt, 0, .45)})`; ctx.fillRect(-bleedX, -bleedY, fullWidth, Y.box + bleedY); T(msg('playDraw.5'), CX, Y.by, 46 * back(G.pt / .3), { fill: '#ffd21f', st: INK, lw: 13 }); if (G.stolen) T(msg('playDraw.6'), CX, Y.by + 42, 20, { fill: '#fff', st: INK, lw: 6 }); else T(msg('playDraw.7'), CX, Y.by + 42, 20, { fill: '#fff', st: INK, lw: 6 }); }
  ctx.save(); ctx.globalAlpha = 1; pauseBtn(VW - 50 - Math.max(0, OX - 60), 4); { const u = UI[UI.length - 1]; u.x -= 4; u.y -= 2; u.w += 8; u.h += 8; } ctx.restore(); shakeOff();
}
// 桌機兩邊排隊的小孩
function sideKids() { if (OX < 150) return; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, k = i >> 1, x = 195 + s * (262 + k * 88), y = VH - 28 + k * 5; if (x < -OX - 30 || x > VW - OX + 30) continue; ctx.save(); ctx.translate(x, y); ctx.scale(2.1 * -s, 2.1); folk(ctx, { ...FOLKS[i % 4 < 2 ? 'student' : 'girl'], hair: ['buzz', 'pony', 'cap', 'short', 'spike', 'long'][i], capc: '#ffd21f', skin: ['#f6cfa9', '#e6b183', '#f2c39a'][k], t: clock + i, mood: G.ph === 'win' ? 'happy' : G.stolen ? 'shock' : ['ok', 'smug', 'angry', 'ok', 'sleepy', 'ok'][i], look: .5, armR: i === 2 ? -1 + Math.sin(clock * 8) * .2 : undefined }); ctx.restore(); if (Math.floor(clock / 2.4) % 6 === i) bubble(words('sideKids')[i], x, y - 168, { size: 15, max: 150, k: (clock % 2.4) / .2 }); } }
// ---------- 抓到了 ----------
const tone2 = (c1, c2, x, y, sp = .12) => { ctx.fillStyle = c1; fillScreen(-30, -30, VW + 60, VH + 60); rays(x, y, c1, c2, clock * sp, 18); const im = bake('bgtone' + Math.ceil(VW), VW, VH, g => dots(g, -VW / 2, -VH / 2, VW / 2, VH / 2, 13, 'rgba(255,255,255,.5)', (a, b) => Math.hypot(a / VW, b / VH) * 1.3 - .35), 1); ctx.drawImage(im.c, -bleedX, -bleedY, fullWidth, fullHeight); };
function bustDraw() {
  shakeOn(); const t = G.pt, cy = VH * .43, R = Math.min(142, VW * .4), k = back(t / .25); tone2('#e8283c', '#ff5a5a', CX, cy, .5); for (let i = 0; i < 26; i++) { const a = i * TAU / 26, r = R + 34 + hs(i + (clock * 14 | 0)) * 50; line([[CX + Math.cos(a) * r, cy + Math.sin(a) * r], [CX + Math.cos(a) * (VW + 300), cy + Math.sin(a) * (VW + 300)]], 5 + hs(i) * 6, '#7a0f1c'); }
  ctx.save(); ctx.translate(CX, cy); ctx.scale(k, k); ctx.save(); ctx.rotate(.8); rr(R - 6, -17, 130, 34, 15); ink('#ffd21f', 5); rr(R + 8, -17, 16, 34, 4); ink('#c8202f', 4); ctx.restore(); el(0, 0, R + 11, R + 11); ink('#ffd21f', 5); el(0, 0, R, R); ink('#ffe9c4', 4.4); ctx.save(); el(0, 0, R - 2, R - 2); ctx.clip(); ctx.save(); ctx.translate(-10, G.b === 3 ? -34 : -6); ctx.scale(1.5, 1.5); bossArt(ctx, G.b, { t: clock, mood: 'shock', sweat: 1, look: -.6, talk: t > .5 ? 1 : 0, wig: G.how === 'late' ? .8 : 0, tilt: Math.sin(clock * 30) * .015 }); ctx.restore(); arm(ctx, 170, 150, 66 + Math.sin(clock * 34) * 3, 56, { skin: BOSS[G.b].skin, slv: .3, sc: BOSS[G.b].sc, w: 34, hs: 2.3, pose: 'fist', gold: 1, bend: -1, straight: 1 }); el(-R * .45, -R * .5, 28, 14, -.7); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); ctx.restore(); ctx.restore();
  T(G.how === 'red' ? msg('bustDraw') : msg('bustDraw.2'), CX, cy - R - 64, 66 * back(t / .2), { fill: '#ffd21f', st: INK, lw: 18, max: VW - 24 }); T(G.how === 'red' ? msg('bustDraw.3') : msg('bustDraw.format', { count: words('bustDraw.locations')[G.b] }), CX, cy - R - 20, 20, { st: INK, lw: 6 });
  if (t > .45) { const L = bal(G.ex, 23, Math.min(VW - 60, 330)), w = Math.min(VW - 26, 340), h = L.length * 30 + 24, y = cy + R + 34; ctx.save(); ctx.translate(CX, y); ctx.scale(back((t - .45) / .2), back((t - .45) / .2)); poly([[-16, 3], [4, -30], [16, 3]]); ink('#fff', 3.4); rr(-w / 2, 0, w, h, 18); ink('#fff', 3.4); ctx.fillStyle = '#fff'; ctx.fillRect(-14, -2, 28, 8); L.forEach((l, i) => T(l, 0, 27 + i * 30, 23, { fill: INK })); ctx.restore(); }
  if (t > .7) T(msg('bustDraw.4'), CX, VH - 34, 18, { fill: '#ffe98a', st: INK, lw: 5.4 }); ctx.save(); fxDraw(); ctx.restore(); shakeOff();
}
function shootDraw() {
  shakeOn(); const bx = bossX() + CX - 195, by = bossY(), li = G.li; tone2(['#ffd21f', '#ff9ec4', '#3a3f9a', '#ff9a3c'][li], ['#ffe26a', '#ffb8d4', '#5058b8', '#ffb85a'][li], CX, by, .3); const S = 1.75, W = G.wet > 0, fl = G.wigF || 0; ctx.save(); ctx.translate(bx, by); ctx.scale(S, S); const arms = f => { for (const s of [-1, 1]) arm(ctx, s * 42, 56, s * 58 + Math.sin(clock * 17 + s) * 8, W && f ? -4 : 18 + Math.cos(clock * 15) * 7, { skin: BOSS[G.b].skin, slv: BOSS[G.b].slv, sc: BOSS[G.b].sc, bend: s, pose: 'open', w: 15, hs: -1 }); }; bossArt(ctx, G.b, { t: clock, mood: W ? 'dead' : 'scared', talk: G.exT < 1 ? 1 : 0, wet: G.rh ? .9 : 0, wc: GUNS[SV.gun].id === 'powder' ? '#fff' : GUNS[SV.gun].id === 'band' ? '#ffb52e' : 0, wig: fl * (G.b === 3 ? .45 : 1.5), tilt: W ? Math.sin(clock * 40) * .08 : 0 }); arms(1); ctx.restore();
  { const ty = VH * .4 + 178, c = PAL[li]; ctx.fillStyle = c.head; ctx.fillRect(-30 - bleedX, ty, fullWidth + 60, fullHeight); ctx.fillStyle = INK; ctx.fillRect(-30 - bleedX, ty, fullWidth + 60, 4); ctx.fillStyle = c.box; ctx.fillRect(-30 - bleedX, ty + 4, fullWidth + 60, 15); ctx.fillStyle = INK; ctx.fillRect(-30 - bleedX, ty + 19, fullWidth + 60, 3); T(msg('shootDraw'), CX, ty + 52, 26, { fill: '#ffd21f', st: INK, lw: 6 }); } T(msg('shootDraw.2'), CX, 50, 44 + Math.sin(clock * 14) * 3, { fill: '#fff', st: INK, lw: 13, max: VW - 24 }); bar(CX - 110, 82, 220, 24, 1 - G.pt / G.sT, '#ff5a6e'); T(msg('shootDraw.format', { rh: G.rh }), CX, 94.5, 19, { fill: '#ffe14d', st: INK, lw: 6 });
  const last = G.shots[G.shots.length - 1], ax = last ? last.x : bx, a = Math.atan2(VH - 40 - by, ax - CX) * -1 + Math.PI / 2; ctx.save(); ctx.translate(CX, VH - 46 + (last && last.t < .1 ? 9 : 0)); ctx.rotate(clamp(a, -.7, .7)); ctx.scale(2.5, 2.5); gunArt(ctx, GUNS[SV.gun].id); ctx.save(); ctx.translate(2, 17); ctx.rotate(-1.5); hand(ctx, 'fist', '#ffd9b5'); ctx.restore(); ctx.restore();
  for (const s of G.shots) { const q = Math.min(1, s.t / .15), x = lerp(CX, s.x, q), y = lerp(VH - 110, s.y, q); if (s.t < .16) { if (s.g === 'water') { line([[lerp(CX, s.x, Math.max(0, q - .6)), lerp(VH - 110, s.y, Math.max(0, q - .6))], [x, y]], 17, INK); line([[lerp(CX, s.x, Math.max(0, q - .6)), lerp(VH - 110, s.y, Math.max(0, q - .6))], [x, y]], 11, '#8fdcf5'); } else if (s.g === 'band') { el(x, y, 13, 7, clock * 20); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#ff9a3c'; ctx.stroke(); } else { el(x, y, 17, 17); ink(s.g === 'powder' ? '#fff' : '#ff6fa3', 3.4); } } else if (s.ok) { const z = (s.t - .15) / .27; ctx.globalAlpha = 1 - z; ctx.save(); ctx.translate(s.x, s.y); starP(ctx, 46 * (.6 + z), 24 * (.6 + z), 9); ink(s.g === 'powder' ? '#fff' : s.g === 'band' ? '#ffd21f' : '#bfeefc', 3.4); ctx.restore(); ctx.globalAlpha = 1; } }
  if (G.ex && G.exT < 1.1) bubble(G.ex, clamp(bx + 60, 120, VW - 120), Math.max(166, by - 92 * 1.2), { size: 20, max: 230, k: G.exT / .12 }); fxDraw(); shakeOff();
}
// ---------- 中大獎 ----------
function winDraw() {
  const t = G.pt, J = JACK[G.jack], a = clamp(t * 4, 0, 1); ctx.save(); ctx.globalAlpha = a; tone2('#ffb520', '#ffd95a', CX, VH * .43, .35); ctx.globalAlpha = 1; const w = Math.min(VW - 36, 340), y = VH * .43, k = back(t / .3), rv = clamp((t - .95) / .22, 0, 1), sx = Math.abs(1 - rv * 2); T(msg('winDraw'), CX, y - 206, 68 * k, { fill: '#e8283c', st: '#fff', lw: 12 }); ctx.save(); ctx.translate(CX, y + 4); ctx.scale(k, k); panel(-w / 2, -150, w, 304, { fill: '#fffdf0', r: 20 }); T(J.n, 0, -120, 27, { fill: INK, max: w - 30 }); line([[-w / 2 + 24, -98], [w / 2 - 24, -98]], 2, 'rgba(200,32,47,.4)'); ctx.save(); ctx.translate(0, -8); ctx.scale(Math.max(.04, sx), 1); if (rv < .5) { rr(-72, -66, 144, 136, 12); ink('#e8283c', 4); ctx.save(); rr(-70, -64, 140, 132, 11); ctx.clip(); ctx.fillStyle = '#ffd21f'; ctx.fillRect(-13, -66, 26, 140); ctx.fillRect(-72, -16, 144, 26); ctx.restore(); el(0, -3, 27, 27); ink('#fff', 3.4); T(msg('winDraw.2'), 0, -2, 36, { fill: '#e8283c' }); } else { ctx.rotate(Math.sin(clock * 5) * .05); ctx.scale(3.1, 3.1); itemArt(ctx, G.jack); } ctx.restore(); if (rv >= .5) { const L = J.lines; L.forEach((l, i) => T(l, 0, 88 + i * 25, 19, { fill: i ? '#c8202f' : INK, max: w - 24 })); } else T(msg('winDraw.3'), 0, 98, 19, { fill: '#8a7060' }); ctx.restore(); if (G.nw && rv > .5) { ctx.save(); ctx.translate(CX + w / 2 - 26, y - 146); ctx.rotate(.18); tag(msg('winDraw.4'), 0, 0, 18, { bg: '#ff4d8d', fill: '#fff', lw: 3 }); ctx.restore(); }
  T({ red: msg('winDraw.format', { winV: G.winV }), late: msg('winDraw.format.2', { winV: G.winV }), poke: G.firstP ? msg('winDraw.format.3', { winV: G.winV }) : msg('winDraw.format.4', { winV: G.winV }) }[G.how], CX, y + 186, 21, { fill: '#fff', st: INK, lw: 6.5, max: VW - 20 }); if (t > .5) { ctx.save(); ctx.translate(CX - 128, VH - 60); ctx.scale(1.12, 1.12); bossArt(ctx, G.b, { t: clock, mood: 'sad', talk: G.say ? 1 : 0, look: .6, wig: G.how === 'poke' ? 0 : .9 }); ctx.restore(); if (G.say) bossSay(G.say.s, 1, CX - 128 + 62, VH - 52, { max: 190, z: 17 }); } fxDraw(); ctx.restore();
}
// ---------- 標題 ----------
function titleScene(b, S) {
  const li = selL; ctx.save(); const cy = b; ctx.translate(CX, cy); ctx.scale(S, S);
  // 背後藏不住的大娃娃
  ctx.save(); ctx.translate(92, -196 + Math.sin(clock * 7) * 2); ctx.rotate(.2 + Math.sin(clock * 7) * .03); ctx.scale(3.3, 3.3); itemArt(ctx, 'bigdoll'); ctx.translate(2, -15); ctx.rotate(-.1); ticket(ctx, .56); ctx.restore();
  ctx.save(); ctx.translate(-38, -196); ctx.scale(1.22, 1.22); bossArt(ctx, li, { t: clock, mood: tDent > .6 ? 'shock' : 'scared', sweat: 1, look: .7, talk: Math.floor(clock / 2.6) % 2, tilt: Math.sin(clock * 24) * .008 }); ctx.restore(); arm(ctx, 10, -134, 112, -112, { skin: BOSS[li].skin, slv: BOSS[li].slv, sc: BOSS[li].sc, w: 18, hs: 1.25, pose: 'grab', bend: .4 });
  // 紙盒
  ctx.save(); ctx.translate(0, 4); const P = PAL[li]; const im = bake('box-t' + li, 350, 250, g => { boxArt(g, li, 336, 196, 38, 8); T(msg('titleScene'), 0, -78, 23, { fill: '#ffd21f', st: INK, lw: 5.4, max: 176 }, g); }, 3); stamp(im, 0, 0); const wc = 78, hc = 69; for (let i = 0; i < 8; i++) { const x = -117 + (i % 4) * wc, y = -20 + (i >> 2) * hc, hole = i === 0 || i === 5, tgt = i === 6; ctx.save(); ctx.translate(x, y); if (hole) { holeB(li, wc, hc); stamp(contImg(i ? 'teeth' : 'blank'), 0, 0, 0, i ? 1.2 : 1.05); } else { const q = bake('covt' + li, wc, hc, g => covArt(g, wc - 6, hc - 6, li), 3); stamp(q, 0, 0, 0, tgt ? 1 - tDent * .05 : 1); if (tgt) for (let k = 3; k > 0; k--) { el(0, 2, 24 * tDent * (.42 + k * .2), 22 * tDent * (.4 + k * .2)); ctx.fillStyle = 'rgba(90,0,20,.22)'; ctx.fill(); } } ctx.restore(); } ctx.restore();
  arm(ctx, -88, -134, -128, -92, { skin: BOSS[li].skin, slv: BOSS[li].slv, sc: BOSS[li].sc, w: 18, hs: 1.25, pose: 'open', bend: -.7 });
  // 巨大的手指
  tDent = .5 + .5 * Math.sin(clock * 3); ctx.save(); ctx.translate(42 + (1 - tDent) * 9 + Math.sin(clock * 31) * .7, 52 + (1 - tDent) * 3); ctx.rotate(-1.22); ctx.scale(1.5, 1.5); finger(ctx, 1); ctx.restore(); ctx.restore();
}
const holeB = (li, w, h) => stamp(bake('holt' + li, w, h, g => holeArt(g, w - 6, h - 6, li), 3), 0, 0);
const TSAY = words('tsay');
// 尾巴在右邊的對話框，標題畫面專用
function sideSay(s, x, y, k) { const L = s.split('/'), z = 14.5; ctx.font = `900 ${z}px ${FONT}`; const w = Math.max(...L.map(l => ctx.measureText(l).width)) + 14, h = L.length * z * 1.35 + 14; ctx.save(); ctx.translate(Math.max(x, w + 14), y); ctx.scale(back(k), back(k)); rr(-10 - w, -h / 2, w, h, 12); ink('#fff', 2.8); poly([[-12, 0], [6, 12], [-12, 13]]); ctx.fillStyle = '#fff'; ctx.fill(); line([[-11, -1], [6, 12], [-11, 14]], 2.8, INK); L.forEach((l, i) => T(l, -10 - w / 2, -h / 2 + 7.5 + (i + .5) * z * 1.35, z, { fill: INK })); ctx.restore(); }
function title(dt) {
  titleT += dt; const L = LEVELS[selL], lk = selL > SV.open, li = selL, py = VH - 222, wide = OX > 150, S = VH < 740 ? .95 : Math.min(1.2, .95 + (VH - 740) * .0024), b = py - 92 * S - 6; tone2(['#ff5a6e', '#f08ac0', '#3a3f9a', '#ff9a3c'][li], ['#ff7383', '#f7a3cf', '#4d54b5', '#ffb452'][li], CX, b - 130); if (wide) titleSide(); titleScene(b, S);
  logo(msg('title.logo'), CX + 10, 62 + (S - .95) * 60, 84 * Math.min(1.1, S + .05), titleT, { fill: '#ffd21f', mid: '#fff', edge: '#8a0f22', max: Math.min(VW - (MGI18N.lang === 'en' ? 36 : 18), 420) }); const sy = b - 206 * S; { const q = clock % 5.2; if (q < 4.2) { const s = TSAY[Math.floor(clock / 5.2) % 4]; sideSay(s, Math.max(104, CX - 77 * S - 6), b - 146 * S, q / .2); } }
  const w = 262, m = SV.medal[L.id] || 0; panel(CX - w / 2, py, w, 80, { fill: lk ? '#cfc4b8' : '#fffdf0' }); T(lk ? msg('locked') : L.n, CX, py + 20, 23, { fill: lk ? '#7a6f64' : '#c8202f', max: w - 20 }); T(lk ? msg('title.format', { n: LEVELS[selL - 1].n }) : L.sub, CX, py + 43, 14, { fill: '#5b4038', w: 700, max: w - 16 }); if (!lk) { const bs = SV.best[L.id]; T(bs ? (L.hell ? msg('title.format.2', { count: (SV.far || 0) + 1, bs }) : msg('title.format.3', { bs })) : msg('title.2'), CX - 30, py + 64, 13.5, { fill: '#8a3a4a', max: 170 }); for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(CX + 74 + i * 20, py + 64); starP(ctx, 9); ink(i < m ? '#ffd21f' : '#e2d6c4', 1.8, i < m ? INK : '#b8a898'); ctx.restore(); } }
  button('prev', CX - w / 2 - 51, py + 16, 46, 50, '◀', { fill: '#fff3d6', dk: '#b59a6a', col: INK, nost: 1, off: selL === 0 }); button('next', CX + w / 2 + 5, py + 16, 46, 50, '▶', { fill: '#ffd21f', dk: '#b5801a', col: INK, nost: 1, off: selL === 3 });
  button('go', CX - 174, VH - 132, 170, 58, lk ? msg('title.3') : msg('title.4'), { size: 27, off: lk, fill: '#e8283c', dk: '#8a1220' }); button('trial', CX + 4, VH - 132, 170, 58, msg('trial.title'), {size:20,fill:'#2fae7a',dk:'#176044'}); const bw = 114; button('home', CX - 182, VH - 67, bw, 46, msg('button.home'), { fill: '#7a5a8a', dk: '#4a3258', size: 16 }); button('book', CX - 57, VH - 67, bw, 46, msg('title.format.4', { count: gotN(), length: ALLK.length }), { fill: '#2fae7a', dk: '#176044', size: 16 }); button('sound', CX + 68, VH - 67, bw, 46, SV.sound ? msg('title.5') : msg('title.6'), { fill: '#3f8fd9', dk: '#235a90', size: 16 });
}
function titleSide() { for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, k = i >> 1, x = CX + s * (268 + k * 96), y = VH - 30 + k * 6; if (x < -20 || x > VW + 20) continue; ctx.save(); ctx.translate(x, y); ctx.scale(-s * 2.3, 2.3); folk(ctx, { ...FOLKS[i % 4 < 2 ? 'student' : 'girl'], hair: ['buzz', 'pony', 'cap', 'short', 'spike', 'long'][i], capc: '#ffd21f', t: clock + i, mood: ['shock', 'angry', 'shout', 'smug', 'ok', 'happy'][i], armR: i % 3 === 0 ? -.4 : undefined, look: .6, talk: Math.floor(clock / 2.4) % 6 === i ? 1 : 0 }); ctx.restore(); if (Math.floor(clock / 2.4) % 6 === i) bubble(words('titleSide')[i], x, y - 186, { size: 17, max: 180, k: (clock % 2.4) / .2 }); } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = CX + s * (300 + i * 66); if (x > 20 && x < VW - 20) stamp(bake(`stp${s}${i}`, 40, 200, g => strip(g, 0, -78, 5 - (i % 2), i + (s > 0 ? 3 : 0)), 3), x, 78 + Math.sin(clock * 1.4 + i) * 2, Math.sin(clock * 1.2 + i) * .03, 1); } }
// ---------- 獎品簿 ----------
function book() {
  tone2('#2fae8a', '#45c29c', CX, VH * .4, .05); logo(msg('book.logo'), CX, 34, 40, 9, { fill: '#ffd21f', mid: '#fff', edge: '#0f4a3a' }); const W = 374, x0 = CX - W / 2, y0 = 64, c = 60, chh = clamp((VH - 316) / 6, 58, 76); panel(x0, y0, W, chh * 6 + 12, { fill: '#fff6df' }); ALLK.forEach((k, i) => { const x = x0 + 7 + (i % 6) * c, y = y0 + 6 + (i / 6 | 0) * chh, on = SV.got[k], jk = !!JACK[k]; UI.push({ id: 'i:' + k, x, y, w: c - 4, h: chh - 8 }); rr(x + 2, y + 2, c - 4, chh - 4, 8); ink(on ? (jk ? '#ffe98a' : '#fff') : '#e8dcc4', bookSel === k ? 4 : 1.8, bookSel === k ? '#e8283c' : on ? INK : '#c4b498'); if (on) icon(k, x + c / 2, y + chh / 2, 1.02); else T(jk ? msg('book') : msg('book.hidden'), x + c / 2, y + chh / 2 + 1, jk ? 15 : 22, { fill: '#c4b498' }); });
  const y1 = y0 + chh * 6 + 20, k = bookSel, on = SV.got[k], D = ITEM[k] || JACK[k]; panel(x0, y1, W, 58, { fill: '#fffdf0' }); T(on ? D.n : JACK[k] ? msg('book.2') : msg('book.3'), CX, y1 + 19, 18, { fill: '#c8202f', max: W - 24 }); T(on ? (D.lines ? D.lines.join('') : D.s) : msg('book.4'), CX, y1 + 42, 15, { fill: INK, w: 700, max: W - 20 });
  const y2 = y1 + 67, n = gotN(); GUNS.forEach((q, i) => { const own = n >= q.c, x = x0 + i * 94.5, us = SV.gun === i; button('gun' + i, x, y2, 90, 58, '', { fill: us ? '#ffd21f' : own ? '#fff3d6' : '#a59c94', dk: us ? '#b5801a' : '#8a7a60', off: !own, r: 11 }); ctx.save(); ctx.translate(x + 22, y2 + 31); ctx.scale(.62, .62); if (!own) ctx.globalAlpha = .4; gunArt(ctx, q.id); ctx.restore(); T(own ? q.n : msg('book.format', { c: q.c }), x + 60, y2 + 22, 13, { fill: INK, max: 50 }); T(us ? msg('book.5') : own ? msg('book.6') : msg('book.7'), x + 60, y2 + 40, 12.5, { fill: us ? '#a81420' : '#5b4038', w: 700 }); }); button('back', CX - 90, Math.min(VH - 56, y2 + 71), 180, 47, msg('button.back'), { fill: '#e8283c', dk: '#8a1220', size: 19 });
}
// ---------- 結算：老師的聯絡簿 ----------
function result(dt) {
  if(trial){
    tone2('#ffd21f','#eec25c',CX,VH*.4,.05);
    panel(CX-172,VH*.22,344,270,{fill:'#fffdf0'});
    T(msg(R.win?'trial.clear':'trial.fail'),CX,VH*.22+36,33,{fill:R.win?'#176044':'#c8202f',max:310});
    T(msg('trial.'+trial.kind,{n:R.value}),CX,VH*.22+105,26,{fill:INK,max:310});
    T(msg('trial.rounds',{n:R.round}),CX,VH*.22+160,22,{fill:INK});
    T(msg('trial.clears',{n:trialSave.clears}),CX,VH*.22+215,22,{fill:'#176044'});
    button('again',CX-174,VH-155,170,58,msg('trial.retry'),{size:22});
    button('trial',CX+4,VH-155,170,58,msg('trial.new'),{size:22,fill:'#2fae7a',dk:'#176044'});
    button('quit',CX-118,VH-84,236,52,msg('button.quit'),{size:22,fill:'#7a5a8a',dk:'#4a3258'});return;
  }
  resT += dt; const t = clock - R.at, w = Math.min(356, VW - 20), x = CX - w / 2, h = 508, y = Math.max(16, (VH - h - 142) / 2 + 4); ctx.fillStyle = '#eec25c'; fillScreen(); { const im = bake('bgdesk', VW, VH, g => { g.fillStyle = '#eec25c'; g.fillRect(-VW / 2, -VH / 2, VW, VH); g.strokeStyle = '#dba63e'; g.lineWidth = 3; for (let i = 0; i < VH / 26; i++) { g.beginPath(); g.moveTo(-VW / 2, -VH / 2 + i * 27); g.bezierCurveTo(-VW / 5, -VH / 2 + i * 27 + (hs(i) - .5) * 24, VW / 5, -VH / 2 + i * 27 + (hs(i + 4) - .5) * 24, VW / 2, -VH / 2 + i * 27); g.stroke(); } if (VH > 700) T(msg('result'), -VW / 2 + 70, VH / 2 - 150, 17, { fill: 'rgba(90,40,10,.4)' }, g); if (VW > 560) { for (const [a, b, k, z] of [[-.36, -.2, 'top', 3.4], [-.4, .22, 'candy', 3], [.37, -.24, 'whistle', 3.2], [.39, .16, 'pog', 3.4], [-.28, .36, 'band', 3], [.3, .38, 'marble', 3]]) { g.save(); g.translate(VW * a, VH * b); g.rotate(hs(z + a) - .5); g.scale(z, z); itemArt(g, k); g.restore(); } } }, 1.5); ctx.drawImage(im.c, -bleedX, -bleedY, fullWidth, fullHeight); }
  ctx.save(); const k = back(t / .3); ctx.translate(CX, y + h / 2); ctx.rotate(-.012); ctx.scale(k, k); ctx.translate(-CX, -(y + h / 2)); rr(x + 7, y + 9, w, h, 8); ctx.fillStyle = 'rgba(60,20,0,.35)'; ctx.fill(); rr(x - 5, y, w + 5, h, 8); ink('#2f8f6a', 3.4); rr(x, y + 4, w - 4, h - 8, 5); ink('#fffef4', 2.4); ctx.save(); rr(x, y + 4, w - 4, h - 8, 5); ctx.clip(); const g1 = '#9fd4bd'; for (let i = 0; i < 16; i++) line([[x, y + 82 + i * 28], [x + w, y + 82 + i * 28]], 1, g1); line([[x + 34, y], [x + 34, y + h]], 1.6, '#ff9aa8'); ctx.fillStyle = '#d6f0e2'; ctx.fillRect(x, y + 4, w, 46); ctx.restore(); for (let i = 0; i < 9; i++) { el(x + 13, y + 32 + i * 56, 5, 5); ink('#eec25c', 2); }
  const l = x + 44, r = x + w - 14, B = '#24407a', row = (a, b, i, c = B) => { const yy = y + 69 + i * 28; T(a, l, yy, 16, { fill: INK, al: 'left', w: 700 }); T(b, r, yy, 17, { fill: c, al: 'right', max: 190 }); }; T(msg('result.2'), x + 30, y + 28, 22, { fill: '#1f6a4a', al: 'left' }); T(R.li ? msg('board.note', { no: R.no }) : msg('result.format', { no: R.no }), r, y + 20, 12, { fill: '#1f6a4a', al: 'right', w: 700 }); T(LEVELS[R.li].n, r, y + 37, 13.5, { fill: '#c8202f', al: 'right' });
  const q = clamp((t - .3) / .7, 0, 1); row(msg('result.3'), msg('result.format.2', { count: Math.round(R.spent * q) }), 0, '#c8202f'); row(msg('result.4'), msg('result.format.3', { poke: R.poke, blank: R.blank }), 1); row(msg('result.5'), R.hell ? msg('result.format.4', { round: R.round }) : R.win ? msg('result.6') : msg('result.format.5', { round: R.round }), 2); row(msg('result.7'), R.bust + R.search ? R.wrong ? msg('result.format.6', { search: R.bust + R.search, wrong: R.wrong }) : msg('result.format.7', { search: R.bust + R.search }) : R.wrong ? msg('result.format.8', { wrong: R.wrong }) : msg('result.8'), 3); row(msg('result.9'), `${Math.round(R.score * q)}`, 4, '#c8202f'); if (R.left) T(msg('result.format.9', { left: R.left }), r - 74, y + 69 + 4 * 28, 12.5, { fill: '#66564c', al: 'right', w: 700 });
  const y2 = y + 204; T(msg('result.10'), l, y2 + 14, 15, { fill: INK, al: 'left', w: 700 }); const U = [...new Set(R.loot.slice().reverse())].slice(0, 8); if (!U.length) T(msg('result.11'), r, y2 + 14, 17, { fill: B, al: 'right' }); else U.forEach((k, i) => icon(k, r - 12 - i * 28, y2 + 13, .66)); // 綽號
  { const yy = y2 + 34; rr(l - 4, yy, r - l + 8, 46, 9); ink('#ffe3e6', 2.6, '#c8202f'); T(msg('result.12'), l + 34, yy + 23.5, 13, { fill: '#c8202f' }); const z = back((t - .7) / .25); if (t > .7) T(R.rank, (l + 72 + r) / 2, yy + 24, 24 * z, { fill: '#c8202f', max: r - l - 84 }); }
  const y3 = y2 + 92; T(msg('result.13'), l, y3 + 8, 14, { fill: INK, al: 'left', w: 700 }); { const L = bal(R.teach, 18, r - l - (MGI18N.lang === 'en' ? 54 : 4)); L.slice(0, 2).forEach((s, i) => T(s, l + 2, y3 + 31 + i * 27, 17.5, { fill: '#e0263a', al: 'left', max: r - l - (i || L.length === 1 ? 0 : 0) })); }
  const y4 = y3 + 88; line([[l - 6, y4], [r + 6, y4]], 1.6, '#9fd4bd'); T(msg('result.14'), l, y4 + 17, 14, { fill: INK, al: 'left', w: 700 }); T(R.par[0], l + 2, y4 + 42, 17.5, { fill: B, al: 'left', max: r - l - 94 }); T(msg('result.15'), r - 34, y4 + 17, 13, { fill: INK, w: 700 }); rr(r - 74, y4 + 27, 78, 50, 4); ink('#fffdf0', 1.8, '#9fd4bd'); ctx.save(); ctx.translate(r - 35, y4 + 53); ctx.rotate(-.16); T(R.par[1], 0, 0, R.par[1].length > 2 ? 22 : 28, { fill: B, max: 70 }); line([[-26, 17], [28, 13]], 2, B); ctx.restore();
  const y5 = y4 + 64; T(R.rec ? msg('result.16') : msg('result.format.10', { count: SV.best[LEVELS[R.li].id] || 0 }), l + 2, y5 + 4, 15.5, { fill: R.rec ? '#e0263a' : '#7a6a60', al: 'left' }); if (R.newN) T(msg('result.format.11', { newN: R.newN }), l + 128, y5 + 4, 14.5, { fill: '#1f8a5a', al: 'left' });
  if (t > 1) { const z = 1 + (1 - ease((t - 1) / .16)) * 1.6, gr = R.hell ? words('result.17')[R.medal] : R.win ? words('result.18')[R.medal] : R.round >= 3 ? msg('result.19') : msg('result.20'); if (!R.stp) { R.stp = 1; sfx('stamp'); shake(6); } ctx.save(); ctx.translate(r - 36, y3 + 65); ctx.rotate(-.22); ctx.scale(z, z); ctx.globalAlpha = .82; el(0, 0, 30, 30); ink(null, 4, '#e0263a'); el(0, 0, 24, 24); ink(null, 1.8, '#e0263a'); T(gr, 0, 1, gr.length > 1 ? 21 : 29, { fill: '#e0263a' }); ctx.restore(); }
  ctx.restore(); if (R.open) { const z = back((t - 1.2) / .25); if (t > 1.2) tag(msg('result.format.12', { open: R.open }), CX, y + h + 6, 17 * z, { bg: '#c8202f', fill: '#fff', lw: 3, max: VW - 30 }); }
  const by = VH - 124; button('again', CX - 124, by, 248, 56, R.win ? msg('result.21') : msg('result.22'), { size: 25, fill: '#e8283c', dk: '#8a1220' }); button('quit', CX - 124, by + 68, 120, 46, msg('button.quit'), { fill: '#7a5a8a', dk: '#4a3258', size: 18 }); if (R.open || R.win && R.li < 3) button('nextL', CX + 4, by + 68, 120, 46, msg('button.nextL'), { fill: '#ff9a1f', dk: '#a35a0a', size: 18 }); else button('book', CX + 4, by + 68, 120, 46, msg('result.format.13', { count: gotN(), length: ALLK.length }), { fill: '#2fae7a', dk: '#176044', size: 17 }); fxDraw();
}
// ---------- 主迴圈 ----------
const song = () => mode === 'play' ? (G.L.hell ? SONGS.hell : G.li === 2 ? SONGS.night : SONGS.play) : SONGS.title;
function frame(dt) {
  const language = document.getElementById('language');
  if (language) {
    language.hidden = mode !== 'title' || !language.lang;
    // 直向時標題字佔滿上緣，切換鈕放到副標下面
    language.style.top = insetTop + (VW > 760 ? 8 : 168 * SC) + 'px';
  }

  A.on = !!SV.sound; clock += dt; const g = fxStep(paused ? 0 : dt); A.play(song()); if (mode === 'play') { if (!paused && g > 0) { step(g); if (mode === 'play') hands(g); } if (mode === 'play') { playDraw(dt); if (paused) { UI = []; pauseUI(trial?msg('trial.title'):msg('frame'), trial?trialLabel():msg('frame.format', { count: G.r + 1 }), SV.sound); } } } if (mode === 'title') title(dt); else if (mode === 'book') book(); else if (mode === 'result') { shakeOn(); result(dt); shakeOff(); }
}
function go(li) { endTrial();newRun(li); FX.p = []; }
function onUI(id) {
  if (host && id === 'home') {
    if (mode === 'title') host.exit();
    return;
  }
  if (id === 'book') covered = mode;
  if (id === 'memo') { if (G && G.ph === 'show' && !paused) { sfx('click'); startClose(); } return; } if (id === 'grab') { if (!G.cam || G.cam.back) sfx('tap'); grab(); return; } sfx('click'); if (id === 'trial') startTrial(true); else if (id === 'go') go(selL); else if (id === 'again') {if(trial)startTrial(false);else go(paused ? G.li : R.li);} else if (id === 'nextL') { selL = Math.min(3, R.li + 1); go(selL); } else if (id === 'prev') selL = Math.max(0, selL - 1); else if (id === 'next') selL = Math.min(3, selL + 1); else if (id === 'home') goHome(); else if (id === 'book') { mode = 'book'; } else if (id === 'back' || id === 'quit') { endTrial();mode = 'title'; paused = false; titleT = 0; if (id === 'quit') selL = Math.min(R && !G ? R.li : G.li, SV.open); hot(0); FX.p = []; FX.f = []; } else if (id === 'sound') { SV.sound = SV.sound ? 0 : 1; A.on = !!SV.sound; A.mute(A.on); campaignSave.sound=SV.sound;campaignSave.save(); } else if (id === 'pause') { if (mode === 'play') paused = true; } else if (id === 'resume') paused = false; else if (id.startsWith('i:')) bookSel = id.slice(2); else if (id.startsWith('gun')) { SV.gun = +id.slice(3); SV.save(); }
}
function onDown(x, y) {
  if (mode !== 'play' || paused || !G) return; const fx = x - OX; G.curOn = 0; if (G.ph === 'bust') { if (G.pt > .6) toShoot(); return; } if (G.ph === 'shoot') return shoot(x - CX + 195, y); if (G.ph === 'win') { if (G.pt > 1.5) nextRound(); return; } if (G.ph === 'fail') { if (G.pt > .7) finish(false); return; } if (G.cam && !G.cam.back) { camBack(); return; }
  const s = G.st; if (s && s.ph === 'take' && Math.hypot(fx - s.x, y - s.y) < 58) { grab(); return; } if (Math.abs(fx - Y.bx) < 62 * Y.bs && y > 46 && y < Y.box - 6 && ['shuf', 'poke'].includes(G.ph)) { grab(); return; }
  if (y > Y.g - 4 && y < Y.gb + 4 && fx > 15 && fx < 375) { const c = G.cells.find(c => Math.abs(c.x - fx) <= cw() / 2 && Math.abs(c.y - y) <= ch() / 2); if (G.ph === 'poke') pressCell(c); else if (G.ph === 'shuf') { sfx('no'); if (!FX.f.some(f => f.waiting)) pop(msg('onDown'), clamp(fx, 60, 330), y - 20, '#fff', 18, { T: .6, waiting: true }); } }
}
const onDown2 = onDown;
function onUp() { if (G) SV.tut.done = SV.tut.done || G.poke > 0 ? 1 : 0; }
function onHide() { if (mode === 'play') paused = true; }
function onKey(k) {
  if (mode === 'title') { if (k === 'ArrowLeft') selL = Math.max(0, selL - 1); else if (k === 'ArrowRight') selL = Math.min(3, selL + 1); else if (k === 'Enter' || k === ' ') { if (selL <= SV.open) go(selL); } else return false; return true; } if (mode === 'result') { if ((k === 'Enter' || k === ' ') && clock - R.at > .5) { if(trial)startTrial(false);else go(R.li); return true; } if (k === 'Escape') { onUI('quit'); return true; } return false; } if (mode === 'book') { if (k === 'Escape' || k === 'Enter') { mode = 'title'; return true; } return false; } if (k === 'Escape' || k === 'p') { paused = !paused; return true; } if (paused) { if (k === 'Enter' || k === ' ') { paused = false; return true; } return false; }
  const C = G.L.cols, n = G.cells.length; if (k.startsWith('Arrow')) { G.curOn = 1; const c = G.cur % C, r = G.cur / C | 0; G.cur = k === 'ArrowLeft' ? r * C + (c + C - 1) % C : k === 'ArrowRight' ? r * C + (c + 1) % C : k === 'ArrowUp' ? (G.cur - C + n) % n : (G.cur + C) % n; sfx('tick'); return true; } if (k === 'x' || k === 'X' || k === 'Shift') { grab(); return true; }
  if (k === ' ' || k === 'Enter') { if (G.ph === 'show') onUI('memo'); else if (G.ph === 'bust') { if (G.pt > .6) toShoot(); } else if (G.ph === 'shoot') shoot(bossX(), bossY()); else if (G.ph === 'win') { if (G.pt > 1.2) nextRound(); } else if (G.ph === 'fail') { if (G.pt > .7) finish(false); } else if (G.cam && !G.cam.back) camBack(); else if (G.ph === 'poke') { G.curOn = 1; pressCell(at(G.cur)); } return true; } return false;
}
boot();
const BTN = { mat: 'print', q: ['#4f5f9a', '#2a3566'], main: ['#e8283c', '#8a1220'] }; // 按鈕的材質和安靜色，見 kit.js

})();
