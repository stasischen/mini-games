// 所有聲音都是程式算出來的：線繃緊的嗡嗡聲、捲線器、水花、龍吼、鐵皮屋頂和配樂。沒有用任何錄音。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {});
  const SR = 44100, TAU = 6.28318530718, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const rn = (seed) => () => { seed = (seed * 48271) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  const make = (sec, f) => { const n = (SR * sec) | 0, b = new Float32Array(n); f(b, n); const k = Math.min(n, 500); for (let i = 0; i < k; i++) b[n - 1 - i] *= i / k; return b; };
  const norm = (b, p) => { let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); for (let i = 0; i < b.length; i++) b[i] *= p / (m || 1); return b; };
  const filt = (b, fc, hp) => { const x = Math.exp((-TAU * fc) / SR); let y = 0; for (let i = 0; i < b.length; i++) { y = b[i] * (1 - x) + y * x; b[i] = hp ? b[i] - y : y; } return b; };
  const loop = (b, k = 0.25) => { const c = (SR * k) | 0, n = b.length - c, o = b.slice(0, n); for (let i = 0; i < c; i++) { const u = i / c; o[i] = b[i] * Math.sqrt(u) + b[n + i] * Math.sqrt(1 - u); } return o; };
  const seg = (P, u) => { for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { const [a, x] = P[i - 1], [b, y] = P[i], t = (u - a) / (b - a || 1), s = t * t * (3 - 2 * t); return mix(x, y, s); } return P[P.length - 1][1]; };
  const modes = (o, f0, list, k = 1, at = 0) => { for (const [r, a, d] of list) { const w = (TAU * f0 * r) / SR; for (let j = at; j < o.length; j++) { const t = (j - at) / SR; if (t > d * 7) break; o[j] += k * a * Math.sin(w * (j - at)) * Math.exp(-t / d); } } };
  // 龍的喉嚨：很低很粗的音源，過三個會移動的共鳴
  function roar(sec, F, F1, rough, seed) {
    const N = rn(seed); return norm(make(sec, (o, n) => { let ph = 0, p2 = 0; const z = [0, 0, 0, 0, 0, 0], A = [[0, 0], [0.08, 1], [0.6, 0.9], [1, 0]];
      for (let j = 0; j < n; j++) { const u = j / n, f = seg(F, u) * (1 + 0.05 * rough * N()); ph += f / SR; ph -= Math.floor(ph); p2 += (f * 0.503) / SR; p2 -= Math.floor(p2); const x = (ph < 0.3 ? 1 - ph * 3.2 : -0.05) + 0.7 * (p2 < 0.2 ? 1 : -0.1) + N() * (0.12 + rough * 0.4); let y = 0; [[seg(F1, u), 5, 1], [seg(F1, u) * 2.3, 7, 0.6], [2700, 6, 0.2]].forEach(([fc, Q, g], i) => { const w = (TAU * fc) / SR, r = Math.exp(-w / (2 * Q)), v = 2 * r * Math.cos(w) * z[i * 2] - r * r * z[i * 2 + 1] + (1 - r) * x; z[i * 2 + 1] = z[i * 2]; z[i * 2] = v; y += v * g; }); o[j] = Math.tanh(y * 2.6) * seg(A, u); } }), 0.85);
  }
  const S = {
    roar: (i) => [() => roar(1.7, [[0, 62], [0.2, 108], [0.7, 92], [1, 50]], [[0, 300], [0.3, 720], [1, 340]], 0.8, 3), () => roar(0.95, [[0, 90], [0.3, 150], [1, 70]], [[0, 380], [0.35, 900], [1, 420]], 0.6, 5)][i](),
    growl: () => roar(1.1, [[0, 52], [0.6, 78], [1, 96]], [[0, 240], [1, 560]], 0.35, 9),
    yelp: () => roar(0.7, [[0, 210], [0.2, 420], [1, 160]], [[0, 600], [0.3, 1200], [1, 500]], 0.25, 13),
    // 吸飽氣：越吸越高
    inhale: () => { const N = rn(31); return norm(make(0.85, (o, n) => { let y = 0, y2 = 0; for (let j = 0; j < n; j++) { const u = j / n, fc = 300 + 3400 * u * u, x = Math.exp((-TAU * fc) / SR); y = N() * (1 - x) + y * x; y2 = y * 0.04 + y2 * 0.96; o[j] = (y - y2) * Math.min(1, u * 6) * (0.4 + u * 0.8); } }), 0.6); },
    // 線斷掉：先「啪」一聲，後面跟著一小段回彈
    snap: () => { const N = rn(17); return norm(make(0.8, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = N() * 1.4 * Math.exp(-t / 0.006) + Math.sin(TAU * (140 + 900 * Math.exp(-t * 14)) * t) * Math.exp(-t / 0.13) + 0.3 * Math.sin(TAU * 58 * t) * Math.exp(-t / 0.2); } }), 0.95); },
    splash: (i) => { const N = rn(77 + i), L = [0.6, 1.1, 1.9][i]; return norm(make(L, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) { const t = j / SR; c[j] = N() * Math.min(1, t * 60) * Math.exp(-t / (0.09 + i * 0.13)); } filt(c, 2600 - i * 500); for (let j = 0; j < n; j++) o[j] = c[j] * 2; if (i) for (let j = 0; j < n; j++) { const t = j / SR; o[j] += i * 0.5 * Math.sin(TAU * (44 + 50 * Math.exp(-t * 14)) * t) * Math.exp(-t / 0.18); } for (let q = 0; q < 14 + i * 16; q++) { const at = ((0.04 + (N() + 1) * L * 0.36) * SR) | 0, f = 480 + (N() + 1) * 900; for (let j = 0; j < 2400 && at + j < n; j++) o[at + j] += 0.2 * Math.sin((TAU * f * (1 + j / 5000) * j) / SR) * Math.exp(-j / 480); } }), 0.75); },
    // 鐵皮屋頂被扯開
    tear: () => { const N = rn(101); return norm(make(1.8, (o, n) => { modes(o, 88, [[1, 1, 0.5], [1.7, 0.8, 0.4], [2.9, 0.7, 0.3], [4.6, 0.5, 0.2], [7.3, 0.35, 0.12]]); for (let q = 0; q < 22; q++) { const at = (Math.pow((N() + 1) / 2, 1.4) * 1.2 * SR) | 0, f = 220 + (N() + 1) * 700; modes(o, f, [[1, 0.5, 0.09], [2.4, 0.35, 0.06], [3.8, 0.2, 0.03]], 1, at); } for (let j = 0; j < n; j++) { const t = j / SR; o[j] += N() * 0.7 * Math.exp(-t / 0.35) * (Math.sin(TAU * 31 * t) > 0 ? 1 : 0.3); } }), 0.9); },
    thud: (i) => { const N = rn(5 + i); return norm(make(0.6, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) c[j] = N() * Math.exp(-j / SR / 0.05); filt(c, 260); for (let j = 0; j < n; j++) { const t = j / SR; o[j] = c[j] * 3 + 1.2 * Math.sin(TAU * (46 + i * 8 + 58 * Math.exp(-t * 22)) * t) * Math.exp(-t / 0.13); } }), 0.95); },
    crash: () => { const N = rn(71); return norm(make(0.9, (o, n) => { modes(o, 300, [[1, 0.8, 0.1], [2.7, 0.7, 0.07], [4.1, 0.6, 0.06]]); for (let q = 0; q < 12; q++) modes(o, 180 + (N() + 1) * 400, [[1, 0.5, 0.05], [2.6, 0.3, 0.03]], 1, ((N() + 1) * 0.2 * SR) | 0); for (let j = 0; j < n; j++) o[j] += N() * 1.1 * Math.exp(-j / SR / 0.05); }), 0.7); },
    whoosh: (i) => { const N = rn(81 + i); return norm(make(0.36, (o, n) => { let y = 0, y2 = 0; for (let j = 0; j < n; j++) { const u = j / n, fc = 500 + 2600 * Math.sin(Math.PI * u), x = Math.exp((-TAU * fc) / SR); y = N() * (1 - x) + y * x; y2 = y * 0.05 + y2 * 0.95; o[j] = (y - y2) * Math.sin(Math.PI * Math.pow(u, 0.7)); } }), 0.55); },
    zip: (i) => norm(make(0.26, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const u = j / n; p += (260 + i * 90 + 900 * u) / SR; o[j] = (Math.sin(TAU * p) + 0.4 * Math.sin(TAU * p * 2)) * (Math.sin(TAU * 58 * j / SR) > -0.2 ? 1 : 0.15) * Math.sin(Math.PI * u); } }), 0.5),
    click: () => norm(make(0.09, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * 620 * t) * Math.exp(-t / 0.016) + 0.5 * Math.sin(TAU * 930 * t) * Math.exp(-t / 0.01); } }), 0.5),
    ding: () => norm(make(1.0, (o) => modes(o, 1318, [[1, 1, 0.2], [2.76, 0.35, 0.12], [5.4, 0.15, 0.05]])), 0.4),
    plop: () => norm(make(0.22, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const t = j / SR; p += (300 + 900 * t * 5) / SR; o[j] = Math.sin(TAU * p) * Math.exp(-t / 0.045); } }), 0.6),
    thunder: () => { const N = rn(303); return norm(make(3, (o, n) => { let k = 0; for (let j = 0; j < n; j++) { const t = j / SR; k += (N() - k) * 0.0006; o[j] = N() * (0.5 + k * 9) * Math.min(1, t * 3) * Math.exp(-t / 0.9); } filt(o, 150); filt(o, 240); }), 0.7); },
    cheer: () => { const N = rn(407); return norm(make(1.9, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) { const t = j / SR; c[j] = N() * Math.min(1, t * 5) * Math.exp(-t / 0.8); } filt(c, 1700); filt(c, 500, true); for (let j = 0; j < n; j++) o[j] = c[j]; for (let q = 0; q < 60; q++) { const at = ((N() + 1) * 0.8 * SR) | 0; for (let j = 0; j < 700 && at + j < n; j++) o[at + j] += N() * 0.35 * Math.exp(-j / 130); } }), 0.5); },
    // 聽不清楚的講話聲，龍王播得慢又低，老闆播得正常
    blah: (i) => { const N = rn(233 + i * 19); return norm(make(1.5, (o, n) => { let ph = 0; const z = [0, 0, 0, 0]; let f = 150, F1 = 500, F2 = 1500, a = 0, ta = 1, nx = 0, tf = 150, T1 = 500, T2 = 1500; for (let j = 0; j < n; j++) { if (j >= nx) { nx = j + SR * (0.08 + 0.06 * (N() + 1)); tf = 120 + (N() + 1) * 60; T1 = 350 + (N() + 1) * 250; T2 = 1000 + (N() + 1) * 650; ta = N() > -0.72 ? 1 : 0; } f += (tf - f) * 0.0012; F1 += (T1 - F1) * 0.0018; F2 += (T2 - F2) * 0.0018; a += ((ta * (nx - j < 900 ? 0.15 : 1)) - a) * 0.004; ph += f / SR; ph -= Math.floor(ph); const x = ph < 0.3 ? 1 - ph * 3 : -0.05; let y = 0; [[F1, 6, 1], [F2, 9, 0.8]].forEach(([fc, Q, g], q) => { const w = (TAU * fc) / SR, r = Math.exp(-w / (2 * Q)), v = 2 * r * Math.cos(w) * z[q * 2] - r * r * z[q * 2 + 1] + (1 - r) * x; z[q * 2 + 1] = z[q * 2]; z[q * 2] = v; y += v * g; }); o[j] = clamp(y * a * 9, -0.6, 0.6); } filt(o, 2800); }), 0.42); },
    // 一直響的：線、捲線器、水、雨、烤架
    line: () => norm(loop(make(1.6, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const t = j / SR; p += (196 * (1 + 0.012 * Math.sin(TAU * 7 * t))) / SR; const a = TAU * p; o[j] = Math.sin(a) + 0.5 * Math.sin(2 * a) + 0.4 * Math.sin(3 * a + 0.5 * Math.sin(a * 0.5)) + 0.25 * Math.sin(5 * a) + 0.15 * Math.sin(8 * a); } })), 0.5),
    reel: () => { const N = rn(55); return norm(loop(filt(make(1.4, (o, n) => { for (let j = 0; j < n; j++) { const q = j % 1050; o[j] = (N() * 0.8 + Math.sin(TAU * 1900 * j / SR)) * Math.exp(-q / 90); } }), 700, true)), 0.5); },
    water: () => { const N = rn(99); return norm(loop(make(4, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) c[j] = N() * (0.6 + 0.4 * Math.sin(TAU * j / SR / 2.1)); filt(filt(c, 900), 500, false); for (let j = 0; j < n; j++) o[j] = c[j]; })), 0.45); },
    rain: () => { const N = rn(97); return norm(loop(filt(filt(make(3, (o, n) => { for (let j = 0; j < n; j++) o[j] = N(); }), 6500), 1100, true)), 0.4); },
    sizzle: () => { const N = rn(191); return norm(loop(filt(make(2, (o, n) => { let e = 0; for (let j = 0; j < n; j++) { if (N() > 0.9994) e = 1; e *= 0.9985; o[j] = N() * (0.25 + e); } }), 2600, true)), 0.4); },
    // 樂器：鼓、鑼、鈸、嗩吶一樣的笛子、低音
    kick: () => norm(make(0.34, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * (50 + 90 * Math.exp(-t * 34)) * t) * Math.exp(-t / 0.1); } }), 0.95),
    drum: (i) => { const N = rn(45 + i); return norm(make(0.5, (o, n) => { const f = [92, 138][i]; for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * f * (1 + 0.5 * Math.exp(-t * 40)) * t) * Math.exp(-t / 0.14) + 0.35 * Math.sin(TAU * f * 2.3 * t) * Math.exp(-t / 0.05) + N() * 0.5 * Math.exp(-t / 0.008); } }), 0.8); },
    cym: (i) => { const N = rn(61 + i); return norm(filt(make(i ? 0.5 : 0.07, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = (N() + 0.4 * Math.sign(Math.sin(TAU * 3170 * t)) + 0.4 * Math.sign(Math.sin(TAU * 4490 * t))) * Math.exp(-t / (i ? 0.13 : 0.016)); } }), 4200, true), 0.4); },
    gong: () => norm(make(2.6, (o, n) => { modes(o, 146, [[1, 1, 0.8], [1.48, 0.7, 0.7], [2.09, 0.6, 0.6], [2.71, 0.55, 0.45], [3.6, 0.4, 0.35], [5.1, 0.3, 0.2]]); for (let j = 0; j < n; j++) o[j] *= 1 + 0.25 * Math.sin(TAU * 4.6 * j / SR); }), 0.75),
    reed: (i) => { const f = 440 * Math.pow(2, ([62, 74][i] - 69) / 12); return norm(make(1.3, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const t = j / SR; p += (f * (1 - 0.05 * Math.exp(-t * 30) + 0.011 * Math.min(1, t * 5) * Math.sin(TAU * 6.2 * t))) / SR; const a = TAU * p; o[j] = (0.6 * Math.sin(a) + 0.7 * Math.sin(2 * a) + 0.55 * Math.sin(3 * a) + 0.4 * Math.sin(4 * a) + 0.25 * Math.sin(5 * a) + 0.18 * Math.sin(7 * a)) * Math.min(1, t * 60); } }), 0.45); },
    bass: (i) => { const f = 440 * Math.pow(2, ([33, 45][i] - 69) / 12); return norm(filt(make(0.45, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR, a = TAU * f * t; let y = 0; for (let k = 1; k < 9; k++) y += Math.sin(k * a) / k * Math.exp(-t * k * 2.2); o[j] = y * Math.exp(-t / 0.2); } }), 1400), 0.85); },
    pluck: (i) => { const f = 440 * Math.pow(2, ([57, 69, 81][i] - 69) / 12), N = rn(7 + i), L = Math.round(SR / f); return norm(make(0.9, (o, n) => { for (let j = 0; j < n; j++) o[j] = j < L ? N() * 0.7 + Math.sin((TAU * j) / L) : (o[j - L] * 0.5 + o[j - L + 1] * 0.5) * 0.992; }), 0.7); },
  };
  G.SYN = S; const LOOPS = ['line', 'reel', 'water', 'rain', 'sizzle'];

  // 自己寫的旋律。每小節八個半拍，- 是拉長，. 是休息
  const NM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, SEQ = [];
  ['A4 . C5 D5 E5 - D5 C5', 'D5 - E5 D5 C5 A4 - .', 'G4 . A4 C5 D5 - C5 D5', 'E5 - - . E5 G5 E5 D5', 'A5 - G5 E5 D5 - E5 G5', 'E5 D5 C5 - D5 C5 A4 -', 'G4 A4 C5 D5 E5 D5 C5 G4', 'A4 - - . A4 A4 C5 G4'].forEach((b, i) => { let last = null; b.split(' ').forEach((k, p) => { if (/[A-G]/.test(k)) { last = [i * 8 + p, NM[k[0]] + (+k[1] + 1) * 12, 1]; SEQ.push(last); } else if (k === '-') last && last[2]++; else last = null; }); });
  const ROOT = [33, 33, 31, 33, 33, 29, 31, 33]; G.SEQ = SEQ;

  G.Audio = class {
    constructor() { this.b = {}; this.pcm = {}; this.on = true; this.beat = 0; this.next = 0; this.last = {}; this.cd = {}; }
    *bake() {
      const J = [], a = (k, n = 1) => { this.pcm[k] = []; for (let i = 0; i < n; i++) J.push(() => (this.pcm[k][i] = S[k](i))); };
      a('click'); a('line'); a('water'); a('kick'); a('drum', 2); a('cym', 2); a('bass', 2); a('pluck', 3); a('gong'); a('reed', 2); a('splash', 3); a('whoosh', 3); a('plop'); a('reel'); a('roar', 2); a('growl'); a('yelp'); a('inhale'); a('snap'); a('blah', 4); a('ding'); a('thud', 2); a('crash'); a('tear'); a('zip', 3); a('rain'); a('thunder'); a('cheer'); a('sizzle');
      let i = 0; for (const j of J) { j(); yield ++i / J.length; }
    }
    unlock() {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      try {
        if (!this.c) {
          const c = (this.c = new (globalThis.AudioContext || globalThis.webkitAudioContext)()), g = (v, to) => { const x = c.createGain(); x.gain.value = v; x.connect(to); return x; };
          const cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = 0.004; cp.release.value = 0.16; cp.connect(c.destination); this.master = g(this.on ? 0.9 : 0, cp); this.fx = g(0.85, this.master); this.mlp = c.createBiquadFilter(); this.mlp.type = 'lowpass'; this.mlp.frequency.value = 12000; this.mlp.connect(this.master); this.mus = g(0.42, this.mlp);
          this.loops = {}; for (const k of LOOPS) this.loops[k] = { n: g(0, this.fx) };
        }
        if (this.c.state !== 'running') this.c.resume(); this.load();
      } catch (e) { this.c = null; }
    }
    load() { if (!this.c) return; for (const k in this.pcm) { this.b[k] = this.b[k] || []; this.pcm[k].forEach((d, i) => { if (!this.b[k][i] && d) { const q = this.c.createBuffer(1, d.length, SR); q.copyToChannel(d, 0); this.b[k][i] = q; } }); } for (const k in this.loops) { const L = this.loops[k]; if (!L.s && this.b[k] && this.b[k][0]) { L.s = this.c.createBufferSource(); L.s.buffer = this.b[k][0]; L.s.loop = true; L.s.connect(L.n); L.s.start(); } } }
    play(k, v = 1, { rate = 1, pan = 0, at = 0, to = null, i = -1, gap = 0 } = {}) {
      const B = this.b[k]; if (!this.c || !B || !B.length || this.c.state !== 'running') return; const now = this.c.currentTime; if (gap) { if (now < (this.cd[k] || 0)) return; this.cd[k] = now + gap; } if (i < 0) { i = (Math.random() * B.length) | 0; if (B.length > 1 && i === this.last[k]) i = (i + 1) % B.length; this.last[k] = i; } if (!B[i]) return;
      const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = B[i]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); let o = g; if (pan && this.c.createStereoPanner) { const p = this.c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); o = p; } o.connect(to || this.fx); s.start(at || 0);
    }
    later(sec) { return this.c ? this.c.currentTime + sec : 0; }
    mute(on) { this.on = on; if (this.master) this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.c.currentTime, 0.03); }
    pause(p) { if (!this.c) return; try { p ? this.c.suspend() : this.c.resume(); } catch (e) {} }
    set(k, v, r) { const L = this.loops[k], t = this.c.currentTime; L.n.gain.setTargetAtTime(v, t, 0.05); if (r && L.s) L.s.playbackRate.setTargetAtTime(r, t, 0.05); }
    // m：{music, drive 0~1, T 線的張力, reel 放線多快, reelUp, water, rain, sizzle, muffle}
    update(m) {
      if (!this.c || this.c.state !== 'running') return; const T = m.T || 0; this.set('line', T < 0.18 ? 0 : 0.03 + T * T * 0.24, 0.55 + T * T * 1.25); this.set('reel', m.reel ? 0.34 * m.reel : 0, m.reel ? 0.7 + m.reel * 1.1 : 0.7); this.set('water', m.water || 0, 1); this.set('rain', m.rain || 0, 1); this.set('sizzle', m.sizzle || 0, 1); this.mlp.frequency.setTargetAtTime(m.muffle ? 520 : 12000, this.c.currentTime, 0.1); this.score(m);
    }
    note(k, midi, at, v, len) { const base = { bass: [33, 45], pluck: [57, 69, 81], reed: [62, 74] }[k], B = this.b[k]; if (!B) return; let i = 0; for (let j = 1; j < base.length; j++) if (Math.abs(base[j] - midi) < Math.abs(base[i] - midi)) i = j; if (!B[i]) return; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = B[i]; s.playbackRate.value = Math.pow(2, (midi - base[i]) / 12); g.gain.setValueAtTime(v, at); if (len) { g.gain.setValueAtTime(v, at + len * 0.75); g.gain.linearRampToValueAtTime(0, at + len); } s.connect(g); g.connect(this.mus); s.start(at); if (len) s.stop(at + len + 0.02); }
    score(m) {
      const now = this.c.currentTime, M = m.music; if (this.next < now - 0.3) this.next = now + 0.06; if (M !== this.mm) { this.mm = M; if (this.beat % 8) this.beat += 8 - (this.beat % 8); if (M === 'title' || M === 'win') this.beat = 0; }
      const H = { title: 0.29, s1: 0.236, s2: 0.206, s3: 0.219, win: 0.21, none: 0.25 }[M] || 0.24, d = m.drive;
      while (this.next < now + 0.14) {
        const b = this.beat, q = b % 64, h = q % 8, bar = q >> 3, t = this.next, P = (k, v, i = -1, r = 1, dt = 0) => this.play(k, v, { at: t + dt, to: this.mus, i, rate: r }), R = ROOT[bar], cyc = ((b / 64) | 0) % 2;
        if (M === 'title') { if (h === 0 || h === 5) this.note('bass', R, t, 0.6); if (h % 4 === 2) P('cym', 0.25, 0); for (const [s, n, l] of SEQ) if (s === q) { this.note('pluck', n, t, 0.5); if (cyc) this.note('pluck', n - 12, t, 0.25); } }
        else if (M !== 'none') {
          const W = M === 'win', s2 = M === 's2', s3 = M === 's3', hot = d > 0.4 || W;
          this.note('bass', R + (h % 2 ? 12 : 0), t, h % 2 ? 0.42 : 0.6); if (h % 2 === 0) P('kick', hot || h % 4 === 0 ? 0.8 : 0.5); P('cym', h % 2 ? 0.34 : 0.14, 0); if (s2 || hot) P('cym', 0.12, 0, 1.2, H / 2);
          if (h === 2 || h === 6) P('drum', 0.5, 1); if (s3 && (h === 3 || h === 7)) P('drum', 0.5, 0); if (hot && h === 7) { P('drum', 0.35, 1); P('drum', 0.35, 1, 1, H / 2); } if (h === 0 && bar % 4 === 0) P('cym', 0.4, 1); if (h === 0 && bar === 0 && (s3 || W)) P('gong', 0.35);
          for (const [s, n, l] of SEQ) if (s === q) { if (hot || cyc || s2) this.note('reed', n + (W ? 12 : 0), t, hot ? 0.34 : 0.2, Math.max(0.14, l * H * 0.95)); this.note('pluck', n + (s3 ? -12 : 0), t, 0.32); }
          if (hot && h % 2 === 1 && !W) this.note('pluck', R + 36 + [0, 3, 7, 12][(b >> 1) % 4], t, 0.16);
        }
        this.beat++; this.next += H;
      }
    }
  };
})();
