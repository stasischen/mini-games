"use strict";(function startPetCare() {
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
const zhContentReady = () => window.MGI18N?.contentVersions?.['pet-care.zh-Hant'] === 'stealth-1';
const enContentReady = () => window.MGI18N?.lang !== 'en' || MGI18N.contentVersions?.['pet-care.en'] === 'stealth-1';
// A pre-i18n page can receive this new script through the old worker.
if (!window.MGI18N?.has('pet-care') || !zhContentReady() || !enContentReady() || !MGI18N.has('score')) {
  if (document.readyState !== 'loading') return mgLoadFailed();
  if (!window.MGI18N) document.write('<script src="../../i18n.js"><\/script>');
  if (!window.MGI18N?.has('score')) document.write('<script src="../../lang/score/zh-Hant.js"><\/script>');
  if (!window.MGI18N?.has('pet-care') || !zhContentReady()) document.write('<script src="lang/zh-Hant.js?v=20261228q"><\/script>');
  if (!enContentReady()) document.write('<script src="lang/en.js?v=20261228q"><\/script>');
  document.addEventListener('DOMContentLoaded', startPetCare, { once: true });
  return;
}
const { t: tr, get: words } = MGI18N;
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
    return mode === 'book' ? mode2 : mode;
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
const english = () => MGI18N.lang === 'en';
function wrapText(s, size, max, w = 700, c = ctx) {
  c.font = `${w} ${size}px ${FONT}`; const out = [];
  if (english()) { for (const para of String(s).split('\n')) { let line = ''; for (const word of para.split(' ')) { const next = line ? line + ' ' + word : word; if (line && c.measureText(next).width > max) { out.push(line); line = word; } else line = next; } if (line) out.push(line); } return out; }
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
function pauseUI(title, sub, soundOn) { dim(.68); const y = VH * .22, x = CX - 120; T(title, CX, y, 38, { fill: '#ffd23f', st: INK, lw: 10, max: VW - 30 }); T(sub, CX, y + 40, 16, { st: INK, lw: 4.5, w: 700, max: VW - 30 }); const b = VH * .22 + 74; const M = btnOpt(), qq = M.q || ['#3f9a5a', '#22643a'], mm = M.main || []; button('resume', x, b, 240, 56, tr('pauseUI.resume'), { fill: mm[0], dk: mm[1] }); button('again', x, b + 68, 240, 50, tr('pauseUI.again'), { fill: qq[0], dk: qq[1] }); button('sound', x, b + 130, 240, 50, soundOn ? tr('soundOn') : tr('soundOff'), { fill: '#4a90d9', dk: '#26578c' }); button('quit', x, b + 192, 240, 50, tr('pauseUI.quit'), { fill: '#8a7078', dk: '#54424a' }); }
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

// ---------- 不是我推的 資料：東西、關卡、台詞都在這裡，改字改數字就好 ----------
// p 價錢，w 推的速度（越小越重），nz 吵不吵，hw 半寬，k 掉下去的樣子，s 狀聲字，r 阿嬤的反應，d 圖鑑說明
// roll 會自己滑，q 掉下去沒聲音，tag 卡片上的提示，fx 掉下去的特別效果
const ITEMS = {
  soda: { n: tr('ITEMS.soda.n'), p: 40, w: 92, nz: .5, hw: 13, k: 'glass', c: '#8fe0d0', s: tr('ITEMS.soda.s'), r: words('ITEMS.soda.r'), d: tr('ITEMS.soda.d') },
  egg: { n: tr('ITEMS.egg.n'), p: 45, w: 100, nz: .3, hw: 26, k: 'egg', s: tr('ITEMS.egg.s'), roll: 1, tag: tr('ITEMS.egg.tag'), r: words('ITEMS.egg.r'), d: tr('ITEMS.egg.d') },
  soy: { n: tr('ITEMS.soy.n'), p: 70, w: 84, nz: .5, hw: 15, k: 'glass', c: '#4a2010', s: tr('ITEMS.soy.s'), r: words('ITEMS.soy.r'), d: tr('ITEMS.soy.d') },
  marble: { n: tr('ITEMS.marble.n'), p: 90, w: 76, nz: 1, hw: 21, k: 'marble', s: tr('ITEMS.marble.s'), tag: tr('ITEMS.marble.tag'), r: words('ITEMS.marble.r'), d: tr('ITEMS.marble.d') },
  lolly: { n: tr('ITEMS.lolly.n'), p: 120, w: 70, nz: .5, hw: 20, k: 'candy', s: tr('ITEMS.lolly.s'), r: words('ITEMS.lolly.r'), d: tr('ITEMS.lolly.d') },
  plum: { n: tr('ITEMS.plum.n'), p: 100, w: 74, nz: .5, hw: 20, k: 'plum', c: '#a8402a', s: tr('ITEMS.plum.s'), r: words('ITEMS.plum.r'), d: tr('ITEMS.plum.d') },
  duster: { n: tr('ITEMS.duster.n'), p: 100, w: 78, nz: .15, hw: 20, k: 'whole', s: tr('ITEMS.duster.s'), q: 1, tag: tr('ITEMS.duster.tag'), r: ['……'], d: tr('ITEMS.duster.d') },
  patch: { n: tr('ITEMS.patch.n'), p: 80, w: 88, nz: .15, hw: 20, k: 'patch', s: tr('ITEMS.patch.s'), q: 1, tag: tr('ITEMS.patch.tag'), fx: 'patch', r: ['……'], d: tr('ITEMS.patch.d') },
  cal: { n: tr('ITEMS.cal.n'), p: 60, w: 80, nz: .2, hw: 24, k: 'paper', s: tr('ITEMS.cal.s'), q: 1, tag: tr('ITEMS.cal.tag'), fx: 'time', r: ['……'], d: tr('ITEMS.cal.d') },
  noodle: { n: tr('ITEMS.noodle.n'), p: 180, w: 56, nz: .6, hw: 26, k: 'noodle', s: tr('ITEMS.noodle.s'), r: words('ITEMS.noodle.r'), d: tr('ITEMS.noodle.d') },
  abacus: { n: tr('ITEMS.abacus.n'), p: 160, w: 62, nz: 1, hw: 30, k: 'whole', s: tr('ITEMS.abacus.s'), tag: tr('ITEMS.abacus.tag'), fx: 'abacus', r: words('ITEMS.abacus.r'), d: tr('ITEMS.abacus.d') },
  lid: { n: tr('ITEMS.lid.n'), p: 130, w: 60, nz: 1, hw: 28, k: 'lid', s: tr('ITEMS.lid.s'), tag: tr('ITEMS.lid.tag'), r: words('ITEMS.lid.r'), d: tr('ITEMS.lid.d') },
  clock: { n: tr('ITEMS.clock.n'), p: 170, w: 64, nz: .7, hw: 19, k: 'whole', s: tr('ITEMS.clock.s'), r: words('ITEMS.clock.r'), d: tr('ITEMS.clock.d') },
  phone: { n: tr('ITEMS.phone.n'), p: 260, w: 50, nz: .5, hw: 28, k: 'whole', s: tr('ITEMS.phone.s'), tag: tr('ITEMS.phone.tag'), fx: 'phone', r: words('ITEMS.phone.r'), d: tr('ITEMS.phone.d') },
  radio: { n: tr('ITEMS.radio.n'), p: 280, w: 48, nz: .5, hw: 29, k: 'whole', s: tr('ITEMS.radio.s'), tag: tr('ITEMS.radio.tag'), fx: 'radio', r: words('ITEMS.radio.r'), d: tr('ITEMS.radio.d') },
  piggy: { n: tr('ITEMS.piggy.n'), p: 320, w: 46, nz: .6, hw: 26, k: 'coin', s: tr('ITEMS.piggy.s'), r: words('ITEMS.piggy.r'), d: tr('ITEMS.piggy.d') },
  thermos: { n: tr('ITEMS.thermos.n'), p: 330, w: 46, nz: .5, hw: 18, k: 'glass', c: '#dff2f6', s: tr('ITEMS.thermos.s'), r: words('ITEMS.thermos.r'), d: tr('ITEMS.thermos.d') },
  cups: { n: tr('ITEMS.cups.n'), p: 240, w: 52, nz: .9, hw: 26, k: 'glass', c: '#dff2f6', s: tr('ITEMS.cups.s'), tag: tr('ITEMS.cups.tag'), r: words('ITEMS.cups.r'), d: tr('ITEMS.cups.d') },
  maneki: { n: tr('ITEMS.maneki.n'), p: 380, w: 42, nz: .3, hw: 23, k: 'glass', c: '#ffe08a', s: tr('ITEMS.maneki.s'), tag: tr('ITEMS.maneki.tag'), fx: 'maneki', r: words('ITEMS.maneki.r'), d: tr('ITEMS.maneki.d') },
  fan: { n: tr('ITEMS.fan.n'), p: 480, w: 34, nz: .7, hw: 24, k: 'whole', s: tr('ITEMS.fan.s'), tag: tr('ITEMS.fan.tag'), fx: 'fan', r: words('ITEMS.fan.r'), d: tr('ITEMS.fan.d') },
  cat2: { n: tr('ITEMS.cat2.n'), p: 220, w: 30, nz: .1, hw: 30, k: 'cat', s: tr('ITEMS.cat2.s'), q: 1, tag: tr('ITEMS.cat2.tag'), r: ['……'], d: tr('ITEMS.cat2.d') },
  teapot: { n: tr('ITEMS.teapot.n'), p: 1200, w: 25, nz: 1.2, hw: 27, k: 'glass', c: '#a8743a', s: tr('ITEMS.teapot.s'), tag: tr('ITEMS.teapot.tag'), big: 1, r: words('ITEMS.teapot.r'), d: tr('ITEMS.teapot.d') },
  // 普渡
  pine: { n: tr('ITEMS.pine.n'), p: 110, w: 72, nz: .3, hw: 18, k: 'whole', s: tr('ITEMS.pine.s'), roll: 1, tag: tr('ITEMS.pine.tag'), r: words('ITEMS.pine.r'), d: tr('ITEMS.pine.d') },
  cans: { n: tr('ITEMS.cans.n'), p: 260, w: 50, nz: .9, hw: 27, k: 'can', s: tr('ITEMS.cans.s'), tag: tr('ITEMS.cans.tag'), r: words('ITEMS.cans.r'), d: tr('ITEMS.cans.d') },
  cookie: { n: tr('ITEMS.cookie.n'), p: 200, w: 58, nz: .5, hw: 25, k: 'candy', s: tr('ITEMS.cookie.s'), r: words('ITEMS.cookie.r'), d: tr('ITEMS.cookie.d') },
  chick: { n: tr('ITEMS.chick.n'), p: 390, w: 40, nz: .2, hw: 27, k: 'whole', s: tr('ITEMS.chick.s'), tag: tr('ITEMS.chick.tag'), r: words('ITEMS.chick.r'), d: tr('ITEMS.chick.d') },
  gold: { n: tr('ITEMS.gold.n'), p: 90, w: 82, nz: .15, hw: 21, k: 'gold', s: tr('ITEMS.gold.s'), q: 1, tag: tr('ITEMS.gold.tag'), r: ['……'], d: tr('ITEMS.gold.d') },
  rice: { n: tr('ITEMS.rice.n'), p: 420, w: 32, nz: .3, hw: 26, k: 'rice', s: tr('ITEMS.rice.s'), tag: tr('ITEMS.rice.tag'), r: words('ITEMS.rice.r'), d: tr('ITEMS.rice.d') },
  taboo: { n: tr('ITEMS.taboo.n'), p: 0, w: 80, nz: .1, hw: 27, k: 'taboo', s: '…………', tag: tr('ITEMS.taboo.tag'), fx: 'taboo', bad: 1, r: ['……'], d: tr('ITEMS.taboo.d') },
  // 過年
  orange: { n: tr('ITEMS.orange.n'), p: 170, w: 66, nz: .3, hw: 26, k: 'orange', s: tr('ITEMS.orange.s'), roll: 1, tag: tr('ITEMS.orange.tag'), r: words('ITEMS.orange.r'), d: tr('ITEMS.orange.d') },
  cake: { n: tr('ITEMS.cake.n'), p: 200, w: 44, nz: .1, hw: 24, k: 'whole', s: tr('ITEMS.cake.s'), q: 1, tag: tr('ITEMS.cake.tag'), r: ['……'], d: tr('ITEMS.cake.d') },
  box: { n: tr('ITEMS.box.n'), p: 260, w: 56, nz: .7, hw: 27, k: 'candy', s: tr('ITEMS.box.s'), r: words('ITEMS.box.r'), d: tr('ITEMS.box.d') },
  narc: { n: tr('ITEMS.narc.n'), p: 320, w: 46, nz: .4, hw: 22, k: 'glass', c: '#b9e6f2', s: tr('ITEMS.narc.s'), r: words('ITEMS.narc.r'), d: tr('ITEMS.narc.d') },
  fish: { n: tr('ITEMS.fish.n'), p: 460, w: 36, nz: .2, hw: 32, k: 'whole', s: tr('ITEMS.fish.s'), tag: tr('ITEMS.fish.tag'), r: words('ITEMS.fish.r'), d: tr('ITEMS.fish.d') },
  envel: { n: tr('ITEMS.envel.n'), p: 600, w: 58, nz: .15, hw: 20, k: 'red', s: tr('ITEMS.envel.s'), q: 1, tag: tr('ITEMS.envel.tag'), r: ['……'], d: tr('ITEMS.envel.d') },
  vase: { n: tr('ITEMS.vase.n'), p: 1800, w: 24, nz: .9, hw: 22, k: 'glass', c: '#5a8ad0', s: tr('ITEMS.vase.s'), tag: tr('ITEMS.vase.tag'), big: 1, r: words('ITEMS.vase.r'), d: tr('ITEMS.vase.d') },
};
const IDS = Object.keys(ITEMS);
// ---------- 關卡 ----------
// watch 她看電視多久、warn 預兆多久、look 盯多久、add 被抓加多少懷疑、gr 她看清楚要多久、crash 掉下去後多久回頭
const DAY = [['soda', 5], ['egg', 4], ['soy', 4], ['marble', 4], ['lolly', 4], ['duster', 2], ['patch', 2], ['noodle', 4], ['abacus', 2], ['lid', 2], ['phone', 2], ['radio', 2], ['piggy', 3], ['cal', 1], ['fan', 1]];
const STAGES = [
  { n: tr('STAGES.n'), sub: tr('STAGES.sub'), T: 80, goal: 6200, watch: [2, 4.2], warn: [.46, .74], look: [.8, 1.5], add: 46, gr: .12, crash: .72, dbl: 0, fake: 0, cues: ['creak', 'creak', 'ad'], pool: DAY, song: 'day',
    script: [[11, 'doze'], [22, 'kid'], [34, 'big'], [41, 'rat'], [50, 'gold'], [64, 'kid']], ev: ['rat', 'kid', 'doze'], big: 'teapot' },
  { n: tr('STAGES.n.2'), sub: tr('STAGES.sub.2'), T: 90, goal: 9500, watch: [1.4, 3.6], warn: [.36, .62], look: [.65, 1.5], add: 34, gr: .09, crash: .55, dbl: .24, fake: .1, cues: ['creak', 'fan', 'ad', 'creak'], song: 'night',
    pool: [['soda', 2], ['soy', 3], ['marble', 3], ['plum', 4], ['duster', 2], ['noodle', 4], ['abacus', 2], ['lid', 3], ['clock', 3], ['phone', 2], ['radio', 2], ['piggy', 3], ['thermos', 3], ['cups', 3], ['maneki', 3], ['fan', 2], ['cat2', 2], ['cal', 1.4]],
    script: [[8, 'dog'], [15, 'gold'], [27, 'agong'], [38, 'kid'], [46, 'big'], [50, 'dark'], [62, 'gold'], [74, 'agong']], ev: ['rat', 'kid', 'gold', 'agong', 'dog'], big: 'teapot' },
  { n: tr('STAGES.n.3'), sub: tr('STAGES.sub.3'), T: 95, goal: 10400, watch: [1.1, 3.2], warn: [.28, .5], look: [.6, 1.6], add: 38, gr: .07, crash: .45, dbl: .32, fake: .2, cues: ['creak', 'fan', 'creak', 'ad'], song: 'ghost', taboo: .17,
    pool: [['soda', 2], ['pine', 4], ['cans', 4], ['cookie', 4], ['chick', 3], ['gold', 3], ['rice', 3], ['plum', 2], ['noodle', 3], ['cups', 2], ['maneki', 2], ['thermos', 2], ['cal', 1.4], ['cat2', 1]],
    script: [[7, 'taboo'], [16, 'dog'], [22, 'gold'], [33, 'agong'], [42, 'kid'], [50, 'big'], [56, 'dark'], [68, 'gold'], [80, 'agong']], ev: ['rat', 'kid', 'gold', 'agong', 'dog', 'dark'], big: 'teapot' },
  { n: tr('STAGES.n.4'), hell: 1, sub: tr('STAGES.sub.4'), T: 36, goal: 0, watch: [1, 2.8], warn: [.29, .48], look: [.55, 1.3], add: 36, gr: .06, crash: .44, dbl: .34, fake: .2, cues: ['creak', 'fan', 'creak'], song: 'hell',
    pool: [['orange', 4], ['cake', 3], ['box', 4], ['narc', 3], ['fish', 3], ['envel', 2], ['piggy', 2], ['cans', 2], ['cups', 2], ['maneki', 2], ['radio', 1], ['phone', 1.5], ['cal', 1.6], ['pine', 2], ['cat2', 1]],
    script: [[5, 'rel'], [13, 'bang'], [22, 'kid'], [30, 'big'], [34, 'dog'], [42, 'agong'], [52, 'bang']], ev: ['rat', 'kid', 'bang', 'agong', 'dog', 'dark', 'bang'], big: 'vase' },
];
// ---------- 貓 ----------
const CATS = [
  { id: 'orange', n: tr('CATS.n'), kind: tr('CATS.kind'), need: 0, d: tr('CATS.d'), c: '#f5a03c', c2: '#d9761e', w: '#fff3dc', pat: 'stripe' },
  { id: 'calico', n: tr('CATS.n.2'), kind: tr('CATS.kind.2'), need: 5000, d: tr('CATS.d.2'), c: '#fbf4e6', c2: '#ef9a3a', c3: '#4a3a3a', w: '#fffdf4', pat: 'calico' },
  { id: 'tabby', n: tr('CATS.n.3'), kind: tr('CATS.kind.3'), need: 18000, d: tr('CATS.d.3'), c: '#a99681', c2: '#5d4d42', w: '#efe6d6', pat: 'stripe' },
  { id: 'tux', n: tr('CATS.n.4'), kind: tr('CATS.kind.4'), need: 40000, d: tr('CATS.d.4'), c: '#33303b', c2: '#33303b', w: '#fbf8f0', pat: 'tux' },
  { id: 'black', n: tr('CATS.n.5'), kind: tr('CATS.kind.5'), need: 80000, d: tr('CATS.d.5'), c: '#2c2733', c2: '#453e50', w: '#2c2733', pat: 'black' },
];
// ---------- 台詞：{c} 會換成貓的名字 ----------
const SAY = {
  crash: words('SAY.crash'),
  look: [tr('SAY.look'), '{c}？', tr('SAY.look.2'), tr('SAY.look.3'), tr('SAY.look.4'), tr('SAY.look.5'), tr('SAY.look.6'), tr('SAY.look.7'), tr('SAY.look.8'), tr('SAY.look.9')],
  sus: words('SAY.sus'), dbl: words('SAY.dbl'), fake: words('SAY.fake'),
  caught: [tr('SAY.caught'), tr('SAY.caught.2'), '{c}！！', tr('SAY.caught.3'), tr('SAY.caught.4'), tr('SAY.caught.5'), tr('SAY.caught.6')], last: words('SAY.last'),
  deny: words('SAY.deny'),
  back: words('SAY.back'), own: words('SAY.own'),
  pose: { lick: words('SAY.pose.lick'), sleep: words('SAY.pose.sleep'), roof: [tr('SAY.pose.roof'), '♪', tr('SAY.pose.roof.2')], luck: words('SAY.pose.luck'), loaf: words('SAY.pose.loaf') },
  stare: ['……', tr('SAY.stare'), tr('SAY.stare.2'), tr('SAY.stare.3'), tr('SAY.stare.4')], gold: words('SAY.gold'), doze: ['ZZZ……', tr('SAY.doze'), tr('SAY.doze.2')], wake: words('SAY.wake'),
  kid: words('SAY.kid'), love: words('SAY.love'), tell: words('SAY.tell'),
  agong: words('SAY.agong'), scold: words('SAY.scold'), agout: words('SAY.agout'),
  rat: words('SAY.rat'), ratgo: words('SAY.ratgo'), dog: words('SAY.dog'), dark: words('SAY.dark'), light: words('SAY.light'), ghost: words('SAY.ghost'), taboo: words('SAY.taboo'), bang: words('SAY.bang'), phone: words('SAY.phone'),
  radio: words('SAY.radio'), patch: words('SAY.patch'), hung: tr('SAY.hung'), close: words('SAY.close'),
};
// 除夕的親戚：探頭進來問問題
const RELS = [
  { k: 'auntie', s: words('RELS.s') }, { k: 'dad', s: words('RELS.s.2') }, { k: 'office', s: words('RELS.s.3') },
  { k: 'mom', s: words('RELS.s.4') }, { k: 'girl', s: words('RELS.s.5') }, { k: 'uncle', s: words('RELS.s.6') },
];
// ---------- 電視連續劇：《雨夜雜貨情》，會一集一集演下去 ----------
// 演員 0 家豪 1 夫人 2 董事長 3 店員雅惠 4 醫生
const CAST = [{ hair: 'side', top: 'shirt', tc: '#e9f1f7', lany: 0 }, { hair: 'perm', hc: '#5a2438', lip: 1, ear: 1, top: 'suit', tc: '#8a2f6a' }, { hair: 'side', hc: '#8f8a86', stache: 1, old: 1, top: 'suit', tc: '#3a3f5c', fat: 1 }, { hair: 'pony', top: 'apron', tc: '#ff7a5a', tc2: '#fff3d6', lash: 1 }, { hair: 'short', glasses: 1, top: 'shirt', tc: '#ffffff', tc2: '#cfe8ff' }];
const DRAMA = [
  { n: [[0, tr('DRAMA.n')], [1, tr('DRAMA.n.2')], [0, tr('DRAMA.n.3')], [1, tr('DRAMA.n.4')], [0, tr('DRAMA.n.5')], [1, tr('DRAMA.n.6')]], g: [[1, tr('DRAMA.g')], [1, tr('DRAMA.g.2')], [0, tr('DRAMA.g.3')], [1, tr('DRAMA.g.4')]] },
  { n: [[2, tr('DRAMA.n.7')], [1, tr('DRAMA.n.8')], [2, tr('DRAMA.n.9')], [1, tr('DRAMA.n.10')], [2, tr('DRAMA.n.11')], [3, tr('DRAMA.n.12')]], g: [[2, tr('DRAMA.g.5')], [3, tr('DRAMA.g.6')], [2, tr('DRAMA.g.7')], [3, tr('DRAMA.g.8')]] },
  { n: [[1, tr('DRAMA.n.13')], [4, tr('DRAMA.n.14')], [0, tr('DRAMA.n.15')], [2, tr('DRAMA.n.16')], [0, tr('DRAMA.n.17')], [4, tr('DRAMA.n.18')]], g: [[0, tr('DRAMA.g.9')], [0, tr('DRAMA.g.10')], [2, tr('DRAMA.g.11')], [4, tr('DRAMA.g.12')]] },
  { n: [[0, tr('DRAMA.n.19')], [3, tr('DRAMA.n.20')], [0, tr('DRAMA.n.21')], [3, tr('DRAMA.n.22')], [4, tr('DRAMA.n.23')], [3, tr('DRAMA.n.24')]], g: [[4, tr('DRAMA.g.13')], [3, tr('DRAMA.g.14')], [0, tr('DRAMA.g.15')], [4, tr('DRAMA.g.16')]] },
  { n: [[2, tr('DRAMA.n.25')], [1, tr('DRAMA.n.26')], [2, tr('DRAMA.n.27')], [4, tr('DRAMA.n.28')], [2, tr('DRAMA.n.29')], [4, tr('DRAMA.n.30')]], g: [[1, tr('DRAMA.g.17')], [2, tr('DRAMA.g.18')], [1, tr('DRAMA.g.19')], [2, tr('DRAMA.g.20')]] },
  { n: [[4, tr('DRAMA.n.31')], [4, tr('DRAMA.n.32')], [1, tr('DRAMA.n.33')], [4, tr('DRAMA.n.34')], [0, tr('DRAMA.n.35')], [4, tr('DRAMA.n.36')]], g: [[2, tr('DRAMA.g.21')], [4, tr('DRAMA.g.21')], [0, tr('DRAMA.g.22')], [3, tr('DRAMA.g.23')]] },
  { n: [[4, tr('DRAMA.n.37')], [1, tr('DRAMA.n.38')], [4, tr('DRAMA.n.39')], [0, tr('DRAMA.n.40')], [3, tr('DRAMA.n.41')], [2, tr('DRAMA.n.42')]], g: [[3, tr('DRAMA.g.24')], [0, tr('DRAMA.g.25')], [1, tr('DRAMA.g.26')], [2, tr('DRAMA.g.27')]] },
  { n: [[1, tr('DRAMA.n.43')], [2, tr('DRAMA.n.44')], [0, tr('DRAMA.n.45')], [2, tr('DRAMA.n.46')], [3, tr('DRAMA.n.47')], [4, tr('DRAMA.n.48')]], g: [[3, tr('DRAMA.g.28')], [2, tr('DRAMA.g.29')], [1, tr('DRAMA.g.30')], [2, tr('DRAMA.g.31')]] },
];
const ADS = [words('ADS'), words('ADS.2'), words('ADS.3'), words('ADS.4')];
// ---------- 結算 ----------
// 稱號：從上往下找第一個符合的
const RANKS = [
  ['ghosted', tr('RANKS'), tr('RANKS.2'), (r, G) => G.n.taboo > 0], ['hell2', tr('RANKS.3'), tr('RANKS.4'), (r, G) => G.st.hell && G.t > 110], ['zero', tr('RANKS.5'), tr('RANKS.6'), (r, G) => G.n.drop === 0],
  ['actor', tr('RANKS.7'), tr('RANKS.8'), (r, G) => r.win && G.n.caught === 0], ['cliff', tr('RANKS.9'), tr('RANKS.10'), (r, G) => G.n.cliff >= 8], ['heart', tr('RANKS.11'), tr('RANKS.12'), (r, G) => G.n.close >= 9], ['agong', tr('RANKS.13'), tr('RANKS.14'), (r, G) => G.n.ag >= 2],
  ['heir', tr('RANKS.15'), tr('RANKS.16'), (r, G) => G.n.big > 0], ['dog', tr('RANKS.17'), tr('RANKS.18'), (r, G) => G.n.dog >= 2], ['meow', tr('RANKS.19'), tr('RANKS.20'), (r, G) => G.n.meow >= 8], ['work', tr('RANKS.21'), tr('RANKS.22'), (r, G) => G.n.rat >= 2],
  ['heavy', tr('RANKS.23'), tr('RANKS.24'), (r, G) => G.n.heavy >= 5], ['fast', tr('RANKS.25'), tr('RANKS.26'), (r, G) => G.n.drop >= 18], ['red', tr('RANKS.27'), tr('RANKS.28'), (r, G) => r.caught], ['slow', tr('RANKS.29'), tr('RANKS.30'), (r, G) => !r.win && G.n.drop < 6], ['ok', tr('RANKS.31'), tr('RANKS.32'), r => r.win], ['new', tr('RANKS.33'), tr('RANKS.34'), () => true],
];
const WHO = { ok: words('WHO.ok'), ghost: words('WHO.ghost'), agong: words('WHO.agong'), dark: words('WHO.dark'), bang: words('WHO.bang'), caught: words('WHO.caught') };
WHO.dark = words('scene');
const NOTE = { win: words('NOTE.win'), lose: words('NOTE.lose'), caught: words('NOTE.caught') };

// ---------- 音效與配樂：偷偷摸摸的撥弦小曲，自己編的 ----------
const SFX = {
  // 推東西的摩擦聲：p 是音高，越重越低
  scrape(p = 1) { if (A.gap('scr', .07)) return; A.hiss(.09, .13, 900 * p, 'bandpass', 520 * p, 0, null, 3); A.tone(150 * p, .07, .07, 'sawtooth', 120 * p); }, clink(p = 1) { if (A.gap('clk', .12)) return; A.tone(2100 * p + Math.random() * 500, .07, .07, 'triangle'); A.tone(3100 * p, .05, .04, 'sine', 0, .02); },
  paw() { A.hiss(.05, .12, 1400, 'lowpass'); A.tone(260, .05, .12, 'sine', 330); }, hop() { A.tone(300, .1, .16, 'triangle', 520); }, land() { A.tone(170, .09, .35, 'sine', 80); A.hiss(.04, .2, 900); },
  creak() { A.tone(230, .34, .15, 'sawtooth', 410, 0, null, .05); A.tone(233, .34, .1, 'square', 418, 0, null, .05); A.hiss(.22, .1, 1700, 'bandpass', 2600, 0, null, 6); }, fanstop() { A.hiss(.1, .16, 1200, 'bandpass', 400); A.tone(520, .08, .12, 'triangle', 380, .06); }, ad() { [784, 988, 1175, 988, 1319].forEach((f, i) => A.tone(f, .1, .12, 'square', 0, i * .09)); }, hm() { A.tone(210, .22, .24, 'sawtooth', 340, 0, null, .02); },
  zing() { A.tone(1400, .4, .12, 'sawtooth', 1340, 0, null, .01); A.tone(1482, .4, .1, 'sawtooth', 1420); A.tone(90, .3, .5, 'sine', 50); }, caught() { A.tone(110, .7, .5, 'sawtooth', 70); A.tone(784, .5, .16, 'square', 740); A.tone(831, .5, .16, 'square', 780); A.hiss(.2, .5, 1600, 'lowpass', 300); A.talk(5, 330, .2, 'sawtooth', .1); },
  meow(p = 1) { const f = 560 * p * (1 + Math.random() * .1); A.tone(f, .14, .2, 'sawtooth', f * 1.55, 0, null, .01); A.tone(f * 1.55, .26, .2, 'sawtooth', f * .85, .13, null, .02); A.tone(f * 3.1, .2, .05, 'sine', f * 1.8, .13); }, purr() { for (let i = 0; i < 9; i++) A.tone(62 + i % 2 * 9, .04, .24, 'sawtooth', 0, i * .035); }, hiss() { A.hiss(.4, .3, 4200, 'highpass'); },
  cliff(p = 1) { A.tone(880 * p, .1, .2, 'triangle'); A.tone(1320 * p, .3, .18, 'triangle', 0, .07); }, beat() { A.tone(70, .1, .6, 'sine', 45); A.tone(64, .1, .45, 'sine', 42, .14); }, fall() { A.tone(1250, .55, .15, 'sine', 260); },
  marble() { A.hiss(.12, .4, 4500, 'highpass'); for (let i = 0; i < 26; i++) A.tone(1700 + Math.random() * 1900, .05, .09, 'sine', 0, .03 + Math.pow(Math.random(), 1.6) * 1.1); }, clatter() { for (let i = 0; i < 9; i++) { A.hiss(.04, .32 * (1 - i / 12), 900 + Math.random() * 900, 'bandpass', 0, i * .065 + Math.random() * .02); A.tone(200 + Math.random() * 160, .05, .18, 'square', 0, i * .065); } }, lid() { for (let i = 0; i < 24; i++) A.tone(520 + i * 9, .07, .16 * (1 - i / 30), 'triangle', 0, i * (.09 - i * .0026)); A.hiss(.1, .5, 2500); },
  coins() { for (let i = 0; i < 16; i++) A.tone(2300 + Math.random() * 1500, .1, .09, 'triangle', 0, .04 + Math.random() * .6); SFX0.glass(); }, wood() { A.tone(180, .1, .5, 'square', 80); A.hiss(.07, .4, 900, 'lowpass'); for (let i = 0; i < 7; i++) A.tone(700 + Math.random() * 300, .03, .1, 'square', 0, .1 + i * .045); }, paper() { for (let i = 0; i < 7; i++) A.hiss(.06, .13, 3600, 'highpass', 0, i * .07); }, soft() { A.tone(120, .1, .25, 'sine', 70); A.hiss(.07, .12, 700, 'lowpass'); }, pour() { A.hiss(.9, .28, 3800, 'bandpass', 2400); },
  ring() { for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) A.tone(i % 2 ? 1300 : 1050, .045, .14, 'square', 0, j * .62 + i * .045); }, radio() { A.hiss(.25, .2, 2600); [523, 659, 784, 659, 880, 784].forEach((f, i) => A.tone(f, .16, .14, 'square', 0, .25 + i * .14)); }, fanon() { for (let i = 0; i < 12; i++) A.hiss(.08, .12, 700, 'bandpass', 0, i * .07); },
  ama(p = 1) { if (A.gap('ama', .25)) return; A.talk(4, 300 * p, .13, 'sawtooth', .09); }, agong() { A.talk(5, 150, .13, 'sawtooth', .1); }, kid() { A.talk(5, 520, .11, 'square', .08); }, tell() { A.talk(7, 640, .18, 'square', .08); }, tv(p = 1) { if (A.gap('tv', .4)) return; A.talk(5, 200 * p, .035, 'sawtooth', .09); }, snore() { A.hiss(.5, .1, 300, 'bandpass', 180, 0, null, 3); A.hiss(.35, .06, 900, 'bandpass', 1400, .55, null, 3); }, popb() { A.tone(700, .05, .3, 'sine', 1500); A.hiss(.03, .3, 3000); },
  drama() { [330, 330, 440].forEach((f, i) => { A.tone(f, i === 2 ? .8 : .16, .16, 'sawtooth', 0, i * .17, null, .02); A.tone(f * 1.5, i === 2 ? .8 : .16, .1, 'sawtooth', 0, i * .17, null, .02); }); A.tone(65, .9, .5, 'sine', 40, .34); }, squeak() { for (let i = 0; i < 4; i++) A.tone(2400 + Math.random() * 700, .05, .12, 'sine', 3300, i * .08); }, bark() { for (const a of [0, .16]) { A.tone(420, .09, .3, 'sawtooth', 210, a); A.hiss(.05, .2, 1200, 'bandpass', 0, a); } },
  wind() { A.hiss(1.6, .3, 420, 'bandpass', 900, 0, null, 4); A.tone(330, 1.5, .07, 'sine', 290, 0, null, .05); }, ghost() { A.tone(520, .9, .1, 'sine', 660, 0, null, .04); A.tone(780, .8, .06, 'sine', 990, .1, null, .04); }, star(p = 1) { A.tone(880 * p, .1, .2, 'triangle'); A.tone(1320 * p, .3, .2, 'triangle', 0, .08); A.hiss(.1, .1, 7000, 'highpass'); }, stampit() { A.tone(110, .2, .7, 'sine', 45); A.hiss(.07, .4, 700, 'lowpass'); }, page() { A.hiss(.12, .16, 3400, 'highpass'); }, swat() { A.hiss(.12, .3, 1500, 'bandpass', 3000); A.hiss(.05, .7, 1800, 'bandpass', 0, .12); A.tone(190, .1, .5, 'square', 70, .12); },
};
// 撥弦：短、乾、偷偷摸摸
const pizz = (f, d, at, M) => { A.tone(f, .17, .3, 'triangle', f * .995, at, M); A.tone(f * 2, .07, .1, 'square', 0, at, M); A.hiss(.02, .06, f * 3, 'bandpass', 0, at, M); };
const sneak = (c, i, at, M, st, bar) => { const [r, t, f] = chord(c); if (i === 0 || i === 4) A.tone(i ? f / 2 : r / 2, .2, .42, 'triangle', 0, at, M); if (i % 4 === 2) for (const q of [r, t, f]) A.tone(q * 2, .06, .05, 'square', 0, at, M); if (i % 2 === 1) A.hiss(.025, .07, 6500, 'highpass', 0, at, M); if (i === 6 && bar % 2) A.tone(940, .04, .12, 'sine', 0, at, M); if (i === 7 && bar % 4 === 3) { A.tone(740, .05, .12, 'sine', 0, at, M); A.tone(620, .05, .12, 'sine', 0, at + st * .5, M); } };
const night8 = (c, i, at, M, st, bar) => { sneak(c, i, at, M, st, bar); const [r, t, f] = chord(c); if (i === 0) for (const q of [r, t, f]) A.tone(q, st * 7, .035, 'sawtooth', 0, at, M, .008); };
const ghostb = (c, i, at, M, st, bar) => { const [r, t, f] = chord(c); if (i === 0) { A.tone(r / 2, st * 6, .3, 'sine', 0, at, M); A.tone(1980, 1.2, .07, 'sine', 0, at, M); A.tone(2970, .8, .03, 'sine', 0, at, M); } if (i === 4) A.tone(f / 2, .22, .32, 'triangle', 0, at, M); if (i === 2 || i === 6) A.tone(820, .05, .16, 'square', 700, at, M); if (i === 3 && bar % 2) for (const q of [t, f]) A.tone(q * 2, st * 3, .03, 'sine', 0, at, M, .03); };
const newyear = (c, i, at, M, st, bar) => { const [r, t, f] = chord(c); if (i % 2 === 0) A.tone(i % 4 ? f / 2 : r / 2, .16, .4, 'triangle', 0, at, M); if (i % 4 === 0 || i === 6 || i === 3) A.tone(130, .12, .4, 'sine', 60, at, M); if (i % 2) for (const q of [r, t, f]) A.tone(q * 2, .05, .045, 'square', 0, at, M); if (i === 2 || i === 6 || i === 7) A.hiss(.09, .12, 5200, 'bandpass', 0, at, M); if (i === 0 && bar % 4 === 0) { A.tone(260, .7, .1, 'triangle', 235, at, M); A.hiss(.5, .1, 3800, 'bandpass', 2500, at, M); } };
const goldb = (c, i, at, M, st, bar) => { const [r, t, f] = chord(c); for (const q of [r, t, f]) { A.tone(q * 2, st * .46, .05, 'sawtooth', 0, at, M); A.tone(q * 2, st * .46, .05, 'sawtooth', 0, at + st * .5, M); } if (i % 4 === 0) { A.tone(r / 2, .3, .5, 'sawtooth', 0, at, M); A.tone(90, .18, .6, 'sine', 40, at, M); } if (i % 4 === 3) A.hiss(.12, .2, 1500, 'bandpass', 0, at, M); };
const vio = (f, d, at, M) => { A.tone(f, d * .97, .15, 'sawtooth', 0, at, M, .025); A.tone(f * 1.004, d * .97, .1, 'sawtooth', 0, at, M, .02); };
const SONGS = {
  day: { bpm: 104, inst: pizz, back: sneak, swing: .16, chords: ['Am', 'Am', 'Dm', 'E', 'Am', 'F', 'E', 'Am'], lead: seq('A4 - E5 - D#5 - E5 -  A4 - C5 B4 A4 - - -  D5 - A4 - G#4 - A4 -  B4 - G#4 - E4 - - -  A4 - E5 - D#5 - E5 G5  F5 - C5 - A4 - F4 -  E4 F4 E4 D#4 E4 - G#4 -  A4 - - E4 A3 - - -') },
  night: { bpm: 112, inst: pizz, back: night8, swing: .1, chords: ['Dm', 'Dm', 'Gm', 'Dm', 'F', 'Gm', 'A', 'Dm'], lead: seq('D5 - - A4 - - F4 -  D4 - F4 - A4 - - -  A#4 - - G4 - - D4 -  F4 E4 D4 - A3 - - -  C5 - - A4 - - F4 -  G4 - A#4 - D5 - - -  C#5 - E5 - C#5 - A4 -  D5 - - - D4 - - -') },
  ghost: { bpm: 96, inst: (f, d, at, M) => { pizz(f, d, at, M); A.tone(f * 2, .5, .06, 'sine', 0, at, M, .01); }, back: ghostb, chords: ['Em', 'Em', 'C', 'B', 'Em', 'Am', 'B', 'Em'], lead: seq('E4 - G4 - B4 - A#4 -  B4 - - - G4 - E4 -  C5 - B4 - G4 - E4 -  D#4 - F#4 - B4 - - -  E5 - D#5 - D5 - C#5 -  C5 - A4 - E4 - - -  F#4 G4 F#4 F4 F#4 - D#4 -  E4 - - - B3 - - -') },
  hell: { bpm: 138, inst: (f, d, at, M) => { pizz(f, d, at, M); A.tone(f, d * .8, .05, 'square', 0, at, M, .01); }, back: newyear, chords: ['Am', 'Am', 'G', 'Am', 'F', 'G', 'E', 'Am'], lead: seq('A4 A4 - E5 - D5 C5 -  A4 - C5 - D5 - E5 -  G5 - E5 - D5 - B4 -  A4 - - - E4 - G4 -  A4 A4 - C5 - D5 E5 -  D5 - B4 - G4 - B4 -  E5 - D#5 - E5 - G#4 -  A4 - E4 - A3 - - -') },
  gold: { bpm: 150, inst: vio, back: goldb, chords: ['Am', 'F', 'G', 'E'], lead: seq('A5 . . . G5 . E5 .  F5 . . . E5 . C5 .  D5 . . E5 F5 . D5 .  E5 . . . G#5 . . .') },
};
// 音樂瞬間停：阿嬤回頭用。記得演到哪一格，她轉回去就接著
const music = n => { const s = n ? SONGS[n] : null; if (A.song === s) return; if (A.song) A.song.pos = A.i; A.song = s; A.i = s ? s.pos || 0 : 0; A.next = 0; if (A.x) { const g = A.mus.gain, t = A.x.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(s ? .42 : .0001, t); } };

// ---------- 圖：全部用程式畫 ----------
const shade = (g, x, y, w, h = w * .3, a = .28) => { el(x, y, w, h, 0, g); g.fillStyle = `rgba(30,12,4,${a})`; g.fill(); };
const K = (g, f, w = 2.4, s = INK) => ink(f, w, s, g);
const shine = (g, x, y, w, h, a = .5) => { rr(x, y, w, h, Math.min(w, h) / 2, g); g.fillStyle = `rgba(255,255,255,${a})`; g.fill(); };
// 玻璃罐：fn 畫裡面的東西
function jarArt(g, w, h, lid, fn, o = {}) {
  rr(-w / 2, -h, w, h, o.r || 9, g); K(g, o.gl || 'rgba(222,244,240,.92)', 0); g.save(); rr(-w / 2, -h, w, h, o.r || 9, g); g.clip(); if (fn) fn(g); shine(g, -w / 2 + 4, -h + 7, 4, h - 18, .65); shine(g, w / 2 - 8, -h + 10, 2.5, h * .4, .4); g.restore(); rr(-w / 2, -h, w, h, o.r || 9, g); K(g, null, 2.6);
  if (lid) { rr(-w / 2 + 1, -h - 9, w - 2, 12, 4, g); K(g, lid, 2.6); for (let x = -w / 2 + 6; x < w / 2 - 3; x += 5) line([[x, -h - 6], [x, -h]], 1.2, 'rgba(30,12,4,.35)', g); shine(g, -w / 2 + 4, -h - 7, w - 12, 2.4, .5); }
}
const label = (g, s, x, y, w, h, bg, col, size = 9) => { rr(x - w / 2, y - h / 2, w, h, 2.5, g); K(g, bg, 1.6); T(s, x, y + .5, size, { fill: col, max: w - 3 }, g); };
const dots = (g, list, r, cols, lw = 1.3) => list.forEach(([x, y], i) => { el(x, y, r, r, 0, g); K(g, cols[i % cols.length], lw); el(x - r * .3, y - r * .35, r * .28, r * .22, 0, g); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); });
const CANDY = ['#ff5b5b', '#ffd23f', '#5ac8e8', '#7fd06a', '#ff8fc0', '#a884e8'];
const oneOrange = (g, x, y, r) => { el(x, y, r, r * .94, 0, g); K(g, '#ff9a2e', 2.2); el(x - r * .35, y - r * .35, r * .3, r * .2, -.6, g); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); el(x + 1, y - r * .75, 1.8, 1.4, 0, g); g.fillStyle = '#3f7a35'; g.fill(); };
const flagpu = (g, x, y, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); line([[0, 0], [0, -26]], 2, '#8a5a2a', g); poly([[0, -26], [17, -20], [0, -13]], g); K(g, '#ffd23f', 1.8); T(tr('flagpu'), 6, -19.6, 6.5, { fill: '#c8352a' }, g); g.restore(); };
const ITEM_ART = {
  soda(g) { g.beginPath(); g.moveTo(-11, 0); g.lineTo(-11, -30); g.quadraticCurveTo(-11, -38, -5, -42); g.lineTo(-5, -58); g.lineTo(5, -58); g.lineTo(5, -42); g.quadraticCurveTo(11, -38, 11, -30); g.lineTo(11, 0); g.closePath(); K(g, '#8fe0d0'); g.save(); g.clip(); g.fillStyle = '#c9f5ea'; g.fillRect(-12, -58, 24, 26); for (const [x, y] of [[-3, -10], [4, -18], [0, -26], [5, -6], [-6, -20]]) { el(x, y, 1.6, 1.6, 0, g); g.fillStyle = '#fff'; g.fill(); } g.restore(); el(0, -47, 4, 4, 0, g); K(g, '#4aa0d8', 1.4); rr(-7, -63, 14, 7, 2, g); K(g, '#e8453a', 2); label(g, tr('ITEM_ART'), 0, -20, 22, 13, '#fff6e0', '#c8352a', 9); shine(g, -8, -34, 3, 28, .55); },
  egg(g) { rr(-28, -14, 56, 14, 3, g); K(g, '#c8a068'); for (const x of [-18, 0, 18]) { el(x, -17, 9.5, 12, 0, g); K(g, '#e4ece4', 2.2); for (const [a, b] of [[-3, -20], [3, -14], [1, -23]]) { el(x + a, b, 1.1, 1.1, 0, g); g.fillStyle = '#9fb0a6'; g.fill(); } shine(g, x - 5, -24, 3, 6, .8); } rr(-28, -12, 56, 12, 3, g); K(g, '#dcb67c'); T(tr('ITEM_ART.2'), 0, -5.5, 8.5, { fill: '#7a3a18' }, g); },
  soy(g) { g.beginPath(); g.moveTo(-14, 0); g.lineTo(-14, -34); g.quadraticCurveTo(-14, -43, -5, -47); g.lineTo(-5, -60); g.lineTo(5, -60); g.lineTo(5, -47); g.quadraticCurveTo(14, -43, 14, -34); g.lineTo(14, 0); g.closePath(); K(g, '#4a2214'); rr(-7, -67, 14, 9, 2, g); K(g, '#e8453a'); rr(-12.5, -31, 25, 22, 2, g); K(g, '#ffe9b0', 1.8); T(tr('ITEM_ART.3'), 0, -23, 10, { fill: '#c8352a' }, g); T(tr('ITEM_ART.4'), 0, -13.5, 7, { fill: INK }, g); shine(g, -11, -43, 3, 10, .45); },
  marble(g) { jarArt(g, 40, 50, '#e8453a', c => { const p = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) p.push([-17 + i * 8.6 + (j % 2) * 4, -5 - j * 8]); dots(c, p, 4.6, ['#4aa0d8', '#ff5b5b', '#7fd06a', '#ffd23f', '#a884e8', '#ff9a2e', '#5ac8e8']); }); label(g, tr('ITEM_ART.5'), 0, -20, 24, 13, '#fff6e0', '#26578c'); },
  lolly(g) { const c = CANDY; for (let i = 0; i < 7; i++) { const x = -15 + i * 5, y = -46 - (i % 3) * 8; line([[x * .7, -26], [x, y]], 2.4, '#fff', g); el(x, y, 7, 7, 0, g); K(g, c[i % 6], 2); g.beginPath(); g.arc(x, y, 3.6, 0, 4); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.6; g.stroke(); } poly([[-19, -34], [19, -34], [15, 0], [-15, 0]], g); K(g, '#ff6fa0'); g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.35)'; for (let x = -20; x < 22; x += 11) g.fillRect(x, -36, 5, 40); g.restore(); label(g, tr('ITEM_ART.6'), 0, -15, 32, 12, '#fff6e0', '#c8352a', 8); },
  plum(g) { jarArt(g, 38, 44, '#3f8a5a', c => { const p = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) p.push([-17 + i * 8.5 + (j % 2) * 4, -5 - j * 9]); p.forEach(([x, y]) => { el(x, y, 5.2, 4.6, 0, c); K(c, '#a8402a', 1.3); line([[x - 2, y - 1], [x + 1, y + 2]], 1, '#5e1c10', c); }); }); label(g, tr('ITEM_ART.7'), 0, -18, 24, 13, '#fff6e0', '#a8402a'); },
  duster(g) { g.save(); g.translate(-27, -9); g.rotate(-.1); line([[0, 0], [30, 0]], 6.4, INK, g); line([[0, 0], [30, 0]], 3.2, '#e0b060', g); for (const x of [5, 12, 19]) line([[x, -1.6], [x, 1.6]], 1.2, '#8a5a2a', g); g.beginPath(); g.arc(-4, 0, 4, 0, TAU); g.strokeStyle = '#c8352a'; g.lineWidth = 2.4; g.stroke(); const c = ['#a8522a', '#e08a3a', '#7a3418', '#f0ae5a']; for (let i = 0; i < 9; i++) for (const s of [1, -1]) { g.save(); g.translate(27 + i * 3.4, 0); g.rotate(s * (.95 - i * .06)); el(7, 0, 11 - Math.abs(i - 4) * .5, 5, 0, g); K(g, c[(i + (s > 0 ? 1 : 0)) % 4], 1.7); g.restore(); } el(60, 0, 8, 6, 0, g); K(g, '#e08a3a', 1.7); g.restore(); },
  patch(g) { for (let i = 0; i < 3; i++) { g.save(); g.translate(-3 + i * 3, -6 - i * 7); g.rotate((i - 1) * .06); rr(-21, -7, 42, 13, 2, g); K(g, ['#e6f0d8', '#fff6e0', '#d7ecd0'][i], 2.2); g.restore(); } T(tr('ITEM_ART.8'), -1, -20, 10, { fill: '#2f7a4a' }, g); el(14, -21, 3.4, 3.4, 0, g); K(g, '#e8453a', 1.2); },
  cal(g) { rr(-22, -58, 44, 56, 3, g); K(g, '#c8352a'); rr(-19, -48, 38, 44, 1, g); K(g, '#fffdf4', 1.8); T(tr('ITEM_ART.9'), -12, -40, 7, { fill: '#c8352a' }, g); T(tr('ITEM_ART.10'), 12, -40, 7, { fill: '#c8352a' }, g); T(tr('priceTag'), 0, -25, 21, { fill: '#2f7a4a' }, g); T(tr('ITEM_ART.11'), 0, -10, 6.5, { fill: INK }, g); poly([[11, -4], [19, -12], [19, -4]], g); K(g, '#e8dcc0', 1.2); el(0, -58, 3, 3, 0, g); K(g, '#ffd23f', 1.6); },
  noodle(g) { const c = [['#e8453a', tr('ITEM_ART.12')], ['#ffb52e', tr('ITEM_ART.13')], ['#3f8a5a', tr('ITEM_ART.14')], ['#e8453a', tr('ITEM_ART.15')], ['#4a90d9', tr('ITEM_ART.16')]]; c.forEach(([f, s], i) => { g.save(); g.translate([0, 3, -2, 4, 1][i], -i * 16.5); g.rotate([0, .03, -.03, .06, -.05][i]); rr(-25, -16, 50, 16, 3, g); K(g, f, 2.2); rr(-11, -13.5, 22, 11, 2, g); K(g, '#fff6e0', 1.2); T(s, 0, -7.6, 8, { fill: INK }, g); shine(g, -22, -14, 6, 2.4, .5); g.restore(); }); },
  abacus(g) { rr(-31, -34, 62, 34, 3, g); K(g, '#8a4a24'); rr(-27, -30, 54, 26, 2, g); K(g, '#f1d9a8', 1.6); line([[-27, -21], [27, -21]], 2.6, '#8a4a24', g); for (let i = 0; i < 7; i++) { const x = -22.5 + i * 7.5; line([[x, -30], [x, -4]], 1.2, '#5e2c14', g); for (const y of [-25, -16 + (i % 3), -11 + (i % 2) * 2, -7]) { el(x, y, 3.3, 2.3, 0, g); K(g, i % 2 ? '#c8352a' : '#3a2018', 1); } } },
  lid(g) { el(0, -7, 29, 7.5, 0, g); K(g, '#a8682e'); el(0, -10, 28, 7, 0, g); K(g, '#cf9250'); for (const y of [-13, -8]) line([[-20, y], [20, y]], 1.2, 'rgba(80,36,12,.5)', g); rr(-9, -22, 18, 11, 4, g); K(g, '#8a4a24'); shine(g, -6, -20, 9, 2.6, .4); },
  clock(g) { for (const s of [-1, 1]) { el(s * 11, -40, 8, 6, s * .5, g); K(g, '#ffd23f'); line([[s * 9, -5], [s * 14, 0]], 4.4, INK, g); } line([[0, -42], [0, -48]], 3.4, INK, g); el(0, -22, 19, 19, 0, g); K(g, '#4a90d9', 2.8); el(0, -22, 14, 14, 0, g); K(g, '#fffdf4', 1.8); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; el(Math.cos(a) * 11, -22 + Math.sin(a) * 11, 1, 1, 0, g); g.fillStyle = INK; g.fill(); } line([[0, -22], [0, -31]], 2.4, INK, g); line([[0, -22], [6, -19]], 2.4, '#c8352a', g); },
  phone(g) { g.beginPath(); g.moveTo(-26, 0); g.lineTo(-20, -24); g.lineTo(20, -24); g.lineTo(26, 0); g.closePath(); K(g, '#d8382e', 2.8); el(0, -12, 11, 9, 0, g); K(g, '#fff6e0', 1.8); for (let i = 0; i < 9; i++) { const a = -2 + i * .55; el(Math.cos(a) * 7, -12 + Math.sin(a) * 5.6, 1.5, 1.4, 0, g); g.fillStyle = INK; g.fill(); } g.beginPath(); g.moveTo(-29, -26); g.quadraticCurveTo(-29, -41, -14, -39); g.lineTo(14, -39); g.quadraticCurveTo(29, -41, 29, -26); g.lineTo(17, -26); g.quadraticCurveTo(15, -32, 8, -32); g.lineTo(-8, -32); g.quadraticCurveTo(-15, -32, -17, -26); g.closePath(); K(g, '#d8382e', 2.8); shine(g, -16, -38, 24, 2.6, .5); },
  radio(g) { line([[16, -38], [30, -62]], 2.4, INK, g); el(30, -62, 2, 2, 0, g); K(g, '#ffd23f', 1); rr(-30, -39, 60, 39, 6, g); K(g, '#a8682e', 2.8); el(-13, -19, 13, 13, 0, g); K(g, '#5e2c14', 2); for (let i = -9; i < 10; i += 4.5) line([[-13 + i, -28], [-13 + i, -10]], 1.4, '#c98a4a', g); rr(4, -33, 21, 10, 2, g); K(g, '#fff0b8', 1.6); line([[12, -32], [12, -24]], 1.8, '#c8352a', g); for (const x of [8.5, 20.5]) { el(x, -12, 5, 5, 0, g); K(g, '#ffd23f', 1.8); line([[x, -12], [x + 2, -15.4]], 1.4, INK, g); } rr(-26, -44, 52, 6, 3, g); K(g, '#5e2c14', 2); },
  piggy(g) { for (const x of [-13, 11]) { rr(x - 5, -8, 10, 9, 3, g); K(g, '#f07a9a'); } el(0, -23, 26, 19, 0, g); K(g, '#ff9db8', 2.8); g.beginPath(); g.arc(-28, -25, 4.5, 0, 5); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); poly([[7, -39], [10, -51], [19, -38]], g); K(g, '#f07a9a'); el(24, -21, 7, 7.5, 0, g); K(g, '#f07a9a'); for (const x of [22, 27]) { el(x, -21, 1.2, 2, 0, g); g.fillStyle = INK; g.fill(); } el(14, -29, 2.2, 2.8, 0, g); g.fillStyle = INK; g.fill(); rr(-9, -42, 14, 4, 2, g); K(g, INK, 0); T(tr('ITEM_ART.17'), -5, -21, 14, { fill: '#c8352a' }, g); el(16, -20, 3, 2, 0, g); g.fillStyle = 'rgba(240,60,80,.4)'; g.fill(); shine(g, -16, -37, 10, 3, .6); },
  thermos(g) { rr(-17, -58, 34, 58, 6, g); K(g, '#e8453a', 2.8); g.save(); g.clip(); g.fillStyle = '#c42f28'; g.fillRect(-18, -58, 9, 60); for (const [x, y] of [[-2, -40], [9, -24], [-4, -14]]) { for (let i = 0; i < 5; i++) { el(x + Math.cos(i * 1.257) * 4, y + Math.sin(i * 1.257) * 4, 3.2, 3.2, 0, g); g.fillStyle = '#ffe08a'; g.fill(); } el(x, y, 2.2, 2.2, 0, g); g.fillStyle = '#fff'; g.fill(); } g.restore(); rr(-14, -72, 28, 15, 5, g); K(g, '#eef2f0'); rr(-6, -78, 12, 8, 3, g); K(g, '#c9d2ce', 2); g.beginPath(); g.moveTo(17, -50); g.quadraticCurveTo(31, -46, 29, -30); g.quadraticCurveTo(28, -20, 17, -20); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#eef2f0'; g.lineWidth = 3; g.stroke(); },
  cups(g) { const cup = (x, y) => { poly([[x - 9, y - 19], [x + 9, y - 19], [x + 7, y], [x - 7, y]], g); K(g, 'rgba(214,240,246,.95)', 2.2); line([[x - 8, y - 12], [x + 8, y - 12]], 2.4, '#ff8fa8', g); shine(g, x - 5.4, y - 16, 2.4, 12, .8); }; for (const x of [-18, 0, 18]) cup(x, 0); for (const x of [-9, 9]) cup(x, -19); cup(0, -38); },
  maneki(g) { rr(-22, -9, 44, 9, 3, g); K(g, '#c8352a'); el(0, -24, 20, 19, 0, g); K(g, '#fffaf0', 2.8); el(-9, -7, 6, 4, 0, g); K(g, '#fffaf0', 2); el(9, -7, 6, 4, 0, g); K(g, '#fffaf0', 2); for (const s of [-1, 1]) { poly([[s * 17, -54], [s * 15, -69], [s * 5, -62]], g); K(g, '#fffaf0'); poly([[s * 14, -58], [s * 13.4, -64], [s * 9, -61]], g); K(g, '#e8453a', 0); } el(0, -48, 20, 16, 0, g); K(g, '#fffaf0', 2.8); g.beginPath(); g.moveTo(-15, -35); g.quadraticCurveTo(0, -29, 15, -35); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#e8453a'; g.lineWidth = 4; g.stroke(); el(0, -30, 4, 4, 0, g); K(g, '#ffd23f', 1.6); for (const s of [-1, 1]) { line([[s * 11, -54], [s * 4, -51]], 2.2, INK, g); el(s * 7, -48.5, 2.6, 2.6, 0, g); g.fillStyle = INK; g.fill(); el(s * 12, -43, 3, 2, 0, g); g.fillStyle = 'rgba(240,80,80,.45)'; g.fill(); } poly([[-2, -45], [2, -45], [0, -42.6]], g); K(g, '#e8453a', 1); g.beginPath(); g.arc(-3, -42, 3, 0, Math.PI); g.arc(3, -42, 3, 0, Math.PI); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(); el(-6, -19, 9, 12, .2, g); K(g, '#ffd23f', 2); T(tr('ITEM_ART.18'), -6, -19, 7, { fill: '#a33a12' }, g); },
  fan(g) { el(0, -4, 20, 6, 0, g); K(g, '#3f9a8a', 2.6); line([[0, -6], [0, -36]], 8, INK, g); line([[0, -6], [0, -36]], 4.4, '#e8efe8', g); el(0, -52, 27, 27, 0, g); K(g, '#eafaf4', 2.8); for (let i = 0; i < 4; i++) { g.save(); g.translate(0, -52); g.rotate(i * TAU / 4 + .4); el(11, 0, 11, 7, .3, g); K(g, '#5ac0ae', 1.8); g.restore(); } g.strokeStyle = 'rgba(42,23,18,.5)'; g.lineWidth = 1; for (let i = 0; i < 16; i++) { const a = i * TAU / 16; g.beginPath(); g.moveTo(0, -52); g.lineTo(Math.cos(a) * 26, -52 + Math.sin(a) * 26); g.stroke(); } el(0, -52, 16, 16, 0, g); g.stroke(); el(0, -52, 5, 5, 0, g); K(g, '#ffd23f', 1.8); },
  cat2(g) { g.beginPath(); g.moveTo(-26, -8); g.quadraticCurveTo(-46, -10, -38, -24); g.strokeStyle = INK; g.lineWidth = 10; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#d8cfc4'; g.lineWidth = 5.4; g.stroke(); el(-3, -16, 31, 17, 0, g); K(g, '#e9e2d8', 2.8); for (const x of [-16, -6, 4]) line([[x, -32], [x + 2, -24]], 3, '#b9ab9a', g); for (const s of [0, 1]) { poly([[10 + s * 17, -31], [11 + s * 18, -44], [20 + s * 12, -36]], g); K(g, '#e9e2d8'); } el(21, -23, 15.5, 13.5, 0, g); K(g, '#e9e2d8', 2.8); for (const x of [15, 26]) { g.beginPath(); g.arc(x, -25, 3.4, .2, Math.PI - .2); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); } el(21, -20, 1.8, 1.3, 0, g); K(g, '#ff8fa8', .8); rr(6, -6, 18, 7, 3.5, g); K(g, '#fff', 2); },
  teapot(g) { g.beginPath(); g.moveTo(20, -20); g.quadraticCurveTo(34, -20, 35, -40); g.lineTo(42, -40); g.quadraticCurveTo(40, -12, 20, -9); g.closePath(); K(g, '#8a4a24', 2.6); g.beginPath(); g.arc(-25, -21, 11, 1.2, 5.1); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#8a4a24'; g.lineWidth = 4.6; g.stroke(); el(0, -20, 26, 20, 0, g); K(g, '#a85a2c', 3); g.save(); el(0, -20, 26, 20, 0, g); g.clip(); g.fillStyle = 'rgba(60,20,6,.25)'; g.fillRect(-30, -12, 60, 20); g.restore(); el(0, -37, 14, 5, 0, g); K(g, '#8a4a24', 2.4); el(0, -43, 5, 4.4, 0, g); K(g, '#ffd23f', 2.2); T(tr('ITEM_ART.19'), 0, -19, 15, { fill: '#ffd98a', st: '#6b2f12', lw: 3 }, g); shine(g, -17, -31, 12, 4, .45); },
  pine(g) { for (let i = -3; i <= 3; i++) { g.save(); g.translate(i * 1.5, -42); g.rotate(i * .3); g.beginPath(); g.moveTo(-4, 2); g.quadraticCurveTo(-3, -16, 0, -26); g.quadraticCurveTo(3, -16, 4, 2); g.closePath(); K(g, i % 2 ? '#4f9a4a' : '#6fbc58', 1.8); g.restore(); } el(0, -22, 17, 22, 0, g); K(g, '#f2a52e', 2.8); g.save(); el(0, -22, 16, 21, 0, g); g.clip(); g.strokeStyle = '#a8621a'; g.lineWidth = 1.5; for (let i = -60; i < 60; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 44, -44); g.moveTo(i, 0); g.lineTo(i - 44, -44); g.stroke(); } g.restore(); rr(-13, -28, 26, 11, 2, g); K(g, '#c8352a', 1.6); T(tr('ITEM_ART.20'), 0, -22, 9, { fill: '#ffd23f' }, g); },
  cans(g) { const can = (x, y, c, i) => { rr(x - 9, y - 17, 18, 17, 2, g); K(g, c, 2.2); rr(x - 9, y - 13, 18, 9, 0, g); g.fillStyle = '#fff6e0'; g.fill(); T(words('ITEM_ART.21')[i % 5], x, y - 8, 7.5, { fill: '#c8352a' }, g); el(x, y - 17, 9, 2.4, 0, g); K(g, '#d8e0e2', 1.8); }; let n = 0; for (const [k, y] of [[3, 0], [2, -18], [1, -36]]) for (let i = 0; i < k; i++) can((i - (k - 1) / 2) * 18.5, y, ['#e8453a', '#ffb52e', '#3f9a5a', '#4a90d9'][n % 4], n++); rr(-24, -5, 48, 6, 2, g); K(g, '#ff6fa0', 1.8); flagpu(g, 4, -50, .15); },
  cookie(g) { const b = (x, y, c, a, s) => { g.save(); g.translate(x, y); g.rotate(a); rr(-13, -9, 26, 18, 3, g); K(g, c, 2.1); poly([[-13, -9], [-10, -5], [-13, 0], [-10, 5], [-13, 9]], g); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); T(s, 1, .5, 7.5, { fill: '#fff', st: INK, lw: 2 }, g); g.restore(); }; b(-15, -10, '#e8453a', .1, tr('ITEM_ART.22')); b(13, -10, '#4a90d9', -.08, tr('ITEM_ART.23')); b(-6, -26, '#ffb52e', -.15, tr('ITEM_ART.24')); b(10, -28, '#3f9a5a', .2, tr('ITEM_ART.25')); b(1, -43, '#ff6fa0', -.06, tr('ITEM_ART.26')); flagpu(g, 8, -48, .1); },
  chick(g) { el(0, -5, 30, 7, 0, g); K(g, '#fff6e0'); g.beginPath(); g.moveTo(-22, -10); g.bezierCurveTo(-28, -34, -4, -40, 10, -32); g.bezierCurveTo(28, -26, 26, -10, 18, -8); g.closePath(); K(g, '#f2c15a', 2.8); el(-2, -18, 11, 8, -.4, g); K(g, '#e6ad42', 2); line([[14, -26], [22, -42], [18, -48]], 9, INK, g); line([[14, -26], [22, -42], [18, -48]], 5, '#f2c15a', g); el(17, -50, 7, 6, 0, g); K(g, '#f2c15a'); poly([[11, -52], [3, -49], [11, -47]], g); K(g, '#e88a2e', 1.8); g.beginPath(); g.moveTo(13, -55); g.quadraticCurveTo(14, -62, 17, -57); g.quadraticCurveTo(20, -63, 21, -55); g.closePath(); K(g, '#e8453a', 1.8); line([[14, -52], [17, -50]], 1.4, INK, g); line([[17, -52], [14, -50]], 1.4, INK, g); line([[-20, -14], [-31, -20]], 5.4, INK, g); line([[-20, -14], [-31, -20]], 2.4, '#e88a2e', g); shine(g, -8, -32, 12, 3, .5); },
  gold(g) { for (let i = 0; i < 4; i++) { rr(-22 + (i % 2), -10 - i * 8, 44, 9, 1.5, g); K(g, i % 2 ? '#f4d27a' : '#ffe39a', 2); } rr(-20, -43, 40, 9, 1.5, g); K(g, '#ffe39a', 2); rr(-10, -41, 20, 6, 1, g); K(g, '#ffb52e', 1.2); rr(-5, -42, 10, 43, 0, g); K(g, '#e8453a', 1.6); },
  rice(g) { g.beginPath(); g.moveTo(-26, 0); g.quadraticCurveTo(-32, -30, -21, -50); g.quadraticCurveTo(0, -56, 21, -50); g.quadraticCurveTo(32, -30, 26, 0); g.closePath(); K(g, '#fbf4e0', 2.8); g.beginPath(); g.moveTo(-21, -50); g.quadraticCurveTo(-10, -62, 0, -54); g.quadraticCurveTo(12, -62, 21, -50); g.quadraticCurveTo(0, -46, -21, -50); g.closePath(); K(g, '#e8dcb8', 2.4); el(0, -25, 15, 15, 0, g); K(g, '#e8453a', 2); T(tr('ITEM_ART.27'), 0, -24.5, 19, { fill: '#fff' }, g); for (const s of [-1, 1]) line([[s * 19, -42], [s * 22, -10]], 1.3, 'rgba(120,80,40,.4)', g); },
  taboo(g) { el(0, -5, 31, 7, 0, g); K(g, '#e8efe8'); el(0, -7, 25, 4.4, 0, g); K(g, '#b9d0c4', 1.2); oneOrange(g, -13, -14, 9.5); oneOrange(g, 8, -14, 9.5); rr(-9, -34, 18, 18, 4, g); K(g, '#c8352a', 2.4); for (const [x, a] of [[-4, -.12], [0, 0], [4, .12]]) { g.save(); g.translate(x, -32); g.rotate(a); line([[0, 0], [0, -30]], 2.2, '#c8352a', g); el(0, -31, 2, 2, 0, g); K(g, '#ffb52e', .8); g.restore(); } T(tr('ITEM_ART.28'), 0, -24, 11, { fill: '#ffd23f' }, g); },
  orange(g) { for (const [x, y] of [[-18, -10], [0, -10], [18, -10], [-9, -26], [9, -26], [0, -42]]) oneOrange(g, x, y, 10); el(0, -2, 27, 5, 0, g); K(g, '#e8453a', 2); rr(-9, -33, 18, 18, 2, g); g.save(); g.restore(); K(g, '#e8453a', 1.6); T(tr('ITEM_ART.29'), 0, -24, 11, { fill: '#ffd23f' }, g); },
  cake(g) { el(0, -4, 27, 6, 0, g); K(g, '#7fb56a'); rr(-22, -25, 44, 21, 7, g); K(g, '#c98a4a', 2.8); el(0, -25, 22, 7, 0, g); K(g, '#dda260', 2.6); el(0, -25.5, 6, 3, 0, g); K(g, '#e8453a', 1.6); T(tr('ITEM_ART.30'), 0, -12, 9, { fill: '#fff', st: '#7a3a18', lw: 2.4 }, g); shine(g, -15, -29, 8, 2.4, .5); },
  box(g) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .39; g.lineTo(Math.cos(a) * 30, -16 + Math.sin(a) * 15); } g.closePath(); K(g, '#c8352a', 2.8); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .39; g.lineTo(Math.cos(a) * 25, -19 + Math.sin(a) * 11.5); } g.closePath(); K(g, '#ffd98a', 2); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; line([[0, -19], [Math.cos(a) * 24, -19 + Math.sin(a) * 11]], 1.4, '#a8682e', g); } const c = ['#8a4a24', '#ff8fc0', '#7fd06a', '#ffd23f', '#5e2c14', '#ff5b5b', '#fff', '#a884e8']; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .39; dots(g, [[Math.cos(a) * 15 - 2, -20 + Math.sin(a) * 7], [Math.cos(a) * 17 + 2, -18 + Math.sin(a) * 7]], 2.4, [c[i]], 1); } el(0, -19.5, 6, 4, 0, g); K(g, '#c8352a', 1.4); },
  narc(g) { for (let i = 0; i < 7; i++) { const x = -14 + i * 4.6, h = 50 + (i % 3) * 9; g.beginPath(); g.moveTo(x * .6 - 2, -16); g.quadraticCurveTo(x * 1.1, -h * .6, x * 1.35, -h); g.quadraticCurveTo(x * 1.1 + 5, -h * .6, x * .6 + 3, -16); g.closePath(); K(g, i % 2 ? '#4f9a4a' : '#79c060', 1.6); } for (const [x, y] of [[-13, -60], [3, -72], [15, -58], [-2, -50]]) { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; el(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4, 3, a, g); K(g, '#fff', 1.2); } el(x, y, 3.4, 3.4, 0, g); K(g, '#ffd23f', 1.4); } g.beginPath(); g.moveTo(-23, -20); g.quadraticCurveTo(-20, 0, -11, 0); g.lineTo(11, 0); g.quadraticCurveTo(20, 0, 23, -20); g.closePath(); K(g, '#4a90c8', 2.8); T(tr('ITEM_ART.31'), 0, -10, 11, { fill: '#fff' }, g); for (const x of [-9, 0, 9]) { el(x, -22, 6, 5, 0, g); K(g, '#e8cfa0', 1.8); } },
  fish(g) { el(0, -5, 36, 7.5, 0, g); K(g, '#e8f0f4'); el(0, -6.5, 30, 5, 0, g); g.strokeStyle = '#4a90c8'; g.lineWidth = 1.6; g.stroke(); poly([[-20, -18], [-37, -31], [-33, -17], [-38, -7]], g); K(g, '#c86a3a', 2.4); g.beginPath(); g.moveTo(-24, -17); g.quadraticCurveTo(-2, -40, 27, -19); g.quadraticCurveTo(4, -2, -24, -17); g.closePath(); K(g, '#e08a4a', 2.8); g.strokeStyle = '#8a3a18'; g.lineWidth = 1.5; for (const x of [-8, 0, 8]) { g.beginPath(); g.arc(x - 5, -18, 7, -.8, .8); g.stroke(); } el(18, -21, 3.4, 3.4, 0, g); K(g, '#fff', 1.5); el(18.6, -21, 1.2, 1.2, 0, g); g.fillStyle = INK; g.fill(); for (const [x, y] of [[-10, -30], [-2, -33], [6, -31]]) line([[x, y], [x + 6, y - 5]], 2.4, '#5aa84a', g); line([[-6, -28], [4, -29]], 2, '#e8453a', g); },
  envel(g) { [[-9, -.16, '#c42f28'], [8, .14, '#d8382e'], [0, -.02, '#e8453a']].forEach(([x, a, c], i) => { g.save(); g.translate(x, -24); g.rotate(a); rr(-13, -24, 26, 46, 3, g); K(g, c, 2.4); if (i === 2) { T(tr('ITEM_ART.17'), 0, -3, 15, { fill: '#ffd23f' }, g); rr(-8, 9, 16, 5, 2, g); K(g, '#ffd23f', 1); } g.beginPath(); g.moveTo(-13, -20); g.quadraticCurveTo(0, -10, 13, -20); g.strokeStyle = '#ffd98a'; g.lineWidth = 1.6; g.stroke(); g.restore(); }); },
  vase(g) { g.beginPath(); g.moveTo(-11, -82); g.lineTo(11, -82); g.quadraticCurveTo(5, -72, 7, -66); g.bezierCurveTo(30, -56, 28, -26, 13, 0); g.lineTo(-13, 0); g.bezierCurveTo(-28, -26, -30, -56, -7, -66); g.quadraticCurveTo(-5, -72, -11, -82); g.closePath(); K(g, '#f4f8fb', 3); g.save(); g.clip(); g.strokeStyle = '#2f62b0'; g.lineWidth = 2.2; for (const y of [-76, -64, -9]) { g.beginPath(); g.moveTo(-30, y); g.lineTo(30, y); g.stroke(); } g.beginPath(); g.moveTo(-22, -28); g.bezierCurveTo(-14, -52, 0, -20, 8, -42); g.bezierCurveTo(12, -52, 20, -46, 20, -38); g.lineWidth = 5; g.stroke(); g.lineWidth = 1.6; for (const [x, y] of [[-14, -46], [2, -52], [-4, -20], [14, -24]]) { g.beginPath(); g.arc(x, y, 4, 0, 5); g.stroke(); } el(13, -45, 2, 2, 0, g); g.fillStyle = '#c8352a'; g.fill(); g.restore(); shine(g, -17, -52, 4, 24, .8); },
};
const itemImg = id => bake('it_' + id, 130, 124, g => { g.translate(0, 54); ITEM_ART[id](g); }, 2.6);
const drawItem = (id, x, y, a = 0, s = 1) => { ctx.save(); ctx.translate(x, y); if (a) ctx.rotate(a); stamp(itemImg(id), 0, -54 * s, 0, s); ctx.restore(); };
// 圖鑑裡還沒推過的：剪影
const itemShade = id => bake('sh_' + id, 130, 124, g => { g.drawImage(itemImg(id).c, -65, -62, 130, 124); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#8a6f58'; g.fillRect(-65, -62, 130, 124); }, 1.6);

// ---------- 貓：坐姿高約 150，腳底中心在原點，面向右 ----------
// pose: idle push stare lick sleep roof luck loaf caught peek rub；reach 手要伸到哪（相對自己）
function catArt(g, c, o = {}) {
  const t = o.t || 0, p = o.pose || 'idle', k = (f, w = 3) => ink(f, w, INK, g), br = Math.sin(t * 2.4) * 1.2, dark = c.pat === 'black' || c.pat === 'tux', lineC = dark ? '#6b6278' : c.c2;
  const loaf = p === 'loaf' || p === 'sleep', sh = loaf ? 46 : 0, puff = p === 'caught' ? 1 : 0;
  // 尾巴
  const tw = p === 'caught' ? 0 : Math.sin(t * (p === 'stare' ? 5 : 1.8)) * 9; g.beginPath(); g.moveTo(-30, -14); if (puff) g.bezierCurveTo(-70, -20, -64, -70, -56, -104); else g.bezierCurveTo(-66, -4, -76, -34 + tw, -58, -52 + tw); g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = puff ? 31 : 19; g.stroke(); g.strokeStyle = c.pat === 'calico' ? c.c3 : c.c2; g.lineWidth = puff ? 25 : 13; g.stroke(); if (c.pat === 'stripe') { g.strokeStyle = c.c; g.lineWidth = puff ? 25 : 13; g.setLineDash([9, 11]); g.lineCap = 'butt'; g.stroke(); g.setLineDash([]); }
  // 身體
  const bh = 92 - sh + br; g.beginPath(); if (loaf) { g.moveTo(-50, -4); g.bezierCurveTo(-62, -48, -34, -64, 0, -62); g.bezierCurveTo(40, -62, 56, -40, 48, -4); g.quadraticCurveTo(0, 6, -50, -4); } else { g.moveTo(-42, -3); g.bezierCurveTo(-60, -40, -34, -78, -20, -bh); g.lineTo(24, -bh); g.bezierCurveTo(36, -66, 44, -30, 36, -3); g.quadraticCurveTo(0, 6, -42, -3); } g.closePath(); k(c.c, 3.4); g.save(); g.clip();
  if (c.pat === 'stripe') { for (const [x, y] of [[-48, -26], [-46, -42], [-40, -58]]) line([[x, y], [x + 22, y - 4]], 6, c.c2, g); }
  if (c.pat === 'calico') { el(-34, -34, 26, 22, .3, g); g.fillStyle = c.c2; g.fill(); el(-20, -76, 20, 16, 0, g); g.fillStyle = c.c3; g.fill(); }
  if (c.pat !== 'black') { el(loaf ? 30 : 17, loaf ? -20 : -44, loaf ? 26 : 20, loaf ? 20 : 40, 0, g); g.fillStyle = c.w; g.fill(); } else { el(14, -70, 14, 22, 0, g); g.fillStyle = 'rgba(140,125,165,.25)'; g.fill(); }
  g.fillStyle = 'rgba(40,15,5,.12)'; g.fillRect(-70, -12, 140, 20); g.restore();
  if (!loaf) { el(-20, -15, 25, 18, 0, g); k(c.pat === 'calico' ? c.c2 : c.c); el(2, -4, 14, 7, 0, g); k(c.pat === 'black' ? c.c : c.w); for (const x of [-2, 3]) line([[x + 2, -6], [x + 2, -1]], 1.6, lineC === c.c ? INK : INK, g); }
  // 靠後的那隻手（撐著）
  const leg = (x, y, x2, y2, w = 17) => { line([[x, y], [x2, y2]], w, INK, g); line([[x, y], [x2, y2]], w - 6, c.pat === 'calico' ? c.w : c.c, g); }, paw = (x, y, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); el(0, 0, 11.5, 9, 0, g); k(c.pat === 'black' ? c.c : c.w); for (const q of [-3, 3]) line([[5, q], [10, q * .8]], 1.6, INK, g); g.restore(); };
  if (!loaf && p !== 'luck') { leg(20, -46, 23, -10); paw(25, -5); }
  // 頭
  let hx = loaf ? 14 : 6, hy = (loaf ? -72 : -112) + br * .8, hr = 0; if (p === 'push') { hx += 8; hr = .05; } if (p === 'stare') hr = -.06; if (p === 'lick') { hx += 6; hy += 10; hr = .22; } if (p === 'sleep') { hy += 16; hr = .12; } if (p === 'roof') { hy -= 3; hr = -.3; } if (p === 'caught') hy -= 6; if (p === 'peek') { hx += 20; hy += 8; hr = .3; } if (p === 'rub') { hx += 16 + Math.sin(t * 22) * 6; hr = .25 + Math.sin(t * 22) * .12; }
  g.save(); g.translate(hx, hy); g.rotate(hr); const ear = p === 'caught' ? .5 : p === 'peek' ? .12 : 0, tl = Math.sin(t * 1.3) > .93 ? .2 : 0;
  for (const s of [-1, 1]) { g.save(); g.translate(s * 27, -22); g.rotate(s * (ear + (s > 0 ? tl : 0))); poly([[-s * 17, 5], [s * 5, -31], [s * 15, 11]], g); k(c.pat === 'calico' ? s < 0 ? c.c3 : c.c2 : c.c, 3.2); poly([[-s * 7, 0], [s * 4, -20], [s * 9, 5]], g); k('#ff9db0', 0); g.restore(); }
  g.beginPath(); g.moveTo(-43, -2); g.bezierCurveTo(-44, -42, 44, -42, 43, -2); g.bezierCurveTo(46, 26, 26, 35, 0, 35); g.bezierCurveTo(-26, 35, -46, 26, -43, -2); g.closePath(); k(c.c, 3.4); g.save(); g.clip();
  if (c.pat === 'stripe') { for (const x of [-9, 0, 9]) line([[x, -38], [x * .8, -22]], 5, c.c2, g); for (const s of [-1, 1]) for (const y of [2, 11]) line([[s * 46, y - 2], [s * 33, y]], 4.4, c.c2, g); }
  if (c.pat === 'calico') { el(-28, -22, 24, 22, .4, g); g.fillStyle = c.c3; g.fill(); el(30, -24, 22, 22, -.4, g); g.fillStyle = c.c2; g.fill(); }
  if (c.pat === 'tux') { g.beginPath(); g.moveTo(0, -24); g.quadraticCurveTo(8, 2, 34, 22); g.lineTo(0, 46); g.lineTo(-34, 22); g.quadraticCurveTo(-8, 2, 0, -24); g.fillStyle = c.w; g.fill(); } else if (c.pat !== 'black') { el(7, 18, 20, 15, 0, g); g.fillStyle = c.w; g.fill(); }
  g.restore();
  for (const x of [-24, 34]) { el(x, 13, 6, 3.6, 0, g); g.fillStyle = 'rgba(255,90,90,.3)'; g.fill(); }
  // 眼睛
  const lx = o.lx || 0, ly = o.ly || 0, ex = p === 'stare' ? [-16, 16] : [-11, 25], ew = 11, blink = (t % 4.1) > 4; const eyeC = c.pat === 'black' ? '#ffd84a' : c.pat === 'tux' ? '#c8ec6a' : '#ffffff';
  const closed = up => { for (const x of ex) { g.beginPath(); g.arc(x, up ? 3 : -3, 8, up ? Math.PI * 1.12 : .3, up ? Math.PI * 1.88 : Math.PI - .3); g.strokeStyle = dark ? '#ffe9a0' : INK; g.lineWidth = 3.4; g.lineCap = 'round'; g.stroke(); } };
  if (p === 'sleep' || p === 'lick' || blink && p !== 'caught' && p !== 'stare') closed(p === 'sleep' ? 0 : 1); else if (p === 'rub') closed(1); else for (const x of ex) {
    const h = p === 'caught' ? 14 : p === 'push' ? 8.4 : 11.5; el(x, -2, p === 'caught' ? 13 : ew, h, 0, g); k(eyeC, 2.6); g.save(); el(x, -2, ew, h, 0, g); g.clip(); const pw = p === 'caught' ? 2.6 : p === 'stare' ? 8 : 5.4; el(x + lx * 5, -2 + ly * 4, pw, p === 'caught' ? 3.4 : p === 'stare' ? 9 : 8, 0, g); g.fillStyle = INK; g.fill(); el(x + lx * 5 + 2.4, -5 + ly * 4, 2, 2.4, 0, g); g.fillStyle = '#fff'; g.fill(); if (p === 'push' || p === 'loaf' || p === 'luck') { g.fillStyle = c.pat === 'calico' ? c.c : c.c; g.fillRect(x - 14, -18, 28, p === 'push' ? 11 : 13); line([[x - 14, p === 'push' ? -7 : -5], [x + 14, p === 'push' ? -7 : -5]], 3, INK, g); } g.restore();
  }
  // 鼻、嘴、鬍鬚
  const mx = p === 'stare' ? 0 : 7; poly([[mx - 4.4, 9], [mx + 4.4, 9], [mx, 14]], g); k('#ff8fa0', 2); if (p === 'caught') { el(mx, 23, 5.4, 6, 0, g); k('#8b1d1d', 2.4); } else if (p === 'roof') { el(mx + 2, 20, 3, 3, 0, g); k('#8b1d1d', 2); } else { g.beginPath(); g.moveTo(mx - 8, 16); g.quadraticCurveTo(mx - 6, 21.5, mx, 16); g.quadraticCurveTo(mx + 6, 21.5, mx + 8, 16); g.strokeStyle = dark && c.pat === 'black' ? '#d8cfe6' : INK; g.lineWidth = 2.5; g.stroke(); if (o.meow > 0) { el(mx, 21, 5, 3 + 3 * Math.abs(Math.sin(t * 20)), 0, g); k('#8b1d1d', 2.2); } }
  for (const s of [-1, 1]) for (const y of [8, 15]) line([[mx + s * 25, y + 2], [mx + s * 47, y - 3 + (y - 8) * 1.2]], 1.8, dark ? '#b9afc8' : 'rgba(42,23,18,.75)', g);
  if (p === 'lick') { g.beginPath(); g.moveTo(mx - 1, 17); g.quadraticCurveTo(mx + 6, 28 + Math.sin(t * 13) * 4, mx + 9, 18); g.closePath(); k('#ff7f94', 2); }
  if (p === 'caught') { for (const [x, y] of [[-46, -26], [44, -36]]) { el(x, y, 4, 7, .3, g); k('#8fd3f0', 1.8); } }
  if (p === 'luck') { g.restore(); g.save(); g.translate(hx, hy); }
  g.restore();
  // 項圈鈴鐺
  if (!loaf && p !== 'peek') { g.beginPath(); g.moveTo(-22, -84); g.quadraticCurveTo(4, -72, 28, -84); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#e8453a'; g.lineWidth = 5; g.stroke(); el(6, -74, 6.4, 6.4, 0, g); k('#ffd23f', 2.4); line([[6, -73], [6, -69]], 2, INK, g); }
  // 特別姿勢的手
  if (p === 'lick') { const q = Math.sin(t * 13) * 4; leg(18, -56, 34, -78 + q, 17); paw(30, -86 + q, -1); }
  if (p === 'luck') { const q = Math.sin(t * 6) * .3; g.save(); g.translate(26, -72); g.rotate(q); leg(0, 0, 14, -46, 17); g.save(); g.translate(14, -52); el(0, 0, 12, 11, 0, g); k(c.pat === 'black' ? c.c : c.w); for (const z of [-4, 1, 6]) line([[z, 0], [z, 5]], 1.6, INK, g); g.restore(); g.restore(); el(-4, -38, 11, 15, .1, g); k('#ffd23f'); T(tr('catArt'), -4, -38, 9, { fill: '#a33a12' }, g); }
  if (p === 'sleep') T(tr('sleep'), 50 + Math.sin(t * 2) * 3, -104 - (t * 12 % 14), 18, { fill: '#fff', st: INK, lw: 4.5 }, g);
  if (p === 'roof') T('♪', 44 + Math.sin(t * 5) * 5, -146 - (t * 10 % 12), 20, { fill: '#ffd23f', st: INK, lw: 4.5 }, g);
  if (p === 'rub') for (let i = 0; i < 2; i++) { const q = (t * 1.6 + i * .5) % 1; T('♥', 40 + i * 14, -130 - q * 26, 17 * (1 - q * .5), { fill: '#ff5b7a', st: INK, lw: 4 }, g); }
}
// 伸長的那隻手：從肩膀到東西旁邊，越推越長（單獨畫，蓋在東西上面）
function catArm(g, c, x1, y1, x2, y2, t, push) {
  const w = push ? Math.sin(t * 34) * .8 : 0, mx = (x1 + x2) / 2, my = Math.max(y1, y2) + 6 - Math.abs(x2 - x1) * .02; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, x2, y2 + w); g.strokeStyle = INK; g.lineWidth = 22; g.stroke(); g.strokeStyle = c.pat === 'calico' ? c.w : c.c; g.lineWidth = 15.6; g.stroke();
  if (c.pat === 'stripe') { g.save(); g.setLineDash([5, 17]); g.lineDashOffset = -26; g.lineCap = 'butt'; g.strokeStyle = c.c2; g.lineWidth = 15.6; g.stroke(); g.restore(); }
  g.save(); g.translate(x2, y2 + w); g.rotate(-.15); el(0, 0, 13, 11.5, 0, g); K(g, c.pat === 'black' ? c.c : c.w, 3); for (const q of [-4, 3]) line([[6, q], [12, q * .8]], 2, INK, g); g.restore();
}

// ---------- 阿嬤：藤椅上，背對我們看電視；turn 0 背面 → 1 正面 ----------
function amaBack(g, t, o = {}) { // 後腦勺
  const cu = [[0, -17], [-11, -14], [11, -14], [-17, -5], [17, -5], [-16, 6], [16, 6], [-9, 12], [9, 12], [0, 14], [-7, -4], [7, -4], [0, 4], [0, -9]]; line([[-5, 14], [-5, 26]], 3, INK, g); rr(-7, 8, 14, 18, 3, g); K(g, '#f2c39a', 2); for (const s of [-1, 1]) { el(s * 17.5, 3, 3.4, 4.6, 0, g); K(g, '#f2c39a', 2); el(s * 18.4, 8.5, 2, 2, 0, g); K(g, '#ffd23f', 1); }
  for (const [x, y] of cu) { el(x, y, 7.4, 7, 0, g); K(g, '#9d93a0', 2.2); g.beginPath(); g.arc(x, y, 3.4, 1, 4.6); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.stroke(); }
}
function amaDraw(o) { // 原點在椅子底，o: turn mood talk t lean sleep look fan hold
  const t = o.t, S = 2.15, tn = o.turn; ctx.save(); ctx.translate(o.rock || 0, 0);
  // 身體
  const lean = o.lean || 0, by = Math.sin(t * 1.8) * 1.5; ctx.save(); ctx.translate(lean * 10, by + lean * 3); rr(-46, -128, 92, 120, 34); ink('#b04a8a', 3.4); ctx.save(); rr(-46, -128, 92, 120, 34); ctx.clip(); for (const [x, y, c] of [[-30, -100, 0], [-4, -112, 1], [26, -102, 0], [-20, -72, 1], [14, -78, 0], [36, -74, 1], [-38, -52, 0], [2, -46, 1]]) { for (let i = 0; i < 5; i++) { el(x + Math.cos(i * 1.257) * 5, y + Math.sin(i * 1.257) * 5, 4.2, 4.2); ctx.fillStyle = c ? '#fff' : '#ffd23f'; ctx.fill(); } el(x, y, 3, 3); ctx.fillStyle = '#c8352a'; ctx.fill(); } ctx.restore();
  // 右手：搧扇子／指人／拿蒼蠅拍
  const arm = (x1, y1, x2, y2) => { line([[x1, y1], [x2, y2]], 22, INK); line([[x1, y1], [x2, y2]], 15.4, '#b04a8a'); const a = Math.atan2(y2 - y1, x2 - x1); line([[x2, y2], [x2 + Math.cos(a) * 12, y2 + Math.sin(a) * 12]], 17, INK); line([[x2, y2], [x2 + Math.cos(a) * 12, y2 + Math.sin(a) * 12]], 10.6, '#f2c39a'); return [x2 + Math.cos(a) * 14, y2 + Math.sin(a) * 14]; };
  const swat = (x, y, a) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); line([[0, 6], [0, -52]], 7, INK); line([[0, 6], [0, -52]], 3.6, '#ffd98a'); rr(-19, -92, 38, 42, 8); ink('#4ac07a', 3); ctx.save(); rr(-19, -92, 38, 42, 8); ctx.clip(); for (let i = -15; i < 20; i += 7.5) { line([[i, -92], [i, -50]], 1.5, 'rgba(20,70,40,.55)'); line([[-20, -72 + i], [20, -72 + i]], 1.5, 'rgba(20,70,40,.55)'); } ctx.restore(); T(tr('amaDraw'), 0, -71, 17, { fill: '#ff5b7a', st: '#fff', lw: 4 }); ctx.restore(); };
  const fanA = o.fan ? Math.sin(t * 7) * .35 : -.2;
  if (o.point) { const [hx, hy] = arm(-38, -104, -72, -92); line([[hx, hy], [hx - 15, hy + 8]], 9, INK); line([[hx, hy], [hx - 15, hy + 8]], 5, '#f2c39a'); }
  if (o.swat) { const [hx, hy] = arm(38, -104, 62, -128 + Math.sin(t * 9) * 4); swat(hx, hy, .25 + Math.sin(t * 9) * .14); } else if (o.phone) { arm(38, -104, 48, -140); } else { ctx.save(); ctx.translate(46, -84); ctx.rotate(fanA); line([[0, 0], [16, -10]], 20, INK); line([[0, 0], [16, -10]], 13.4, '#b04a8a'); el(24, -15, 8, 8); ink('#f2c39a', 2.6); line([[24, -15], [32, -30]], 5.4, '#8a5a2a'); ctx.save(); ctx.translate(38, -48); ctx.rotate(.4); ctx.beginPath(); ctx.moveTo(0, 20); ctx.bezierCurveTo(-34, 8, -24, -28, 0, -26); ctx.bezierCurveTo(24, -28, 34, 8, 0, 20); ctx.closePath(); ink('#e6c98a', 2.8); for (const a of [-.8, -.4, 0, .4, .8]) line([[0, 16], [Math.sin(a) * 26, -Math.cos(a) * 22]], 1.3, '#a8823e'); ctx.restore(); ctx.restore(); }
  // 頭
  ctx.save(); ctx.translate(lean * 4, -160 + (o.sleep ? 8 + Math.sin(t * 1.6) * 3 : 0)); if (o.sleep) ctx.rotate(.18 + Math.sin(t * 1.6) * .05); ctx.scale(S, S); if (o.shakeHead) ctx.translate(Math.sin(t * 40) * 1, 0);
  if (tn < .5) { ctx.scale(1 - tn * 1.1, 1); ctx.translate(-tn * 8, 0); amaBack(ctx, t); } else { const q = (tn - .5) * 2; ctx.scale(-(.45 + q * .55) * (o.flip || 1), 1); headArt(ctx, { ...FOLKS.ama, mood: o.mood || 'ok', talk: o.talk, look: o.look === undefined ? .6 : o.look, t, blush: 1 }); }
  if (o.phone) { ctx.save(); ctx.translate(18, 2); ctx.rotate(.1); rr(-3, -11, 7, 22, 3); ink('#d8382e', 1.6); ctx.restore(); }
  ctx.restore(); if (o.sleep) { const r = 7 + (o.bub || 0) * 13; el(26, -142, r, r * 1.05); ctx.globalAlpha = .8; ink('#c9ecf8', 2.6); ctx.globalAlpha = 1; el(26 - r * .3, -142 - r * .35, r * .25, r * .2); ctx.fillStyle = '#fff'; ctx.fill(); }
  ctx.restore();
  // 藤椅背（蓋在身體前面）
  stamp(bake('chair', 150, 130, g => { const k = (f, w) => ink(f, w, INK, g); g.translate(0, 62); for (const s of [-1, 1]) { line([[s * 58, -4], [s * 62, -62]], 13, INK, g); line([[s * 58, -4], [s * 62, -62]], 7.6, '#d09a52', g); } g.beginPath(); g.moveTo(-52, 0); g.quadraticCurveTo(-62, -96, -30, -108); g.quadraticCurveTo(0, -116, 30, -108); g.quadraticCurveTo(62, -96, 52, 0); g.closePath(); k('#e2b268', 4); g.save(); g.clip(); g.strokeStyle = '#a8712e'; g.lineWidth = 2; for (let i = -140; i < 140; i += 13) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 70, -120); g.moveTo(i, 0); g.lineTo(i - 70, -120); g.stroke(); } g.fillStyle = 'rgba(90,40,10,.22)'; g.fillRect(-70, -20, 140, 24); g.restore(); g.beginPath(); g.moveTo(-52, 0); g.quadraticCurveTo(-62, -96, -30, -108); g.quadraticCurveTo(0, -116, 30, -108); g.quadraticCurveTo(62, -96, 52, 0); g.strokeStyle = INK; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#d09a52'; g.lineWidth = 6.6; g.stroke(); }), 0, -62);
  ctx.restore();
}
// 扒著櫃台邊的小孩／親戚：只有頭和手
function peekDraw(F, x, y, s, o) { ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.face || 1), s); if (o.body) { rr(-17, 11, 34, 40, 9); ink(F.top === 'apron' ? F.tc2 : F.tc, 2.4); } headArt(ctx, { ...F, ...o }); if (o.hands) for (const q of [-19, 19]) { rr(q - 6, 13, 12, 9, 4); ink(F.skin || '#f2c39a', 2.2); for (const z of [-2, 2]) line([[q + z, 14], [q + z, 18]], 1, INK); } ctx.restore(); }
// 小黑狗，面向右
function dogArt(g, t, open, run) { const k = (f, w = 2.4) => ink(f, w, INK, g), s = Math.sin(t * 13) * (run ? 6 : 0); for (const [x, q] of [[-15, s], [-9, -s], [11, -s], [17, s]]) { line([[x, -14], [x + q, 0]], 7, INK, g); line([[x, -14], [x + q, -1]], 3.6, '#4a4046', g); } g.save(); g.translate(-22, -22); g.rotate(-.7 + Math.sin(t * 16) * .5); line([[0, 0], [-15, -3]], 8, INK, g); line([[0, 0], [-15, -3]], 4, '#4a4046', g); g.restore(); el(-2, -19, 24, 11.5, 0, g); k('#4a4046', 2.8); el(6, -13, 10, 5, 0, g); g.fillStyle = '#d8b48a'; g.fill(); g.save(); g.translate(21, -32); g.rotate(open ? -.75 : -.05); poly([[-10, -8], [-8, -23], [0, -11]], g); k('#4a4046'); poly([[2, -10], [8, -22], [11, -8]], g); k('#4a4046'); el(0, 0, 13, 11.5, 0, g); k('#4a4046', 2.8); if (open) { el(12, 6, 10, 5, .25, g); k('#ff7f94', 2.2); el(12, -1, 11, 5, -.1, g); k('#6a5c62', 2.2); } else { el(10, 4, 10, 6, 0, g); k('#6a5c62', 2.2); g.beginPath(); g.moveTo(8, 8); g.quadraticCurveTo(12, 17, 15, 8); g.closePath(); k('#ff7f94', 1.6); } el(20, open ? -3 : 1, 3, 2.6, 0, g); g.fillStyle = INK; g.fill(); el(3, -3, 3, 3.4, 0, g); g.fillStyle = '#fff'; g.fill(); el(4, -3.4, 1.7, 2, 0, g); g.fillStyle = INK; g.fill(); el(3, -8.6, 2.6, 1.6, 0, g); g.fillStyle = '#d8b48a'; g.fill(); g.restore(); line([[13, -24], [22, -21]], 6, INK, g); line([[13, -24], [22, -21]], 3, '#e8453a', g); }
function ratArt(g, t) { const s = Math.sin(t * 34) * 3; g.beginPath(); g.moveTo(-14, -6); g.bezierCurveTo(-26, 2, -30, -14 + s, -40, -8); g.strokeStyle = INK; g.lineWidth = 4.6; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#ff9db0'; g.lineWidth = 2; g.stroke(); for (const [x, q] of [[-9, s], [7, -s]]) line([[x, -3], [x + q, 1]], 3.6, INK, g); el(-1, -9, 15, 9, 0, g); ink('#9a9099', 2.4, INK, g); poly([[8, -15], [24, -6], [8, -2]], g); ink('#9a9099', 2.4, INK, g); el(23, -6, 2.6, 2.4, 0, g); ink('#ff8fa0', 1.2, INK, g); el(6, -17, 5.6, 5.6, 0, g); ink('#ff9db0', 2.2, INK, g); el(14, -10, 1.8, 2, 0, g); g.fillStyle = INK; g.fill(); }
function ghostDraw(x, y, t, s = 1) { ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 6); ctx.scale(s, s); ctx.globalAlpha *= .82; ctx.beginPath(); ctx.moveTo(-24, 30); ctx.bezierCurveTo(-30, -44, 30, -44, 24, 30); for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(18 - i * 12, (i % 2 ? 24 : 40) + Math.sin(t * 5 + i) * 3, 12 - i * 12, 30); ctx.closePath(); ink('#e6f6ff', 3, '#5a78a0'); for (const q of [-8, 8]) { ctx.beginPath(); ctx.arc(q, -6, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = '#3a4a70'; ctx.lineWidth = 2.6; ctx.stroke(); el(q * 1.6, 1, 4, 2.4); ctx.fillStyle = 'rgba(255,120,150,.5)'; ctx.fill(); } ctx.beginPath(); ctx.arc(0, 0, 4, .2, Math.PI - .2); ctx.stroke(); poly([[-9, -31], [0, -44], [9, -31]]); ink('#fff', 2.2, '#5a78a0'); ctx.restore(); }

// ---------- 場景：柑仔店。背景和櫃台各畫一次存起來 ----------
// 所有位置都從 CX 和櫃台邊算起
const LY = { CY: 402, ex: 307, FY: 562, top: 58 }; const layout = () => { LY.CY = Math.round(VH * .575); LY.ex = CX + 112; LY.FY = VH - 136; };
const RUN = 150, CLIFF = 27; // 東西要走的距離、懸崖寬度
const rs = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const THEME = { day: { wall: '#f3e3b4', low: '#8cc7ae', low2: '#74b299', sky: '#aee4f2', night: 0 }, night: { wall: '#dcc79a', low: '#7fae9c', low2: '#689886', sky: '#26305c', night: .46 }, ghost: { wall: '#d2c4c8', low: '#8a8fb0', low2: '#737899', sky: '#3a2c58', night: .4 }, hell: { wall: '#f7bd86', low: '#c8503a', low2: '#a83c28', sky: '#2a1c48', night: .12 } };
const themeOf = si => ['day', 'night', 'ghost', 'hell'][si];
function shelfRow(g, x1, x2, y, seed) { // 一排貨架，上面塞滿東西
  if (x2 - x1 < 30) return;
  rr(x1, y, x2 - x1, 9, 2, g); K(g, '#a8682e', 2.6); g.fillStyle = 'rgba(40,15,5,.2)'; g.fillRect(x1, y + 10, x2 - x1, 7); let x = x1 + 8, i = seed * 31;
  while (x < x2 - 16) { const q = rs(i++), h = 24 + rs(i++) * 18, c = CANDY[Math.floor(rs(i++) * 6)], w = 17 + rs(i++) * 14; if (x + w > x2 - 4) break; g.save(); g.translate(x + w / 2, y);
    if (q < .42) { jarArt(g, w, h, ['#e8453a', '#3f8a5a', '#4a90d9', '#ffb52e'][i % 4], z => { for (let a = 0; a < 14; a++) { el(-w / 2 + 3 + rs(i + a * 3) * (w - 6), -3 - rs(i + a * 7) * h * .62, 3.4, 3.2, 0, z); K(z, a % 3 ? c : '#fff6e0', 1); } }, { r: 5 }); } else if (q < .62) { for (let a = 0; a < 3; a++) { rr(-w / 2, -h * .36 * (a + 1), w, h * .34, 2, g); K(g, [c, '#fff6e0', '#ffb52e'][a % 3], 1.8); line([[-w / 2 + 4, -h * .36 * (a + .5)], [w / 2 - 4, -h * .36 * (a + .5)]], 2, 'rgba(42,23,18,.4)', g); } } else if (q < .82) { rr(-w / 2, -h, w, h, 3, g); K(g, c, 2); rr(-w / 2 + 3, -h * .72, w - 6, h * .36, 2, g); K(g, '#fff6e0', 1.2); el(0, -h * .54, 3.4, 3, 0, g); g.fillStyle = '#c8352a'; g.fill(); } else { rr(-w * .3, -h * .8, w * .6, h * .8, 4, g); K(g, ['#4a2214', '#8fe0d0', '#e8a03a'][i % 3], 2); rr(-w * .14, -h * 1.05, w * .28, h * .3, 1.5, g); K(g, '#e8453a', 1.6); rr(-w * .3, -h * .5, w * .6, h * .24, 0, g); g.fillStyle = '#fff6e0'; g.fill(); }
    g.restore(); x += w + 3 + rs(i++) * 4; }
}
function hangBags(g, x, y, n, seed) { line([[x, y], [x, y + n * 23 + 4]], 2, '#8a5a2a', g); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; g.save(); g.translate(x + s * 5, y + 13 + i * 23); g.rotate(s * .1); rr(-12, -11, 24, 24, 3, g); K(g, CANDY[(i + seed) % 6], 1.9); el(0, 1, 6.5, 6, 0, g); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); line([[-10, -8], [10, -8]], 1.4, 'rgba(42,23,18,.4)', g); g.restore(); } }
function lantern(g, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); line([[0, -26], [0, -14]], 2, INK, g); el(0, 0, 20, 15, 0, g); K(g, '#e8352a', 2.6); for (const a of [7, 14]) { el(0, 0, a, 15, 0, g); g.strokeStyle = 'rgba(255,210,100,.7)'; g.lineWidth = 1.2; g.stroke(); } rr(-8, -18, 16, 5, 2, g); K(g, '#ffd23f', 1.8); rr(-8, 13, 16, 5, 2, g); K(g, '#ffd23f', 1.8); for (const q of [-4, 0, 4]) line([[q, 18], [q, 30]], 1.8, '#ffb52e', g); T(tr('lantern'), 0, .5, 13, { fill: '#ffd98a' }, g); g.restore(); }
// 背景：牆、貨架、門簾、電視櫃、門口的街
function paintBack(g, th) {
  const o = THEME[th], C = LY.CY, fl = C + 46, W = VW, X = CX, night = th !== 'day';
  g.fillStyle = o.wall; g.fillRect(-bleedX, -bleedY, fullWidth, fl + bleedY); for (let i = 0; i < 26; i++) { el(rs(i) * W, rs(i + 50) * C * .7, 26 * rs(i + 9) + 6, 4 + rs(i + 5) * 6, 0, g); g.fillStyle = 'rgba(160,110,50,.07)'; g.fill(); }
  // 下半牆的小方磚
  g.fillStyle = o.low; g.fillRect(-bleedX, C - 118, fullWidth, 118 + 46); g.strokeStyle = o.low2; g.lineWidth = 2; for (let x = X % 19 - 19 - bleedX; x < fullWidth - bleedX; x += 19) { g.beginPath(); g.moveTo(x, C - 118); g.lineTo(x, fl); g.stroke(); } for (let y = C - 118; y < fl; y += 19) { g.beginPath(); g.moveTo(-bleedX, y); g.lineTo(fullWidth, y); g.stroke(); } line([[-bleedX, C - 118], [fullWidth, C - 118]], 5, INK, g); line([[-bleedX, C - 118], [fullWidth, C - 118]], 2, '#fff6e0', g);
  // 地板：紅磨石子六角磚
  g.fillStyle = th === 'hell' ? '#c4694a' : '#c98a68'; g.fillRect(-bleedX, fl, fullWidth, fullHeight - fl); g.strokeStyle = 'rgba(90,36,16,.28)'; g.lineWidth = 2; for (let j = 0; j < 14; j++) for (let x = -30 - bleedX + (j % 2) * 21; x < fullWidth - bleedX + 30; x += 42) { const y = fl + 8 + j * 25; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i * TAU / 6 + .52) * 24, y + Math.sin(i * TAU / 6 + .52) * 17); g.closePath(); g.stroke(); } for (let i = 0; i < 150; i++) { el(rs(i * 3) * W, fl + rs(i * 5 + 1) * (VH - fl), 1.8, 1.3, 0, g); g.fillStyle = ['rgba(255,240,210,.5)', 'rgba(90,36,16,.35)', 'rgba(255,255,255,.4)'][i % 3]; g.fill(); } line([[-bleedX, fl], [fullWidth, fl]], 3.4, INK, g); rr(-4 - bleedX, fl - 11, fullWidth + 8, 11, 0, g); K(g, '#8a4a24', 2.4);
  // 遮雨棚樣的店內橫樑
  const beam = Math.min(96, C - 330); if (beam > 20) { g.fillStyle = 'rgba(80,40,10,.1)'; g.fillRect(-bleedX, -bleedY, fullWidth, beam + bleedY); }
  // 左邊：門簾後面是家裡
  const dx = X - 143, dy = C - 268; rr(dx - 57, dy - 10, 114, 330, 3, g); K(g, '#8a4a24', 3); rr(dx - 48, dy, 96, 320, 0, g); K(g, night ? '#4a2c1c' : '#6b3f24', 2.4);
  // 牆上的貨架（門簾右邊到電視）
  for (const [y, s] of [[C - 296, 1], [C - 232, 2], [C - 166, 3]]) shelfRow(g, X - 80, X + 58, y, s);
  // 遠左邊：更多貨架、鐵窗、飲料箱
  if (X > 330) { for (const [y, s] of [[C - 300, 11], [C - 236, 12], [C - 172, 13], [C - 108, 14]]) shelfRow(g, -10, X - 330, y, s); const wx = X - 270, wy = C - 246; rr(wx - 46, wy - 50, 92, 104, 3, g); K(g, o.sky, 3.4); if (night) { el(wx + 18, wy - 22, 11, 11, 0, g); g.fillStyle = '#fff0b8'; g.fill(); } else { el(wx - 14, wy - 14, 20, 8, 0, g); g.fillStyle = '#fff'; g.fill(); } g.strokeStyle = '#e8e2d0'; g.lineWidth = 3.4; for (let i = -30; i <= 30; i += 20) { g.beginPath(); g.moveTo(wx + i, wy - 50); g.lineTo(wx + i, wy + 54); g.stroke(); } for (const y of [-22, 22]) { g.beginPath(); for (let i = -40; i <= 40; i += 20) { g.moveTo(wx + i + 9, wy + y); g.arc(wx + i, wy + y, 9, 0, TAU); } g.stroke(); } rr(wx - 46, wy - 50, 92, 104, 3, g); K(g, null, 3.4); T(tr('paintBack'), wx, wy + 78, 11, { fill: '#8a3a18' }, g); }
  hangBags(g, X - 74, C - 290, 4, 1); if (X > 230) hangBags(g, X - 214, C - 280, 5, 3);
  // 電視櫃
  const tx = X + 129; rr(tx - 68, C - 196, 136, 250, 4, g); K(g, '#9a5a2c', 3.2); rr(tx - 74, C - 204, 148, 13, 3, g); K(g, '#b87238', 3); for (const s of [0, 1]) { rr(tx - 60 + s * 62, C - 178, 58, 58, 3, g); K(g, '#7a4220', 2.4); g.save(); rr(tx - 60 + s * 62, C - 178, 58, 58, 3, g); g.clip(); g.translate(tx - 31 + s * 62, C - 121); if (s) { ITEM_ART.maneki(g); } else { g.scale(.8, .8); g.translate(-10, 0); ITEM_ART.thermos(g); g.translate(27, 0); g.scale(.7, .7); ITEM_ART.clock(g); } g.restore(); } for (const y of [C - 108, C - 58, C - 8]) { rr(tx - 58, y, 116, 42, 3, g); K(g, '#b87238', 2.4); el(tx, y + 21, 7, 4, 0, g); K(g, '#ffd23f', 2); } 
  // 右邊：門口、街上
  if (W > X + 215) { const a = X + 226, w = 250, b = C - 262; rr(a - 12, b - 14, w + 24, fl - b + 14, 3, g); K(g, '#6b7a80', 3.4); g.save(); g.beginPath(); g.rect(a, b, w, fl - b); g.clip(); const sg = g.createLinearGradient(0, b, 0, fl); sg.addColorStop(0, o.sky); sg.addColorStop(1, night ? '#6a5a7a' : '#fdf0cc'); g.fillStyle = sg; g.fillRect(a, b, w, fl - b);
    for (let i = 0; i < 4; i++) { const h = 120 + rs(i + 3) * 60, x = a - 10 + i * 70; rr(x, fl - 62 - h, 72, h + 10, 0, g); K(g, night ? ['#4a4260', '#584a68', '#403a58'][i % 3] : ['#e0c8a0', '#c8d0c0', '#e8b89a'][i % 3], 2.4); for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) { rr(x + 11 + q * 28, fl - 52 - h + r * 34, 21, 21, 1, g); K(g, night ? rs(i * 9 + r * 3 + q) < .55 ? '#ffd97a' : '#2c2742' : '#8ab6c4', 1.8); for (let z = 5; z < 21; z += 5) line([[x + 11 + q * 28 + z, fl - 52 - h + r * 34], [x + 11 + q * 28 + z, fl - 31 - h + r * 34]], 1, 'rgba(42,23,18,.6)', g); } }
    g.fillStyle = night ? '#5a5266' : '#b9b0a2'; g.fillRect(a, fl - 58, w, 60); line([[a, fl - 58], [a + w, fl - 58]], 3, INK, g); line([[a, fl - 26], [a + w, fl - 26]], 3, '#fff6d0', g);
    // 機車
    g.save(); g.translate(a + 74, fl - 28); for (const x of [-30, 30]) { el(x, 0, 13, 13, 0, g); K(g, '#3a3236', 3); el(x, 0, 5, 5, 0, g); K(g, '#d8dcd8', 1.8); } g.beginPath(); g.moveTo(-40, -10); g.quadraticCurveTo(-38, -34, -12, -32); g.lineTo(-8, -14); g.lineTo(14, -14); g.lineTo(20, -46); g.lineTo(30, -44); g.quadraticCurveTo(40, -22, 38, -10); g.lineTo(26, -4); g.lineTo(-26, -4); g.closePath(); K(g, '#3fa0a8', 2.8); rr(-40, -40, 34, 9, 4, g); K(g, '#3a2a28', 2.4); line([[24, -46], [16, -56]], 4, INK, g); el(27, -36, 5, 5, 0, g); K(g, '#ffe9a0', 2); g.restore();
    // 紅塑膠椅＋扭蛋機
    g.save(); g.translate(a + 196, fl - 4); rr(-20, -76, 40, 44, 6, g); K(g, 'rgba(230,248,250,.95)', 2.8); const cp = []; for (let i = 0; i < 9; i++) cp.push([-13 + (i % 4) * 9, -40 - Math.floor(i / 4) * 10]); dots(g, cp, 5.4, CANDY, 1.4); rr(-23, -34, 46, 30, 3, g); K(g, '#e8453a', 2.8); el(-6, -20, 6, 6, 0, g); K(g, '#ffd23f', 2); rr(6, -18, 11, 9, 2, g); K(g, '#3a2018', 1.6); rr(-24, -83, 48, 9, 3, g); K(g, '#e8453a', 2.6); g.restore();
    g.restore(); // 半開的鐵捲門
    for (let i = 0; i < 5; i++) { rr(a - 4, b - 6 + i * 11, w + 8, 11, 0, g); K(g, i % 2 ? '#aab8bc' : '#c2ced0', 1.8); } rr(a - 4, b + 48, w + 8, 7, 2, g); K(g, '#7a8a90', 2.2); if (th === 'hell') { for (const [x, s] of [[a - 30, tr('paintBack.2')], [a + w + 30, tr('paintBack.3')]]) { rr(x - 14, b + 20, 28, 118, 2, g); K(g, '#d8302a', 2.8); [...s].forEach((q, i) => T(q, x, b + 36 + i * 28, 18, { fill: INK, st: '#ffd98a', lw: 2 }, g)); } } }
  if (W > X + 520) { for (const [y, s] of [[C - 296, 21], [C - 232, 22], [C - 168, 23], [C - 100, 24], [C - 36, 25]]) shelfRow(g, X + 530, W + 20, y, s); }
  // 牆上的東西
  const ny = C - 330; if (ny > 74) shelfRow(g, X - 80, X + 58, ny - 24, 5);
  if (th === 'ghost') { for (let i = 0; i < Math.ceil(W / 46); i++) { const x = X - Math.ceil(X / 46) * 46 + i * 46 + 23; line([[x - 23, LY.top + 46], [x + 23, LY.top + 46]], 2, INK, g); poly([[x - 13, LY.top + 46], [x + 13, LY.top + 46], [x, LY.top + 70]], g); K(g, ['#ffd23f', '#e8453a', '#4ab07a', '#ff8fb0'][i % 4], 2); } }
  if (th === 'hell') { for (let x = X - 34 - Math.floor((X - 34) / 170) * 170; x < W; x += 170) lantern(g, x, LY.top + 72, .85); }
  if (th === 'ghost' || th === 'hell') { const gh = th === 'ghost', bx = dx; rr(bx - 52, dy - 42, 104, 30, 2, g); K(g, gh ? '#ffd23f' : '#d8302a', 2.8); T(gh ? tr('paintBack.4') : tr('paintBack.5'), bx, dy - 26, 19, { fill: gh ? '#c8241a' : INK, st: gh ? '#fff6d6' : '#ffd98a', lw: 3 }, g); g.save(); g.translate(X + 176, C - 76); if (!gh) g.rotate(Math.PI / 4); rr(-19, -19, 38, 38, 2, g); K(g, gh ? '#ffd98a' : '#d8302a', 2.4); if (!gh) g.rotate(-Math.PI / 4 + Math.PI); T(gh ? tr('paintBack.6') : tr('paintBack.7'), 0, 0, 22, { fill: gh ? '#c8241a' : '#ffd23f' }, g); g.restore(); }
  if (th === 'ghost') { g.save(); g.translate(X + 92, C - 210); for (const q of [-9, 0, 9]) { line([[q * .4, 0], [q, -30]], 2.4, '#c8352a', g); el(q, -31, 2.2, 2.2, 0, g); K(g, '#ffb52e', 1); } g.restore(); }
  if (o.night) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(${th === 'ghost' ? '70,60,140' : th === 'hell' ? '150,50,60' : '60,60,150'},${o.night})`; g.fillRect(-bleedX, -bleedY, fullWidth, fullHeight); g.restore(); }
  const lg = g.createRadialGradient(X - 20, C - 330, 10, X - 20, C - 300, 330); lg.addColorStop(0, 'rgba(255,226,140,.5)'); lg.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = lg; g.fillRect(-bleedX, -bleedY, fullWidth, fullHeight);
}
// 櫃台：桌面＋玻璃櫃
function paintCounter(g, th) {
  const C = LY.CY, e = LY.ex, F = LY.FY, wood = th === 'ghost' ? '#e8c34a' : th === 'hell' ? '#c23a2c' : '#cf8f4c', D = 62;
  // 側面和正面
  poly([[e - 8, C + 10], [e - 8, F + 6], [-30 - bleedX, F + 6], [-30 - bleedX, C + 10]], g); K(g, '#8a4a24', 3.4); const h = F - C - 46; let n = 0; for (let x = e - 24 - 128; x > -140 - bleedX; x -= 134, n++) { rr(x, C + 28, 128, h, 5, g); K(g, '#5a2f18', 3); g.save(); rr(x, C + 28, 128, h, 5, g); g.clip(); const rows = Math.max(1, Math.floor(h / 62)), rh = h / rows; for (let r = 0; r < rows; r++) { const y = C + 28 + rh * (r + 1) - 5; const ids = [['soda', 'marble', 'plum'], ['lolly', 'egg', 'soy'], ['piggy', 'cookie', 'cans'], ['noodle', 'patch', 'box']][(r + n * 2) % 4]; ids.forEach((id, i) => { g.save(); g.translate(x + 24 + i * 40, y - 2); const q = Math.min(.68, (rh - 10) / 74); g.scale(q, q); ITEM_ART[id](g); g.restore(); }); line([[x, y], [x + 128, y]], 4, '#a8682e', g); } g.fillStyle = 'rgba(190,230,235,.16)'; g.fillRect(x, C + 28, 128, h); poly([[x + 16, C + 28], [x + 44, C + 28], [x + 4, C + 28 + h], [x - 24, C + 28 + h]], g); g.fillStyle = 'rgba(255,255,255,.2)'; g.fill(); poly([[x + 54, C + 28], [x + 62, C + 28], [x + 22, C + 28 + h], [x + 14, C + 28 + h]], g); g.fill(); g.restore(); rr(x, C + 28, 128, h, 5, g); K(g, null, 3); }
  // 手寫牌子
  const sx = e - 88; g.save(); g.translate(sx, C + 44); g.rotate(-.03); rr(-50, -15, 100, 32, 2, g); K(g, th === 'hell' ? '#ffd23f' : '#fffdf0', 2.4); T(th === 'ghost' ? tr('paintCounter') : th === 'hell' ? tr('paintCounter.2') : tr('paintCounter.3'), 0, -5.5, 12.5, { fill: '#c8352a' }, g); T(th === 'ghost' ? tr('paintCounter.4') : th === 'hell' ? tr('paintCounter.5') : tr('paintCounter.6'), 0, 8.5, 10, { fill: INK, max: 92 }, g); g.restore();
  rr(-30 - bleedX, F - 8, e + 24 + bleedX, 14, 2, g); K(g, '#5a2f18', 3);
  // 桌面
  poly([[-30 - bleedX, C - D], [e - 15, C - D], [e, C], [-30 - bleedX, C]], g); K(g, wood, 3.4); g.save(); g.clip(); g.strokeStyle = 'rgba(90,40,10,.28)'; g.lineWidth = 2; if (th === 'ghost' || th === 'hell') { g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = -20; i < e; i += 34) { el(i, C - 44, 5, 3, 0, g); g.fill(); el(i + 17, C - 16, 6, 3.4, 0, g); g.fill(); } } else for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-30 - bleedX, C - 54 + i * 11); g.bezierCurveTo(e * .3, C - 58 + i * 11, e * .6, C - 48 + i * 11, e, C - 54 + i * 11); g.stroke(); }
  // 懸崖警戒線：黃黑斜條
  poly([[e - 15 - CLIFF, C - D], [e - 15, C - D], [e, C], [e - CLIFF, C]], g); g.fillStyle = 'rgba(255,196,40,.62)'; g.fill(); g.clip(); g.fillStyle = 'rgba(42,23,18,.42)'; for (let y = C - D - 30; y < C + 30; y += 15) { poly([[e - 60, y], [e + 10, y - 28], [e + 10, y - 21], [e - 60, y + 7]], g); g.fill(); } g.restore();
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-30 - bleedX, C - D + 3, e + 12 + bleedX, 4); poly([[-30 - bleedX, C], [e, C], [e, C + 15], [-30 - bleedX, C + 15]], g); K(g, th === 'ghost' ? '#c89a2c' : th === 'hell' ? '#9a2a20' : '#a8682e', 3.4);
  if (th === 'ghost') { for (let x = e - 14; x > -30 - bleedX; x -= 28) { poly([[x, C + 15], [x - 28, C + 15], [x - 14, C + 27]], g); K(g, (x / 28 | 0) % 2 ? '#e8453a' : '#ffd23f', 2); } } if (th === 'hell') for (let x = e - 10; x > -30 - bleedX; x -= 24) { el(x - 12, C + 16, 12, 9, 0, g); g.save(); g.beginPath(); g.rect(x - 26, C + 15, 28, 14); g.clip(); el(x - 12, C + 15, 12, 10, 0, g); K(g, '#ffd23f', 2); g.restore(); }
  // 寬螢幕：左邊櫃台上放著收銀的東西
  if (CX > 330) { let x = CX - 270; for (const id of th === 'ghost' ? ['cans', 'pine', 'cookie', 'chick', 'gold'] : th === 'hell' ? ['orange', 'box', 'narc', 'cake', 'envel'] : ['lolly', 'noodle', 'abacus', 'marble', 'thermos']) { g.save(); g.translate(x, C - 26); shade(g, 0, 0, 30, 7); g.scale(1.05, 1.05); ITEM_ART[id](g); g.restore(); x -= 82; } }
}
const LAY = {};
function layer(name, th, fn) {
  const r = Math.min(2.5, DPR * SC);
  const k = [th, VW, VH, fullWidth, fullHeight, bleedX, bleedY, r].join('_');
  if (LAY[name] && LAY[name].k === k) return LAY[name].c;
  const c = document.createElement('canvas');
  c.width = Math.ceil(fullWidth * r);
  c.height = Math.ceil(fullHeight * r);
  const g = c.getContext('2d');
  g.scale(r, r);
  if (host) g.translate(bleedX, bleedY);
  fn(g, th);
  LAY[name] = { k, c };
  return c;
}
const drawLayer = c => ctx.drawImage(c, -bleedX, -bleedY, fullWidth, fullHeight);
// 門簾：風吹會動，有人會從後面探頭
function curtain(t, open = 0) { const dx = CX - 143, dy = LY.CY - 268, n = 6; for (let i = 0; i < n; i++) { const o = i >= n / 2 ? open * 20 : 0, x = dx - 48 + i * 16 + (i >= n / 2 ? o : 0), s = Math.sin(t * 1.3 + i * .7) * 2.5; ctx.beginPath(); ctx.moveTo(x, dy); ctx.lineTo(x + 16.5, dy); ctx.lineTo(x + 16.5 + s + o * .4, dy + 128); ctx.lineTo(x + s + o * .4, dy + 128); ctx.closePath(); ink(i % 2 ? '#e8d7a8' : '#3f7a8a', 2.4); for (let q = 0; q < 3; q++) { el(x + 8 + s * q * .3 + o * .1 * q, dy + 24 + q * 38, 4, 4); ctx.fillStyle = i % 2 ? '#c8352a' : '#ffd98a'; ctx.fill(); } } rr(dx - 56, dy - 9, 112, 11, 3); ink('#8a4a24', 2.6); }
// 電視：m = play gold ad off next
function tvDraw(tv, t) {
  const x = CX + 129, y = LY.CY - 258, w = 122, h = 96; ctx.save(); ctx.translate(x, y); const gold = tv.m === 'gold', j = gold ? Math.sin(t * 40) * 1.4 : 0; ctx.translate(j, 0); line([[-6, -h / 2 - 4], [-30, -h / 2 - 32]], 2.6, INK); line([[6, -h / 2 - 4], [26, -h / 2 - 36]], 2.6, INK); for (const [a, b] of [[-30, -h / 2 - 32], [26, -h / 2 - 36]]) { el(a, b, 2.8, 2.8); ink('#ffd23f', 1.4); } line([[-40, 50], [-44, 56]], 6, INK); line([[40, 50], [44, 56]], 6, INK);
  rr(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 10); ink('#7a4220', 3.4); rr(-w / 2, -h / 2, w, h, 8); ink('#241a1c', 2.6); ctx.save(); rr(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 9); ctx.clip(); const X = -w / 2, Y = -h / 2;
  if (tv.m === 'off') { ctx.fillStyle = '#16181c'; ctx.fillRect(X, Y, w, h); }
  else if (tv.m === 'ad') { ctx.fillStyle = ['#ffd23f', '#5ac8e8', '#ff8fb0'][Math.floor(t * 2.4) % 3]; ctx.fillRect(X, Y, w, h); T(tr('tvDraw'), 0, -22, 30 + Math.sin(t * 12) * 2, { fill: '#e8453a', st: '#fff', lw: 7 }); T(tv.ad[0], 0, 9, 17, { fill: INK, st: '#fff', lw: 4, max: 108 }); T(tv.ad[1], 0, 30, 13, { fill: INK, max: 108 }); }
  else if (tv.m === 'next') { ctx.fillStyle = '#1c1430'; ctx.fillRect(X, Y, w, h); T(tr('tvDraw.2'), 0, -4, 25, { fill: '#ffd23f', st: '#a33a12', lw: 6 }); T(tr('tvDraw.3'), 0, 24, 12, { fill: '#fff' }); }
  else { const L = tv.line, a = L[0], bg = ['#6aa8a0', '#9a7ab0', '#a08a6a', '#d0a070', '#8ab0c8'][a]; ctx.fillStyle = gold ? (Math.floor(t * 9) % 2 ? '#a82f2a' : '#4a1428') : bg; ctx.fillRect(X, Y, w, h); if (gold) { ctx.save(); ctx.fillStyle = 'rgba(255,240,180,.35)'; for (let i = 0; i < 12; i++) { const q = i * TAU / 12 + t * .6; ctx.beginPath(); ctx.moveTo(0, -8); ctx.arc(0, -8, 110, q, q + .22); ctx.fill(); } ctx.restore(); } else { rr(X + 8, Y + 8, 26, 34, 1); ink('rgba(255,255,255,.4)', 1.6); line([[X, 22], [X + w, 22]], 2, 'rgba(42,23,18,.35)'); }
    const z = gold ? 2.05 + Math.min(.5, tv.t * .35) : 1.55; ctx.save(); ctx.translate((a % 2 ? 12 : -12) * (gold ? .2 : 1), gold ? 4 : 0); ctx.scale(a % 2 ? -z : z, z); const F = CAST[a]; rr(-19, 13, 38, 30, 9); ink(F.tc, 2); if (F.top === 'suit') { poly([[-4, 12], [3, 26], [9, 12]]); ink('#fff', 1); } headArt(ctx, { ...F, mood: gold ? ['shock', 'angry', 'shout'][(tv.i || 0) % 3] : 'ok', talk: tv.t < 1.5 ? 1 : 0, t, look: a % 2 ? -.3 : .3 }); ctx.restore();
    ctx.fillStyle = 'rgba(16,8,20,.78)'; ctx.fillRect(X, Y + h - 25, w, 22); T(L[1], 0, Y + h - 14, 13.5, { fill: gold ? '#ffe27a' : '#fff', max: w - 12 }); T(tr('tvDraw.4'), X + w - 33, Y + 12, 11, { st: INK, lw: 3 }); }
  if (tv.m !== 'off') { ctx.fillStyle = 'rgba(0,0,0,.09)'; for (let q = Y + (t * 20 % 5); q < Y + h; q += 5) ctx.fillRect(X, q, w, 1.6); } poly([[X + 8, Y], [X + 34, Y], [X + 12, Y + h], [X - 14, Y + h]]); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); ctx.restore(); ctx.restore();
}
const glow = (x, y, r, col, a) => { const b = bake('gl' + col, 200, 200, g => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 100); q.addColorStop(0, `rgba(${col},1)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-100, -100, 200, 200); }, 1); ctx.save(); ctx.globalAlpha = a; ctx.drawImage(b.c, x - r, y - r, r * 2, r * 2); ctx.restore(); };

// ---------- 遊戲規則（畫面在 render.js；測試機器人直接叫 step） ----------
const SV = store('shop-cat-v1', { stage: 0, best: {}, star: {}, total: 0, seen: {}, ranks: {}, cat: 0, sound: 1, h: {}, ep: 0, runs: 0, hell: 0 });
const stealth = store('shop-cat-stealth-v1', {cleared:0});
let G = null, mode = 'title', R = null; const IN = { hold: 0 };
const tv = { m: 'play', ch: SV.ep % DRAMA.length, i: 0, t: 0, line: DRAMA[SV.ep % DRAMA.length].n[0], ad: ADS[0] };
const catOf = () => CATS[SV.cat] || CATS[0], tx = s => s.replace(/\{c\}/g, catOf().n), say1 = k => tx(pick(SAY[k]));
const nt = v => Math.round(v).toLocaleString('en-US');
const hint = (k, s, t = 2.6, n = 2) => { const hints = G?.mission ? G.missionHints : SV.h; if ((hints[k] || 0) >= n) return; hints[k] = (hints[k] || 0) + 1; if (!G?.mission) SV.save(); G.hint = { s, t, T: t, k }; };
const banner = (s, sub, c = '#ffd23f', t = 1.9) => { G.ban = { s, sub, c, t, T: t }; };
const amaSay = (s, t = 1.7, big = 0) => { G.am = { s: tx(s), t, T: t, big }; }, catSay = (s, t = 1.5) => { G.cb = { s: tx(s), t, T: t }; };
const PUSHX = 1.9; const itX = () => LY.ex - RUN + (G.it ? G.it.x : 0), itY = () => LY.CY - 21;

function newStealth() {
  const si = pick([0,1,2].filter(i=>i!==G?.mission?.si)), pool = STAGES[si].pool.map(([id])=>id).filter(id=>ITEMS[id].w>=45&&id!==G?.mission?.target);
  const target=pick(pool);
  start(si,{si,target,need:2,goal:1800,maxCaught:1});
}
function missionLabel(m, count, caught) {return tr('stealth.progress',{name:ITEMS[m.target].n,count,need:m.need,caught,max:m.maxCaught});}
function newRun(si, mission = null) {
  const base = STAGES[si], st = mission ? {...base,T:65,goal:mission.goal,watch:[2.2,4.4],warn:[.46,.74],add:35,script:base.script.filter(([t])=>t<60)} : base;
  G = { si, st, mission, missionHints:{},  t: 0, time: st.T, loss: 0, alert: 0, chain: 0, slots: [null, null, null], act: 0, it: null, paw: 0, holdT: 0, need: 0, noise: 0, relT: 9, fall: null, slow: 0, nextT: 0, frz: 0, over: 0, turn: 0, pose: 'idle', rub: 0, stare: 0, meowed: 0, dark: 0, ghost: 0, kid: null, rat: null, dog: null, ag: null, rels: [], rT: 99, sI: 0, evT: 9, pend: [], deb: [], mess: null, n: { drop: 0, cliff: 0, close: 0, caught: 0, meow: 0, ag: 0, dog: 0, rat: 0, heavy: 0, big: 0, taboo: 0, dark: 0, bang: 0, gold: 0 }, got: {}, log: [], gm: { s: 'watch', T: si ? 3 : 5.5, lt: 0, W: 1, cue: '' }, am: null, cb: null, ban: null, hint: null, reach: 0, exc: shuffle(SAY.crash.slice()), ei: 0, meowT: 0, newIt: [] };
  FX.p = []; FX.f = []; FX.sh = FX.hs = FX.fl = 0; IN.hold = 0; for (let i = 0; i < 3; i++) fill(i); if (!si && !mission) { G.slots[0] = 'soda'; for (const i of [1, 2]) if (G.slots[i] === 'soda') fill(i); } setAct(0); tv.m = 'play'; tv.t = 0; mode = 'play'; if (!mission) { SV.runs++; SV.save(); } banner(mission ? tr('stealth.title') : st.n, st.hell ? tr('newRun') : tr('newRun.2', { value: nt(st.goal) }), st.hell ? '#ff7a5a' : '#ffd23f', 2.2); music(st.song); hint('push', tr('newRun.3'), 4, 3);
}
function fill(i, id) { if (!id && G.mission && (G.got[G.mission.target]||0)<G.mission.need && !G.slots.some((q,j)=>j!==i&&q===G.mission.target)) id=G.mission.target; if (!id) { const P = G.st.pool.filter(([q]) => !G.slots.includes(q) && !(G.fall && G.fall.id === q)); let s = P.reduce((a, b) => a + b[1], 0) * Math.random(); id = P[0][0]; for (const [q, w] of P) { s -= w; if (s <= 0) { id = q; break; } } if (G.st.taboo && G.t > 12 && !G.slots.includes('taboo') && Math.random() < G.st.taboo) id = 'taboo'; } G.slots[i] = id; }
function setAct(i) { G.act = i; G.it = { id: G.slots[i], x: 0, v: 0, in: .28, hang: 0, cl: 0, sc: 0 }; if (G.it.id === 'taboo') { hint('taboo', tr('setAct'), 3.4, 3); sfx('ghost'); } if (ITEMS[G.it.id].big) hint('big', tr('setAct.2'), 2.6, 1); }
function choose(i) { // 換一個推
  if (!G || mode !== 'play' || G.frz > 0 || G.over || i === G.act || !G.it || !G.slots[i]) return; const old = G.act; sfx('hop'); setAct(i);
  if (G.slots[old] === 'taboo') { fill(old); G.ghost = 5; G.gsay = pick(SAY.ghost); sfx('good'); banner(tr('choose'), tr('choose.2'), '#bfe8ff', 1.5); }
}
// ---------- 阿嬤 ----------
const hellQ = () => G.st.hell ? Math.min(1, G.t / 110) : 0, span = a => rnd(a[0], a[1]);
const safe = () => ['gold', 'phone', 'scold', 'bang', 'radio', 'doze'].includes(G.gm.s);
function toWatch(T) { const g = G.gm; g.s = 'watch'; g.T = T === undefined ? span(G.st.watch) * (1 - .3 * hellQ()) : T; if (tv.m === 'ad' || tv.m === 'next') { if (tv.m === 'next') nextEp(); tv.m = 'play'; tv.t = 0; } music(G.st.song); }
function toPre(cue, W, fake) {
  const g = G.gm; g.s = 'pre'; g.cue = cue; g.fake = fake; g.T = g.W = W; if (cue === 'creak') sfx('creak'); else if (cue === 'fan') sfx('fanstop'); else if (cue === 'ad') { if (!G.dark) { tv.m = 'ad'; tv.ad = pick(ADS); } sfx('ad'); } else if (cue === 'dbl') { sfx('hm'); amaSay(pick(SAY.dbl), 1); } else sfx('hm');
  if (cue !== 'crash') hint('stop', tr('toPre'), 1.6, 3);
}
function toLook() {
  const g = G.gm; if (G.ag && !G.ag.out) { g.s = 'scold'; g.T = 3; G.n.ag++; G.ag.out = 3; G.ag.say = pick(SAY.agout); amaSay(pick(SAY.scold), 2.2, 1); sfx('caught'); sfx('ama'); shake(6); hint('ag', tr('toLook'), 2.4, 2); music(null); return; }
  g.s = 'look'; g.lt = 0; g.T = span(G.st.look) + (g.cue === 'crash' ? .1 : 0) + (g.cue === 'tell' ? .8 : 0) + (G.alert > 60 && Math.random() < .3 ? 1 : 0); G.meowed = 0; G.pose = pick(['lick', 'lick', 'sleep', 'roof', 'luck', 'loaf']); sfx('zing'); music(null);
  if (G.relT < .5 && G.paw < .55 && G.moved) { G.n.close++; const b = 20 + G.si * 15; G.loss += b; G.chain++; pop(pick(SAY.close), CX - 70, LY.CY - 215, '#7fe0ff', 23); pop(`+${b}`, CX - 70, LY.CY - 190, '#ffd23f', 17); sfx('good', 1.2); } G.moved = 0;
  if (g.cue === 'crash') { amaSay(G.lastR && Math.random() < .55 ? G.lastR : G.exc[G.ei++ % G.exc.length], 1.9); } else if (g.cue !== 'dbl' && g.cue !== 'tell') amaSay(pick(G.alert > 58 ? SAY.sus : SAY.look), 1.5); sfx('ama');
  if (SV.h.stop >= 1) hint('meow', tr('toLook.2'), 2.6, 2);
}
const seeing = () => G.gm.s === 'look' && G.gm.lt > G.st.gr * (1 - .3 * hellQ()) + (catOf().id === 'black' ? .16 : 0) && !(G.dark > 0 && catOf().id === 'black');
function amaStep(dt) {
  const g = G.gm; G.turn = clamp(G.turn + (['look', 'scold', 'phone', 'radio', 'bang'].includes(g.s) ? dt / .15 : -dt / .2), 0, 1); g.lt += dt;
  if (g.s === 'watch') { g.T -= dt * (1 + (G.pushing ? G.noise * .75 : 0)); if (g.T <= 0) { const W = span(G.st.warn) * (1 - .38 * hellQ()), c = pick(G.st.cues); toPre(c, W * (c === 'ad' ? 1.35 : c === 'fan' ? .85 : 1), Math.random() < G.st.fake); } return; }
  g.T -= dt;
  if (g.s === 'pre' && g.T <= 0) { if (g.fake) { pop(pick(SAY.fake), CX + 8, LY.CY - 225, '#fff', 16); toWatch(rnd(.7, 2)); } else toLook(); }
  else if (g.s === 'look') { if (G.it && g.lt > .32 && G.it.x > RUN - CLIFF && !G.it.back && G.paw < .3) { G.it.x = RUN * .3; G.it.cl = 0; G.it.v = 0; G.it.hang = 0; amaSay(pick(SAY.back), 1.6); addAlert(5); sfx('paw'); spark(itX(), itY() - 20, 5, ['#fff'], { v: 80 }); G.chain = Math.max(0, G.chain - 1); } if (g.T <= 0) { if (g.cue !== 'dbl' && Math.random() < G.st.dbl) toPre('dbl', rnd(.5, .75) * (1 - .3 * hellQ())); else toWatch(); } }
  else if (g.s === 'gold') { const L = DRAMA[tv.ch].g, i = Math.min(L.length - 1, Math.floor((g.W - g.T) / (g.W / L.length))); if (i !== tv.i) { tv.i = i; tv.t = 0; tv.line = L[i]; sfx('drama'); shake(3); if (i % 2) amaSay(pick(SAY.gold), 1.3, 1); } if (g.T <= 0) { tv.m = 'next'; toPre('next', Math.max(.6, G.st.warn[1])); } }
  else if (g.s === 'doze') { g.T -= dt * (G.pushing ? G.noise * .55 : 0); if (A.x && !A.gap('sno', 1.4)) sfx('snore'); if (g.T <= 0) { sfx('popb'); spark(CX + 34, LY.CY - 150, 8, ['#c9ecf8', '#fff'], { v: 120 }); amaSay(pick(SAY.wake), 1.2); toPre('wake', G.st.warn[0] * 1.05); } }
  else if (g.s === 'bang') { if (Math.random() < dt * 9) { spark(rnd(CX + 60, Math.min(VW, CX + 240)), rnd(LY.CY - 60, LY.CY + 30), 5, ['#ff3b2f', '#ffd23f', '#fff'], { v: 190, k: 'paper' }); } if (!A.gap('bng', .85)) sfx('cracker'); if (g.T <= 0) toPre('hm', G.st.warn[1]); }
  else if (['phone', 'radio', 'scold'].includes(g.s)) { if (g.s === 'phone' && g.T < 3.2 && !g.s2) { g.s2 = 1; amaSay(pick(SAY.phone.slice(1)), 1.7); sfx('ama'); } if (g.T <= 0) { g.s2 = 0; if (g.s === 'scold') toWatch(1.1); else toPre('hm', G.st.warn[1]); } }
}
const addAlert = v => { G.alert = clamp(G.alert + v, 0, 100); G.aP = v > 0 ? 1 : -1; };
function caught(by) {
  const st = G.st; G.n.caught++; G.chain = 0; addAlert(st.add * (st.hell ? 1 + G.t / 200 : 1)); G.frz = 1.45; G.by = by; G.need = 1; G.moved = 0; sfx('caught'); sfx('hiss'); music(null); shake(15); flash(.55, '#ff5b3a'); buzz(120); G.it && (G.it.x = 0, G.it.v = 0, G.it.cl = 0, G.it.hang = 0);
  G.cw = G.alert >= 100 ? tx(pick(SAY.last)) : by ? pick(words('caught')) : tx(pick(SAY.caught)); G.deny = pick(SAY.deny); if (G.alert >= 100) { G.over = 2.1; G.frz = 99; G.end = 'caught'; }
}
// ---------- 掉下去 ----------
const CL = [1, 1.6, 2.4, 3.4], tier = x => { const d = RUN - x; return d > CLIFF ? 0 : d > 16 ? 1 : d > 7 ? 2 : 3; };
function drop() {
  const it = G.it, o = ITEMS[it.id]; G.fall = { id: it.id, x: LY.ex + 2, y: itY(), vx: 34 + it.v * .35, vy: -30, a: .5, va: rnd(2.6, 4.4), cl: it.cl, seen: G.gm.s === 'look' && seeing() }; G.it = null; G.need = 1; G.slow = .2; G.moved = 0; G.pose2 = 1.1; sfx('fall'); if (o.big) { G.slow = .7; flash(.35); }
}
function crash() {
  const f = G.fall, o = ITEMS[f.id], x = f.x, y = LY.FY + 12, g = G.gm; G.fall = null; G.nextT = .22; if (f.id === 'taboo') return tabooFall(x, y);
  const dog = G.dog && Math.abs(G.dog.x + G.dog.dir * 12 - x) < 34; let v = f.id === 'piggy' ? 180 + Math.floor(Math.random() * 30) * 10 : o.p; const cm = CL[f.cl] + (f.cl && catOf().id === 'tux' ? .4 : 0), ch = 1 + Math.min(15, G.chain) * .1, ag = G.ag ? 2 : 1, dk = G.dark > 0 ? 1.5 : 1; v = Math.round(v * cm * ch * ag * dk * (dog ? .25 : 1) / 5) * 5;
  G.loss += v; G.chain++; G.n.drop++; if (o.w < 50) G.n.heavy++; if (o.big) G.n.big++; if (G.dark > 0) G.n.dark++; if (g.s === 'bang') G.n.bang++; if (g.s === 'gold') G.n.gold++; G.got[f.id] = (G.got[f.id] || 0) + 1; G.log.push([f.id, v]); if (!G.mission && !SV.seen[f.id]) { G.newIt.push(f.id); pop(tr('crash'), clamp(x - 40, 60, VW - 50), y - 118, '#9ff0a0', 14, { T: 1.3 }); } if (!G.mission) SV.seen[f.id] = (SV.seen[f.id] || 0) + 1;
  const px = clamp(x - 34, 70, VW - 62); pop(`-${nt(v)}`, px, y - 56, '#ffd23f', v >= 1000 ? 42 : v >= 400 ? 34 : v >= 150 ? 28 : 23, { T: 1.2 }); const bits = [f.cl ? tr('crash.2', { value: (cm).toFixed(1) }) : '', G.chain > 2 ? tr('crash.3', { value: ch.toFixed(1) }) : '', ag > 1 ? tr('crash.4') : '', dk > 1 ? tr('crash.5') : ''].filter(Boolean).join(' '); if (bits) pop(bits, clamp(px, 100, VW - 100), y - 84, '#fff', 14, { T: 1.2 });
  if (G.st.hell) { const a = 2.4 + (RUN / o.w) * Math.max(.5, 1.9 - G.t * .009); G.time = Math.min(45, G.time + a); pop(tr('crash.6', { value: a.toFixed(0) }), CX, 104, '#9ff0a0', 18); }
  if (dog) { G.dog.eat = 1.4; G.dog.id = f.id; G.n.dog++; sfx('bark'); pop(tr('crash.7'), G.dog.x, y - 70, '#fff', 20); say3('dog', SAY.dog[0]); spark(G.dog.x, y - 30, 8, ['#fff']); }
  else {
    pop(o.s, clamp(x - 20, 60, VW - 54), y - 22, '#fff', o.big ? 36 : 25, { vy: -18, T: .8 }); const big = o.big ? 2 : o.p >= 250 ? 1.4 : 1; if (o.q) { sfx('soft'); if (o.k === 'paper' || o.k === 'gold' || o.k === 'red') sfx('paper'); shake(2); } else { shake(6 * big + 2); stopFor(o.big ? .16 : .06); buzz(o.big ? 90 : 25); }
    const sn = { glass: 'glass', marble: 'marble', candy: 'clatter', plum: 'clatter', noodle: 'clatter', coin: 'coins', lid: 'lid', can: 'clatter', egg: 'splat', orange: 'thud', rice: 'pour', cat: 'soft' }[o.k]; if (sn) sfx(sn); if (o.k === 'whole' && !o.q) sfx('wood'); if (o.big) { sfx('bang'); flash(.5); } burst(f.id, o, x, y);
  }
  special(f.id, o, x, y);
  if (f.seen) { addAlert(G.st.add * .45); amaSay(pick(SAY.caught), 1.6, 1); catSay(pick(SAY.own)); sfx('zing'); }
  else if (!o.q && !dog) { G.lastR = pick(o.r); addAlert(1.5); if (g.s === 'doze') { amaSay(pick(SAY.wake), 1.2); toPre('crash', G.st.crash * 1.1); } else if (!safe() && g.s !== 'look') toPre('crash', G.st.crash * (1 - .25 * hellQ())); else if (g.s === 'look') g.T = Math.max(g.T, .8); }
  if (G.st.goal && !G.reach && G.loss >= G.st.goal) { G.reach = 1; banner(tr('crash.8'), tr('crash.9'), '#9ff0a0', 1.8); sfx('great'); spark(CX, 120, 26, CANDY, { v: 330, k: 'paper', T: 1.4 }); }
}
const say3 = (k, s) => { G.by3 = { k, s, t: 1.5 }; };
function special(id, o, x, y) {
  const g = G.gm;
  if (o.fx === 'time') { G.time += G.st.hell ? 6 : 8; pop(tr('special'), CX, 120, '#9ff0a0', 26); sfx('great'); }
  if (o.fx === 'abacus') { const b = Math.round(G.loss * .1 / 5) * 5; G.loss += b; pop(tr('special.2', { value: nt(b) }), CX, LY.FY - 60, '#9ff0a0', 20, { T: 1.4 }); }
  if (o.fx === 'phone' && g.s !== 'look' && g.s !== 'gold') { g.s = 'phone'; g.T = g.W = 5; g.s2 = 0; sfx('ring'); amaSay(tr('special.3'), 1.8); music(G.st.song); banner(tr('special.4'), tr('special.5'), '#9ff0a0', 1.5); }
  if (o.fx === 'radio' && g.s !== 'look' && g.s !== 'gold') { g.s = 'radio'; g.T = g.W = 3.8; addAlert(-10); sfx('radio'); amaSay(pick(words('special.6')), 1.9); banner(tr('special.7'), tr('special.8'), '#9ff0a0', 1.5); }
  if (o.fx === 'patch') { addAlert(-8); amaSay(tr('special.9'), 1.8); pop(tr('special.10'), CX, LY.CY - 90, '#9ff0a0', 17); } if (o.fx === 'fan') { addAlert(-6); sfx('fanon'); } if (o.k === 'cat') catSay(tr('special.11'), 1.4);
}
function tabooFall(x, y) { G.n.taboo++; G.loss = Math.max(0, G.loss - 300); G.chain = 0; addAlert(16); G.dark = 5.5; tv.m = 'off'; G.gsay = pick(SAY.taboo); G.angry = 3; sfx('wind'); sfx('ghost'); shake(10); flash(.7, '#7fa8ff'); pop(tr('tabooFall'), clamp(x - 30, 80, VW - 70), y - 40, '#9fd0ff', 26); banner(tr('tabooFall.2'), tr('tabooFall.3'), '#9fd0ff', 2); SV.seen.taboo = (SV.seen.taboo || 0) + 1; if (!safe() && G.gm.s !== 'look') toPre('hm', G.st.warn[1]); }
// ---------- 碎片：落地後會彈，停下來就留在地上 ----------
function deb(k, x, y, n, o = {}) { for (let i = 0; i < n && G.deb.length < 90; i++) G.deb.push({ k, x: x + rnd(-8, 8), y: y - rnd(4, 26), vx: rnd(-1, .45) * (o.v || 210), vy: -rnd(.3, 1) * (o.up || 260), a: rnd(TAU), w: rnd(-9, 9), r: rnd(.75, 1.2) * (o.r || 5), c: o.c ? pick(o.c) : '#fff', f: LY.FY + rnd(4, 34), b: o.b === undefined ? .4 : o.b, fr: o.fr || 3, id: o.id, t: 0 }); }
function burst(id, o, x, y) {
  const c = o.c || '#dff2f6';
  if (o.k === 'glass') { deb('puddle', x - 20, y, 1, { v: 0, r: o.big ? 26 : 18, c: [id === 'thermos' || id === 'cups' || id === 'vase' ? '#bfe0ea' : id === 'maneki' ? '#ffe08a' : c] }); deb('shard', x, y, o.big ? 20 : id === 'cups' ? 18 : 11, { r: 7, c: id === 'maneki' ? ['#fffaf0', '#ffd23f', '#e8453a'] : id === 'vase' ? ['#f4f8fb', '#5a8ad0', '#fff'] : [c, '#fff'], v: 260, up: 330 }); spark(x, y - 10, 12, ['#fff', c], { v: 260 }); }
  if (o.k === 'marble') deb('ball', x, y, 26, { r: 4.6, c: ['#4aa0d8', '#ff5b5b', '#7fd06a', '#ffd23f', '#a884e8'], b: .68, fr: .8, v: 330, up: 330 }); if (o.k === 'candy' || o.k === 'plum') { deb(o.k === 'plum' ? 'ball' : 'candy', x, y, 15, { r: 5, c: o.k === 'plum' ? ['#a8402a', '#8a2f1c'] : CANDY, v: 280 }); deb('shard', x, y, 3, { r: 6, c: ['#fff'] }); }
  if (o.k === 'noodle') deb('pack', x, y, 5, { r: 14, c: ['#e8453a', '#ffb52e', '#3f8a5a', '#4a90d9'], v: 240, b: .25 }); if (o.k === 'can') deb('can', x, y, 6, { r: 9, c: ['#e8453a', '#ffb52e', '#3f9a5a', '#4a90d9'], v: 270, b: .45, fr: 1.5 }); if (o.k === 'coin') { deb('coin', x, y, 20, { r: 5, c: ['#e8edf0', '#ffd23f', '#d98f52'], v: 300, b: .5 }); deb('shard', x, y, 7, { r: 7, c: ['#ff9db8', '#f07a9a'] }); }
  if (o.k === 'egg') { deb('yolk', x - 14, y, 3, { v: 130, r: 12, up: 60, b: 0 }); deb('shard', x, y, 6, { r: 5, c: ['#e4ece4'] }); } if (o.k === 'orange') deb('orange', x, y, 6, { r: 9, c: ['#ff9a2e'], v: 300, b: .55, fr: 1 }); if (o.k === 'rice') { deb('pile', x - 26, y, 1, { v: 0, r: 26, b: 0, c: ['#fffaf0'] }); deb('grain', x, y, 34, { r: 2, c: ['#fffaf0', '#f4ecd8'], v: 280, b: .2 }); }
  if (o.k === 'paper' || o.k === 'gold' || o.k === 'red') deb('paper', x, y - 30, 10, { r: 8, c: o.k === 'gold' ? ['#ffe39a', '#f4d27a', '#ffb52e'] : o.k === 'red' ? ['#e8453a', '#c42f28'] : ['#fffdf4', '#f4ecd8'], v: 260, up: 220, b: 0 }); if (o.k === 'patch') deb('paper', x, y, 3, { r: 9, c: ['#e6f0d8', '#fff6e0'], v: 120, b: 0 });
  if (['whole', 'lid', 'cat'].includes(o.k)) deb(o.k === 'lid' ? 'lid' : o.k === 'cat' ? 'cat' : 'whole', x, y, 1, { r: 1, id, v: o.k === 'cat' ? 0 : 150, up: 190, b: .35 }); if (!o.q) spark(x, y - 4, 7, ['rgba(255,240,210,.9)', '#e8d0a0'], { v: 150, up: 60, g: 200 });
}
function debStep(dt) { for (const p of G.deb) { p.t += dt; const lt = p.k === 'paper'; p.vy += (lt ? 170 : 1100) * dt; if (lt) { p.vx *= Math.exp(-dt * 1.6); p.vx += Math.sin(p.t * 7 + p.a) * 140 * dt; p.vy = Math.min(p.vy, 95); } p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; if (p.x > VW - 6) { p.x = VW - 6; p.vx *= -.5; } if (p.y >= p.f) { p.y = p.f; if (p.vy > 60 && p.b) { p.vy *= -p.b; p.w *= .6; } else { p.vy = 0; p.w = p.k === 'ball' || p.k === 'orange' ? p.vx * .1 : 0; p.vx *= Math.exp(-dt * p.fr * 2); if (Math.abs(p.vx) < 5 && !(p.k === 'lid' && p.t < 2.6) && !(p.k === 'cat' && p.t < 3)) p.done = 1; } } } }
// ---------- 事件 ----------
function event(k) {
  const g = G.gm, si = G.si, w = g.s === 'watch';
  if (k === 'doze') { if (!w || G.dark > 0) return 0; g.s = 'doze'; g.T = g.W = 6; amaSay('ZZZ……', 2); hint('doze', tr('event'), 2.4, 2); return 1; }
  if (k === 'gold') { if (!w || G.dark > 0 || G.kid) return 0; g.s = 'gold'; g.T = g.W = si > 1 ? 5.4 : 6; tv.m = 'gold'; tv.i = -1; tv.t = 0; tv.line = DRAMA[tv.ch].g[0]; music('gold'); banner(tr('event.2'), tr('event.3'), '#ff9ad0', 1.7); return 1; }
  if (k === 'bang') { if (!w) return 0; g.s = 'bang'; g.T = g.W = 4.4; amaSay(pick(SAY.bang), 1.6, 1); banner(tr('event.4'), tr('event.5'), '#ffd23f', 1.6); G.rels = []; return 1; }
  if (k === 'big') { if (!w && g.s !== 'pre') return 0; const i = (G.act + 1) % 3; G.slots[i] = G.st.big; G.glow = 3; sfx('star'); banner(ITEMS[G.st.big].n, tr('event.6', { value: nt(ITEMS[G.st.big].p) }), '#ffd23f', 1.8); return 1; }
  if (k === 'taboo') { const i = (G.act + 1) % 3; if (G.slots.includes('taboo')) return 1; G.slots[i] = 'taboo'; return 1; }
  if (k === 'dog') { if (G.dog) return 1; G.dog = { x: VW + 20 > LY.ex + 140 ? LY.ex + 120 : VW + 20, dir: -1, t: 15, eat: 0 }; sfx('bark'); hint('dog', tr('event.7'), 3, 2); return 1; }
  if (k === 'rat') { if (G.rat || G.kid || G.dark > 0) return 0; G.rat = { x: Math.min(VW + 16, CX + 210), t: 0, v: 100 + si * 16 }; sfx('squeak'); pop(SAY.ratgo[0], CX + 90, LY.CY - 120, '#fff', 22); hint('rat', tr('event.8'), 2.2, 2); return 1; }
  if (k === 'kid') { if (G.kid || G.rat || ['gold', 'phone'].includes(g.s)) return 0; G.kid = { t: 0, T: 4.6 - si * .4, n: 0, need: 4 + (si > 1), s: 'see', F: pick([FOLKS.student, FOLKS.girl]), say: pick(SAY.kid), in: 0 }; sfx('kid'); hint('kid', tr('event.9'), 2.6, 3); return 1; }
  if (k === 'agong') { if (G.ag || G.rels.length || !w) return 0; G.ag = { t: 9, in: 0, say: pick(SAY.agong), out: 0 }; sfx('agong'); banner(tr('event.10'), tr('event.11'), '#9ff0a0', 1.7); return 1; }
  if (k === 'dark') { if (!w) return 0; G.dark = 6; tv.m = 'off'; amaSay(pick(SAY.dark), 1.6); sfx('off'); banner(si === 2 ? tr('event.12') : tr('event.13'), tr('event.14'), '#bfcfff', 1.8); return 1; }
  if (k === 'rel') { G.rT = 0; return 1; } return 1;
}
function events(dt) {
  const st = G.st, S = st.script; while (G.sI < S.length && G.t >= S[G.sI][0]) { G.pend.push(S[G.sI][1]); G.sI++; G.evT = rnd(7, 10); } if (G.sI >= S.length) { G.evT -= dt; if (G.evT <= 0) { G.evT = rnd(6.5, 10); G.pend.push(pick(st.ev)); } }
  if (G.pend.length && G.t > (G.pT || 0)) { if (event(G.pend[0])) G.pend.shift(); else { G.pT = G.t + .4; G.pn = (G.pn || 0) + 1; if (G.pn > 25) { G.pend.shift(); G.pn = 0; } } }
  if (G.dark > 0) { G.dark -= dt; if (G.dark <= 0) { tv.m = 'play'; tv.t = 0; amaSay(pick(SAY.light), 1); sfx('click'); flash(.3); } } if (G.ghost > 0) G.ghost -= dt; if (G.angry > 0) G.angry -= dt;
  const k = G.kid; if (k) { k.in = Math.min(1, k.in + dt * 5); k.t += dt; if (k.s === 'see' && k.t >= k.T) { if (safe()) { k.s = 'bye'; k.t = 0; k.say = tr('events'); } else { k.s = 'tell'; k.t = 0; k.say = pick(SAY.tell); sfx('tell'); addAlert(8); toPre('tell', .5); } } else if (k.s !== 'see' && k.t > 1.7) { k.in -= dt * 10; if (k.in <= 0) G.kid = null; } }
  const r = G.rat; if (r) { r.t += dt; r.x -= r.v * dt; if (r.x < CX - 75) G.rat = null; }
  const d = G.dog; if (d) { d.t -= dt; if (d.eat > 0) d.eat -= dt; else { d.x += d.dir * 58 * dt; if (d.t > 0) { if (d.x < LY.ex - 78) d.dir = 1; if (d.x > Math.min(VW - 16, LY.ex + 96)) d.dir = -1; } else { d.dir = 1; if (d.x > Math.min(VW + 50, LY.ex + 420)) G.dog = null; } } }
  const a = G.ag; if (a) { a.in = Math.min(1, a.in + dt * 3); a.t -= dt; if (a.out > 0) { a.out -= dt; if (a.out <= 0) G.ag = null; } else if (a.t <= 0) { a.in -= dt * 6; if (a.in <= 0) G.ag = null; } }
  if (st.hell) { G.rT -= dt; if (G.t > 5 && G.rT > 50) G.rT = 0; if (G.rT <= 0 && !G.ag && !safe()) { G.rT = rnd(6, 9) * (1 - .45 * hellQ()); const F = pick(RELS), sd = Math.random() < .5 ? 'L' : 'R'; if (!G.rels.some(q => q.sd === sd)) { G.rels.push({ F, sd, s: 'pre', t: 0, W: rnd(.5, .72) * (1 - .35 * hellQ()), L: rnd(.7, 1.3), say: pick(F.s), in: 0 }); sfx('creak'); hint('rel', tr('events.2'), 2.4, 2); } }
    for (const q of G.rels) { q.t += dt; if (q.s === 'pre') { q.in = Math.min(.45, q.in + dt * 3); if (q.t > q.W) { q.s = 'look'; q.t = 0; sfx('zing'); if (G.gm.s !== 'look') { G.pose = pick(['lick', 'loaf', 'roof', 'luck']); if (G.relT < .5 && G.moved && G.paw < .55) { G.n.close++; G.loss += 40; G.moved = 0; pop(pick(SAY.close), CX - 70, LY.CY - 215, '#7fe0ff', 22); sfx('good', 1.2); } } } } else if (q.s === 'look') { q.in = Math.min(1, q.in + dt * 9); if (G.paw > .55 && q.t > .14 && !safe()) { caught(FOLKS[q.F.k]); q.s = 'bye'; q.t = 0; return; } if (q.t > q.L) { q.s = 'bye'; q.t = 0; } } else q.in -= dt * 4; } G.rels = G.rels.filter(q => q.in > 0 || q.s !== 'bye'); }
}
const watched = () => G.gm.s === 'look' || G.rels.some(q => q.s === 'look');
// ---------- 點到人、老鼠、她在看時喵一聲 ----------
function rub() { const k = G.kid; if (!k || k.s !== 'see') return; k.n++; G.rub = .3; G.need = 1; sfx('purr'); pop(tr('rub'), CX + 62 + rnd(-24, 24), LY.CY - 150, '#ff9ab0', 20); if (k.n >= k.need) { k.s = 'love'; k.t = 0; k.say = pick(SAY.love); addAlert(-5); sfx('meow', 1.15); pop(tr('rub.2'), CX + 66, LY.CY - 176, '#ff7a9a', 20); spark(CX + 66, LY.CY - 110, 10, ['#ff5b7a', '#ffb0c0'], { v: 160 }); } }
function catchRat() { const r = G.rat; if (!r) return; G.rat = null; G.n.rat++; addAlert(-20); amaSay(pick(SAY.rat), 1.8); sfx('meow', 1.3); sfx('slap'); G.rub = .3; pop(tr('catchRat'), r.x, LY.CY - 110, '#9ff0a0', 20); spark(r.x, LY.CY - 70, 14, ['#fff', '#ffd23f']); stopFor(.07); shake(4); }
function meow() { if (G.meowed || G.gm.s !== 'look') return; G.meowed = 1; G.meowT = .5; G.n.meow++; const fast = G.gm.lt < .55, c = catOf().id === 'calico' ? 2.2 : 1, v = Math.round((fast ? 6 : 3) * c); addAlert(-v); sfx('meow'); pop(fast ? tr('meow') : tr('meow.2'), CX - 50, LY.CY - 200, '#ffb0d0', 21); pop(tr('meow.3', { v }), CX - 50, LY.CY - 178, '#9ff0a0', 14); }
// ---------- 每一步 ----------
function step(dt) {
  if (!G.hint && !G.n.drop && !IN.hold && G.it && G.it.x < 5 && SV.runs < 4 && G.t > 3) (G.hint = { s: tr('step.s'), t: 3, T: 3, k: 'push' });
  if (!G || mode !== 'play') return; for (const k of ['am', 'cb', 'ban', 'hint', 'by3']) if (G[k] && (G[k].t -= dt) <= 0) G[k] = null; if (G.glow > 0) G.glow -= dt; debStep(dt); tvStep(dt);
  if (G.over) { G.over -= dt; G.turn = Math.min(1, G.turn + dt * 6); G.paw = Math.max(0, G.paw - dt * 8); if (G.over <= 0) finish(); return; }
  if (G.frz > 0) { G.frz -= dt; G.turn = Math.min(1, G.turn + dt * 9); G.paw = G.frz > .5 ? 1 : Math.max(0, G.paw - dt * 8); if (G.frz <= 0) { G.by = null; G.paw = 0; toWatch(rnd(1.3, 2.4)); catSay(G.deny, 1.6); } return; }
  G.t += dt; G.time -= dt; if (G.time <= 0 && !G.fall) { G.time = 0; G.end = 'time'; G.over = .9; banner(G.st.hell ? tr('step') : tr('step.2'), '', '#fff', 1.4); sfx('gong'); music(null); return; }
  const it = G.it, look = watched(); if (!IN.hold) { G.holdT = 0; G.need = 0; } else G.holdT += dt; if (G.rub > 0) G.rub -= dt; if (G.meowT > 0) G.meowT -= dt; if (G.pose2 > 0) G.pose2 -= dt; if (G.stare > 0) G.stare -= dt;
  const want = IN.hold && it && it.in <= 0 && !G.need && G.rub <= 0 && (!look || G.holdT > .22); G.paw = clamp(G.paw + (want ? dt * 9 : -dt * 10), 0, 1); G.pushing = want && G.paw > .75; if (G.pushing) { G.relT = 0; G.moved = 1; } else G.relT += dt;
  if (it) { const o = ITEMS[it.id]; if (it.in > 0) { it.in -= dt; if (it.in <= 0) { sfx('land'); spark(itX(), itY(), 4, ['rgba(255,240,210,.9)'], { v: 60, up: 10 }); } }
    if (G.pushing) { const sp = o.w * PUSHX * (catOf().id === 'tabby' ? 1.16 : 1) * (G.ghost > 0 ? 1.6 : 1) * (.72 + .42 * Math.abs(Math.sin(G.t * 9))); it.v += (sp - it.v) * Math.min(1, dt * 5); G.noise = o.nz; it.hang = 0; it.sc -= dt; if (it.sc <= 0) { it.sc = .1; sfx('scrape', .55 + o.w / 100); if (o.k === 'glass' || o.k === 'marble') sfx('clink', o.nz > .8 ? .8 : 1); } } else { it.v *= Math.exp(-dt * (o.roll ? 3.4 : 12)); if (it.id === 'maneki' && it.x > 4 && it.x < RUN - CLIFF) it.v = -7; }
    it.x = Math.max(0, it.x + it.v * dt); const c = tier(it.x); if (!c) it.cl = 0; else { if (!it.beat) { it.beat = 1; hint('cliff', tr('step.3'), 2.6, 3); } if (!A.gap('bt', .55)) sfx('beat'); if (!G.pushing && Math.abs(it.v) < 5) { it.hang += dt; if (it.hang > .34 && c > it.cl) { if (!it.cl) G.n.cliff++; it.cl = c; G.stare = 1.1; sfx('cliff', .85 + c * .15); pop(tr('step.4', { value: (CL[c] + (catOf().id === 'tux' ? .4 : 0)).toFixed(1) }), clamp(itX(), 70, VW - 70), itY() - 92, ['', '#fff', '#ffd23f', '#ff7a5a'][c], 18 + c * 4); if (Math.random() < .6) catSay(pick(SAY.stare), 1); } } }
    if (it.x >= RUN) drop(); }
  if (G.nextT > 0 && !G.fall) { G.nextT -= dt; if (G.nextT <= 0) { fill(G.act); setAct((G.act + 1) % 3); } }
  const f = G.fall; if (f) { let q = dt; if (G.slow > 0) { G.slow -= dt; q *= .3; } f.vy += 1800 * q; f.x += f.vx * q; f.y += f.vy * q; f.a += f.va * q; if (f.y >= LY.FY + 6) crash(); if (G.over) return; }
  if (seeing() && G.paw > .55) { caught(null); return; } amaStep(dt); events(dt);
}
function nextEp() { tv.ch = (tv.ch + 1) % DRAMA.length; tv.i = 0; tv.line = DRAMA[tv.ch].n[0]; if (!G?.mission) SV.ep = tv.ch; }
function tvStep(dt) { tv.t += dt; if (tv.m !== 'play') return; const D = DRAMA[tv.ch]; if (tv.t > 2.7) { tv.t = 0; tv.i++; if (tv.i >= D.n.length) nextEp(); tv.line = DRAMA[tv.ch].n[tv.i]; if (mode === 'play' && !watched()) sfx('tv', [.8, 1.5, .55, 1.8, .7][tv.line[0]]); } else if (!tv.line) tv.line = D.n[0]; if (tv.i < 0) { tv.i = 0; tv.line = D.n[0]; } }
function finish() {
  if (G.mission) {
    const m=G.mission,count=G.got[m.target]||0,win=G.end==='time'&&count>=m.need&&G.n.caught<=m.maxCaught&&G.loss>=m.goal;
    if(win){stealth.cleared++;stealth.save();}
    R={mission:m,si:G.si,win,count,caught:G.n.caught,loss:Math.round(G.loss)};
    mode='result';resT=0;music(null);sfx(win?'great':'gong');return;
  }
  const st = G.st, si = G.si, loss = Math.round(G.loss), win = st.hell ? G.t > 90 : loss >= st.goal; R = { si, win, caught: G.end === 'caught', loss, t: G.t, stars: st.hell ? (G.t > 60) + (G.t > 100) + (G.t > 150) : win ? 1 + (loss >= st.goal * 1.25) + (loss >= st.goal * 1.5) : 0, k: 0 };
  const val = st.hell ? Math.round(G.t) : loss; R.best = Math.max(SV.best[si] || 0, val); R.rec = val > (SV.best[si] || 0) && val > 0; SV.best[si] = R.best; SV.star[si] = Math.max(SV.star[si] || 0, R.stars); if (win && !st.hell && SV.stage < si + 1) { SV.stage = si + 1; R.unlock = STAGES[si + 1].n; } const t0 = SV.total; SV.total += loss; R.cat = CATS.find(c => c.need > t0 && c.need <= SV.total); const rk = RANKS.find(r => r[3](R, G)); R.rank = rk; R.rnew = !SV.ranks[rk[0]]; SV.ranks[rk[0]] = 1;
  const w = R.caught ? pick(WHO.caught) : G.n.taboo ? tr('finish') : G.n.ag ? pick(WHO.agong) : G.n.dark && Math.random() < .5 ? tr('finish.2') : G.n.bang && Math.random() < .5 ? tr('finish.3') : pick(WHO.ok); R.who = tx(w); R.note = pick(R.caught ? NOTE.caught : win ? NOTE.win : NOTE.lose); const m = {}; for (const [id, v] of G.log) { m[id] = m[id] || { id, n: 0, v: 0 }; m[id].n++; m[id].v += v; } R.rows = Object.values(m).sort((a, b) => b.v - a.v); SV.save(); mode = 'result'; sfx(win ? 'win' : 'lose'); music(null);
  try {
    if (si === 0) window.GameCabinet?.submit('pet-care', R.loss, { board: 'main' });
  } catch {}
}

// ---------- 畫面 ----------
let clock = 0, titleT = 0, selS = Math.min(SV.stage, 3), paused = false, resT = 0, tab = 0, pickI = null, noHold = 0, shownLoss = 0, shownAl = 0, confirmT = 0; const instant = new Set(['c0', 'c1', 'c2', 'rub']);
const onFit = () => layout(); A.on = !!SV.sound;
const ui = () => CX - UW / 2; const CS = 1.06;
const catX = () => CX - 137, catY = () => LY.CY - 13;

// ---------- 店裡（標題和遊戲共用） ----------
function shop(s) { // s: th gm turn cat item …
  const C = LY.CY, t = clock;
  if (host) {
    ctx.fillStyle = THEME[s.th].wall;
    fillScreen();
  }
  drawLayer(layer('back', s.th, paintBack));
  if (!s.dark) { glow(CX + 129, C - 250, 170, tv.m === 'gold' ? '255,130,120' : '120,235,190', .3 + Math.sin(t * 9) * .04 + Math.sin(t * 23) * .03); } tvDraw(tv, t);
  // 燈泡
  const bx = CX - 30, by = LY.top + (s.title ? 124 : 66), sw = Math.sin(t * .9) * .05; if (!s.title) { ctx.save(); ctx.translate(bx, 0); ctx.rotate(sw); line([[0, -10], [0, by - 16]], 3, INK); poly([[-7, by - 18], [7, by - 18], [22, by - 2], [-22, by - 2]]); ink('#3f8a5a', 2.6); el(0, by + 4, 8.5, 9); ink(s.dark ? '#8a8a80' : '#fff2b0', 2.4); if (!s.dark) glow(0, by + 6, 74, '255,226,130', .55); ctx.restore(); }
  const ag = s.ag, rl = s.rels || [], L = rl.find(r => r.sd === 'L');
  curtain(t, ag ? ease(ag.in) : L ? L.in : 0);
  if (ag) { ctx.save(); ctx.beginPath(); ctx.rect(CX - 190, 0, 220, C); ctx.clip(); const e = ease(ag.in); ctx.translate(CX - 150 + e * 44, C - 124); ctx.scale(1.66, 1.66); ctx.rotate((1 - e) * -.3); folk(ctx, { ...FOLKS.agong, half: 1, t, mood: ag.out ? 'scared' : 'happy', talk: ag.t > 7.4 || ag.out > 1.4 ? 1 : 0, armR: ag.out ? -1.2 : -.75 + Math.sin(t * 5) * .3, look: ag.out ? .8 : Math.sin(t * 3), blush: 1, hold: g => { el(3, -3, 5, 5, 0, g); ink('#ff5b5b', 1.6, INK, g); for (const q of [-1, 1]) { poly([[3 + q * 4, -3], [3 + q * 10, -7], [3 + q * 10, 1]], g); ink('#ff5b5b', 1.2, INK, g); } } }); ctx.restore(); }
  if (L) { ctx.save(); ctx.beginPath(); ctx.rect(CX - 190, 0, 220, C); ctx.clip(); relDraw(L, CX - 154 + ease(L.in) * 46, C - 124); ctx.restore(); }
  // 阿嬤
  shade(ctx, CX + 6, C - 54, 66, 10, .22); ctx.save(); ctx.translate(CX + 6, C - 50); amaDraw({ t, ...s.ama }); ctx.restore();
  if (s.ghost) { ctx.save(); ctx.globalAlpha = Math.min(1, s.ghost); ghostDraw(CX - 36, C - 128, t, 1.1); ctx.restore(); }
  const R = s.rat; if (R) { ctx.save(); ctx.translate(R.x, C - 62 - Math.abs(Math.sin(R.t * 20)) * 2); ctx.scale(-1.35, 1.35); ratArt(ctx, R.t); ctx.restore(); }
  const k = s.kid; if (k) { const e = ease(k.in), hx = CX + 82, hy = C - 90 + (1 - e) * 70; peekDraw(k.F, hx, hy, 1.75, { face: -1, body: 1, mood: k.s === 'love' ? 'love' : k.s === 'tell' ? 'shout' : k.s === 'bye' ? 'sad' : 'ok', talk: k.t < 1 && k.s !== 'love' ? 1 : 0, look: 1, t }); k.hx = hx; k.hy = hy; }
  drawLayer(layer('front', s.th, paintCounter));
  if (k) for (const q of [-30, 30]) { rr(CX + 82 + q - 10, C - 68 + (1 - ease(k.in)) * 40, 20, 14, 6); if (k.in > .8) ink(k.F.skin || '#f2c39a', 2.8); }
  // 地上的東西
  if (G && G.mess && !s.title) ctx.drawImage(G.mess, 0, LY.FY - 60, VW, 196);
  const RR = rl.find(r => r.sd === 'R'); if (RR) { const x0 = Math.max(CX + 262, Math.min(VW + 50, CX + 262)); shade(ctx, lerp(x0, CX + 172, ease(RR.in)), C + 74, 32, 9); relDraw(RR, lerp(x0, CX + 172, ease(RR.in)), C + 74, 1); }
  if (s.dog) { const d = s.dog; shade(ctx, d.x, LY.FY + 24, 34, 8); ctx.save(); ctx.translate(d.x, LY.FY + 22); ctx.scale(d.dir * 1.35, 1.35); if (d.eat > 0) ctx.translate(0, -Math.abs(Math.sin(t * 14)) * 3); dogArt(ctx, t, G.fall || G.it && G.it.x > RUN - CLIFF ? 1 : 0, d.eat <= 0); if (d.eat > 0) { ctx.save(); ctx.translate(38, -30); ctx.scale(.5, .5); stamp(itemImg(d.id), 0, 0, .3); ctx.restore(); } ctx.restore(); }
  // 貓
  const c = s.cat, cc = catOf(), cx = catX() + (c.lean || 0), cy = catY(); shade(ctx, cx, cy + 2, 54, 10, .3); ctx.save(); ctx.translate(cx, cy); ctx.scale(CS * (c.sq || 1), CS / (c.sq || 1)); catArt(ctx, cc, { t, ...c }); ctx.restore();
  if (s.it) { const i = s.it, o = ITEMS[i.id], x = i.px, y = i.py; if (i.x > RUN - CLIFF) { const q = (i.x - RUN + CLIFF) / CLIFF; ctx.save(); ctx.translate(x + o.hw * .5, y); } shade(ctx, i.x > RUN - CLIFF ? -o.hw * .5 : x, i.x > RUN - CLIFF ? 1 : y + 1, o.hw + 4, 6, .3); if (i.x > RUN - CLIFF) ctx.restore(); if (o.big) glow(x, y - 34, 74, '255,220,110', .5 + Math.sin(t * 5) * .15); ctx.save(); ctx.translate(x + o.hw * .5, y); ctx.rotate(i.a || 0); ctx.translate(-o.hw * .5, 0); drawItem(i.id, 0, 0, 0, (i.s || 1) * 1.04); if (i.id === 'maneki' && i.x > RUN * .55) { el(-19, -66, 4, 7, .3); ink('#8fd3f0', 1.8); el(20, -72, 3.4, 6, -.3); ink('#8fd3f0', 1.8); } if (i.id === 'teapot' && s.steam) for (let z = 0; z < 3; z++) { const q = (t * .8 + z / 3) % 1; el(40 + Math.sin(q * 6 + z) * 5, -46 - q * 34, 5 + q * 6, 4 + q * 5); ctx.fillStyle = `rgba(255,255,255,${.7 * (1 - q)})`; ctx.fill(); } ctx.restore(); }
  if (c.reach > .02) { const sx = cx + 22 * CS, sy = cy - 58 * CS, tx2 = lerp(sx + 14, c.hx, ease(c.reach)), ty2 = lerp(sy + 20, c.hy, ease(c.reach)); catArm(ctx, cc, sx, sy, tx2, ty2, t, c.push); }
}
function relDraw(r, x, y, full) { ctx.save(); ctx.translate(x, y); ctx.scale(1.72, 1.72); const lk = r.s === 'look'; folk(ctx, { ...FOLKS[r.F.k], half: full ? 0 : 1, t: clock, face: full ? -1 : 1, mood: lk ? 'smug' : 'ok', talk: lk && r.t < 1.1 ? 1 : 0, look: full ? .8 : -.8, tilt: full ? 0 : .12, armR: full ? 1.1 : -.6 }); if (r.s === 'pre') T(tr('relDraw'), full ? -20 : 20, -84 + Math.sin(clock * 20) * 2, 26, { fill: '#ff5b3a', st: '#fff', lw: 6 }); ctx.restore(); }
// 碎片
function debDraw(g, p, y = p.y) { g.save(); g.translate(p.x, y); const r = p.r, k = (f, w = 1.6) => ink(f, w, INK, g);
  if (p.k === 'puddle') { el(0, 4, r * 1.7, r * .5, 0, g); g.globalAlpha = .75; g.fillStyle = p.c; g.fill(); el(-r * .5, 2, r * .5, r * .12, 0, g); g.globalAlpha = .5; g.fillStyle = '#fff'; g.fill(); } else if (p.k === 'yolk') { el(0, 2, r * 1.5, r * .55, 0, g); k('rgba(255,255,255,.9)', 1.2); el(2, 0, r * .55, r * .38, 0, g); k('#ff9a2e', 1.4); } else if (p.k === 'pile') { g.beginPath(); g.moveTo(-r * 1.6, 6); g.quadraticCurveTo(-r * .3, -r * .9, r * .2, -r * .5); g.quadraticCurveTo(r, -r * .1, r * 1.7, 6); g.closePath(); k(p.c, 2); }
  else if (p.k === 'whole') { g.rotate(p.done ? 1.45 : p.a); g.translate(0, p.done ? 14 : 20); g.scale(.86, .86); g.drawImage(itemImg(p.id).c, -65, -108, 130, 124); } else if (p.k === 'cat') { if (p.t > 1) g.scale(1, 1); drawImg(g, 'cat2', .85); } else if (p.k === 'lid') { const q = p.done ? .22 : Math.abs(Math.sin(p.t * 12)) * .5 * Math.max(.2, 1 - p.t / 3) + .2; el(0, 0, 25, 25 * q, p.done ? 0 : Math.sin(p.t * 9) * .3 * (1 - p.t / 3), g); k('#cf9250', 2.4); el(0, -2, 7, 7 * q, 0, g); k('#8a4a24', 1.6); }
  else { g.rotate(p.a); if (p.k === 'shard') { poly([[-r, r * .5], [-r * .1, -r], [r, r * .3]], g); k(p.c, 1.5); } else if (p.k === 'ball') { el(0, 0, r, r, 0, g); k(p.c, 1.4); el(-r * .3, -r * .3, r * .3, r * .25, 0, g); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); } else if (p.k === 'coin') { el(0, 0, r, r * .7, 0, g); k(p.c, 1.4); } else if (p.k === 'candy') { poly([[-r * 1.7, -r * .7], [-r * .6, 0], [-r * 1.7, r * .7]], g); k(p.c, 1.2); poly([[r * 1.7, -r * .7], [r * .6, 0], [r * 1.7, r * .7]], g); k(p.c, 1.2); el(0, 0, r, r * .85, 0, g); k(p.c, 1.4); } else if (p.k === 'pack') { rr(-r, -r * .45, r * 2, r * .9, 2, g); k(p.c, 2); rr(-r * .4, -r * .32, r * .8, r * .64, 1, g); k('#fff6e0', 1); } else if (p.k === 'can') { rr(-r * .7, -r, r * 1.4, r * 2, 2, g); k(p.c, 2); g.fillStyle = '#fff6e0'; g.fillRect(-r * .6, -r * .5, r * 1.2, r); } else if (p.k === 'orange') oneOrange(g, 0, 0, r); else if (p.k === 'paper') { rr(-r, -r * .7, r * 2, r * 1.4, 1, g); k(p.c, 1.4); line([[-r * .6, 0], [r * .5, 0]], 1, 'rgba(42,23,18,.4)', g); } else { el(0, 0, r, r * .6, 0, g); g.fillStyle = p.c; g.fill(); } } g.restore(); }
const drawImg = (g, id, s) => g.drawImage(itemImg(id).c, -65 * s, -116 * s, 130 * s, 124 * s);
function debris() { const still = G.deb.filter(p => p.done && p.k !== 'cat'); if (still.length) { if (!G.mess) { G.mess = document.createElement('canvas'); const r = Math.min(2, DPR * SC); G.mess.width = Math.ceil(VW * r); G.mess.height = Math.ceil(196 * r); G.mg = G.mess.getContext('2d'); G.mg.scale(r, r); } for (const p of still) debDraw(G.mg, p, p.y - LY.FY + 60); G.deb = G.deb.filter(p => !p.done || p.k === 'cat'); } G.deb.forEach(p => { if (p.k === 'cat' && p.t > 1.6) p.x += 1.4; debDraw(ctx, p); }); G.deb = G.deb.filter(p => p.x < VW + 60); }

// ---------- 遊戲中 ----------
function amaState() {
  const g = G.gm, s = g.s, sus = G.alert > 58, o = { turn: G.turn, look: .8, talk: G.am && G.am.t > .5 ? 1 : 0, mood: 'ok', fan: s === 'watch' }; if (s === 'pre') { const q = 1 - g.T / g.W; if (g.cue === 'creak') o.rock = Math.sin(clock * 34) * 2.6; if (g.cue === 'fan') o.fan = 0; if (['crash', 'hm', 'dbl', 'tell', 'next', 'wake'].includes(g.cue)) o.shakeHead = 1; if (q > .82 && !g.fake) o.turn = Math.max(G.turn, (q - .82) * 1.6); } if (s === 'look') { o.mood = G.frz > 0 || G.over ? 'shout' : g.cue === 'crash' ? 'shock' : sus ? 'angry' : 'ok'; o.point = G.frz > 0 || sus && g.lt > .3; } if (G.frz > 0 || G.over && G.end === 'caught') { o.mood = 'shout'; o.turn = Math.max(o.turn, G.turn); o.swat = G.alert > 58; o.point = 1; o.talk = 1; } if (s === 'gold') { o.lean = 1; o.rock = Math.sin(clock * 12) * 1.6; o.fan = 1; } if (s === 'bang') { o.mood = 'scared'; o.look = -.8; } if (s === 'doze') { o.sleep = 1; o.bub = Math.max(0, 1 - g.T / g.W) + Math.sin(clock * 3) * .12; } if (s === 'phone') { o.phone = 1; o.mood = 'happy'; o.look = -.9; o.flip = -1; o.talk = 1; } if (s === 'radio') { o.mood = 'happy'; o.look = -.6; o.flip = -1; o.rock = Math.sin(clock * 8) * 7; } if (s === 'scold') { o.flip = 1; o.look = 1; o.mood = 'shout'; o.talk = 1; o.point = 1; } if (sus && s === 'look') o.swat = 1; return o;
}
function catState() {
  const it = G.it, p = it ? it.x / RUN : 0, o = { reach: G.paw, push: G.pushing, lx: .7, ly: .1, lean: G.paw * p * 34, meow: G.meowT, pose: 'idle' }; if (it) { const e = ITEMS[it.id]; o.hx = itX() - e.hw - 6; o.hy = itY() - (e.k === 'glass' || e.big ? 24 : 20); } else o.reach = 0;
  if (G.frz > 0 || G.over && G.end === 'caught') o.pose = 'caught'; else if (G.rub > 0) o.pose = 'rub'; else if (watched() && G.paw < .4) o.pose = G.pose; else if (G.paw > .2) o.pose = 'push'; else if (G.stare > 0) o.pose = 'stare'; else if (G.pose2 > 0) o.pose = 'peek'; else if (G.gm.s === 'pre') { o.lx = 1; o.ly = -.8; } if (G.ghost > 0 && o.push) o.sq = 1 + Math.sin(clock * 30) * .02; return o;
}
function playDraw(dt) {
  const C = LY.CY, st = G.st, g = G.gm, it = G.it; shakeOn();
  const si = it && { id: it.id, x: it.x, px: itX(), py: itY() - (it.in > 0 ? Math.sin(it.in / .28 * 1.5) * 34 : 0), a: it.x > RUN - CLIFF ? (it.x - RUN + CLIFF) / CLIFF * .2 + Math.sin(clock * 11) * .035 : G.pushing ? Math.sin(clock * 46) * .022 + .02 : 0, s: it.in > 0 ? .9 : 1 };
  shop({ th: themeOf(G.si), ama: amaState(), cat: catState(), it: si, ag: G.ag, rels: G.rels, kid: G.kid, rat: G.rat, dog: G.dog, dark: G.dark > 0, ghost: G.ghost > 0 ? G.ghost : G.angry, steam: 1 }); debris();
  if (it && G.pushing) { const n = ITEMS[it.id].nz; for (let i = 0; i < 3; i++) { const q = (clock * 2.6 + i / 3) % 1; ctx.beginPath(); ctx.arc(itX(), itY() - 34, 34 + q * 60 * (.5 + n * .7), -2.2, -.9); ctx.strokeStyle = n > .8 ? `rgba(255,90,58,${(1 - q) * .8})` : `rgba(255,255,255,${(1 - q) * .75})`; ctx.lineWidth = 2 + n * 3; ctx.lineCap = 'round'; ctx.stroke(); } if (Math.random() < .3) spark(itX() - ITEMS[it.id].hw, itY(), 1, ['rgba(255,244,220,.9)'], { v: 60, up: 20, r: 4, T: .4 }); }
  const f = G.fall; if (f) { const o = ITEMS[f.id]; if (G.slow > 0) for (let i = 0; i < 5; i++) line([[f.x - 24 + i * 12, f.y - 104 - i % 2 * 12], [f.x - 24 + i * 12, f.y - 80 - i % 2 * 12]], 3, 'rgba(255,255,255,.7)'); ctx.save(); ctx.translate(f.x, f.y - 24); ctx.rotate(f.a - .5); drawItem(f.id, 0, 26, 0, 1.04); ctx.restore(); }
  // 視線
  const cone = (x, y, a) => { ctx.save(); poly([[x - 8, y], [x + 8, y], [CX + 60, C - 8], [CX - 120, C - 8]]); ctx.fillStyle = a; ctx.fill(); ctx.restore(); }; const vis = g.s === 'look' && G.turn > .7; if (vis) cone(CX, C - 206, G.dark > 0 ? 'rgba(255,244,190,.0)' : `rgba(255,240,150,${.2 + Math.sin(clock * 12) * .04})`);
  if (G.dark > 0) { const a = Math.min(1, G.dark * 3, (6 - G.dark) * 5 + .4) * .83; ctx.fillStyle = `rgba(12,10,38,${a})`; fillScreen(-60, -60, VW + 120, VH + 120); glow(CX + 20, C - 40, 130, '255,196,110', .32 * a); const cs = catState(), hx = catX() + cs.lean + 6 * CS, hy = catY() - 112 * CS, cl = cs.pose === 'sleep' || cs.pose === 'lick'; if (!cl) for (const q of [-11, 25]) { glow(hx + q * CS, hy - 2, 24, '210,255,120', .6); el(hx + q * CS, hy - 2, 9, 9); ctx.fillStyle = '#e6ff8a'; ctx.fill(); el(hx + q * CS + 3, hy - 2, 2.6, 7); ctx.fillStyle = INK; ctx.fill(); }
    if (it) { ctx.globalAlpha = .5; drawItem(it.id, si.px, si.py, si.a, 1.04); ctx.globalAlpha = 1; } if (vis || G.frz > 0) {  ctx.save(); ctx.translate(CX + 6, C - 210); ctx.scale(-2.15, 2.15); headArt(ctx, { ...FOLKS.ama, mood: G.frz > 0 ? 'shout' : 'smug', look: .8, t: clock }); ctx.restore(); poly([[CX - 30, C - 172], [CX - 18, C - 164], [CX + 70, C - 6], [CX - 200, C - 30], [CX - 200, C - 150]]); ctx.fillStyle = 'rgba(255,248,200,.36)'; ctx.fill(); ctx.save(); ctx.translate(CX - 14, C - 158); ctx.rotate(2.45); rr(-20, -7, 24, 14, 4); ink('#e8452a', 2.6); poly([[4, -7], [14, -11], [14, 11], [4, 7]]); ink('#d8dcd8', 2.6); el(-24, 0, 9, 8.6); ink('#f2c39a', 2.4); ctx.restore(); } else if (g.s === 'pre') { for (const q of [-9, 9]) { el(CX + 6 + q, C - 208, 3, 3.4); ctx.fillStyle = `rgba(255,255,255,${1 - g.T / g.W})`; ctx.fill(); } } }
  // 預兆
  if (g.s === 'pre' && G.frz <= 0) { const q = 1 - g.T / g.W, s = 1 + Math.sin(clock * 22) * .08, w = { creak: tr('playDraw.creak'), fan: tr('playDraw.fan'), ad: tr('playDraw.ad'), crash: tr('playDraw.crash'), dbl: tr('playDraw.dbl'), next: tr('playDraw.next'), wake: tr('playDraw.wake'), tell: tr('playDraw.tell'), hm: tr('playDraw.hm') }[g.cue]; T(w, CX + 6, C - 262 - q * 6, (w.length > 2 ? 21 : 32) * s, { fill: q > .6 ? '#ff5b3a' : '#ffd23f', st: INK, lw: 8 }); }
  if (g.s === 'gold' || g.s === 'bang' || g.s === 'phone' || g.s === 'scold' || g.s === 'radio' || g.s === 'doze') { const q = clamp(g.T / g.W, 0, 1), col = q < .25 ? '#ff5b3a' : '#5ad07a'; if (g.s === 'scold') g.W = 3; bar(CX - 44, C - 146, 100, 14, q, col, { label: tr('playDraw.label') }); }
  const dn = safe() ? 0 : 1; if (vis) { ctx.save(); const v = bake('vig', 200, 200, k => { const q = k.createRadialGradient(0, 0, 60, 0, 0, 140); q.addColorStop(0, 'rgba(200,40,20,0)'); q.addColorStop(1, 'rgba(200,30,10,.62)'); k.fillStyle = q; k.fillRect(-100, -100, 200, 200); }, 1); ctx.globalAlpha = dn * (G.dark > 0 ? .35 : .9); ctx.drawImage(v.c, -bleedX, -bleedY, fullWidth, fullHeight); ctx.restore(); }
  // 對話
  if (G.kid && G.kid.in > .7) { const k = G.kid; bubble(k.say, k.hx, k.hy - 36, { size: 14, dir: .6, max: 150, k: clamp(k.t * 5, 0, 1) }); if (k.s === 'see') { const q = k.t / k.T, x = k.hx, y = k.hy; ctx.beginPath(); ctx.arc(x, y, 42, -Math.PI / 2, -Math.PI / 2 + TAU * q); ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = q > .6 ? '#ff4a2f' : '#ffd23f'; ctx.lineWidth = 5.4; ctx.stroke(); finger(x + 16, y + 20, clock); T(tr('playDraw', { name: k.n, need: k.need }), x, y + 57, 14, { st: INK, lw: 4.5 }); } }
  if (G.rat) finger(G.rat.x + 4, C - 64, clock); if (G.ag && (G.ag.t > 7.2 || G.ag.out > 1.2)) bubble(G.ag.say, CX - 104, C - 252, { size: 13.5, dir: -.4, max: 130 }); for (const r of G.rels) if (r.s === 'look') bubble(r.say, r.sd === 'L' ? CX - 104 : CX + 160, r.sd === 'L' ? C - 252 : C - 62, { size: 13.5, dir: r.sd === 'L' ? -.4 : -.5, max: 120, k: clamp(r.t * 6, 0, 1) });
  if (G.ghost > 3 && G.gsay) bubble(G.gsay, CX - 36, C - 172, { size: 13, fill: '#e6f6ff', max: 150 }); else if (G.angry > 0) bubble(G.gsay, CX - 36, C - 172, { size: 14, fill: '#cfe2ff', max: 150 });
  if (G.am && G.frz <= 0) { const a = G.am; bubble(a.s, CX + 2, C - 252, { size: a.big ? 19 : 16, max: 170, k: clamp((a.T - a.t) * 6, 0, 1), fill: G.alert > 58 && g.s === 'look' ? '#ffe0d6' : '#fff' }); } if (G.by3 && G.dog) bubble(G.by3.s, G.dog.x, LY.FY - 34, { size: 13, dir: -.5 });
  if (G.cb && G.frz <= 0) bubble(G.cb.s, catX() + 18, C - 168, { size: 14, dir: -.3, max: 130, fill: '#fff3c9', k: clamp((G.cb.T - G.cb.t) * 6, 0, 1) }); else if (vis && g.lt > .35 && g.lt < 1.5 && !G.am) bubble(posew(), catX() + 18, C - 168, { size: 13, dir: -.3, max: 130, fill: '#fff3c9' });
  fxDraw(); shakeOff();
  if (G.frz > 0) caughtPanel(); hud(); if(G.mission) { const m=G.mission;tag(missionLabel(m,G.got[m.target]||0,G.n.caught),CX,100,14,{bg:'#2f5a48',fill:'#fff',max:UW-20}); } if (G.frz <= 0) cards();
  if (G.ban && G.frz <= 0) { const b = G.ban, q = clamp((b.T - b.t) * 6, 0, 1) * clamp(b.t * 6, 0, 1), y = C + 66; ctx.save(); ctx.globalAlpha = q; ctx.translate(CX, y); ctx.scale(.7 + .3 * back(q), .7 + .3 * back(q)); const w = Math.min(UW - 20, 330); rr(-w / 2, -30, w, b.sub ? 66 : 50, 14); ctx.fillStyle = 'rgba(42,20,14,.88)'; ctx.fill(); T(b.s, 0, -6, 27, { fill: b.c, st: INK, lw: 7, max: w - 24 }); if (b.sub) T(b.sub, 0, 21, 14.5, { max: w - 24 }); ctx.restore(); } else if (G.hint && G.frz <= 0) hintDraw();
}
let pw = '', pwk = null; const posew = () => { if (pwk !== G.gm.T0 || !pw) { pw = ''; } if (G.poseK !== G.pose || !pw) { G.poseK = G.pose; pw = pick(SAY.pose[G.pose] || ['……']); } return pw; };
function finger(x, y, t) { const q = Math.abs(Math.sin(t * 6)) * 7; stamp(bake('fing', 60, 70, g => { rr(-6, -26, 13, 34, 6.5, g); K(g, '#fff', 3); rr(-15, -2, 32, 26, 9, g); K(g, '#fff', 3); g.fillStyle = '#fff'; g.fillRect(-4.4, -8, 9.8, 16); for (const a of [6, 11]) line([[a, 0], [a, 7]], 2, INK, g); }), x + 10 + q, y + 26 + q, -.35, .95); }
function hintDraw() { const h = G.hint, C = LY.CY, q = clamp((h.T - h.t) * 5, 0, 1) * clamp(h.t * 5, 0, 1), y = C + 58; ctx.save(); ctx.globalAlpha = q; const w = tagW(h.s, 17) + 8; rr(CX - w / 2, y - 21, w, 42, 13); ink('#ffd23f', 3.4); T(h.s, CX, y + 1, 17, { fill: INK, max: UW - 46 }); if (h.k === 'push') { finger(CX - 10 + Math.sin(clock * 2) * 26, y + 34, 0); } if (h.k === 'stop') { line([[CX + 6, y - 24], [CX + 6, y - 56]], 9, INK); line([[CX + 6, y - 24], [CX + 6, y - 52]], 4.6, '#ffd23f'); poly([[CX - 8, y - 50], [CX + 20, y - 50], [CX + 6, y - 70]]); ink('#ffd23f', 3); } if (h.k === 'cliff') { poly([[LY.ex - 30, C + 16 + Math.sin(clock * 8) * 4], [LY.ex - 2, C + 16 + Math.sin(clock * 8) * 4], [LY.ex - 16, C + 2 + Math.sin(clock * 8) * 4]]); ink('#ffd23f', 3); } ctx.restore(); }
const tagW = (s, z) => { ctx.font = `900 ${z}px ${FONT}`; return Math.min(UW - 24, ctx.measureText(s).width + 30); };
// 被抓到：漫畫分格
function caughtPanel() {
  const q = G.over ? clamp((2.1 - G.over) * 6, 0, 1) : clamp((1.45 - G.frz) * 7, 0, 1), k = back(q), y0 = 108, h1 = Math.min(250, VH * .32), t = clock; dim(.5 * q); const s1 = (1 - k) * VW;
  ctx.save(); ctx.translate(-s1, 0); poly([[-20 - bleedX, y0], [fullWidth + 20, y0 - 14], [fullWidth + 20, y0 + h1 - 26], [-20 - bleedX, y0 + h1]]); ctx.save(); ctx.clip(); ctx.fillStyle = '#e8352a'; ctx.fillRect(-20 - bleedX, y0 - 20, fullWidth + 40, h1 + 30); ctx.fillStyle = '#ff6a3a'; for (let i = 0; i < 18; i++) { const a = i * TAU / 18 + t * .3; ctx.beginPath(); ctx.moveTo(CX - 70, y0 + h1 * .52); ctx.arc(CX - 70, y0 + h1 * .52, VW, a, a + .17); ctx.fill(); } const F = G.by || FOLKS.ama, z = h1 / 42; ctx.save(); ctx.translate(CX - 78 + rnd(-2, 2), y0 + h1 * .56 + rnd(-2, 2)); ctx.scale(z, z); rr(-22, 14, 44, 40, 12); ink(F.tc, 2.4); headArt(ctx, { ...F, mood: 'shout', talk: 1, t, look: .3 }); ctx.restore(); ctx.restore(); poly([[-20 - bleedX, y0], [fullWidth + 20, y0 - 14], [fullWidth + 20, y0 + h1 - 26], [-20 - bleedX, y0 + h1]]); ink(null, 6);
  const L = wrapText(G.cw, 34, 200, 900), lx = CX + 96; L.forEach((l, i) => T(l, lx + rnd(-1.5, 1.5), y0 + h1 * .44 + (i - (L.length - 1) / 2) * 42, 35, { fill: '#fff', st: INK, lw: 10, max: 190 })); ctx.restore();
  const y1 = y0 + h1 + 2, h2 = h1 * .74; ctx.save(); ctx.translate(s1, 0); poly([[-20 - bleedX, y1 + 4], [fullWidth + 20, y1 - 22], [fullWidth + 20, y1 + h2 - 14], [-20 - bleedX, y1 + h2]]); ctx.save(); ctx.clip(); ctx.fillStyle = '#2f5a78'; ctx.fillRect(-20 - bleedX, y1 - 30, fullWidth + 40, h2 + 40); ctx.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 16; i++) { ctx.fillRect(i * VW / 15 - 6, y1 - 30, 5, h2 + 40); } ctx.save(); ctx.translate(CX + 62, y1 + h2 + 40); ctx.scale(1.35, 1.35); const cc = catOf(); catArt(ctx, cc, { pose: 'caught', t }); catArm(ctx, cc, -20, -66, -104, -62, t, 0); ctx.restore(); ctx.restore(); poly([[-20 - bleedX, y1 + 4], [fullWidth + 20, y1 - 22], [fullWidth + 20, y1 + h2 - 14], [-20 - bleedX, y1 + h2]]); ink(null, 6); if (q >= 1) bubble(G.over ? tr('caughtPanel') : G.deny, CX - 34, y1 + h2 * .56, { size: 18, dir: -.6, max: 150, fill: '#fff3c9' }); ctx.restore();
  T(tr('caughtPanel.2', { value: Math.round(G.st.add * (G.st.hell ? 1 + G.t / 200 : 1)) }), CX, y1 + h2 + 26, 24, { fill: '#ff7a5a', st: INK, lw: 7 });
}
// 上面：小黑板
function hud() {
  const x = ui() + 8, w = UW - 66, st = G.st; shownLoss += (G.loss - shownLoss) * .16; if (Math.abs(G.loss - shownLoss) < 1) shownLoss = G.loss; shownAl += (G.alert - shownAl) * .14; const chalk = '#f4f6e8';
  rr(x, 8, w, 52, 9); ink('#a8682e', 3.2); rr(x + 5, 13, w - 10, 42, 5); ink('#2f5a48', 2); T(tr('hud'), x + 14, 24, 11.5, { al: 'left', fill: '#cfe2d0', w: 700 }); T(tr('hud.2', { value: nt(shownLoss) }), x + 14, 42, 21, { al: 'left', fill: '#ffe27a', max: 118 });
  const tw = w - 226; if (st.goal) { const q = shownLoss / st.goal, bx = x + 138, bw = tw + 14; T(q >= 1 ? tr('hud.3') : tr('hud.4', { value: nt(st.goal) }), bx + bw / 2, 25, 12, { fill: q >= 1 ? '#9ff0a0' : chalk, w: 700, max: bw + 4 }); bar(bx, 35, bw, 12, q >= 1 ? (q - 1) % 1 || 1 : q, q >= 1 ? '#5ad07a' : '#ffb52e', { bg: '#1c3a2e' }); if (q >= 1) for (let i = 0; i < 3; i++) star5(bx + bw / 2 - 20 + i * 20, 41, 8, q >= [1, 1.25, 1.5][i] ? '#ffd23f' : '#4a6a5a'); } else T(tr('hud.5', { value: Math.floor(G.t) }), x + 138 + tw / 2 + 5, 34, 17, { fill: chalk, max: tw + 16 });
  const lt = G.time, low = lt < 10, cx = x + w - 38; el(cx, 34, 20, 20); ink(low && Math.sin(clock * 12) > 0 ? '#ff5b3a' : '#fffdf4', 3); ctx.beginPath(); ctx.moveTo(cx, 34); ctx.arc(cx, 34, 17, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(lt / (st.hell ? 45 : st.T), 0, 1)); ctx.closePath(); ctx.fillStyle = low ? 'rgba(255,160,130,.8)' : 'rgba(120,200,150,.55)'; ctx.fill(); T(Math.ceil(lt), cx, 35, 19, { fill: low ? '#c8352a' : INK, st: '#fff', lw: 3 }); if (low && lt > 0 && !A.gap('tk', .95)) sfx('tick'); pauseBtn(ui() + UW - 50, 13); const pb = UI[UI.length - 1]; pb.x -= 5; pb.y -= 8; pb.w += 12; pb.h += 12;
  // 懷疑條：蒼蠅拍
  const ay = 68, bx = x + 74, bw = UW - 92, q = shownAl / 100, hot = q > .58; const js = hot ? Math.sin(clock * 24) * 1 : 0; bar(bx, ay + js, bw, 17, q, q > .75 ? '#ff3b2f' : hot ? '#ff7a2f' : '#ffc83a', { bg: '#4a2a20' }); const need = G.st.add * (st.hell ? 1 + G.t / 200 : 1); if (100 - G.alert > need) { const mx = bx + bw * (1 - need / 100); line([[mx, ay + 3], [mx, ay + 14]], 2, 'rgba(255,255,255,.35)'); } T(q > .75 ? tr('hud.6') : hot ? tr('hud.7') : tr('hud.8'), bx + bw / 2, ay + 9 + js, 12, { st: INK, lw: 3.6 }); ctx.save(); ctx.translate(bx - 14, ay + 10 + js); ctx.scale(.92, .92); headArt(ctx, { ...FOLKS.ama, mood: q > .75 ? 'shout' : hot ? 'angry' : 'ok', t: clock, look: .4 }); ctx.restore(); T(tr('hud.9'), x + 4, ay + 10, 12, { al: 'left', st: INK, lw: 3.6, max: 36 });
  if (G.chain > 1 && G.frz <= 0) { const cx2 = LY.ex + 40; const y = LY.CY + 26; T(tr('hud.10', { chain: G.chain }), Math.min(cx2, VW - 42), y, 17, { fill: '#ffd23f', st: INK, lw: 5 }); }
}
const star5 = (x, y, r, c, lw = 1.6) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ink(c, lw); };
const pawI = (x, y, s, c) => { el(x, y + 1.6 * s, 3.2 * s, 2.6 * s); ctx.fillStyle = c; ctx.fill(); for (const [a, b] of [[-3, -1.6], [0, -3], [3, -1.6]]) { el(x + a * s, y + b * s, 1.3 * s, 1.5 * s); ctx.fill(); } };
// 下面：三張價目卡，按住就推那一個
function cards() {
  const w = (UW - 28) / 3, h = 80, y = VH - 88; for (let i = 0; i < 3; i++) { const id = G.slots[i], x = ui() + 8 + i * (w + 6), on = i === G.act && G.it, o = id && ITEMS[id], p = on && G.paw > .3; UI.push({ id: 'c' + i, x, y, w, h, off: !id }); const yy = y + (p ? 4 : on ? -5 : 0); rr(x, yy + 5, w, h, 9); ctx.fillStyle = 'rgba(30,12,6,.6)'; ctx.fill(); if (!id) { rr(x, yy, w, h, 9); ink('#b9a68c', 3); T(tr('silence'), x + w / 2, yy + h / 2, 18, { fill: '#7a6450' }); continue; }
    const bad = o.bad, big = o.big; rr(x, yy, w, h, 9); ink(bad ? '#cfdcf4' : big ? '#ffe27a' : on ? '#fff6d6' : '#ecdcb8', on ? 4 : 3, on ? bad ? '#3a4aa0' : '#e8452a' : INK); if (big && G.glow > 0) { ctx.globalAlpha = .4 + .4 * Math.sin(clock * 14); rr(x, yy, w, h, 9); ctx.fillStyle = '#fff'; ctx.fill(); ctx.globalAlpha = 1; } ctx.save(); rr(x, yy, w, h, 9); ctx.clip(); const z = o.big ? .6 : .64; ctx.translate(x + 31, yy + 71); drawItem(id, 0, 0, on ? Math.sin(clock * 6) * .05 : 0, z); ctx.restore();
    const rx = x + w - 7; T(o.n, rx, yy + 15, 14, { al: 'right', fill: INK, max: w - 14 }); T(bad ? tr('cards') : tr('cards.2', { value: nt(o.p) }), rx, yy + 35, bad ? 14 : 17, { al: 'right', fill: bad ? '#2f3a8a' : '#c8352a', max: w - 60 }); const n = o.w > 72 ? 1 : o.w > 44 ? 2 : 3; if (!bad) for (let q = 0; q < 3; q++) pawI(rx - 6 - q * 12, yy + 51, 1.15, q < n ? '#8a4a24' : 'rgba(138,74,36,.2)'); if (o.tag) { T(o.tag, rx, yy + 68, 12, { al: 'right', fill: o.q ? '#1f6338' : o.nz > .8 ? '#a82618' : '#6b4a2a', max: w - 56 }); } if (on) { tag(bad ? tr('cards.3') : tr('cards.4'), x + 24, yy + 2, 12, { bg: bad ? '#3a4aa0' : '#c42c16', fill: '#fff' }); } }
}
// ---------- 標題 ----------
function titleDraw(dt) {
  const C = LY.CY, t = titleT % 8.2, st = STAGES[selS], open = selS <= SV.stage; let turn = 0, pose = 'stare', reach = 1, px = 96, push = 0, am = null, cb = null; if (t < 2.4) { px = 104 + t * 6; push = 1; } else if (t < 3.6) { px = 118.4; if (t > 2.6) turn = (t - 2.6) * .9; reach = t < 3.3 ? 1 : 1 - (t - 3.3) * 4; am = tr('titleDraw'); } else if (t < 6) { px = 118.4; turn = 1; pose = 'lick'; reach = 0; am = t > 4.2 ? tr('titleDraw.2') : null; } else { px = 118.4 - Math.max(0, t - 7.4) * 18; turn = Math.max(0, 1 - (t - 6) * 3); pose = t > 6.6 ? 'stare' : 'lick'; reach = clamp((t - 6.7) * 3, 0, 1); cb = t > 6.7 && t < 8 ? pick2(tr('titleDraw.3'), t) : null; }
  const ix = LY.ex - RUN + px, iy = LY.CY - 21; shop({ th: themeOf(selS), title: 1, ama: { turn, fan: turn < .1, look: .8, mood: turn > .5 ? 'smug' : 'ok', talk: am && turn >= 1 ? 1 : 0 }, cat: { pose, reach, push, hx: ix - 33, hy: iy - 26, lean: reach * 26, lx: 0 }, it: { id: selS === 3 ? 'vase' : 'teapot', x: px, px: ix, py: iy, a: px > RUN - CLIFF ? .05 + Math.sin(clock * 9) * .02 : 0 }, steam: 1 });
  if (am) bubble(am, CX + 6, C - 250, { size: 16 }); if (cb) bubble(cb, catX() + 24, C - 166, { size: 15, dir: -.3, fill: '#fff3c9' });
  // 大標題掛在橫樑上
  const ly = VH > 780 ? 78 : 60, lz = Math.min(UW * .205, 84); drawLayer(layer('beam', 'x', g => { const gr = g.createLinearGradient(0, 0, 0, ly + 74); gr.addColorStop(0, 'rgba(58,28,14,.9)'); gr.addColorStop(.72, 'rgba(58,28,14,.55)'); gr.addColorStop(1, 'rgba(58,28,14,0)'); g.fillStyle = gr; g.fillRect(-bleedX, -bleedY, fullWidth, ly + 74 + bleedY); })); logo(tr('titleDraw.4'), CX, ly, lz, titleT + .2, { max: UW - 34, fill: '#ffcf3a', mid: '#fff8e4', edge: '#3a1a0e' }); tag(tr('titleDraw.5'), CX, ly + lz * .72, 14.5, { bg: '#c8352a', fill: '#fff6d6', lw: 2.6 });
  // 關卡
  const y = C + 32, x = CX - 128, h = 86; panel(x, y, 256, h, { fill: open ? '#fff6e0' : '#d8cbb4', r: 12 }); T(open ? st.n : tr('titleDraw.6'), CX, y + 22, 23, { fill: st.hell ? '#c8241a' : INK, max: 236 }); T(open ? st.sub : tr('titleDraw.7', { name: STAGES[selS - 1].n }), CX, y + 45, 13.5, { fill: '#7a4a2a', w: 700, max: 240 }); if (open) { const b = SV.best[selS]; T(st.hell ? (b ? tr('titleDraw.8', { b }) : tr('titleDraw.9')) : b ? tr('titleDraw.10', { value: nt(b) }) : tr('titleDraw.11', { value: nt(st.goal) }), CX - (st.hell && !b ? 0 : 34), y + 67, 13.5, { fill: '#c8352a', max: 156 }); if (!st.hell || b) for (let i = 0; i < 3; i++) star5(CX + 62 + i * 21, y + 66, 9, i < (SV.star[selS] || 0) ? '#ffd23f' : '#d8c8a8'); }
  button('prev', x - 47, y + 16, 41, 52, '', { fill: selS ? '#ffd23f' : '#a59c94', dk: '#a8782a', off: !selS }); button('next', x + 262, y + 16, 41, 52, '', { fill: '#ffd23f', dk: '#a8782a', off: selS > 2 }); for (const s of [-1, 1]) { const ax = CX + s * 154.5; poly([[ax + s * 7, y + 42], [ax - s * 6, y + 32], [ax - s * 6, y + 52]]); ink(INK, 0); }
  const by = y + h + 14; button('go', CX - 173, by, 167, 58, open ? tr('titleDraw.12') : tr('titleDraw.13'), { size: 20, fill: '#e8452a', dk: '#8f2414', off: !open }); button('stealth',CX+6,by,167,58,tr('stealth.start'),{fill:'#2f5a48',dk:'#173d30',size:18,sub:tr('stealth.total',{n:stealth.cleared})}); const sy = by + 73, sw = (UW - 40) / 3; button('home', ui() + 10, sy, sw, 46, tr('titleDraw.home'), { fill: '#7a6a72', dk: '#483c44', size: 15 }); button('book', ui() + 20 + sw, sy, sw, 46, tr('titleDraw.book'), { fill: '#3f9a5a', dk: '#22643a', size: 16 }); button('sound', ui() + 30 + sw * 2, sy, sw, 46, SV.sound ? tr('titleDraw.14') : tr('titleDraw.15'), { fill: '#3f86c8', dk: '#24547e', size: 16 });
  tag(catOf().n, catX() + 2, C + 6, 13, { bg: '#fff6e0', fill: INK, lw: 2.4 });
}
const pick2 = s => s;
// ---------- 結算：阿嬤的損失帳本 ----------
function stealthResult() {
  ctx.fillStyle='#a8683a';fillScreen();
  const w=Math.min(UW-24,370),x=CX-w/2,y=(VH-282)/2;
  panel(x,y,w,282,{fill:'#fff6e0'});
  T(tr(R.win?'stealth.success':'stealth.failed'),CX,y+36,27,{fill:R.win?'#2f5a48':'#a3201c',max:w-20});
  T(missionLabel(R.mission,R.count,R.caught),CX,y+76,16,{fill:INK,max:w-20});
  T(tr('stealth.score',{n:nt(R.loss),goal:nt(R.mission.goal)}),CX,y+110,18,{fill:INK,max:w-20});
  T(tr('stealth.total',{n:stealth.cleared}),CX,y+141,17,{fill:INK,max:w-20});
  button('stealth',x+12,y+164,w-24,50,tr('stealth.new'),{size:20,fill:'#2f5a48',dk:'#173d30'});
  button('again',x+12,y+224,w/2-16,44,tr('stealth.retry'),{size:17});
  button('title',CX+4,y+224,w/2-16,44,tr('titleDraw.home'),{size:17});
}
function resultDraw(dt) {
  resT += dt;
  if(R.mission) return stealthResult(); const st = STAGES[R.si]; ctx.fillStyle = '#7a4a28'; fillScreen(); drawLayer(layer('desk', 'x', g => { g.translate(-bleedX, -bleedY); g.fillStyle = '#a8683a'; g.fillRect(0, 0, fullWidth, fullHeight); g.strokeStyle = 'rgba(70,30,8,.3)'; g.lineWidth = 2.4; for (let i = 0; i < fullHeight / 26; i++) { g.beginPath(); g.moveTo(0, i * 26); g.bezierCurveTo(fullWidth * .3, i * 26 + 16 * rs(i), fullWidth * .6, i * 26 - 14 * rs(i + 3), fullWidth, i * 26); g.stroke(); } for (let i = 1; i < 5; i++) line([[0, i * fullHeight / 5], [fullWidth, i * fullHeight / 5]], 3, 'rgba(50,20,6,.45)', g); g.translate(bleedX, bleedY); if (VW > 600) { const p = [['marble', -330, .2], ['abacus', -420, .72], ['phone', 330, .3], ['lolly', 430, .78], ['soda', 300, .62], ['egg', -300, .9]]; for (const [id, x, y] of p) { g.save(); g.translate(CX + x, VH * y); shade(g, 0, 0, 40, 10); g.scale(1.5, 1.5); ITEM_ART[id](g); g.restore(); } } }));
  const k = back(resT / .35), W = Math.min(UW - 24, 380), x = CX - W / 2, btn = VH - 128, room = btn - 34, N = clamp(Math.floor((room - 330) / 29), 5, 8), H = Math.min(room, 86 + 29 * N + 24 + 90 + 150), y = 16 + (room - H) / 2; ctx.save(); ctx.translate(CX, VH / 2); ctx.rotate((1 - k) * .3 - .008); ctx.scale(.6 + k * .4, .6 + k * .4); ctx.translate(-CX, -VH / 2);
  rr(x - 5, y - 4, W + 12, H + 14, 8); ink('#2f5a48', 3.4); rr(x + 3, y, W, H + 4, 4); ink('#e8dcc0', 2.4); rr(x, y, W, H, 4); ink('#fffaea', 2.6); ctx.save(); rr(x, y, W, H, 4); ctx.clip(); ctx.strokeStyle = 'rgba(90,150,190,.35)'; ctx.lineWidth = 1.4; for (let i = y + 86; i < y + H; i += 29) { ctx.beginPath(); ctx.moveTo(x, i); ctx.lineTo(x + W, i); ctx.stroke(); } for (const q of [44, W - 98]) line([[x + q, y + 62], [x + q, y + 86 + 29 * N]], 1.6, 'rgba(220,70,60,.55)'); ctx.restore(); for (let i = 0; i < 9; i++) { el(x + 24 + i * (W - 48) / 8, y + 7, 4, 4); ink('#a8683a', 1.8); }
  T(tr('resultDraw'), x + 18, y + 38, english() ? 22 : 29, { al: 'left', fill: '#26456e' }); T(tr('resultDraw.2', { name: st.n }), x + W - 16, y + 32, english() ? 11 : 13, { al: 'right', fill: '#7a5a3a', w: 700 }); if (!st.hell) for (let i = 0; i < 3; i++) star5(x + W - 62 + i * 20, y + 50, resT > .9 + i * .25 && i < R.stars ? 9.5 : 8, resT > .9 + i * .25 && i < R.stars ? '#ffd23f' : '#e0d4b8', 1.8); else T(tr('resultDraw.3', { value: Math.floor(R.t) }), x + W - 16, y + 52, 16, { al: 'right', fill: '#c8241a' }); if (R.k < 3 && resT > .9 + R.k * .25) { if (R.k < R.stars) sfx('star', 1 + R.k * .18); R.k++; }
  T(tr('resultDraw.4'), x + 54, y + 74, 12, { al: 'left', fill: '#8a6a4a', w: 700 }); T(tr('resultDraw.5'), x + W - 14, y + 74, 12, { al: 'right', fill: '#8a6a4a', w: 700 }); const rows = R.rows.slice(0, R.rows.length > N ? N - 1 : N), more = R.rows.slice(rows.length); rows.forEach((r, i) => { const q = clamp((resT - .3 - i * .13) * 7, 0, 1); if (!q) return; const yy = y + 86 + 29 * i + 15; ctx.globalAlpha = q; drawItem(r.id, x + 23, yy + 12, 0, .3); T(r.n > 1 ? tr('receipt.items', { name: ITEMS[r.id].n, count: r.n }) : ITEMS[r.id].n, x + 54, yy + 1, 16.5, { al: 'left', fill: '#26456e', max: W - 160 }); T(nt(r.v), x + W - 14, yy + 1, 16.5, { al: 'right', fill: '#26456e' }); ctx.globalAlpha = 1; }); if (more.length && resT > 1) { const yy = y + 86 + 29 * (N - 1) + 15; T(tr('resultDraw.6', { value: more.reduce((a, b) => a + b.n, 0) }), x + 54, yy + 1, 14, { al: 'left', fill: '#26456e', w: 700 }); T(nt(more.reduce((a, b) => a + b.v, 0)), x + W - 14, yy + 1, 16.5, { al: 'right', fill: '#26456e' }); } if (!R.rows.length) T(tr('resultDraw.7'), CX, y + 130, 16, { fill: '#26456e', w: 700 });
  const y2 = y + 86 + 29 * N + 24, cnt = ease((resT - .5) / 1) * R.loss; T(tr('resultDraw.8'), x + 18, y2, 17, { al: 'left', fill: '#7a5a3a' }); T(tr('resultDraw.9', { value: nt(cnt) }), x + W - 14, y2, 32, { al: 'right', fill: '#c8241a', max: 210 }); if (R.rec && resT > 1.5) { ctx.save(); ctx.translate(x + (english() ? 146 : 116), y2 - 14); ctx.rotate(-.12); tag(tr('resultDraw.10'), 0, 0, 12, { bg: '#ffd23f', fill: INK, lw: 2 }); ctx.restore(); }
  const y3 = y2 + 38; T(tr('resultDraw.11'), x + 18, y3, 17, { al: 'left', fill: '#7a5a3a' }); T(R.who, x + (english() ? 82 : 66), y3, 20, { al: 'left', fill: '#26456e', max: W - 84 }); T(tr('resultDraw.12'), x + 18, y3 + 29, 14, { al: 'left', fill: '#7a5a3a', w: 700 }); T(R.note, x + (english() ? 82 : 66), y3 + 29, 15, { al: 'left', fill: '#26456e', w: 700, max: W - 84 });
  // 稱號：考績貼紙
  const y4 = y3 + 52, bh = Math.min(124, y + H - y4 - 12), q = back((resT - 1.35) / .3); if (resT > 1.35) { if (!R.st) { R.st = 1; sfx('stampit'); shake(5); } ctx.save(); ctx.translate(CX, y4 + bh / 2); ctx.scale(q, q); rr(-W / 2 + 14, -bh / 2, W - 28, bh, 10); ink('#ffe9a8', 3); ctx.save(); rr(-W / 2 + 14, -bh / 2, W - 28, bh, 10); ctx.clip(); ctx.translate(-W / 2 + 64, bh / 2 + 8); ctx.scale(bh / 176, bh / 176); catArt(ctx, catOf(), { pose: R.caught ? 'caught' : R.win ? 'luck' : 'lick', t: clock }); ctx.restore(); T(R.rnew ? tr('resultDraw.13') : tr('resultDraw.14'), 46, -bh * .33, 12.5, { fill: R.rnew ? '#c8241a' : '#8a6a4a' }); T(R.rank[1], 46, -bh * .04, 28, { fill: '#c8241a', st: '#fff', lw: 5, max: W - 150 }); if (bh > 60) T(R.rank[2], 46, bh * .29, 14, { fill: INK, w: 700, max: W - 142 }); ctx.restore(); }
  if (resT > 1.7) { ctx.save(); ctx.translate(x + W - 52, y3 + 8); ctx.rotate(-.24); const z = Math.max(1, 2.2 - (resT - 1.7) * 9); ctx.scale(z, z); ctx.globalAlpha = .82; el(0, 0, 33, 33); ctx.strokeStyle = '#d8302a'; ctx.lineWidth = 3.4; ctx.stroke(); T(R.caught ? tr('resultDraw.15') : R.win ? tr('resultDraw.16') : tr('resultDraw.17'), 0, -9, 17, { fill: '#d8302a' }); T(R.caught ? tr('resultDraw.18') : R.win ? tr('resultDraw.19') : tr('resultDraw.20'), 0, 11, 17, { fill: '#d8302a' }); ctx.restore(); if (!R.sp) { R.sp = 1; sfx('stampit'); } } ctx.restore();
  const extra = R.unlock ? tr('resultDraw.21', { unlock: R.unlock }) : R.cat ? tr('resultDraw.22', { kind: R.cat.kind, name: R.cat.n }) : nextCat(); if (resT > .8) tag(extra, CX, btn - 9, 13.5, { bg: R.unlock || R.cat ? '#e8452a' : '#3a1a0e', fill: R.unlock || R.cat ? '#fff' : '#ffe27a', max: UW - 30 });
  const nx = R.win && R.si < 3; button('again', ui() + 10, btn + 10, nx ? (UW - 30) / 2 : UW - 20, 54, tr('resultDraw.again'), { fill: '#e8452a', dk: '#8f2414', size: 22 }); if (nx) button('nextst', ui() + 20 + (UW - 30) / 2, btn + 10, (UW - 30) / 2, 54, tr('resultDraw.nextst'), { fill: '#3f9a5a', dk: '#22643a', size: 22 }); button('book', ui() + 10, btn + 74, (UW - 30) / 2, 44, tr('resultDraw.book'), { fill: '#c98a3a', dk: '#7a4a1a', size: 16 }); button('title', ui() + 20 + (UW - 30) / 2, btn + 74, (UW - 30) / 2, 44, tr('resultDraw.title'), { fill: '#7a6a72', dk: '#483c44', size: 16 }); fxDraw();
}
const nextCat = () => { const c = CATS.find(q => q.need > SV.total); return c ? tr('nextCat', { value: nt(c.need - SV.total), kind: c.kind }) : tr('nextCat.2', { value: nt(SV.total) }); };
// ---------- 圖鑑 ----------
function bookDraw(dt) {
  ctx.fillStyle = '#d9a254'; fillScreen(); for (let i = 0, y = -bleedY; y < fullHeight - bleedY; i++, y += 58) { ctx.fillStyle = i % 2 ? '#dfab60' : '#d49c4e'; ctx.fillRect(-bleedX, y, fullWidth, 55); ctx.fillStyle = 'rgba(120,70,20,.35)'; ctx.fillRect(-bleedX, y + 55, fullWidth, 3); ctx.fillRect((i * 173) % (VW + 40), y, 3, 55); } const x = ui() + 8, W = UW - 16; T(words('bookDraw')[tab], CX, 34, 27, { fill: '#fff', st: INK, lw: 8 }); button('back', x, 12, 60, 42, tr('bookDraw.back'), { fill: '#7a6a72', dk: '#483c44', size: 16 }); words('bookDraw.2').forEach((s, i) => button('t' + i, x + i * (W + 8) / 3, 66, (W - 16) / 3, 44, s, { fill: tab === i ? '#e8452a' : '#c98a3a', dk: tab === i ? '#8f2414' : '#7a4a1a', size: 17 }));
  const y = 124, H = VH - y - 14; panel(x, y, W, H, { fill: '#fff6e0', r: 12 });
  if (tab === 0) { const cols = 6, cw = (W - 16) / cols, rowsN = Math.ceil(IDS.length / cols), dh = 96, ch = Math.min(86, (H - dh - 20) / rowsN); IDS.forEach((id, i) => { const cx = x + 8 + (i % cols) * cw, cy = y + 8 + Math.floor(i / cols) * ch, s = SV.seen[id], on = pickI === id; UI.push({ id: 'i_' + id, x: cx, y: cy, w: cw, h: ch }); rr(cx + 2, cy + 2, cw - 4, ch - 4, 7); ink(on ? '#ffd98a' : s ? '#f4e4c0' : '#e0d0b0', on ? 3 : 1.6, on ? '#e8452a' : 'rgba(42,23,18,.5)'); const z = Math.min(.72, (ch - 12) / 100); ctx.save(); ctx.translate(cx + cw / 2, cy + ch - 9); if (s) drawItem(id, 0, 0, 0, z); else stamp(itemShade(id), 0, -54 * z, 0, z); ctx.restore(); if (s > 1) T('×' + s, cx + cw - 6, cy + 11, 11, { al: 'right', st: '#fff', lw: 3, fill: '#8a4a24' }); });
    const dy = y + H - dh - 4; line([[x + 12, dy], [x + W - 12, dy]], 2, 'rgba(42,23,18,.3)'); const n = IDS.filter(i => SV.seen[i]).length; if (pickI) { const o = ITEMS[pickI], s = SV.seen[pickI]; ctx.save(); ctx.translate(x + 50, dy + 86); if (s) drawItem(pickI, 0, 0, 0, .95); else stamp(itemShade(pickI), 0, -54 * .9, 0, .9); ctx.restore(); T(s ? o.n : tr('bookDraw.3'), x + 100, dy + 22, 19, { al: 'left', fill: INK, max: 130 }); if (s && o.p) T(tr('bookDraw.4', { value: nt(o.p) }), x + W - 14, dy + 22, 16, { al: 'right', fill: '#c8352a' }); TW(s ? o.d : tr('bookDraw.5'), x + 100, dy + 47, 14.5, W - 118, { al: 'left', fill: '#6b4a2a' }); } else { T(tr('bookDraw.6', { name: n, length: IDS.length }), CX, dy + 36, 20, { fill: INK }); T(tr('bookDraw.7'), CX, dy + 64, 13.5, { fill: '#7a4a2a', w: 700, max: W - 20 }); } }
  if (tab === 1) { const h = Math.min(126, (H - 56) / 5); T(tr('bookDraw.8', { value: nt(SV.total) }), CX, y + 24, 16, { fill: '#c8352a' }); CATS.forEach((c, i) => { const cy = y + 44 + i * h, ok = SV.total >= c.need, on = SV.cat === i; UI.push({ id: 'k' + i, x: x + 8, y: cy, w: W - 16, h: h - 8, off: !ok }); rr(x + 8, cy, W - 16, h - 8, 10); ink(on ? '#ffd98a' : ok ? '#fffdf4' : '#d8cbb4', on ? 3.6 : 2.4, on ? '#e8452a' : INK); ctx.save(); rr(x + 8, cy, W - 16, h - 8, 10); ctx.clip(); ctx.translate(x + 62, cy + h * .98 + 12); const z = h / 108 * .62; ctx.scale(z, z); if (ok) catArt(ctx, c, { pose: on ? 'luck' : 'idle', t: clock + i, lx: .3 }); else catArt(ctx, { ...c, c: '#8a7a68', c2: '#8a7a68', c3: '#8a7a68', w: '#8a7a68', pat: 'plain' }, { pose: 'sleep', t: 0 }); ctx.restore(); T(ok ? tr('book.cat', { kind: c.kind, name: c.n }) : c.kind, x + 120, cy + h * .27, 18, { al: 'left', fill: INK, max: W - 190 }); T(c.d, x + 120, cy + h * .52, 13, { al: 'left', fill: '#6b4a2a', w: 700, max: W - 146 }); T(ok ? on ? tr('bookDraw.9') : tr('bookDraw.10') : tr('bookDraw.8', { value: nt(c.need) }), x + 120, cy + h * .73, 13, { al: 'left', fill: on ? '#c8352a' : '#2f7a4a', max: W - 146 }); }); }
  if (tab === 2) { const L = RANKS, h = (H - 44) / Math.ceil(L.length / 2), cw = (W - 24) / 2; T(tr('book.progress', { earned: L.filter(r => SV.ranks[r[0]]).length, total: L.length }), CX, y + 20, 16, { fill: '#c8352a' }); L.forEach((r, i) => { const cx = x + 8 + (i % 2) * (cw + 8), cy = y + 36 + Math.floor(i / 2) * h, ok = SV.ranks[r[0]]; rr(cx, cy, cw, h - 7, 8); ink(ok ? '#ffe9a8' : '#e4d6b8', ok ? 2.4 : 1.6, ok ? INK : 'rgba(42,23,18,.4)'); T(ok ? r[1] : tr('bookDraw.11'), cx + cw / 2, cy + (h - 7) * .36, 16.5, { fill: ok ? '#c8241a' : '#75643f', max: cw - 12 }); T(ok ? r[2] : tr('bookDraw.12'), cx + cw / 2, cy + (h - 7) * .72, 12.5, { fill: '#5b3c20', w: 700, max: cw - 10 }); }); }
}
// ---------- 主迴圈 ----------
function frame(dt) {
  const language = document.getElementById('language');
  if (language) language.hidden = mode !== 'title' || !language.lang;
  clock += dt; confirmT -= dt; if (mode === 'title') { titleT += dt; tvStep(dt); if (A.x) music('day'); fxStep(dt); shakeOn(); titleDraw(dt); fxDraw(); shakeOff(); return; } if (mode === 'book') { fxStep(dt); bookDraw(dt); return; } if (mode === 'result') { fxStep(dt); shakeOn(); resultDraw(dt); shakeOff(); return; }
  const run = !paused, g = run ? fxStep(dt) : 0; IN.hold = !noHold && (PTR.down || held && held[0] === 'c' || KEY[' '] || KEY.Enter || KEY.ArrowRight || KEY.d) ? 1 : 0; if (run && g > 0) step(g); if (mode !== 'play') { resT = 0; resultDraw(0); return; } playDraw(dt); if (paused) pauseUI(tr('frame'), tr('frame.2'), SV.sound);
}
function onDown(x, y) { noHold = 0; if (mode !== 'play' || paused || G.over) return; const k = G.kid; if (k && k.s === 'see' && Math.hypot(x - k.hx, y - k.hy) < 52) { noHold = 1; rub(); return; } const r = G.rat; if (r && Math.abs(x - r.x) < 46 && Math.abs(y - LY.CY + 72) < 48) { noHold = 1; catchRat(); return; } meow(); }
function onDown2(x, y) { const h = noHold; onDown(x, y); noHold = h; } function onUp() { noHold = 0; }
function start(si,mission) { if(!mission) selS = si; paused = false; shownLoss = shownAl = 0; held = null; PTR.down = 0; newRun(si,mission); }
function onUI(id) {
  if (host && id === 'home') {
    if (mode === 'title') host.exit();
    return;
  }
  if (id === 'c0' || id === 'c1' || id === 'c2') { if (paused || !G) return; noHold = 0; const i = +id[1]; if (i !== G.act) choose(i); else meow(); return; } sfx('click');
  if (id === 'go') { if (selS <= SV.stage) start(selS); } else if (id === 'stealth') newStealth(); else if (id === 'prev') { selS = Math.max(0, selS - 1); sfx('page'); } else if (id === 'next') { selS = Math.min(3, selS + 1); sfx('page'); } else if (id === 'home') goHome(); else if (id === 'sound') { SV.sound = SV.sound ? 0 : 1; SV.save(); A.mute(!!SV.sound); } else if (id === 'book') { mode2 = mode; mode = 'book'; pickI = null; } else if (id === 'back') { mode = mode2; sfx('page'); }
  else if (id === 'pause') { paused = true; music(null); } else if (id === 'resume') { paused = false; if (!watched()) music(G.gm.s === 'gold' ? 'gold' : G.st.song); } else if (id === 'again') start(mode === 'result' ? R.si : G.si,G.mission); else if (id === 'nextst') start(R.si + 1); else if (id === 'quit' || id === 'title') { if (mode === 'result' && R.unlock) selS = R.si + 1; mode = 'title'; paused = false; titleT = 0; tv.m = 'play'; tv.t = 9; } else if (/^t\d$/.test(id)) { tab = +id[1]; sfx('page'); } else if (id[0] === 'i' && id[1] === '_') { pickI = id.slice(2); sfx(SV.seen[pickI] ? 'coin' : 'no'); } else if (/^k\d$/.test(id)) { SV.cat = +id[1]; SV.save(); sfx('meow'); }
}
let mode2 = 'title';
function onKey(k) {
  if (mode === 'title') { if (k === 'ArrowLeft') onUI('prev'); else if (k === 'ArrowRight') onUI('next'); else if (k === 'Enter' || k === ' ') { onUI('go'); noHold = 1; } else return false; return true; } if (mode === 'result') { if (k === 'Enter' || k === ' ') { if (resT > .8) onUI('again'); } else if (k === 'Escape') onUI('title'); else return false; return true; } if (mode === 'book') { if (k === 'Escape') onUI('back'); return k === 'Escape'; }
  if (k === 'p' || k === 'Escape') { onUI(paused ? 'resume' : 'pause'); return true; } if (paused) return false; if (k === '1' || k === '2' || k === '3') { choose(+k - 1); return true; } if (k === 'ArrowDown') { choose((G.act + 1) % 3); return true; } if (k === 'ArrowUp' || k === 's' || k === 'w') { if (G.kid && G.kid.s === 'see') rub(); else if (G.rat) catchRat(); else meow(); return true; } if (k === ' ' || k === 'Enter' || k === 'ArrowRight' || k === 'd') { noHold = 0; meow(); return true; } return false;
}
function onHide() { if (mode === 'play' && !paused) onUI('pause'); }
boot();
const BTN = { mat: 'wood', q: ['#8a5f3c', '#523319'], main: ['#e8452a', '#8f2414'] }; // 按鈕的材質和安靜色，見 kit.js

})();
