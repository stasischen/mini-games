"use strict";(function startSeaSurvivor() {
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
const zhReady=()=>window.MGI18N?.contentVersions?.['sea-survivor.zh-Hant']==='equipment-1';
const enReady=()=>window.MGI18N?.lang!=='en'||MGI18N.contentVersions?.['sea-survivor.en']==='equipment-1';
if (!window.MGI18N?.has('sea-survivor') || MGI18N.boardLabels !== 'sea-survivor' || !MGI18N.has('score') || !zhReady() || !enReady()) {
  if (document.readyState !== 'loading') return mgLoadFailed();
  window.pestPending=true;
  if (!window.MGI18N) document.write('<script src="../../i18n.js"><\/script>');
  if (!window.MGI18N?.has('score')) document.write('<script src="../../lang/score/zh-Hant.js"><\/script>');
  if (!window.MGI18N?.has('sea-survivor') || MGI18N.boardLabels !== 'sea-survivor' || !zhReady()) document.write('<script src="lang/zh-Hant.js?v=20261228aa"><\/script>');
  if(!enReady())document.write('<script src="lang/en.js?v=20261228aa"><\/script>');
  document.addEventListener('DOMContentLoaded', startSeaSurvivor, { once: true });
  return;
}
window.pestPending=false;window.pestTrials=true;
const { t: tr, get: words } = MGI18N;
// English wraps by word; Traditional Chinese drawing is unchanged.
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
    if (mode === 'level') return 'play';
    return mode === 'shop' ? 'title' : mode;
  },
  pause() {
    if (mode !== 'play' || paused) return false;
    onUI('pause');
    return paused;
  }
};
if (host) window.addEventListener('cabinetinsets', fit);

function fillScreen() {
  ctx.fillRect(-bleedX, -bleedY, fullWidth, fullHeight);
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
  // Paused and result frames have zero camera easing time after rotation.
  if (host) cam.g = null;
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

// 牠會飛！ 資料：關卡、武器、台詞都在這裡，改字改數字就好
const TAU = Math.PI * 2;
const INK = '#2a1712';
// ---------- 武器：每級一列 ----------
const WEAPONS = {
  slipper: { n: tr('WEAPONS.slipper.n'), d: words('WEAPONS.slipper.d'), evo: 'clog', pair: 'drink',
    lv: [{ dmg: 15, n: 1, cd: .5, pierce: 0 }, { dmg: 15, n: 2, cd: .58, pierce: 0 }, { dmg: 18, n: 2, cd: .66, pierce: 1 }, { dmg: 20, n: 3, cd: .62, pierce: 1 }, { dmg: 25, n: 4, cd: .56, pierce: 2 }] },
  duster: { n: tr('WEAPONS.duster.n'), d: words('WEAPONS.duster.d'), evo: 'hanger', pair: 'soup',
    lv: [{ dmg: 9, n: 2, r: 58, sp: 2.7 }, { dmg: 11, n: 3, r: 62, sp: 2.9 }, { dmg: 14, n: 3, r: 68, sp: 3.4 }, { dmg: 17, n: 4, r: 74, sp: 3.7 }, { dmg: 21, n: 5, r: 80, sp: 4.2 }] },
  racket: { n: tr('WEAPONS.racket.n'), d: words('WEAPONS.racket.d'), evo: 'hv', pair: 'fan',
    lv: [{ dmg: 15, c: 3, cd: 1.35, r: 165 }, { dmg: 18, c: 4, cd: 1.25, r: 170 }, { dmg: 24, c: 5, cd: 1.15, r: 180 }, { dmg: 28, c: 7, cd: 1.05, r: 190 }, { dmg: 36, c: 9, cd: .95, r: 205 }] },
  coil: { n: tr('WEAPONS.coil.n'), d: words('WEAPONS.coil.d'), evo: 'incense', pair: 'amulet',
    lv: [{ dps: 10, r: 66 }, { dps: 14, r: 76 }, { dps: 20, r: 84 }, { dps: 26, r: 94 }, { dps: 34, r: 106 }] },
  spray: { n: tr('WEAPONS.spray.n'), d: words('WEAPONS.spray.d'), evo: 'fog', pair: 'mask',
    lv: [{ dps: 34, len: 120, t: .8, cd: 2.6 }, { dps: 42, len: 130, t: 1.05, cd: 2.5 }, { dps: 58, len: 138, t: 1.1, cd: 2.4 }, { dps: 68, len: 160, t: 1.2, cd: 2.2 }, { dps: 90, len: 175, t: 1.5, cd: 2.1 }] },
  trap: { n: tr('WEAPONS.trap.n'), d: words('WEAPONS.trap.d'), evo: 'mansion', pair: 'vacuum',
    lv: [{ n: 1, cap: 5, cd: 5, dmg: 50 }, { n: 2, cap: 5, cd: 4.4, dmg: 60 }, { n: 2, cap: 8, cd: 4, dmg: 80 }, { n: 3, cap: 8, cd: 3.6, dmg: 100 }, { n: 4, cap: 10, cd: 3, dmg: 130 }] },
  gecko: { n: tr('WEAPONS.gecko.n'), d: words('WEAPONS.gecko.d'), evo: 'gang', pair: 'steps',
    lv: [{ dmg: 24, cd: 1.2, r: 120, n: 1 }, { dmg: 30, cd: 1.1, r: 145, n: 1 }, { dmg: 36, cd: .85, r: 150, n: 1 }, { dmg: 42, cd: .8, r: 165, n: 2 }, { dmg: 52, cd: .62, r: 180, n: 2 }] },
};
// 滿級武器＋對應的小物＝合體
const EVOS = {
  clog: { n: tr('EVOS.clog.n'), d: tr('EVOS.clog.d'), lv: { dmg: 58, n: 4, cd: .5, pierce: 9 } },
  hanger: { n: tr('EVOS.hanger.n'), d: tr('EVOS.hanger.d'), lv: { dmg: 36, n: 7, r: 92, sp: 5.2 } },
  hv: { n: tr('EVOS.hv.n'), d: tr('EVOS.hv.d'), lv: { dmg: 58, c: 18, cd: .8, r: 260 } },
  incense: { n: tr('EVOS.incense.n'), d: tr('EVOS.incense.d'), lv: { dps: 62, r: 150 } },
  fog: { n: tr('EVOS.fog.n'), d: tr('EVOS.fog.d'), lv: { dps: 130, len: 230, t: 2.4, cd: 2.2 } },
  mansion: { n: tr('EVOS.mansion.n'), d: tr('EVOS.mansion.d'), lv: { n: 5, cap: 22, cd: 2.4, dmg: 240 } },
  gang: { n: tr('EVOS.gang.n'), d: tr('EVOS.gang.d'), lv: { dmg: 62, cd: .5, r: 200, n: 3 } },
};
const PASSIVES = {
  drink: { n: tr('PASSIVES.drink.n'), d: tr('PASSIVES.drink.d') },
  soup: { n: tr('PASSIVES.soup.n'), d: tr('PASSIVES.soup.d') },
  fan: { n: tr('PASSIVES.fan.n'), d: tr('PASSIVES.fan.d') },
  amulet: { n: tr('PASSIVES.amulet.n'), d: tr('PASSIVES.amulet.d') },
  mask: { n: tr('PASSIVES.mask.n'), d: tr('PASSIVES.mask.d') },
  vacuum: { n: tr('PASSIVES.vacuum.n'), d: tr('PASSIVES.vacuum.d') },
  steps: { n: tr('PASSIVES.steps.n'), d: tr('PASSIVES.steps.d') },
};
// ---------- 蟲 ----------
const BUGS = {
  baby: { n: tr('BUGS.baby.n'), hp: 9, sp: 88, dmg: 7, r: 9, xp: 1 },
  big: { n: tr('BUGS.big.n'), hp: 34, sp: 72, dmg: 11, r: 15, xp: 2 },
  ant: { n: tr('BUGS.ant.n'), hp: 5, sp: 62, dmg: 4, r: 6, xp: 1 },
  mosq: { n: tr('BUGS.mosq.n'), hp: 12, sp: 128, dmg: 6, r: 8, xp: 1, fly: 1 },
  term: { n: tr('BUGS.term.n'), hp: 7, sp: 135, dmg: 4, r: 8, xp: 1, fly: 1 },
  mama: { n: tr('BUGS.mama.n'), hp: 170, sp: 46, dmg: 15, r: 21, xp: 8 },
  tank: { n: tr('BUGS.tank.n'), hp: 120, sp: 58, dmg: 16, r: 19, xp: 5 },
  egg: { n: tr('BUGS.egg.n'), hp: 40, sp: 0, dmg: 0, r: 11, xp: 2 },
};
// ---------- 三個家 ----------
const STAGES = [
  { id: 'flat', n: tr('STAGES.n'), sub: tr('STAGES.sub'), w: 860, h: 1120, boss: 'uncle', bossAt: 180, hp: .9, rate: .94, cap: 80, grow: .0062,
    ev: [[62, 'mosq'], [84, 'term'], [118, 'mama'], [138, 'laya'], [160, 'fly3']] },
  { id: 'roof', n: tr('STAGES.n.2'), sub: tr('STAGES.sub.2'), w: 920, h: 1060, boss: 'lord', bossAt: 205, hp: 1.15, rate: 1.1, cap: 100, grow: .0075, rain: 1,
    ev: [[40, 'mosq'], [66, 'term'], [92, 'mama'], [110, 'laya'], [126, 'fly3'], [146, 'term'], [172, 'mama2']] },
  { id: 'home', n: tr('STAGES.n.3'), sub: tr('STAGES.sub.3'), w: 960, h: 1080, boss: 'ancestor', bossAt: 220, hp: 1.35, rate: 1.22, cap: 120, grow: .009,
    ev: [[30, 'mosq'], [52, 'dark'], [80, 'mama2'], [100, 'laya'], [118, 'fly3'], [140, 'term'], [166, 'mama2'], [188, 'dark'], [200, 'fly3']] },
  { id: 'hell', n: tr('STAGES.n.4'), sub: tr('STAGES.sub.4'), w: 920, h: 1060, boss: '', bossAt: 1e9, hp: 1.6, rate: 1.45, cap: 150, grow: .016, rain: 1, dark: 1, map: 'roof',
    ev: [[20, 'mosq'], [40, 'fly3'], [60, 'mama2'], [80, 'term'], [100, 'uncle'], [130, 'laya'], [150, 'fly3'], [175, 'lord'], [210, 'mama2'], [230, 'term'], [260, 'ancestor']], loop: 260 },
];
const BOSSES = {
  uncle: { n: tr('BOSSES.uncle.n'), tag: tr('BOSSES.uncle.tag'), hp: 1900, sp: 66, dmg: 18, r: 44,
    say: words('BOSSES.uncle.say'), die: tr('BOSSES.uncle.die') },
  lord: { n: tr('BOSSES.lord.n'), tag: tr('BOSSES.lord.tag'), hp: 3500, sp: 72, dmg: 20, r: 46,
    say: words('BOSSES.lord.say'), die: tr('BOSSES.lord.die') },
  ancestor: { n: tr('BOSSES.ancestor.n'), tag: tr('BOSSES.ancestor.tag'), hp: 5600, sp: 78, dmg: 23, r: 50,
    say: words('BOSSES.ancestor.say'), die: tr('BOSSES.ancestor.die') },
};
// 叫媽媽：每次換一句
const NAGS = words('NAGS');
const GNAGS = words('GNAGS');
const FEAR = words('FEAR');
const LOSE = [words('LOSE'), words('LOSE.2'), words('LOSE.3'), words('LOSE.4'), words('LOSE.5')];
const RANKS = [[0, tr('RANKS')], [40, tr('RANKS.2')], [110, tr('RANKS.3')], [220, tr('RANKS.4')], [360, tr('RANKS.5')], [520, tr('RANKS.6')], [760, tr('RANKS.7')]];
// 五金行：用發票獎金買，永久有效
const SHOP = [
  { id: 'hp', n: tr('SHOP.n'), d: tr('SHOP.d'), c: 60, m: 5 },
  { id: 'dmg', n: tr('SHOP.n.2'), d: tr('SHOP.d.2'), c: 80, m: 5 },
  { id: 'sp', n: tr('SHOP.n.3'), d: tr('SHOP.d.3'), c: 60, m: 4 },
  { id: 'mom', n: tr('SHOP.n.4'), d: tr('SHOP.d.4'), c: 70, m: 4 },
  { id: 're', n: tr('SHOP.n.5'), d: tr('SHOP.d.5'), c: 90, m: 3 },
  { id: 'life', n: tr('SHOP.n.6'), d: tr('SHOP.d.6'), c: 300, m: 1 },
];
const SNACKS = [[tr('SNACKS'), 28], [tr('SNACKS.2'), 34], [tr('SNACKS.3'), 45]];

// ---------- 音效與配樂：電子琴那卡西，自己編的恰恰 ----------
const SFXF = {
  throw() { A.hiss(.13, .16, 900, 'bandpass', 2600); }, clog() { A.tone(900, .07, .3, 'triangle', 500); A.tone(700, .07, .26, 'triangle', 380, .09); },
  slap(p = 1) { if (A.gap('slap', .035)) return; A.hiss(.05, .5, 1700 * p, 'bandpass'); A.tone(210 * p, .08, .4, 'square', 80); },
  whip() { if (A.gap('whip', .06)) return; A.hiss(.06, .2, 3000, 'highpass'); }, zap() { if (A.gap('zap', .1)) return; A.tone(1700, .13, .13, 'sawtooth', 300); A.hiss(.16, .28, 5000, 'highpass'); A.tone(90, .1, .2, 'square', 60, .02); },
  spray() { A.hiss(.7, .2, 5200, 'highpass'); }, put() { A.tone(260, .08, .25, 'triangle', 180); }, lick() { if (A.gap('lick', .1)) return; A.tone(500, .07, .16, 'sine', 1300); },
  crunch(p = 1) { if (A.gap('cr', .03)) return; A.hiss(.07, .42, 2300 * p, 'bandpass', 700); A.tone(150 * p, .1, .3, 'square', 60); }, squish(p = 1) { if (A.gap('sq', .028)) return; A.hiss(.045, .24, 1400 * p, 'bandpass', 500); A.tone(340 * p, .05, .12, 'triangle', 140); },
  stomp() { A.tone(95, .4, .9, 'sine', 32); A.hiss(.25, .5, 300, 'lowpass', 80); A.hiss(.08, .4, 1500, 'bandpass'); },
  mom() { A.talk(9, 420, .2, 'sawtooth', .1); A.tone(620, .5, .16, 'sawtooth', 380, .95); A.tone(440, .18, .2, 'square', 0, 0); },
  coin(p = 1) { if (A.gap('coin', .03)) return; A.tone(1180 * p, .06, .1, 'square'); A.tone(1570 * p, .09, .09, 'square', 0, .04); }, paper() { A.hiss(.12, .3, 4200, 'highpass'); A.tone(880, .1, .15, 'triangle', 0, .06); A.tone(1320, .2, .15, 'triangle', 0, .14); },
  eat() { for (let i = 0; i < 3; i++) A.hiss(.06, .3, 1200, 'bandpass', 600, i * .1); A.tone(520, .2, .18, 'triangle', 780, .3); }, level() { [523, 659, 784, 1047].forEach((f, i) => A.tone(f, .18, .2, 'triangle', 0, i * .07)); }, pick() { A.tone(700, .07, .2, 'triangle'); A.tone(1050, .14, .2, 'triangle', 0, .06); },
  evo() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => { A.tone(f, .35, .18, 'sawtooth', 0, i * .08); A.tone(f * 2, .3, .1, 'triangle', 0, i * .08); }); A.hiss(.8, .2, 6000, 'highpass', 0, .4); }, dice() { for (let i = 0; i < 5; i++) A.tone(400 + Math.random() * 500, .04, .16, 'square', 0, i * .05); },
  hurt() { A.tone(420, .16, .3, 'sawtooth', 170); }, scream() { A.tone(900, .75, .28, 'sawtooth', 1250, 0, null, .06); A.tone(1350, .7, .13, 'square', 1700, .02, null, .07); A.hiss(.5, .15, 2500); }, lose() { [440, 392, 330, 247].forEach((f, i) => A.tone(f, .32, .22, 'triangle', f * .94, i * .2)); },
  win() { [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => { A.tone(f, .24, .2, 'square', 0, [0, .1, .2, .3, .45, .6, .75][i]); A.tone(f / 2, .24, .14, 'triangle', 0, [0, .1, .2, .3, .45, .6, .75][i]); }); }, sad() { [392, 370, 349, 330].forEach((f, i) => A.tone(f, i === 3 ? .9 : .26, .2, 'sawtooth', 0, i * .28, null, i === 3 ? .04 : 0)); },
  boss() { A.tone(70, 1.2, .5, 'sawtooth', 48); A.tone(105, 1.2, .3, 'sawtooth', 70, .1); A.hiss(.9, .25, 300, 'lowpass', 90); }, bossdie() { A.tone(320, 1.1, .4, 'sawtooth', 40); A.hiss(.9, .5, 900, 'bandpass', 120); A.tone(80, .8, .7, 'sine', 30, .1); }, bosstalk() { A.talk(7, 105, .2, 'sawtooth', .1); },
  mosq() { A.tone(620, 1.3, .1, 'sawtooth', 830, 0, null, .03); A.tone(626, 1.3, .08, 'sawtooth', 810, .05, null, .03); }, alarm() { for (let i = 0; i < 3; i++) { A.tone(880, .1, .2, 'square', 0, i * .24); A.tone(660, .1, .2, 'square', 0, i * .24 + .12); } }, laya() { [220, 262, 330, 262].forEach((f, i) => A.tone(f, .12, .22, 'triangle', 0, i * .09)); },
  off() { A.tone(400, .7, .2, 'sine', 40); }, click() { A.hiss(.03, .5, 2500); A.tone(1200, .03, .2, 'square'); }, hatch() { for (let i = 0; i < 8; i++) A.tone(900 + Math.random() * 900, .05, .12, 'square', 0, i * .04); },
  flutter() { if (A.gap('fl', .12)) return; for (let i = 0; i < 7; i++) A.hiss(.03, .24, 1300 + i * 120, 'bandpass', 0, i * .05); }, fly() { if (A.gap('fy', .2)) return; for (let i = 0; i < 16; i++) A.hiss(.03, .2, 1900, 'bandpass', 0, i * .045); A.tone(170, .7, .12, 'sawtooth', 260); }, cancel() { A.tone(300, .08, .16, 'triangle', 200); }, no() { A.tone(180, .16, .2, 'square', 150); }, tick() { A.tone(1500, .03, .12, 'square'); },
};
A.sfx = (n, p) => { if (A.x && A.on && SFXF[n]) SFXF[n](p); };
const organ = (f, d, at, M) => { A.tone(f, d * .96, .15, 'square', 0, at, M, .012); A.tone(f * 2, d * .8, .06, 'sine', 0, at, M, .012); A.tone(f * 1.003, d * .96, .09, 'sawtooth', 0, at, M); };
const chacha = (c, i, at, M, st) => {
  const [r, t, f] = chord(c); if (i === 0 || i === 3 || i === 6) A.tone((i === 3 ? f / 2 : r / 2), st * 1.4, .34, 'triangle', 0, at, M); if (i === 2 || i === 4 || i === 6) for (const q of [r * 2, t * 2, f * 2]) A.tone(q, st * .55, .05, 'square', 0, at, M);
  if (i % 4 === 0) A.tone(120, .12, .4, 'sine', 48, at, M); if (i === 2 || i === 6) A.hiss(.07, .16, 2200, 'bandpass', 0, at, M); A.hiss(.03, i % 2 ? .05 : .09, 7000, 'highpass', 0, at, M); if (i === 6 || i === 7) A.tone(i === 6 ? 660 : 520, .07, .1, 'sine', 0, at, M); if (i === 4) A.tone(1050, .04, .1, 'square', 0, at, M);
};
const LEAD = seq(`A4 . C5 B4 A4 . E4 .  A4 . B4 C5 E5 . . .  F5 . E5 D5 F5 . D5 .  E5 . C5 . A4 . . .  C5 . C5 D5 C5 A4 F4 .  B4 . B4 C5 D5 B4 G4 .  E5 . D5 C5 B4 . G#4 .  A4 . . E4 A4 . . .
 E5 . E5 F5 E5 . C5 .  D5 . D5 E5 D5 . B4 .  C5 . C5 D5 C5 . A4 .  B4 C5 B4 A4 G#4 . E4 .  F4 . A4 . C5 . A4 .  G4 . B4 . D5 . B4 .  C5 . B4 A4 B4 . G#4 .  A4 . . . - . . .`);
const CH = ['Am', 'Am', 'Dm', 'Am', 'F', 'G', 'E', 'Am', 'Am', 'G', 'Am', 'E', 'F', 'G', 'E', 'Am'];
const SONGS = { play: { bpm: 132, lead: LEAD, chords: CH, inst: organ, back: chacha }, boss: { bpm: 168, lead: LEAD, chords: CH, inst: (f, d, at, M) => { organ(f, d, at, M); A.tone(f / 2, d * .8, .08, 'sawtooth', 0, at, M); }, back: chacha }, title: { bpm: 104, lead: LEAD, chords: CH, inst: organ, back: chacha, swing: .12 } };

// ---------- 遊戲規則（不碰畫面，測試機器人可以直接跑） ----------
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hyp = Math.hypot;

// 家具：x,y 是左上角，w,h 是占地；under=1 蟲可以躲在下面
const MAPS = {
  flat: [
    { t: 'altar', x: 330, y: 36, w: 190, h: 54 }, { t: 'cal', x: 580, y: 22, w: 0, h: 0 }, { t: 'fridge', x: 60, y: 40, w: 84, h: 62 }, { t: 'cooker', x: 172, y: 52, w: 76, h: 48, under: 1 },
    { t: 'bench', x: 130, y: 380, w: 210, h: 66, under: 1 }, { t: 'table', x: 170, y: 500, w: 140, h: 62, under: 1 }, { t: 'tv', x: 660, y: 300, w: 130, h: 58, under: 1 },
    { t: 'stool', x: 420, y: 330, w: 36, h: 28, under: 1 }, { t: 'stool', x: 560, y: 610, w: 36, h: 28, under: 1 }, { t: 'fan', x: 470, y: 560, w: 34, h: 26 },
    { t: 'bed', x: 560, y: 760, w: 220, h: 170, under: 1 }, { t: 'desk', x: 80, y: 800, w: 160, h: 62, under: 1 }, { t: 'boxes', x: 90, y: 980, w: 92, h: 60 }, { t: 'shoes', x: 380, y: 1040, w: 110, h: 40, under: 1 },
  ],
  roof: [
    { t: 'tank', x: 70, y: 60, w: 120, h: 86 }, { t: 'ac', x: 260, y: 40, w: 92, h: 48 }, { t: 'ac', x: 370, y: 40, w: 92, h: 48 }, { t: 'gas', x: 540, y: 48, w: 78, h: 44 }, { t: 'washer', x: 700, y: 46, w: 80, h: 58 },
    { t: 'line', x: 180, y: 330, w: 250, h: 12, thin: 1 }, { t: 'veg', x: 600, y: 300, w: 160, h: 50 }, { t: 'veg', x: 600, y: 390, w: 160, h: 50 }, { t: 'bucket', x: 420, y: 520, w: 38, h: 28 }, { t: 'bucket', x: 200, y: 620, w: 38, h: 28 },
    { t: 'mattress', x: 90, y: 740, w: 180, h: 130, under: 1 }, { t: 'table', x: 600, y: 660, w: 140, h: 62, under: 1 }, { t: 'stool', x: 560, y: 740, w: 36, h: 28, under: 1 }, { t: 'stool', x: 760, y: 690, w: 36, h: 28, under: 1 },
    { t: 'fan', x: 330, y: 790, w: 34, h: 26 }, { t: 'boxes', x: 740, y: 920, w: 92, h: 60 }, { t: 'shoes', x: 380, y: 980, w: 110, h: 40, under: 1 },
  ],
  home: [
    { t: 'stove', x: 90, y: 50, w: 230, h: 90 }, { t: 'cupboard', x: 400, y: 36, w: 130, h: 60, under: 1 }, { t: 'fridge', x: 600, y: 40, w: 84, h: 62 }, { t: 'jar', x: 760, y: 60, w: 54, h: 40 }, { t: 'jar', x: 820, y: 84, w: 54, h: 40 },
    { t: 'round', x: 370, y: 420, w: 220, h: 130, under: 1 }, { t: 'stool', x: 330, y: 480, w: 36, h: 28, under: 1 }, { t: 'stool', x: 600, y: 440, w: 36, h: 28, under: 1 }, { t: 'stool', x: 470, y: 585, w: 36, h: 28, under: 1 },
    { t: 'bench', x: 60, y: 640, w: 210, h: 66, under: 1 }, { t: 'veg', x: 720, y: 320, w: 160, h: 50 }, { t: 'fan', x: 690, y: 640, w: 34, h: 26 }, { t: 'jar', x: 120, y: 330, w: 54, h: 40 },
    { t: 'boxes', x: 780, y: 860, w: 92, h: 60 }, { t: 'desk', x: 130, y: 880, w: 160, h: 62, under: 1 }, { t: 'shoes', x: 460, y: 1000, w: 110, h: 40, under: 1 },
  ],
};
const SWITCH = { flat: [610, 74], roof: [500, 70], home: [360, 70] };

// ---------- 存檔 ----------
const SAVE = 'it-flies-v1';
let SV = { stage: 0, best: {}, cash: 0, up: {}, seen: {}, sound: 1, runs: 0, evos: {} };
try { const j = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (j && typeof j === 'object') SV = { ...SV, ...j }; } catch (e) { /* 無痕模式就不存 */ }
const campaignSave=SV;
let trial=null,lastTrial=-1,trialClears=0;
try{trialClears=Number(localStorage.getItem('it-flies-trials-v1'))||0;}catch{}
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(campaignSave)); } catch (e) { /* 同上 */ } };
const upg = id => SV.up[id] || 0;

// ---------- 狀態 ----------
let G = null, mode = 'title', slow = 1;
const FX = { on: true, list: [], nums: [], shake: 0, stop: 0, flash: 0, face: null, decal: null };
const say = (s, who = 'me', t = 1.6) => { G.bub = { s, who, t, T: t }; };
const banner = (s, sub = '', t = 2.4, c = '#ffd23f') => { G.ban = { s, sub, t, T: t, c }; };
const sfx = (n, p) => { if (typeof A !== 'undefined') A.sfx(n, p); };

const trialPairs=[['slipper','trap'],['racket','coil'],['spray','gecko']];
function trialLabel(){return tr('trial.goal',{n:G.kills,goal:trial.goal});}
function trialEquipment(){return tr('trial.loadout',{a:WEAPONS[trial.tools[0]].n,b:WEAPONS[trial.tools[1]].n});}
function startTrial(fresh){
  if(fresh||!trial){lastTrial=(lastTrial+1+(Math.random()*2|0))%3;trial={si:lastTrial,tools:trialPairs[lastTrial],time:[55,65,70][lastTrial],goal:[110,160,130][lastTrial]};}
  SV=JSON.parse(JSON.stringify(campaignSave));SV.up={};
  const base=STAGES[trial.si],events=[['mosq','term'],['term','mama'],['mosq','fly3']][trial.si];
  newRun(trial.si,{...base,bossAt:Infinity,hp:Math.min(base.hp,1.08),ev:events.map((k,i)=>[15+i*22,k])});
  G.w4=Object.fromEntries(trial.tools.map(k=>[k,3]));G.p.max=G.p.hp=130;
  banner(tr('trial.title'),trialEquipment()+' · '+tr('trial.time'),3);
  paused=false;joy=null;
}
function finishTrial(){trial=null;SV=campaignSave;}
function newRun(si,custom) {
  const st = custom || STAGES[si], id = st.map || st.id, max = 100 + upg('hp') * 10;
  G = { si, st, map: id, items: MAPS[id], w: st.w, h: st.h, t: 0, time: 0, kills: 0, coins: 0, inv: [], lv: 1, xp: 0, need: 6, rolls: 1 + upg('re'), life: upg('life'),
    p: { x: st.w / 2, y: st.h / 2 + 40, vx: 0, vy: 0, hp: max, max, inv: 0, face: 1, dir: 0, step: 0, moving: 0, itch: 0, scare: 0, throwT: 0 },
    w4: { slipper: 1 + Math.min(2, si) }, ps: {}, evo: {}, cd: {}, bugs: [], shots: [], drops: [], clouds: [], traps: [], geckos: [], arcs: [], pud: [], enemyShots: [],
    ult: 0, ultN: 0, ultT: 0, light: 1, dark: 0, term: 0, lamp: [st.w / 2, st.h / 2], evI: 0, evLoop: 0, spawnT: 0, bossOn: 0, combo: 0, comboT: 0, orb: 0, laya: null, bub: null, ban: null, faceCd: 0, queue: 0, cards: null, over: 0, won: 0, boom: 0, dmgBy: {}, hurtBy: {}, flew: 0, id: 1, spraying: 0 };
  FX.list = []; FX.nums = []; FX.shake = FX.stop = FX.flash = 0; FX.face = null; slow = 1; FX.newDecal = true;
  if (st.dark) G.light = 0;
  mode = 'play';
  banner(st.n, st.sub, 2.8);
}
const pas = k => G.ps[k] || 0;
const mul = () => (1 + pas('drink') * .14) * (1 + upg('dmg') * .06);
const area = () => 1 + pas('mask') * .11;
const haste = () => Math.pow(.91, pas('fan'));
const W = k => G.evo[k] ? EVOS[WEAPONS[k].evo].lv : WEAPONS[k].lv[G.w4[k] - 1];

// ---------- 地形 ----------
const inItem = (x, y, r = 0, under = 0) => { for (const o of G.items) if (o.w && !o.thin && (!under || o.under) && x > o.x - r && x < o.x + o.w + r && y > o.y - r && y < o.y + o.h + r) return o; return null; };
function walk(p, r) {
  p.x = clamp(p.x, 24, G.w - 24); p.y = clamp(p.y, 70, G.h - 22);
  for (const o of G.items) {
    if (!o.w || o.thin) continue; const cx = clamp(p.x, o.x, o.x + o.w), cy = clamp(p.y, o.y, o.y + o.h), dx = p.x - cx, dy = p.y - cy, d = hyp(dx, dy);
    if (d >= r) continue;
    if (d > .01) { p.x = cx + dx / d * r; p.y = cy + dy / d * r; } else { // 整個在裡面：往最近的邊推
      const a = [p.x - o.x, o.x + o.w - p.x, p.y - o.y, o.y + o.h - p.y], m = Math.min(...a), i = a.indexOf(m); if (i === 0) p.x = o.x - r; else if (i === 1) p.x = o.x + o.w + r; else if (i === 2) p.y = o.y - r; else p.y = o.y + o.h + r;
    }
  }
}
function spawnPoint(minD = 210, maxD = 520) {
  const p = G.p; let best = null, bs = 1e9;
  for (let i = 0; i < 10; i++) {
    let x, y; const q = Math.random();
    if (q < .3) { const u = G.items.filter(o => o.under); const o = pick(u); x = o.x + rnd(o.w); y = o.y + rnd(o.h); } else { const e = Math.random() * 4 | 0; x = e < 2 ? rnd(30, G.w - 30) : e === 2 ? 16 : G.w - 16; y = e === 0 ? 74 : e === 1 ? G.h - 14 : rnd(80, G.h - 30); }
    const d = hyp(x - p.x, y - p.y), s = d < minD ? 1000 + minD - d : d > maxD ? d - maxD : rnd(40); if (s < bs) { bs = s; best = [x, y]; }
  }
  return best;
}
function bug(k, x, y, o = {}) {
  const b = BUGS[k], st = G.st, hm = st.hp * (1 + G.t * st.grow);
  if (x === undefined) [x, y] = spawnPoint();
  const e = { id: G.id++, k, x, y, a: rnd(TAU), hp: b.hp * hm, max: b.hp * hm, sp: b.sp * rnd(.88, 1.14) * (1 + Math.min(.35, G.t * .0009)), r: b.r, dmg: b.dmg, fly: b.fly || 0, z: b.fly ? 20 : 0, t: rnd(6), st: 'crawl', stT: rnd(1.5, 5), hit: 0, kx: 0, ky: 0, hid: 0, orb: 0, ph: rnd(TAU), ...o };
  G.bugs.push(e); return e;
}
function boss(k) {
  const b = BOSSES[k], [x, y] = spawnPoint(230, 330), m = G.st.id === 'hell' ? 1 + G.t * .006 : 1;
  const e = { id: G.id++, k, boss: b, x, y, a: 0, hp: b.hp * m, max: b.hp * m, sp: b.sp, r: b.r, dmg: b.dmg, fly: 0, z: 0, t: 0, st: 'crawl', stT: 2.5, hit: 0, kx: 0, ky: 0, hid: 0, orb: 0, ph: 0, sayT: 1.2, sayI: 0, n: 0 };
  G.bugs.push(e); G.boss = e; banner(b.n, b.tag, 3, '#ff6b4a'); sfx('boss'); FX.shake = 14;
}

// ---------- 事件 ----------
const EV = {
  mosq() { banner(tr('EV'), tr('EV.2'), 2.2, '#bfe3ff'); sfx('mosq'); for (let i = 0; i < 7 + G.si * 2; i++) bug('mosq'); },
  term() { if (!G.light) { for (let i = 0; i < 16; i++) bug('term'); banner(tr('EV.3'), tr('EV.4'), 2.2, '#bfe3ff'); return; } G.term = 16; G.lamp = [clamp(G.p.x, 200, G.w - 200), clamp(G.p.y - 60, 200, G.h - 200)]; banner(tr('EV.5'), tr('EV.6'), 3.4, '#ff8f4a'); sfx('alarm'); },
  mama() { bug('mama'); banner(tr('EV.7'), tr('EV.8'), 2.6, '#ff8f4a'); },
  mama2() { for (let i = 0; i < 2 + (G.si > 2); i++) bug('mama'); banner(tr('EV.9'), tr('EV.10'), 2.4, '#ff8f4a'); },
  laya() { const [x, y] = spawnPoint(200, 300); G.laya = { x, y, a: 0, t: 26, eat: 0, leg: 0, tx: 0, ty: 0 }; banner(tr('EV.11'), tr('EV.12'), 3.4, '#b7f07a'); sfx('laya'); },
  fly3() { banner(tr('EV.13'), tr('EV.14'), 2.6, '#ff6b4a'); sfx('alarm'); for (let i = 0; i < 5 + G.si * 2; i++) bug('big', undefined, undefined, { st: 'prep', stT: rnd(1.2, 3), sure: 1 }); },
  dark() { G.dark = 18; G.light = 0; banner(tr('EV.15'), tr('EV.16'), 2.6, '#bfe3ff'); sfx('off'); },
  uncle() { boss('uncle'); }, lord() { boss('lord'); }, ancestor() { boss('ancestor'); },
};
function director(dt) {
  const st = G.st, t = G.t;
  while (G.evI < st.ev.length && t >= st.ev[G.evI][0] + G.evLoop) { EV[st.ev[G.evI][1]](); G.evI++; if (G.evI >= st.ev.length && st.loop) { G.evI = 0; G.evLoop += st.loop; } }
  if (!G.bossOn && t >= st.bossAt) { G.bossOn = 1; boss(st.boss); }
  G.spawnT -= dt; const n = G.bugs.length; if (G.spawnT <= 0 && n < st.cap) {
    const rate = st.rate * (.8 + t * .0165) * (G.bossOn ? .5 : 1) * (t % 45 > 36 ? 1.7 : 1); // 每 45 秒有一小波高峰
    G.spawnT = 1 / rate; const q = Math.random(), h = clamp(t / 170, 0, 1);
    if (q < .10 && t > 8) { const [x, y] = spawnPoint(200, 420), a = Math.atan2(G.p.y - y, G.p.x - x); for (let i = 0; i < 7; i++) bug('ant', x - Math.cos(a) * i * 13, y - Math.sin(a) * i * 13, { sp: 66 }); }
    else if (q < .10 + .07 * h + (G.si > 0 ? .04 : 0)) bug('mosq');
    else if (q < .30 + .34 * h) bug('big');
    else if (t > 110 && q > 1 - .08 * h * (1 + G.si * .4)) bug('tank');
    else bug('baby');
  }
  if (G.term > 0) {
    G.term -= dt; G.tT = (G.tT || 0) - dt; if (G.tT <= 0 && n < st.cap + 30) { G.tT = .16 / (st.rate); const a = rnd(TAU); bug('term', clamp(G.lamp[0] + Math.cos(a) * 420, 10, G.w - 10), clamp(G.lamp[1] + Math.sin(a) * 420, 70, G.h - 10)); }
    const s = SWITCH[G.map]; if (hyp(G.p.x - s[0], G.p.y - (s[1] + 40)) < 44) lightsOff();
    if (G.term <= 0 && G.light) banner(tr('director'), tr('director.2'), 2.2, '#bfe3ff');
  }
  if (G.dark > 0) { G.dark -= dt; if (G.dark <= 0 && !st.dark) { G.light = 1; sfx('click'); banner(tr('director.3'), tr('director.4'), 2, '#ffd23f'); } }
}
function lightsOff() {
  G.term = 0; G.light = 0; G.dark = 9; sfx('click'); sfx('off'); let n = 0; for (const e of G.bugs) if (e.k === 'term') { e.st = 'fall'; e.stT = rnd(.2, 1.4); n++; }
  banner(tr('lightsOff'), n > 8 ? tr('lightsOff.2') : tr('lightsOff.3'), 2, '#b7f07a'); G.p.hp = Math.min(G.p.max, G.p.hp + 12);
}

// ---------- 打與被打 ----------
function hurtBug(e, d, src, kx = 0, ky = 0) {
  if (e.dead) return; const c = Math.random() < .1; if (c) d *= 1.8; e.hp -= d; e.hit = .1; e.src = src; if (!e.boss) { e.kx += kx; e.ky += ky; } else { e.kx += kx * .08; e.ky += ky * .08; }
  G.dmgBy[src] = (G.dmgBy[src] || 0) + d;
  if (src !== 'coil' && src !== 'spray') { if (FX.nums.length < 40) FX.nums.push({ x: e.x + rnd(-8, 8), y: e.y - e.r - e.z, v: Math.round(d), t: .6, c }); } else { e.dn = (e.dn || 0) + d; if (e.dn > 22 && FX.nums.length < 40) { FX.nums.push({ x: e.x, y: e.y - e.r - e.z, v: Math.round(e.dn), t: .5, c: 0, s: 1 }); e.dn = 0; } }
  if (e.hp <= 0) killBug(e, src);
}
function killBug(e, src) {
  e.dead = 1; G.kills++; G.combo++; G.comboT = 1.6; if (G.combo > (G.maxCombo || 0)) G.maxCombo = G.combo; if (!G.ultT) G.ult = Math.min(1, G.ult + (e.boss ? .3 : e.k === 'ant' ? .006 : e.k === 'baby' || e.k === 'term' ? .0105 : .022) * (1 + upg('mom') * .08) / (1 + G.ultN * .22));
  FX.list.push({ k: 'splat', x: e.x, y: e.y - e.z, r: e.r, t: .32, T: .32, a: e.a }); FX.splat = FX.splat || []; if (FX.splat.length < 60) FX.splat.push({ x: e.x, y: e.y, r: e.r, k: e.k, a: e.a });
  sfx(e.r > 13 ? 'crunch' : 'squish', 1 + Math.min(.8, G.combo * .012)); if (e.r > 13) { FX.stop = Math.max(FX.stop, .028); FX.shake = Math.max(FX.shake, 3); }
  if (e.k === 'egg') { drop('coin', e.x, e.y, 3); FX.list.push({ k: 'word', s: tr('killBug.s'), x: e.x, y: e.y - 20, t: .8, T: .8 }); return; }
  const v = BUGS[e.k] ? BUGS[e.k].xp : 0;
  if (e.k === 'mama') { const g = bug('egg', e.x, e.y, { hatch: 5.5 }); g.a = 0; drop('coin', e.x + 20, e.y, 5); say(tr('killBug'), 'me', 1.6); }
  else if (e.boss) {
    for (let i = 0; i < 26; i++) drop('coin', e.x + rnd(-60, 60), e.y + rnd(-50, 50), 3); for (let i = 0; i < 3; i++) drop('inv', e.x + rnd(-50, 50), e.y + rnd(-40, 40)); drop('snack', e.x, e.y + 20);
    FX.stop = .22; FX.shake = 22; FX.flash = .5; sfx('bossdie'); G.boss = G.bugs.find(q => q.boss && !q.dead) || null; G.bossK = (G.bossK || 0) + 1; G.last = { s: e.boss.die, x: e.x, y: e.y, t: 3 };
    if (!G.st.loop) { G.won = 2.6; for (const q of G.bugs) if (!q.dead && !q.boss) { q.st = 'flee'; } }
  } else if (Math.random() < (e.k === 'ant' ? .45 : e.k === 'term' ? .55 : 1)) drop('coin', e.x, e.y, v);
  if (Math.random() < (e.r > 13 ? .03 : .006)) drop('inv', e.x, e.y); if (Math.random() < (e.r > 13 ? .012 : .0028)) drop('snack', e.x, e.y);
}
const drop = (k, x, y, v = 1) => { if (k === 'coin' && G.drops.length > 170) { const c = G.drops.find(d => d.k === 'coin'); if (c) { c.v += v; return; } } G.drops.push({ k, x: clamp(x, 20, G.w - 20), y: clamp(y, 74, G.h - 16), v, t: 0, s: k === 'snack' ? pick(SNACKS) : 0, vz: 90, z: 0 }); };
function scare(d, e, face) {
  const p = G.p; if (p.inv > 0 || G.over || G.won) return; d *= 1 - Math.min(.3, pas('amulet') * .06); p.hp -= d; p.inv = .8; p.scare = .5; G.combo = 0; FX.shake = Math.max(FX.shake, 7); FX.flash = Math.max(FX.flash, .22); FX.red = .3; const k = e ? e.k : 'x'; G.hurtBy[k] = (G.hurtBy[k] || 0) + d;
  if (face && G.faceCd <= 0) { FX.face = { t: .85, a: rnd(-.6, .6) }; G.faceCd = 9; say(tr('scare'), 'me', 1.4); sfx('scream'); FX.shake = 16; } else { sfx('hurt'); if (Math.random() < .3) say(pick(FEAR), 'me', 1.1); }
  if (p.hp <= 0) {
    if (G.life > 0) { G.life--; p.hp = p.max * .5; p.inv = 2.5; banner(tr('scare.2'), tr('scare.3'), 2, '#b7f07a'); for (const b of G.bugs) if (!b.boss && hyp(b.x - p.x, b.y - p.y) < 190) hurtBug(b, 200, 'mom'); sfx('evo'); return; }
    p.hp = 0; G.over = 1.5; say(tr('scare.4'), 'me', 3); sfx('lose'); FX.shake = 16;
  }
}
const target = (x, y, r, skip) => { let b = null, bd = r * r; for (const e of G.bugs) { if (e.dead || e.hid || skip && skip.has(e.id)) continue; const dx = e.x - x, dy = e.y - y, d = dx * dx + dy * dy - (e.boss ? 3000 : 0); if (d < bd) { bd = d; b = e; } } return b; };

// ---------- 武器 ----------
function weapons(dt) {
  const p = G.p, m = mul(), ar = area(), hs = haste(), cd = G.cd; for (const k in cd) cd[k] -= dt;
  const ready = (k, t) => { if ((cd[k] || 0) > 0) return false; cd[k] = t * hs; return true; };
  if (p.itch > 0) for (const k of ['slipper', 'racket']) if (cd[k] !== undefined) cd[k] += dt * .5; // 被叮了在抓癢，出手變慢
  if (G.w4.slipper && (cd.slipper || 0) <= 0) {
    const w = W('slipper'), used = new Set(); let any = 0; for (let i = 0; i < w.n; i++) { const e = target(p.x, p.y, 330, used) || target(p.x, p.y, 330); if (!e) break; used.add(e.id); any = 1; const lead = hyp(e.x - p.x, e.y - p.y) / 520, a = Math.atan2(e.y - e.z * .5 + (e.vy || 0) * lead - p.y, e.x + (e.vx || 0) * lead - p.x) + (i && used.size < i + 1 ? rnd(-.25, .25) : 0); G.shots.push({ k: G.evo.slipper ? 'clog' : 'slipper', x: p.x, y: p.y - 14, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, a: rnd(TAU), t: .75, dmg: w.dmg * m, p: w.pierce, hit: new Set(), r: (G.evo.slipper ? 17 : 11) * (1 + (ar - 1) * .6) }); }
    if (any) { cd.slipper = w.cd * hs; p.throwT = .18; sfx(G.evo.slipper ? 'clog' : 'throw'); }
  }
  if (G.w4.duster) { const w = W('duster'); G.orb += dt * w.sp; const R = w.r * ar; for (let i = 0; i < w.n; i++) { const a = G.orb + i * TAU / w.n, x = p.x + Math.cos(a) * R, y = p.y - 8 + Math.sin(a) * R; for (const e of G.bugs) if (!e.dead && !e.hid && e.orb <= 0 && hyp(e.x - x, e.y - y) < e.r + 17) { e.orb = .33; hurtBug(e, w.dmg * m, 'duster', Math.cos(a) * 150, Math.sin(a) * 150); if (Math.random() < .5) sfx('whip'); } } }
  if (G.w4.racket) { const w = W('racket'); if ((cd.racket || 0) <= 0) { const e = target(p.x, p.y, w.r * ar); if (e) { cd.racket = w.cd * hs; const used = new Set([e.id]), pts = [[p.x, p.y - 16], [e.x, e.y - e.z]]; let c = e; const hitl = [e]; for (let i = 1; i < w.c; i++) { c = target(c.x, c.y, 105 * ar, used); if (!c) break; used.add(c.id); hitl.push(c); pts.push([c.x, c.y - c.z]); } for (const q of hitl) hurtBug(q, w.dmg * m * (q.fly || q.st === 'fly' ? 2 : 1), 'racket'); G.arcs.push({ pts, t: .22, big: !!G.evo.racket }); sfx('zap'); } } }
  if (G.w4.coil) { const w = W('coil'), R = w.r * ar; for (const e of G.bugs) if (!e.dead && !e.hid && hyp(e.x - p.x, e.y - p.y) < R + e.r) { hurtBug(e, w.dps * m * dt, 'coil'); e.slow = .2; } }
  if (G.w4.spray) { const w = W('spray'); if (G.spraying > 0) { G.spraying -= dt; const L = w.len * ar, fog = G.evo.spray; for (const e of G.bugs) { if (e.dead) continue; const dx = e.x - p.x, dy = e.y - p.y, d = hyp(dx, dy); if (d > L + e.r) continue; let q = Math.atan2(dy, dx) - G.sprayA; q = Math.atan2(Math.sin(q), Math.cos(q)); if (fog || Math.abs(q) < .55 || d < 26) { hurtBug(e, w.dps * m * dt, 'spray'); e.slow = .3; e.hid = 0; e.flush = .4; } } if (Math.random() < dt * (fog ? 60 : 45)) { const a = fog ? rnd(TAU) : G.sprayA + rnd(-.5, .5); G.clouds.push({ x: p.x + Math.cos(a) * 22, y: p.y - 6 + Math.sin(a) * 22, vx: Math.cos(a) * L * 1.5, vy: Math.sin(a) * L * 1.5, t: .62, T: .62 }); } } else if ((cd.spray || 0) <= 0) { const e = target(p.x, p.y, w.len * ar + 50) || G.bugs.find(q => !q.dead && hyp(q.x - p.x, q.y - p.y) < w.len * ar); if (e) { G.sprayA = Math.atan2(e.y - p.y, e.x - p.x); G.spraying = w.t; cd.spray = w.t + w.cd * hs; sfx('spray'); } } }
  if (G.w4.trap) { const w = W('trap'); if (G.traps.length < w.n && ready('trap', w.cd)) { G.traps.push({ x: p.x, y: p.y + 4, n: 0, cap: w.cap, t: 14, dmg: w.dmg, big: !!G.evo.trap, pop: .3 }); sfx('put'); } }
  if (G.w4.gecko) { const w = W('gecko'); while (G.geckos.length < w.n) G.geckos.push({ x: p.x, y: p.y, a: 0, cd: 0, tg: null, tt: 0 }); G.geckos.forEach((g, i) => { const a = i * TAU / w.n + G.t * .6, tx = p.x + Math.cos(a) * 46, ty = p.y + 10 + Math.sin(a) * 34, d = hyp(tx - g.x, ty - g.y); if (d > 6) { g.a = Math.atan2(ty - g.y, tx - g.x); g.x += (tx - g.x) * Math.min(1, dt * 4); g.y += (ty - g.y) * Math.min(1, dt * 4); } g.cd -= dt; g.tt -= dt; if (g.cd <= 0) { const e = target(g.x, g.y, w.r * ar); if (e) { g.cd = w.cd * hs; g.a = Math.atan2(e.y - g.y, e.x - g.x); g.tt = .2; g.tx = e.x; g.ty = e.y - e.z; hurtBug(e, w.dmg * m, 'gecko', (g.x - e.x) * 1.2, (g.y - e.y) * 1.2); sfx('lick'); } } }); }
}
function shots(dt) {
  for (const s of G.shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.a += dt * 17; s.t -= dt; for (const e of G.bugs) { if (e.dead || e.hid || s.hit.has(e.id) || hyp(e.x - s.x, e.y - e.z * .5 - s.y) > e.r + s.r) continue; s.hit.add(e.id); hurtBug(e, s.dmg, 'slipper', s.vx * .32, s.vy * .32); FX.list.push({ k: 'pow', x: s.x, y: s.y, t: .16, T: .16, a: rnd(TAU) }); sfx('slap', rnd(.9, 1.15)); if (s.p-- <= 0) { s.t = 0; break; } } }
  G.shots = G.shots.filter(s => s.t > 0);
  for (const s of G.enemyShots) { s.x += s.vx * dt; s.y += s.vy * dt; s.a += dt * 12; s.t -= dt; if (hyp(s.x - G.p.x, s.y - (G.p.y - 10)) < 19) { scare(s.dmg, { k: 'shot' }); if (s.k === 'bill') { G.xp = Math.max(0, G.xp - G.need * .12); FX.list.push({ k: 'word', s: tr('shots.s'), x: G.p.x, y: G.p.y - 50, t: 1, T: 1 }); } s.t = 0; } }
  G.enemyShots = G.enemyShots.filter(s => s.t > 0);
  for (const c of G.clouds) { c.x += c.vx * dt * (c.t / c.T); c.y += c.vy * dt * (c.t / c.T); c.t -= dt; } G.clouds = G.clouds.filter(c => c.t > 0);
  for (const a of G.arcs) a.t -= dt; G.arcs = G.arcs.filter(a => a.t > 0);
  for (const t of G.traps) { t.t -= dt; t.pop -= dt; for (const e of G.bugs) if (!e.dead && !e.boss && !e.fly && e.st !== 'fly' && e.k !== 'egg' && t.n < t.cap && hyp(e.x - t.x, e.y - t.y) < (t.big ? 40 : 26) + e.r) { if (e.r > 17) { hurtBug(e, t.dmg * mul(), 'trap'); t.n += 3; t.pop = .2; } else { hurtBug(e, 9999, 'trap'); t.n++; t.pop = .2; } } if (t.n >= t.cap || t.t <= 0) { t.dead = 1; if (t.n) { FX.list.push({ k: 'boom', x: t.x, y: t.y, r: 70 * area(), t: .3, T: .3 }); sfx('crunch', .7); for (const e of G.bugs) if (!e.dead && hyp(e.x - t.x, e.y - t.y) < 70 * area()) hurtBug(e, t.dmg * mul(), 'trap'); } } } G.traps = G.traps.filter(t => !t.dead);
}

// ---------- 叫媽媽 ----------
function callMom() {
  if (!G || mode !== 'play' || G.ult < 1 || G.ultT > 0 || G.over || G.won) return; const g = G.st.id === 'home'; G.ult = 0; G.ultN++; G.ultT = 2.7; G.mom = { g, s: pick(g ? GNAGS : NAGS), hits: 0, spots: [] }; G.p.inv = 3; sfx('mom'); SV.mom = (SV.mom || 0) + 1;
}
function momTick(dt) {
  if (G.ultT <= 0) return; const M = G.mom; G.ultT -= dt; const at = [1.75, 1.3, .85];
  if (M.hits < 3 && G.ultT < at[M.hits]) { // 踩最擠的地方
    let bx = G.p.x, by = G.p.y, bn = -1; for (let i = 0; i < 26; i++) { const e = G.bugs.length ? pick(G.bugs) : null; if (!e || e.dead) continue; if (hyp(e.x - G.p.x, e.y - G.p.y) > 420) continue; if (M.spots.some(s => hyp(s[0] - e.x, s[1] - e.y) < 110)) continue; let n = e.boss ? 8 : 0; for (const q of G.bugs) if (!q.dead && hyp(q.x - e.x, q.y - e.y) < 130) n++; if (n > bn) { bn = n; bx = e.x; by = e.y; } }
    M.spots.push([bx, by]); M.hits++; FX.list.push({ k: 'foot', x: bx, y: by, t: .6, T: .6, g: M.g }); G.stomps = (G.stomps || []).concat({ x: bx, y: by, t: .16 });
  }
}
function stomps(dt) { for (const s of G.stomps || []) { s.t -= dt; if (s.t <= 0) { FX.shake = 20; FX.stop = .06; sfx('stomp'); FX.list.push({ k: 'boom', x: s.x, y: s.y, r: 150, t: .4, T: .4 }); for (const e of G.bugs) { const d = hyp(e.x - s.x, e.y - s.y); if (!e.dead && d < 150) hurtBug(e, (e.boss ? 170 + G.lv * 16 : 260 + G.lv * 30), 'mom', (e.x - s.x) * 3, (e.y - s.y) * 3); } } } G.stomps = (G.stomps || []).filter(s => s.t > 0); }

// ---------- 蟲的腦袋 ----------
function bugAI(e, dt) {
  const p = G.p, dx = p.x - e.x, dy = p.y - e.y, d = hyp(dx, dy) || 1; e.t += dt; e.hit -= dt; e.orb -= dt; e.slow = Math.max(0, (e.slow || 0) - dt); e.flush = Math.max(0, (e.flush || 0) - dt); e.stT -= dt;
  let sp = e.sp * (e.slow > 0 ? .68 : 1) * (G.light ? 1 : 1.12), want = Math.atan2(dy, dx), turn = 5;
  if (e.st === 'flee') { want += Math.PI; sp = 260; if (d > 520) e.gone = 1; }
  else if (e.k === 'egg') { e.hatch -= dt; if (d < 24) { hurtBug(e, 9999, 'step'); G.p.hp = Math.min(G.p.max, G.p.hp + 4); return; } if (e.hatch <= 0) { e.gone = 1; for (let i = 0; i < 9 + G.si * 2; i++) bug('baby', e.x + rnd(-16, 16), e.y + rnd(-16, 16), { sp: rnd(100, 130) }); say(tr('bugAI'), 'me', 1.5); sfx('hatch'); } return; }
  else if (e.k === 'mosq') { // 繞圈，抓到空檔才叮
    e.z = 20 + Math.sin(e.t * 9) * 5; if (e.st === 'dart') { sp *= 1.65; if (e.stT <= 0) { e.st = 'crawl'; e.stT = rnd(1.4, 2.8); } } else { want += Math.sin(e.t * 2.1 + e.ph) * 1.5 + (d < 120 ? 1.25 : 0); if (e.stT <= 0 && d < 190) { e.st = 'dart'; e.stT = .75; } } turn = 7;
  } else if (e.k === 'term') {
    e.z = 24 + Math.sin(e.t * 12) * 6; if (e.st === 'fall') { e.z *= Math.max(0, e.stT); sp = 20; if (e.stT <= 0) { hurtBug(e, 9999, 'light'); return; } } else { const lit = G.light && G.term > 0; if (lit) { const lx = G.lamp[0] - e.x, ly = G.lamp[1] - e.y; if (hyp(lx, ly) > 70 && e.id % 3) want = Math.atan2(ly, lx); } want += Math.sin(e.t * 5 + e.ph) * 1.1; } turn = 9;
  } else if (e.boss) bossAI(e, dt, d);
  if (e.boss) { if (e.st === 'fly') { sp *= 3.1; turn = 1.5; e.z = Math.min(40, e.z + dt * 200); } else if (e.st === 'prep' || e.st === 'cast') sp = 0; else e.z = Math.max(0, e.z - dt * 160); }
  else if (e.k === 'big' || e.k === 'tank') { // 會飛的
    if (e.st === 'crawl') { e.z = Math.max(0, e.z - dt * 140); want += Math.sin(e.t * 1.7 + e.ph) * .6; if (Math.sin(e.t * .9 + e.ph) > .86) sp *= .15; if (e.stT <= 0) { if (d < 260 && !e.hid && (e.hp < e.max * .7 || Math.random() < .2 + G.si * .12) && G.bugs.reduce((n, q) => n + (q.st === 'fly' || q.st === 'prep'), 0) < 4 + G.si * 3) { e.st = 'prep'; e.stT = .6; sfx('flutter'); } else e.stT = rnd(1, 3); } }
    else if (e.st === 'prep') { sp = 0; turn = 12; if (e.hid) { e.x += dx / d * 60 * dt; e.y += dy / d * 60 * dt; } if (e.stT <= 0) { e.st = 'fly'; e.stT = rnd(1.5, 2.1); e.a = want; G.flew++; if (!SV.seen.fly) { SV.seen.fly = 1; say(tr('bugAI.2'), 'me', 2); } sfx('fly'); } }
    else if (e.st === 'fly') { sp = 235 + G.si * 14; turn = 1.9; e.z = Math.min(34, e.z + dt * 190); if (e.stT <= 0) { e.st = 'crawl'; e.stT = rnd(3, 6); } }
  } else if (e.k === 'baby') { want += Math.sin(e.t * 3.4 + e.ph) * .8; if (Math.sin(e.t * 1.6 + e.ph) > .82) sp *= .1; }
  let da = want - e.a; da = Math.atan2(Math.sin(da), Math.cos(da)); e.a += clamp(da, -turn * dt, turn * dt);
  e.vx = Math.cos(e.a) * sp; e.vy = Math.sin(e.a) * sp; e.x += (e.vx + e.kx) * dt; e.y += (e.vy + e.ky) * dt; const f = Math.exp(-dt * 8); e.kx *= f; e.ky *= f; e.mv = sp;
  if (!e.boss || e.st !== 'fly') { e.x = clamp(e.x, 6, G.w - 6); e.y = clamp(e.y, 62, G.h - 4); }
  const fl = e.fly || e.st === 'fly' || e.z > 8; if (e.boss) e.hid = 0; else { const o = !fl && inItem(e.x, e.y, 0); if (o && !o.under) { const w = { x: e.x, y: e.y }; walk(w, 2); e.x = w.x; e.y = w.y; e.hid = 0; } else e.hid = o && e.flush <= 0 && hyp(clamp(p.x, o.x, o.x + o.w) - p.x, clamp(p.y, o.y, o.y + o.h) - p.y) > 0 ? 1 : 0; }
  if (d < e.r + 13 && !(e.hid) && e.st !== 'flee' && e.st !== 'fall') { if (p.inv <= 0) { scare(e.dmg * (e.st === 'fly' ? 1.45 : 1), e, e.st === 'fly' && !e.fly); if (e.k === 'mosq') { p.itch = 2.4; e.st = 'crawl'; e.stT = 2; } if (e.st === 'fly' && !e.boss) { e.st = 'crawl'; e.stT = 3; } } if (!e.boss) { e.kx -= dx / d * 90; e.ky -= dy / d * 90; } }
}
function bossAI(e, dt, d) {
  const b = e.boss, rage = e.hp < e.max * .45 ? 1 : 0; e.sayT -= dt; if (e.sayT <= 0) { G.last = { s: b.say[e.sayI++ % b.say.length], e, t: 2.8 }; e.sayT = rnd(6, 8); sfx('bosstalk'); }
  if (e.stT > 0) return; const p = G.p;
  if (e.st === 'crawl') { e.n++; const q = e.n % 3; if (q === 0) { e.st = 'prep'; e.stT = rage ? .55 : .8; sfx('flutter'); } else { e.st = 'cast'; e.stT = .55; e.cast = q; } }
  else if (e.st === 'prep') { e.st = 'fly'; e.stT = 1.25; e.a = Math.atan2(p.y - e.y, p.x - e.x); sfx('fly'); }
  else if (e.st === 'fly') { FX.shake = 12; sfx('stomp'); FX.list.push({ k: 'boom', x: e.x, y: e.y, r: 90, t: .35, T: .35 }); if (d < 95) scare(b.dmg, e); if (rage && !e.twice) { e.twice = 1; e.st = 'prep'; e.stT = .4; } else { e.twice = 0; e.st = 'crawl'; e.stT = rage ? 1.1 : 1.9; } }
  else if (e.st === 'cast') {
    e.st = 'crawl'; e.stT = rage ? 1.2 : 2; const a = Math.atan2(p.y - e.y, p.x - e.x), sh = (k, an, v, dm) => G.enemyShots.push({ k, x: e.x, y: e.y - 20, vx: Math.cos(an) * v, vy: Math.sin(an) * v, a: 0, t: 3, dmg: dm }); sfx('throw');
    if (e.k === 'uncle') { if (e.cast === 1) for (let i = 0; i < 6; i++) sh('slip', a + (i - 2.5) * .24, 185, 11); else { const o = rnd(TAU); for (let i = 0; i < 10 + rage * 4; i++) sh('slip', o + i * TAU / (10 + rage * 4), 150, 11); } }
    else if (e.k === 'lord') { if (e.cast === 1) for (let i = 0; i < 5 + rage * 2; i++) sh('bill', a + rnd(-.5, .5), rnd(150, 250), 12); else for (let i = 0; i < 5 + rage * 3; i++) bug('baby', e.x + rnd(-30, 30), e.y + rnd(-30, 30)); }
    else { if (e.cast === 1) { const o = rnd(TAU); for (let i = 0; i < 16; i++) sh('cane', o + i * TAU / 16, 165, 13); if (rage) for (let i = 0; i < 16; i++) sh('cane', o + (i + .5) * TAU / 16, 110, 13); } else for (let i = 0; i < 2 + rage; i++) bug('big', e.x + rnd(-40, 40), e.y + rnd(-40, 40), { st: 'prep', stT: .6 + i * .2 }); }
  }
}
function separate() { // 不要全部疊在一起
  const L = G.bugs, cell = new Map(), S = 34; for (const e of L) { if (e.fly || e.dead) continue; const k = (e.x / S | 0) + ',' + (e.y / S | 0); const a = cell.get(k); if (a) { for (const q of a) { const dx = e.x - q.x, dy = e.y - q.y, d = hyp(dx, dy) || .1, m = (e.r + q.r) * .8; if (d < m) { const f = (m - d) * .5 / d; if (!e.boss) { e.x += dx * f; e.y += dy * f; } if (!q.boss) { q.x -= dx * f; q.y -= dy * f; } } } a.push(e); } else cell.set(k, [e]); }
}
function layaTick(dt) {
  const L = G.laya; if (!L) return; const p = G.p; L.t -= dt; L.eat -= dt; let tg = null, bd = 1e9; if (L.t > 0) for (const e of G.bugs) if (!e.dead && !e.boss && !e.hid && !e.fly && e.k !== 'egg') { const d = hyp(e.x - L.x, e.y - L.y); if (d < bd) { bd = d; tg = e; } }
  if (L.eat <= 0) { const tx = L.t <= 0 ? -200 : tg ? tg.x : p.x, ty = tg ? tg.y : L.y, d = hyp(tx - L.x, ty - L.y) || 1; if (L.t <= 0 || d > 10) { L.a = Math.atan2(ty - L.y, tx - L.x); const v = Math.min(d / dt, 215); L.x += Math.cos(L.a) * v * dt; L.y += Math.sin(L.a) * v * dt; L.leg += v * dt * .09; } if (tg && bd < 34) { hurtBug(tg, 90 + G.t * .8, 'laya'); L.eat = .34; sfx('squish', .7); } }
  if (hyp(L.x - p.x, L.y - p.y) < 58 && !G.won) { p.hp = Math.max(1, p.hp - dt * 9); if (Math.random() < dt * 1.6) { say(pick(words('layaTick')), 'me', 1.3); } p.scare = .2; }
  if (L.t < -6) G.laya = null;
}

// ---------- 升級 ----------
const need = l => Math.round(4 + l * 2.6 + l * l * .2);
function gain(v) { G.xp += v; while (G.xp >= G.need) { G.xp -= G.need; G.lv++; G.need = need(G.lv); G.queue++; } }
function options() {
  const o = [], ws = Object.keys(G.w4), ps = Object.keys(G.ps); for (const k in WEAPONS) { if(trial&&!trial.tools.includes(k))continue;const l = G.w4[k] || 0; if (l === 5 && !G.evo[k] && G.ps[WEAPONS[k].pair]) o.push({ t: 'evo', k, w: 99 }); else if (l > 0 && l < 5) o.push({ t: 'w', k, l: l + 1, w: 3 }); else if (!l && ws.length < 4) o.push({ t: 'w', k, l: 1, w: ws.length < 2 ? 4 : 2 }); }
  for (const k in PASSIVES) { const l = G.ps[k] || 0, h = ws.some(w => WEAPONS[w].pair === k && !l); if (l && l < 5) o.push({ t: 'p', k, l: l + 1, w: 1.6 }); else if (!l && ps.length < 4) o.push({ t: 'p', k, l: 1, w: h ? 2.6 : 1.3 }); }
  const r = []; while (r.length < 3 && o.length) { let s = o.reduce((a, b) => a + b.w, 0) * Math.random(), i = 0; while (i < o.length - 1 && (s -= o[i].w) > 0) i++; r.push(o.splice(i, 1)[0]); } while (r.length < 3) r.push({ t: 'food', k: r.length % 2 ? 'cash' : 'food', w: 1 }); return r;
}
function openLevel() { G.queue--; G.cards = options(); G.cardT = 0; mode = 'level'; sfx('level'); }
function choose(i) {
  const c = G.cards[i]; if (!c) return; if (c.t === 'w') { G.w4[c.k] = c.l; if (c.l === 1) G.cd[c.k] = .2; } else if (c.t === 'p') { G.ps[c.k] = c.l; if (c.k === 'amulet') { G.p.max += 22; G.p.hp += 22; } } else if (c.t === 'evo') { G.evo[c.k] = 1; SV.evos[c.k] = 1; banner(EVOS[WEAPONS[c.k].evo].n, tr('choose'), 2.6, '#ffd23f'); FX.flash = .5; FX.shake = 12; G.traps = []; } else if (c.k === 'food') G.p.hp = Math.min(G.p.max, G.p.hp + 40); else G.coins += 40;
  sfx(c.t === 'evo' ? 'evo' : 'pick'); G.p.inv = Math.max(G.p.inv, .7); mode = 'play'; if (G.queue > 0) openLevel();
}
function reroll() { if (G.rolls > 0) { G.rolls--; G.cards = options(); G.cardT = 0; sfx('dice'); } }

// ---------- 每一步 ----------
const IN = { x: 0, y: 0 };
function step(dt) {
  if (mode !== 'play') return; const p = G.p; G.time += dt; if (!G.over && !G.won) G.t += dt;
  // 走路
  const m = Math.min(1, hyp(IN.x, IN.y)), sp = 152 * (1 + pas('steps') * .08) * (1 + upg('sp') * .03); if (m > .08 && !G.over) { const a = Math.atan2(IN.y, IN.x); let s = sp * m; for (const q of G.pud) if (hyp(p.x - q.x, (p.y - q.y) * 1.6) < q.r) s *= .62; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s; p.dir = a; if (Math.abs(p.vx) > 8) p.face = p.vx > 0 ? 1 : -1; p.x += p.vx * dt; p.y += p.vy * dt; p.step += s * dt * .085; p.moving = 1; } else { p.vx = p.vy = 0; p.moving = 0; }
  walk(p, 13); p.inv -= dt; p.itch -= dt; p.scare -= dt; p.throwT -= dt; G.faceCd -= dt; if (pas('soup')) p.hp = Math.min(p.max, p.hp + pas('soup') * .55 * dt * (G.over ? 0 : 1));
  if (G.over) { G.over -= dt; if (G.over <= 0) return finish(false); }
  if (G.won) { G.won -= dt; for (const d of G.drops) d.mag = 1; if (G.won <= 0) return finish(true); }
  if (!G.over && !G.won) { if(trial&&G.t>=trial.time)return finish(G.kills>=trial.goal); director(dt); weapons(dt); }
  shots(dt); momTick(dt); stomps(dt); layaTick(dt); const calm = G.ultT > 0 ? .25 : 1; for (const e of G.bugs) if (!e.dead) bugAI(e, dt * calm); G.bugs = G.bugs.filter(e => !e.dead && !e.gone); separate();
  if (G.st.rain && Math.random() < dt * .35 && G.pud.length < 9) { const [x, y] = [rnd(80, G.w - 80), rnd(140, G.h - 60)]; if (!inItem(x, y, 20)) G.pud.push({ x, y, r: rnd(26, 46), t: rnd(14, 26) }); } for (const q of G.pud) q.t -= dt; G.pud = G.pud.filter(q => q.t > 0);
  G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; if (G.bub && (G.bub.t -= dt) <= 0) G.bub = null; if (G.ban && (G.ban.t -= dt) <= 0) G.ban = null; if (G.last && (G.last.t -= dt) <= 0) G.last = null;
  const mr = 64 * (1 + pas('vacuum') * .42); for (const d of G.drops) { d.t += dt; if (d.z > 0 || d.vz > 0) { d.z += d.vz * dt; d.vz -= 420 * dt; if (d.z < 0) { d.z = 0; d.vz = 0; } } const dx = p.x - d.x, dy = p.y - d.y, q = hyp(dx, dy); if (q < mr || d.mag) d.mag = 1; if (d.mag) { const v = 260 + d.t * 60; if (q < 14 + v * dt) { d.got = 1; if (d.k === 'coin') { gain(d.v); G.coins += d.v; sfx('coin', 1 + Math.min(1, G.combo * .01)); } else if (d.k === 'inv') { if (G.inv.length < 10) G.inv.push(String(Math.random() * 1000 | 0).padStart(3, '0')); FX.list.push({ k: 'word', s: tr('step.s'), x: p.x, y: p.y - 54, t: 1, T: 1 }); sfx('paper'); } else { p.hp = Math.min(p.max, p.hp + d.s[1]); FX.list.push({ k: 'word', s: tr('step.snack', { snack: d.s[0] }), x: p.x, y: p.y - 54, t: 1, T: 1 }); sfx('eat'); } } else { d.x += dx / q * v * dt; d.y += dy / q * v * dt; } } } G.drops = G.drops.filter(d => !d.got);
  if (G.queue > 0 && !G.over && !G.won && G.ultT <= 0) openLevel();
}
function fxTick(dt) { for (const f of FX.list) f.t -= dt; FX.list = FX.list.filter(f => f.t > 0); for (const n of FX.nums) { n.t -= dt; n.y -= dt * 34; } FX.nums = FX.nums.filter(n => n.t > 0); FX.shake = Math.max(0, FX.shake - dt * 40); FX.flash = Math.max(0, FX.flash - dt * 1.6); FX.red = Math.max(0, (FX.red || 0) - dt); if (FX.face && (FX.face.t -= dt) <= 0) FX.face = null; }

// ---------- 結算：對發票 ----------
let R = null;
function finish(win) {
  if(trial){
    if(win){trialClears++;try{localStorage.setItem('it-flies-trials-v1',String(trialClears));}catch{}}
    R={win,sec:Math.floor(G.t),t:0,si:G.si,kills:G.kills};mode='result';sfx(win?'win':'sad');return;
  }
  const s = G.st, sec = Math.floor(G.t), score = G.kills + (win ? 120 + G.si * 80 : 0) + (G.bossK || 0) * 60; const b = SV.best[s.id] || { k: 0, t: 0 }, rec = s.loop ? sec > b.t : G.kills > b.k; SV.best[s.id] = { k: Math.max(b.k, G.kills), t: Math.max(b.t, sec), win: b.win || win ? 1 : 0 };
  let unlock = ''; if (win && SV.stage < G.si + 1 && G.si < 3) { SV.stage = G.si + 1; unlock = STAGES[G.si + 1].n; }
  const nums = [0, 1, 2].map(() => String(Math.random() * 1000 | 0).padStart(3, '0')); const inv = G.inv.map(n => { let w = 0; for (const q of nums) w = Math.max(w, q === n ? 3 : q.slice(1) === n.slice(1) ? 2 : q[2] === n[2] ? 1 : 0); return { n, w, m: [0, 40, 200, 1000][w] }; });
  const pay = Math.round(G.coins * .22 + (win ? 80 + G.si * 50 : 0)), prize = inv.reduce((a, q) => a + q.m, 0); SV.cash += pay + prize; SV.runs++; save();
  let rk = RANKS[0][1]; for (const q of RANKS) if (score >= q[0]) rk = q[1]; const top = Object.entries(G.dmgBy).sort((a, c) => c[1] - a[1])[0], bad = Object.entries(G.hurtBy).sort((a, c) => c[1] - a[1])[0];
  R = { win, sec, score, rk, rec, unlock, nums, inv, pay, prize, t: 0, lose: pick(LOSE), top: top && top[0], bad: bad && bad[0], si: G.si }; mode = 'result'; sfx(win ? 'win' : 'sad');
  if (s.id === 'flat' && win) R.elapsed = Math.round(G.t * 100);
  try {
    if (R.elapsed >= 18000 && R.elapsed <= 360000) window.GameCabinet?.submit('sea-survivor', R.elapsed, { board: 'best' });
  } catch {}
}

// ---------- 圖：全部用程式畫 ----------
const shade = (g, x, y, w, h = w * .4, a = .28) => { el(x, y, w, h, 0, g); g.fillStyle = `rgba(20,8,4,${a})`; g.fill(); };
// 俯視的蟑螂，頭朝右。f：腳的動作 0/1；fly：張翅膀
function roachArt(g, r, c1, c2, f, fly, o = {}) {
  const L = (x, y, a, l) => { const s = f ? .22 : -.22; line([[x, y], [x + Math.cos(a + s) * l * .55, y + Math.sin(a + s) * l * .62], [x + Math.cos(a + s * 1.8) * l, y + Math.sin(a + s * 1.8) * l]], Math.max(1.3, r * .13), INK, g); };
  if (!o.noleg) for (const s of [1, -1]) { L(r * .45, s * r * .3, s * .95, r * 1.15); L(0, s * r * .4, s * (f ? 1.5 : 1.7), r * 1.1); L(-r * .4, s * r * .35, s * 2.3, r * 1.35); }
  g.strokeStyle = INK; g.lineWidth = Math.max(1, r * .08); for (const s of [1, -1]) { g.beginPath(); g.moveTo(r * .95, s * r * .12); g.quadraticCurveTo(r * 1.6, s * r * (.3 + (f ? .2 : 0)), r * 2.15, s * r * (.85 - (f ? .25 : 0))); g.stroke(); }
  if (o.egg) { rr(-r * 1.75, -r * .34, r * .95, r * .68, 5, g); ink('#c98a4a', r * .09, INK, g); for (let i = 1; i < 5; i++) line([[-r * 1.75 + i * r * .19, -r * .28], [-r * 1.75 + i * r * .19, r * .28]], 1, '#7d4a20', g); }
  if (fly) for (const s of [1, -1]) { g.save(); g.rotate(s * (f ? 1.05 : .55)); el(-r * .75, s * r * .25, r * 1.25, r * .42, 0, g); g.globalAlpha = .82; ink('#e3a765', r * .08, INK, g); g.globalAlpha = 1; line([[-r * .1, s * r * .2], [-r * 1.8, s * r * .3]], 1, '#8b5426', g); g.restore(); }
  el(-r * .15, 0, r * .98, r * .56, 0, g); ink(c1, r * .11, INK, g); if (!fly) { g.save(); el(-r * .15, 0, r * .98, r * .56, 0, g); g.clip(); el(-r * .3, -r * .22, r * .8, r * .14, 0, g); g.fillStyle = 'rgba(255,220,170,.42)'; g.fill(); g.restore(); line([[r * .4, 0], [-r * 1.1, 0]], Math.max(1, r * .07), INK, g); for (const s of [1, -1]) { g.beginPath(); g.moveTo(r * .35, s * r * .1); g.quadraticCurveTo(-r * .3, s * r * .34, -r * .95, s * r * .18); g.lineWidth = Math.max(.7, r * .045); g.stroke(); } }
  el(r * .5, 0, r * .4, r * .48, 0, g); ink(c2, r * .1, INK, g); el(r * .5, -r * .14, r * .17, r * .1, 0, g); g.fillStyle = 'rgba(255,230,190,.5)'; g.fill();
  if (o.scar) { line([[r * .1, -r * .3], [-r * .4, r * .2]], r * .1, '#f1d9b8', g); line([[-r * .28, -r * .16], [0, r * .08]], r * .07, '#f1d9b8', g); }
  for (const s of [1, -1]) { el(r * .86, s * r * .24, r * .2, r * .2, 0, g); ink('#fff', r * .07, INK, g); el(r * .92, s * r * .22, r * .09, r * .09, 0, g); g.fillStyle = INK; g.fill(); }
}
const COL = { baby: ['#b86a32', '#d08a4a'], big: ['#8a4420', '#c07838'], tank: ['#4f2413', '#8b4a22'], mama: ['#9c4d22', '#cc8544'] };
const bugImg = (k, f, fly) => bake(`${k}${f}${fly}`, BUGS[k].r * 5.2, BUGS[k].r * 4.6, g => roachArt(g, BUGS[k].r, COL[k][0], COL[k][1], f, fly, { egg: k === 'mama', scar: k === 'tank' }), 3);
const antImg = f => bake('ant' + f, 26, 20, g => { for (const s of [1, -1]) for (const x of [-2, 1, 4]) line([[x, 0], [x + (f ? 1.5 : -1.5), s * 6]], 1.1, INK, g); el(-5, 0, 4.4, 3.2, 0, g); ink('#5b2314', 1, INK, g); el(1, 0, 2.4, 2, 0, g); ink('#7b3420', 1, INK, g); el(6, 0, 3, 2.8, 0, g); ink('#5b2314', 1, INK, g); line([[8, -1], [11, -4]], 1, INK, g); line([[8, 1], [11, 4]], 1, INK, g); }, 3);
const mosqImg = f => bake('mosq' + f, 44, 40, g => { for (const s of [1, -1]) { g.save(); g.rotate(s * (f ? .5 : 1)); el(-8, s * 3, 11, 4, 0, g); g.globalAlpha = .75; ink('#dff0ff', 1, '#54616e', g); g.restore(); for (const x of [-3, 1, 5]) line([[x, 0], [x - 2, s * 8], [x - 5, s * 13]], 1.2, '#2b2f38', g); } el(-4, 0, 9, 3, 0, g); ink('#4a5260', 1.2, '#1c1f26', g); for (const x of [-9, -5, -1]) line([[x, -2.4], [x, 2.4]], 1.5, '#e9eef5', g); el(6, 0, 4, 3.8, 0, g); ink('#39404d', 1.2, '#1c1f26', g); line([[9, 0], [18, 0]], 1.4, '#1c1f26', g); for (const s of [1, -1]) { el(7.5, s * 2.2, 2, 2, 0, g); ink('#ff5b5b', .8, '#1c1f26', g); } }, 3);
const termImg = f => bake('term' + f, 44, 40, g => { for (const s of [1, -1]) for (const q of [0, .4]) { g.save(); g.rotate(s * ((f ? .35 : .85) + q)); el(-10, s * 2, 11, 3.4, 0, g); g.globalAlpha = .72; ink('#f4e2bf', .9, '#8d6a3a', g); g.restore(); } el(-3, 0, 7, 3, 0, g); ink('#c88a3c', 1.1, INK, g); el(6, 0, 3.2, 3, 0, g); ink('#8c5522', 1.1, INK, g); line([[8, -1], [13, -4]], 1, INK, g); line([[8, 1], [13, 4]], 1, INK, g); }, 3);
const eggImg = bake.bind(null, 'egg', 40, 30, g => { rr(-14, -9, 28, 18, 7, g); ink('#b9742f', 2, INK, g); for (let i = -9; i <= 9; i += 4.5) line([[i, -7], [i, 7]], 1.4, '#744115', g); el(-4, -5, 7, 2, 0, g); g.fillStyle = 'rgba(255,230,180,.5)'; g.fill(); }, 3);
const geckoImg = f => bake('gecko' + f, 60, 36, g => { g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-16, f ? 8 : -8, -26, f ? -2 : 2); g.strokeStyle = INK; g.lineWidth = 7; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#e8c9a0'; g.lineWidth = 4; g.stroke(); for (const s of [1, -1]) for (const [x, q] of [[7, f], [-4, !f]]) { line([[x, 0], [x + (q ? 5 : -1), s * 10]], 5, INK, g); line([[x, 0], [x + (q ? 5 : -1), s * 10]], 2.6, '#e8c9a0', g); el(x + (q ? 5 : -1), s * 11, 3, 3, 0, g); ink('#e8c9a0', 1.3, INK, g); } el(1, 0, 11, 6, 0, g); ink('#e8c9a0', 2, INK, g); el(15, 0, 8, 6.6, 0, g); ink('#f0d6b2', 2, INK, g); for (const s of [1, -1]) { el(16, s * 5, 3.2, 3.2, 0, g); ink('#fff', 1.2, INK, g); el(17, s * 5, 1.5, 1.5, 0, g); g.fillStyle = INK; g.fill(); } for (const [x, y] of [[-4, -2], [1, 2], [5, -2], [-1, 0]]) { el(x, y, 1.3, 1.1, 0, g); g.fillStyle = '#b78a5a'; g.fill(); } }, 3);
// 旯犽：大得很有禮貌的蜘蛛
function layaDraw(L) {
  ctx.save(); ctx.translate(L.x, L.y); shade(ctx, 0, 6, 34, 20, .3); ctx.rotate(L.a); for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const b = [.55, 1.15, 1.85, 2.55][i], q = Math.sin(L.leg + i * 1.7 + (s > 0 ? 0 : 1.6)) * .16, a = s * (b + q); for (const [w, c] of [[8, INK], [4.6, '#9a6f45']]) line([[0, s * 5], [Math.cos(a) * 34, Math.sin(a) * 32], [Math.cos(a + s * .14) * 62, Math.sin(a + s * .14) * 56]], w, c); }
  el(-17, 0, 17, 13); ink('#a97c50', 3, INK); for (const x of [-24, -17, -10]) { ctx.beginPath(); ctx.moveTo(x, -8); ctx.quadraticCurveTo(x + 5, 0, x, 8); ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 2; ctx.stroke(); } el(6, 0, 15, 13); ink('#bb8c5e', 3, INK); for (const s of [1, -1]) { el(15, s * 5, 4.4, 4.4); ink('#fff', 1.6, INK); el(16.5, s * 5, 2, 2); ink(INK, 0); el(10, s * 9, 2, 2); ink(INK, 0); } line([[20, -3], [24, 0], [20, 3]], 2, INK); ctx.restore();
}
// 拖鞋（俯視，鞋頭朝右）
const slipArt = (g, s = 1) => { g.save(); g.scale(s, s); const p = () => { g.beginPath(); g.moveTo(-13, -5); g.bezierCurveTo(-6, -8, 2, -5, 8, -7.5); g.bezierCurveTo(16, -8, 16, 8, 8, 7.5); g.bezierCurveTo(2, 5, -6, 8, -13, 5); g.bezierCurveTo(-16, 3, -16, -3, -13, -5); g.closePath(); }; p(); ink('#f7f7f2', 2.4, INK, g); g.save(); p(); g.clip(); g.strokeStyle = '#d8dfe8'; g.lineWidth = 1; for (let x = -14; x < 14; x += 3) { g.beginPath(); g.moveTo(x, -9); g.lineTo(x, 9); g.stroke(); } g.restore(); g.beginPath(); g.moveTo(11, 0); g.quadraticCurveTo(5, -4, -1, -7.4); g.moveTo(11, 0); g.quadraticCurveTo(5, 4, -1, 7.4); g.strokeStyle = INK; g.lineWidth = 7; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#2f73d9'; g.lineWidth = 4.2; g.stroke(); g.restore(); };
const slipImg = bake.bind(null, 'slip', 38, 24, g => slipArt(g), 4);
const clogArt = g => { g.beginPath(); g.moveTo(-15, -6); g.bezierCurveTo(0, -8, 14, -9, 15, 0); g.bezierCurveTo(14, 9, 0, 8, -15, 6); g.closePath(); ink('#c98a4a', 2.6, INK, g); line([[-10, -3], [8, -3]], 1, '#8b5426', g); line([[-9, 2], [9, 3]], 1, '#8b5426', g); g.beginPath(); g.moveTo(3, -9); g.quadraticCurveTo(10, 0, 3, 9); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#c8352a'; g.lineWidth = 6; g.stroke(); };
const clogImg = bake.bind(null, 'clog', 42, 28, clogArt, 4);
const dusterArt = g => { line([[-26, 0], [2, 0]], 5.4, INK, g); line([[-26, 0], [2, 0]], 3, '#d9a75c', g); for (const [x, r] of [[2, 6], [7, 8], [13, 9], [19, 8], [24, 5]]) { el(x, 0, r * .9, r, 0, g); ink('#8b2f1c', 1.8, INK, g); } for (let i = 0; i < 14; i++) line([[2 + i * 1.7, i % 2 ? -5 : 5], [i * 1.7, i % 2 ? -8 : 8]], 1.4, i % 3 ? '#c9642e' : '#2f6f52', g); };
const dusterImg = bake.bind(null, 'duster', 64, 28, dusterArt, 3);
const hangerArt = g => { g.beginPath(); g.moveTo(0, -5); g.lineTo(-19, 9); g.lineTo(19, 9); g.closePath(); g.moveTo(0, -5); g.bezierCurveTo(0, -10, 6, -9, 5, -14); g.bezierCurveTo(4, -18, -3, -17, -3, -13); g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#ff5f8f'; g.lineWidth = 3; g.stroke(); };
const hangerImg = bake.bind(null, 'hanger', 50, 40, hangerArt, 3);
const trapArt = (g, big) => { const s = big ? 1.5 : 1; g.save(); g.scale(s, s); poly([[-20, 4], [0, -16], [20, 4]], g); ink(big ? '#d9483a' : '#e8553d', 2.4, INK, g); rr(-16, 2, 32, 17, 2, g); ink('#ffe08a', 2.4, INK, g); rr(-6, 6, 12, 13, 2, g); ink('#3a1c12', 1.8, INK, g); T(tr('trapArt'), 11, 10, 7, { fill: '#a82f1f' }, g); if (big) { rr(-14, -26, 28, 12, 2, g); ink('#fff', 1.8, INK, g); T(tr('trapArt.2'), 0, -20, 7.5, { fill: '#c8352a' }, g); } g.restore(); };
const trapImg = big => bake('trap' + big, big ? 74 : 50, big ? 90 : 46, g => trapArt(g, big), 3);
const coilArt = (g, r, c) => { for (const [w, q] of [[4.8, INK], [2.6, c]]) { g.beginPath(); for (let a = 0; a < TAU * 2.6; a += .15) { const d = 2 + a * r / (TAU * 2.6); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.strokeStyle = q; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(); } el(Math.cos(TAU * .6) * (r + 2), Math.sin(TAU * .6) * (r + 2), 2.6, 2.6, 0, g); g.fillStyle = '#ff7a2f'; g.fill(); };
const sprayArt = g => { rr(-8, -8, 16, 26, 3, g); ink('#e3362b', 2.4, INK, g); g.fillStyle = '#ffd23f'; g.fillRect(-7, 0, 14, 9); T(tr('sprayArt'), 0, 5, 8, { fill: INK }, g); rr(-5, -14, 10, 7, 2, g); ink('#e9eef5', 2, INK, g); for (let i = 0; i < 3; i++) { el(-14 - i * 4, -13 + (i - 1) * 4, 2.2, 2.2, 0, g); g.fillStyle = '#c9f0ff'; g.fill(); } };
const racketArt = (g, big) => { line([[-3, 6], [-14, 19]], 8, INK, g); line([[-3, 6], [-14, 19]], 4.6, big ? '#e3362b' : '#2f73d9', g); g.save(); g.translate(5, -4); g.rotate(-.7); el(0, 0, 14, 11, 0, g); ink('#fdfdf5', 3.4, INK, g); g.save(); el(0, 0, 12, 9, 0, g); g.clip(); g.strokeStyle = '#8c96a5'; g.lineWidth = .9; for (let i = -14; i < 15; i += 3.4) { g.beginPath(); g.moveTo(i, -12); g.lineTo(i, 12); g.moveTo(-15, i); g.lineTo(15, i); g.stroke(); } g.restore(); g.restore(); poly([[6, -13], [1, -3], [6, -4], [3, 5], [12, -7], [7, -6], [10, -13]], g); ink('#ffd23f', 1.4, INK, g); };
// 圖示（32 見方）
const PICO = {
  drink(g) { rr(-7, -8, 14, 24, 3, g); ink('#7a3d10', 2.2, INK, g); rr(-4, -15, 8, 7, 2, g); ink('#ffd23f', 2, INK, g); g.fillStyle = '#ffd23f'; g.fillRect(-6, -2, 12, 11); T(tr('PICO'), 0, 4, 9, { fill: '#c8352a' }, g); },
  soup(g) { g.beginPath(); g.moveTo(-15, -2); g.bezierCurveTo(-14, 14, 14, 14, 15, -2); g.closePath(); ink('#fff', 2.4, INK, g); el(0, -2, 15, 5, 0, g); ink('#f0b948', 2.2, INK, g); el(-4, -3, 5, 3, 0, g); ink('#ffe6b8', 1.4, INK, g); line([[4, -5], [12, -13]], 3, INK, g); for (const x of [-7, 0]) { g.beginPath(); g.moveTo(x, -9); g.quadraticCurveTo(x + 4, -12, x, -16); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); } },
  fan(g) { line([[0, 4], [0, 15]], 5, INK, g); el(0, 16, 9, 3, 0, g); ink('#5bb2a8', 2, INK, g); el(0, -3, 14, 14, 0, g); ink('#e9f6f4', 2.6, INK, g); for (let i = 0; i < 3; i++) { g.save(); g.translate(0, -3); g.rotate(i * TAU / 3); el(0, -6, 4, 6, .4, g); ink('#5bb2a8', 1.4, INK, g); g.restore(); } el(0, -3, 2.6, 2.6, 0, g); ink('#ffd23f', 1.4, INK, g); },
  amulet(g) { line([[-5, -16], [0, -9], [5, -16]], 2, '#c8352a', g); poly([[-9, -9], [9, -9], [11, 14], [0, 17], [-11, 14]], g); ink('#e3362b', 2.4, INK, g); rr(-6, -5, 12, 17, 2, g); ink('#ffd23f', 1.4, INK, g); T(tr('PICO.2'), 0, 0, 8, { fill: '#a82f1f' }, g); T(tr('PICO.3'), 0, 8, 8, { fill: '#a82f1f' }, g); },
  mask(g) { for (const s of [1, -1]) { g.beginPath(); g.ellipse(s * 13, 1, 5, 7, 0, 0, TAU); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke(); } rr(-13, -8, 26, 18, 6, g); ink('#8fd3f0', 2.4, INK, g); for (const y of [-3, 1, 5]) line([[-10, y], [10, y]], 1.2, '#5aa5c6', g); },
  vacuum(g) { rr(-15, -2, 22, 15, 7, g); ink('#e3362b', 2.4, INK, g); el(-9, 13, 4, 4, 0, g); ink('#444', 1.6, INK, g); el(3, 13, 3, 3, 0, g); ink('#444', 1.6, INK, g); g.beginPath(); g.moveTo(4, 2); g.bezierCurveTo(16, -14, 2, -16, 12, -16); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#9aa4b2'; g.lineWidth = 2.4; g.stroke(); },
  steps(g) { g.save(); g.translate(-5, -5); g.rotate(-.9); slipArt(g, .75); g.restore(); g.save(); g.translate(6, 7); g.rotate(-.9); slipArt(g, .75); g.restore(); },
};
const WICO = {
  slipper: g => { g.rotate(-.8); slipArt(g, 1.05); }, duster: g => { g.rotate(-.8); g.scale(.62, .62); dusterArt(g); }, racket: g => racketArt(g), coil: g => coilArt(g, 14, '#4f9a4a'), spray: g => { g.translate(4, 0); sprayArt(g); }, trap: g => { g.scale(.78, .78); trapArt(g); }, gecko: g => { g.rotate(-.6); g.scale(.62, .62); g.drawImage(geckoImg(0).c, -30, -18, 60, 36); },
  clog: g => { g.rotate(-.8); clogArt(g); }, hanger: g => { g.scale(.85, .85); hangerArt(g); }, hv: g => racketArt(g, 1), incense: g => { line([[0, -17], [0, -4]], 2, INK, g); g.translate(0, 3); g.scale(1, .8); coilArt(g, 15, '#d9a04a'); }, fog: g => { rr(-10, -2, 20, 18, 3, g); ink('#4a90d9', 2.4, INK, g); T(tr('WICO.fog'), 0, 8, 10, { st: INK, lw: 2 }, g); for (const [x, y, r] of [[-7, -9, 6], [3, -12, 7], [9, -6, 5]]) { el(x, y, r, r * .8, 0, g); ink('#eef6fb', 1.6, INK, g); } }, mansion: g => { rr(-11, -14, 22, 30, 2, g); ink('#ffe08a', 2.4, INK, g); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { g.fillStyle = (x + y) % 2 ? '#5aa5c6' : '#a82f1f'; g.fillRect(-8 + x * 6, -10 + y * 7, 4, 4); } rr(-3, 9, 6, 7, 1, g); ink('#3a1c12', 1, INK, g); }, gang: g => { g.save(); g.translate(-4, -7); g.rotate(-.5); g.scale(.48, .48); g.drawImage(geckoImg(0).c, -30, -18, 60, 36); g.restore(); g.save(); g.translate(4, 1); g.rotate(.2); g.scale(.48, .48); g.drawImage(geckoImg(1).c, -30, -18, 60, 36); g.restore(); g.save(); g.translate(-3, 9); g.rotate(-.2); g.scale(.48, .48); g.drawImage(geckoImg(0).c, -30, -18, 60, 36); g.restore(); },
};
const icon = k => bake('ico-' + k, 42, 42, g => (WICO[k] || PICO[k] || PICO.soup)(g), 3.5);

// ---------- 主角：吊嘎、四角褲、只剩一隻拖鞋 ----------
function heroDraw(g, o) {
  const { step = 0, moving = 0, face = 1, scare = 0, thr = 0, itch = 0, dead = 0, t = 0 } = o; g.save(); if (dead) { g.translate(0, -8); g.rotate(-1.4 * Math.min(1, dead)); } g.scale(face, 1); const s = moving ? Math.sin(step * 2) : 0, b = moving ? Math.abs(Math.cos(step * 2)) * 2.4 : Math.sin(t * 3) * .7; const sk = '#f2c39a';
  for (const [x, q, slip] of [[-6, s, 0], [6, -s, 1]]) { line([[x, -16], [x + q * 5, -5]], 7.6, INK, g); line([[x, -16], [x + q * 5, -5]], 4.4, sk, g); g.save(); g.translate(x + q * 5 + 1.5, -2.5 - Math.max(0, q) * 2); if (slip) { rr(-6, 0, 14, 4, 2, g); ink('#f7f7f2', 1.8, INK, g); line([[-1, 1], [5, -1]], 3, '#2f73d9', g); } else { el(0, 0, 6, 3, 0, g); ink(sk, 1.8, INK, g); } g.restore(); }
  g.translate(0, -b); rr(-11.5, -27, 23, 14, 4, g); ink('#4a90d9', 2.4, INK, g); g.save(); rr(-11.5, -27, 23, 14, 4, g); g.clip(); g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = -10; i < 12; i += 5) g.fillRect(i, -28, 1.6, 16); for (let y = -25; y < -12; y += 5) g.fillRect(-13, y, 26, 1.6); g.restore();
  const arm = (x, a, l) => { const X = x + Math.cos(a) * l, Y = -38 + Math.sin(a) * l; line([[x, -38], [X, Y]], 7.4, INK, g); line([[x, -38], [X, Y]], 4.4, sk, g); return [X, Y]; };
  if (scare > 0) { arm(-10, -2.3, 13); } else arm(-10, itch > 0 ? -.4 + Math.sin(t * 40) * .3 : 1.9 + s * .5, 12);
  g.beginPath(); g.moveTo(-10, -42); g.lineTo(10, -42); g.lineTo(12, -24); g.lineTo(-12, -24); g.closePath(); ink('#fbfbf6', 2.4, INK, g); el(0, -42, 5.5, 4, 0, g); g.fillStyle = sk; g.fill(); line([[-7, -42], [-6, -33]], 1, '#d5d8d3', g); line([[5, -30], [5, -26]], 1, '#d5d8d3', g);
  const aa = scare > 0 ? -.9 : thr > 0 ? -1.9 + (1 - thr / .18) * 2.2 : 1.1 - s * .5; const [hx, hy] = arm(10, aa, 13); if (thr <= 0 && !scare) { g.save(); g.translate(hx + 2, hy + 1); g.rotate(aa); slipArt(g, .62); g.restore(); }
  el(0, -55, 14.5, 14, 0, g); ink(sk, 2.6, INK, g); el(-14, -54, 3, 4, 0, g); ink(sk, 2, INK, g); g.beginPath(); g.moveTo(-15, -56); g.bezierCurveTo(-18, -74, -8, -72, -7, -76); g.lineTo(-2, -71); g.lineTo(3, -77); g.lineTo(6, -71); g.lineTo(13, -73); g.bezierCurveTo(17, -66, 16, -60, 14, -58); g.bezierCurveTo(8, -64, -6, -65, -10, -58); g.closePath(); ink('#2d1c1a', 2.2, INK, g);
  if (scare > 0) { for (const x of [-2, 8]) { el(x, -55, 5, 5.6, 0, g); ink('#fff', 1.8, INK, g); el(x + .8, -55, 1.4, 1.4, 0, g); ink(INK, 0, INK, g); } el(3.5, -45.5, 4.6, 4, 0, g); ink('#8b1d1d', 1.8, INK, g); g.fillStyle = '#8fd3f0'; el(-13, -64, 2.2, 3.6, -.5, g); g.fill(); } else if (dead) { for (const x of [-2, 8]) { line([[x - 2.6, -57], [x + 2.6, -52]], 1.8, INK, g); line([[x + 2.6, -57], [x - 2.6, -52]], 1.8, INK, g); } line([[1, -46], [7, -46]], 1.8, INK, g); } else { for (const x of [-1, 8]) { el(x, -54.5, 2, t % 3.4 > 3.25 ? .4 : 2.8, 0, g); ink(INK, 0, INK, g); line([[x - 4, -50.4], [x + 2, -49.8]], 1, '#b98a68', g); } line([[-4, -60], [1.5, -59]], 2, INK, g); line([[6, -59], [11, -60]], 2, INK, g); line([[1, -46.6], [4, -45.6], [7, -46.8]], 1.8, INK, g); }
  g.restore();
}

// ---------- 頭目：站起來跟你講話 ----------
function bossDraw(g, k, t, o = {}) {
  const w = Math.sin(t * 5), c1 = k === 'uncle' ? '#8a4420' : k === 'lord' ? '#6d2d18' : '#4a2a1e', c2 = k === 'uncle' ? '#c07838' : k === 'lord' ? '#a55a2a' : '#8d6a4e', s = k === 'ancestor' ? 1.12 : 1; g.save(); g.scale(s, s); g.translate(0, w * 1.4);
  if (o.fly) for (const q of [1, -1]) { g.save(); g.translate(0, -62); g.scale(q, 1); g.rotate(-.5 + Math.sin(t * 42) * .45); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(30, -46, 92, -40, 84, -6); g.bezierCurveTo(72, 18, 24, 14, 0, 8); g.closePath(); g.globalAlpha = .86; ink('#e9b878', 3.4, INK, g); g.globalAlpha = 1; line([[4, 2], [74, -16]], 2, '#9b6a35', g); line([[14, 5], [64, 2]], 1.6, '#9b6a35', g); g.restore(); }
  for (const q of [1, -1]) for (let i = 0; i < 3; i++) { const y = [-74, -52, -22][i], a = q > 0 ? 0 : 1, sw = Math.sin(t * 5 + i * 2 + a) * 4, X = q * [54, 58, 30][i], Y = [-88 + sw, -46 - sw, 2][i]; const P = [[q * 20, y], [q * [42, 44, 30][i], y + [4, 6, 4][i]], [X, Y]]; line(P, 9, INK, g); line(P, 5, '#7a3f1d', g); if (k === 'uncle') { g.save(); g.translate(X + q * 3, Y - (i === 2 ? 1 : 0)); g.rotate(i === 2 ? (q > 0 ? 0 : Math.PI) : q > 0 ? -.7 + sw * .05 : Math.PI + .7 - sw * .05); slipArt(g, 1); g.restore(); } }
  g.beginPath(); g.moveTo(0, -98); g.bezierCurveTo(36, -96, 34, -4, 0, 0); g.bezierCurveTo(-34, -4, -36, -96, 0, -98); g.closePath(); ink(c1, 4, INK, g); g.save(); g.clip(); el(0, -44, 19, 42, 0, g); g.fillStyle = c2; g.fill(); for (let y = -76; y < 0; y += 13) { g.beginPath(); g.moveTo(-20, y); g.quadraticCurveTo(0, y + 7, 20, y); g.strokeStyle = 'rgba(42,23,18,.45)'; g.lineWidth = 2; g.stroke(); }
  if (k === 'uncle') { g.beginPath(); g.moveTo(-16, -92); g.quadraticCurveTo(-12, -72, 0, -70); g.quadraticCurveTo(12, -72, 16, -92); g.lineTo(40, -92); g.lineTo(40, -26); g.quadraticCurveTo(0, -18, -40, -26); g.lineTo(-40, -92); g.closePath(); ink('#fbfbf6', 2.6, INK, g); line([[-12, -50], [-9, -28]], 1.6, '#cfd3cd', g); line([[13, -52], [10, -30]], 1.6, '#cfd3cd', g); el(7, -40, 4, 3, 0, g); g.fillStyle = '#e2c79a'; g.fill(); }
  if (k === 'lord') { g.beginPath(); g.moveTo(-40, -96); g.lineTo(-7, -96); g.lineTo(0, -58); g.lineTo(7, -96); g.lineTo(40, -96); g.lineTo(40, 6); g.lineTo(6, 6); g.lineTo(0, -58); g.lineTo(-6, 6); g.lineTo(-40, 6); g.closePath(); ink('#7a2fa0', 2.6, INK, g); for (const [x, y] of [[-22, -70], [-24, -40], [22, -62], [25, -30], [-20, -14], [19, -8]]) { el(x, y, 4, 4, 0, g); g.fillStyle = '#ffd23f'; g.fill(); } }
  if (k === 'ancestor') { g.fillStyle = '#7d1f1f'; g.fillRect(-44, -80, 88, 90); for (const [x, y] of [[-20, -58], [20, -58], [-20, -24], [20, -24]]) { el(x, y, 9, 9, 0, g); ink('#c99a34', 1.6, INK, g); T(tr('bossDraw'), x, y + .5, 11, { fill: '#7d1f1f' }, g); } line([[0, -84], [0, 6]], 3, '#ffd23f', g); }
  g.restore(); g.beginPath(); g.moveTo(0, -98); g.bezierCurveTo(36, -96, 34, -4, 0, 0); g.bezierCurveTo(-34, -4, -36, -96, 0, -98); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
  if (k === 'lord') { g.beginPath(); g.arc(0, -86, 22, .3, Math.PI - .3); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#ffd23f'; g.lineWidth = 4.6; g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]); el(0, -63, 7, 7, 0, g); ink('#ffd23f', 2.4, INK, g); T(tr('bossDraw.2'), 0, -62.6, 8, { fill: '#7a2010' }, g); }
  for (const q of [1, -1]) { g.beginPath(); g.moveTo(q * 9, -124); g.bezierCurveTo(q * 18, -150, q * 42, -148 + w * 4, q * 52, -126 + w * 5); g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke(); }
  el(0, -108, 27, 22, 0, g); ink(c2, 4, INK, g); const an = o.rage;
  for (const q of [1, -1]) { el(q * 11, -111, 9, 9.5, 0, g); ink('#fff', 2.6, INK, g); el(q * 11 + (o.lx || 0) * 3, -110, 3.4, 3.8, 0, g); ink(an ? '#d12a1f' : INK, 0, INK, g); line([[q * 3, -121 + (an ? 6 : 1)], [q * 20, -125 + (an ? -2 : 3)]], k === 'ancestor' ? 6 : 4, k === 'ancestor' ? '#f1ece0' : INK, g); }
  if (o.talk) { el(0, -95, 8, 3 + Math.abs(Math.sin(t * 17)) * 5, 0, g); ink('#8b1d1d', 2.4, INK, g); } else line([[-7, -96], [0, -94], [8, -97]], 2.8, INK, g);
  if (k === 'uncle') { g.beginPath(); g.moveTo(-27, -119); g.bezierCurveTo(-26, -140, 26, -140, 27, -119); g.closePath(); ink('#4d7d4a', 3.2, INK, g); g.beginPath(); g.moveTo(-34, -117); g.quadraticCurveTo(0, -127, 36, -117); g.quadraticCurveTo(0, -111, -34, -117); ink('#3d683c', 3, INK, g); line([[10, -94], [22, -90]], 3.4, '#f6f1e5', g); el(23, -90, 2, 2, 0, g); ink('#ff7a2f', 0, INK, g); }
  if (k === 'lord') { for (const q of [1, -1]) { rr(q * 11 - 10, -120, 20, 16, 5, g); g.globalAlpha = .55; ink('#5b3a8a', 0, INK, g); g.globalAlpha = 1; g.strokeStyle = '#ffd23f'; g.lineWidth = 2.6; g.stroke(); } g.beginPath(); g.moveTo(-25, -120); g.bezierCurveTo(-30, -142, 24, -144, 27, -121); g.bezierCurveTo(12, -131, -8, -130, -25, -120); ink('#1c1512', 3, INK, g); g.save(); g.translate(-58, -92); g.rotate(-.12 + w * .04); rr(-14, -17, 28, 34, 3, g); ink('#fff', 2.8, INK, g); T(tr('bossDraw.3'), 0, -8, 10, { fill: '#c8352a' }, g); T(tr('bonus'), 0, 6, 10, { fill: INK }, g); g.restore(); }
  if (k === 'ancestor') { g.beginPath(); g.moveTo(-9, -93); g.quadraticCurveTo(-12, -62, 0, -52); g.quadraticCurveTo(12, -62, 9, -93); g.quadraticCurveTo(0, -87, -9, -93); ink('#f1ece0', 2.6, INK, g); g.beginPath(); g.moveTo(-24, -121); g.bezierCurveTo(-22, -140, 22, -140, 24, -121); g.closePath(); ink('#1f1a2a', 3, INK, g); el(0, -137, 4, 4, 0, g); ink('#c8352a', 2, INK, g); line([[60, 4], [60, -96]], 7, INK, g); line([[60, 4], [60, -96]], 4, '#b07a3c', g); el(60, -98, 7, 6, 0, g); ink('#b07a3c', 3, INK, g); }
  g.restore();
}

// ---------- 家具：x,y 為佔地左上角，往上長高 ----------
const box = (g, x, y, w, h, ht, top, front, o = {}) => { rr(x, y - ht, w, h + ht, o.r || 4, g); ink(front, 0, INK, g); g.save(); rr(x, y - ht, w, h + ht, o.r || 4, g); g.clip(); g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(x, y + h - 8, w, 8); g.fillStyle = top; g.fillRect(x, y - ht, w, h); g.restore(); line([[x + 1, y + h - ht], [x + w - 1, y + h - ht]], 2, INK, g); rr(x, y - ht, w, h + ht, o.r || 4, g); ink(null, 3, INK, g); };
// 有腳的：下面是空的，蟲躲得進去
const legs = (g, x, y, w, h, ht, top, leg, th = 9) => { g.fillStyle = 'rgba(18,8,5,.62)'; rr(x + 3, y + 6, w - 6, h - 6, 4, g); g.fill(); for (const X of [x + 5, x + w - 5]) { line([[X, y + h - ht + 4], [X, y + h - 1]], 8.5, INK, g); line([[X, y + h - ht + 4], [X, y + h - 1]], 4.6, leg, g); } rr(x, y - ht, w, h + th, 5, g); ink(leg, 3, INK, g); rr(x, y - ht, w, h, 5, g); ink(top, 3, INK, g); };
const FUR = {
  altar(g, w, h) { box(g, 0, 0, w, h, 62, '#8f2a1c', '#a63321'); for (let i = 0; i < 3; i++) { rr(10 + i * (w - 20) / 3, h - 50, (w - 32) / 3, 38, 3, g); ink('#7d2115', 2, INK, g); el(10 + i * (w - 20) / 3 + (w - 32) / 6, h - 31, 5, 5, 0, g); ink('#ffd23f', 1.6, INK, g); } rr(w / 2 - 34, -124, 68, 62, 4, g); ink('#c8352a', 3, INK, g); rr(w / 2 - 27, -117, 54, 49, 3, g); ink('#ffd23f', 2, INK, g); T(tr('FUR'), w / 2, -92, 34, { fill: '#a82f1f' }, g); for (const x of [26, w - 26]) { line([[x, -40], [x, -62]], 4, '#5a1a10', g); el(x, -76, 11, 15, 0, g); ink('#ff5b45', 2.4, INK, g); el(x - 3, -80, 3, 6, 0, g); g.fillStyle = 'rgba(255,240,200,.7)'; g.fill(); } el(w / 2, -22, 15, 6, 0, g); ink('#ffd23f', 2.2, INK, g); rr(w / 2 - 15, -30, 30, 14, 5, g); ink('#ffd23f', 2.2, INK, g); for (const x of [-6, 0, 6]) { line([[w / 2 + x, -30], [w / 2 + x * 1.3, -52]], 1.8, '#a82f1f', g); el(w / 2 + x * 1.3, -53, 1.8, 1.8, 0, g); g.fillStyle = '#ffae42'; g.fill(); } for (const [x, c] of [[w / 2 - 44, '#ff9a3c'], [w / 2 + 44, '#ffd23f']]) { el(x, -26, 14, 5, 0, g); ink('#fff', 2, INK, g); for (const [a, b] of [[-6, -31], [6, -31], [0, -38]]) { el(x + a, b, 6, 6, 0, g); ink(c, 1.8, INK, g); } } },
  cal(g) { rr(-26, -10, 52, 62, 3, g); ink('#fffdf4', 2.6, INK, g); rr(-26, -10, 52, 12, 3, g); ink('#c8352a', 2.2, INK, g); T(tr('FUR.2'), 0, -4, 8.5, {}, g); T(tr('calendar'), 0, 18, 28, { fill: '#1f7a3c' }, g); T(tr('FUR.3'), 0, 37, 8.5, { fill: '#a82f1f' }, g); T(tr('FUR.4'), 0, 46, 8.5, { fill: INK }, g); },
  fridge(g, w, h) { box(g, 0, 0, w, h, 92, '#cfe4dc', '#e4f1ec', { r: 8 }); line([[2, h - 62], [w - 2, h - 62]], 2.6, INK, g); line([[w - 14, h - 84], [w - 14, h - 70]], 4, INK, g); line([[w - 14, h - 54], [w - 14, h - 30]], 4, INK, g); for (const [x, y, c, s] of [[14, h - 48, '#ff8f4a', tr('FUR.5')], [36, h - 40, '#ffd23f', tr('FUR.6')], [18, h - 24, '#8fd3f0', tr('FUR.7')]]) { rr(x, y, 21, 12, 2, g); ink(c, 1.2, INK, g); T(s, x + 10.5, y + 6.4, 8, { fill: INK }, g); } box(g, 14, -90, 44, 14, 12, '#d9a75c', '#c08a40'); },
  cooker(g, w, h) { box(g, 0, 0, w, h, 34, '#b98a5a', '#9c6e42'); g.fillStyle = 'rgba(18,8,5,.6)'; rr(7, h - 24, w - 14, 22, 3, g); g.fill(); const x = w / 2; rr(x - 26, -56, 52, 40, 10, g); ink('#3f9a5a', 2.8, INK, g); el(x, -56, 26, 9, 0, g); ink('#dfe6ea', 2.6, INK, g); el(x, -61, 5, 4, 0, g); ink('#222', 1.6, INK, g); for (const s of [1, -1]) { rr(x + s * 30 - 5, -46, 10, 8, 3, g); ink('#222', 1.8, INK, g); } rr(x - 7, -32, 14, 12, 2, g); ink('#e9eef0', 1.6, INK, g); rr(x - 3, -28, 6, 8, 1, g); ink('#c8352a', 1.2, INK, g); },
  bench(g, w, h) { g.fillStyle = 'rgba(18,8,5,.6)'; rr(4, 10, w - 8, h - 10, 4, g); g.fill(); for (const X of [8, w - 8]) { line([[X, 0], [X, h - 2]], 13, INK, g); line([[X, 0], [X, h - 2]], 8.4, '#8a4a24', g); } rr(0, -56, w, 44, 7, g); ink('#a55a2c', 3, INK, g); for (let i = 1; i < 5; i++) { rr(i * w / 5 - 16, -49, 32, 30, 5, g); ink('#c37a42', 2, INK, g); } rr(-3, -18, w + 6, h - 6, 6, g); ink('#c37a42', 3, INK, g); for (let i = 1; i < 6; i++) line([[i * w / 6, -16], [i * w / 6, h - 28]], 1.6, '#8a4a24', g); rr(w * .56, -15, 52, 30, 6, g); ink('#ff8fb0', 2.4, INK, g); for (const [a, b] of [[10, 9], [26, 18], [40, 8]]) { el(w * .56 + a, -15 + b, 3.4, 3.4, 0, g); g.fillStyle = '#fff'; g.fill(); } },
  table(g, w, h) { legs(g, 0, 0, w, h, 30, '#7fb5a0', '#6b4a30'); for (const [x, y] of [[26, -14], [w - 34, 8]]) { el(x, y, 13, 7, 0, g); ink('#fff', 2, INK, g); el(x, y, 8, 4, 0, g); ink('#e0a24a', 1.2, INK, g); } rr(w / 2 - 6, -36, 15, 24, 3, g); ink('#e9b04a', 2.2, INK, g); line([[w / 2 + 3, -36], [w / 2 + 7, -48]], 2.6, '#ff5f8f', g); for (const y of [-30, -25, -20]) { el(w / 2 + 1.5, y + 6, 1.6, 1.6, 0, g); g.fillStyle = INK; g.fill(); } },
  tv(g, w, h) { box(g, 0, 0, w, h, 24, '#a87848', '#8a5c34'); g.fillStyle = 'rgba(18,8,5,.62)'; rr(8, h - 19, w - 16, 18, 3, g); g.fill(); rr(w / 2 - 38, -78, 76, 58, 7, g); ink('#4a4038', 3, INK, g); rr(w / 2 - 32, -72, 52, 44, 8, g); ink('#6fc7e8', 2, INK, g); el(w / 2 - 18, -52, 8, 9, 0, g); ink('#f2c39a', 1.6, INK, g); rr(w / 2 - 28, -40, 44, 9, 1, g); ink('#e3362b', 0, INK, g); T(tr('FUR.8'), w / 2 - 6, -35.3, 6.4, { fill: '#fff' }, g); for (const y of [-64, -54]) { el(w / 2 + 29, y, 3.6, 3.6, 0, g); ink('#cfc6b8', 1.4, INK, g); } line([[w / 2 - 5, -78], [w / 2 - 20, -98]], 2, INK, g); line([[w / 2 + 5, -78], [w / 2 + 18, -100]], 2, INK, g); },
  stool(g, w, h) { g.fillStyle = 'rgba(18,8,5,.5)'; rr(3, 4, w - 6, h - 5, 4, g); g.fill(); for (const [x, q] of [[6, -3], [w - 6, 3]]) { line([[x, -10], [x + q, h - 1]], 8, INK, g); line([[x, -10], [x + q, h - 1]], 4.6, '#d9352b', g); } rr(0, -22, w, h - 4, 7, g); ink('#ff5a48', 2.8, INK, g); el(w / 2, -10, 3.4, 2.4, 0, g); ink('#8b1d1d', 1.4, INK, g); g.fillStyle = 'rgba(255,255,255,.35)'; rr(4, -19, w - 8, 5, 3, g); g.fill(); },
  fan(g, w, h) { const x = w / 2; el(x, h - 8, 17, 8, 0, g); ink('#5bb2a8', 2.6, INK, g); line([[x, h - 10], [x, -26]], 8, INK, g); line([[x, h - 10], [x, -26]], 4.6, '#e9f6f4', g); el(x, -44, 25, 25, 0, g); ink('rgba(233,246,244,.9)', 2.8, INK, g); for (let i = 0; i < 3; i++) { g.save(); g.translate(x, -44); g.rotate(i * TAU / 3 + .3); el(0, -11, 8, 11, .4, g); ink('#5bb2a8', 1.6, INK, g); g.restore(); } g.strokeStyle = 'rgba(42,23,18,.4)'; g.lineWidth = 1; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(x, -44); g.lineTo(x + Math.cos(i * TAU / 12) * 24, -44 + Math.sin(i * TAU / 12) * 24); g.stroke(); } el(x, -44, 5, 5, 0, g); ink('#ffd23f', 2, INK, g); },
  bed(g, w, h) { g.fillStyle = 'rgba(18,8,5,.62)'; rr(4, 20, w - 8, h - 20, 4, g); g.fill(); for (const X of [8, w - 8]) { line([[X, h - 24], [X, h - 2]], 12, INK, g); line([[X, h - 24], [X, h - 2]], 7.6, '#8a5c34', g); } rr(-3, -62, w + 6, 46, 8, g); ink('#8a5c34', 3, INK, g); rr(0, -26, w, h + 6, 10, g); ink('#fdf6e6', 3, INK, g); rr(18, -20, 78, 38, 10, g); ink('#fff', 2.6, INK, g); rr(w - 98, -18, 78, 38, 10, g); ink('#fff', 2.6, INK, g); rr(0, 28, w, h - 48, 10, g); ink('#e8475f', 3, INK, g); g.save(); rr(0, 28, w, h - 48, 10, g); g.clip(); for (let i = 0; i < 9; i++) { const x = 24 + (i % 4) * 58 + (i > 3 ? 26 : 0), y = 54 + (i / 4 | 0) * 42; for (let q = 0; q < 5; q++) { el(x + Math.cos(q * TAU / 5) * 9, y + Math.sin(q * TAU / 5) * 9, 7, 7, 0, g); g.fillStyle = '#ffd9e2'; g.fill(); } el(x, y, 4.6, 4.6, 0, g); g.fillStyle = '#ffd23f'; g.fill(); } g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, h - 40, w, 24); g.restore(); },
  desk(g, w, h) { legs(g, 0, 0, w, h, 34, '#d8b07a', '#8a5c34'); rr(24, -72, 58, 38, 4, g); ink('#2b2f38', 2.6, INK, g); rr(28, -68, 50, 30, 2, g); ink('#bfe3ff', 0, INK, g); T(tr('FUR.9'), 53, -58, 10, { fill: '#1d4f91' }, g); T(tr('FUR.10'), 53, -47, 7.4, { fill: '#c8352a' }, g); rr(20, -34, 66, 13, 3, g); ink('#9aa4b2', 2.2, INK, g); rr(w - 56, -30, 40, 26, 3, g); ink('#fff', 2, INK, g); T(tr('FUR.11'), w - 36, -17, 11, { fill: '#c8352a' }, g); el(w - 14, 4, 6, 5, 0, g); ink('#ffd23f', 1.8, INK, g); },
  boxes(g, w, h) { box(g, 0, 0, w * .62, h, 36, '#e0b57a', '#c99556'); box(g, w * .55, 14, w * .45, h - 14, 24, '#d8a868', '#bd8748'); box(g, 8, -36, w * .46, 28, 24, '#e8c08a', '#d09c5c'); T(tr('FUR.12'), w * .31, h - 16, 11, { fill: '#7a4a1c' }, g); T(tr('FUR.13'), w * .29, -20, 7.6, { fill: '#7a4a1c' }, g); },
  shoes(g, w, h) { box(g, 0, 0, w, h, 26, '#b98a5a', '#9c6e42'); g.fillStyle = 'rgba(18,8,5,.62)'; rr(6, h - 24, w - 12, 22, 3, g); g.fill(); for (const [x, y] of [[20, -10], [22, 6], [58, -8], [62, 8], [92, 0]]) { g.save(); g.translate(x, y - 8); g.rotate(-.1); slipArt(g, .72); g.restore(); } },
  tank(g, w, h) { const x = w / 2; for (const q of [14, w - 14]) line([[q, h - 24], [q, h]], 8, INK, g); rr(8, -92, w - 16, h + 72, 18, g); ink('#c9d2d8', 3, INK, g); el(x, -92, w / 2 - 8, 17, 0, g); ink('#e6ecf0', 3, INK, g); el(x, -97, 14, 6, 0, g); ink('#b9c4cc', 2.4, INK, g); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(22, -72, 9, h + 34); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(w - 34, -72, 18, h + 40); for (const y of [-48, 0, 40]) line([[9, y], [w - 9, y]], 2, '#98a4ad', g); T(tr('FUR.14'), x, -20, 19, { fill: '#5e6b75' }, g); },
  ac(g, w, h) { box(g, 0, 0, w, h, 34, '#eef1ee', '#dfe4e0'); el(w * .4, h - 28, 22, 20, 0, g); ink('#aab4b0', 2.4, INK, g); for (let i = 0; i < 4; i++) { g.save(); g.translate(w * .4, h - 28); g.rotate(i * TAU / 4 + .4); el(0, -9, 5, 9, .3, g); ink('#6b7672', 1, INK, g); g.restore(); } for (const y of [-14, -7, 0, 7]) line([[w * .7, h - 28 + y], [w - 10, h - 28 + y]], 1.8, '#8a948f', g); line([[w - 8, h - 2], [w + 4, h + 8]], 3, '#8a948f', g); },
  gas(g, w, h) { for (const x of [18, w - 22]) { rr(x - 16, -52, 32, h + 48, 12, g); ink('#8f9ba3', 3, INK, g); rr(x - 9, -64, 18, 14, 4, g); ink('#b9c4cc', 2.2, INK, g); rr(x - 15, -22, 30, 15, 1, g); ink('#e3362b', 0, INK, g); T(tr('FUR.5'), x, -14, 11, {}, g); } },
  washer(g, w, h) { box(g, 0, 0, w, h, 50, '#f2f5f3', '#e2e8e5', { r: 8 }); rr(10, -44, w - 20, h - 18, 6, g); ink('#bfe3ff', 2.4, INK, g); rr(8, h - 42, w - 16, 11, 3, g); ink('#8fd3f0', 1.8, INK, g); for (const x of [16, 28]) { el(x, h - 36.5, 3, 3, 0, g); ink('#fff', 1.2, INK, g); } T(tr('FUR.15'), w / 2, h - 16, 9, { fill: '#6b7672' }, g); },
  line(g, w) { for (const x of [0, w]) { line([[x, 10], [x, -76]], 7, INK, g); line([[x, 10], [x, -76]], 3.8, '#9aa4b2', g); } line([[0, -72], [w / 2, -66], [w, -72]], 2.6, INK, g); for (const [x, c, k] of [[24, '#fbfbf6', 0], [78, '#4a90d9', 1], [128, '#ff8fb0', 0], [178, '#fbfbf6', 1], [222, '#ffd23f', 0]]) { if (k) { poly([[x - 16, -66], [x + 16, -66], [x + 18, -36], [x + 3, -36], [x, -50], [x - 3, -36], [x - 18, -36]], g); ink(c, 2.4, INK, g); if (c === '#4a90d9') for (const y of [-60, -52, -44]) line([[x - 16, y], [x + 16, y]], 1.2, '#dff0ff', g); } else { poly([[x - 9, -68], [x + 9, -68], [x + 22, -58], [x + 16, -48], [x + 12, -52], [x + 12, -26], [x - 12, -26], [x - 12, -52], [x - 16, -48], [x - 22, -58]], g); ink(c, 2.4, INK, g); } } },
  veg(g, w, h) { box(g, 0, 0, w, h, 16, '#6b4426', '#f0f0ea'); for (let i = 0; i < 9; i++) { const x = 14 + (i % 5) * (w - 26) / 4 + (i > 4 ? 14 : 0), y = i > 4 ? 14 : -4; for (const [a, b, r] of [[-7, 0, 8], [7, 0, 8], [0, -6, 9]]) { el(x + a, y + b, r, r * .8, 0, g); ink(i % 2 ? '#5fae4a' : '#7cc75a', 1.8, INK, g); } line([[x, y + 4], [x, y - 8]], 1.6, '#e8f7d8', g); } T(tr('FUR.16'), w / 2, h - 7, 9, { fill: '#7a8a7a' }, g); },
  bucket(g, w, h) { const x = w / 2; g.beginPath(); g.moveTo(0, -18); g.lineTo(w, -18); g.lineTo(w - 5, h); g.lineTo(5, h); g.closePath(); ink('#3f7fd0', 2.8, INK, g); el(x, -18, w / 2, 7, 0, g); ink('#bfe3ff', 2.6, INK, g); el(x + 3, -17, 6, 2, 0, g); g.fillStyle = '#fff'; g.fill(); T(tr('FUR.17'), x, 4, 8.5, {}, g); },
  mattress(g, w, h) { g.fillStyle = 'rgba(18,8,5,.5)'; rr(3, 12, w - 6, h - 12, 4, g); g.fill(); rr(0, -12, w, h, 8, g); ink('#dfe8d8', 3, INK, g); for (let i = 1; i < 6; i++) line([[i * w / 6, -8], [i * w / 6, h - 16]], 1.4, '#a8bba0', g); rr(14, -6, 60, 32, 9, g); ink('#fff', 2.4, INK, g); rr(0, h * .4, w, h * .48, 8, g); ink('#8fb0e0', 2.8, INK, g); for (let i = 0; i < 6; i++) { el(20 + i * 29, h * .62 + (i % 2) * 14, 6, 6, 0, g); g.fillStyle = '#fff'; g.fill(); } },
  stove(g, w, h) { box(g, 0, 0, w, h, 44, '#c9654a', '#a8452e'); g.strokeStyle = 'rgba(42,23,18,.4)'; g.lineWidth = 1.4; for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) { g.strokeRect(x * 28 + (y % 2 ? -14 : 0), h - 42 + y * 14, 28, 14); } for (const x of [62, w - 62]) { rr(x - 22, h - 32, 44, 32, 14, g); ink('#2a120c', 2.8, INK, g); for (const [a, c, r] of [[-7, '#ff7a2f', 12], [6, '#ffd23f', 9]]) { g.beginPath(); g.moveTo(x + a - r * .6, h - 3); g.quadraticCurveTo(x + a, h - 8 - r * 2, x + a + r * .6, h - 3); g.closePath(); g.fillStyle = c; g.fill(); } el(x, -14, 44, 19, 0, g); ink('#3a3330', 3, INK, g); el(x, -16, 35, 13, 0, g); ink('#5a4f4a', 2, INK, g); } el(62, -20, 30, 11, 0, g); ink('#dba65a', 2.4, INK, g); T(tr('FUR.18'), 62, -20, 13, { st: INK, lw: 3 }, g); },
  cupboard(g, w, h) { box(g, 0, 0, w, h, 92, '#7fae8a', '#94c49e'); g.fillStyle = 'rgba(18,8,5,.55)'; rr(8, h - 14, w - 16, 13, 3, g); g.fill(); for (const x of [10, w / 2 + 3]) { rr(x, h - 82, w / 2 - 13, 62, 3, g); ink('#d8ecd8', 2.2, INK, g); g.save(); rr(x, h - 82, w / 2 - 13, 62, 3, g); g.clip(); g.strokeStyle = 'rgba(60,100,70,.45)'; g.lineWidth = .8; for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(x + i * 4, h - 82); g.lineTo(x + i * 4, h - 18); g.moveTo(x, h - 82 + i * 4); g.lineTo(x + 60, h - 82 + i * 4); g.stroke(); } g.restore(); el(x + 26, h - 40, 14, 6, 0, g); ink('#fff', 1.8, INK, g); el(x + 26, h - 43, 9, 5, 0, g); ink('#c98a4a', 1.4, INK, g); } },
  jar(g, w, h) { const x = w / 2; g.beginPath(); g.moveTo(x - 14, -40); g.bezierCurveTo(-8, -26, -2, h, x - 14, h); g.lineTo(x + 14, h); g.bezierCurveTo(w + 2, h, w + 8, -26, x + 14, -40); g.closePath(); ink('#6b3a20', 3, INK, g); el(x, -40, 16, 6, 0, g); ink('#c8352a', 2.6, INK, g); poly([[x, -20], [x + 13, -7], [x, 6], [x - 13, -7]], g); ink('#c8352a', 2, INK, g); T(tr('FUR.19'), x, -7, 9.5, { fill: '#ffd23f' }, g); el(x - 15, -10, 3, 12, .2, g); g.fillStyle = 'rgba(255,230,200,.3)'; g.fill(); },
  round(g, w, h) { el(w / 2, h * .62, w * .46, h * .42, 0, g); g.fillStyle = 'rgba(18,8,5,.6)'; g.fill(); line([[w / 2, 20], [w / 2, h - 12]], 20, INK, g); line([[w / 2, 20], [w / 2, h - 12]], 14, '#8a5c34', g); el(w / 2, h / 2 - 28, w / 2, h * .46, 0, g); ink('#8a5c34', 3, INK, g); el(w / 2, h / 2 - 36, w / 2, h * .46, 0, g); ink('#f7d5d0', 3, INK, g); el(w / 2, h / 2 - 36, w / 2 - 10, h * .46 - 7, 0, g); g.strokeStyle = '#e0867c'; g.lineWidth = 2; g.stroke(); const D = (x, y, c, s) => { el(x, y, 22, 11, 0, g); ink('#fff', 2.2, INK, g); el(x, y - 2, 15, 7, 0, g); ink(c, 1.6, INK, g); if (s) T(s, x, y - 2, 8, { fill: '#fff', st: INK, lw: 2 }, g); }; D(56, 22, '#5fae4a'); D(w - 56, 20, '#c98a4a'); D(w / 2, 2, '#e3362b'); D(74, 58, '#ffd23f'); D(w - 74, 58, '#8a4a24'); D(w / 2, 40, '#f2c39a', tr('FUR.20')); },
};
const furImg = o => bake('fur' + o.t + o.w, o.w + 60, 370, g => { g.translate(-o.w / 2, -40); FUR[o.t](g, o.w, o.h); }, 2);
const drawFur = o => { const b = furImg(o); ctx.drawImage(b.c, o.x + o.w / 2 - b.w / 2, o.y + 40 - 185, b.w, b.h); };

// ---------- 地板＋牆 ----------
let floorC = null, floorK = '';
function makeFloor(id, w, h) {
  const res = 1.5, c = document.createElement('canvas'); c.width = Math.ceil(w * res); c.height = Math.ceil(h * res); const g = c.getContext('2d'); g.scale(res, res); let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  if (id === 'flat') { // 磨石子
    g.fillStyle = '#d9cdb4'; g.fillRect(0, 0, w, h); const cs = ['#a89878', '#8d9a86', '#c08a6a', '#f3ead8', '#7d7468', '#b9b09c']; for (let i = 0; i < 5200; i++) { g.fillStyle = cs[R() * 6 | 0]; const x = R() * w, y = R() * h, s = 1 + R() * 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 1.4, y + s * .3); g.lineTo(x + s, y + s * 1.3); g.lineTo(x - s * .3, y + s); g.fill(); } g.strokeStyle = '#a98a3f'; g.lineWidth = 2.4; for (let x = 0; x <= w; x += 215) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 62; y <= h; y += 176) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    // 塑膠地墊
    rr(395, 1090 - 72, 80, 20, 3, g); g.save(); g.translate(480, 690); rr(-95, -56, 190, 112, 8, g); ink('#8fc2a8', 2.6, 'rgba(42,23,18,.5)', g); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { el(-76 + i * 30, -40 + j * 27, 6, 6, 0, g); g.fillStyle = (i + j) % 2 ? '#fff' : '#ffd9a0'; g.fill(); } g.restore();
  } else if (id === 'roof') { // 綠色防水漆
    g.fillStyle = '#5f9a72'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { el(R() * w, R() * h, 20 + R() * 60, 10 + R() * 26, R() * 3, g); g.fillStyle = R() < .5 ? 'rgba(70,122,88,.5)' : 'rgba(132,186,144,.35)'; g.fill(); } for (let i = 0; i < 16; i++) { el(R() * w, R() * h, 6 + R() * 16, 4 + R() * 9, R() * 3, g); g.fillStyle = '#a7a294'; g.fill(); } g.strokeStyle = 'rgba(42,80,56,.55)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 6; q++) g.lineTo(x += R() * 34 - 12, y += R() * 26 - 6); g.stroke(); }
  } else { // 紅磚六角
    g.fillStyle = '#7d3524'; g.fillRect(0, 0, w, h); const S = 19; for (let r = 0; r * S * 1.5 < h + 40; r++) for (let q = 0; q * S * 1.732 < w + 40; q++) { const x = q * S * 1.732 + (r % 2 ? S * .866 : 0), y = r * S * 1.5; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i * TAU / 6 + TAU / 12) * (S - 1), y + Math.sin(i * TAU / 6 + TAU / 12) * (S - 1)); g.closePath(); const v = R(); g.fillStyle = v < .3 ? '#b4543a' : v < .6 ? '#a94c34' : v < .9 ? '#bd5f42' : '#9b432d'; g.fill(); }
  }
  // 牆
  g.fillStyle = 'rgba(20,8,4,.25)'; g.fillRect(0, 60, w, 12);
  if (id === 'flat') { g.fillStyle = '#f2ead6'; g.fillRect(0, 0, w, 30); g.fillStyle = '#8fbf9f'; g.fillRect(0, 30, w, 31); g.fillStyle = '#6d9c7e'; g.fillRect(0, 29, w, 3); for (const x of [270, 720]) { rr(x - 50, 2, 100, 40, 2, g); ink('#1c2a4a', 3, INK, g); g.strokeStyle = '#e8e2d0'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x - 50 + i * 20, 3); g.lineTo(x - 50 + i * 20, 41); g.stroke(); } for (let i = 0; i < 5; i++) { el(x - 40 + i * 20, 22, 7, 7, 0, g); g.stroke(); } } }
  else if (id === 'roof') { for (let x = 0; x < w; x += 12) { g.fillStyle = x % 24 ? '#7f94a3' : '#9fb3c0'; g.fillRect(x, 0, 12, 61); } for (let i = 0; i < 14; i++) { el(R() * w, 10 + R() * 44, 8 + R() * 14, 5 + R() * 8, 0, g); g.fillStyle = 'rgba(166,92,48,.6)'; g.fill(); } rr(460, 6, 60, 26, 2, g); }
  else { for (let y = 0; y < 60; y += 15) for (let x = 0; x < w; x += 15) { g.fillStyle = (x / 15 + y / 15) % 7 === 3 ? '#8fc0d0' : '#eef1ea'; g.fillRect(x, y, 14, 14); } g.fillStyle = 'rgba(120,70,20,.16)'; g.fillRect(60, 0, 300, 60); }
  g.fillStyle = INK; g.fillRect(0, 59, w, 3); return c;
}
function switchDraw(on, x, y, hot, t) { if (hot) { el(x, y - 30, 26 + Math.sin(t * 8) * 4, 26 + Math.sin(t * 8) * 4); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; ctx.stroke(); } rr(x - 13, y - 48, 26, 34, 4); ink('#fffdf4', 2.8, INK); rr(x - 7, y - 42, 14, 22, 3); ink(on ? '#ffe9a8' : '#c9c2b4', 2, INK); rr(x - 5, on ? y - 41 : y - 31, 10, 10, 2); ink('#fff', 1.6, INK); }

// ---------- 畫面 ----------
let cam = { x: 0, y: 0 }, joy = null, selS = Math.min(SV.stage, 2), clock = 0, titleT = 0, dk = null, dkg = null, paused = false, shopMsg = '';
const instant = new Set(['mom']);
const night = () => G.light ? 0 : 1; let darkA = 0;

function world(dt) {
  const p = G.p, tx = clamp(p.x - VW / 2, Math.min(0, (G.w - VW) / 2), Math.max(0, G.w - VW)), ty = clamp(p.y - VH / 2 - 10, -96, Math.max(-96, G.h - VH + 70)); if (cam.g !== G) { cam = { x: tx, y: ty, g: G }; } const f = 1 - Math.exp(-dt * 7); cam.x += (tx - cam.x) * f; cam.y += (ty - cam.y) * f;
  if (G.w < VW) cam.x = (G.w - VW) / 2;
  const sh = FX.shake, sx = sh ? rnd(-sh, sh) * .4 : 0, sy = sh ? rnd(-sh, sh) * .4 : 0; ctx.fillStyle = '#1d100c'; fillScreen(); ctx.save(); ctx.translate(-cam.x + sx, -cam.y + sy);
  if (floorK !== G.map || FX.newDecal) { floorC = makeFloor(G.map, G.w, G.h); floorK = G.map; FX.newDecal = false; FX.dg = floorC.getContext('2d'); }
  if (FX.splat && FX.splat.length) { const g = FX.dg; for (const s of FX.splat) { g.save(); g.translate(s.x, s.y); g.rotate(s.a); g.globalAlpha = .5; const c = s.k === 'mosq' ? '#8b1d1d' : '#7d7a2c'; for (let i = 0; i < 5; i++) { el(rnd(-s.r, s.r), rnd(-s.r, s.r) * .7, rnd(1.5, s.r * .5), rnd(1, s.r * .32), 0, g); g.fillStyle = c; g.fill(); } g.globalAlpha = .75; if (s.k === 'term') { for (let i = 0; i < 3; i++) { el(rnd(-12, 12), rnd(-8, 8), 8, 2.6, rnd(3), g); g.fillStyle = 'rgba(244,226,191,.8)'; g.fill(); } } else if (s.r > 8) for (let i = 0; i < 3; i++) { const a = rnd(TAU); line([[Math.cos(a) * s.r * .4, Math.sin(a) * s.r * .4], [Math.cos(a) * s.r * 1.2, Math.sin(a) * s.r * .9]], 1.4, '#3a1c10', g); } g.restore(); } FX.splat = []; }
  ctx.drawImage(floorC, 0, 0, G.w, G.h); poly([[0, G.h], [G.w, G.h], [G.w, G.h + 90], [0, G.h + 90]]); ctx.fillStyle = '#2a1712'; ctx.fill(); rr(-14, G.h - 2, G.w + 28, 12, 3); ink('#5c3a28', 2.4);
  // 牆上那塊再往上補
  const wc = G.map === 'flat' ? '#f2ead6' : G.map === 'roof' ? '#8ba0ae' : '#dfe6e0'; ctx.fillStyle = wc; ctx.fillRect(0, -110, G.w, 111); if (G.map === 'roof') { ctx.fillStyle = 'rgba(60,80,95,.35)'; for (let x = 0; x < G.w; x += 24) ctx.fillRect(x, -110, 12, 111); }
  for (const q of G.pud) { ctx.globalAlpha = Math.min(.8, q.t); el(q.x, q.y, q.r, q.r * .6); ink('#9fd0e6', 1.6, 'rgba(42,60,80,.5)'); el(q.x - q.r * .2, q.y - q.r * .1, q.r * .4, q.r * .16); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(); ctx.globalAlpha = 1; }
  if (G.w4.coil) { const w = W('coil'), R = w.r * area(); ctx.save(); ctx.translate(p.x, p.y - 4); el(0, 0, R, R); ctx.fillStyle = G.evo.coil ? 'rgba(255,214,140,.2)' : 'rgba(225,240,220,.2)'; ctx.fill(); ctx.setLineDash([10, 12]); ctx.lineDashOffset = -G.time * 26; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + G.time * .5, d = R * (.45 + .5 * ((G.time * .4 + i * .37) % 1)); el(Math.cos(a) * d, Math.sin(a) * d, 9, 6); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill(); } ctx.restore(); }
  for (const s of G.stomps || []) { el(s.x, s.y, 150 * (1 - s.t / .16 * .6), 100 * (1 - s.t / .16 * .6)); ctx.fillStyle = 'rgba(20,8,4,.4)'; ctx.fill(); }
  // 會飛的落點預告
  for (const e of G.bugs) if (e.st === 'prep' && !e.hid) { const a = Math.atan2(p.y - e.y, p.x - e.x), L = e.boss ? 260 : 150, q = .35 + .3 * Math.sin(G.time * 30); ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a); ctx.fillStyle = `rgba(255,70,40,${q})`; const h = e.boss ? 40 : 11; ctx.beginPath(); ctx.moveTo(10, -h); ctx.lineTo(L, -h * .5); ctx.lineTo(L + 20, 0); ctx.lineTo(L, h * .5); ctx.lineTo(10, h); ctx.fill(); ctx.restore(); }
  for (const t of G.traps) stamp(trapImg(t.big), t.x, t.y - (t.big ? 12 : 4), 0, 1 + Math.max(0, t.pop) * .8);
  for (const d of G.drops) { const y = d.y - d.z; if (d.k === 'coin') { const s = d.v >= 5 ? 6.5 : d.v >= 2 ? 5.4 : 4.4, w = Math.abs(Math.cos(d.t * 5 + d.x)) * .7 + .3; el(d.x, y, s * w, s); ink(d.v >= 5 ? '#ffd23f' : d.v >= 2 ? '#e8edf0' : '#d98f52', 1.5); } else if (d.k === 'inv') { ctx.save(); ctx.translate(d.x, y - 4 + Math.sin(d.t * 4) * 2); ctx.rotate(.15); rr(-9, -12, 18, 24, 1); ink('#fffdf4', 2); T(tr('world'), 0, -6, 6, { fill: '#c8352a' }); line([[-6, 1], [6, 1]], 1.2, '#888'); line([[-6, 5], [4, 5]], 1.2, '#888'); ctx.restore(); } else { el(d.x, y - 6 + Math.sin(d.t * 4) * 2, 15, 15); ink('#ffd23f', 2.4); T(d.s[0], d.x, y - 6 + Math.sin(d.t * 4) * 2, 11, { fill: '#a82f1f', max: 27 }); } }
  // 依深度排序
  const L = []; for (const o of G.items) L.push([o.t === 'cal' ? 61 : o.y + o.h, 0, o]); for (const e of G.bugs) L.push([e.y + (e.z > 8 ? 26 : 0), 1, e]); L.push([p.y + 1, 2, p]); for (const g of G.geckos) L.push([g.y, 3, g]); if (G.laya) L.push([G.laya.y, 4, G.laya]); L.sort((a, b) => a[0] - b[0]);
  const vis = (x, y, m = 80) => x > cam.x - m && x < cam.x + VW + m && y > cam.y - m && y < cam.y + VH + m;
  if (G.st.ev) { const s = SWITCH[G.map]; switchDraw(G.light, s[0], s[1], G.term > 0, clock); }
  for (const [, k, o] of L) { if (k === 0) drawFur(o); else if (k === 1) { if (vis(o.x, o.y)) bugDraw(o); } else if (k === 2) playerDraw(p); else if (k === 3) { stamp(geckoImg(Math.sin(G.time * 12 + o.x) > 0 ? 1 : 0), o.x, o.y, o.a, .9); if (o.tt > 0) { line([[o.x + Math.cos(o.a) * 20, o.y + Math.sin(o.a) * 20], [o.tx, o.ty]], 5, INK); line([[o.x + Math.cos(o.a) * 20, o.y + Math.sin(o.a) * 20], [o.tx, o.ty]], 2.8, '#ff7f8f'); } } else layaDraw(o); }
  // 躲在家具下面：只看得到眼睛
  for (const e of G.bugs) if (e.hid) { const o = inItem(e.x, e.y); if (!o || Math.sin(e.t * 1.7 + e.ph) > .8) continue; const x = clamp(e.x, o.x + 10, o.x + o.w - 10), y = o.y + o.h - 7; for (const s of [-3.4, 3.4]) { el(x + s, y, 2.3, 2.6); ctx.fillStyle = '#fff6c9'; ctx.fill(); } }
  // 武器
  if (G.w4.duster) { const w = W('duster'), R = w.r * area(); for (let i = 0; i < w.n; i++) { const a = G.orb + i * TAU / w.n; if (G.evo.duster) stamp(hangerImg(), p.x + Math.cos(a) * R, p.y - 8 + Math.sin(a) * R, a + G.time * 6, 1.05); else stamp(dusterImg(), p.x + Math.cos(a) * (R - 6), p.y - 8 + Math.sin(a) * (R - 6), a + .5, .82); } }
  for (const s of G.shots) { ctx.globalAlpha = .28; stamp(s.k === 'clog' ? clogImg() : slipImg(), s.x - s.vx * .025, s.y - s.vy * .025, s.a - .5, s.r / 12); ctx.globalAlpha = 1; stamp(s.k === 'clog' ? clogImg() : slipImg(), s.x, s.y, s.a, s.r / 12); }
  for (const c of G.clouds) { ctx.globalAlpha = c.t / c.T * .55; el(c.x, c.y, 26 * (1.3 - c.t / c.T), 22 * (1.3 - c.t / c.T)); ctx.fillStyle = G.evo.spray ? '#e6f3ff' : '#d9ffe6'; ctx.fill(); } ctx.globalAlpha = 1;
  for (const a of G.arcs) { for (const [w, c] of [[a.big ? 12 : 8, 'rgba(90,150,255,.55)'], [a.big ? 5 : 3, '#fffbd0']]) { ctx.beginPath(); for (let i = 0; i < a.pts.length - 1; i++) { const [x1, y1] = a.pts[i], [x2, y2] = a.pts[i + 1]; ctx.moveTo(x1, y1); for (let q = 1; q < 5; q++) ctx.lineTo(x1 + (x2 - x1) * q / 5 + rnd(-9, 9), y1 + (y2 - y1) * q / 5 + rnd(-9, 9)); ctx.lineTo(x2, y2); } ctx.strokeStyle = c; ctx.lineWidth = w * a.t / .22; ctx.lineJoin = 'round'; ctx.stroke(); } }
  for (const s of G.enemyShots) { if (s.k === 'slip') { el(s.x, s.y, 17, 17); ctx.fillStyle = 'rgba(255,60,40,.3)'; ctx.fill(); stamp(slipImg(), s.x, s.y, s.a, 1.1); } else if (s.k === 'bill') { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.sin(s.a) * .4); rr(-14, -17, 28, 34, 2); ink('#ffe3e0', 2.6, '#c8352a'); T(tr('world.2'), 0, -5, 9, { fill: '#c8352a' }); T(tr('bonus'), 0, 7, 9, { fill: INK }); ctx.restore(); } else { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); line([[-14, 0], [12, 0]], 8, '#ff5b3a'); line([[-14, 0], [12, 0]], 4.6, '#c98a4a'); ctx.restore(); } }
  if (darkA > .01) lighting(sx, sy);
  // 特效
  for (const f of FX.list) { const q = 1 - f.t / f.T; if (f.k === 'splat') { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.globalAlpha = 1 - q; for (let i = 0; i < 8; i++) { const a = i * TAU / 8, d = f.r * (.5 + q * 1.9); el(Math.cos(a) * d, Math.sin(a) * d, f.r * .28 * (1 - q) + 1, f.r * .2 * (1 - q) + .6, a); ctx.fillStyle = i % 2 ? '#d7d25a' : '#8a4420'; ctx.fill(); } ctx.restore(); } else if (f.k === 'pow') { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.scale(.6 + q * .7, .6 + q * .7); ctx.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 10 : 23, a = i * TAU / 16; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ink('#ffd23f', 2.2); ctx.restore(); } else if (f.k === 'boom') { ctx.globalAlpha = 1 - q; el(f.x, f.y, f.r * ease(q * 1.3), f.r * .8 * ease(q * 1.3)); ctx.strokeStyle = '#fff3c9'; ctx.lineWidth = 14 * (1 - q) + 1; ctx.stroke(); ctx.globalAlpha = 1; } else if (f.k === 'word') { ctx.globalAlpha = Math.min(1, f.t * 3); T(f.s, f.x, f.y - q * 26, 17, { fill: '#ffe27a', st: INK, lw: 5 }); ctx.globalAlpha = 1; } else if (f.k === 'foot') footDraw(f); }
  for (const n of FX.nums) { ctx.globalAlpha = Math.min(1, n.t * 3); T(n.v, n.x, n.y, n.c ? 21 : n.s ? 12 : 14.5, { fill: n.c ? '#ff5b3a' : n.s ? '#cfeed8' : '#fff', st: INK, lw: 4 }); } ctx.globalAlpha = 1;
  // 台詞
  if (G.bub) bubble(p.x, p.y - 84, G.bub.s, '#fff', Math.min(1, G.bub.t * 5)); if (G.last) { const e = G.last.e; const x = e && !e.dead ? e.x : G.last.x || 0, y = e && !e.dead ? e.y - 150 - e.z : (G.last.y || 0) - 130; bubble(clamp(x, cam.x + 110, cam.x + VW - 110), Math.max(y, cam.y + 150), G.last.s, '#ffe9a8', Math.min(1, G.last.t * 4), 15); }
  ctx.restore();
  if (G.st.rain) { ctx.strokeStyle = 'rgba(210,230,245,.32)'; ctx.lineWidth = 1.4; ctx.beginPath(); const hv = G.si === 3 ? 60 : 24; for (let i = 0; i < hv; i++) { const x = (i * 97.3 + clock * 260) % (VW + 60) - 30, y = (i * 61.7 + clock * (900 + i * 7)) % (VH + 40) - 20; ctx.moveTo(x, y); ctx.lineTo(x - (G.si === 3 ? 12 : 4), y + 18); } ctx.stroke(); }
}
function bubble(x, y, s, c, a, size = 14) { ctx.globalAlpha = a; const L = wrapText(s, size, 190, 900), w = Math.max(...L.map(l => ctx.measureText(l).width)) + 22, h = L.length * size * 1.3 + 13; poly([[x - 7, y + h / 2 - 3], [x + 7, y + h / 2 - 3], [x, y + h / 2 + 10]]); ink(c, 2.6); rr(x - w / 2, y - h / 2, w, h, 11); ink(c, 2.6); ctx.fillStyle = c; ctx.fillRect(x - 6, y + h / 2 - 4, 12, 4); L.forEach((l, i) => T(l, x, y - (L.length - 1) * size * .65 + i * size * 1.3 + 1, size, { fill: INK })); ctx.globalAlpha = 1; }
function footDraw(f) { const q = 1 - f.t / f.T, y = f.y - (q < .28 ? (1 - q / .28) * 520 : q > .7 ? (q - .7) / .3 * 560 : 0); ctx.save(); ctx.translate(f.x, y); rr(-34, -420, 68, 400, 20); ink(f.g ? '#e2b48c' : '#f2c39a', 4); if (f.g) { rr(-52, -430, 104, 170, 10); ink('#6b3fa0', 4); for (let i = 0; i < 6; i++) { el(-34 + (i % 3) * 34, -390 + (i / 3 | 0) * 50, 8, 8); ctx.fillStyle = '#e8c8ff'; ctx.fill(); } } else { rr(-50, -430, 100, 150, 10); ink('#ff8fb0', 4); for (let i = 0; i < 6; i++) { el(-32 + (i % 3) * 32, -390 + (i / 3 | 0) * 50, 7, 7); ctx.fillStyle = '#fff'; ctx.fill(); } } el(0, -24, 74, 36); ink(f.g ? '#e2b48c' : '#f2c39a', 4); for (let i = 0; i < 5; i++) { el(-52 + i * 25, 2 - Math.abs(i - 1.6) * 2, 13, 11); ink(f.g ? '#e2b48c' : '#f2c39a', 3); el(-52 + i * 25, 6 - Math.abs(i - 1.6) * 2, 6, 4); ink('#e3362b', 1.6); } rr(-84, 8, 168, 20, 9); ink(f.g ? '#c98a4a' : '#f7f7f2', 4); ctx.beginPath(); ctx.moveTo(-72, 10); ctx.quadraticCurveTo(-40, -44, 0, -38); ctx.quadraticCurveTo(40, -44, 72, 10); ctx.strokeStyle = INK; ctx.lineWidth = 21; ctx.stroke(); ctx.strokeStyle = f.g ? '#c8352a' : '#2f73d9'; ctx.lineWidth = 14; ctx.stroke(); ctx.restore(); }
function bugDraw(e) {
  if (e.hid) return; const fl = e.z > 4, f = Math.sin(e.t * (fl ? 60 : 8 + (e.mv || 0) * .14)) > 0 ? 1 : 0;
  if (e.boss) { shade(ctx, e.x, e.y + 2, 40, 14, .34); const rage = e.hp < e.max * .45; ctx.save(); ctx.translate(e.x + (e.st === 'prep' ? rnd(-3, 3) : 0), e.y - e.z); if (e.st === 'prep') ctx.scale(1.08, .9); bossDraw(ctx, e.k, e.t, { fly: e.st === 'fly' || e.st === 'prep', rage, talk: G.last && G.last.e === e, lx: clamp((G.p.x - e.x) / 90, -1, 1) }); if (e.hit > 0) { ctx.globalAlpha = .35; el(0, -58, 34, 58); ctx.fillStyle = '#fff'; ctx.fill(); ctx.globalAlpha = 1; } ctx.restore(); return; }
  if (e.z > 1) shade(ctx, e.x, e.y + 3, e.r * .9, e.r * .4, .26); const s = e.hit > 0 ? 1.18 : 1;
  const im = e.k === 'ant' ? antImg(f) : e.k === 'mosq' ? mosqImg(f) : e.k === 'term' ? termImg(f) : e.k === 'egg' ? eggImg() : bugImg(e.k, f, fl || e.st === 'prep'); const j = e.k === 'egg' ? Math.sin(e.t * 26) * (e.hatch < 2 ? 2.4 : .6) : e.st === 'prep' ? rnd(-1.6, 1.6) : 0;
  stamp(im, e.x + j, e.y - e.z, e.k === 'egg' ? 0 : e.a, s * (fl ? 1.16 : 1)); if (e.hit > 0 && e.k !== 'ant') { ctx.globalAlpha = .55; el(e.x, e.y - e.z, e.r * .9, e.r * .6, e.a); ctx.fillStyle = '#fff'; ctx.fill(); ctx.globalAlpha = 1; }
  if (e.st === 'prep') T(tr('warning'), e.x, e.y - e.r - 14, 24, { fill: '#ff5b3a', st: '#fff', lw: 6 }); if (e.k === 'egg') { rr(e.x - 16, e.y + 13, 32, 6, 3); ink('#3a1c12', 1.4); ctx.fillStyle = '#ff5b3a'; ctx.fillRect(e.x - 15, e.y + 14, 30 * clamp(e.hatch / 5.5, 0, 1), 4); T(tr('bugDraw'), e.x, e.y - 20 + Math.sin(e.t * 9) * 3, 15, { fill: '#ffd23f', st: INK, lw: 4.5 }); } else if ((e.k === 'mama' || e.k === 'tank') && e.hp < e.max) { rr(e.x - 18, e.y - e.r - 15 - e.z, 36, 5, 2.5); ink('#3a1c12', 1.2); ctx.fillStyle = '#ff7a2f'; ctx.fillRect(e.x - 17, e.y - e.r - 14 - e.z, 34 * e.hp / e.max, 3); }
}
function playerDraw(p) { shade(ctx, p.x, p.y + 1, 15, 6, .3); if (p.inv > 0 && !G.over && Math.sin(clock * 40) > .3 && G.ultT <= 0) return; ctx.save(); ctx.translate(p.x, p.y); heroDraw(ctx, { step: p.step, moving: p.moving, face: p.face, scare: p.scare, thr: p.throwT, itch: p.itch, t: clock, dead: G.over ? (1.5 - G.over) * 3 : 0 }); if (p.itch > 0) T(tr('playerDraw'), 24, -66, 12, { fill: '#ff8fb0', st: INK, lw: 4 }); ctx.restore(); if (G.spraying > 0) { ctx.save(); ctx.translate(p.x + Math.cos(G.sprayA) * 20, p.y - 26 + Math.sin(G.sprayA) * 12); if (Math.cos(G.sprayA) > 0) ctx.scale(-1, 1); stamp(icon(G.evo.spray ? 'fog' : 'spray'), 0, 0); ctx.restore(); } }
function lighting(sx, sy) {
  const w = Math.ceil(fullWidth / 2), h = Math.ceil(fullHeight / 2); if (!dk || dk.width !== w || dk.height !== h) { dk = document.createElement('canvas'); dk.width = w; dk.height = h; dkg = dk.getContext('2d'); }
  const g = dkg; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = `rgba(8,10,34,${.86 * darkA})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; g.setTransform(.5, 0, 0, .5, (bleedX - cam.x) * .5, (bleedY - cam.y) * .5);
  const hole = (x, y, r, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(.55, `rgba(0,0,0,${a * .72})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  hole(G.p.x, G.p.y - 20, 215); for (const a of G.arcs) hole(a.pts[a.pts.length - 1][0], a.pts[a.pts.length - 1][1], 130, .8); for (const o of G.items) if (o.t === 'altar') hole(o.x + o.w / 2, o.y - 40, 150, .8); else if (o.t === 'tv') hole(o.x + o.w / 2, o.y - 40, 110, .7); else if (o.t === 'stove') hole(o.x + o.w / 2, o.y + 50, 170, .8); for (const d of G.drops) if (d.k !== 'coin') hole(d.x, d.y, 50, .8); if (G.boss && !G.boss.dead) hole(G.boss.x, G.boss.y - 50, 120, .7);
  if (FX.flash > .3) hole(G.p.x, G.p.y, 600, .5); ctx.drawImage(dk, cam.x - bleedX, cam.y - bleedY, fullWidth, fullHeight);
  ctx.globalAlpha = darkA; for (const e of G.bugs) if (!e.boss && !e.hid && e.k !== 'egg' && hyp(e.x - G.p.x, e.y - G.p.y) > 130) { for (const s of [1, -1]) { el(e.x + Math.cos(e.a) * e.r * .86 - Math.sin(e.a) * s * e.r * .24, e.y - e.z + Math.sin(e.a) * e.r * .86 + Math.cos(e.a) * s * e.r * .24, 1.9, 1.9); ctx.fillStyle = e.st === 'fly' || e.st === 'prep' ? '#ff6b4a' : '#fff6c9'; ctx.fill(); } } ctx.globalAlpha = 1;
}
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const SAFE = 8;
function hud() {
  const p = G.p, x0 = CX - UW / 2; ctx.fillStyle = 'rgba(20,8,4,.55)'; ctx.fillRect(0, 0, VW, 9); ctx.fillStyle = '#5bc0ff'; ctx.fillRect(0, 0, VW * Math.min(1, G.xp / G.need), 8); line([[0, 9], [VW, 9]], 2, INK);
  rr(x0 + 10, 18, 172, 20, 10); ink('#3a1c12', 2.6); const q = clamp(p.hp / p.max, 0, 1); if (q > .02) { rr(x0 + 12, 20, 168 * q, 16, 8); ctx.fillStyle = q > .5 ? '#6fd06a' : q > .25 ? '#ffb43a' : Math.sin(clock * 12) > 0 ? '#ff4a34' : '#ff8f6a'; ctx.fill(); } T(tr('hud'), x0 + 20, 28.5, 12, { al: 'left', st: INK, lw: 3.5 }); T(Math.ceil(p.hp), x0 + 174, 28.5, 13, { al: 'right', st: INK, lw: 3.5 });
  T(trial?mmss(Math.max(0,trial.time-G.t)):G.st.loop ? mmss(G.t) : G.boss ? tr('hud.2') : mmss(Math.max(0, G.st.bossAt - G.t)), x0 + 224, 24, 21, { st: INK, lw: 5, fill: G.boss ? '#ff8f6a' : '#fff' }); T(trial?tr('trial.title'):G.st.loop ? tr('hud.3') : G.boss ? tr('hud.4') : tr('hud.5'), x0 + 224, 42, 12, { st: INK, lw: 3.2 });
  T(trial?trialLabel():tr('hud.6', { kills: G.kills }), x0 + UW - 58, 28, trial?12:17, { al: 'right', st: INK, lw: 4.5 }); button('pause', x0 + UW - 48, 15, 38, 30, '', { flat: 1, r: 9, fill: 'rgba(42,23,18,.7)' }); for (const q of [-6, 6]) line([[x0 + UW - 29 + q * .8, 24], [x0 + UW - 29 + q * .8, 36]], 4.6, '#fff');
  let i = 0; for (const k in G.w4) { const x = x0 + 24 + i++ * 34; el(x, 58, 14.5, 14.5); ink(G.evo[k] ? '#ffd23f' : 'rgba(255,253,244,.92)', 2); stamp(icon(G.evo[k] ? WEAPONS[k].evo : k), x, 58, 0, .62); if (!G.evo[k]) T(G.w4[k], x + 11, 68, 11, { st: INK, lw: 3.4 }); } let j = 0; for (const k in G.ps) { const x = x0 + 19 + j++ * 27; el(x, 87, 10.5, 10.5); ink('rgba(191,227,255,.92)', 1.8); stamp(icon(k), x, 87, 0, .44); T(G.ps[k], x + 8, 94, 9.5, { st: INK, lw: 3 }); }
  if (G.inv.length) { ctx.save(); ctx.translate(x0 + UW - 28, 64); ctx.rotate(.1); rr(-9, -12, 18, 23, 1); ink('#fffdf4', 2); T(tr('hud.7'), 0, -5, 6.4, { fill: '#c8352a' }); ctx.restore(); T('×' + G.inv.length, x0 + UW - 42, 64, 14, { al: 'right', st: INK, lw: 4 }); }
  if (G.combo > 9) T(tr('hud.8', { combo: G.combo }), x0 + UW - 16, 92, 15 + Math.min(8, G.combo * .06), { al: 'right', fill: '#ffd23f', st: INK, lw: 5 });
  if (G.boss && !G.boss.dead) { const e = G.boss, w = UW - 70; T(e.boss.n, CX, 112, 17, { fill: '#ffd23f', st: INK, lw: 5 }); rr(CX - w / 2, 123, w, 13, 6); ink('#3a1c12', 2.6); rr(CX - w / 2 + 2, 125, Math.max(4, (w - 4) * e.hp / e.max), 9, 4); ctx.fillStyle = '#ff5b3a'; ctx.fill(); }
  // 叫媽媽
  const R = 38, bx = x0 + UW - R - 16, by = VH - R - 26, full = G.ult >= 1; UI.push({ id: 'mom', x: bx - R, y: by - R, w: R * 2, h: R * 2, off: !full }); const pp = full ? 1 + Math.sin(clock * 8) * .05 : 1; el(bx, by + 4, R * pp, R * pp); ink('#7d1f3a', 3); el(bx, by, R * pp, R * pp); ink(full ? '#ff5f8f' : '#8d7a80', 3.4); ctx.save(); el(bx, by, R * pp - 2, R * pp - 2); ctx.clip(); if (!full) { ctx.fillStyle = '#d96a8a'; ctx.fillRect(bx - R, by + R - R * 2 * G.ult, R * 2, R * 2); } ctx.restore();
  ctx.save(); ctx.translate(bx, by - 8); ctx.rotate(full ? Math.sin(clock * 34) * .14 : 0); rr(-15, 0, 30, 14, 4); ink('#fffdf4', 2.4); el(0, 7, 4.4, 4.4); ink('#c8352a', 1.4); ctx.beginPath(); ctx.arc(0, 1, 15, Math.PI * 1.08, Math.PI * 1.92); ctx.strokeStyle = INK; ctx.lineWidth = 9.6; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = '#fffdf4'; ctx.lineWidth = 5.4; ctx.stroke(); ctx.restore(); T(G.st.id === 'home' ? tr('hud.9') : tr('hud.10'), bx, by + 21, 14.5, { st: INK, lw: 4.4 }); if (full) T(tr('hud.11'), bx - 4, by - R - 14, 14, { fill: '#ffd23f', st: INK, lw: 4.6 });
  // 開關的方向
  if (G.term > 0 && G.light) { const s = SWITCH[G.map], a = Math.atan2(s[1] - (p.y - 20), s[0] - p.x), X = p.x - cam.x + Math.cos(a) * 86, Y = p.y - 24 - cam.y + Math.sin(a) * 86; ctx.save(); ctx.translate(X, Y); ctx.rotate(a); const q = Math.sin(clock * 10) * 5; poly([[-16 + q, -9], [4 + q, -9], [4 + q, -19], [26 + q, 0], [4 + q, 19], [4 + q, 9], [-16 + q, 9]]); ink('#ffd23f', 3); ctx.restore(); T(tr('hud.12'), X, Y + 32, 14, { fill: '#ffd23f', st: INK, lw: 4.5 }); }
  if (G.ban) { const b = G.ban, a = Math.min(1, b.t * 4), s = back((b.T - b.t) * 5); ctx.globalAlpha = a; ctx.save(); ctx.translate(CX, VH * .235); ctx.scale(s, s); T(b.s, 0, 0, 34, { fill: b.c, st: INK, lw: 9, max: UW - 30 }); if (b.sub) T(b.sub, 0, 32, 16, { st: INK, lw: 5, max: UW - 30 }); ctx.restore(); ctx.globalAlpha = 1; }
  if (G.t < 6 && mode === 'play' && !paused && !G.over && !SV.moved) { T(tr('hud.13'), CX, VH * .74, 17, { st: INK, lw: 5, max: UW - 40 }); }
  if (joy) { ctx.globalAlpha = .5; el(joy.x, joy.y, 46, 46); ink('rgba(255,255,255,.16)', 3, '#fff'); el(joy.x + IN.x * 32, joy.y + IN.y * 32, 21, 21); ink('#fff', 3); ctx.globalAlpha = 1; }
  if (G.ultT > 0) { const M = G.mom, q = 2.7 - G.ultT, a = Math.min(1, q * 6, G.ultT * 3); ctx.globalAlpha = a; const y = VH * .3; ctx.save(); ctx.translate(CX, y); ctx.rotate(-.04); ctx.fillStyle = M.g ? '#6b3fa0' : '#ff5f8f'; ctx.fillRect(-VW, -44, VW * 2, 88); ctx.fillStyle = INK; ctx.fillRect(-VW, -48, VW * 2, 5); ctx.fillRect(-VW, 44, VW * 2, 5); T(M.s, (1 - ease(q * 3)) * 300, -6, 27, { st: INK, lw: 7, max: UW - 26 }); T(M.g ? tr('hud.14') : tr('hud.15'), (1 - ease(q * 3)) * -300, 26, 14, { st: INK, lw: 4, w: 700 }); ctx.restore(); ctx.globalAlpha = 1; }
}
// 牠飛到你臉上
function faceDraw() { const f = FX.face; if (!f) return; const q = 1 - f.t / .85, s = q < .18 ? .3 + q / .18 * .9 : 1.2 + (q - .18) * .3; ctx.fillStyle = `rgba(60,10,5,${.6 * Math.min(1, f.t * 4)})`; fillScreen(); ctx.save(); ctx.globalAlpha = Math.min(1, f.t * 6); ctx.translate(CX + rnd(-7, 7), VH * .5 + rnd(-7, 7)); ctx.rotate(-Math.PI / 2 + f.a * .3); const k = UW / 235 * s; ctx.scale(k, k); stamp(bake('face' + (Math.sin(clock * 60) > 0 ? 1 : 0), 400, 340, g => roachArt(g, 74, '#8a4420', '#c07838', Math.sin(clock * 60) > 0 ? 1 : 0, true), 2), 0, 0, 0); ctx.restore(); T(tr('faceDraw'), CX - 90, VH * .24, 66 * s, { fill: '#ffd23f', st: INK, lw: 16 }); }

const dim = a => { ctx.fillStyle = `rgba(20,8,4,${a})`; fillScreen(); };
const stars = (n, x, y) => { for (let i = 0; i < 5; i++) { el(x + i * 12, y, 4, 4); ink(i < n ? '#ff7a2f' : '#e6dccb', 1.4); } };
function levelUI(dt) {
  G.cardT += dt; dim(.62); const w = Math.min(UW - 28, 380), x = CX - w / 2, H = 104, tot = 3 * (H + 12), y0 = Math.max(150, (VH - tot) / 2 + 6); T(tr('levelUI'), CX, y0 - 66, 36, { fill: '#ffd23f', st: INK, lw: 10 }); T(tr('levelUI.2'), CX, y0 - 32, 15, { st: INK, lw: 4.5, w: 700 });
  G.cards.forEach((c, i) => { const q = back((G.cardT - i * .07) * 4.5), y = y0 + i * (H + 12), W0 = c.t === 'w' ? WEAPONS[c.k] : null, evo = c.t === 'evo', E = evo ? EVOS[WEAPONS[c.k].evo] : null, P = c.t === 'p' ? PASSIVES[c.k] : null; ctx.save(); ctx.translate((1 - Math.min(1, q)) * 400, 0); button('card' + i, x, y, w, H, '', { fill: evo ? '#ffd23f' : c.t === 'p' ? '#dff0ff' : '#fff6e2', dk: evo ? '#b57a10' : '#b59a72', r: 16, off: G.cardT < .3 }); if (G.cardT < .3) { rr(x, y, w, H, 16); ink(evo ? '#ffd23f' : c.t === 'p' ? '#dff0ff' : '#fff6e2', 3); }
    el(x + 50, y + 52, 34, 34); ink(evo ? '#fff6e2' : c.t === 'p' ? '#8fc4ef' : '#ffc78a', 2.8); if (c.t === 'food') T(c.k === 'food' ? tr('levelUI.3') : tr('levelUI.4'), x + 50, y + 53, 20, { st: INK, lw: 5 }); else stamp(icon(evo ? WEAPONS[c.k].evo : c.k), x + 50, y + 52, 0, 1.45);
    const n = c.t === 'food' ? (c.k === 'food' ? tr('levelUI.5') : tr('levelUI.6')) : evo ? E.n : (W0 || P).n; T(n, x + 98, y + 27, 21, { al: 'left', fill: INK }); if (c.t === 'w' || c.t === 'p') { if (c.l === 1) { rr(x + w - 52, y + 15, 40, 20, 8); ink('#e3362b', 2); T(tr('levelUI.7'), x + w - 32, y + 25.5, 12); } else stars(c.l, x + w - 70, y + 26); } if (evo) { rr(x + w - 62, y + 15, 50, 20, 8); ink('#e3362b', 2); T(tr('levelUI.8'), x + w - 37, y + 25.5, 12); }
    const d = c.t === 'food' ? (c.k === 'food' ? tr('levelUI.9') : tr('levelUI.10')) : evo ? E.d : W0 ? W0.d[c.l - 1] : P.d; TW(d, x + 98, y + 52, 14, w - 114, { al: 'left', fill: '#5c4034' }); if (W0 && !G.evo[c.k]) T(tr('levelUI.11', { name: PASSIVES[W0.pair].n, name2: EVOS[W0.evo].n }), x + 98, y + 90, 11, { al: 'left', fill: '#a07a5a', w: 700, max: w - 112 }); if (P && !evo) { const m = Object.keys(G.w4).find(k => WEAPONS[k].pair === c.k); if (m && !G.evo[m]) T(tr('levelUI.12', { name: WEAPONS[m].n }), x + 98, y + 90, 11.5, { al: 'left', fill: '#d1491c', w: 700 }); } ctx.restore(); });
  const y = y0 + tot + 10; button('reroll', CX - 82, y, 164, 46, tr('levelUI.reroll', { rolls: G.rolls }), { size: 17, fill: '#4a90d9', dk: '#285a94', off: !G.rolls });
}
function pauseUI() { dim(.68); T(tr('pauseUI'), CX, VH * .2, 40, { fill: '#ffd23f', st: INK, lw: 10 }); T(trial?trialEquipment():tr('pauseUI.2'), CX, VH * .2 + 38, 16, { st: INK, lw: 4.5, w: 700 }); const x = CX - 115, y = VH * .34; button('resume', x, y, 230, 58, tr('pauseUI.resume'), { size: 24 }); button('sound', x, y + 76, 230, 50, SV.sound ? tr('pauseUI.3') : tr('pauseUI.4'), { fill: '#4a90d9', dk: '#285a94' }); button('quit', x, y + 142, 230, 50, tr('pauseUI.quit'), { fill: '#8d7a80', dk: '#5c4c50' }); let i = 0; for (const k in G.w4) { const X = CX - 105 + i++ * 70; el(X, y + 246, 25, 25); ink(G.evo[k] ? '#ffd23f' : '#fff6e2', 2.6); stamp(icon(G.evo[k] ? WEAPONS[k].evo : k), X, y + 246); T(G.evo[k] ? EVOS[WEAPONS[k].evo].n : WEAPONS[k].n, X, y + 282, 12, { st: INK, lw: 4, max: 68 }); } }

function titleUI(dt) {
  titleT += dt; const t = titleT, S = STAGES[selS], wy = VH * .4; ctx.fillStyle = '#ffd98a'; fillScreen(); ctx.fillStyle = '#79b39a'; ctx.fillRect(-bleedX, wy, fullWidth, fullHeight); ctx.fillStyle = '#5b917b'; ctx.fillRect(-bleedX, wy, fullWidth, 5); ctx.fillStyle = '#ffe6ae'; el(CX, VH * .2, Math.max(230, VW * .42), VH * .16); ctx.fill();
  const cy = VH * .36; rentWall(t, cy);
  // 地板
  const fy = VH * .56; ctx.fillStyle = '#d9cdb4'; ctx.fillRect(-bleedX, fy, fullWidth, fullHeight); line([[-bleedX, fy], [fullWidth - bleedX, fy]], 4, INK); let sd = 5; for (let i = 0; i < 170; i++) { sd = sd * 16807 % 2147483647; const x = sd % 1000 / 1000 * VW; sd = sd * 16807 % 2147483647; const y = fy + 6 + sd % 1000 / 1000 * (VH - fy); ctx.fillStyle = ['#a89878', '#8d9a86', '#c08a6a', '#f3ead8'][i % 4]; ctx.fillRect(x, y, 5, 3.4); }
  // 大蟑螂
  const by = cy - 8 + Math.sin(t * 2.2) * 9, fr = Math.sin(t * 50) > 0 ? 1 : 0; shade(ctx, CX + 34, fy + 12, 84, 13, .3); ctx.save(); ctx.translate(CX + 46, by); ctx.rotate(Math.PI - .55 + Math.sin(t * 1.7) * .08); const bs = UW / 390 * 1.02; ctx.scale(bs, -bs); stamp(bake('ttl' + fr, 380, 320, q => roachArt(q, 70, '#8a4420', '#c07838', fr, true), 2.2), 0, 0); ctx.restore();
  ctx.save(); ctx.translate(CX - 108, fy + 30); ctx.scale(1.72, 1.72); shade(ctx, 0, 1, 16, 5, .3); heroDraw(ctx, { t, scare: 1, face: 1, step: 0 }); ctx.restore(); stamp(slipImg(), CX - 50 + ((t * .7) % 1) * 44, fy - 74 - ((t * .7) % 1) * 50, t * 14, 1.5);
  bubble(CX - 100, fy - 134, tr('titleUI'), '#fff', 1, 15);
  // 標題
  ctx.save(); ctx.translate(CX, 78); ctx.rotate(-.05); const q = back(t * 2.6); ctx.scale(q, q); T(tr('titleUI.2'), 0, 6, 84, { fill: '#a82f1f', st: INK, lw: 24, max: UW - 40 }); T(tr('titleUI.2'), 0, 0, 84, { fill: '#fff6d8', st: INK, lw: 15, max: UW - 40 }); ctx.restore(); rr(CX - 136, 130, 272, 27, 8); ink('#2a1712', 0); T(tr('titleUI.3'), CX, 144, 16, { fill: '#ffd23f' });
  // 選地方
  const y = Math.max(fy + 46, VH - 262), w = Math.min(UW - 100, 300); rr(CX - w / 2, y, w, 92, 16); ink('#fff6e2', 3.4); const lock = selS > SV.stage; T(S.n, CX, y + 25, 25, { fill: lock ? '#a59c94' : INK }); T(lock ? tr('titleUI.4', { name: STAGES[selS - 1].n }) : S.sub, CX, y + 50, 13, { fill: '#7a5a48', w: 700, max: w - 22 }); const b = SV.best[S.id]; T(lock ? tr('titleUI.5') : b ? (S.loop ? tr('titleUI.6', { value: mmss(b.t) }) : (b.win ? tr('titleUI.7', { k: b.k }) : tr('titleUI.8', { k: b.k }))) : S.loop ? tr('titleUI.9') : tr('titleUI.10', { name: BOSSES[S.boss].n }), CX, y + 73, 13, { fill: '#c8352a', w: 900 });
  button('prev', CX - w / 2 - 42, y + 18, 38, 50, '', { flat: 1, fill: '#ffd23f', off: selS === 0 }); poly([[CX - w / 2 - 30, y + 43], [CX - w / 2 - 17, y + 32], [CX - w / 2 - 17, y + 54]]); ink(INK, 0); button('next', CX + w / 2 + 4, y + 18, 38, 50, '', { flat: 1, fill: '#ffd23f', off: selS === 3 }); poly([[CX + w / 2 + 30, y + 43], [CX + w / 2 + 17, y + 32], [CX + w / 2 + 17, y + 54]]); ink(INK, 0);
  button('go', CX - 174, y + 106, 170, 62, lock ? tr('titleUI.11') : tr('titleUI.12'), { size: 28, off: lock }); button('trial',CX+4,y+106,170,62,tr('trial.title'),{size:20,fill:'#3f9a5a',dk:'#266139'}); const y3 = y + 186, bw = (UW - 44) / 3, x = CX - UW / 2 + 14; button('home', x, y3, bw, 44, host ? host.lobbyLabel : tr('titleUI.home'), { size: 14.5, fill: '#8d7a80', dk: '#5c4c50' }); button('shop', x + bw + 8, y3, bw, 44, tr('titleUI.shop'), { size: 17, fill: '#3f9a5a', dk: '#266139' }); button('sound', x + bw * 2 + 16, y3, bw, 44, SV.sound ? tr('titleUI.13') : tr('titleUI.14'), { size: 16, fill: '#4a90d9', dk: '#285a94' });
}
function shopUI() {
  ctx.fillStyle = '#2f7d4a'; fillScreen(); ctx.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 0; x < VW; x += 40) ctx.fillRect(x, 0, 20, VH); const x = CX - UW / 2 + 14, w = UW - 28; rr(x, 16, w, 64, 10); ink('#ffd23f', 4); T(tr('shopUI'), CX, 40, 29, { fill: '#c8352a', st: '#fff', lw: 6 }); T(tr('shopUI.2'), CX, 65, 12.5, { fill: INK, w: 700 }); T(tr('shopUI.3', { cash: SV.cash }), CX, 102, 20, { fill: '#ffd23f', st: INK, lw: 5 });
  const H = Math.min(72, (VH - 214) / 6 - 8); SHOP.forEach((s, i) => { const y = 124 + i * (H + 8), l = upg(s.id), c = Math.round(s.c * (1 + l * .7)), mx = l >= s.m; rr(x, y, w, H, 12); ink('#fff6e2', 3); T(s.n, x + 14, y + H * .32, 18, { al: 'left', fill: INK }); T(s.d, x + 14, y + H * .7, 12.5, { al: 'left', fill: '#7a5a48', w: 700, max: w - 130 }); ctx.font = EN ? `900 18px ${FONT}` : ctx.font; const nameW = EN ? ctx.measureText(s.n).width : 0; for (let q = 0; q < s.m; q++) { el((EN ? x + 24 + nameW : x + 24 + ctx.measureText('').width + 100) + q * 13, y + H * .32, 4, 4); ink(q < l ? '#ff7a2f' : '#e6dccb', 1.4); } button('buy' + i, x + w - 94, y + H / 2 - 20, 82, 36, mx ? tr('shopUI.4') : tr('shopUI.5', { c }), { size: 16, off: mx || SV.cash < c, r: 10 }); }); if (shopMsg) T(shopMsg, CX, VH - 78, 15, { fill: '#ffd23f', st: INK, lw: 4 }); button('back', CX - 90, VH - 62, 180, 46, tr('shopUI.back'), { fill: '#8d7a80', dk: '#5c4c50' });
}
function resultUI(dt) {
  if(trial){
    R.t+=dt;dim(.72);rr(CX-170,VH*.2,340,278,15);ink('#fff6e2',3);
    T(tr(R.win?'trial.clear':'trial.fail'),CX,VH*.2+34,32,{fill:R.win?'#176044':'#c8352a',max:306});
    T(trialEquipment(),CX,VH*.2+88,17,{fill:INK,max:306});
    T(trialLabel(),CX,VH*.2+136,24,{fill:INK,max:306});
    T(mmss(R.sec)+' / '+mmss(trial.time),CX,VH*.2+184,23,{fill:INK});
    T(tr('trial.clears',{n:trialClears}),CX,VH*.2+236,21,{fill:INK});
    button('again',CX-174,VH-155,170,58,tr('trial.retry'),{size:22});
    button('trial',CX+4,VH-155,170,58,tr('trial.new'),{size:20,fill:'#3f9a5a',dk:'#266139'});
    button('title',CX-116,VH-84,232,52,tr('resultUI.title'),{size:22});return;
  }
  R.t += dt; const t = R.t; dim(.72); const w = Math.min(UW - 40, 340), x = CX - w / 2, H = Math.min(VH - 128, 520), y = 26 + (1 - ease(t * 2.5)) * -H; ctx.save(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + H); for (let i = 0; i < 17; i++) ctx.lineTo(x + w - (i + .5) * w / 17, y + H + (i % 2 ? 0 : 8)); ctx.lineTo(x, y + H); ctx.closePath(); ink('#fffdf4', 3);
  T(STAGES[R.si].n, CX, y + 24, 14, { fill: '#7a5a48' }); T(R.win ? tr('resultUI') : R.si === 3 ? tr('resultUI.2', { value: mmss(R.sec) }) : tr('resultUI.3'), CX, y + 54, 34, { fill: R.win ? '#2f8f4a' : '#c8352a' }); if (R.win) { T(tr('resultUI.4'), CX, y + 82, 14, { fill: '#7a5a48', w: 700 }); } else { T(R.lose[0], CX, y + 82, 14.5, { fill: INK, w: 700 }); T(R.lose[1], CX, y + 102, 14.5, { fill: INK, w: 700 }); }
  const d = yy => { ctx.setLineDash([5, 5]); line([[x + 16, yy], [x + w - 16, yy]], 1.6, '#b9a98f'); ctx.setLineDash([]); }; d(y + 120); const row = (a, b, i, c = INK) => { T(a, x + 22, y + 140 + i * 22, 15, { al: 'left', fill: '#5c4034', w: 700 }); T(b, x + w - 22, y + 140 + i * 22, 16, { al: 'right', fill: c, max: w * .56 }); }; row(tr('resultUI.5'), (R.rec ? tr('resultUI.6', { kills: G.kills }) : tr('resultUI.7', { kills: G.kills })), 0, R.rec ? '#c8352a' : INK); row(tr('resultUI.8'), `${G.maxCombo || 0}`, 1); row(tr('resultUI.9'), R.top === 'mom' ? (R.si === 2 ? tr('resultUI.10') : tr('resultUI.11')) : R.top === 'laya' ? tr('resultUI.12') : R.top && WEAPONS[R.top] ? (G.evo[R.top] ? EVOS[WEAPONS[R.top].evo].n : WEAPONS[R.top].n) : tr('resultUI.13'), 2); row(tr('resultUI.14'), R.bad ? (BUGS[R.bad] ? BUGS[R.bad].n : BOSSES[R.bad] ? BOSSES[R.bad].n : tr('resultUI.15')) : tr('resultUI.16'), 3); row(tr('resultUI.17'), R.rk, 4, '#2f6fc0'); d(y + 246);
  T(tr('resultUI.18'), CX, y + 266, 16, { fill: '#c8352a' }); R.nums.forEach((n, i) => { const on = t > .7 + i * .3; rr(CX - 100 + i * 68, y + 280, 62, 30, 5); ink(on ? '#ffd23f' : '#e6dccb', 2); T(on ? n : Math.random() * 1000 | 0, CX - 69 + i * 68, y + 295.5, 19, { fill: on ? '#a82f1f' : '#a59c94' }); });
  if (!R.inv.length) T(tr('resultUI.19'), CX, y + 340, 14, { fill: '#7a5a48', w: 700 }); R.inv.forEach((q, i) => { const X = x + 22 + (i % 5) * ((w - 44) / 5) + (w - 44) / 10, Y = y + 336 + (i / 5 | 0) * 36, on = t > 1.8 + i * .18; ctx.save(); ctx.translate(X, Y); if (on && q.w) ctx.rotate(Math.sin(t * 10) * .06); rr(-26, -14, 52, 28, 3); ink(on && q.w ? '#ffe27a' : '#fff', 1.8); T(q.n, 0, on && q.w ? -4 : 1, 14, { fill: INK }); if (on && q.w) T('+' + q.m, 0, 8, 10.5, { fill: '#c8352a' }); ctx.restore(); });
  T(R.elapsed == null ? tr('board.rule') : tr('board.value', { time: (R.elapsed / 100).toFixed(2) }), CX, y + 395, 14, { fill: '#2f6fc0', max: w - 44 });
  const yy = y + 404; d(yy); T(tr('resultUI.20'), x + 22, yy + 22, 15, { al: 'left', fill: '#5c4034', w: 700 }); T(tr('resultUI.21', { pay: R.pay }), x + w - 22, yy + 22, 16, { al: 'right', fill: INK }); T(tr('resultUI.22'), x + 22, yy + 44, 15, { al: 'left', fill: '#5c4034', w: 700 }); T(R.prize ? tr('resultUI.23', { prize: R.prize }) : tr('resultUI.24'), x + w - 22, yy + 44, 16, { al: 'right', fill: R.prize ? '#c8352a' : '#a59c94' }); if (R.unlock) { rr(x + 20, yy + 60, w - 40, 32, 8); ink('#ffd23f', 2.4); T(tr('resultUI.25', { unlock: R.unlock }), CX, yy + 76.5, 17, { fill: '#a82f1f' }); } else T(tr('resultUI.26', { cash: SV.cash }), CX, yy + 76, 13, { fill: '#7a5a48', w: 700 }); ctx.restore();
  const by = VH - 84, bw = (w - 10) / 2; if (t > .5) { button('again', x, by, bw, 56, R.unlock ? tr('resultUI.27') : tr('resultUI.28'), { size: 21 }); button('title', x + bw + 10, by, bw, 56, tr('resultUI.title'), { size: 21, fill: '#4a90d9', dk: '#285a94' }); }
}
// ---------- 每一格 ----------
function input() {
  let x = (KEY.ArrowRight || KEY.d || KEY.D ? 1 : 0) - (KEY.ArrowLeft || KEY.a || KEY.A ? 1 : 0), y = (KEY.ArrowDown || KEY.s || KEY.S ? 1 : 0) - (KEY.ArrowUp || KEY.w || KEY.W ? 1 : 0); if (x || y) { const d = hyp(x, y); IN.x = x / d; IN.y = y / d; joy = null; } else if (joy) { const dx = PTR.x - joy.x, dy = PTR.y - joy.y, d = hyp(dx, dy); if (d > 60) { joy.x = PTR.x - dx / d * 60; joy.y = PTR.y - dy / d * 60; } const k = Math.min(1, d / 34); IN.x = d ? dx / d * k : 0; IN.y = d ? dy / d * k : 0; if (d > 20 && G && G.t > 3) SV.moved = 1; } else IN.x = IN.y = 0;
}
const language = document.getElementById('language');
function frame(dt) {
  if (language) language.hidden = mode !== 'title' || !language.lang;
  clock += dt; if (typeof autoplay === 'function') autoplay(dt); else input();
  if (mode === 'title') { A.play(SONGS.title); return titleUI(dt); } if (mode === 'shop') { A.play(SONGS.title); return shopUI(); }
  if (mode === 'result') { A.play(null); world(0); return resultUI(dt); }
  A.play(G.over ? null : G.boss && !G.boss.dead ? SONGS.boss : SONGS.play); const run = mode === 'play' && !paused;
  if (run) { if (FX.stop > 0) FX.stop -= dt; else { slow = G.over ? .35 : FX.face ? .5 : 1; step(dt * slow); } fxTick(dt); } if (mode === 'result') { world(0); return resultUI(0); }
  darkA += ((G.light ? 0 : 1) - darkA) * Math.min(1, dt * (G.light ? 6 : 9)); world(run ? dt : 0);
  if (FX.red > 0) { const g = ctx.createRadialGradient(CX, VH / 2, VH * .25, CX, VH / 2, VH * .7); g.addColorStop(0, 'rgba(255,40,20,0)'); g.addColorStop(1, `rgba(255,40,20,${FX.red * 1.8})`); ctx.fillStyle = g; fillScreen(); } if (FX.flash > 0) { ctx.fillStyle = `rgba(255,250,220,${Math.min(.7, FX.flash)})`; fillScreen(); }
  if (mode === 'play') { faceDraw(); hud(); } if (paused) { UI = []; pauseUI(); } else if (mode === 'level') { hud(); UI = []; levelUI(dt); }
}
function onDown(x, y) { if (mode === 'play' && !paused) joy = { x, y }; else if (mode === 'title' && y < VH * .5) sfx('flutter'); }
function onUp() { joy = null; }
function onHide() { if (mode === 'play') paused = true; joy = null; }
function onUI(id) {
  if (host && id === 'home') {
    if (mode === 'title') host.exit();
    return;
  }
  if (id === 'mom') return callMom(); if (id.startsWith('card')) return choose(+id[4]); if (id === 'reroll') return reroll(); if (id !== 'go') sfx(id.startsWith('buy') ? 'coin' : 'tick');
  if (id === 'pause') { paused = true; joy = null; } else if (id === 'resume') paused = false; else if (id === 'sound') { SV.sound = SV.sound ? 0 : 1; A.mute(!!SV.sound);campaignSave.sound=SV.sound;save(); } else if (id === 'quit') { paused = false; finish(false); } else if (id === 'prev') selS = Math.max(0, selS - 1); else if (id === 'next') selS = Math.min(3, selS + 1); else if(id==='trial')startTrial(true);else if (id === 'go') { finishTrial();sfx('click'); joy = null; paused = false; newRun(selS); } else if (id === 'shop') { mode = 'shop'; shopMsg = ''; } else if (id === 'back' || id === 'title') { finishTrial();mode = 'title'; titleT = 0; } else if (id === 'again') { if(trial)return startTrial(false);if (R.unlock) selS = R.si + 1; else selS = R.si; paused = false; newRun(selS); } else if (id === 'home') { location.href = '../../'; } else if (id.startsWith('buy')) { const s = SHOP[+id[3]], l = upg(s.id), c = Math.round(s.c * (1 + l * .7)); if (SV.cash >= c && l < s.m) { SV.cash -= c; SV.up[s.id] = l + 1; save(); shopMsg = pick(words('onUI')); } }
}
function onKey(k) {
  if (k === ' ' || k === 'Enter') { if (mode === 'title') onUI(selS <= SV.stage ? 'go' : 'prev'); else if (mode === 'play') { if (paused) paused = false; else callMom(); } else if (mode === 'result' && R.t > .6) onUI('again'); return true; } if ((k === 'p' || k === 'P' || k === 'Escape') && mode === 'play') { paused = !paused; return true; } if (mode === 'level' && '123'.includes(k) && G.cardT > .3) { choose(+k - 1); return true; } if (mode === 'title') { if (k === 'ArrowLeft') onUI('prev'); if (k === 'ArrowRight') onUI('next'); } return k.startsWith('Arrow');
}
A.on = !!SV.sound; boot();
const BTN = { mat: 'sign', q: ['#54666b', '#2c3a3e'], main: ['#ff7a2f', '#a33a12'] }; // 按鈕的材質和安靜色，見 kit.js
// 租屋處的牆：上面一片壁癌、一個開關、房東的字條，還有牠投在牆上的大影子
function rentWall(t, cy) {
  const fy = VH * .56; ctx.fillStyle = 'rgba(190,130,60,.2)'; for (let i = 0; i < 9; i++) { el(VW - 30 - i * 11, 6 + (i * 37 % 40), 26 - i, 13 + (i * 7 % 9), .3); ctx.fill(); }
  ctx.save(); ctx.translate(CX + 62, cy - 26); ctx.rotate(Math.PI - .55 + Math.sin(t * 1.7) * .08); const s = UW / 390 * 1.5; ctx.scale(s, -s); ctx.globalAlpha = .2; ctx.drawImage(ttlSh().c, -190, -160, 380, 320); ctx.restore();
  const x = 34, y = VH * .33; rr(x - 15, y - 20, 30, 40, 4); ink('#f7f2e4', 3); rr(x - 6, y - 11, 12, 22, 3); ink('#fff', 2.2); ctx.fillStyle = '#e8432e'; ctx.fillRect(x - 3, y - 8, 6, 3);
  ctx.save(); ctx.translate(VW - 50, fy - 62); ctx.rotate(.05); rr(-34, -25, 68, 50, 2); ink('#fff6b8', 2.6); T(tr('rentWall'), -3, -11, 13, { fill: INK }); T(tr('rentWall.2'), 0, 8, 12, { fill: '#b3271c' }); ctx.restore();
}
const ttlSh = () => bake('ttlsh', 380, 320, q => { roachArt(q, 70, '#000', '#000', 0, true); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#5a2a10'; q.fillRect(-190, -160, 380, 320); q.globalCompositeOperation = 'source-over'; }, 1);

})();
