// 所有聲音都是程式算出來的：小綿羊的引擎、膠帶、束帶、氣笛、狗叫和俗俗的電音。沒有用任何錄音。
(function () {
  const G = (globalThis.G = globalThis.G || {});
  const SR = 44100, TAU = 6.28318530718, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const rn = (seed) => () => { seed = (seed * 48271) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  const make = (sec, f) => { const n = (SR * sec) | 0, b = new Float32Array(n); f(b, n); const k = Math.min(n, 500); for (let i = 0; i < k; i++) b[n - 1 - i] *= i / k; return b; };
  const norm = (b, p) => { let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); for (let i = 0; i < b.length; i++) b[i] *= p / (m || 1); return b; };
  const filt = (b, fc, hp) => { const x = Math.exp((-TAU * fc) / SR); let y = 0; for (let i = 0; i < b.length; i++) { y = b[i] * (1 - x) + y * x; b[i] = hp ? b[i] - y : y; } return b; };
  const loop = (b, k = 0.25) => { const c = (SR * k) | 0, n = b.length - c, o = b.slice(0, n); for (let i = 0; i < c; i++) { const u = i / c; o[i] = b[i] * Math.sqrt(u) + b[n + i] * Math.sqrt(1 - u); } return o; };
  const seg = (P, u) => { for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { const [a, x] = P[i - 1], [b, y] = P[i], t = (u - a) / (b - a || 1), s = t * t * (3 - 2 * t); return mix(x, y, s); } return P[P.length - 1][1]; };
  const modes = (o, f0, list, k = 1, at = 0) => { for (const [r, a, d] of list) { const w = (TAU * f0 * r) / SR; for (let j = at; j < o.length; j++) { const t = (j - at) / SR; if (t > d * 7) break; o[j] += k * a * Math.sin(w * (j - at)) * Math.exp(-t / d); } } };
  const nz = (seed, sec, f) => { const N = rn(seed); return make(sec, (o, n) => { for (let j = 0; j < n; j++) o[j] = f(j / SR, N, j); }); };
  const saw = (p) => 2 * (p - Math.floor(p + 0.5));
  const S = {
    splash: (i) => { const N = rn(77 + i), L = [0.6, 1.1, 1.9][i]; return norm(make(L, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) { const t = j / SR; c[j] = N() * Math.min(1, t * 60) * Math.exp(-t / (0.09 + i * 0.13)); } filt(c, 2600 - i * 500); for (let j = 0; j < n; j++) o[j] = c[j] * 2; if (i) for (let j = 0; j < n; j++) { const t = j / SR; o[j] += i * 0.5 * Math.sin(TAU * (44 + 50 * Math.exp(-t * 14)) * t) * Math.exp(-t / 0.18); } for (let q = 0; q < 14 + i * 16; q++) { const at = ((0.04 + (N() + 1) * L * 0.36) * SR) | 0, f = 480 + (N() + 1) * 900; for (let j = 0; j < 2400 && at + j < n; j++) o[at + j] += 0.2 * Math.sin((TAU * f * (1 + j / 5000) * j) / SR) * Math.exp(-j / 480); } }), 0.75); },
    thud: (i) => { const N = rn(5 + i); return norm(make(0.6, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) c[j] = N() * Math.exp(-j / SR / 0.05); filt(c, 260); for (let j = 0; j < n; j++) { const t = j / SR; o[j] = c[j] * 3 + 1.2 * Math.sin(TAU * (46 + i * 8 + 58 * Math.exp(-t * 22)) * t) * Math.exp(-t / 0.13); } }), 0.95); },
    crash: () => { const N = rn(71); return norm(make(0.9, (o, n) => { modes(o, 300, [[1, 0.8, 0.1], [2.7, 0.7, 0.07], [4.1, 0.6, 0.06]]); for (let q = 0; q < 12; q++) modes(o, 180 + (N() + 1) * 400, [[1, 0.5, 0.05], [2.6, 0.3, 0.03]], 1, ((N() + 1) * 0.2 * SR) | 0); for (let j = 0; j < n; j++) o[j] += N() * 1.1 * Math.exp(-j / SR / 0.05); }), 0.7); },
    whoosh: (i) => { const N = rn(81 + i); return norm(make(0.36, (o, n) => { let y = 0, y2 = 0; for (let j = 0; j < n; j++) { const u = j / n, fc = 500 + 2600 * Math.sin(Math.PI * u), x = Math.exp((-TAU * fc) / SR); y = N() * (1 - x) + y * x; y2 = y * 0.05 + y2 * 0.95; o[j] = (y - y2) * Math.sin(Math.PI * Math.pow(u, 0.7)); } }), 0.55); },
    click: () => norm(make(0.09, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * 620 * t) * Math.exp(-t / 0.016) + 0.5 * Math.sin(TAU * 930 * t) * Math.exp(-t / 0.01); } }), 0.5),
    ding: () => norm(make(1.0, (o) => modes(o, 1318, [[1, 1, 0.2], [2.76, 0.35, 0.12], [5.4, 0.15, 0.05]])), 0.4),
    plop: () => norm(make(0.22, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const t = j / SR; p += (300 + 900 * t * 5) / SR; o[j] = Math.sin(TAU * p) * Math.exp(-t / 0.045); } }), 0.6),
    cheer: () => { const N = rn(407); return norm(make(1.9, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) { const t = j / SR; c[j] = N() * Math.min(1, t * 5) * Math.exp(-t / 0.8); } filt(c, 1700); filt(c, 500, true); for (let j = 0; j < n; j++) o[j] = c[j]; for (let q = 0; q < 60; q++) { const at = ((N() + 1) * 0.8 * SR) | 0; for (let j = 0; j < 700 && at + j < n; j++) o[at + j] += N() * 0.35 * Math.exp(-j / 130); } }), 0.5); },
    blah: (i) => { const N = rn(233 + i * 19); return norm(make(1.5, (o, n) => { let ph = 0; const z = [0, 0, 0, 0]; let f = 150, F1 = 500, F2 = 1500, a = 0, ta = 1, nx = 0, tf = 150, T1 = 500, T2 = 1500; for (let j = 0; j < n; j++) { if (j >= nx) { nx = j + SR * (0.08 + 0.06 * (N() + 1)); tf = 120 + (N() + 1) * 60; T1 = 350 + (N() + 1) * 250; T2 = 1000 + (N() + 1) * 650; ta = N() > -0.72 ? 1 : 0; } f += (tf - f) * 0.0012; F1 += (T1 - F1) * 0.0018; F2 += (T2 - F2) * 0.0018; a += ((ta * (nx - j < 900 ? 0.15 : 1)) - a) * 0.004; ph += f / SR; ph -= Math.floor(ph); const x = ph < 0.3 ? 1 - ph * 3 : -0.05; let y = 0; [[F1, 6, 1], [F2, 9, 0.8]].forEach(([fc, Q, g], q) => { const w = (TAU * fc) / SR, r = Math.exp(-w / (2 * Q)), v = 2 * r * Math.cos(w) * z[q * 2] - r * r * z[q * 2 + 1] + (1 - r) * x; z[q * 2 + 1] = z[q * 2]; z[q * 2] = v; y += v * g; }); o[j] = clamp(y * a * 9, -0.6, 0.6); } filt(o, 2800); }), 0.42); },
    kick: () => norm(make(0.34, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * (50 + 90 * Math.exp(-t * 34)) * t) * Math.exp(-t / 0.1); } }), 0.95),
    drum: (i) => { const N = rn(45 + i); return norm(make(0.5, (o, n) => { const f = [92, 138][i]; for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * f * (1 + 0.5 * Math.exp(-t * 40)) * t) * Math.exp(-t / 0.14) + 0.35 * Math.sin(TAU * f * 2.3 * t) * Math.exp(-t / 0.05) + N() * 0.5 * Math.exp(-t / 0.008); } }), 0.8); },
    cym: (i) => { const N = rn(61 + i); return norm(filt(make(i ? 0.5 : 0.07, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = (N() + 0.4 * Math.sign(Math.sin(TAU * 3170 * t)) + 0.4 * Math.sign(Math.sin(TAU * 4490 * t))) * Math.exp(-t / (i ? 0.13 : 0.016)); } }), 4200, true), 0.4); },
    bass: (i) => { const f = 440 * Math.pow(2, ([33, 45][i] - 69) / 12); return norm(filt(make(0.45, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR, a = TAU * f * t; let y = 0; for (let k = 1; k < 9; k++) y += Math.sin(k * a) / k * Math.exp(-t * k * 2.2); o[j] = y * Math.exp(-t / 0.2); } }), 1400), 0.85); },
    pluck: (i) => { const f = 440 * Math.pow(2, ([57, 69, 81][i] - 69) / 12), N = rn(7 + i), L = Math.round(SR / f); return norm(make(0.9, (o, n) => { for (let j = 0; j < n; j++) o[j] = j < L ? N() * 0.7 + Math.sin((TAU * j) / L) : (o[j - L] * 0.5 + o[j - L + 1] * 0.5) * 0.992; }), 0.7); },
    // 小綿羊：噗噗噗，一圈剛好接起來
    engine: () => { const N = rn(21), F = 27, n = SR; const o = new Float32Array(n); for (let j = 0; j < n; j++) { const t = j / SR, q = (t * F) % 1, k = Math.floor(t * F) % 2 ? 0.8 : 1; o[j] = k * (Math.sin(TAU * 78 * q / F * 1.4) * Math.exp(-q * 3.4) * 1.3 + Math.sin(TAU * 210 * q / F) * Math.exp(-q * 7) * 0.7 + N() * 0.5 * Math.exp(-q * 9)); } filt(o, 1500); return norm(o, 0.6); },
    fan: () => { const N = rn(52); return norm(loop(filt(make(1.3, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = N() * (0.6 + 0.4 * Math.sin(TAU * 36 * t)) + 0.25 * Math.sin(TAU * 120 * t); } }), 900)), 0.4); },
    wind: () => { const N = rn(99); return norm(loop(make(4, (o, n) => { for (let j = 0; j < n; j++) o[j] = N() * (0.7 + 0.3 * Math.sin(TAU * j / SR / 2.1)); filt(filt(o, 800), 700); })), 0.5); },
    rattle: () => { const N = rn(77); return norm(loop(make(1.4, (o, n) => { for (let q = 0; q < 46; q++) modes(o, 700 + (N() + 1) * 1100, [[1, 0.6, 0.016], [2.3, 0.4, 0.01]], 0.5 + N() * 0.3, ((N() + 1) * 0.5 * n) | 0); })), 0.5); },
    // 固定零件的三種聲音
    tape: () => { const N = rn(131); return norm(filt(make(0.42, (o, n) => { for (let j = 0; j < n; j++) { const u = j / n; o[j] = N() * (Math.sin(TAU * (70 + 90 * u) * j / SR) > 0.1 ? 1 : 0.25) * Math.sin(Math.PI * Math.pow(u, 0.6)); } }), 1300, true), 0.45); },
    zip: () => { const N = rn(137); return norm(make(0.32, (o, n) => { for (let q = 0; q < 13; q++) { const at = (q * 0.0175 * SR) | 0; for (let j = 0; j < 420 && at + j < n; j++) o[at + j] += (N() + Math.sin(TAU * (1700 + q * 90) * j / SR)) * Math.exp(-j / 60) * (0.5 + q * 0.04); } modes(o, 900, [[1, 1, 0.02], [2.2, 0.5, 0.012]], 1.3, (0.245 * SR) | 0); }), 0.5); },
    bolt: () => norm(make(0.55, (o) => { for (let q = 0; q < 5; q++) modes(o, 1500 + (q % 2) * 160, [[1, 0.6, 0.014], [2.7, 0.4, 0.01]], 0.8, (q * 0.075 * SR) | 0); modes(o, 640, [[1, 1, 0.06], [2.6, 0.5, 0.04], [4.2, 0.3, 0.02]], 1, (0.4 * SR) | 0); }), 0.55),
    clank: (i) => norm(make(0.35, (o) => modes(o, [420, 540, 360][i], [[1, 1, 0.05], [2.71, 0.7, 0.04], [4.6, 0.45, 0.025], [7.1, 0.25, 0.015]])), 0.55),
    // 掉東西：彈簧一聲
    boing: () => norm(make(0.6, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const t = j / SR; p += (190 + 230 * t + 60 * Math.sin(TAU * 17 * t) * Math.exp(-t * 3)) / SR; o[j] = (Math.sin(TAU * p) + 0.35 * Math.sin(TAU * p * 2.01)) * Math.exp(-t / 0.17); } }), 0.6),
    pop: () => norm(nz(17, 0.3, (t, N) => N() * 1.4 * Math.exp(-t / 0.012) + Math.sin(TAU * (120 + 700 * Math.exp(-t * 30)) * t) * Math.exp(-t / 0.05)), 0.8),
    horn: () => { const L = [233, 294, 349, 466]; return norm(make(1.0, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR, b = 1 - 0.06 * Math.exp(-t * 18); let y = 0; for (const f of L) y += Math.tanh(2.2 * Math.sin(TAU * f * b * t) + 1.2 * Math.sin(TAU * f * 2 * b * t)); o[j] = y * Math.min(1, t * 70) * (t < 0.45 ? 1 : Math.exp(-(t - 0.45) / 0.13)); } filt(o, 3800); }), 0.85); },
    spray: () => { const N = rn(61); return norm(filt(make(1.7, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = N() * Math.min(1, t * 80) * (0.75 + 0.25 * Math.sin(TAU * 23 * t + Math.sin(TAU * 7 * t))) * Math.exp(-Math.max(0, t - 1.1) / 0.16); } }), 900, true), 0.6); },
    boom: () => norm(make(0.42, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.tanh(2.4 * Math.sin(TAU * (43 + 74 * Math.exp(-t * 26)) * t)) * Math.exp(-t / 0.13); } }), 0.95),
    flap: () => norm(nz(203, 0.5, (t, N) => N() * (Math.exp(-t / 0.05) + 0.5 * Math.exp(-Math.abs(t - 0.13) / 0.03)) * 0.7 + Math.sin(TAU * (80 + 50 * Math.exp(-t * 20)) * t) * Math.exp(-t / 0.09)), 0.75),
    bark: (i) => { const N = rn(301 + i); return norm(make(0.26, (o, n) => { let p = 0; const z = [0, 0, 0, 0]; for (let j = 0; j < n; j++) { const u = j / n, f = seg([[0, 250], [0.25, 430 - i * 70], [1, 190]], u); p += f / SR; const x = saw(p) * 0.8 + N() * 0.35; let y = 0; [[seg([[0, 500], [0.3, 1050], [1, 520]], u), 5, 1], [2100, 7, 0.5]].forEach(([fc, Q, g], q) => { const w = (TAU * fc) / SR, r = Math.exp(-w / (2 * Q)), v = 2 * r * Math.cos(w) * z[q * 2] - r * r * z[q * 2 + 1] + (1 - r) * x; z[q * 2 + 1] = z[q * 2]; z[q * 2] = v; y += v * g; }); o[j] = Math.tanh(y * 3) * Math.sin(Math.PI * Math.pow(u, 0.45)); } }), 0.7); },
    tick: () => norm(make(0.06, (o) => modes(o, 1900, [[1, 1, 0.006], [2.4, 0.5, 0.004]])), 0.4),
    whistle: () => { const N = rn(11); return norm(make(0.7, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const t = j / SR; p += (2350 + 130 * Math.sign(Math.sin(TAU * 26 * t))) / SR; o[j] = (Math.sin(TAU * p) + N() * 0.2) * Math.min(1, t * 60) * Math.min(1, (0.62 - t) * 14 > 0 ? (0.62 - t) * 14 : 0); } }), 0.35); },
    shutter: () => { const N = rn(171); return norm(make(0.55, (o, n) => { for (let q = 0; q < 15; q++) modes(o, 240 + (N() + 1) * 160, [[1, 0.6, 0.02], [2.9, 0.5, 0.014], [5.3, 0.3, 0.008]], 1, (q * 0.026 * SR) | 0); modes(o, 130, [[1, 1, 0.05], [2.4, 0.6, 0.04]], 1.4, (0.4 * SR) | 0); }), 0.5); },
    sad: () => norm(make(1.5, (o, n) => { let p = 0; const F = [[0, 311], [0.26, 294], [0.52, 277], [0.78, 262]]; for (let j = 0; j < n; j++) { const t = j / SR, q = t < 0.26 ? 0 : t < 0.52 ? 1 : t < 0.78 ? 2 : 3, u = t - F[q][0], f = F[q][1] * (q === 3 ? 1 + 0.02 * Math.sin(TAU * 6 * t) : 1) * (1 - 0.03 * Math.exp(-u * 30)); p += f / SR; const a = TAU * p; o[j] = (Math.sin(a) + 0.6 * Math.sin(2 * a) + 0.4 * Math.sin(3 * a) + 0.2 * Math.sin(4 * a)) * Math.min(1, u * 50) * (q < 3 ? Math.exp(-Math.max(0, u - 0.18) * 30) : Math.exp(-u * 3)); } }), 0.4),
    // 俗俗的電音主奏
    lead: (i) => { const f = 440 * Math.pow(2, ([64, 76][i] - 69) / 12); return norm(filt(make(1.0, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR, v = 1 + 0.004 * Math.sin(TAU * 6 * t); o[j] = (saw(f * t * v) + saw(f * 1.007 * t) + (Math.sin(TAU * f * 0.5 * t) > 0 ? 0.5 : -0.5)) * Math.min(1, t * 90) * (0.45 + 0.55 * Math.exp(-t / 0.18)); } }), 3600), 0.42); },
  };
  G.SYN = S; const LOOPS = ['engine', 'fan', 'wind', 'rattle'];

  // 自己寫的旋律。每小節八個半拍，- 是拉長，. 是休息
  const NM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, SEQ = [];
  ['E5 . E5 G5 A5 - G5 E5', 'D5 . D5 E5 G5 - . .', 'C5 . C5 D5 E5 - D5 C5', 'A4 C5 D5 E5 D5 - - .', 'E5 . E5 G5 A5 - C6 A5', 'G5 . E5 D5 E5 - . G5', 'A5 G5 E5 D5 C5 - D5 E5', 'D5 - C5 - C5 . . .'].forEach((b, i) => { let last = null; b.split(' ').forEach((k, p) => { if (/[A-G]/.test(k)) { last = [i * 8 + p, NM[k[0]] + (+k[1] + 1) * 12, 1]; SEQ.push(last); } else if (k === '-') last && last[2]++; else last = null; }); });
  const ROOT = [36, 43, 33, 41, 36, 40, 41, 36];

  G.Audio = class {
    constructor() { this.b = {}; this.pcm = {}; this.on = true; this.beat = 0; this.next = 0; this.last = {}; this.cd = {}; }
    *bake() {
      const J = [], a = (k, n = 1) => { this.pcm[k] = []; for (let i = 0; i < n; i++) J.push(() => (this.pcm[k][i] = S[k](i))); };
      for (const [k, n] of [['click', 1], ['clank', 3], ['tape', 1], ['zip', 1], ['bolt', 1], ['engine', 1], ['fan', 1], ['wind', 1], ['rattle', 1], ['kick', 1], ['drum', 2], ['cym', 2], ['bass', 2], ['pluck', 3], ['lead', 2], ['boom', 1], ['horn', 1], ['spray', 1], ['flap', 1], ['boing', 1], ['pop', 1], ['bark', 3], ['thud', 2], ['crash', 1], ['splash', 3], ['whoosh', 3], ['plop', 1], ['ding', 1], ['tick', 1], ['whistle', 1], ['shutter', 1], ['sad', 1], ['cheer', 1], ['blah', 4]]) a(k, n);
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
    // m：{music, drive 0~1, eng 油門 0~1, rev 轉速, fan, wind, rattle, muffle}
    update(m) {
      if (!this.c || this.c.state !== 'running') return; this.set('engine', (m.eng || 0) * 0.42, m.rev || 0.8); this.set('fan', (m.fan || 0) * 0.22, 1); this.set('wind', (m.wind || 0) * 0.5, 0.7 + (m.wind || 0) * 0.7); this.set('rattle', (m.rattle || 0) * 0.35, 1); this.mlp.frequency.setTargetAtTime(m.muffle ? 520 : 12000, this.c.currentTime, 0.1); this.score(m);
    }
    note(k, midi, at, v, len) { const base = { bass: [33, 45], pluck: [57, 69, 81], lead: [64, 76] }[k], B = this.b[k]; if (!B) return; let i = 0; for (let j = 1; j < base.length; j++) if (Math.abs(base[j] - midi) < Math.abs(base[i] - midi)) i = j; if (!B[i]) return; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = B[i]; s.playbackRate.value = Math.pow(2, (midi - base[i]) / 12); g.gain.setValueAtTime(v, at); if (len) { g.gain.setValueAtTime(v, at + len * 0.75); g.gain.linearRampToValueAtTime(0, at + len); } s.connect(g); g.connect(this.mus); s.start(at); if (len) s.stop(at + len + 0.02); }
    score(m) {
      const now = this.c.currentTime, M = m.music; if (this.next < now - 0.3) this.next = now + 0.06; if (M !== this.mm) { this.mm = M; if (this.beat % 8) this.beat += 8 - (this.beat % 8); if (M === 'win') this.beat = 0; }
      const H = { shop: 0.3, ride: 0.214, check: 0.26, win: 0.214, none: 0.25 }[M] || 0.25, d = m.drive || 0;
      while (this.next < now + 0.14) {
        const b = this.beat, q = b % 64, h = q % 8, bar = q >> 3, t = this.next, P = (k, v, i = -1, r = 1, dt = 0) => this.play(k, v, { at: t + dt, to: this.mus, i, rate: r }), R = ROOT[bar], cyc = ((b / 64) | 0) % 2;
        if (M === 'shop') { if (h === 0 || h === 3 || h === 6) this.note('bass', R, t, 0.45); if (h % 4 === 2) { this.note('pluck', R + 24, t, 0.22); this.note('pluck', R + 28 + (R === 33 || R === 40 ? -1 : 0), t, 0.22); this.note('pluck', R + 31, t, 0.22); } P('cym', h % 2 ? 0.1 : 0.05, 0); if (cyc) for (const [s, n] of SEQ) if (s === q) this.note('pluck', n, t, 0.34); }
        else if (M === 'check') { if (h % 2 === 0) P('tick', 0.5, 0, h % 4 ? 0.8 : 1); if (h === 0 || h === 3) this.note('bass', 33 + [0, 0, 3, 2][bar % 4], t, 0.5); if (h === 6 && bar % 2) this.note('pluck', 69 + [0, 3, 6, 7][bar % 4], t, 0.3); }
        else if (M === 'ride' || M === 'win') {
          const hot = d > 0.5 || M === 'win'; if (h % 2 === 0) P('kick', 0.8); this.note('bass', R + (h % 2 ? 12 : 0), t, h % 2 ? 0.5 : 0.28, H * 0.9); P('cym', h % 2 ? 0.34 : 0.12, 0); if (h % 4 === 2) P('drum', 0.45, 1); if (hot) P('cym', 0.14, 0, 1.2, H / 2); if (q === 0) P('cym', 0.4, 1);
          for (const [s, n, l] of SEQ) if (s === q) { if (cyc || hot) this.note('lead', n, t, hot ? 0.3 : 0.2, Math.max(0.13, l * H * 0.92)); else this.note('pluck', n, t, 0.32); }
          if (hot) this.note('pluck', R + 36 + [0, 7, 12, 7][b % 4], t, 0.12);
        }
        this.beat++; this.next += H;
      }
    }
  };
})();
