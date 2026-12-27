// 所有聲音都是程式算出來的：火焰、風、雨、火車、撈網、夜鷺和配樂。沒有用任何錄音。
(function () {
  const G = (globalThis.G = globalThis.G || {});
  const SR = 44100, TAU = 6.28318530718, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const rn = (seed) => () => { seed = (seed * 48271) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  const make = (sec, f) => { const n = (SR * sec) | 0, b = new Float32Array(n); f(b, n); const k = Math.min(n, 600); for (let i = 0; i < k; i++) b[n - 1 - i] *= i / k; return b; };
  const norm = (b, p) => { let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); for (let i = 0; i < b.length; i++) b[i] *= p / (m || 1); return b; };
  const filt = (b, fc, hp) => { const x = Math.exp((-TAU * fc) / SR); let y = 0; for (let i = 0; i < b.length; i++) { y = b[i] * (1 - x) + y * x; b[i] = hp ? b[i] - y : y; } return b; };
  const loop = (b, k = 0.25) => { const c = (SR * k) | 0, n = b.length - c, o = b.slice(0, n); for (let i = 0; i < c; i++) { const u = i / c; o[i] = b[i] * Math.sqrt(u) + b[n + i] * Math.sqrt(1 - u); } return o; };
  const modes = (o, f0, list, k = 1, at = 0) => { for (const [r, a, d] of list) { const w = (TAU * f0 * r) / SR; for (let j = at; j < o.length; j++) { const t = (j - at) / SR; if (t > d * 7) break; o[j] += k * a * Math.sin(w * (j - at)) * Math.exp(-t / d); } } };
  // 會移動的帶通雜訊：風聲、揮網、點火都靠它
  const sweep = (sec, F, A, seed, Q = 0.94) => { const N = rn(seed); return make(sec, (o, n) => { let y = 0, y2 = 0; for (let j = 0; j < n; j++) { const u = j / n, x = Math.exp((-TAU * F(u)) / SR); y = N() * (1 - x) + y * x; y2 = y * (1 - Q) + y2 * Q; o[j] = (y - y2) * A(u); } }); };
  // 講話聲：聽不出在說什麼。f0 高的是天燈，扁扁的是里長的大聲公
  const talk = (f0, seed, horn) => { const N = rn(seed); return make(1.3, (o, n) => { let ph = 0; const z = [0, 0, 0, 0]; let f = f0, F1 = 500, F2 = 1500, a = 0, ta = 1, nx = 0, tf = f0, T1 = 500, T2 = 1500; for (let j = 0; j < n; j++) { if (j >= nx) { nx = j + SR * (0.09 + 0.06 * (N() + 1)); tf = f0 * (1 + 0.28 * N()); T1 = 380 + (N() + 1) * 260; T2 = 1100 + (N() + 1) * 700; ta = N() > -0.72 ? 1 : 0; } f += (tf - f) * 0.0014; F1 += (T1 - F1) * 0.0018; F2 += (T2 - F2) * 0.0018; a += ((ta * (nx - j < 900 ? 0.15 : 1)) - a) * 0.004; ph += f / SR; ph -= Math.floor(ph); const x = ph < 0.3 ? 1 - ph * 3 : -0.05; let y = 0; [[F1, 6, 1], [F2, 9, 0.8]].forEach(([fc, Q, g], q) => { const w = (TAU * fc) / SR, r = Math.exp(-w / (2 * Q)), v = 2 * r * Math.cos(w) * z[q * 2] - r * r * z[q * 2 + 1] + (1 - r) * x; z[q * 2 + 1] = z[q * 2]; z[q * 2] = v; y += v * g; }); o[j] = horn ? Math.tanh(y * a * 26) : Math.tanh(y * a * 3.2); } if (horn) { filt(o, 620, true); filt(o, 3000); } else filt(o, 3200); }); };
  const S = {
    click: () => norm(make(0.09, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * 540 * t) * Math.exp(-t / 0.018) + 0.5 * Math.sin(TAU * 1130 * t) * Math.exp(-t / 0.008); } }), 0.5),
    // 點火「呼」一聲
    ignite: (i) => norm(sweep(0.42, (u) => 260 + 1500 * Math.sin(Math.PI * Math.pow(u, 0.55)), (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.5)), 1.4), 11 + i), 0.5),
    // 螢火蟲：玻璃珠一樣的小聲
    bug: () => norm(make(0.4, (o) => modes(o, hz(79), [[1, 1, 0.09], [2.01, 0.5, 0.05], [3.9, 0.22, 0.03]])), 0.32),
    bell: () => norm(make(1.7, (o) => modes(o, hz(74), [[1, 1, 0.42], [2, 0.5, 0.3], [2.76, 0.4, 0.2], [5.4, 0.2, 0.08], [8.2, 0.08, 0.04]])), 0.5),
    paper: (i) => { const N = rn(41 + i); return norm(filt(make(0.34, (o, n) => { let e = 0; for (let j = 0; j < n; j++) { const u = j / n; if (N() > 0.985) e = 0.6 + 0.4 * N(); e *= 0.992; o[j] = N() * (0.12 + e) * Math.sin(Math.PI * Math.pow(u, 0.6)); } }), 1500, true), 0.5); },
    rip: () => { const N = rn(17); return norm(filt(make(0.5, (o, n) => { let e = 0; for (let j = 0; j < n; j++) { const u = j / n; if (N() > 0.95 - u * 0.06) e = 1; e *= 0.985; o[j] = N() * e * (1 - u); } }), 900, true), 0.7); },
    thud: (i) => { const N = rn(5 + i); return norm(make(0.55, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) c[j] = N() * Math.exp(-j / SR / 0.045); filt(c, 320); for (let j = 0; j < n; j++) { const t = j / SR; o[j] = c[j] * 3 + 1.1 * Math.sin(TAU * (52 + i * 9 + 60 * Math.exp(-t * 22)) * t) * Math.exp(-t / 0.12); } }), 0.95); },
    swing: (i) => norm(sweep(0.4, (u) => 420 + 2900 * Math.sin(Math.PI * u), (u) => Math.sin(Math.PI * Math.pow(u, 0.7)), 81 + i), 0.7),
    // 夜鷺叫一聲：「呱」
    squawk: (i) => { const N = rn(29 + i); return norm(make(0.42, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const u = j / n; p += (430 - 150 * u + 40 * N()) / SR; const a = TAU * p; o[j] = Math.tanh(2.6 * (Math.sin(a) + 0.7 * Math.sin(2.02 * a) + 0.5 * Math.sin(3.1 * a) + 0.35 * N())) * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.45)), 0.8); } filt(o, 2600); filt(o, 380, true); }), 0.6); },
    // 汽笛
    whistle: () => { const N = rn(61); return norm(make(1.9, (o, n) => { const y = filt(make(1.9, (q, m) => { for (let j = 0; j < m; j++) q[j] = N(); }), 2400); for (let j = 0; j < n; j++) { const t = j / SR, e = Math.min(1, t * 9) * Math.min(1, (1.9 - t) * 3) * (t > 0.42 && t < 0.52 ? 0.1 : 1), b = 1 - 0.05 * Math.exp(-t * 7); let v = 0; for (const [m, a] of [[69, 1], [73, 0.8], [76, 0.7]]) v += a * Math.sin(TAU * hz(m) * b * t + 0.7 * Math.sin(TAU * 5.4 * t)); o[j] = e * (v * 0.6 + y[j] * 0.7); } }), 0.5); },
    thunder: () => { const N = rn(303); return norm(make(2.8, (o, n) => { let k = 0; for (let j = 0; j < n; j++) { const t = j / SR; k += (N() - k) * 0.0006; o[j] = N() * (0.5 + k * 9) * Math.min(1, t * 4) * Math.exp(-t / 0.85); } filt(o, 150); filt(o, 260); }), 0.75); },
    zap: () => { const N = rn(307); return norm(make(0.5, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = (Math.sin(TAU * 118 * t) > 0.2 ? 1 : -0.3) * N() * Math.exp(-t / 0.12) + 0.5 * Math.sign(Math.sin(TAU * 59 * t)) * Math.exp(-t / 0.2); } filt(o, 5200); }), 0.6); },
    stamp: () => { const N = rn(9); return norm(make(0.5, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = N() * 0.8 * Math.exp(-t / 0.007) + Math.sin(TAU * (88 + 90 * Math.exp(-t * 40)) * t) * Math.exp(-t / 0.07); } modes(o, 410, [[1, 0.5, 0.03], [2.7, 0.3, 0.02]]); }), 0.95); },
    crash: () => { const N = rn(71); return norm(make(1, (o, n) => { for (let q = 0; q < 14; q++) modes(o, 240 + (N() + 1) * 700, [[1, 0.5, 0.06], [2.6, 0.3, 0.04]], 1, ((N() + 1) * 0.25 * SR) | 0); for (let j = 0; j < n; j++) o[j] += N() * Math.exp(-j / SR / 0.05); }), 0.7); },
    cheer: () => { const N = rn(407); return norm(make(2.2, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) { const t = j / SR; c[j] = N() * Math.min(1, t * 3) * Math.exp(-t / 1); } filt(c, 1500); filt(c, 480, true); for (let j = 0; j < n; j++) { const t = j / SR; let v = 0; for (let k = 0; k < 6; k++) v += Math.sin(TAU * (260 + k * 57) * (1 + 0.03 * Math.sin(t * (4 + k)) + 0.1 * Math.min(1, t * 2)) * t); o[j] = c[j] + v * 0.012 * Math.min(1, t * 3) * Math.exp(-t / 0.9); } }), 0.5); },
    blah: (i) => norm(talk(330, 233 + i * 19), 0.42), horn: (i) => norm(talk(165, 533 + i * 23, true), 0.42),
    plane: () => { const N = rn(211); return norm(filt(make(3.4, (o, n) => { for (let j = 0; j < n; j++) { const u = j / n; o[j] = N() * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 2); } }), 300), 0.8); },
    // 一直響的
    burner: () => { const N = rn(55); return norm(loop(filt(make(2.6, (o, n) => { let k = 0; for (let j = 0; j < n; j++) { k += (N() - k) * 0.004; o[j] = N() * (0.75 + k * 6); } }), 520)), 0.55); },
    wind: () => { const N = rn(99); return norm(loop(make(4.4, (o, n) => { let y = 0, z = 0; for (let j = 0; j < n; j++) { const t = j / SR, fc = 520 + 260 * Math.sin(TAU * t / 2.05) + 130 * Math.sin(TAU * t / 0.82), w = (TAU * fc) / SR, r = Math.exp(-w / 7), v = 2 * r * Math.cos(w) * y - r * r * z + (1 - r) * N(); z = y; y = v; o[j] = v; } })), 0.5); },
    rain: () => { const N = rn(97); return norm(loop(filt(filt(make(3, (o, n) => { for (let j = 0; j < n; j++) o[j] = N() * (N() > 0.97 ? 1.6 : 0.5); }), 6200), 900, true)), 0.4); },
    train: () => { const N = rn(191); return norm(loop(make(2.05, (o, n) => { const p = (SR * 0.225) | 0; for (let j = 0; j < n; j++) { const q = (j % p) / p, b = Math.floor(j / p) % 4; o[j] = N() * Math.pow(1 - q, 3) * Math.min(1, q * 30) * (b ? 0.6 : 1); } filt(o, 1300); }), 0.04), 0.6); },
    drone: () => norm(loop(make(1.6, (o, n) => { let p = 0, q = 0; for (let j = 0; j < n; j++) { const t = j / SR; p += (186 + 5 * Math.sin(TAU * 3.1 * t)) / SR; q += (193 + 4 * Math.sin(TAU * 2.3 * t)) / SR; o[j] = ((p % 1) - 0.5) + ((q % 1) - 0.5) + 0.4 * (((p * 2.01) % 1) - 0.5); } filt(o, 1500); })), 0.4),
    // 樂器：撥弦、竹笛、低音、手鼓、木魚、鈴、弦樂墊底
    pluck: (i) => { const f = hz([57, 69, 81][i]), N = rn(7 + i), L = Math.round(SR / f - 0.48); return norm(make(1.3, (o, n) => { for (let j = 0; j < n; j++) o[j] = j < L ? N() * 0.55 + Math.sin((TAU * j) / L) : (o[j - L] * 0.52 + o[j - L + 1] * 0.48) * 0.9955; }), 0.65); },
    flute: (i) => { const f = hz([67, 79][i]), N = rn(133 + i); return norm(make(1.9, (o, n) => { let p = 0, y = 0; for (let j = 0; j < n; j++) { const t = j / SR, vib = 0.008 * Math.min(1, t * 2.4) * Math.sin(TAU * 5.1 * t); p += (f * (1 - 0.035 * Math.exp(-t * 26) + vib)) / SR; const a = TAU * p; y += (N() - y) * 0.22; o[j] = (Math.sin(a) + 0.28 * Math.sin(2 * a) + 0.13 * Math.sin(3 * a) + y * (0.1 + 0.5 * Math.exp(-t * 30))) * Math.min(1, t * 24) * (1 - 0.12 * Math.sin(TAU * 5.1 * t)); } }), 0.42); },
    bass: (i) => { const f = hz([31, 43][i]); return norm(filt(make(0.75, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR, a = TAU * f * t; let y = 0; for (let k = 1; k < 8; k++) y += Math.sin(k * a) / k * Math.exp(-t * k * 1.8); o[j] = y * Math.exp(-t / 0.34) * Math.min(1, t * 200); } }), 1100), 0.85); },
    drum: (i) => { const N = rn(45 + i); return norm(make(0.42, (o, n) => { const f = [68, 132][i]; for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * f * (1 + 0.6 * Math.exp(-t * 38)) * t) * Math.exp(-t / [0.13, 0.08][i]) + N() * 0.3 * Math.exp(-t / 0.007); } }), 0.85); },
    wood: (i) => norm(make(0.16, (o) => modes(o, [620, 830][i], [[1, 1, 0.022], [2.4, 0.4, 0.012]])), 0.55),
    shake: () => { const N = rn(63); return norm(filt(make(0.09, (o, n) => { for (let j = 0; j < n; j++) { const u = j / n; o[j] = N() * Math.sin(Math.PI * Math.pow(u, 0.5)); } }), 4600, true), 0.35); },
    pad: (i) => { const R = [[43, 50, 55, 59], [40, 47, 55, 59], [36, 48, 55, 60], [38, 50, 54, 57]][i]; return norm(filt(make(4.2, (o, n) => { for (const m of R) for (const d of [-0.07, 0.07]) { const f = hz(m + 12 + d); let p = 0; for (let j = 0; j < n; j++) { p += f / SR; p -= Math.floor(p); const t = j / SR; o[j] += (p - 0.5) * Math.min(1, t * 0.9) * Math.min(1, (4.2 - t) * 0.9); } } }), 900), 0.5); },
  };
  G.SYN = S; const LOOPS = ['burner', 'wind', 'rain', 'train', 'drone'];

  // 自己寫的旋律（G 宮五聲）。每小節八個半拍，- 是拉長，. 是休息
  const NM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, SEQ = [];
  ['D5 - - E5 G5 - E5 D5', 'B4 - D5 - - - . .', 'E5 - - D5 B4 - A4 B4', 'D5 - - - - - . .', 'G5 - - A5 G5 - E5 G5', 'D5 - B4 - A4 - B4 D5', 'E5 - D5 B4 A4 - G4 A4', 'G4 - - - - - . .',
    'B5 - - A5 G5 - A5 -', 'E5 - G5 - - - D5 E5', 'G5 - - E5 D5 - B4 D5', 'A4 - - - - - B4 D5', 'E5 - - G5 A5 - B5 A5', 'G5 - E5 - D5 - E5 -', 'B4 - D5 E5 A4 - B4 -', 'G4 - - - - - . .'].forEach((b, i) => { let last = null; b.split(' ').forEach((k, p) => { if (/[A-G]/.test(k)) { last = [i * 8 + p, NM[k[0]] + (+k[1] + 1) * 12, 1]; SEQ.push(last); } else if (k === '-') last && last[2]++; else last = null; }); });
  const ROOT = [31, 28, 36, 38, 31, 28, 36, 31, 28, 36, 31, 38, 36, 31, 38, 31], PADI = { 31: 0, 28: 1, 36: 2, 38: 3 }; G.SEQ = SEQ; const BY = {}; for (const q of SEQ) BY[q[0]] = q;

  G.Audio = class {
    constructor() { this.b = {}; this.pcm = {}; this.on = true; this.beat = 0; this.next = 0; this.last = {}; this.cd = {}; }
    *bake() {
      const J = [], a = (k, n = 1) => { this.pcm[k] = []; for (let i = 0; i < n; i++) J.push(() => (this.pcm[k][i] = S[k](i))); };
      a('click'); a('ignite', 3); a('burner'); a('wind'); a('rain'); a('pluck', 3); a('flute', 2); a('bass', 2); a('drum', 2); a('wood', 2); a('shake'); a('pad', 4); a('bug'); a('bell'); a('paper', 2); a('rip'); a('thud', 2); a('swing', 3); a('squawk', 2); a('whistle'); a('thunder'); a('zap'); a('stamp'); a('crash'); a('cheer'); a('blah', 3); a('horn', 3); a('plane'); a('train'); a('drone');
      let i = 0; for (const j of J) { j(); yield ++i / J.length; }
    }
    unlock() {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      try {
        if (!this.c) {
          const c = (this.c = new (globalThis.AudioContext || globalThis.webkitAudioContext)()), g = (v, to) => { const x = c.createGain(); x.gain.value = v; x.connect(to); return x; };
          const cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = 0.004; cp.release.value = 0.18; cp.connect(c.destination); this.master = g(this.on ? 0.9 : 0, cp); this.fx = g(0.85, this.master); this.mlp = c.createBiquadFilter(); this.mlp.type = 'lowpass'; this.mlp.frequency.value = 12000; this.mlp.connect(this.master); this.mus = g(0.5, this.mlp);
          // 山谷的回音：兩條延遲線
          const dl = c.createDelay(1), fb = g(0.34, dl), lp = c.createBiquadFilter(); dl.delayTime.value = 0.31; lp.type = 'lowpass'; lp.frequency.value = 2200; dl.connect(lp); lp.connect(fb); lp.connect(g(0.5, this.master)); this.echo = g(0.3, dl);
          this.loops = {}; for (const k of LOOPS) this.loops[k] = { n: g(0, this.fx) };
        }
        if (this.c.state !== 'running') this.c.resume(); this.load();
      } catch (e) { this.c = null; }
    }
    load() { if (!this.c) return; for (const k in this.pcm) { this.b[k] = this.b[k] || []; this.pcm[k].forEach((d, i) => { if (!this.b[k][i] && d) { const q = this.c.createBuffer(1, d.length, SR); q.copyToChannel(d, 0); this.b[k][i] = q; } }); } for (const k in this.loops) { const L = this.loops[k]; if (!L.s && this.b[k] && this.b[k][0]) { L.s = this.c.createBufferSource(); L.s.buffer = this.b[k][0]; L.s.loop = true; L.s.connect(L.n); L.s.start(); } } }
    play(k, v = 1, { rate = 1, pan = 0, at = 0, to = null, i = -1, gap = 0, echo = 0 } = {}) {
      const B = this.b[k]; if (!this.c || !B || !B.length || this.c.state !== 'running') return; const now = this.c.currentTime; if (gap) { if (now < (this.cd[k] || 0)) return; this.cd[k] = now + gap; } if (i < 0) { i = (Math.random() * B.length) | 0; if (B.length > 1 && i === this.last[k]) i = (i + 1) % B.length; this.last[k] = i; } if (!B[i]) return;
      const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = B[i]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); let o = g; if (pan && this.c.createStereoPanner) { const p = this.c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); o = p; } o.connect(to || this.fx); if (echo) o.connect(this.echo); s.start(at || 0);
    }
    later(sec) { return this.c ? this.c.currentTime + sec : 0; }
    mute(on) { this.on = on; if (this.master) this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.c.currentTime, 0.03); }
    pause(p) { if (!this.c) return; try { p ? this.c.suspend() : this.c.resume(); } catch (e) {} }
    set(k, v, r) { const L = this.loops[k], t = this.c.currentTime; L.n.gain.setTargetAtTime(v, t, 0.07); if (r && L.s) L.s.playbackRate.setTargetAtTime(r, t, 0.07); }
    // m：{music, drive 0~1, heat 火, wind, rain, train, drone, muffle}
    update(m) {
      if (!this.c || this.c.state !== 'running') return; const H = m.heat || 0; this.set('burner', H < 0.03 ? 0 : 0.07 + H * 0.42, 0.75 + H * 0.75); this.set('wind', 0.05 + 0.5 * (m.wind || 0), 0.85 + 0.45 * (m.wind || 0)); this.set('rain', m.rain || 0, 1); this.set('train', m.train || 0, 1.05); this.set('drone', m.drone || 0, m.dr || 1); this.mlp.frequency.setTargetAtTime(m.muffle ? 620 : 12000, this.c.currentTime, 0.12); this.score(m);
    }
    note(k, midi, at, v, len) { const base = { bass: [31, 43], pluck: [57, 69, 81], flute: [67, 79] }[k], B = this.b[k]; if (!B) return; let i = 0; for (let j = 1; j < base.length; j++) if (Math.abs(base[j] - midi) < Math.abs(base[i] - midi)) i = j; if (!B[i]) return; const s = this.c.createBufferSource(), g = this.c.createGain(), f = hz(base[i]), fix = k === 'pluck' ? ((Math.round(SR / f - 0.48) + 0.48) * f) / SR : 1; s.buffer = B[i]; s.playbackRate.value = Math.pow(2, (midi - base[i]) / 12) * fix; g.gain.setValueAtTime(v, at); if (len) { g.gain.setValueAtTime(v, at + len * 0.7); g.gain.linearRampToValueAtTime(0, at + len); } s.connect(g); g.connect(this.mus); if (k !== 'bass') g.connect(this.echo); s.start(at); if (len) s.stop(at + len + 0.02); }
    // 五段路用同一首曲子，換速度、換樂器
    score(m) {
      const now = this.c.currentTime, M = m.music; if (this.next < now - 0.3) this.next = now + 0.06; if (M !== this.mm) { this.mm = M; this.beat = M === 's3' || M === 's5' ? 64 : 0; }
      const H = { title: 0.3, s1: 0.235, s2: 0.196, s3: 0.27, s4: 0.212, s5: 0.252, win: 0.225, none: 0.25 }[M] || 0.25;
      while (this.next < now + 0.14) {
        const b = this.beat, q = b % 128, h = q % 8, bar = q >> 3, t = this.next, R = ROOT[bar], n = BY[q], hot = m.drive > 0.5, P = (k, v, i = -1, r = 1, dt = 0) => this.play(k, v, { at: t + dt, to: this.mus, i, rate: r });
        if (M && M !== 'none') {
          const slow = M === 'title' || M === 's3', win = M === 'win', arp = [0, 7, 12, 7, 16, 12, 7, 12][h] + (R === 28 && h === 4 ? -1 : 0);
          if (h === 0 || (h === 4 && !slow)) this.note('bass', R < 31 ? R + 12 : R, t, slow ? 0.42 : 0.6);
          if (h === 0 && (slow || win || M === 's5')) P('pad', win ? 0.42 : 0.26, PADI[R]);
          if (M !== 's4' && (h % 2 === 0 || !slow)) this.note('pluck', R + 24 + arp, t, slow ? 0.17 : 0.2);
          if (M === 's4') { P('wood', h % 4 === 0 ? 0.34 : 0.16, h % 4 === 0 ? 1 : 0); if (h % 2) this.note('pluck', R + 24 + arp, t, 0.24, 0.12); }
          if (!slow) { if (h === 0 || h === 5) P('drum', 0.62, 0); if (h === 3 || h === 6) P('drum', 0.3, 1); P('shake', h % 2 ? 0.26 : 0.13); if (M === 's2' || hot || win) { P('shake', 0.12, -1, 1.1, H / 2); if (h % 2 === 0) P('drum', 0.34, 0); if (h === 7) P('drum', 0.3, 1, 1.1, H / 2); } }
          if (n) { const len = n[2] * H; if (M === 's1' || M === 's4') { this.note('pluck', n[1], t, 0.42); if (b >= 128) this.note('flute', n[1], t, 0.2, len); } else if (M === 's2') { this.note('flute', n[1], t, 0.3, len); this.note('pluck', n[1] - 12, t, 0.26); } else if (win) { this.note('flute', n[1] + 12, t, 0.26, len); this.note('flute', n[1], t, 0.26, len); this.note('pluck', n[1], t, 0.3); } else this.note(M === 'title' ? 'pluck' : 'flute', n[1], t, M === 'title' ? 0.42 : 0.26, M === 'title' ? 0 : len); }
        }
        this.beat++; this.next += H;
      }
    }
  };
})();
