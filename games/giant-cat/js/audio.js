// 所有聲音都是程式算出來的：貓叫、呼嚕、鐵桶滾動、玻璃、紙箱、警報和配樂。沒有用任何錄音。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {});
  const SR = 44100, TAU = 6.28318530718, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const rn = (seed) => () => { seed = (seed * 48271) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  const make = (sec, f) => { const n = (SR * sec) | 0, b = new Float32Array(n); f(b, n); const k = Math.min(n, 500); for (let i = 0; i < k; i++) b[n - 1 - i] *= i / k; return b; };
  const norm = (b, p) => { let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); for (let i = 0; i < b.length; i++) b[i] *= p / (m || 1); return b; };
  const filt = (b, fc, hp) => { const x = Math.exp((-TAU * fc) / SR); let y = 0; for (let i = 0; i < b.length; i++) { y = b[i] * (1 - x) + y * x; b[i] = hp ? b[i] - y : y; } return b; };
  // 頭尾接起來才不會有「喀」一聲
  const loop = (b, k = 0.25) => { const c = (SR * k) | 0, n = b.length - c, o = b.slice(0, n); for (let i = 0; i < c; i++) { const u = i / c; o[i] = b[i] * Math.sqrt(u) + b[n + i] * Math.sqrt(1 - u); } return o; };
  const seg = (P, u) => { for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { const [a, x] = P[i - 1], [b, y] = P[i], t = (u - a) / (b - a || 1), s = t * t * (3 - 2 * t); return mix(x, y, s); } return P[P.length - 1][1]; };
  const modes = (o, f0, list, k = 1, at = 0) => { for (const [r, a, d] of list) { const w = (TAU * f0 * r) / SR; for (let j = at; j < o.length; j++) { const t = (j - at) / SR; if (t > d * 7) break; o[j] += k * a * Math.sin(w * (j - at)) * Math.exp(-t / d); } } };

  // 貓的喉嚨：一個粗糙的音源，過三個會移動的共鳴
  function meow(sec, F, F1, F2, rough, seed) {
    const N = rn(seed); return norm(make(sec, (o, n) => { let ph = 0; const z = [0, 0, 0, 0, 0, 0];
      const amp = [[0, 0], [0.09, 1], [0.55, 0.9], [0.8, 0.55], [1, 0]];
      for (let j = 0; j < n; j++) { const u = j / n, t = j / SR, f = seg(F, u) * (1 + 0.012 * Math.sin(TAU * 6.5 * t) + rough * 0.05 * N()); ph += f / SR; ph -= Math.floor(ph); const x = (ph < 0.4 ? 1 - ph * 2.6 : -0.04) * (1 - rough * 0.4 * (Math.sin(TAU * 38 * t) > 0 ? 1 : 0)) + N() * (0.05 + rough * 0.25);
        let y = 0; [[seg(F1, u), 7, 1], [seg(F2, u), 9, 0.75], [3400, 9, 0.28]].forEach(([fc, Q, g], i) => { const w = (TAU * fc) / SR, r = Math.exp(-w / (2 * Q)), v = 2 * r * Math.cos(w) * z[i * 2] - r * r * z[i * 2 + 1] + (1 - r) * x; z[i * 2 + 1] = z[i * 2]; z[i * 2] = v; y += v * g; }); o[j] = y * seg(amp, u); } }), 0.8);
  }
  const S = {
    meow: (i) => [() => meow(0.72, [[0, 480], [0.25, 690], [0.6, 640], [1, 400]], [[0, 420], [0.35, 980], [1, 520]], [[0, 2100], [0.4, 1650], [1, 950]], 0.1, 3), () => meow(0.95, [[0, 420], [0.3, 610], [0.7, 560], [1, 330]], [[0, 400], [0.4, 1050], [1, 480]], [[0, 2200], [0.35, 1700], [1, 900]], 0.16, 5), () => meow(0.36, [[0, 520], [0.5, 760], [1, 820]], [[0, 450], [1, 760]], [[0, 1700], [1, 2000]], 0.1, 7)][i](),
    yowl: () => meow(1.15, [[0, 640], [0.12, 1080], [0.5, 960], [1, 560]], [[0, 700], [0.3, 1250], [1, 700]], [[0, 2000], [0.4, 1900], [1, 1300]], 0.75, 11),
    hiss: () => { const N = rn(23); return norm(filt(make(0.7, (o, n) => { for (let j = 0; j < n; j++) { const u = j / n; o[j] = N() * Math.min(1, u * 14) * Math.pow(1 - u, 1.4); } }), 2600, true), 0.5); },
    purr: () => { const N = rn(9); return norm(loop(filt(filt(make(2.6, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR, br = 0.72 + 0.28 * Math.sin(TAU * t / 1.17), p = (t * 25.6) % 1; o[j] = br * (Math.exp(-p * 9) * (N() * 0.9 + 1.2 * Math.sin(TAU * 92 * t)) + 0.1 * N()); } }), 620), 1500)), 0.8); },
    // 鐵皮水塔：又大又空
    bong: (i) => { const N = rn(41 + i * 7), f = [96, 118, 142, 171][i]; return norm(make(1.5, (o, n) => { modes(o, f, [[1, 1, 0.42], [1.58, 0.7, 0.34], [2.31, 0.75, 0.26], [3.07, 0.5, 0.2], [4.24, 0.4, 0.14], [5.61, 0.3, 0.1], [7.9, 0.2, 0.06]]); for (let j = 0; j < 3000; j++) o[j] += N() * 0.7 * Math.exp(-j / 420); for (let j = 0; j < n; j++) { const t = j / SR; o[j] *= 1 + 0.25 * Math.sin(TAU * 11 * t) * Math.exp(-t * 3); } }), 0.85); },
    clang: (i) => { const N = rn(141 + i * 7), f = [410, 530, 640][i]; return norm(make(0.8, (o) => { modes(o, f, [[1, 1, 0.13], [1.72, 0.8, 0.1], [2.43, 0.6, 0.08], [3.9, 0.5, 0.05], [5.2, 0.35, 0.04]]); for (let j = 0; j < 2600; j++) o[j] += N() * 0.9 * Math.exp(-j / 300); }), 0.6); },
    water: (i) => { const N = rn(77 + i); return norm(make(0.95, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) { const t = j / SR; c[j] = N() * Math.min(1, t * 50) * Math.exp(-t / 0.2); } filt(c, 3000); filt(c, 500, true); for (let j = 0; j < n; j++) o[j] = c[j] * 2; for (let q = 0; q < 24; q++) { const at = ((0.05 + (N() + 1) * 0.33) * SR) | 0, f = 500 + (N() + 1) * 900; for (let j = 0; j < 2400 && at + j < n; j++) o[at + j] += 0.25 * Math.sin((TAU * f * (1 + j / 5000) * j) / SR) * Math.exp(-j / 500); } }), 0.6); },
    glass: (i) => { const N = rn(191 + i * 5); return norm(make(0.9, (o, n) => { for (let j = 0; j < 1800; j++) o[j] += N() * Math.exp(-j / 260); for (let q = 0; q < 26; q++) { const at = (Math.pow((N() + 1) / 2, 1.8) * 0.55 * SR) | 0, f = 2300 + (N() + 1) * 2400; for (let j = 0; j < 5000 && at + j < n; j++) o[at + j] += 0.3 * Math.sin((TAU * f * j) / SR) * Math.exp(-j / 900); } }), 0.42); },
    wood: (i) => { const N = rn(301 + i * 11); return norm(make(0.75, (o, n) => { for (let q = 0; q < 9; q++) { const at = q ? ((N() + 1) * 0.16 * SR) | 0 : 0, k = q ? 0.3 + 0.4 * Math.abs(N()) : 1, f = 170 + (N() + 1) * 260; for (let j = 0; j < 7000 && at + j < n; j++) o[at + j] += k * (Math.sin((TAU * f * j) / SR) * Math.exp(-j / 700) + 0.6 * Math.sin((TAU * f * 2.6 * j) / SR) * Math.exp(-j / 330) + N() * 0.8 * Math.exp(-j / 180)); } }), 0.75); },
    brick: (i) => { const N = rn(501 + i * 11); return norm(make(1.6, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) c[j] = N() * Math.exp(-j / SR / 0.42); filt(c, 420); for (let j = 0; j < n; j++) o[j] = c[j] * 5; for (let q = 0; q < 30; q++) { const at = (Math.pow((N() + 1) / 2, 1.2) * 1.1 * SR) | 0, f = 120 + (N() + 1) * 200; for (let j = 0; j < 3000 && at + j < n; j++) o[at + j] += 0.5 * (Math.sin((TAU * f * j) / SR) * Math.exp(-j / 420) + N() * 0.6 * Math.exp(-j / 120)); } }), 0.85); },
    thud: (i) => { const N = rn(5 + i); return norm(make(0.75, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) c[j] = N() * Math.exp(-j / SR / 0.05); filt(c, 260); for (let j = 0; j < n; j++) { const t = j / SR; o[j] = c[j] * 3 + 1.2 * Math.sin(TAU * (46 + i * 5 + 58 * Math.exp(-t * 22)) * t) * Math.exp(-t / 0.13) + 0.2 * Math.sin(TAU * (150 + i * 20) * t) * Math.exp(-t / 0.05); } }), 0.95); },
    rattle: () => { const N = rn(61); return norm(filt(make(0.4, (o, n) => { for (let q = 0; q < 10; q++) { const at = ((q * 0.032 + Math.abs(N()) * 0.01) * SR) | 0, f = 1300 + (N() + 1) * 900; for (let j = 0; j < 900 && at + j < n; j++) o[at + j] += Math.sin((TAU * f * j) / SR) * Math.exp(-j / 150) * (1 - q / 12); } }), 700, true), 0.35); },
    whoosh: (i) => { const N = rn(81 + i); return norm(make(0.34, (o, n) => { let y = 0, y2 = 0; for (let j = 0; j < n; j++) { const u = j / n, fc = 500 + 2600 * Math.sin(Math.PI * u), x = Math.exp((-TAU * fc) / SR); y = N() * (1 - x) + y * x; y2 = y * 0.05 + y2 * 0.95; o[j] = (y - y2) * Math.sin(Math.PI * Math.pow(u, 0.7)); } }), 0.5); },
    siren: () => norm(filt(make(1.5, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const t = j / SR, f = t % 0.5 < 0.25 ? 880 : 660; p += f / SR; o[j] = (Math.sin(TAU * p) + 0.35 * Math.sin(TAU * p * 3) + 0.2 * Math.sin(TAU * p * 5)) * Math.min(1, t * 40) * Math.min(1, (1.5 - t) * 3); } }), 3200), 0.4),
    zap: () => norm(make(0.35, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const t = j / SR; p += (2600 - 1900 * Math.min(1, t * 9)) / SR; o[j] = (Math.sin(TAU * p) + 0.4 * Math.sin(TAU * p * 2.01)) * Math.exp(-t / 0.09); } }), 0.4),
    hum: () => norm(loop(make(2.2, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR, v = 1 + 0.006 * Math.sin(TAU * 5 * t); o[j] = (Math.sin(TAU * 740 * v * t) + 0.6 * Math.sin(TAU * 1112 * t) + 0.35 * Math.sin(TAU * 1480 * v * t + Math.sin(TAU * 7 * t))) * (0.7 + 0.3 * Math.sin(TAU * 9 * t)); } })), 0.4),
    crash: () => { const N = rn(71); return norm(make(1.0, (o, n) => { modes(o, 320, [[1, 0.8, 0.1], [2.7, 0.7, 0.07], [4.1, 0.6, 0.06]]); for (let j = 0; j < n; j++) { const t = j / SR; o[j] += N() * 1.1 * Math.exp(-t / 0.06) + 0.4 * Math.sign(Math.sin(TAU * (900 - 700 * t) * t)) * Math.exp(-t / 0.25) * (Math.sin(TAU * 23 * t) > 0 ? 1 : 0); } }), 0.6); },
    boing: () => norm(make(0.75, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const t = j / SR, f = 190 + 260 * t + 90 * Math.sin(TAU * 13 * t) * Math.exp(-t * 3); p += f / SR; o[j] = (Math.sin(TAU * p) + 0.4 * Math.sin(TAU * p * 2) + 0.25 * Math.sin(TAU * p * 3)) * Math.exp(-t / 0.22); } }), 0.7),
    scratch: (i) => { const N = rn(91 + i * 3); return norm(filt(make(0.26, (o, n) => { for (let j = 0; j < n; j++) { const u = j / n, t = j / SR; o[j] = N() * (0.4 + 0.6 * Math.abs(Math.sin(TAU * (44 + i * 9) * t))) * Math.sin(Math.PI * Math.pow(u, 0.6)); } }), 900, true), 0.6); },
    box: () => { const N = rn(97); return norm(make(0.6, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) c[j] = N() * Math.exp(-j / SR / 0.05); filt(c, 700); for (let j = 0; j < n; j++) { const t = j / SR; o[j] = c[j] * 4 + Math.sin(TAU * (105 + 40 * Math.exp(-t * 20)) * t) * Math.exp(-t / 0.09) + 0.5 * Math.sin(TAU * 231 * t) * Math.exp(-t / 0.05); } }), 0.9); },
    spray: () => { const N = rn(99); return norm(loop(filt(filt(make(1.8, (o, n) => { for (let j = 0; j < n; j++) o[j] = N() * (0.8 + 0.2 * Math.sin(TAU * 17 * j / SR)); }), 5200), 900, true)), 0.6); },
    street: () => { const N = rn(133); return norm(loop(make(6.2, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) c[j] = N() * (0.7 + 0.3 * Math.sin(TAU * j / SR / 3.1)); filt(filt(c, 420), 900); for (let j = 0; j < n; j++) o[j] = c[j] * 2; for (let q = 0; q < 6; q++) { const at = ((0.4 + q * 0.86) * SR) | 0, f = [392, 330, 440, 349, 392, 294][q]; for (let j = 0; j < 9000 && at + j < n; j++) o[at + j] += 0.05 * Math.sign(Math.sin((TAU * f * j) / SR)) * Math.min(1, j / 400) * Math.min(1, (9000 - j) / 900); } })), 0.5); },
    // 里長廣播：叮咚叮咚，再加一段聽不清楚的講話聲
    chime: () => norm(make(1.5, (o) => { [[784, 0], [988, 0.2], [1175, 0.4], [1568, 0.62]].forEach(([f, d]) => modes(o, f, [[1, 1, 0.24], [2.0, 0.3, 0.16], [3.01, 0.18, 0.1]], 1, (d * SR) | 0)); filt(o, 2400); }), 0.4),
    blah: (i) => { const N = rn(233 + i * 19); return norm(make(1.7, (o, n) => { let ph = 0; const z = [0, 0, 0, 0]; let f = 150, F1 = 500, F2 = 1500, a = 0, ta = 1, nx = 0, tf = 150, T1 = 500, T2 = 1500; for (let j = 0; j < n; j++) { if (j >= nx) { nx = j + SR * (0.09 + 0.07 * (N() + 1)); tf = 120 + (N() + 1) * 55; T1 = 350 + (N() + 1) * 230; T2 = 1000 + (N() + 1) * 600; ta = N() > -0.72 ? 1 : 0; } f += (tf - f) * 0.0012; F1 += (T1 - F1) * 0.0016; F2 += (T2 - F2) * 0.0016; a += ((ta * (nx - j < 900 ? 0.15 : 1)) - a) * 0.004; ph += f / SR; ph -= Math.floor(ph); const x = ph < 0.3 ? 1 - ph * 3 : -0.05; let y = 0; [[F1, 6, 1], [F2, 9, 0.8]].forEach(([fc, Q, g], q) => { const w = (TAU * fc) / SR, r = Math.exp(-w / (2 * Q)), v = 2 * r * Math.cos(w) * z[q * 2] - r * r * z[q * 2 + 1] + (1 - r) * x; z[q * 2 + 1] = z[q * 2]; z[q * 2] = v; y += v * g; }); o[j] = clamp(y * a * 9, -0.6, 0.6); } filt(o, 380, true); filt(o, 2600); }), 0.35); },
    // 四種打法各有自己的聲音：掌落下來、踩到底、抓起來、丟出去、尾巴掃過去
    fall: () => norm(make(0.3, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const u = j / n; p += (1500 - 1050 * u) / SR; o[j] = (Math.sin(TAU * p) + 0.25 * Math.sin(TAU * p * 2)) * Math.sin(Math.PI * Math.pow(u, 0.5)) * 0.8; } }), 0.32),
    slam: () => { const N = rn(613); return norm(make(1.3, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) c[j] = N() * Math.exp(-j / SR / 0.16); filt(c, 380); for (let j = 0; j < n; j++) { const t = j / SR; o[j] = c[j] * 4 + 1.7 * Math.sin(TAU * (34 + 80 * Math.exp(-t * 16)) * t) * Math.exp(-t / 0.3) + N() * 0.8 * Math.exp(-t / 0.012); } for (let q = 0; q < 16; q++) { const at = ((0.12 + Math.pow((N() + 1) / 2, 1.3) * 0.8) * SR) | 0, f = 240 + (N() + 1) * 420; for (let j = 0; j < 1800 && at + j < n; j++) o[at + j] += 0.22 * Math.sin((TAU * f * j) / SR) * Math.exp(-j / 380); } }), 0.98); },
    grab: () => { const N = rn(617); return norm(make(0.42, (o, n) => { modes(o, 150, [[1, 1, 0.07], [2.31, 0.6, 0.05], [3.9, 0.4, 0.03]]); let p = 0; for (let j = 0; j < n; j++) { const t = j / SR, u = j / n; p += (120 + 330 * u) / SR; o[j] += 0.45 * Math.sin(TAU * p) * Math.sin(Math.PI * u) + N() * 0.5 * Math.exp(-t / 0.02); } }), 0.6); },
    heave: () => { const N = rn(619); return norm(make(0.75, (o, n) => { let y = 0, y2 = 0, p = 0; for (let j = 0; j < n; j++) { const u = j / n, fc = 260 + 1500 * Math.sin(Math.PI * Math.pow(u, 0.7)), x = Math.exp((-TAU * fc) / SR); y = N() * (1 - x) + y * x; y2 = y * 0.03 + y2 * 0.97; p += (240 + 380 * Math.sin(Math.PI * u)) / SR; o[j] = ((y - y2) * 3 + 0.16 * Math.sin(TAU * p)) * Math.sin(Math.PI * Math.pow(u, 0.6)); } }), 0.6); },
    swish: () => { const N = rn(631); return norm(make(0.8, (o, n) => { let y = 0, y2 = 0; for (let j = 0; j < n; j++) { const u = j / n, g = Math.exp(-Math.pow((u - 0.42) / 0.2, 2)), fc = 180 + 1700 * g, x = Math.exp((-TAU * fc) / SR); y = N() * (1 - x) + y * x; y2 = y * 0.02 + y2 * 0.98; o[j] = (y - y2) * g * (0.75 + 0.25 * Math.sin(TAU * 21 * j / SR)); } }), 0.72); },
    click: () => norm(make(0.09, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * 620 * t) * Math.exp(-t / 0.016) + 0.5 * Math.sin(TAU * 930 * t) * Math.exp(-t / 0.01); } }), 0.5),
    ding: () => norm(make(1.1, (o) => modes(o, 1318, [[1, 1, 0.22], [2.76, 0.35, 0.12], [5.4, 0.15, 0.05]])), 0.4),
    rope: () => norm(make(0.9, (o, n) => { const N = rn(17); for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * (70 + 330 * Math.exp(-t * 9)) * t) * Math.exp(-t / 0.2) + N() * 0.7 * Math.exp(-t / 0.02); } }), 0.8),
    // 樂器
    pizz: (i) => { const f = 440 * Math.pow(2, ([45, 57, 69][i] - 69) / 12), P = SR / f, N = rn(7 + i); return norm(make(0.8, (o, n) => { const L = Math.round(P); for (let j = 0; j < n; j++) o[j] = j < L ? N() * 0.7 + Math.sin((TAU * j) / L) : (o[j - L] * 0.5 + o[j - L + 1] * 0.5) * 0.985; }), 0.8); },
    mar: (i) => norm(make(0.9, (o, n) => { const f = 440 * Math.pow(2, ([60, 72, 84][i] - 69) / 12); modes(o, f, [[1, 1, 0.2 - i * 0.03], [3.98, 0.35, 0.05], [9.6, 0.1, 0.02]]); for (let j = 0; j < 200; j++) o[j] *= j / 200; }), 0.7),
    reed: (i) => { const f = 440 * Math.pow(2, ([64, 76][i] - 69) / 12); return norm(make(1.4, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const t = j / SR; p += (f * (1 - 0.03 * Math.exp(-t * 26) + 0.006 * Math.min(1, t * 3) * Math.sin(TAU * 5.4 * t))) / SR; const a = TAU * p; o[j] = (Math.sin(a) + 0.42 * Math.sin(3 * a) + 0.22 * Math.sin(5 * a) + 0.1 * Math.sin(7 * a) + 0.06 * Math.sin(2 * a)) * Math.min(1, t * 38); } }), 0.5); },
    tick: (i) => { const N = rn(55 + i); return norm(i === 2 ? make(0.12, (o) => modes(o, 1050, [[1, 1, 0.012], [1.5, 0.6, 0.009]])) : filt(make(i ? 0.22 : 0.06, (o, n) => { for (let j = 0; j < n; j++) o[j] = N() * Math.exp(-j / SR / (i ? 0.055 : 0.014)); }), 5200, true), 0.4); },
    kick: () => norm(make(0.32, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * (52 + 70 * Math.exp(-t * 30)) * t) * Math.exp(-t / 0.09); } }), 0.9),
    snare: () => { const N = rn(45); return norm(make(0.2, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = N() * Math.exp(-t / 0.045) + 0.6 * Math.sin(TAU * 205 * t) * Math.exp(-t / 0.035); } filt(o, 500, true); }), 0.5); },
  };
  G.SYN = S;

  // 自己寫的旋律：偷偷摸摸的貓步。[第幾個半拍, 音高, 幾個半拍]
  const BAR = ['A4..C5..E5D#5E5.', 'F5..D5..A4..-.-.', 'G#4..B4..D5C#5D5.', 'C5..A4..E4..-.-.', 'A4C5F5..E5..C5..', 'G4C5E5..D5..C5..', 'B4D5G#5..F5E5D5B4', 'C5B4A4..A5..-.-.'];
  const NM = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, B: 11 }, SEQ = [];
  BAR.forEach((b, i) => { let p = 0; const tk = b.match(/[A-G]#?\d|\.|-/g); let last = null; for (const k of tk) { if (/[A-G]/.test(k)) { last = [i * 8 + p, NM[k.slice(0, -1)] + (+k.slice(-1) + 1) * 12, 1]; SEQ.push(last); p++; } else if (k === '-') { last = null; p += 0; } else if (last && p % 1 === 0) { if (tk) last[2] += 0.5; p += 0.5; } else p += 0.5; } });
  const CH = [[45, 60, 64], [50, 62, 65], [40, 62, 68], [45, 60, 64], [41, 60, 65], [48, 60, 64], [40, 62, 68], [45, 60, 64]];
  G.SEQ = SEQ;

  G.Audio = class {
    constructor() { this.b = {}; this.pcm = {}; this.on = true; this.beat = 0; this.next = 0; this.last = {}; this.cd = {}; }
    *bake() {
      const J = [], a = (k, n) => { this.pcm[k] = []; for (let i = 0; i < n; i++) J.push(() => (this.pcm[k][i] = S[k](i))); };
      a('click', 1); a('fall', 1); a('slam', 1); a('grab', 1); a('heave', 1); a('swish', 1); a('meow', 3); a('mar', 3); a('pizz', 3); a('tick', 3); a('kick', 1); a('purr', 1); a('street', 1); a('hum', 1); a('spray', 1); a('yowl', 1); a('hiss', 1); a('bong', 4); a('clang', 3); a('water', 2); a('glass', 2); a('wood', 3); a('brick', 2); a('thud', 3); a('rattle', 1); a('whoosh', 3); a('siren', 1); a('zap', 1); a('crash', 1); a('boing', 1); a('scratch', 3); a('box', 1); a('chime', 1); a('blah', 3); a('ding', 1); a('rope', 1); a('reed', 2); a('snare', 1);
      let i = 0; for (const j of J) { j(); yield ++i / J.length; }
    }
    // 要在手指按下去的那一刻呼叫
    unlock() {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      try {
        if (!this.c) {
          const c = (this.c = new (globalThis.AudioContext || globalThis.webkitAudioContext)()); const g = (v, to) => { const x = c.createGain(); x.gain.value = v; x.connect(to); return x; };
          const cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = 0.004; cp.release.value = 0.16; cp.connect(c.destination); this.master = g(this.on ? 0.9 : 0, cp); this.fx = g(0.85, this.master); this.mlp = c.createBiquadFilter(); this.mlp.type = 'lowpass'; this.mlp.frequency.value = 12000; this.mlp.connect(this.master); this.mus = g(0.5, this.mlp);
          this.loops = {}; for (const k of ['purr', 'street', 'hum', 'spray']) this.loops[k] = { n: g(0, this.fx) };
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
    set(k, v, r) { const L = this.loops[k], t = this.c.currentTime; L.n.gain.setTargetAtTime(v, t, 0.08); if (r && L.s) L.s.playbackRate.setTargetAtTime(r, t, 0.1); }
    // m：{music, drive 0~1, purr, hum 0~1, spray, muffle}
    update(m) {
      if (!this.c || this.c.state !== 'running') return; this.set('purr', m.purr * 0.6, 1); this.set('street', 0.16); this.set('hum', m.hum ? 0.05 + m.hum * 0.22 : 0, 0.8 + m.hum * 0.7); this.set('spray', m.spray ? 0.4 : 0); this.mlp.frequency.setTargetAtTime(m.muffle ? 480 : 12000 - 9000 * clamp(m.hum - 0.3, 0, 0.6), this.c.currentTime, 0.12); this.score(m);
    }
    note(k, midi, at, v, len) { const base = { pizz: [45, 57, 69], mar: [60, 72, 84], reed: [64, 76] }[k], B = this.b[k]; if (!B) return; let i = 0; for (let j = 1; j < base.length; j++) if (Math.abs(base[j] - midi) < Math.abs(base[i] - midi)) i = j; if (!B[i]) return; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = B[i]; s.playbackRate.value = Math.pow(2, (midi - base[i]) / 12); g.gain.setValueAtTime(v, at); if (len) { g.gain.setValueAtTime(v, at + len * 0.75); g.gain.linearRampToValueAtTime(0, at + len); } s.connect(g); g.connect(this.mus); s.start(at); if (len) s.stop(at + len + 0.02); }
    score(m) {
      const now = this.c.currentTime, M = m.music; if (this.next < now - 0.3) this.next = now + 0.06; if (M !== this.mm) { this.mm = M; if (M === 'title' || M === 'win') this.beat = 0; else if (this.beat % 8) this.beat += 8 - (this.beat % 8); }
      const T = M === 'title' ? 0.29 : M === 'win' ? 0.2 : M === 'final' ? 0.178 : 0.222 - m.drive * 0.022, sw = M === 'title' ? 0.16 : 0.12; // 半拍長度，和一點搖擺
      while (this.next < now + 0.14) {
        const b = this.beat, q = b % 64, h = q % 8, bar = q >> 3, t = this.next + (h % 2 ? T * sw : 0), C = CH[bar], P = (k, v, i = -1, r = 1) => this.play(k, v, { at: t, to: this.mus, i, rate: r }), d = m.drive, cyc = Math.floor(b / 64) % 3;
        if (M !== 'none') {
          const ti = M === 'title', F = M === 'final', W = M === 'win';
          if (h === 0) this.note('pizz', C[0], t, 0.9); if (h === 4) this.note('pizz', C[0] + (bar % 2 ? -5 : 7), t, 0.75); if (h % 4 === 2 || (d > 0.5 && !ti && h % 4 === 3)) { this.note('pizz', C[1], t, 0.34); this.note('pizz', C[2], t, 0.34); }
          if (!ti || cyc !== 2) for (const [s, n, l] of SEQ) if (s === q) { this.note('mar', n + (W ? 12 : 0), t, 0.7); if ((d > 0.45 && cyc !== 1) || F || W) this.note('reed', n + (F ? 12 : 0), t, 0.24, Math.max(0.16, l * T)); }
          if (ti) { if (h === 2 || h === 6) P('tick', 0.3, 2); } else { if (h === 2 || h === 6) P('tick', 0.5, 2); P('tick', h % 2 ? 0.18 : 0.32, 0); if (h === 0 || h === 5 || (F && h === 3)) P('kick', 0.75); if ((d > 0.3 || F || W) && (h === 2 || h === 6)) P('snare', 0.45); if (F && h % 2) P('tick', 0.4, 1); if (h === 7 && bar === 7) { P('snare', 0.5); this.play('snare', 0.4, { at: t + T / 2, to: this.mus }); } }
        }
        this.beat++; this.next += T;
      }
    }
  };
})();
