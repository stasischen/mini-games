"use strict";(function startIceCreamStacker() {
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
const zhReady=()=>window.MGI18N?.contentVersions?.['ice-cream-stacker.zh-Hant']==='shifts-1';
const enReady=()=>window.MGI18N?.lang!=='en'||MGI18N.contentVersions?.['ice-cream-stacker.en']==='shifts-1';
if (!window.MGI18N?.has('ice-cream-stacker') || MGI18N.boardLabels !== 'ice-cream-stacker' || !MGI18N.has('score') || !zhReady() || !enReady()) {
  if (document.readyState !== 'loading') return mgLoadFailed();
  window.shiftPending=true;
  if (!window.MGI18N) document.write('<script src="../../i18n.js"><\/script>');
  if (!window.MGI18N?.has('score')) document.write('<script src="../../lang/score/zh-Hant.js"><\/script>');
  if (!window.MGI18N?.has('ice-cream-stacker') || MGI18N.boardLabels !== 'ice-cream-stacker' || !zhReady()) document.write('<script src="lang/zh-Hant.js?v=20261228y"><\/script>');
  if(!enReady())document.write('<script src="lang/en.js?v=20261228y"><\/script>');
  document.addEventListener('DOMContentLoaded', startIceCreamStacker, { once: true });
  return;
}
window.shiftPending=false;window.drinkShifts=true;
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

// ---------- 半糖去冰 資料：料、菜單、怪單、關卡、台詞。改字改數字就好 ----------
const ITEM = {
  sugar: { n: msg('item.sugar.n'), r: 7, c: '#ffb520', no: msg('item.sugar.no') }, ice: { n: msg('item.ice.n'), r: 9.5, c: '#a8e0f5', no: msg('item.ice.no') }, pearl: { n: msg('item.pearl.n'), r: 6.5, c: '#2b1a18', no: msg('item.pearl.no') }, milk: { n: msg('item.milk.n'), r: 7.5, c: '#fffaf0', no: msg('item.milk.no') },
  coco: { n: msg('item.coco.n'), r: 7, c: '#ff9fbd', no: msg('item.coco.no') }, grass: { n: msg('item.grass.n'), r: 7, c: '#3f5f45', no: msg('item.grass.no') }, lemon: { n: msg('item.lemon.n'), r: 8.5, c: '#ffe14d', no: msg('item.lemon.no') },
};
const SW = { 0: msg('sw.0'), 3: msg('sw.3'), 5: msg('sw.5'), 7: msg('sw.7'), 10: msg('sw.10') }, IC = { 0: msg('ic.0'), 2: msg('ic.2'), 4: msg('ic.4'), 6: msg('ic.6') };
const MENU = {
  green: { n: msg('menu.green.n'), need: {}, p: 30, tea: '#d3bd4e' }, black: { n: msg('menu.black.n'), need: {}, p: 25, tea: '#b9602b' }, oolong: { n: msg('menu.oolong.n'), need: {}, p: 35, tea: '#d89a3a' },
  milk: { n: msg('menu.milk.n'), need: { milk: 2 }, p: 45, tea: '#b9602b' }, boba: { n: msg('menu.boba.n'), need: { pearl: 3, milk: 2 }, p: 55, tea: '#b9602b' }, bobag: { n: msg('menu.bobag.n'), need: { pearl: 3 }, p: 45, tea: '#d3bd4e' },
  coco: { n: msg('menu.coco.n'), need: { coco: 3 }, p: 45, tea: '#d3bd4e' }, cocom: { n: msg('menu.cocom.n'), need: { coco: 3, milk: 2 }, p: 55, tea: '#b9602b' }, grass: { n: msg('menu.grass.n'), need: { grass: 3, milk: 2 }, p: 60, tea: '#b9602b' }, grassb: { n: msg('menu.grassb.n'), need: { grass: 3 }, p: 45, tea: '#b9602b' }, lemon: { n: msg('menu.lemon.n'), need: { lemon: 2 }, p: 50, tea: '#c8702f' }, lemong: { n: msg('menu.lemong.n'), need: { lemon: 2 }, p: 50, tea: '#d3bd4e' }, all: { n: msg('menu.all.n'), need: { pearl: 2, coco: 2, milk: 2 }, p: 65, tea: '#b9602b' },
};
// ---------- 怪單：每種第一次做到「剛剛好」就在集點卡蓋一個章 ----------
// say 點餐台詞；b 品項；s 糖 i 冰；sl il 標籤上的字；ok 做對時說的；tol 容忍幾顆；lv 第幾關開始出現
const ODD = [
  { id: 'nomilk', lv: 0, who: 'office', n: msg('odd.n'), say: msg('odd.say'), b: 'boba', need: {}, strike: 1, ok: msg('odd.ok') },
  { id: 'colder', lv: 0, who: 'ama', n: msg('odd.n.2'), say: msg('odd.say.2'), i: 1, il: msg('odd.il'), ok: msg('odd.ok.2') },
  { id: 'sweet', lv: 0, who: 'mom', n: msg('odd.n.3'), say: msg('odd.say.3'), s: 1, sl: msg('odd.sl'), ok: msg('odd.ok.3') },
  { id: 'diet', lv: 0, who: 'dad', n: msg('odd.n.4'), say: msg('odd.say.4'), s: 10, i: 6, ok: msg('odd.ok.4') },
  { id: 'same', lv: 0, who: '', n: msg('odd.n.5'), say: msg('odd.say.5'), same: 1, ok: msg('odd.ok.5') },
  { id: 'any', lv: 0, who: 'agong', n: msg('odd.n.6'), say: msg('odd.say.6'), any: 1, ok: msg('odd.ok.6') },
  { id: 'count', lv: 0, who: 'chief', n: msg('odd.n.7'), say: msg('odd.say.7'), i: 3, il: msg('odd.il.2'), tol: 0, ok: msg('odd.ok.7') },
  { id: 'kid', lv: 0, who: 'mom', n: msg('odd.n.8'), say: msg('odd.say.8'), s: 0, sl: msg('odd.sl.2'), ok: msg('odd.ok.8') },
  { id: 'more', lv: 1, who: 'girl', n: msg('odd.n.9'), say: msg('odd.say.9'), s: 6, sl: msg('odd.sl.3'), ok: msg('odd.ok.9') },
  { id: 'big', lv: 1, who: 'student', n: msg('odd.n.10'), say: msg('odd.say.10'), big: 1, s: 5, i: 2, ok: msg('odd.ok.10') },
  { id: 'friend', lv: 1, who: 'girl', n: msg('odd.n.11'), say: msg('odd.say.11'), chg: 1, ok: msg('odd.ok.11') },
  { id: 'straw', lv: 1, who: 'uncle', n: msg('odd.n.12'), say: msg('odd.say.12'), straw: 1, ok: msg('odd.ok.12') },
  { id: 'carb', lv: 1, who: 'ol', n: msg('odd.n.13'), say: msg('odd.say.13'), b: 'boba', exact: { pearl: 3 }, s: 10, ok: msg('odd.ok.13') },
  { id: 'noshk', lv: 1, who: 'hip', n: msg('odd.n.14'), say: msg('odd.say.14'), noshake: 1, ok: msg('odd.ok.14') },
  { id: 'full', lv: 1, who: 'student', n: msg('odd.n.15'), say: msg('odd.say.15'), b: 'boba', i: 0, need: { pearl: 8, milk: 2 }, il: msg('odd.il.3'), ok: msg('odd.ok.15') },
  { id: 'couple', lv: 1, who: 'hip', n: msg('odd.n.16'), say: msg('odd.say.16'), s: 5, sl: msg('odd.sl.4'), ok: msg('odd.ok.16') },
  { id: 'hot', lv: 1, who: 'agong', n: msg('odd.n.17'), say: msg('odd.say.17'), i: 6, il: msg('odd.il.4'), ok: msg('odd.ok.17') },
  { id: 'copy', lv: 1, who: 'office', n: msg('odd.n.18'), say: msg('odd.say.18'), same: 2, ok: msg('odd.ok.18') },
  { id: 'almost', lv: 2, who: 'auntie', n: msg('odd.n.19'), say: msg('odd.say.19'), s: 9, sl: msg('odd.sl.5'), ok: msg('odd.ok.19') },
  { id: 'notea', lv: 2, who: 'girl', n: msg('odd.n.20'), say: msg('odd.say.20'), b: 'boba', need: { pearl: 7 }, s: 0, i: 0, dry: 1, ok: msg('odd.ok.20') },
  { id: 'iceonly', lv: 2, who: 'uncle', n: msg('odd.n.21'), say: msg('odd.say.21'), b: 'green', s: 0, i: 6, dry: 1, ok: msg('odd.ok.21') },
  { id: 'heart', lv: 2, who: 'ama', n: msg('odd.n.22'), say: msg('odd.say.22'), heart: 1, ok: msg('odd.ok.22') },
  { id: 'side', lv: 2, who: 'chief', n: msg('odd.n.23'), say: msg('odd.say.23'), s: 5, sl: msg('odd.sl.6'), tol: 0, ok: msg('odd.ok.23') },
  { id: 'bossd', lv: 2, who: 'boss', n: msg('odd.n.24'), say: msg('odd.say.24'), b: 'boba', need: { pearl: 6, milk: 2 }, s: 7, free: 1, ok: msg('odd.ok.24') },
];
// ---------- 關卡 ----------
// T 開店秒數；fall 料掉到杯口要幾秒；iv 每顆間隔；pat 客人耐心秒數；gap 客人間隔；slots 同時幾位；grp 團購幾杯；gt 團購一杯幾秒
const LEVELS = [
  { id: 'day', n: msg('levels.n'), sub: msg('levels.sub'), T: 64, types: ['pearl', 'sugar', 'ice', 'milk'], fall: 1.15, iv: 0.36, pat: 16.5, gap: [1.6, 3], slots: 2, grp: 3, gt: 10, odd: .34, c0: 14, c1: 16,
    ev: [[26, 'jam'], [46, 'jam'], [56, 'help']] },
  { id: 'school', n: msg('levels.n.2'), sub: msg('levels.sub.2'), T: 74, types: ['pearl', 'coco', 'sugar', 'ice', 'milk'], fall: 0.94, iv: 0.3, pat: 14.4, gap: [0.9, 2.1], slots: 3, grp: 4, gt: 8.6, odd: .42, c0: 16, c1: 18,
    ev: [[9, 'bell'], [22, 'rider'], [30, 'spray'], [42, 'sway'], [52, 'jam'], [58, 'rider'], [64, 'help']] },
  { id: 'group', n: msg('levels.n.3'), sub: msg('levels.sub.3'), T: 82, types: ['lemon', 'pearl', 'sugar', 'ice', 'milk', 'grass'], fall: 0.88, iv: 0.3, pat: 14, gap: [0.7, 1.8], slots: 3, grp: 6, gt: 7.3, odd: .46, c0: 13, c1: 15,
    ev: [[8, 'rider'], [16, 'help'], [28, 'shuffle'], [38, 'dark'], [50, 'spray'], [54, 'rider'], [62, 'sway'], [72, 'jam']] },
  { id: 'hell', n: msg('levels.n.4'), sub: msg('levels.sub.4'), T: 1e9, types: ['lemon', 'pearl', 'coco', 'sugar', 'ice', 'milk', 'grass'], fall: 0.82, iv: 0.3, pat: 14.2, gap: [0.5, 1.3], slots: 3, grp: 4, gt: 7.4, odd: .5, hell: 1, c0: 10, c1: 22,
    ev: [[8, 'jam'], [16, 'rider'], [22, 'help'], [32, 'dark'], [44, 'shuffle'], [50, 'spray'], [58, 'sway'], [66, 'rider'], [76, 'help']], loop: 80 },
];
// ---------- 台詞 ----------
const SAY = {
  hello: [msg('say.hello'), MGI18N.lang === 'en' ? '{n}, {s}, {i}.' : '{n}，{s}{i}。', msg('say.hello.2'), msg('say.hello.3'), msg('say.hello.4'), msg('say.hello.5'), msg('say.hello.6'), msg('say.hello.7')],
  picky: words('say.picky'),
  ricer: words('say.ricer'),
  wait: words('say.wait'),
  leave: words('say.leave'),
  good: words('say.good'),
  okay: words('say.okay'),
  sugarUp: words('say.sugarUp'),
  sugarDn: words('say.sugarDn'),
  iceUp: words('say.iceUp'),
  iceDn: words('say.iceDn'),
  miss: words('say.miss'),
  extra: words('say.extra'),
  noshk: words('say.noshk'), shook: words('say.shook'), lazy: words('say.lazy'),
  me: words('say.me'),
  over: words('say.over'), wrong: words('say.wrong'), dump: words('say.dump'),
  boss: words('say.boss'),
  help: words('say.help'),
  lead: words('say.lead'),
};
const initials = words('initials');
const MATES = words('mates');
const CHATS = words('chats');
const REVIEWS = words('reviews');
const FIRED = words('fired');
const DONE = words('done');
// 稱號：由上往下，第一個符合的就給
const RANKS = [
  [msg('ranks'), r => r.win && r.stars >= 4 && r.pr >= .95 && r.cups >= 8], [msg('ranks.2'), r => !r.win && r.t < 45], [msg('ranks.3'), r => r.pr >= .85 && r.cups >= 6], [msg('ranks.4'), r => r.odd >= 7 && r.pr > .6], [msg('ranks.5'), r => r.dump >= 9 && r.dump >= r.cups * .6], [msg('ranks.6'), r => r.iUp >= 5 && r.iUp > r.sUp], [msg('ranks.7'), r => r.sUp >= 5], [msg('ranks.8'), r => r.foam >= .93 && r.cups >= 6], [msg('ranks.9'), r => r.fake >= 4], [msg('ranks.10'), r => r.gone >= 4], [msg('ranks.11'), r => r.cups >= 26], [msg('ranks.12'), r => r.maxc >= 7], [msg('ranks.13'), r => r.win && r.stars >= 4], [msg('ranks.14'), r => r.win], [msg('ranks.15'), r => r.pr < .35], [msg('ranks.16'), () => true],
];
const SKINS = [
  { n: msg('skins.n'), d: msg('skins.d'), c: 0, f: { hair: 'cap', capc: '#2f7d4f', top: 'apron', tc: '#3f9a5a', tc2: '#fff3d6' } }, { n: msg('skins.n.2'), d: msg('skins.d.2'), c: 3, f: { hair: 'straw', top: 'tank', tc: '#fbfbf6' } }, { n: msg('skins.n.3'), d: msg('skins.d.3'), c: 7, f: { hair: 'helmet', capc: '#ffd23f', top: 'apron', tc: '#3f9a5a', tc2: '#8fd3f0' } },
  { n: msg('skins.n.4'), d: msg('skins.d.4'), c: 11, f: { hair: 'scarf', capc: '#e85d8a', top: 'floral', tc: '#b04a8a' } }, { n: msg('skins.n.5'), d: msg('skins.d.5'), c: 15, f: { hair: 'side', top: 'suit', tc: '#3a3f5c', tc2: '#c8352a', glasses: 1 } }, { n: msg('skins.n.6'), d: msg('skins.d.6'), c: 20, f: { hair: 'cap', capc: '#1f1a2a', top: 'robe', tc: '#ffb52e', tc2: '#c8352a' } },
];

// ---------- 音效：啵、沙沙、叮咚，全部用算的 ----------
const SFX = {
  sugar(p = 1) { if (A.gap('su', .03)) return; A.tone(620 * p, .09, .2, 'sine', 1240 * p); }, ice(p = 1) { if (A.gap('ic', .03)) return; A.tone(2300 * p, .09, .15, 'triangle', 1900 * p); A.tone(3400 * p, .06, .08, 'sine'); A.hiss(.03, .14, 5200, 'highpass'); }, pearl(p = 1) { if (A.gap('pe', .03)) return; A.tone(300 * p, .07, .28, 'sine', 520 * p); }, milk(p = 1) { if (A.gap('mi', .03)) return; A.hiss(.1, .18, 1100 * p, 'bandpass', 500); A.tone(380 * p, .1, .16, 'sine', 230 * p); }, coco(p = 1) { SFX.pearl(p * 1.5); }, grass(p = 1) { SFX.pearl(p * .8); }, lemon(p = 1) { if (A.gap('le', .03)) return; A.tone(880 * p, .08, .18, 'triangle', 1320 * p); },
  exact() { A.tone(1047, .1, .2, 'triangle'); A.tone(1568, .22, .18, 'triangle', 0, .07); }, over() { A.tone(330, .2, .26, 'sawtooth', 150); A.tone(200, .12, .2, 'square', 120, .05); }, wrong() { A.tone(210, .14, .24, 'square', 150); A.hiss(.09, .2, 700); }, ready() { [784, 988, 1175, 1568].forEach((f, i) => A.tone(f, .16, .16, 'triangle', 0, i * .05)); },
  tink() { if (A.gap('tk', .05)) return; A.tone(2700, .07, .13, 'triangle', 2100); }, splash() { if (A.gap('sp', .07)) return; A.hiss(.06, .07, 900, 'bandpass', 400); },
  seal() { A.hiss(.16, .4, 700, 'lowpass', 250); A.tone(90, .16, .5, 'sine', 60); A.tone(500, .09, .4, 'sine', 1500, .15); A.hiss(.05, .3, 3000, 'highpass', 0, .16); }, shk(p = 1) { if (A.gap('sh', .045)) return; A.hiss(.075, .3 + .1 * p, 2600 + 2600 * p, 'bandpass', 1600, 0, null, .8); A.tone(1800 + Math.random() * 900, .03, .06, 'triangle'); },
  straw() { A.tone(260, .06, .5, 'sine', 1100); A.hiss(.04, .4, 2600, 'bandpass'); A.tone(900, .05, .2, 'sine', 400, .06); }, sip() { for (let i = 0; i < 4; i++) A.hiss(.06, .13, 700 + i * 160, 'bandpass', 0, .1 + i * .06, null, 4); }, slurp() { A.hiss(.35, .2, 500, 'bandpass', 1500, .05, null, 5); },
  cash(p = 1) { A.tone(1180 * p, .07, .12, 'square', 0); A.tone(1570 * p, .14, .12, 'square', 0, .06); A.hiss(.05, .2, 5000, 'highpass', 0, .02); }, star() { A.tone(420, .5, .22, 'triangle', 170); A.tone(300, .4, .15, 'sawtooth', 110, .08); A.hiss(.2, .16, 900); }, starup() { [880, 1109, 1319, 1760].forEach((f, i) => A.tone(f, .2, .14, 'sine', 0, i * .06)); },
  knock() { if (A.gap('kn', .3)) return; for (let i = 0; i < 3; i++) { A.tone(170, .06, .38, 'sine', 90, i * .11); A.hiss(.03, .2, 700, 'lowpass', 0, i * .11); } }, dump() { A.hiss(.38, .32, 1500, 'bandpass', 260); A.tone(420, .3, .14, 'sine', 120); A.tone(200, .1, .16, 'sine', 90, .28); }, throw() { A.hiss(.22, .24, 700, 'bandpass', 3200); A.tone(320, .2, .1, 'sine', 900); },
  jam() { for (let i = 0; i < 6; i++) { A.tone(110 + (i % 2) * 40, .07, .26, 'sawtooth', 0, i * .09); A.hiss(.04, .16, 500, 'bandpass', 0, i * .09); } }, burst() { A.tone(130, .3, .55, 'square', 45); A.hiss(.35, .5, 1500, 'bandpass', 300); for (let i = 0; i < 7; i++) A.tone(700 + Math.random() * 900, .05, .1, 'triangle', 0, .05 + i * .04); }, slap2() { A.hiss(.06, .5, 1500); A.tone(170, .12, .5, 'square', 70); },
  dingdong() { for (const o of [0, .5]) { A.tone(1319, .3, .2, 'sine', 0, o); A.tone(1047, .4, .2, 'sine', 0, o + .16); } }, school() { [659, 523, 587, 392, 392, 587, 659, 523].forEach((f, i) => { A.tone(f, .45, .15, 'sine', 0, i * .2); A.tone(f * 2, .3, .05, 'sine', 0, i * .2); }); }, msg() { if (A.gap('ms', .08)) return; A.tone(1400, .07, .16, 'sine'); A.tone(1870, .1, .16, 'sine', 0, .07); }, off() { A.tone(400, .7, .24, 'sine', 40); A.tone(90, .3, .3, 'square', 45, .05); }, on() { A.tone(180, .1, .2, 'square', 240); A.tone(700, .15, .12, 'sine', 900, .08); },
  yell() { A.talk(4, 520, .15, 'sawtooth', .07); }, ask(p = 1) { if (A.gap('ask', .2)) return; A.talk(5, 250 * p, .11, 'triangle', .08); }, happy(p = 1) { A.talk(4, 330 * p, .13, 'triangle', .09); A.tone(700 * p, .12, .1, 'triangle', 980 * p, .36); }, mad(p = 1) { A.talk(6, 200 * p, .17, 'sawtooth', .075); }, bosst() { if (A.gap('bt', .6)) return; A.talk(5, 130, .11, 'sawtooth', .1); }, stamp() { A.tone(120, .16, .6, 'square', 60); A.hiss(.05, .5, 900, 'lowpass'); A.tone(1200, .2, .12, 'triangle', 1600, .1); }, lead() { [392, 392, 392, 311].forEach((f, i) => A.tone(f, i === 3 ? .6 : .13, .2, 'sawtooth', 0, i * .16)); A.tone(155, .7, .25, 'square', 0, .48); }, ping(p = 1) { A.tone(900 * p, .05, .13, 'square'); },
};
// ---------- 配樂：店裡放一整天、下班還在腦子裡的那種廣告歌（自己編的） ----------
const uke = (f, d, at, M) => { A.tone(f, Math.min(.42, d * 1.1), .24, 'triangle', 0, at, M); A.tone(f * 2, .1, .1, 'square', 0, at, M); A.tone(f * 3, .05, .04, 'sine', 0, at, M); }, whistle = (f, d, at, M) => { A.tone(f * 2, d * .95, .17, 'sine', 0, at, M, .012); A.tone(f, Math.min(.3, d), .13, 'triangle', 0, at, M); A.hiss(.03, .03, f * 2, 'bandpass', 0, at, M); };
const shop = (c, i, at, M, st, bar) => {
  const [r, t, f] = chord(c); if (i === 0 || i === 4) A.tone(i ? f / 2 : r / 2, st * 1.5, .3, 'triangle', 0, at, M); if (i === 3) A.tone(r / 2, st * .8, .2, 'triangle', 0, at, M);
  if (i % 2 === 1 || i === 6) for (const q of [r * 2, t * 2, f * 2]) A.tone(q, st * .6, .05, 'square', 0, at, M); A.hiss(.035, i % 2 ? .1 : .05, 6500, 'highpass', 0, at, M); if (i % 4 === 2) { A.hiss(.07, .2, 1900, 'bandpass', 0, at, M); A.hiss(.05, .12, 2500, 'bandpass', 0, at + .015, M); } if (i === 0) A.tone(110, .1, .34, 'sine', 50, at, M); if (bar % 4 === 3 && i === 7) A.tone(1760, .12, .08, 'sine', 0, at, M);
};
const JINGLE = seq(`G4 G4 . E4 G4 . A4 .  G4 . E4 . C4 . . -  A4 A4 . F4 A4 . C5 .  B4 . G4 . D4 . . -  E5 . D5 C5 . D5 . C5  A4 . C5 . A4 G4 . .  F4 . A4 . G4 . B4 .  C5 . C5 C5 . . - -
 E5 . E5 . G5 . E5 .  D5 . D5 . F5 . D5 .  C5 D5 C5 B4 C5 . A4 .  G4 . . . B4 . D5 .  E5 . D5 C5 . D5 . C5  A4 . C5 . F5 . E5 .  D5 . C5 . B4 . D5 .  C5 G4 C5 . E5 . - -`);
const JCH = ['C', 'C', 'F', 'G', 'C', 'Am', 'F', 'C', 'C', 'G', 'Am', 'G', 'C', 'F', 'G', 'C'];
const RUSH = seq(`A4 A4 . E4 A4 . C5 .  B4 . G4 . E4 . . -  A4 A4 . C5 E5 . D5 .  C5 . B4 . E4 . . -  F5 . E5 D5 . E5 . D5  C5 . D5 . C5 A4 . .  D5 . C5 . B4 . G#4 .  A4 . A4 A4 . . - -`), RCH = ['Am', 'G', 'Am', 'E', 'Dm', 'F', 'E', 'Am'];
const SONGS = { title: { bpm: 118, lead: JINGLE, chords: JCH, inst: whistle, back: shop, swing: .14 }, play: { bpm: 130, lead: JINGLE, chords: JCH, inst: uke, back: shop }, group: { bpm: 156, lead: RUSH, chords: RCH, inst: (f, d, at, M) => { uke(f, d, at, M); A.tone(f, d * .8, .06, 'sawtooth', 0, at, M); }, back: shop }, hell: { bpm: 150, lead: RUSH.concat(JINGLE), chords: RCH.concat(JCH), inst: (f, d, at, M) => { uke(f, d, at, M); A.tone(f * 1.004, d * .8, .06, 'square', 0, at, M); }, back: shop } };

// ---------- 圖：料、杯子、機器、街景、店裡，全部用程式畫 ----------
const hs = n => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); }, sh = (g, x, y, w, h = w * .3, a = .25) => { el(x, y, w, h, 0, g); g.fillStyle = `rgba(20,20,10,${a})`; g.fill(); };
// 落下來的料。r 是半徑
function itemArt(g, k, r) {
  const L = Math.max(1.3, r * .24), I = (f, w = L) => ink(f, w, INK, g);
  if (k === 'pearl') { el(0, 0, r, r, 0, g); I('#2f1c18'); el(-r * .3, -r * .35, r * .36, r * .24, -.5, g); g.fillStyle = '#b98a78'; g.fill(); el(r * .3, r * .4, r * .28, r * .14, -.5, g); g.fillStyle = 'rgba(190,120,90,.45)'; g.fill(); }
  else if (k === 'sugar') { g.beginPath(); g.moveTo(0, -r * 1.45); g.bezierCurveTo(r * .5, -r * .7, r * 1.05, -r * .1, r, r * .35); g.bezierCurveTo(r * .9, r * 1.3, -r * .9, r * 1.3, -r, r * .35); g.bezierCurveTo(-r * 1.05, -r * .1, -r * .5, -r * .7, 0, -r * 1.45); g.closePath(); I('#ffb41f'); el(-r * .35, r * .25, r * .24, r * .42, .3, g); g.fillStyle = '#fff3b8'; g.fill(); g.beginPath(); g.arc(0, r * .2, r * .68, .2, 1.3); g.strokeStyle = '#e07b10'; g.lineWidth = L * .8; g.stroke(); }
  else if (k === 'ice') { rr(-r, -r, r * 2, r * 2, r * .42, g); I('#a9e1f7'); poly([[-r * .7, -r * .62], [r * .45, -r * .7], [r * .3, -r * .1], [-r * .55, 0]], g); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); line([[r * .62, -r * .5], [r * .66, r * .55]], L * .8, '#5cb3d8', g); line([[-r * .5, r * .62], [r * .4, r * .66]], L * .8, '#5cb3d8', g); }
  else if (k === 'milk') { g.beginPath(); g.moveTo(0, -r * 1.35); g.bezierCurveTo(r * .5, -r * .6, r, 0, r * .95, r * .4); g.bezierCurveTo(r * .8, r * 1.25, -r * .8, r * 1.25, -r * .95, r * .4); g.bezierCurveTo(-r, 0, -r * .5, -r * .6, 0, -r * 1.35); g.closePath(); I('#fffdf6'); g.beginPath(); g.arc(0, r * .25, r * .6, .1, 1.4); g.strokeStyle = '#c9d4e4'; g.lineWidth = L; g.stroke(); T(msg('itemArt'), 0, r * .3, r * .95, { fill: '#7a93b8' }, g); }
  else if (k === 'coco') { g.save(); g.rotate(.4); rr(-r * 1.15, -r * .62, r * 2.3, r * 1.24, r * .3, g); I('#ff9fbd'); rr(-r * .85, -r * .38, r * 1.1, r * .32, r * .15, g); g.fillStyle = '#ffe3ec'; g.fill(); g.restore(); }
  else if (k === 'grass') { rr(-r * .9, -r * .9, r * 1.8, r * 1.8, r * .2, g); I('#46704e'); poly([[-r * .6, -r * .6], [r * .5, -r * .65], [r * .2, -r * .25], [-r * .55, -r * .1]], g); g.fillStyle = '#a5cf9c'; g.fill(); }
  else { el(0, 0, r * 1.05, r * 1.05, 0, g); I('#ffd92e'); el(0, 0, r * .8, r * .8, 0, g); g.fillStyle = '#fffbe0'; g.fill(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.beginPath(); g.moveTo(Math.cos(a) * r * .14, Math.sin(a) * r * .14); g.arc(0, 0, r * .7, a + .14, a + TAU / 6 - .14); g.closePath(); g.fillStyle = '#ffe14d'; g.fill(); } }
}
const itImg = k => bake('it' + k, 34, 34, g => itemArt(g, k, ITEM[k].r), 4), icon = (k, x, y, s = 1, a = 0) => stamp(itImg(k), x, y, a, s);
// 顏色混合：茶加奶
const mix = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A1 = p(a), B1 = p(b); return '#' + A1.map((v, i) => Math.round(lerp(v, B1[i], t)).toString(16).padStart(2, '0')).join(''); };
// 杯子：底部中心是原點，高 80。c 是杯子的狀態
function cupArt(g, c, o = {}) {
  const q = c.big ? 1.3 : 1, b = 22 * q, t = 30 * q, H = 80, lw = o.lw || 2.8, tl = c.tilt || 0, foam = c.foam || 0, body = () => { g.beginPath(); g.moveTo(-t, -H); g.lineTo(-b, -5); g.quadraticCurveTo(-b + 1, 0, -b + 6, 0); g.lineTo(b - 6, 0); g.quadraticCurveTo(b - 1, 0, b, -5); g.lineTo(t, -H); g.closePath(); };
  body(); g.fillStyle = 'rgba(255,255,255,.62)'; g.fill(); g.save(); body(); g.clip();
  const lv = teaLv(c), col = c.milk ? mix(c.tea, '#f3dcb8', Math.min(.8, .3 + c.milk * .2)) : c.tea, s = -tl * 26 + Math.sin(clock * 9) * (c.wob || 0) * 3; if (!c.dry || c.milk) { const y = -(c.dry ? 8 : lv); g.beginPath(); g.moveTo(-t - 4, y - s); g.quadraticCurveTo(0, y + Math.sin(clock * 7) * 1.6, t + 4, y + s); g.lineTo(t + 4, 6); g.lineTo(-t - 4, 6); g.closePath(); g.fillStyle = col; g.fill(); g.beginPath(); g.moveTo(-t - 4, y - s); g.quadraticCurveTo(0, y + Math.sin(clock * 7) * 1.6, t + 4, y + s); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(80,30,0,.12)'; g.fillRect(-t, -14, t * 2, 14); }
  for (const p of c.P) { g.save(); g.translate(p.x, -p.y); if (p.k === 'ice' || p.k === 'lemon') g.rotate(p.x * .05 + p.r); const m = p.r / ITEM[p.k].r; if (o.vec) { g.scale(m, m); itemArt(g, p.k, ITEM[p.k].r); } else { const im = itImg(p.k); g.drawImage(im.c, -17 * m, -17 * m, 34 * m, 34 * m); } g.restore(); }
  if (foam > .02) { const y = -Math.min(H - 6, lv + 14), n = 8; g.fillStyle = 'rgba(255,248,230,.94)'; g.beginPath(); g.moveTo(-t, y); for (let i = 0; i <= n; i++) g.arc(-t + (i + .5) * t * 2 / n, y - foam * 5 + Math.sin(i * 2 + clock * 6) * 1.4, t / n * 1.4, Math.PI, 0); g.lineTo(t, y + foam * 15); g.lineTo(-t, y + foam * 15); g.closePath(); g.fill(); g.strokeStyle = 'rgba(190,150,100,.6)'; g.lineWidth = 1; for (let i = 0; i < 9 * foam; i++) { el(-t * .8 + hs(i) * t * 1.6, y + hs(i + 9) * foam * 14, 2.4, 2.4, 0, g); g.stroke(); } }
  poly([[-t * .78, -H], [-t * .5, -H], [-b * .6, 0], [-b * .82, 0]], g); g.fillStyle = 'rgba(255,255,255,.34)'; g.fill(); g.restore();
  if (!o.noprint) { g.globalAlpha = .9; el(3, -30, 12, 12, 0, g); ink('#2f7d4f', 0, INK, g); el(3, -30, 9.6, 9.6, 0, g); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke(); T(msg('cupArt'), 3, -29.4, 11.5, { fill: '#fff' }, g); g.globalAlpha = 1; }
  body(); ink(null, lw, INK, g); if (c.sealed) { rr(-t - 3, -H - 4, t * 2 + 6, 7, 3, g); ink('#ffd23f', lw, INK, g); g.fillStyle = '#ff7a2f'; for (let i = -2; i < 3; i++) { g.fillRect(i * t * .42 - 3, -H - 2.4, 6, 4); } } else { el(0, -H, t + 1, 4.6, 0, g); ink('rgba(255,255,255,.4)', lw, INK, g); }
  if (o.straw) { line([[4, -H], [10, -H - 26 * o.straw]], 8, INK, g); line([[4, -H], [10, -H - 26 * o.straw]], 4.8, '#ff5f8f', g); }
}
const miniCup = (g, col, lv = 1, straw = 1) => { if (straw) { line([[1, -14], [4, -27]], 4, INK, g); line([[1, -14], [4, -27]], 2.2, '#ff5f8f', g); } poly([[-8, -16], [8, -16], [6, 6], [-6, 6]], g); ink('#f4fbf4', 0, INK, g); g.save(); poly([[-8, -16], [8, -16], [6, 6], [-6, 6]], g); g.clip(); g.fillStyle = col; g.fillRect(-9, 6 - 19 * lv, 18, 20); for (let i = 0; i < 4; i++) { el(-4 + i * 2.7, 4 - (i % 2) * 2, 1.7, 1.7, 0, g); g.fillStyle = '#2f1c18'; g.fill(); } g.restore(); poly([[-8, -16], [8, -16], [6, 6], [-6, 6]], g); ink(null, 1.8, INK, g); rr(-9.5, -18, 19, 3.6, 1.4, g); ink('#ffd23f', 1.6, INK, g); };

// ---------- 對街 ----------
function scooter(g, x, y, c, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); for (const q of [-15, 16]) { el(q, 0, 7.4, 7.4, 0, g); ink('#33302f', 2, INK, g); el(q, 0, 3, 3, 0, g); ink('#cfd6da', 1, INK, g); } g.beginPath(); g.moveTo(-22, -9); g.quadraticCurveTo(-20, -20, -8, -19); g.lineTo(2, -18); g.quadraticCurveTo(3, -8, 8, -8); g.lineTo(12, -26); g.lineTo(18, -26); g.quadraticCurveTo(16, -10, 21, -5); g.quadraticCurveTo(12, -8, 8, -2); g.lineTo(-8, -2); g.quadraticCurveTo(-14, -9, -22, -9); g.closePath(); ink(c, 2.2, INK, g); rr(-20, -24, 22, 6, 3, g); ink('#3a2a28', 2, INK, g); line([[13, -27], [9, -32]], 2.6, INK, g); el(14, -34, 4, 5, 0, g); ink('#cfe9f5', 1.6, INK, g); el(18, -22, 3, 3, 0, g); ink('#fff3b8', 1.4, INK, g); g.restore(); }
function house(g, x, y, w, h, n, sign, sc, lit, shortSign = sign) {
  const wall = ['#e8d9bd', '#d9c7b2', '#cfd8d2', '#e3cfc4', '#d4d2bf'][n % 5]; g.fillStyle = wall; g.fillRect(x, y - h, w, h); g.strokeStyle = 'rgba(42,23,18,.65)'; g.lineWidth = 2; g.strokeRect(x, y - h, w, h); g.fillStyle = 'rgba(120,90,70,.14)'; for (let i = 0; i < h; i += 6) g.fillRect(x, y - h + i, w, 1.4);
  for (let r = 0; r < Math.floor((h - 52) / 30); r++) for (let i = 0; i < 2; i++) { const wx = x + w * (.14 + i * .44), wy = y - h + 8 + r * 30, ww = w * .32, l = hs(n * 7 + r * 3 + i) < lit; g.fillStyle = l ? '#ffe08a' : '#7d9aa5'; g.fillRect(wx, wy, ww, 18); g.strokeStyle = '#6b5a50'; g.lineWidth = 1.6; g.strokeRect(wx, wy, ww, 18); g.lineWidth = .9; for (let q = 1; q < 5; q++) { g.beginPath(); g.moveTo(wx + ww * q / 5, wy); g.lineTo(wx + ww * q / 5, wy + 20); g.stroke(); } g.strokeRect(wx - 1.5, wy + 11, ww + 3, 9); if (hs(n + r * 5 + i * 3) > .55) { rr(wx + ww * .2, wy + 13, 14, 9, 1.5, g); ink('#e8ecea', 1.2, '#4a3a34', g); el(wx + ww * .2 + 5, wy + 17.5, 2.6, 2.6, 0, g); g.strokeStyle = '#4a3a34'; g.lineWidth = .8; g.stroke(); } }
  rr(x + 3, y - 46, w - 6, 15, 2, g); ink(sc, 2, INK, g); T(sign, x + w / 2, y - 38.2, 10.5, { fill: '#fff', max: w - 12 }, g); g.fillStyle = lit > .5 ? '#fff0b8' : '#5d5348'; g.fillRect(x + 5, y - 30, w - 10, 30); g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 4; i++) g.fillRect(x + 8 + i * (w - 16) / 4, y - 30, 1.4, 30); g.fillStyle = '#b9ab98'; g.fillRect(x - 3, y - 31, 7, 31); g.strokeStyle = 'rgba(42,23,18,.5)'; g.lineWidth = 1.4; g.strokeRect(x - 3, y - 31, 7, 31);
  if (n % 3 === 1) { rr(x + w * .55, y - h - 17, 20, 17, 3, g); ink('#c9d2d6', 1.8, INK, g); line([[x + w * .55 + 3, y - h - 11], [x + w * .55 + 17, y - h - 11]], 1, '#6b7a80', g); } if (n % 3 === 0) { rr(x + w - 7, y - h + 6, 12, 40, 2, g); ink(sc, 1.6, INK, g); [...(MGI18N.lang === 'en' ? shortSign.slice(0, 3) : shortSign)].forEach((c, i) => T(c, x + w - 1, y - h + 14 + i * 12, 8.5, { fill: '#fff' }, g)); }
}
const SKY = { day: ['#bfe6ee', '#e9f5df'], school: ['#ffd9a0', '#ffeecb'], group: ['#bcd3ea', '#e8eef5'], hell: ['#3a3158', '#7a4a78'] };
const SIGNS = [[msg('signs'), '#c8352a'], [msg('signs.2'), '#e08a1e'], [msg('signs.3'), '#2f73d9', msg('signs.vertical')], [msg('signs.4'), '#7a5ad0', msg('signs.vertical.2')], [msg('signs.5'), '#1f7a6a'], [msg('signs.6'), '#d9483a'], [msg('signs.7'), '#c94a86'], [msg('signs.8'), '#3a8a4a'], [msg('signs.9'), '#4a90b8'], [msg('signs.10'), '#b5481f']];
function streetBg(id, W, H) {
  return bake(`st${id}${W | 0}x${H | 0}`, W, H, g => {
    g.translate(-W / 2, -H / 2); const s = SKY[id], gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, s[0]); gr.addColorStop(1, s[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H); const gy = H - 22, lit = id === 'hell' ? .75 : id === 'school' ? .3 : .06;
    if (id === 'group') for (let x = -10, i = 0; x < W; i++) { const w = 46 + hs(i + 3) * 40, h = 96 + hs(i) * 60; g.fillStyle = ['#9fb6c9', '#8fa7bd', '#b2c4d2'][i % 3]; g.fillRect(x, gy - h, w, h); g.fillStyle = 'rgba(255,255,255,.5)'; for (let r = 0; r < h / 11 - 1; r++) for (let c = 0; c < w / 11 - 1; c++) if (hs(i * 31 + r * 7 + c) > .3) g.fillRect(x + 5 + c * 11, gy - h + 6 + r * 11, 7, 6); x += w + 3; }
    let i = id === 'school' ? 4 : 0; for (let x = -14 + (W > 500 ? 0 : 0); x < W; i++) { const w = 66 + hs(i * 3 + 1) * 26, [n, c, short] = SIGNS[i % SIGNS.length]; if (id === 'school' && Math.abs(x - W * .42) < 70) { schoolGate(g, x, gy, 150); x += 152; continue; } house(g, x, gy, w, (id === 'group' ? 62 : 96) + hs(i * 5) * 34, i, n, c, lit, short); x += w; }
    g.fillStyle = id === 'hell' ? '#4b4358' : '#b9b2a4'; g.fillRect(0, gy, W, 30); g.fillStyle = id === 'hell' ? '#6b5f78' : '#d6cfc0'; g.fillRect(0, gy, W, 4); g.fillStyle = id === 'hell' ? '#ffd23f' : '#fff'; for (let x = 10; x < W; x += 60) g.fillRect(x, gy + 12, 30, 3); for (let x = 22, k = 0; x < W; x += 38 + hs(k) * 46, k++) scooter(g, x, gy + 2, ['#e3362b', '#3aa6a0', '#f7f7f2', '#ffd23f', '#5b4a72', '#2f73d9'][k % 6], .78);
    g.strokeStyle = 'rgba(42,23,18,.55)'; g.lineWidth = 1.3; for (const y of [46, 54]) { g.beginPath(); for (let x = -20; x < W + 80; x += 90) { g.moveTo(x, y); g.quadraticCurveTo(x + 45, y + 12, x + 90, y); } g.stroke(); } if (id === 'hell') for (let y = 0; y < 2; y++) for (let x = -10 + y * 20; x < W; x += 42) { line([[x, 48], [x, 56 + y * 10]], 1.4, INK, g); el(x, 66 + y * 10, 8, 9.5, 0, g); ink(y ? '#ffd23f' : '#ff4f3a', 1.8, INK, g); T(msg('streetBg'), x, 66 + y * 10, 8, { fill: y ? '#c8352a' : '#fff' }, g); }
    g.fillStyle = id === 'hell' ? 'rgba(60,40,80,.18)' : 'rgba(255,252,238,.3)'; g.fillRect(0, 0, W, H);
  }, 2);
}
// 標題用：一整排店面和機車，天空透明
const rowBg = W => bake('row' + (W | 0), W, 190, g => { g.translate(-W / 2, -95); for (let x = -20, i = 0; x < W; i++) { const w = 74 + hs(i * 3 + 1) * 30, [n, c, short] = SIGNS[(i + 1) % SIGNS.length]; house(g, x, 172, w, 104 + hs(i * 5) * 46, i, n, c, .1, short); x += w; } g.fillStyle = 'rgba(110,200,140,.2)'; g.globalCompositeOperation = 'source-atop'; g.fillRect(0, 0, W, 190); g.globalCompositeOperation = 'source-over'; for (let x = 18, k = 0; x < W; x += 40 + hs(k) * 40, k++) scooter(g, x, 176, ['#e3362b', '#3aa6a0', '#f7f7f2', '#ffd23f', '#5b4a72', '#2f73d9'][k % 6], .95); }, 2);
function schoolGate(g, x, y, w) { g.fillStyle = '#e9b48a'; g.fillRect(x, y - 92, w, 92); g.strokeStyle = 'rgba(42,23,18,.6)'; g.lineWidth = 2; g.strokeRect(x, y - 92, w, 92); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { g.fillStyle = '#88b3c4'; g.fillRect(x + 8 + i * (w - 12) / 6, y - 86 + r * 22, 16, 13); g.strokeRect(x + 8 + i * (w - 12) / 6, y - 86 + r * 22, 16, 13); } for (const q of [14, w - 26]) { g.fillStyle = '#b5533a'; g.fillRect(x + q, y - 40, 13, 40); g.strokeRect(x + q, y - 40, 13, 40); } rr(x + 24, y - 44, w - 48, 15, 2, g); ink('#1f7a4a', 2, INK, g); T(msg('schoolGate'), x + w / 2, y - 36.2, 11, { fill: '#fff' }, g); g.strokeStyle = '#6b6058'; g.lineWidth = 1.6; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(x + 32 + i * (w - 64) / 8, y); g.lineTo(x + 32 + i * (w - 64) / 8, y - 26); g.stroke(); } }
// ---------- 店裡：櫃台、機器、磁磚牆、工作台 ----------
function note(g, x, y, s, c, a = 0, w = 0, sz = 10) { g.save(); g.translate(x, y); g.rotate(a); const L = s.split('|'); g.font = `900 ${sz}px ${FONT}`; w = w || Math.max(...L.map(l => g.measureText(l).width)) + 12; const h = L.length * sz * 1.3 + 8; rr(-w / 2, -h / 2, w, h, 2, g); ink(c, 1.6, 'rgba(42,23,18,.8)', g); L.forEach((l, i) => T(l, 0, (i - (L.length - 1) / 2) * sz * 1.3 + .5, sz, { fill: '#4a2a1c' }, g)); g.fillStyle = 'rgba(255,240,170,.85)'; g.fillRect(-9, -h / 2 - 3, 18, 6); g.restore(); }
function shopBg(id) {
  const W = Math.ceil(fullWidth), H = Math.ceil(fullHeight), ox = CX - 195 + bleedX; return bake(`sh${id}${W}x${H}`, W, H, g => {
    g.translate(-W / 2, -H / 2); const top = Y.ctr + 62, hell = id === 'hell', c1 = { day: '#a5cfae', school: '#e6c48e', group: '#a9c4d2', hell: '#c98a7e' }[id], c2 = { day: '#8fbd9b', school: '#d6b076', group: '#94b2c4', hell: '#b67468' }[id];
    g.fillStyle = c1; g.fillRect(0, Y.ctr, W, H); for (let y = top, r = 0; y < H; y += 26, r++) for (let x = ((ox % 26) + 26) % 26 - 26, k = 0; x < W; x += 26, k++) { if (hs(r * 13 + k * 7) > .86) { g.fillStyle = c2; g.fillRect(x, y, 26, 26); } } g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 1.6; for (let x = ((ox % 26) + 26) % 26; x < W; x += 26) { g.beginPath(); g.moveTo(x, top); g.lineTo(x, H); g.stroke(); } for (let y = top; y < H; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const sg = g.createLinearGradient(0, Y.noz - 14, 0, Y.noz + 60); sg.addColorStop(0, 'rgba(40,40,20,.34)'); sg.addColorStop(1, 'rgba(40,40,20,0)'); g.fillStyle = sg; g.fillRect(0, Y.noz - 14, W, 74);
    // 牆上的東西：畫淡一點，不搶料的戲
    g.globalAlpha = .6; const m = (Y.noz + Y.rim) / 2 + 30; note(g, ox + 62, m - 6, msg('shopBg'), '#fff7cf', -.05); note(g, ox + 326, m - 20, msg('shopBg.2'), '#ffe0dc', .06); g.save(); g.translate(ox + 196, m + 6); rr(-21, -27, 42, 54, 2, g); ink('#fff', 1.8, INK, g); g.fillStyle = '#d9483a'; g.fillRect(-21, -27, 42, 13); T(msg('shopBg.3'), 0, -20, 9, { fill: '#fff' }, g); T(hell ? msg('shopBg.4') : msg('calendar.day'), 0, 3, 25, { fill: hell ? '#d9483a' : '#3a5a48' }, g); T(msg('shopBg.5'), 0, 21, 8.5, { fill: '#4a2a1c' }, g); g.restore(); if (Y.rim - Y.noz > 270) { note(g, ox + 128, m - 86, msg('shopBg.6'), '#e2f3fb', .04); note(g, ox + 268, m + 78, msg('shopBg.7'), '#fff7cf', -.04); } g.globalAlpha = 1;
    if (W > 520) sides(g, W, H, ox, id);
    // 櫃台
    g.fillStyle = hell ? '#8a2f2a' : '#2f6b4a'; g.fillRect(0, Y.ctr, W, 64); g.fillStyle = 'rgba(255,255,255,.07)'; for (let x = 0; x < W; x += 24) g.fillRect(x, Y.ctr, 12, 64); rr(-6, Y.ctr - 5, W + 12, 10, 3, g); ink('#e9c48a', 2.6, INK, g); g.fillStyle = 'rgba(140,80,30,.35)'; for (let x = 6; x < W; x += 46) g.fillRect(x, Y.ctr - 1, 28, 1.4);
    // 機器
    const x0 = ox - 4, w = 398, y0 = top, h = Y.noz - 14 - top; if (W > 420) { for (const s of [0, 1]) { const px = s ? x0 + w - 6 : x0 + 6; g.save(); g.translate(px, y0 + 16); g.scale(s ? 1 : -1, 1); line([[0, 0], [30, 0], [30, -30]], 15, INK, g); line([[0, 0], [30, 0], [30, -30]], 10, '#aeb9bd', g); g.restore(); } } rr(x0, y0, w, h, 7, g); const mg = g.createLinearGradient(0, y0, 0, y0 + h); mg.addColorStop(0, '#f2f5f3'); mg.addColorStop(.5, '#cdd6d6'); mg.addColorStop(1, '#94a3a6'); ink(mg, 3, INK, g); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x0 + 6, y0 + 3.4, w - 12, 2); for (const [q, r] of [[8, 8], [w - 8, 8], [8, h - 7], [w - 8, h - 7]]) { el(x0 + q, y0 + r, 2.1, 2.1, 0, g); ink('#7c898c', 1, INK, g); } for (const [q, a] of [[122, .5], [300, -.6]]) { g.save(); g.translate(x0 + q, y0 + 3); g.rotate(a); g.fillStyle = 'rgba(214,190,140,.9)'; g.fillRect(-16, -4, 32, 8); g.restore(); }
    // 工作台
    rr(-8, Y.desk, W + 16, 14, 3, g); ink('#e9efee', 3, INK, g); g.fillStyle = '#9fb0b2'; g.fillRect(-8, Y.desk + 14, W + 16, H); g.fillStyle = '#b9c7c8'; g.fillRect(-8, Y.desk + 14, W + 16, 5); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(-8, Y.desk + 3, W + 16, 2);
  }, 2);
}
// 桌機寬畫面的兩側
function sides(g, W, H, ox, id) {
  const R = ox + 390, d = Y.desk; for (const [x, w] of [[ox - 168, 150], [ox - 340, 150], [R + 186, 150], [R + 360, 150]]) { if (x < -140 || x > W) continue; for (const y of [Y.noz + 40, Y.noz + 112]) { rr(x, y, w, 8, 2, g); ink('#c98a4a', 2.4, INK, g); } for (let i = 0; i < 5; i++) { const n = 3 + (hs(x + i) * 4 | 0); for (let q = 0; q < n; q++) { poly([[x + 14 + i * 27, Y.noz + 38 - q * 5 - 20], [x + 34 + i * 27, Y.noz + 38 - q * 5 - 20], [x + 31 + i * 27, Y.noz + 38 - q * 5], [x + 17 + i * 27, Y.noz + 38 - q * 5]], g); ink(q % 2 ? '#fff' : '#eaf6ec', 1.4, INK, g); } } const K = ['sugar', 'pearl', 'coco', 'grass', 'lemon']; K.forEach((k, i) => { const jx = x + 20 + i * 27, jy = Y.noz + 110; rr(jx - 11, jy - 32, 22, 32, 4, g); ink('rgba(240,250,250,.9)', 1.8, INK, g); g.save(); rr(jx - 9, jy - 24, 18, 22, 3, g); g.clip(); for (let q = 0; q < 14; q++) { g.save(); g.translate(jx - 8 + hs(q + i) * 16, jy - 3 - (q / 14) * 20); itemArt(g, k, 4); g.restore(); } g.restore(); rr(jx - 9, jy - 36, 18, 6, 2, g); ink('#d9483a', 1.6, INK, g); }); }
  const fx = ox - 172; if (fx > -60) { rr(fx, d - 170, 122, 172, 8, g); ink('#e6ebe8', 3, INK, g); rr(fx + 9, d - 158, 104, 96, 4, g); ink('#bfe3ee', 2.4, INK, g); for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const bx = fx + 16 + i * 19, by = d - 112 + r * 46; poly([[bx, by - 24], [bx + 7, by - 31], [bx + 14, by - 24], [bx + 14, by], [bx, by]], g); ink('#fff', 1.6, INK, g); T(msg('sides'), bx + 7, by - 11, 8, { fill: '#4a7ac0' }, g); } rr(fx + 9, d - 54, 104, 48, 4, g); ink('#d3dad6', 2.4, INK, g); note(g, fx + 60, d - 30, msg('sides.2'), '#fff7cf', -.05); }
  if (ox > 330) { const px = ox - 330; g.save(); g.translate(px + 62, d - 86); rr(-52, -66, 104, 132, 5, g); ink('#fffdf0', 3, INK, g); T(msg('sides.3'), 0, -50, 14, { fill: '#c8352a' }, g); words('sides.4').forEach(([a, b], i) => { T(a, -31, -28 + i * 21, 12, { fill: '#2f7d4f' }, g); T(b, 16, -28 + i * 21, 10, { fill: '#4a2a1c', w: 700 }, g); }); g.restore(); }
}
// 雨棚：畫在最上面，紀錄列就擺在上面
const awning = id => bake(`aw${id}${VW | 0}`, Math.ceil(VW), 64, g => { const W = Math.ceil(VW), c = { day: ['#3f9a5a', '#fff3d6'], school: ['#f08a24', '#fff3d6'], group: ['#3a78b8', '#fff3d6'], hell: ['#d93a2f', '#ffd23f'] }[id]; g.translate(-W / 2, -32); const n = Math.ceil(W / 30); for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(i * 30, -2); g.lineTo(i * 30, 44); g.arc(i * 30 + 15, 44, 15, Math.PI, 0, true); g.lineTo(i * 30 + 30, -2); g.closePath(); ink(c[i % 2], 2.4, INK, g); } g.fillStyle = 'rgba(30,20,0,.13)'; g.fillRect(0, 36, W, 9); }, 2);
// 一個漏料口
function hopper(z, i, w, o, t) {
  const y = Y.ctr + 67, h = Y.noz - 14 - y - 5, jam = z.st === 'jam', bst = z.st === 'burst', jx = jam ? Math.sin(t * 60) * 2.6 : bst ? rnd(-3, 3) : G && G.sway > 0 ? Math.sin(t * 24 + i) * .8 : 0, x = z.x + jx, W1 = Math.min(44, w), c = ITEM[z.k].c, want = o ? wants(z.k, o) : 0, tot = o ? (o.any ? 1 : wantTotal(z.k, o)) : 0, dark = z.k === 'pearl' || z.k === 'grass';
  rr(x - W1 / 2, y, W1, h, 6); ink('#f7fbf8', 2.4); ctx.save(); rr(x - W1 / 2 + 2, y + 2, W1 - 4, h - 4, 4); ctx.clip(); ctx.fillStyle = c; ctx.fillRect(x - 30, y + h * .36 + Math.sin(t * 5 + i) * 1.4 * (z.on ? 1 : .2), 60, h); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - W1 / 2 + 4, y, 4, h); ctx.restore(); icon(z.k, x, y + h * .3, W1 > 40 ? .92 : .8); T(ITEM[z.k].n, x, y + h - 9, W1 > 40 ? 14 : 12.5, { fill: dark ? '#fff' : INK, st: dark ? INK : '#fff', lw: 3, max: W1 - 4 });
  // 燈號：綠＝還要，紅＝不要，黃＝夠了
  const lc = jam || bst ? (Math.sin(t * 26) > 0 ? '#ff3b2f' : '#5a1a14') : !o ? '#8a9698' : want > 0 ? '#5fe07a' : tot ? '#ffd23f' : '#ff5b4a'; if (want > 0) { el(x + W1 / 2 - 4, y + 3, 9, 9); ctx.fillStyle = 'rgba(95,224,122,.4)'; ctx.fill(); } el(x + W1 / 2 - 4, y + 3, 5, 5); ink(lc, 1.8);
  const ny = Y.noz - 16, k = z.kick * 3; poly([[x - 10, ny], [x + 10, ny], [x + 6.5, ny + 13 + k], [x - 6.5, ny + 13 + k]]); ink('#dfe6e5', 2.4); if (z.spray > 0) { line([[x - 13, ny + 6], [x + 13, ny + 10]], 5, '#e0c890'); line([[x - 12, ny + 9], [x + 12, ny + 5]], 5, '#e0c890'); } if (z.on && z.st === 'ok') { el(x, ny + 14 + k, 3.4, 3.8); ink(c, 1.4); }
  if (jam) { T(msg('hopper'), x, ny + 30 + Math.sin(t * 20) * 2, 26, { fill: '#ff5b3a', st: '#fff', lw: 6 }); }
}
// 老闆的好意
function helpHand(h, t) { const q = Math.min(1, (h.T - h.t) * 3) * Math.min(1, h.t * 3), x = h.x, y = Y.noz + 14 - (1 - q) * 80, s = h.sw || 0; ctx.save(); ctx.translate(x, y); ctx.rotate(-.08 + s * .5); line([[16, 2], [90, -30], [420, -70]], 25, INK); line([[16, 2], [90, -30], [420, -70]], 19, '#e6b183'); line([[70, -24], [420, -72]], 30, INK); line([[72, -24], [420, -72]], 24, '#fbfbf6'); el(14, 0, 13, 11); ink('#e6b183', 2.6); for (let i = 0; i < 3; i++) line([[6, -5 + i * 5], [16, -5 + i * 5]], 1.6, 'rgba(90,40,20,.6)'); line([[10, 0], [-10, 2]], 7, INK); line([[10, 0], [-10, 2]], 3.6, '#cfd6da'); ctx.beginPath(); ctx.arc(-18, 2, 14, -.25, Math.PI + .25); ctx.closePath(); ink('#dfe6e5', 2.6); if (s < .3) for (const [a, b, k] of [[-24, -2, 'sugar'], [-15, -4, 'pearl'], [-20, -8, 'ice']]) icon(k, a, b, .62); ctx.restore(); }
const cash = g => { rr(-10, -6, 20, 12, 1.5, g); ink('#e88a9a', 1.6, INK, g); el(0, 0, 3.6, 3.6, 0, g); g.fillStyle = '#fff'; g.fill(); }, phone = g => { rr(-5, -13, 10, 17, 2, g); ink('#22181a', 1.8, INK, g); g.fillStyle = '#9fe3ff'; g.fillRect(-3.4, -11, 6.8, 12); T('★', 0, -5, 6, { fill: '#ff7a2f' }, g); };
// 員工：頂著杯子跑。x 是杯子中心
function staff(x, foot, o) {
  const f = SKINS[o.skin || 0].f; ctx.save(); ctx.translate(x, foot); ctx.scale(1.15, 1.15); if (o.lean) ctx.rotate(o.lean * .5); folk(ctx, { skin: '#f6cfa9', bot: 'pants', bc: '#3b4256', half: 1, armL: 1.75, armR: 1.35, t: clock, ...f, mood: o.mood, talk: o.talk, sweat: o.sweat, look: clamp((o.lean || 0) * 4, -1, 1) }); const slv = f.top === 'tank' ? '#f6cfa9' : f.top === 'floral' || f.top === 'suit' || f.top === 'robe' ? f.tc : f.tc2; for (const s of [-1, 1]) { const P = [[s * 10, -36], [s * 26, -46], [s * (o.hw || 22), -80]]; line(P, 9, INK); line(P, 5.6, '#f6cfa9'); line(P.slice(0, 2), 9, INK); line(P.slice(0, 2), 5.8, slv); el(s * (o.hw || 22), -82, 4.6, 5); ink('#f6cfa9', 2); } ctx.restore();
}
// 星星
const starP = (x, y, r, g = ctx) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, q = i % 2 ? r * .46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
function starsDraw(x, y, v, r, gap, n = 5) { for (let i = 0; i < n; i++) { const q = clamp(v - i, 0, 1), X = x + i * gap; starP(X, y, r); ink('#5b4a44', 2.6); if (q > 0) { ctx.save(); ctx.beginPath(); ctx.rect(X - r, y - r, r * 2 * q, r * 2); ctx.clip(); starP(X, y, r); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.restore(); starP(X, y, r); ink(null, 2.2); } } }

// ---------- 遊戲規則（不碰畫面，測試機器人可以直接跑）。場地座標：寬 390，x=0 在場地左邊 ----------
const campaignSave = store('half-sugar-v1', { lv: 0, open: 0, best: {}, medal: {}, stamps: {}, skin: 0, sound: 1, tut: 0, runs: 0, seen: 0 });
let SV=campaignSave, shift=null, lastShift=-1;
const shiftSave=store('half-sugar-shifts-v1',{clears:0});
const shiftKinds=['cups','perfect','combo'];
function shiftValue(){return shift.kind==='cups'?G.cups-(G.bad||0):shift.kind==='perfect'?G.perf:G.maxc;}
function shiftLabel(){return msg('shift.'+shift.kind,{n:shiftValue(),goal:shift.goal});}
function startShift(fresh){
  if(fresh||!shift){const n=(lastShift+1+Math.floor(Math.random()*2))%3;lastShift=n;shift={kind:shiftKinds[n],goal:[4,2,2][n],seconds:[75,90,90][n],li:n===1?1:0};}
  SV=JSON.parse(JSON.stringify(campaignSave));SV.save=()=>{};SV.tut=2;
  const base=LEVELS[shift.li], events=shuffle(['jam','rider','help']);
  newRun(shift.li,{...base,slots:1,pat:32,gap:[2,3],iv:.42,odd:0,T:shift.seconds,ev:events.map((event,i)=>[12+i*15,event])});
  G.grpAt=Infinity;banner(msg('shift.title'),shiftLabel(),3);smp=[];
}
function endShift(){shift=null;SV=campaignSave;}
let G = null, R = null, mode = 'title', paused = false, clock = 0; const CS = 1.18, Y = { ctr: 178, noz: 296, rim: 486, cup: 580, desk: 636, k: 1.16, tip: 120 };
function layout() { const e = clamp((VH - 700) / 144, 0, 1.6); Y.k = 1.16 + e * .24; Y.ctr = 180 + e * 44; Y.tip = Y.ctr - 50 * Y.k - 2; Y.noz = Y.ctr + 118; Y.desk = VH - 64; Y.cup = Y.desk - 56; Y.rim = Y.cup - 80 * CS; }
// 視窗大小變了：重算位置，舊尺寸的背景丟掉
const onFit = () => { layout(); for (const k in BK) if (/^(st|sh|aw|row)/.test(k)) delete BK[k]; }, stampN = () => Object.keys(SV.stamps).length, F = (s, o = {}) => s.replace(/\{(\w)\}/g, (_, k) => o[k] === undefined ? '' : o[k]);
const slotX = [66, 195, 324], KEYS = Object.keys(ITEM);
const newCup = x => ({ x, n: {}, P: [], milk: 0, born: 0, foam: 0, big: 0, dry: 0, tilt: 0, wob: 0, vx: 0, sealed: 0, tea: '#d3bd4e' });
const mouth = c => c.big ? 37 : 28.5;

function newRun(li,custom) {
  const L = custom || LEVELS[li], n = L.types.length, a = n <= 4 ? 54 : 48, b = 390 - a;
  G = { li, L, tutorial: li === 0 && SV.tut < 2, t: 0, time: 0, stars: 5, cash: 0, cups: 0, perf: 0, combo: 0, maxc: 0, dump: 0, fake: 0, gone: 0, sUp: 0, iUp: 0, odd: 0, foam: 0, foamN: 0, done: {}, rev: [], hist: [], used: {},
    noz: L.types.map((k, i) => ({ k, bx: lerp(a, b, n > 1 ? i / (n - 1) : .5), x: 0, on: 1, cyc: rnd(1.2, 2.6), t: rnd(.4), st: 'ok', stT: 0, spray: 0, kick: 0, tox: 0 })), it: [], fly: [], cs: [], cur: null, n: 0, spawnT: .3, ph: 'catch', pt: 0, cup: newCup(195), tx: 195, sx: 0, x0: 195,
    evI: 0, evL: 0, help: null, dark: 0, sway: 0, swT: 0, rush: 0, grp: null, grpN: 0, grpAt: L.hell ? 62 : L.T, ban: null, me: null, bs: null, chat: null, over: 0, win: 0, slow: 0, peek: 0, bossT: rnd(6, 10), meT: 5, red: 0, glow: 0, dir: 0, shk: 0, big: 0, rate: 1, mess: [] };
  for (const z of G.noz) z.x = z.bx; FX.p = []; FX.f = []; FX.sh = FX.hs = FX.fl = 0; paused = false; mode = 'play'; SV.lv = li; if (li || SV.tut > 1) banner(L.n, L.sub, 2.2);
}
const banner = (s, sub = '', t = 2, c = '#ffd23f') => { G.ban = { s, sub, t, T: t, c }; }, meSay = (s, t = 1.3) => { G.me = { s, t, T: t }; G.meT = rnd(7, 12); }, bossSay = (s, t = 2.4) => { G.bs = { s, t, T: t }; G.bossT = rnd(9, 15); sfx('bosst'); }, cSay = (c, s, t = 2.4) => { c.say = { s, t, T: t }; };

// ---------- 訂單 ----------
const lab = (v, M) => M[v] || null, sLab = o => o.sl || SW[o.s] || msg('slab.format', { s: o.s }), iLab = o => o.il || IC[o.i] || msg('ilab.format', { i: o.i });
function mk(b, s, i, x = {}) { const m = MENU[b]; return { b, n: m.n, p: m.p, tea: m.tea, need: { ...m.need }, s, i, tol: 1, ...x }; }
const menuOk = b => Object.keys(MENU[b].need).every(k => G.L.types.includes(k));
function normal() { if(shift)return mk(pick(['milk','bobag','green']),pick([0,3]),pick([0,2]));const li = G.li, bs = Object.keys(MENU).filter(menuOk), heavy = bs.filter(b => Object.keys(MENU[b].need).length); const b = Math.random() < .25 ? pick(['green', 'black', 'oolong']) : pick(heavy); return mk(b, pick(li ? [0, 3, 3, 5, 5, 5, 7, 7, 10] : [0, 3, 3, 5, 5, 7]), pick(li ? [0, 0, 2, 2, 4, 4, 6] : [0, 0, 2, 2, 4])); }
function oddOrder() {
  let L = ODD.filter(d => d.lv <= G.li && !G.used[d.id] && (!d.b || menuOk(d.b)) && !(d.same && G.hist.length < 2)); if (!L.length) { G.used = {}; return null; } const fresh = L.filter(d => !SV.stamps[d.id]); if (fresh.length && Math.random() < .65) L = fresh; const d = pick(L); G.used[d.id] = 1; let o;
  if (d.same) { const h = d.same === 2 ? G.hist[G.hist.length - 1] : G.hist[Math.random() * (G.hist.length - 1) | 0]; o = { ...h.o, need: { ...h.o.need } }; o.who = d.same === 1 ? h.f : null; o.tag = d.same === 1 ? msg('oddOrder') : msg('oddOrder.2'); o.hide = G.li >= 2 ? 1 : 0; } else { const q = normal(); o = d.b ? mk(d.b, q.s, q.i) : q; }
  for (const k of ['s', 'i', 'sl', 'il', 'tol', 'strike', 'any', 'dry', 'big', 'noshake', 'heart', 'free', 'exact', 'chg', 'straw']) if (d[k] !== undefined) o[k] = d[k]; if (d.need) o.need = { ...d.need }; if (d.exact) for (const k in d.exact) delete o.need[k]; if (d.any) o.tag = msg('oddOrder.3'); o.odd = d.id; o.say = d.say; o.okS = d.ok; if (d.who) o.who = { ...FOLKS[d.who], seed: rnd(9) }; return o;
}
function spawn(opt = {}) {
  const free = [0, 1, 2].filter(i => i < 3 && !G.cs.some(c => c.slot === i)); if (!free.length) return null; const slot = G.L.slots === 2 && !opt.any && !G.grp ? free.filter(i => i !== 2)[0] : free[0]; if (slot === undefined) return null; const n = ++G.n, tut = !shift && G.li === 0 && n <= 2 && !G.grp;
  let o = opt.o, f = opt.f, say = opt.say; if (tut) { o = n === 1 ? mk('green', 3, 0) : mk('boba', 5, 2); f = { ...FOLKS[n === 1 ? 'ama' : 'student'] }; say = n === 1 ? msg('spawn') : msg('spawn.2'); }
  let pk = 0; if (!o && Math.random() < G.L.odd) o = oddOrder(); if (!o) { o = normal(); if (G.li && Math.random() < .16) { o.tol = 0; pk = 1; } } if (o.odd) say = o.say; f = f || o.who || (G.rush > 0 && Math.random() < .8 ? { ...FOLKS[pick(['student', 'girl'])], skin: pick(['#f6cfa9', '#f2c39a', '#e6b183']), glasses: Math.random() < .3 ? 1 : 0 } : rndFolk(Math.random() * 999)); const sv = { s: SW[o.s] || msg('spawn.3'), i: IC[o.i] || msg('spawn.4'), n: o.n };
  if (!say) say = F(pick(pk ? SAY.picky : SAY.hello), sv); const L = G.L, ramp = L.hell ? Math.pow(.93, G.t / 30) : 1, pat = (opt.pat || L.pat) * Math.max(.5, ramp) * (o.s + o.i > 13 ? 1.15 : 1);
  const c = { id: n, slot, f, o, sv, pat, max: pat, st: 'in', t: 0, act: 0, say: null, mood: 'ok', pk, two: L.hell && !G.grp && !o.straw ? 1 : 0, tut: tut ? n : 0, knock: 0, wT: rnd(3, 6), chgT: o.chg ? rnd(2, 3.4) : 0, rider: opt.rider || 0, grp: G.grp && opt.grp ? 1 : 0, mate: opt.mate, r: null }; cSay(c, say, 3.4); G.cs.push(c); sfx(c.rider ? 'dingdong' : 'ask', f.lash ? 1.6 : 1); if (!G.cur) pickCur(); return c;
}
function pickCur() { const w = G.cs.filter(c => c.st === 'in' || c.st === 'wait'); G.cur = w.length ? w.reduce((a, b) => a.pat / a.max <= b.pat / b.max ? a : b) : null; if (G.cur) setCur(G.cur); }
function setCur(c) { G.cur = c; G.peek = 2.4; G.rdy = 0; if (!Object.keys(G.cup.n).length) dress(); }
function dress() { const o = G.cur && G.cur.o; if (!o) return; G.cup.big = o.big ? 1 : 0; G.cup.dry = o.dry ? 1 : 0; G.cup.tea = o.tea; }
function changeOrder(o, hard) { const g = G.cup.n, a = [0, 3, 5, 7, 10].filter(v => v !== o.s && (hard || v >= (g.sugar || 0))), b = [0, 2, 4, 6].filter(v => v !== o.i && (hard || v >= (g.ice || 0))); if (a.length && (Math.random() < .65 || !b.length)) { o.s = pick(a); o.sl = null; return SW[o.s]; } if (b.length) { o.i = pick(b); o.il = null; return IC[o.i]; } return null; }

// ---------- 判定：跟訂單差幾顆 ----------
function judge(c, o) {
  const g = k => c.n[k] || 0; if (o.any) { let n = 0; for (const k in c.n) n += c.n[k]; return { E: n >= 3 ? 0 : 3 - n, ready: n >= 3, eS: 0, eI: 0, miss: Math.max(0, 3 - n), mk: 'pearl', extra: 0 }; }
  const eS = g('sugar') - o.s, eI = g('ice') - o.i; let miss = 0, mk = '', extra = 0, xk = ''; for (const k of KEYS) { if (k === 'sugar' || k === 'ice') continue; const v = g(k), n = o.need[k], e = o.exact && o.exact[k]; if (e !== undefined && e !== null) { if (v < e) { miss += e - v; mk = k; } else if (v > e) { extra += v - e; xk = k; } } else if (n) { if (v < n) { miss += n - v; mk = k; } } else if (v) { extra += v; xk = k; } }
  const E = Math.abs(eS) + Math.abs(eI) + miss + extra; return { E, ready: E === 0, eS, eI, miss, mk, extra, xk };
}
const wants = (k, o) => { if (!o) return 0; const v = G.cup.n[k] || 0; if (o.any) return 0; const n = k === 'sugar' ? o.s : k === 'ice' ? o.i : (o.exact && o.exact[k]) || o.need[k] || 0; return Math.max(0, n - v); };

// ---------- 漏料機 ----------
function drop(z, x, vx = 0, k = z.k) { if (G.it.length > 90) return; const f = ITEM[k], D = Y.rim - Y.noz, T0 = G.L.fall / G.rate; G.it.push({ k, x, y: Y.noz + 4, vx: vx / T0, vy: .45 * D / T0, g: 1.1 * D / T0 / T0, r: f.r, a: rnd(TAU), w: rnd(-5, 5), h: 0 }); if (z) z.kick = 1; }
function machine(dt) {
  const L = G.L, o = G.cur && G.cur.o; G.sway = Math.max(0, G.sway - dt); G.swT += dt * (G.sway > 0 ? 1 : 0); const am = G.sway > 0 ? 24 * Math.min(1, G.sway) : 0;
  G.noz.forEach((z, i) => {
    z.kick = Math.max(0, z.kick - dt * 8); z.spray = Math.max(0, z.spray - dt); z.x += ((z.bx + Math.sin(G.swT * 2.1 + (L.hell ? i * .5 : 0)) * am) - z.x) * Math.min(1, dt * (G.shuf > 0 ? 4 : 12));
    if (z.st === 'jam') { z.stT -= dt; if (z.stT <= 0) { z.st = 'burst'; z.stT = .55; z.n = 0; sfx('burst'); shake(9); spark(z.x, Y.noz, 10, [ITEM[z.k].c, '#fff'], { up: -60 }); } return; }
    if (z.st === 'burst') { z.stT -= dt; const n = Math.floor((1 - z.stT / .55) * 11); while (z.n < n && z.n < 11) { z.n++; drop(z, z.x + rnd(-6, 6), rnd(-52, 52)); } if (z.stT <= 0) { z.st = 'ok'; z.on = 0; z.cyc = 1; } return; }
    const w = wants(z.k, o); z.cyc -= dt; if (z.cyc <= 0) { z.on = z.on ? 0 : 1; z.cyc = z.on ? rnd(1.6, 3) : w ? rnd(.35, .8) : rnd(.7, 1.5); if (z.on) z.t = .12; }
    if (!z.on) return; z.t -= dt * G.rate; if (z.t <= 0) { z.t += L.iv * (w ? .86 : 1.2) * rnd(.85, 1.15); drop(z, z.x + rnd(-3, 3), z.spray > 0 ? rnd(-46, 46) : 0); }
  });
}
function caught(it) {
  const c = G.cup, k = it.k, o = G.cur.o, n = c.n[k] = (c.n[k] || 0) + 1, before = wantTotal(k, o); c.wob = Math.min(1, c.wob + .4); c.P.push({ k, x: clamp(it.x - c.x, -20, 20), y: 80, vx: it.vx * .2, vy: -it.vy * .5, r: k === 'ice' ? 7.6 : k === 'sugar' ? 4 : k === 'lemon' ? 7.4 : k === 'milk' ? 0 : 5 }); if (k === 'milk') { c.milk++; c.P.pop(); } if (c.P.length > 34) c.P.shift();
  const X = c.x, top = Y.rim - 12; if (o.any) { sfx(k, 1 + n * .05); pop(msg('caught'), X, top, '#fff', 14, { T: .5 }); spark(X, Y.rim, 3, [ITEM[k].c]); return ready(); }
  if (before === 0) { G.rdy = 0; G.red = .5; c.bad = .5; sfx('wrong'); pop(k === 'sugar' ? msg('caught.2') : k === 'ice' ? msg('caught.3') : msg('caught.unexpected', { item: ITEM[k].n }), X, top, '#ff6b4a', 19); shake(4); if (Math.random() < .5) meSay(pick(SAY.wrong)); spark(X, Y.rim, 6, [ITEM[k].c, '#ff6b4a']); return; }
  const hard = k === 'sugar' || k === 'ice' || o.exact && o.exact[k]; if (n > before && hard) { G.rdy = 0; G.red = .6; c.bad = .6; sfx('over'); pop(msg('caught.format', { count: n - before > 1 ? n - before : '' }), X, top, '#ff6b4a', 22); shake(6); buzz(30); if (Math.random() < .6) meSay(pick(SAY.over)); if (n === before + 1 && !G.over) { k === 'sugar' ? G.sUp++ : k === 'ice' && G.iUp++; } return; }
  sfx(k, .85 + n / before * .5); spark(X, Y.rim, n === before ? 10 : 4, [ITEM[k].c, '#fff']); if (n === before) { sfx('exact'); pop(hard ? msg('caught.4') : msg('caught.ok', { item: ITEM[k].n }), X, top - 4, '#b7f07a', 20); G.glow = .4; } else if (n < before) pop(String(n), X, top, k === 'ice' ? '#cdefff' : hard ? '#ffe27a' : '#fff', 21, { T: .45 }); ready();
}
const wantTotal = (k, o) => k === 'sugar' ? o.s : k === 'ice' ? o.i : (o.exact && o.exact[k]) || o.need[k] || 0;
function ready() { const r = judge(G.cup, G.cur.o); if (r.ready && !G.rdy) { G.rdy = 1; sfx('ready'); spark(G.cup.x, Y.rim, 14, ['#b7f07a', '#fff', '#ffd23f'], { v: 240 }); } else if (!r.ready) G.rdy = 0; }
function items(dt) {
  const c = G.cup, M = mouth(c), can = G.ph === 'catch' && G.cur && c.born > .14 && !G.over;
  for (const it of G.it) {
    const y0 = it.y; it.vy += it.g * dt; it.y += it.vy * dt; it.x += it.vx * dt; it.a += it.w * dt; if (it.x < 14 || it.x > 376) it.vx *= -1;
    if (!it.h && y0 < Y.rim && it.y >= Y.rim) { const d = it.x - c.x; it.h = 1; if (can && Math.abs(d) < M) { it.dead = 1; caught(it); } else if (Math.abs(d) < M + 7) { it.y = Y.rim - 1; it.vy = -150 - rnd(60); it.vx = (Math.sign(d) || 1) * rnd(110, 170); it.g = 760; sfx('tink'); if (it.k === 'ice') spark(it.x, Y.rim, 3, ['#dff4ff', '#fff']); } }
    if (it.y > Y.desk + 6) { it.dead = 1; sfx('splash'); spark(it.x, Y.desk + 4, 2, [ITEM[it.k].c], { v: 90, r: 3 }); G.mess.push({ k: it.k, x: it.x, y: Y.desk + rnd(3, 12), t: 6 }); if (G.mess.length > 46) G.mess.shift(); }
  } G.it = G.it.filter(i => !i.dead); for (const m of G.mess) m.t -= dt; if (G.mess.length && G.mess[0].t <= 0) G.mess.shift();
}
// 杯子裡的料：小小的圓球物理，會疊、會浮、會晃
const teaLv = c => (c.dry ? 0 : 42) + Math.min(24, c.P.length * .9) + c.milk * 1.2;
function cupPhys(c, dt, ax) {
  if (dt <= 0) return; const lv = teaLv(c); ax = clamp(ax, -5000, 5000); for (const p of c.P) { const inL = p.y < lv && !c.dry, fl = p.k === 'ice' || p.k === 'lemon'; p.vy += (inL ? (fl ? clamp((lv - p.y) * 60, 0, 420) : -260) : -760) * dt; p.vx -= ax * .1 * dt; const d = Math.exp(-dt * (inL ? 5 : 1.6)); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; }
  for (let q = 0; q < 3; q++) { for (let i = 0; i < c.P.length; i++) for (let j = i + 1; j < c.P.length; j++) { const a = c.P[i], b = c.P[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r - .6, dd = dx * dx + dy * dy; if (dd < m * m && dd > .001) { const d = Math.sqrt(dd), u = (m - d) / d * .5; a.x -= dx * u; a.y -= dy * u; b.x += dx * u; b.y += dy * u; } } for (const p of c.P) { const h = (20 + p.y * .1) * (c.big ? 1.3 : 1) - p.r - 1; if (p.x < -h) { p.x = -h; p.vx *= -.3; } if (p.x > h) { p.x = h; p.vx *= -.3; } if (p.y < p.r + 2) { p.y = p.r + 2; p.vy = Math.abs(p.vy) * .15; } } }
}

// ---------- 封膜、搖、丟 ----------
function send(force) { const c = G.cur; if (G.ph !== 'catch' || !c || G.over || G.cup.born < .14 || paused) return false; let n = 0; for (const k in G.cup.n) n += G.cup.n[k]; const r = judge(G.cup, c.o); if (!r.ready && (!force || !n && r.E)) { if (force) { sfx('no'); meSay(msg('send')); } return false; } if (!r.ready) { G.fake++; meSay(msg('send.2')); } G.ph = 'seal'; G.pt = 0; G.x0 = clamp(G.cup.x, 90, 300); G.tx = G.x0; G.jr = r; FX.f = FX.f.filter(f => f.y < Y.noz); sfx('seal'); buzz(15); return true; }
function dumpCup() { if (G.ph !== 'catch' || G.over || G.cup.born < .14) return; let n = 0; for (const k in G.cup.n) n += G.cup.n[k]; if (!n) { sfx('no'); return; } G.dump++; sfx('dump'); const cols = Object.keys(G.cup.n).map(k => ITEM[k].c).concat(G.cup.tea); spark(G.cup.x, Y.cup - 30, 26, cols, { v: 260, up: 60, r: 6 }); meSay(pick(SAY.dump)); G.cup = newCup(G.cup.x); G.rdy = 0; dress(); shake(3); }
function shakeMove(dx) { if (G.ph !== 'shake' || !dx) return; const c = G.cup, v = Math.min(120, Math.abs(dx)), s = Math.sign(dx); c.foam = Math.min(1, c.foam + v / 430); G.sx = clamp(G.sx + dx, -48, 48); G.shk = Math.min(1, G.shk + v / 90); if (s !== G.dir) { G.dir = s; sfx('shk', G.shk); for (const p of c.P) { p.vx += s * rnd(60, 170); p.vy += rnd(20, 230); } if (c.foam > .3) spark(c.x, Y.rim + 6, 2, ['#fff', '#ffe9c4'], { v: 80, r: 3 }); } }
function throwCup() { const c = G.cur, cup = G.cup, r = G.jr; G.foam += cup.foam; G.foamN++; r.foam = cup.foam; if (c.o.noshake) { r.fm = cup.foam > .3 ? 'shook' : ''; } else if (c.o.heart) { r.fm = cup.foam < .92 ? 'lazy' : ''; } else r.fm = cup.foam < .25 ? 'noshk' : ''; if (r.fm) r.E++; c.st = 'drink'; c.t = -9; c.say = null; G.fly.push({ c, cup, r, t: 0, x: cup.x, y: Y.cup }); sfx('throw'); G.ph = 'catch'; G.cup = newCup(G.x0); G.tx = G.x0; G.rdy = 0; G.sx = 0; G.cur = null; pickCur(); dress(); }
function cupStep(dt) {
  const c = G.cup; c.born += dt; c.bad = Math.max(0, (c.bad || 0) - dt); c.wob = Math.max(0, c.wob - dt * 3); const ox = c.x, ov = c.vx; G.shk = Math.max(0, G.shk - dt * 2.4);
  if (G.ph === 'catch') { G.tx = clamp(G.tx, 64, 326); c.x += (G.tx - c.x) * (1 - Math.exp(-dt * 26)); } else if (G.ph === 'seal') { G.pt += dt; c.x += (G.x0 - c.x) * Math.min(1, dt * 18); if (G.pt > .16 && !c.sealed) { c.sealed = 1; pop(msg('cupStep'), c.x + 60, Y.rim + 26, '#fff', 25); spark(c.x, Y.rim, 10, ['#fff', '#ffd23f'], { v: 160 }); shake(4); } if (G.pt >= .32) { G.ph = 'shake'; G.pt = 0; G.sx = 0; G.dir = 0; } } else { G.pt += dt; c.x += (G.x0 + G.sx - c.x) * (1 - Math.exp(-dt * 40)); const T1 = G.cur && G.cur.o.noshake ? .75 : SV.tut < 2 && G.li === 0 && G.n <= 2 ? 3.4 : 1.15; if (G.pt >= T1 || c.foam >= 1) { if (c.foam >= 1) pop(msg('cupStep.2'), c.x, Y.rim - 26, '#fff', 20); return throwCup(); } }
  c.vx = dt > 0 ? (c.x - ox) / dt : 0; c.tilt += (clamp(c.vx / 1500, -.3, .3) - c.tilt) * Math.min(1, dt * 14); cupPhys(c, dt, dt > 0 ? (c.vx - ov) / dt : 0);
}

// ---------- 客人 ----------
function star(d, c) { if (G.over || G.win) return; const o = G.stars; G.stars = clamp(G.stars + d, 0, 5); if (d < 0) { sfx('star'); G.starT = .6; shake(7); flash(.22, '#ff5b3a'); if (c) pop(d === -.5 ? msg('star') : d === -2 ? msg('star.2') : d === -1.5 ? msg('star.3') : msg('star.4'), slotX[c.slot], Y.ctr + 48, '#ff6b4a', 17, { vy: -12, T: 1.2 }); if (G.stars <= 0) { G.over = 1.5; sfx('lose'); bossSay(msg('star.5'), 3); meSay(msg('star.6'), 3); shake(16); } } else if (G.stars > o) { sfx('starup'); G.starT = .5; } }
const review = (n, s) => { if (!G.rev.some(r => r.s === s)) G.rev.push({ n, s, st: n }); };
function react(f) {
  const c = f.c, r = f.r, o = c.o, x = slotX[c.slot], y = Y.ctr - 34, y2 = Y.ctr + 24, E = r.E; c.t = 0; c.r = r; G.cups++; let s, m;
  const V = { ...c.sv, s: sLab(o).length < 5 ? sLab(o) : msg('react'), i: iLab(o).length < 5 ? iLab(o) : msg('react') }; if (c.grp) G.grp.left--;
  if (E === 0) {
    G.perf++; G.combo++; G.maxc = Math.max(G.maxc, G.combo); m = 'happy'; s = o.okS && !c.two2 ? o.okS : F(pick(SAY.good), V); let p = Math.round(o.p * (1 + Math.min(10, G.combo - 1) * .1)) + (r.foam > .8 ? 10 : 0); if (o.free) { p = 5; } G.cash += p; sfx('cash', 1 + Math.min(.5, G.combo * .05)); sfx('happy', c.f.lash ? 1.4 : 1); pop(msg('income', { amount: p }), x, y2, '#ffd23f', 24, { vy: -20, T: 1.1 }); spark(x, y, 16, ['#ffd23f', '#b7f07a', '#fff', '#ff9fbd'], { k: 'star', v: 210 }); stopFor(.05);
    if (G.combo > 1) pop(msg('react.format', { combo: G.combo }), x, y2 + 23, '#b7f07a', 14.5, { vy: -14, T: 1.1 }); if (G.combo % 3 === 0) { star(.5); pop(msg('react.2'), 262, 52, '#ffd23f', 15, { vy: 14 }); } if (o.odd && !c.two2) { G.odd++; if (!SV.stamps[o.odd]) { SV.stamps[o.odd] = 1; SV.save(); G.newSt = (G.newSt || 0) + 1; G.st = { id: o.odd, t: 2.2, T: 2.2 }; sfx('stamp'); } }
  } else {
    G.combo = 0; const L = [[Math.abs(r.eS), r.eS > 0 ? 'sugarUp' : 'sugarDn'], [Math.abs(r.eI), r.eI > 0 ? 'iceUp' : 'iceDn'], [r.miss * 1.1, 'miss'], [r.extra * 1.2, 'extra'], [r.fm ? 1 : 0, r.fm]].sort((a, b) => b[0] - a[0])[0]; V.t = ITEM[L[1] === 'miss' ? r.mk : r.xk || 'pearl'].no; const k = SAY[L[1]] || SAY.okay; s = F(pick(k), V);
    if (E <= o.tol) { m = 'smug'; if (Math.random() < .6 && !r.fm) s = pick(SAY.okay); G.cash += o.p; sfx('cash', .8); pop(msg('income', { amount: o.p }), x, y2, '#fff', 20, { vy: -20 }); } else { m = 'angry'; const p = E <= 3 ? Math.round(o.p / 2) : 0; G.cash += p; G.bad = (G.bad || 0) + 1; sfx('mad', c.f.lash ? 1.5 : 1); if (p) pop(msg('react.format.2', { p }), x, y2, '#ffb0a0', 17, { vy: -16 }); else pop(msg('react.3'), x, y2, '#ff6b4a', 19, { vy: -16 }); star(E <= 3 ? -.5 : -1, c); review(c.mate || nick(c), s); spark(x, y, 8, ['#ff6b4a', '#8a3a2a']); }
  }
  c.mood = m; cSay(c, s, 1.7); if (!o.odd && !c.grp && !c.two2) { G.hist.push({ f: c.f, o: { ...o, need: { ...o.need } } }); if (G.hist.length > 5) G.hist.shift(); } if (G.li === 0 && c.tut && SV.tut < 2) { SV.tut++; SV.save(); }
}
const nick = c => c.f.old ? msg('nick.2', { name: pick(words('nick')) }) : pick(words('nick'));
function leave(c) { G.gone++; c.st = 'out'; c.t = 0; c.mood = 'angry'; const s = pick(SAY.leave); cSay(c, s, 1.4); sfx('mad'); review(nick(c), s); G.combo = 0; star(-1, c); if (G.cur === c) { G.cur = null; if (G.ph !== 'catch') { G.ph = 'catch'; G.cup = newCup(G.x0); } pickCur(); } }
function giveStraw(c) { c.st = 'out'; c.t = -.5; c.mood = 'happy'; cSay(c, msg('giveStraw'), 1.6); sfx('straw'); G.cash += 5; pop(msg('giveStraw.2'), slotX[c.slot], Y.ctr - 80, '#ffd23f', 18); spark(slotX[c.slot], Y.ctr - 40, 8, ['#ff5f8f', '#fff']); }
function customers(dt) {
  for (const c of G.cs) {
    c.t += dt; if (c.say) { c.say.t -= dt; if (c.say.t <= 0) c.say = null; } c.knock = Math.max(0, c.knock - dt);
    if (c.st === 'in') { if (c.t > .5) { c.st = 'wait'; c.t = 0; } } else if (c.st === 'wait') {
      const cur = c === G.cur, fz = cur && G.ph !== 'catch' || c.tut === 1; if (cur) c.act += dt; if (!fz && !c.grp && !G.over) c.pat -= dt * (cur ? 1 : .62) * (c.tut ? .5 : 1);
      if (cur && c.chgT > 0 && G.ph === 'catch') { c.chgT -= dt; if (c.chgT <= 0) { const x = changeOrder(c.o, G.L.hell); if (x) { G.rdy = 0; G.peek = 2; sfx('msg'); if (c.grp) { G.chat = { n: c.mate, s: F(pick(CHATS), { x }), t: 2.6, T: 2.6 }; } else cSay(c, msg('customers.format', { x }), 2.6); ready(); G.chgFx = .6; } } }
      const q = c.pat / c.max; if (!c.grp) { c.mood = q < .22 ? 'shout' : q < .45 ? 'angry' : 'ok'; c.wT -= dt; if (q < .6 && c.wT <= 0) { c.wT = rnd(2.6, 5); c.knock = .5; sfx('knock'); if (!c.say) cSay(c, pick(c.rider ? SAY.ricer : SAY.wait), 1.8); } if (c.pat <= 0) leave(c); }
    } else if (c.st === 'drink') {
      if (c.t > 1.45 && c.t < 8) { if (c.o.straw && c.r.E <= c.o.tol) { c.st = 'straw'; c.t = 0; c.mood = 'ok'; cSay(c, msg('customers'), 1.2); } else if (c.two && c.r) { c.two = 0; c.two2 = 1; c.st = 'wait'; c.t = 0; c.r = null; c.act = 0; c.o = { ...c.o, gift: true, tag: msg('customers.2'), hide: 1, p: 15, chg: 0 }; c.pat = Math.min(c.max, c.pat + c.max * .5); c.mood = 'ok'; cSay(c, msg('customers.3'), 2); if (!G.cur) pickCur(); } else { c.st = 'out'; c.t = 0; } }
    } else if (c.st === 'straw') { if (c.t > 1.3 && !c.asked) { c.asked = 1; cSay(c, msg('customers.4'), 9); sfx('ask', .8); } if (c.t > 9) { c.st = 'out'; c.t = 0; c.mood = 'angry'; cSay(c, msg('customers.5'), 1.5); review(nick(c), msg('customers.6')); star(-.5, c); } }
  } G.cs = G.cs.filter(c => !(c.st === 'out' && c.t > .75));
}
function flying(dt) { for (const f of G.fly) { const a = f.t; f.t += dt; if (a < .36 && f.t >= .36) { sfx('straw'); const x = slotX[f.c.slot]; pop(msg('flying'), x + 22, Y.ctr - 34, '#fff', 22); } if (a < .72 && f.t >= .72) { sfx('slurp'); } if (a < .98 && f.t >= .98) { react(f); f.done = 1; } } G.fly = G.fly.filter(f => !f.done); }

// ---------- 團購主揪 ----------
function startGroup() { const L = G.L, n = L.grp + (L.hell ? Math.min(4, G.grpN) : 0); G.grpN++; const T1 = n * L.gt * (L.hell ? Math.pow(.95, G.grpN) : 1); G.grp = { n, left: n, sent: 0, pat: T1, max: T1, say: null, sayT: .8, x: 0, mates: shuffle(MATES.slice()), end: 0 }; banner(msg('startGroup'), msg('startGroup.format', { n }), 2.6, '#ff8f4a'); sfx('lead'); shake(8); if (!L.hell) A.play(SONGS.group); }
function groupStep(dt) {
  const g = G.grp; g.x = Math.min(1, g.x + dt * 2.4); if (g.end) { g.end -= dt; if (g.end <= 0) { G.grp = null; G.grpAt = G.t + 60; if (!G.L.hell) { G.win = 1.6; banner(msg('groupStep'), msg('groupStep.2'), 2.4, '#b7f07a'); sfx('win'); } } return; }
  if (g.sent < g.n && G.cs.length < 3) { const o = Math.random() < .3 ? null : normal(); const q = o || normal(); q.tol = 1; q.p += 5; const c = spawn({ grp: 1, any: 1, o: q, f: { ...FOLKS.ol, glasses: 1 }, mate: g.mates[g.sent], pat: 999, say: ' ' }); if (c) { c.say = null; g.sent++; if (Math.random() < [.34, .5, .62, .62][G.li]) c.chgT = rnd(1.4, 3.2); } }
  if (!G.over) g.pat -= dt; g.sayT -= dt; if (g.sayT <= 0) { g.say = { s: F(pick(SAY.lead), { n: words('groupStep.3')[g.left] }), t: 2.4 }; g.sayT = rnd(6, 9); sfx('ask', 1.5); } if (g.say) { g.say.t -= dt; if (g.say.t <= 0) g.say = null; }
  if (g.left <= 0) { g.end = 1.6; g.ok = 1; g.say = { s: msg('groupStep.4'), t: 1.6 }; G.cash += 100; pop(msg('groupStep.5'), 195, Y.ctr - 60, '#ffd23f', 20); sfx('great'); spark(195, Y.ctr - 40, 40, ['#ffd23f', '#ff7a2f', '#7ed6a0', '#ff9fbd'], { k: 'paper', v: 330, T: 1.3 }); } else if (g.pat <= 0) { g.end = 1.6; g.say = { s: msg('groupStep.6'), t: 1.6 }; G.cs = G.cs.filter(c => !c.grp || c.st === 'drink'); G.fly = G.fly.filter(f => !f.c.grp); G.cur = null; if (G.ph !== 'catch') { G.ph = 'catch'; G.cup = newCup(G.x0); } review(msg('groupStep.7'), msg('groupStep.format', { n: g.n, left: g.n - g.left })); star(G.li ? -2 : -1.5, { slot: 1 }); }
}

// ---------- 狀況一堆 ----------
const EV = {
  jam() { const z = pick(G.noz.filter(z => z.st === 'ok')); if (!z) return; z.st = 'jam'; z.stT = 2.3; banner(msg('ev.format', { n: ITEM[z.k].n }), msg('ev'), 2, '#ff8f4a'); sfx('jam'); if (Math.random() < .6) bossSay(msg('ev.2')); },
  bell() { G.rush = 14; G.spawnT = 0; banner(msg('ev.3'), msg('ev.4'), 2.2, '#8fd3f0'); sfx('school'); },
  rider() { G.rq = 1; banner(msg('ev.5'), msg('ev.6'), 1.8, '#ff8f4a'); sfx('dingdong'); },
  spray() { const L = shuffle(G.noz.filter(z => z.st === 'ok')).slice(0, 2 + (G.li > 2 ? 1 : 0)); for (const z of L) z.spray = 6; banner(msg('ev.7'), msg('ev.8'), 2, '#ff8f4a'); sfx('jam'); },
  sway() { G.sway = 11; banner(msg('ev.9'), msg('ev.10'), 2, '#ff8f4a'); sfx('jam'); },
  shuffle() { const b = shuffle(G.noz.map(z => z.bx)); G.noz.forEach((z, i) => { z.bx = b[i]; }); G.shuf = 1.6; banner(msg('ev.11'), msg('ev.12'), 2.2, '#ff8f4a'); sfx('jam'); },
  help() { G.help = { t: 6.5, T: 6.5, x: 380, d: 1.1 }; banner(msg('ev.13'), msg('ev.14'), 2, '#ff8f4a'); bossSay(pick(SAY.help)); },
  dark() { G.dark = 9; banner(msg('ev.15'), msg('ev.16'), 2, '#8fd3f0'); sfx('off'); },
};
function director(dt) {
  const L = G.L, t = G.t; while (G.evI < L.ev.length && t >= L.ev[G.evI][0] + G.evL) { if (!G.grp || L.hell) EV[L.ev[G.evI][1]](); G.evI++; if (G.evI >= L.ev.length && L.loop) { G.evI = 0; G.evL += L.loop; } }
  G.rush = Math.max(0, G.rush - dt); G.shuf = Math.max(0, (G.shuf || 0) - dt); if (G.dark > 0) { G.dark -= dt; if (G.dark <= 0) { sfx('on'); flash(.35); } } if (L.hell) G.rate = 1 + Math.min(.5, t * .0022);
  if (G.help) { const h = G.help; h.t -= dt; h.x += clamp(G.cup.x - h.x, -1, 1) * (78 + G.li * 12) * dt; h.d -= dt; h.sw = Math.max(0, (h.sw || 0) - dt * 3); if (h.d <= 0 && h.t > .4) { h.d = .85 - G.li * .08; h.sw = 1; const k = pick(L.types), n = 2 + (Math.random() < .5); for (let i = 0; i < n; i++) drop(null, h.x + rnd(-11, 11), rnd(-12, 12), k); } if (h.t <= 0) G.help = null; }
  if (G.grp) return groupStep(dt); if (t >= G.grpAt) { if (!G.cs.length) startGroup(); return; }
  G.spawnT -= dt; const act = G.cs.filter(c => c.st !== 'out').length; if (!act) G.spawnT = Math.min(G.spawnT, .35); if (G.rq && act < 3) { G.rq = 0; const o = normal(); spawn({ any: 1, rider: 1, o, f: { ...FOLKS.rider, capc: '#3aa6a0', tc: '#3aa6a0' }, pat: L.pat * .62, say: msg('director.format', { sugar: sLab(o), ice: iLab(o) }) }); return; }
  if (G.spawnT <= 0 && act < L.slots) { spawn(); G.spawnT = rnd(...L.gap) * (G.rush > 0 ? .35 : 1) * (G.li === 0 && G.n < 2 ? 1.6 : 1); }
}
function step(dt) {
  if (mode !== 'play') return; G.time += dt; if (G.over) { G.over -= dt; items(dt); cupStep(dt); if (G.over <= 0) finish(false); return; } if (G.win) { G.win -= dt; items(dt); cupStep(dt); customers(dt); if (G.win <= 0) finish(true); return; }
  if(shift&&(shiftValue()>=shift.goal||G.t>=shift.seconds)){finish(shiftValue()>=shift.goal);return;}
  G.t += dt; G.peek = Math.max(0, G.peek - dt); G.red = Math.max(0, G.red - dt); G.glow = Math.max(0, G.glow - dt); G.starT = Math.max(0, (G.starT || 0) - dt); G.chgFx = Math.max(0, (G.chgFx || 0) - dt); for (const k of ['ban', 'me', 'bs', 'chat', 'st']) if (G[k]) { G[k].t -= dt; if (G[k].t <= 0) G[k] = null; }
  G.bossT -= dt; if (G.bossT <= 0) bossSay(pick(SAY.boss)); G.meT -= dt; if (G.meT <= 0) meSay(pick(SAY.me)); director(dt); if (mode !== 'play') return; machine(dt); items(dt); customers(dt); flying(dt); cupStep(dt); if (!G.cur) pickCur();
}
function finish(win) {
  if(shift){
    if(win){shiftSave.clears++;shiftSave.save();}
    R={win,at:clock,li:G.li,value:shiftValue(),time:Math.ceil(G.t)};
    mode='result';sfx(win?'win':'lose');return;
  }
  const id = G.L.id, pr = G.cups ? G.perf / G.cups : 0; R = { win, li: G.li, t: G.t, cash: G.cash, cups: G.cups, perf: G.perf, pr, dump: G.dump, fake: G.fake, gone: G.gone, sUp: G.sUp, iUp: G.iUp, odd: G.odd, bad: G.bad || 0, foam: G.foamN ? G.foam / G.foamN : 0, maxc: G.maxc, stars: G.stars, newSt: G.newSt || 0, rec: G.cash > (SV.best[id] || 0) && G.cash > 0, sayT: win ? [pick(DONE)] : pick(FIRED), no: 100 + Math.random() * 899 | 0 };
  R.medal = !win ? 0 : G.stars >= 4.5 ? 3 : G.stars >= 3 ? 2 : 1; R.rank = RANKS.find(q => q[1](R))[0]; if (G.L.hell) R.medal = G.cups >= 26 ? 3 : G.cups >= 16 ? 2 : G.cups >= 8 ? 1 : 0; if (R.rec) SV.best[id] = G.cash; SV.medal[id] = Math.max(SV.medal[id] || 0, R.medal); if (win && G.li < 3 && SV.open < G.li + 1) { SV.open = G.li + 1; R.open = LEVELS[SV.open].n; } SV.runs++; SV.save();
  R.rev = shuffle(G.rev).slice(0, 3); const p = shuffle(REVIEWS.slice()), who = shuffle(words('finish').slice()); while (R.rev.length < 3) R.rev.push({ n: who.pop(), s: p.pop() }); R.at = clock; mode = 'result'; sfx(win ? 'win' : 'lose');
  try {
    if (G.li === 0 && !G.tutorial) window.GameCabinet?.submit('ice-cream-stacker', R.cash, { board: 'main' });
  } catch {}
}

// ---------- 畫面、操作 ----------
// 場地裡的東西畫在位移過的座標，按鈕要用畫面座標
const scr = fn => { ctx.save(); ctx.translate(-OX, 0); fn(); ctx.restore(); };
const instant = new Set(['send', 'dump', 'pause']); let selL = Math.min(SV.lv, SV.open), titleT = 0, OX = 0, lastX = 0, smp = [], D0 = null, cardMsg = '', Bq = [], resT = 0, nudge = 0;
const TT = [], NEW = () => ({ mood: 'ok' }), hold = g => { const m = MENU.boba; miniCup(g, '#d9ab78'); };
// 一行放不下就平均分成兩三行，不要最後剩一個字
const bal = (s, z, m) => { if (s.includes('\n')) return s; ctx.font = `900 ${z}px ${FONT}`; if (MGI18N.lang === 'en') return wrapText(s, z, m, 900).join('\n'); const W = ctx.measureText(s).width, n = Math.ceil(W / (m + z)); if (n < 2) return s; return wrapText(s, z, W / n + z * .55, 900).join('\n'); };
const say = (s, x, y, o) => Bq.push([s, x, y, o]);

// ---------- 上半：街、客人、標籤 ----------
function crowd() { const n = G.rush > 0 || G.L.hell || G.grp ? Math.min(28, Math.ceil(VW / 47)) : 0; if (!n) return; for (let j = 0; j < n; j++) { const i = j % 9, x = 10 - OX + j * 47 + Math.sin(clock * 2 + i) * 3, im = bake('cr' + (G.L.hell ? 'h' : G.grp ? 'g' : 's') + i, 60, 90, g => { g.translate(0, 38); folk(g, G.L.hell ? { ...rndFolk(i + 3), mood: ['ok', 'angry', 'sleepy'][i % 3] } : G.grp ? { ...rndFolk(i + 40), top: 'shirt', tc: '#e9f1f7', lany: 1, mood: 'ok' } : { ...FOLKS[i % 2 ? 'girl' : 'student'], mood: ['happy', 'ok', 'angry'][i % 3], seed: i }); }, 2); stamp(im, x, Y.ctr - 27 * Y.k - Math.abs(Math.sin(clock * 3 + i * 2)) * 3, 0, .74 * Y.k); } }
function customer(c) {
  if (c.grp) return; let x = slotX[c.slot], k = 1; if (c.st === 'in') x += (1 - ease(c.t / .5)) * 260; if (c.st === 'out') x -= Math.pow(Math.max(0, c.t) / .75, 2) * 300 * (c.slot === 2 ? -1 : 1); const cur = c === G.cur, y = Y.ctr + 29 * Y.k, dr = c.st === 'drink' && c.t > -9 || c.st === 'drink' && G.fly.some(f => f.c === c && f.t > .36), sip = c.st === 'drink' && !dr, q = c.pat / c.max, knock = c.knock > 0 ? Math.sin(c.knock * 40) * .3 : 0, tea = c.o.tea;
  ctx.save(); ctx.translate(x, y - (dr && c.mood === 'happy' && c.t > -1 ? Math.abs(Math.sin(c.t * 12)) * 7 : 0)); ctx.scale(Y.k, Y.k); const o = { ...c.f, t: clock + c.id, mood: dr && c.t <= 0 ? 'smug' : c.mood, talk: c.say ? 1 : 0, moving: c.st === 'in' || c.st === 'out' ? 1 : 0, step: clock * 6, face: c.st === 'out' && c.slot !== 2 ? -1 : 1 }; let H = null;
  if (dr || c.st === 'straw' || c.st === 'out' && c.r) { H = g => miniCup(g, tea, c.st === 'straw' ? 1 : .6, c.st !== 'straw'); o.armR = c.mood === 'angry' ? -.2 : -.75; } else if (q < .3 && !c.grp) { H = phone; o.armR = -.5 + Math.sin(clock * 14) * .06; } else if (q < .6) { o.armR = .2 + knock; if (c.knock <= 0 && Math.sin(clock * 1.3 + c.id) > .5) { o.armL = -.6; o.look = -1; } } if (c.rider) { o.armL = undefined; } if (H) o.hold = H; folk(ctx, o); ctx.restore();
  if (c.rider) { ctx.save(); ctx.translate(x - 34, y - 34); rr(-16, -18, 30, 34, 4); ink('#3aa6a0', 2.6); T(msg('customer'), -1, -1, 11, { fill: '#fff' }); ctx.restore(); } if (dr && c.mood === 'angry' && Math.random() < .2) spark(x + 18, y - 90, 1, ['#fff', '#cfd6da'], { v: 60, T: .4 });
  if (c.st === 'straw' && c.asked) { ctx.globalAlpha = .6 + .4 * Math.sin(clock * 8); el(x, y - 48, 46, 46); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.stroke(); ctx.globalAlpha = 1; }
  if (c.say && c.say.s.trim()) say(c.say.s, x + (c.slot - 1) * -8, Y.tip, { size: 13.5, max: 104, bal: 1, k: (c.say.T - c.say.t) / .16, fill: c.mood === 'angry' || c.mood === 'shout' ? '#ffe3dc' : c.mood === 'happy' ? '#eaffdf' : '#fff' });
}
function leaderDraw() {
  const g = G.grp, x = 195 + (1 - ease(g.x)) * 320, q = g.pat / g.max; ctx.save(); ctx.translate(x, Y.ctr + 27 * Y.k * 1.24); ctx.scale(Y.k * 1.24, Y.k * 1.24); folk(ctx, { ...FOLKS.ol, glasses: 1, hc: '#5b2a1c', t: clock, mood: g.end ? (g.ok ? 'happy' : 'angry') : q < .3 ? 'shout' : q < .6 ? 'angry' : 'smug', talk: g.say ? 1 : 0, armR: -.7 + Math.sin(clock * 9) * .07, armL: -2.5, hold: phone, holdL: g => { g.save(); g.rotate(.1); rr(-9, -30, 18, 32, 1.5, g); ink('#fffef4', 1.8, INK, g); for (let i = 0; i < 6; i++) line([[-6, -26 + i * 4.4], [i % 2 ? 3 : 6, -26 + i * 4.4]], 1.2, i < G.grp.n - G.grp.left ? '#3a9a5a' : '#b06a5a', g); g.restore(); } }); ctx.restore();
  const n = g.n - g.left; for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(278 + (i % 5) * 21 - (i > 4 ? 10 : 0), Y.ctr - 12 - (i > 4 ? 20 : 0)); miniCup(ctx, i % 2 ? '#d9ab78' : '#d3bd4e', .8, 0); ctx.restore(); }
  bar(8, 64, 122, 18, q, q < .3 ? '#ff5b4a' : q < .6 ? '#ffb52e' : '#7ed67a', { label: msg('leaderDraw.format', { n, n1: g.n }) }); if (g.say) say(g.say.s, x + 6, Y.ctr - 51 * Y.k * 1.24, { size: 14, max: 190, dir: 1 });
}
function sticker(c) {
  const x = slotX[c.slot], cur = c === G.cur, o = c.o, w = 124, h = 45, y = Y.ctr + 8 - (cur ? 2 : 0), a = c.st === 'in' ? ease(c.t / .5) : 1; if (c.st === 'straw' && c.asked) { tag(msg('sticker'), x, Y.ctr + 30, 15 + Math.sin(clock * 9), { bg: '#ff5f8f', fill: '#fff', lw: 2.6 }); return; } if (c.st === 'out' || c.st === 'drink' || c.st === 'straw') return; const fit1 = !cur && G.ph === 'catch' && Object.keys(G.cup.n).length && judge(G.cup, o).ready && !o.any, jig = c.knock > 0 ? rnd(-2, 2) : cur && G.chgFx > 0 ? rnd(-3, 3) : 0; ctx.save(); ctx.globalAlpha = a; ctx.translate(x + jig, y);
  if (cur || fit1) { rr(-w / 2 - 4, -4, w + 8, h + 8, 9); ink(fit1 ? '#7ed67a' : '#ffd23f', 2.8); } rr(-w / 2, 0, w, h, 5); ink(c.grp ? '#fff3d0' : o.gift ? '#ffe0ea' : '#fff', cur ? 0 : 2.4); if (!cur && !fit1) { ctx.fillStyle = 'rgba(60,50,40,.13)'; rr(-w / 2, 0, w, h, 5); ctx.fill(); }
  const hid = o.hide && !(cur && G.peek > 0), nm = c.grp ? msg('order.mate', { name: c.mate, drink: o.n }) : o.n; const nx = o.strike || c.pk ? -19 : 0; T(nm, nx, 11, 12.5, { fill: '#6b4a3a', max: w - (nx ? 48 : 10) }); if (o.strike) { line([[nx - 27, 11.5], [nx + 27, 11.5]], 2.2, '#e3362b'); if (!c.pk) T(msg('sticker.2'), 40, 11, 11.5, { fill: '#e3362b' }); } if (c.pk) { rr(w / 2 - 37, 3, 34, 15, 4); ink('#e3362b', 0); T(msg('sticker.3'), w / 2 - 20, 11, 11, { fill: '#fff' }); }
  const t2 = o.any ? msg('sticker.4') : hid ? o.tag : msg('sticker.format', { count: sLab(o), total: iLab(o) }); T(t2, 0, 30, 17, { fill: hid ? '#8a5ad0' : '#2a1712', max: w - 10 }); ctx.restore();
  if (!c.grp) { const q = c.pat / c.max; bar(x - w / 2 + 2, Y.ctr + 57 - (cur ? 1 : 0), w - 4, 7.5, q, q < .25 ? (Math.sin(clock * 16) > 0 ? '#ff3b2f' : '#ffb0a0') : q < .5 ? '#ffb52e' : '#7ed67a'); }
}
// ---------- 紀錄列 ----------
function hud() {
  const L = G.L, h = L.c0 + (L.c1 - L.c0) * clamp(G.t / L.T, 0, 1), hh = Math.floor(h), mm = Math.floor((h - hh) * 60); if(shift){rr(8,10,86,24,12);ink('#4a3630',2.8);T(msg('shift.clock',{n:Math.max(0,Math.ceil(shift.seconds-G.t))}),51,22.5,14,{fill:'#ffd23f',max:80});} else if (L.hell) { rr(8, 10, 86, 24, 12); ink('#4a3630', 2.8); T(msg('hud.format', { count: G.cups + 1 }), 51, 22.5, 15, { fill: '#ffd23f', max: 76 }); } else bar(8, 10, 86, 24, G.t / L.T, G.grp ? '#ff7a2f' : '#5aa5c6', { label: `${hh}:${String(mm).padStart(2, '0')}` });
  rr(100, 10, 82, 24, 12); ink('#4a3630', 2.8); T(shift?shiftLabel():msg('result.cash', { cash: G.cash }), 141, 22.5, 15.5, { fill: '#ffd23f', max: 72 }); const j = G.starT > 0 ? Math.sin(G.starT * 50) * 3 : 0; rr(188, 10, 146, 24, 12); ink(G.stars <= 1.5 && Math.sin(clock * 10) > 0 ? '#a3301f' : '#4a3630', 2.8); starsDraw(204 + j, 22, G.stars, 9.5, 22); T(G.stars.toFixed(1), 318 + j, 22.5, 14); if (G.combo > 1) tag(msg('hud.format.2', { combo: G.combo }), 141, 47, 12, { bg: '#2f7d4f', fill: '#eaffdf', lw: 2 }); scr(() => pauseBtn(OX + 344, 4));
}
// ---------- 杯子旁邊的刻度 ----------
function gauge(k, x, n, tot, lb, max, hid, any) {
  const w = 24, h = 80 * CS, y = Y.rim, c = ITEM[k].c, ch = h / max, over = !any && !hid && n > tot || hid && n > tot, ok = !any && n === tot, fl = Math.sin(clock * 22) > 0; rr(x, y, w, h, 5); ink(ok ? '#d8ffc9' : over ? (fl ? '#ffb0a0' : '#ff6b4a') : '#fffdf0', 2.6); ctx.save(); rr(x, y, w, h, 5); ctx.clip();
  for (let i = 0; i < max; i++) { const cy = y + h - (i + 1) * ch; if (i < n) { ctx.fillStyle = i >= tot && !any ? '#e3362b' : ok ? '#5fcf6a' : c; ctx.fillRect(x, cy, w, ch); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x + 3, cy + 1.5, 4, ch - 3); } else if (!hid && !any && i >= tot) { ctx.fillStyle = 'rgba(160,60,40,.2)'; ctx.fillRect(x, cy, w, ch); } if (!hid && !any && i === n && n === tot - 1 && fl) { ctx.fillStyle = '#ffe27a'; ctx.fillRect(x, cy, w, ch); } ctx.fillStyle = 'rgba(42,23,18,.35)'; ctx.fillRect(x, cy, w, 1.2); }
  ctx.restore(); rr(x, y, w, h, 5); ink(null, 2.6); if (!hid && !any) { const ty = y + h - tot * ch; line([[x - 3, ty], [x + w + 3, ty]], 6, INK); line([[x - 3, ty], [x + w + 3, ty]], 3, ok ? '#5fcf6a' : '#ff3b2f'); }
  const X = x + w / 2, t = any ? msg('gauge') : hid ? msg('gauge.hidden') : lb; ctx.font = `900 13px ${FONT}`; const lw = Math.min(46, ctx.measureText(t).width + 9), lx = clamp(X, lw / 2 + 2, 388 - lw / 2); rr(lx - lw / 2, y - 21, lw, 17, 5); ink(ok ? '#25683a' : '#2a1712', 0); T(t, lx, y - 12, 13, { fill: k === 'ice' ? '#cdefff' : '#ffe27a', max: lw - 4 }); T(any ? String(n) : hid ? String(n) : `${n}/${tot}`, X, y + h + 11, 15.5, { fill: ok ? '#b7f07a' : over ? '#ff8f7a' : '#fff', st: INK, lw: 4 });
}
function gauges() {
  const c = G.cup, o = G.cur && G.cur.o; if (!o || G.ph !== 'catch') return; const m = c.big ? 47 : 37, hid = o.hide && G.peek <= 0, q = Math.min(1, c.born * 6); ctx.globalAlpha = q; const short = (l, v, M) => l && l.length <= 3 ? l : M[v] || (M === SW ? msg('gauges.format', { v }) : msg('gauges.format.2', { v })); gauge('sugar', Math.max(2, c.x - m - 27), c.n.sugar || 0, o.s, short(o.sl, o.s, SW), 10, hid, o.any); gauge('ice', Math.min(364, c.x + m + 3), c.n.ice || 0, o.i, short(o.il, o.i, IC), 6, hid, o.any);
  const L = []; if (!o.any) for (const k of KEYS) { if (k === 'sugar' || k === 'ice') continue; const e = o.exact && o.exact[k], t = e || o.need[k] || 0, n = c.n[k] || 0; if (t) L.push([k, n, t, e ? n > e : 0]); else if (n) L.push([k, n, 0, 1]); }
  L.slice(0, 4).forEach(([k, n, t, bad], i) => { const X = clamp(c.x + (i % 2 ? 1 : -1) * 56, 27, 363), y = Y.cup + 31 + (i >> 1) * 21, ok = !bad && n >= t; rr(X - 25, y - 9.5, 50, 19, 9); ink(bad ? '#ff6b4a' : ok ? '#8fe07f' : '#fff', 2.2); icon(k, X - 14, y, .74); T(bad && !t ? `×${n}` : `${n}/${t}`, X + 8, y + .5, 13.5, { fill: bad ? '#fff' : INK }); }); ctx.globalAlpha = 1;
}
function cupDraw() {
  const c = G.cup, o = G.cur && G.cur.o, sk = G.ph === 'shake', y = Y.cup - (sk ? Math.abs(Math.sin(G.sx * .06)) * 10 : 0) + (1 - back(c.born / .2)) * 60 + (G.ph === 'seal' ? -Math.sin(G.pt / .32 * Math.PI) * 12 : 0); let mood = G.over ? 'dead' : G.red > 0 ? 'shock' : sk ? 'shout' : G.rdy ? 'happy' : G.help ? 'scared' : G.cur && G.cur.pat / G.cur.max < .3 ? 'scared' : 'ok'; if (mood === 'dead') mood = 'sad';
  ctx.save(); ctx.beginPath(); ctx.rect(-OX - 80, 0, VW + 160, Y.desk + 1); ctx.clip(); staff(c.x, Y.desk + 28, { skin: SV.skin, mood, talk: G.me ? 1 : 0, lean: c.tilt, hw: c.big ? 29 : 22 }); ctx.save(); ctx.translate(c.x, y); ctx.rotate(c.tilt + (sk ? G.sx * .012 : 0)); if (G.rdy && G.ph === 'catch') { const q = .5 + .5 * Math.sin(clock * 10); el(0, -98, 46 + q * 6, 13 + q * 3); ctx.fillStyle = `rgba(200,255,150,${.3 + q * .3})`; ctx.fill(); } const w = c.wob * .07; ctx.scale(CS * (1 + w), CS * (1 - w)); cupArt(ctx, c); ctx.restore(); ctx.restore();
  if (G.rdy && G.ph === 'catch') { const b = Math.abs(Math.sin(clock * 6)) * 10; ctx.save(); ctx.translate(c.x, Y.rim - 26 - b); poly([[0, -20], [16, 0], [7, 0], [7, 14], [-7, 14], [-7, 0], [-16, 0]]); ink('#b7f07a', 3); ctx.restore(); }
  if (sk) { const ns = o && o.noshake, X = clamp(c.x, 80, 310); T(ns ? msg('cupDraw') : msg('cupDraw.2'), X, Y.rim - 34, 25 + Math.sin(clock * 20) * 2, { fill: ns ? '#ff8f7a' : '#fff', st: INK, lw: 7 }); bar(X - 52, Y.rim - 18, 104, 12, c.foam, ns ? '#ff5b4a' : c.foam > .8 ? '#ffd23f' : '#fff3d6', { bg: '#5b4a44' }); if (!ns) for (const s of [-1, 1]) { const q = Math.sin(clock * 16) * 6; poly([[c.x + s * (54 + q), Y.cup - 40], [c.x + s * (40 + q), Y.cup - 54], [c.x + s * (40 + q), Y.cup - 26]]); ink('#ffd23f', 3); } }
}
function dark() {
  if (G.dark <= 0) return; const a = Math.min(1, G.dark * 3, (9 - G.dark) * 4) * (Math.sin(clock * 37) > .93 ? .75 : 1), im = bake('hole', 400, 400, g => { const r = g.createRadialGradient(0, 0, 60, 0, 0, 200); r.addColorStop(0, 'rgba(10,14,30,0)'); r.addColorStop(.6, 'rgba(10,14,30,.62)'); r.addColorStop(1, 'rgba(10,14,30,.86)'); g.fillStyle = r; g.fillRect(-200, -200, 400, 400); }, 1), S = 215, x = G.cup.x, y = Y.rim - 20, t = Y.ctr + 62; ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.rect(-OX - bleedX, t, fullWidth, fullHeight); ctx.clip(); ctx.drawImage(im.c, x - S, y - S, S * 2, S * 2); ctx.fillStyle = 'rgba(10,14,30,.86)'; ctx.fillRect(-OX - bleedX - 9, t, fullWidth + 20, y - S - t);
  ctx.fillRect(-OX - bleedX - 9, y + S, fullWidth + 20, fullHeight);
  ctx.fillRect(-OX - bleedX - 9, y - S, x - S + OX + bleedX + 9, S * 2);
  ctx.fillRect(x + S, y - S, fullWidth, S * 2); ctx.restore();
  rr(150, Y.noz + 10, 90, 20, 3); ink('#1f8a4a', 2.4); T(msg('dark'), 195, Y.noz + 20.5, 13, { fill: '#eaffdf' }); for (const s of [-1, 1]) { el(195 + s * 58, Y.noz + 20, 7, 7); ink('#fff8c9', 2.2); }
}
function bossDraw() { const wide = OX > 130, x = wide ? 390 + 92 : 356, s = wide ? 1.5 : 1.02, y = Y.desk + (wide ? 34 : 22), q = Math.sin(clock * 5); ctx.save(); ctx.beginPath(); ctx.rect(-OX, 0, VW, Y.desk); ctx.clip(); ctx.translate(x, y); ctx.scale(-s, s); folk(ctx, { ...FOLKS.boss, half: 1, t: clock, mood: G.help ? 'happy' : G.over ? 'angry' : 'smug', talk: G.bs ? 1 : 0, armR: .1 + q * .12, armL: .9, look: -.4, hold: g => { for (let i = 0; i < 3; i++) { g.save(); g.translate(3 + i * 2, -3 - i * 3); g.rotate(q * .1 * i); cash(g); g.restore(); } } }); ctx.restore(); if (wide) for (let i = 0; i < 3; i++) for (let k = 0; k < 3 + i; k++) { ctx.save(); ctx.translate(390 + 40 + i * 30, Y.desk - 6 - k * 5); ctx.scale(1.2, 1); cash(ctx); ctx.restore(); } if (G.bs && wide) say(G.bs.s, x - 10, Y.desk - 122, { size: 15, max: 170, dir: 1, k: (G.bs.T - G.bs.t) / .15, fill: '#fff3c9' }); }
// 工作台中間的對話：新人或老闆
function deskSay(s, tx, c, k) { const L = bal(s, 13, 112).split('\n'); ctx.font = `900 13px ${FONT}`; const w = Math.min(140, Math.max(...L.map(l => ctx.measureText(l).width)) + 18), h = L.length * 16 + 9, y = Y.desk + 36; ctx.save(); ctx.translate(173, y); ctx.scale(k, k); poly([[tx - 7, -h / 2 + 2], [tx + 2, -h / 2 - 11], [tx + 7, -h / 2 + 2]]); ink(c, 2.4); rr(-w / 2, -h / 2, w, h, 10); ink(c, 2.4); ctx.fillStyle = c; ctx.fillRect(tx - 5, -h / 2 + 1, 10, 4); L.forEach((l, i) => T(l, 0, (i - (L.length - 1) / 2) * 16 + .5, 13, { fill: INK, max: w - 8 })); ctx.restore(); }
function bannerDraw() { const b = G.ban; if (!b) return; const q = b.T - b.t, x = (1 - ease(q / .25)) * 500 - (b.t < .25 ? (1 - b.t / .25) * 600 : 0), y = Y.noz + 36, w = Math.min(VW, 520); ctx.save(); ctx.translate(195 + x, y); ctx.transform(1, 0, -.12, 1, 0, 0); ctx.fillStyle = 'rgba(42,23,18,.86)'; ctx.fillRect(-w / 2 - 20, -4, w + 40, 60); ctx.fillStyle = b.c; ctx.fillRect(-w / 2 - 20, -8, w + 40, 4); ctx.fillRect(-w / 2 - 20, 56, w + 40, 4); ctx.restore(); T(b.s, 195 + x, y + 17, 25, { fill: b.c, st: INK, lw: 6, max: 360 }); T(b.sub, 195 + x, y + 41, 14.5, { w: 700, max: 360 }); }
// ---------- 第一杯的教學：指給你看 ----------
function hand(x, y, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); rr(-6, -26, 12, 34, 6); ink('#ffe0c0', 2.6); rr(-13, -4, 30, 26, 9); ink('#ffe0c0', 2.6); for (const q of [5, 11]) line([[q, -2], [q, 6]], 1.8, 'rgba(90,40,20,.5)'); ctx.fillStyle = '#ffe0c0'; ctx.fillRect(-4.6, -6, 9.2, 9); ctx.restore(); }
function tutor() {
  if (SV.tut >= 2 || G.li || G.n > 2 || G.over || !G.cur) return; const o = G.cur.o, y = Y.noz + (Y.rim - Y.noz) * .44, say1 = s => tag(s, 195, y, 18, { bg: 'rgba(42,23,18,.88)', max: 340 }); if (G.ph === 'catch') {
    if (G.rdy) { say1(msg('tutor')); hand(G.cup.x + 44, Y.cup - 10 - ((clock * 1.4) % 1) * 90); return; } const z = G.noz.find(z => wants(z.k, o) > 0); if (z) { const n = wants(z.k, o); say1(G.t < 3.4 ? msg('tutor.2') : z.k === 'sugar' ? msg('tutor.format', { n }) : z.k === 'ice' ? msg('tutor.format.2', { n }) : msg('tutor.format.3', { n, n1: ITEM[z.k].n })); const b = Math.abs(Math.sin(clock * 6)) * 9; ctx.save(); ctx.translate(z.x, Y.noz + 40 + b); poly([[0, -22], [15, -4], [6, -4], [6, 12], [-6, 12], [-6, -4], [-15, -4]]); ink('#ffd23f', 3); ctx.restore(); if (G.t < 6) hand(173 + Math.sin(clock * 2.6) * 42, Y.desk + 26, 1.05); }
    const r = judge(G.cup, o); if (r.eS > 0 || r.eI > 0 || r.extra) { say1(msg('tutor.3')); }
  } else if (G.ph === 'shake') hand(G.cup.x + 6 + Math.sin(clock * 14) * 36, Y.desk + 22, 1.05);
}
// ---------- 遊戲中 ----------
function playDraw(dt) {
  Bq = []; const id = G.L.id, T0 = clock; shakeOn(); ctx.save(); const streetWidth = Math.ceil(fullWidth);
  const streetHeight = 210 + Math.ceil(bleedY);
  ctx.drawImage(streetBg(id, streetWidth, streetHeight).c, -bleedX, -bleedY, streetWidth, streetHeight); if (Y.ctr > 210) { ctx.fillStyle = id === 'hell' ? '#6b5f78' : '#cfc8b8'; ctx.fillRect(-bleedX, 209, host ? streetWidth : VW, Y.ctr - 208); } ctx.translate(OX, 0);
  crowd(); if (G.grp) leaderDraw(); for (const c of G.cs) customer(c); const sb = shopBg(id); ctx.drawImage(sb.c, -OX - bleedX, 0, sb.w, sb.h); const aw = awning(id); ctx.drawImage(aw.c, -OX - bleedX, 0, host ? streetWidth : aw.w, 64); for (const c of G.cs) sticker(c); bossDraw(); const o = G.cur && G.cur.o, sp = (390 - 100) / (G.noz.length - 1) - 5; G.noz.forEach((z, i) => hopper(z, i, sp, o, clock));
  for (const m of G.mess) { ctx.globalAlpha = Math.min(.9, m.t); icon(m.k, m.x, m.y - 4, .62, m.x); } ctx.globalAlpha = 1;
  const late = Bq.filter(b => b[3].late === 0); Bq = Bq.filter(b => b[3].late !== 0); ctx.save(); ctx.translate(-OX, 0); for (const [s, x, y, q] of late) { ctx.globalAlpha = .92; bubble(s, x + OX, y, q); } ctx.globalAlpha = 1; ctx.restore();
  for (const it of G.it) icon(it.k, it.x, it.y, 1.24, it.k === 'sugar' || it.k === 'milk' ? 0 : it.a); if (G.help) helpHand(G.help, clock); cupDraw(); dark(); bannerDraw(); gauges();
  for (const f of G.fly) { if (f.t > .36) continue; const q = f.t / .36, x = lerp(f.x, slotX[f.c.slot] + 18, q), y = lerp(f.y, Y.ctr - 22, q) - Math.sin(q * Math.PI) * 60, s = lerp(CS, .4, q); ctx.save(); ctx.translate(x, y - 30 * s); ctx.rotate(q * TAU); ctx.scale(s, s); ctx.translate(0, 40); cupArt(ctx, f.cup); ctx.restore(); }
  hud(); if (G.chat) { const q = Math.min(1, (G.chat.T - G.chat.t) * 6, G.chat.t * 6), y = Y.noz + 104 - (1 - q) * 30; ctx.globalAlpha = q; rr(92, y, 290, 40, 10); ink('#fff', 2.8); el(113, y + 20, 13, 13); ink('#7ed67a', 2); T(initials[MATES.indexOf(G.chat.n)], 113, y + 20.5, 14); T(G.chat.n, 134, y + 12, 12, { fill: '#6a5a50', al: 'left' }); T(G.chat.s, 134, y + 28, 16, { fill: '#d9302a', al: 'left', max: 240 }); ctx.globalAlpha = 1; }
  // 工作台上的按鈕
  const has = Object.keys(G.cup.n).length, ct = G.ph === 'catch', rd = G.rdy && ct; scr(() => { button('dump', OX + 8, Y.desk + 11, 92, 44, msg('button.dump'), { fill: '#6d8f9a', dk: '#3d5660', size: 18, off: !ct || !has }); button('send', OX + 246, Y.desk + 11, 136, 44, ct ? (rd ? msg('playDraw') : msg('playDraw.2')) : msg('playDraw.3'), { fill: rd ? (Math.sin(clock * 14) > 0 ? '#5fcf6a' : '#3fae52') : '#b5705a', dk: rd ? '#22643a' : '#6e3a2a', size: rd ? 22 : 17, off: !ct || !has }); });
  if (G.bs && OX <= 130) deskSay(G.bs.s, 52, '#ffe9a8', back((G.bs.T - G.bs.t) / .15)); else if (G.me) deskSay(G.me.s, clamp(G.cup.x - 173, -50, 50), '#fff', back((G.me.T - G.me.t) / .15));  else if (!G.over && G.ph === 'catch') { ctx.globalAlpha = .55; for (const s of [-1, 1]) { poly([[173 + s * 40, Y.desk + 33], [173 + s * 28, Y.desk + 24], [173 + s * 28, Y.desk + 42]]); ctx.fillStyle = '#4a5c60'; ctx.fill(); } ctx.globalAlpha = .95; T(msg('playDraw.4'), 173, Y.desk + 33, 14, { fill: '#24343a' }); ctx.globalAlpha = 1; }
  tutor(); if (G.st) { const q = back((G.st.T - G.st.t) / .25) * Math.min(1, G.st.t * 5), d = ODD.find(d => d.id === G.st.id); ctx.save(); ctx.translate(195, Y.noz + 74); ctx.scale(q, q); rr(-128, -31, 256, 62, 12); ink('#fff6e0', 3.4); ctx.save(); ctx.translate(-94, 0); ctx.rotate(-.2); stampDraw(24); ctx.restore(); T(msg('playDraw.5'), 26, -12, 15, { fill: '#c8352a' }); T(d.n, 26, 11, 16.5, { fill: INK, max: 176 }); ctx.restore(); }
  if (G.over) { ctx.globalAlpha = clamp((1.5 - G.over) * .8, 0, .6); ctx.fillStyle = '#1a0c0a'; fillScreen(-OX - 60, -60, VW + 120, VH + 120); ctx.globalAlpha = 1; T(msg('playDraw.6'), 195, VH * .42, 54 * back((1.5 - G.over) / .3), { fill: '#ff6b4a', st: INK, lw: 14 }); }
  ctx.restore(); for (const [s, x, y, q] of Bq) bubble(q.bal ? bal(s, q.size, q.max) : s, x + OX, y, q.bal ? { ...q, max: 300 } : q); ctx.save(); ctx.translate(OX, 0); fxDraw(); ctx.restore(); shakeOff();
}
const stampDraw = (r, g = ctx) => { el(0, 0, r, r, 0, g); g.strokeStyle = '#d9302a'; g.lineWidth = r * .13; g.stroke(); el(0, 0, r * .8, r * .8, 0, g); g.lineWidth = r * .06; g.stroke(); T(msg('stampdraw'), 0, 0, r * .72, { fill: '#d9302a' }, g); };
// ---------- 標題 ----------
const tCup = { ...newCup(0), tea: '#c98a4e', milk: 2, P: [] }; (() => { const K = ['pearl', 'pearl', 'sugar', 'pearl', 'coco', 'pearl', 'grass', 'sugar', 'pearl', 'ice', 'ice', 'lemon', 'ice']; K.forEach((k, i) => tCup.P.push({ k, x: hs(i) * 30 - 15, y: 8 + i * 5, vx: 0, vy: 0, r: k === 'ice' ? 7.6 : k === 'sugar' ? 4 : k === 'lemon' ? 7.4 : 5 })); })();
// 倒進大杯子的那一道土石流
function avalanche(cy, S) { const top = cy - 80 * S; for (let i = 0; i < 26; i++) { const k = KEYS[(i * 3) % 7], q = (clock * (.75 + hs(i) * .35) + hs(i + 3)) % 1, y = -30 + q * q * (top + 44), x = CX + 38 + (hs(i * 7) - .5) * lerp(230, 110, q); icon(k, x, y, (1.5 + hs(i + 2) * .9) * S / 2.9, clock * (hs(i) - .5) * 7); } for (let i = 0; i < 11; i++) { const k = ['ice', 'pearl', 'lemon', 'pearl', 'ice', 'coco', 'pearl', 'grass', 'ice', 'pearl', 'sugar'][i], a = i / 10; icon(k, CX + 40 + (a - .5) * 150 * (i % 2 ? .6 : 1) * S / 2.9, top + 4 - Math.sin(a * Math.PI) * 26 - (i % 2) * 12 + Math.abs(Math.sin(clock * 7 + i)) * -4, 2.1 * S / 2.9, hs(i) * 6 + Math.sin(clock * 4 + i) * .1); } }
function rain(n, sp, y1, x0, x1) { for (let i = 0; i < n; i++) { const k = KEYS[i % 7], v = sp * (.7 + hs(i + 5) * .6), y = ((clock * v + hs(i) * 900) % (y1 + 80)) - 40, x = x0 + hs(i * 3 + 1) * (x1 - x0); icon(k, x, y, 1.1 + hs(i + 2) * 1.3, clock * (hs(i) - .5) * 5); } }
// 櫃台上一圈一圈的杯底水痕
function ringsBg(c1, c2) { ctx.fillStyle = c1; fillScreen(); ctx.strokeStyle = c2; for (let i = 0, n = Math.ceil(VW * VH / 15000); i < n; i++) { const x = hs(i * 3 + 1) * VW, y = (i + hs(i)) / n * VH, r = 24 + hs(i + 9) * 9; ctx.lineWidth = 5 + hs(i + 4) * 3; ctx.beginPath(); ctx.arc(x, y, r, hs(i) * 6, hs(i) * 6 + 4.4 + hs(i + 1) * 1.8); ctx.stroke(); } }
function titleScene(dt, cy, S) {
  const wide = VW > 560; ctx.fillStyle = '#8ed0b4'; fillScreen(); ctx.fillStyle = '#a9dfc6'; ctx.fillRect(-bleedX, VH * .24, fullWidth, VH * .3); ctx.fillStyle = 'rgba(255,255,255,.62)'; for (let i = 0; i < VW / 120 + 2; i++) { const x = (i * 150 + clock * 7) % (VW + 220) - 110, y = VH * (.17 + hs(i + 2) * .2), q = .8 + hs(i) * .5; for (const [a, b, r] of [[-30, 4, 17], [-6, -6, 23], [22, 0, 19], [42, 6, 12]]) { el(x + a * q, y + b * q, r * q, r * q * .72); ctx.fill(); } } { const im = rowBg(Math.ceil(fullWidth)), gy = cy - 26; ctx.drawImage(im.c, -bleedX, gy - 176, im.w, 190); ctx.fillStyle = '#c9785a'; ctx.fillRect(-bleedX, gy, fullWidth, fullHeight - gy); ctx.fillStyle = '#b5654a'; for (let r = 0, yy = gy; yy < fullHeight - bleedY; r++) { const h = 9 + r * 3; for (let x = (r % 2) * -24 - bleedX; x < fullWidth - bleedX; x += 48) ctx.fillRect(x, yy, 23, h); yy += h; } ctx.fillStyle = '#f0dcc0'; ctx.fillRect(-bleedX, gy - 1, fullWidth, 5); ctx.fillStyle = 'rgba(42,23,18,.6)'; ctx.fillRect(-bleedX, gy - 2, fullWidth, 2); } rain(wide ? 44 : 20, 190, VH, 0, VW); if (wide) titleSides(); avalanche(cy, S); el(CX, cy + 2, 110, 14); ctx.fillStyle = 'rgba(20,40,20,.3)'; ctx.fill(); tCup.wob = .5; tCup.tilt = Math.sin(clock * 1.7) * .04; cupPhys(tCup, Math.min(dt, .03), Math.sin(clock * 3.4) * 900); ctx.save(); ctx.translate(CX + 26, cy); ctx.rotate(.09 + Math.sin(clock * 1.7) * .03); ctx.scale(S, S); cupArt(ctx, tCup, { vec: 1, lw: 1.7 }); ctx.restore();
  // 抱著杯子的新人
  ctx.save(); ctx.translate(CX - 24 * S + Math.sin(clock * 30) * .8, cy + 6); ctx.scale(S * .745, S * .745); ctx.rotate(.07); const sf = SKINS[SV.skin].f; folk(ctx, { skin: '#f6cfa9', bot: 'pants', bc: '#3b4256', shoe: 'shoe', sc: '#fff', ...sf, mood: 'scared', armL: 2.4, armR: -.35, t: clock, look: .5, tilt: -.1 }); line([[12, -38], [34, -44], [58, -42]], 9, INK); line([[12, -38], [34, -44], [58, -42]], 5.8, '#f6cfa9'); el(59, -42, 4.6, 5); ink('#f6cfa9', 2); ctx.restore(); for (let i = 0; i < 3; i++) { const q = (clock * 1.5 + i * .33) % 1, X = CX - 22 * S + (i - 1) * 26, Yy = cy - 54 * S - Math.sin(q * Math.PI) * 26; icon(['sugar', 'ice', 'pearl'][i], X + (i - 1) * q * 34, Yy + q * q * 40, 1.25, q * 6); }
  bubble(words('titleScene')[Math.floor(clock / 2.6) % 4], CX - 30 * S, cy - 58 * S, { size: 5.5 * S, max: 190, dir: -1, k: (clock % 2.6) / .2 });
}
function title(dt) {
  titleT += dt; const L = LEVELS[selL], lk = selL > SV.open; titleScene(dt, VH < 740 ? 446 : 446 + (VH - 740) * .62, VH < 740 ? 2.75 : 3 + Math.min(.4, (VH - 740) * .003));
  { const lines = msg('title.logo').split('\n'), two = lines.length > 1; lines.forEach((l, i) => logo(l, CX, two ? 46 + i * 56 : 74, two ? 58 : 82, titleT, { fill: '#ffd23f', mid: '#fffdf0', edge: '#1f4a30', max: Math.min(VW - 26, 420) })); } tag(msg('title.2'), CX, 143, 17, { bg: '#c8352a', fill: '#fff', lw: 2.6 });
  const y = VH - 226, w = 270; panel(CX - w / 2, y, w, 78, { fill: lk ? '#cfc8b8' : '#fff9e6' }); T(lk ? msg('locked') : L.n, CX, y + 21, 22, { fill: lk ? '#7a6f64' : INK, max: w - 20 }); T(lk ? msg('title.format', { n: LEVELS[selL - 1].n }) : L.sub, CX, y + 43, 13, { fill: '#6b5a50', w: 700, max: w - 20 }); if (!lk) { const m = SV.medal[L.id] || 0, b = SV.best[L.id]; T(b ? msg('title.format.2', { b }) : msg('title.3'), CX - 34, y + 63, 13, { fill: '#c8352a' }); for (let i = 0; i < 3; i++) { ctx.save(); ctx.globalAlpha = i < m ? 1 : .22; ctx.translate(CX + 40 + i * 20, y + 67); ctx.scale(.62, .62); miniCup(ctx, i < m ? '#d9ab78' : '#ccc', 1, 0); ctx.restore(); } }
  button('prev', CX - w / 2 - 48, y + 14, 44, 50, '◀', { fill: '#fff3d6', dk: '#b59a6a', col: INK, nost: 1, off: selL === 0 }); button('next', CX + w / 2 + 4, y + 14, 44, 50, '▶', { fill: '#ffd23f', dk: '#b5801a', col: INK, nost: 1, off: selL === 3 });
  button('go', CX - 174, VH - 138, 170, 58, L.hell && !lk ? msg('title.4') : msg('title.5'), { size: 27, off: lk, fill: L.hell ? '#e3362b' : '#ff7a2f', dk: L.hell ? '#8a1a14' : '#a33a12' }); button('shift', CX + 4, VH - 138, 170, 58, msg('shift.title'), {size:22,fill:'#2fae7a',dk:'#176044'}); const bw = 112; button('home', CX - 178, VH - 68, bw, 42, msg('button.home'), { fill: '#8a7078', dk: '#54424a', size: 15.5 }); button('card', CX - 56, VH - 68, bw, 42, msg('title.format.3', { count: stampN(), length: ODD.length }), { fill: '#c94a78', dk: '#7a2648', size: 15.5 }); button('sound', CX + 66, VH - 68, bw, 42, SV.sound ? msg('title.6') : msg('title.7'), { fill: '#4a90d9', dk: '#26578c', size: 15.5 });
}
function titleSides() { const b = VH * .93; for (let i = 0; i < 4; i++) { const x = CX - 262 - i * 92; if (x < -30) break; const f = [FOLKS.ama, FOLKS.office, FOLKS.rider, FOLKS.girl][i]; ctx.save(); ctx.translate(x, b + (i % 2) * 14); ctx.scale(2, 2); folk(ctx, { ...f, t: clock + i, mood: ['angry', 'shout', 'angry', 'ok'][i], armR: i === 1 ? -1.2 + Math.sin(clock * 9) * .2 : i === 0 ? -.5 : undefined, talk: Math.floor(clock / 2) % 4 === i ? 1 : 0, hold: i === 1 ? phone : undefined }); ctx.restore(); } const q = Math.floor(clock / 2) % 4, x = CX - 262 - q * 92; if (x > 0) bubble(words('titleSides')[q], x, b - 158 + (q % 2) * 14, { size: 16, k: (clock % 2) / .2 }); const X = CX + 300; if (X < VW) { ctx.save(); ctx.translate(X, b + 6); ctx.scale(-2.5, 2.5); folk(ctx, { ...FOLKS.boss, mood: 'smug', t: clock, armR: .1 + Math.sin(clock * 5) * .12, talk: Math.floor(clock / 3) % 2, hold: g => { for (let i = 0; i < 4; i++) { g.save(); g.translate(3 + i * 2, -3 - i * 3); cash(g); g.restore(); } } }); ctx.restore(); if (Math.floor(clock / 3) % 2) bubble(SAY.boss[Math.floor(clock / 6) % SAY.boss.length], X, b - 196, { size: 17 }); } }
// ---------- 集點卡 ----------
function cardUI() {
  ringsBg('#b94a72', '#c95d84'); logo(msg('cardUI.logo'), CX, 44, 42, 9, { fill: '#ffd23f', mid: '#fff', edge: '#6a1f3c', ...{} }); const W = 374, x0 = CX - W / 2, n = stampN(), y0 = 78, ch = clamp((VH - 262) / 6, 58, 84); panel(x0, y0, W, ch * 6 + 14, { fill: '#fff6e0' });
  ODD.forEach((d, i) => { const x = x0 + 8 + (i % 4) * 90, y = y0 + 7 + (i / 4 | 0) * ch, on = SV.stamps[d.id]; rr(x + 2, y + 2, 84, ch - 6, 7); ink(on ? '#fff' : '#eadfc4', 1.8, on ? '#c8352a' : '#b8a98a'); if (on) { ctx.save(); ctx.globalAlpha = .3; ctx.translate(x + 44, y + ch / 2 - 1); ctx.rotate(-.25 + hs(i) * .5); stampDraw(ch * .39); ctx.restore(); const L = bal(d.n, 13.5, 66).split('\n'); L.slice(0, 2).forEach((l, q) => T(l, x + 44, y + ch / 2 - 1 + (q - (Math.min(2, L.length) - 1) / 2) * 17, 13.5, { fill: INK, max: 78 })); } else { T(msg('cardUI'), x + 44, y + ch / 2 - 6, 20, { fill: '#b8a98a' }); T(LEVELS[d.lv].n, x + 44, y + ch - 17, 12, { fill: '#665838', w: 700 }); } });
  const y = y0 + ch * 6 + 24, s = SKINS[cardSel], own = n >= s.c, use = SV.skin === cardSel; panel(x0, y, W, 92, { fill: own ? '#fff9e6' : '#d8cdb8' }); ctx.save(); ctx.translate(x0 + 84, y + 84); ctx.scale(1.02, 1.02); if (!own) ctx.globalAlpha = .45; folk(ctx, { skin: '#f6cfa9', bot: 'pants', bc: '#3b4256', shoe: 'shoe', sc: '#fff', ...s.f, mood: own ? 'happy' : 'ok', t: clock }); ctx.restore(); T(own ? s.n : msg('cardUI.2'), x0 + 206, y + 20, 18, { fill: INK, max: 160 }); T(own ? s.d : msg('cardUI.format', { c: s.c, total: s.c - n }), x0 + 206, y + 41, 12, { fill: '#6b5a50', w: 700, max: 170 }); if (own) button('wear', x0 + 146, y + 53, 120, 30, use ? msg('cardUI.3') : msg('cardUI.4'), { size: 15, off: use, fill: '#3f9a5a', dk: '#22643a', r: 10 }); button('sp', x0 + 6, y + 22, 44, 48, '◀', { fill: '#fff3d6', dk: '#b59a6a', col: INK, nost: 1 }); button('sn', x0 + W - 50, y + 22, 44, 48, '▶', { fill: '#ffd23f', dk: '#b5801a', col: INK, nost: 1 });
  button('back', CX - 90, Math.min(VH - 56, y + 104), 180, 46, msg('button.back'), { fill: '#ff7a2f' });
}
let cardSel = 0;
// ---------- 結算：貼在杯子上的標籤 ----------
function result(dt) {
  if(shift){
    ringsBg(R.win?'#6fbf86':'#8f7a78',R.win?'#82cc97':'#a18c89');
    panel(CX-172,VH*.22,344,240,{fill:'#fffdf0'});
    T(msg(R.win?'shift.clear':'shift.fail'),CX,VH*.22+38,33,{fill:R.win?'#176044':'#c8202f',max:310});
    T(msg('shift.'+shift.kind,{n:R.value,goal:shift.goal}),CX,VH*.22+104,26,{fill:INK,max:310});
    T(msg('shift.clock',{n:Math.max(0,shift.seconds-R.time)}),CX,VH*.22+154,20,{fill:INK});
    T(msg('shift.clears',{n:shiftSave.clears}),CX,VH*.22+205,22,{fill:'#176044'});
    button('again',CX-174,VH-155,170,58,msg('shift.retry'),{size:22});
    button('shift',CX+4,VH-155,170,58,msg('shift.new'),{size:22,fill:'#2fae7a',dk:'#176044'});
    button('title',CX-118,VH-84,236,52,msg('button.home'),{size:22,fill:'#7a5a8a',dk:'#4a3258'});return;
  }
  resT += dt; const id = LEVELS[R.li].id, t = clock - R.at, w = 312, x = CX - w / 2, yo = Math.max(0, VH - 740) * .25, y = 62 + yo, h = 366; ringsBg(R.win ? '#6fbf86' : '#8f7a78', R.win ? '#82cc97' : '#a18c89'); if (R.win) rain(VW > 560 ? 26 : 10, 120, VH, 0, VW);
  // 杯子本人
  ctx.save(); const k = back(t / .3), cw = Math.min(190, VW / 2 + 6); ctx.translate(CX, yo); line([[60, 40], [84, -60]], 26, INK); line([[60, 40], [84, -60]], 19, '#ff5f8f'); poly([[-cw, 34], [cw, 34], [cw - 26, 580], [-cw + 26, 580]]); ink('rgba(255,255,255,.55)', 5); poly([[-cw + 7, 120], [cw - 7, 120], [cw - 29, 576], [-cw + 29, 576]]); ctx.fillStyle = R.win ? '#d9a566' : '#a98a6a'; ctx.fill(); for (let i = 0; i < 26; i++) { const px = -cw + 44 + hs(i) * (cw * 2 - 88), py = 560 - hs(i + 40) * 100; icon(i % 5 ? 'pearl' : 'sugar', px, py, 1.7); } rr(-cw - 8, 20, cw * 2 + 16, 20, 7); ink('#ffd23f', 4); ctx.restore();
  ctx.save(); ctx.translate(CX, y + h / 2); ctx.rotate((1 - Math.min(1, t * 4)) * .3 - .012); ctx.scale(k, k); ctx.translate(-CX, -y - h / 2); rr(x + 3, y + 5, w, h, 9); ctx.fillStyle = 'rgba(30,12,6,.35)'; ctx.fill(); rr(x, y, w, h, 9); ink('#fffefa', 3); const LX = x + 16, RX = x + w - 16; T(R.li ? msg('board.note') : msg('result'), LX, y + 19, 13, { al: 'left', fill: '#6b5a50' }); T(msg('result.format', { no: R.no }), RX, y + 19, 13, { al: 'right', fill: '#6b5a50' }); line([[LX, y + 32], [RX, y + 32]], 2, INK); T(LEVELS[R.li].n, LX, y + 53, 24, { al: 'left', fill: INK, max: 152 }); T(R.win ? msg('result.2') : LEVELS[R.li].hell ? msg('result.format.2', { count: Math.floor(R.t / 60), total: Math.floor(R.t % 60) }) : msg('result.3'), RX, y + 53, 16, { al: 'right', max: 118, fill: R.win ? '#2f7d4f' : '#c8352a' });
  const sug = R.pr >= .9 ? msg('result.4') : R.pr >= .65 ? msg('result.5') : R.pr >= .4 ? msg('result.6') : msg('result.7'), ic = R.gone ? msg('result.format.3', { gone: R.gone }) : msg('result.8'); T(sug, LX, y + 82, 20, { al: 'left', fill: INK, max: 150 }); T(ic, RX, y + 82, 17, { al: 'right', fill: '#3a78a8', max: 134 }); for (let i = 0; i < 26; i++) line([[LX + i * 11, y + 98], [LX + i * 11 + 6, y + 98]], 1.6, '#b8a98a');
  const rows = [[msg('result.9'), (R.rec ? msg('result.format.4', { cash: R.cash }) : msg('result.cash', { cash: R.cash })), R.rec ? '#d9302a' : INK], [msg('result.10'), msg('result.format.5', { perf: R.perf, cups: R.cups }), INK], [msg('result.11'), msg('result.format.6', { bad: R.bad }), INK], [msg('result.12'), msg('result.format.7', { dump: R.dump }), INK]]; rows.forEach(([a, b, c], i) => { const Yy = y + 117 + i * 22; if (t < .25 + i * .12) return; T(a, LX, Yy, 15, { al: 'left', fill: '#6b5a50' }); T(b, RX, Yy, 16, { al: 'right', fill: c, max: 190 }); });
  if (t > .75) { const q = back((t - .75) / .25); ctx.save(); ctx.translate(CX, y + 222); ctx.scale(q, q); ctx.rotate(-.02); rr(-w / 2 + 14, -22, w - 28, 44, 8); ink(R.win ? '#ffd23f' : '#ffd9ce', 2.6); T(msg('result.13'), -w / 2 + 38, 0, 13, { fill: '#6f4410' }); T(R.rank, 14, 1, 21, { fill: '#a82f1f', max: w - 92 }); ctx.restore(); } const s = R.sayT[0].length ? R.sayT[0] : R.sayT; const l1 = Array.isArray(s) ? s[0] : s, l2 = Array.isArray(s) ? s[1] : R.sayT[1]; T(l1, CX, y + (l2 ? 259 : 266), 14.5, { fill: INK, max: w - 24 }); if (l2) T(l2, CX, y + 279, 14.5, { fill: INK, max: w - 24 });
  for (let i = 0, bx = LX; i < 46 && bx < RX - 104; i++) { const bw = 1 + (hs(i + R.no) * 3 | 0); ctx.fillStyle = INK; ctx.fillRect(bx, y + 297, bw, 30); bx += bw + 1.6 + hs(i * 3) * 2; } for (let i = 0; i < 3; i++) { ctx.save(); ctx.globalAlpha = i < R.medal ? 1 : .2; ctx.translate(RX - 78 + i * 32, y + 318); const m = i < R.medal ? back((t - .9 - i * .15) / .2) : 1; ctx.scale(m, m); miniCup(ctx, i < R.medal ? '#d9ab78' : '#ccc', 1, 1); ctx.restore(); } T(R.open ? msg('result.format.8', { open: R.open }) : R.newSt ? msg('result.format.9', { newSt: R.newSt }) : msg('result.14'), CX, y + 347, 14, { fill: R.open ? '#d9302a' : R.newSt ? '#c94a78' : '#6f6052' }); ctx.restore();
  // 一星評論
  const ry = y + h + 12, rh = 56; R.rev.slice(0, VH > 800 ? 3 : 2).forEach((r, i) => { const q = ease((t - 1 - i * .25) / .25); if (q <= 0) return; const Yy = ry + i * (rh + 7), ww = Math.min(356, VW - 20); ctx.save(); ctx.translate((1 - q) * 300, 0); rr(CX - ww / 2, Yy, ww, rh, 10); ink('#fff', 2.8); el(CX - ww / 2 + 25, Yy + rh / 2, 15, 15); ink(['#7ed6a0', '#ffb52e', '#8fb8f0'][i], 2.2); T(msg('review.avatar', { initial: [...r.n.replaceAll('［', '')][0] }), CX - ww / 2 + 25, Yy + rh / 2 + .5, 15, { st: INK, lw: 3.4 }); T(r.n, CX - ww / 2 + 48, Yy + 14, 12, { al: 'left', fill: '#6b5a50', max: 170 }); starsDraw(CX + ww / 2 - 78, Yy + 14, 1, 6, 14); const L = wrapText(r.s, 14, ww - 62, 900); if (L.length > 1) L.slice(0, 2).forEach((l, q) => T(l, CX - ww / 2 + 48, Yy + 30 + q * 15, 13, { al: 'left', fill: INK, max: ww - 60 })); else T(r.s, CX - ww / 2 + 48, Yy + 36, 15, { al: 'left', fill: INK, max: ww - 60 }); ctx.restore(); });
  const by = Math.min(VH - 122, Math.max(VH - 122, ry + 2 * (rh + 7) + 2)), nx = R.win && R.li < 3; if (nx) { button('again', CX - 168, by, 150, 52, msg('button.again'), { fill: '#3f9a5a', dk: '#22643a' }); button('nextL', CX - 8, by, 176, 52, msg('button.nextL'), { size: 21 }); } else button('again', CX - 130, by, 260, 54, R.win ? msg('result.15') : msg('result.16'), { size: 24 }); button('title', CX - 168, by + 62, 150, 44, msg('button.title'), { fill: '#8a7078', dk: '#54424a', size: 17 }); button('card', CX - 8, by + 62, 176, 44, msg('result.format.10', { count: stampN(), length: ODD.length }), { fill: '#c94a78', dk: '#7a2648', size: 17 });
}
// ---------- 主迴圈 ----------
function frame(dt) {
  const language = document.getElementById('language');
  if (language) {
    language.hidden = mode !== 'title' || !language.lang;
    // 直向時標題字佔滿上緣，切換鈕放到副標下面
    language.style.top = insetTop + (VW > 760 ? 8 : 168 * SC) + 'px';
  }

  clock += dt; OX = CX - 195; const g = paused ? 0 : fxStep(dt); A.play(mode === 'play' ? (G.L.hell ? SONGS.hell : G.grp ? SONGS.group : SONGS.play) : SONGS.title); A.mute(!!SV.sound && !(paused && 0));
  if (mode === 'play') { if (!paused) { if (G.ph === 'catch') { const v = (KEY.ArrowRight || KEY.d ? 1 : 0) - (KEY.ArrowLeft || KEY.a ? 1 : 0); if (v) G.tx += v * 520 * dt; } if (g > 0) step(g); } if (mode === 'play') playDraw(dt); else result(dt); if (paused) { pauseUI(shift?msg('shift.title'):msg('frame'), shift?shiftLabel():G.cur ? msg('frame.2') : msg('frame.3'), SV.sound); } } else if (mode === 'title') title(dt); else if (mode === 'card') cardUI(); else if (mode === 'result') { result(dt); fxDraw(); }
}
const start = i => { endShift();newRun(i); smp = []; sfx('ready'); };
function onUI(id) {
  if (host && id === 'home') {
    if (mode === 'title') host.exit();
    return;
  }
  if (id === 'card') covered = mode;
  if (id === 'send') { if (!send(false)) send(true); return; } if (id === 'dump') return dumpCup(); if (id === 'pause') { paused = true; sfx('click'); return; } sfx('click');
  if (id === 'shift') startShift(true); else if (id === 'go') start(selL); else if (id === 'prev') selL = Math.max(0, selL - 1); else if (id === 'next') selL = Math.min(3, selL + 1); else if (id === 'home') goHome(); else if (id === 'sound') { SV.sound = SV.sound ? 0 : 1; campaignSave.sound=SV.sound;campaignSave.save(); } else if (id === 'card') { mode = 'card'; cardSel = SV.skin; } else if (id === 'back' || id === 'title' || id === 'quit') { endShift();mode = 'title'; paused = false; titleT = 0; selL = Math.min(R && R.open ? SV.open : SV.lv, SV.open); FX.p = []; FX.f = []; } else if (id === 'sp') cardSel = (cardSel + SKINS.length - 1) % SKINS.length; else if (id === 'sn') cardSel = (cardSel + 1) % SKINS.length; else if (id === 'wear') { SV.skin = cardSel; SV.save(); sfx('stamp'); } else if (id === 'again') {if(shift)startShift(false);else start(G.li);} else if (id === 'nextL') start(Math.min(3, R.li + 1)); else if (id === 'resume') paused = false;
}
function onDown(x, y) {
  lastX = x; if (mode !== 'play' || paused) return; const f = x - OX; smp = [[clock, x, y]]; D0 = { x, y, t: clock };
  if (y > Y.ctr - 78 && y < Y.ctr + 66) { const c = G.cs.find(c => Math.abs(slotX[c.slot] - f) < 63 && c.st !== 'out'); if (c) { if (c.st === 'straw') { giveStraw(c); D0 = null; } else if ((c.st === 'wait' || c.st === 'in') && c !== G.cur && G.ph === 'catch') { setCur(c); ready(); sfx('click'); G.chgFx = .25; pop(msg('onDown'), slotX[c.slot], Y.ctr + 30, '#ffd23f', 17); D0 = null; } } }
}
function onMove(x, y) {
  const dx = x - lastX; lastX = x; if (mode !== 'play' || paused || !G) return; if (G.ph === 'shake') { shakeMove(dx); smp = []; return; } if (G.ph !== 'catch') return; if (PTR.down) { G.tx = clamp(G.tx + dx * 1.15, 40, 350); smp.push([clock, x, y]); while (smp.length > 1 && clock - smp[0][0] > .17) smp.shift(); const a = smp[0], up = a[2] - y; if (up > 38 && up > Math.abs(x - a[1]) * 1.15 && G.rdy) { smp = [[clock, x, y]]; send(false); } } else G.tx = x - OX;
}
function onUp(x, y) { if (mode !== 'play' || paused || !D0) return; const f = x - OX; if (Math.hypot(x - D0.x, y - D0.y) < 12 && clock - D0.t < .3 && Math.abs(f - G.cup.x) < 50 && y > Y.rim - 24 && G.rdy) send(false); D0 = null; }
function onDown2(x, y) { if (mode === 'play' && !paused && G.rdy) send(false); }
function onKey(k) {
  if (mode === 'title') { if (k === 'Enter' || k === ' ') { if (selL <= SV.open) onUI('go'); return true; } if (k === 'ArrowLeft') { onUI('prev'); return true; } if (k === 'ArrowRight') { onUI('next'); return true; } return false; }
  if (mode === 'result') { if (clock - R.at > .5 && (k === 'Enter' || k === ' ')) { onUI(!shift && R.win && R.li < 3 ? 'nextL' : 'again'); return true; } if (k === 'Escape') { onUI('title'); return true; } return false; } if (mode === 'card') { if (k === 'Escape' || k === 'Enter') { onUI('back'); return true; } return false; }
  if (k === 'Escape' || k === 'p' || k === 'P') { paused = !paused; return true; } if (paused) return false; if (k === 'ArrowLeft' || k === 'a') { shakeMove(-68); return true; } if (k === 'ArrowRight' || k === 'd') { shakeMove(68); return true; } if (k === 'ArrowUp' || k === ' ' || k === 'w') { send(false); return true; } if (k === 'Enter') { send(true); return true; } if (k === 'ArrowDown' || k === 'x' || k === 's') { dumpCup(); return true; } const n = '123'.indexOf(k); if (n >= 0 && k) { onDown(OX + slotX[n], Y.ctr + 20); D0 = null; return true; } return false;
}
function onHide() { if (mode === 'play' && !G.over && !G.win) paused = true; }
A.on = !!SV.sound;
boot();
const BTN = { mat: 'jelly', q: ['#4c7f74', '#27493f'], main: ['#ff7a2f', '#a33a12'] }; // 按鈕的材質和安靜色，見 kit.js

})();
