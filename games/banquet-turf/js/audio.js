// 所有聲音都是程式算出來的：鞭炮、鑼鼓、嗩吶、碗盤、鵝叫、剉冰。沒有用任何錄音。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {});
  const SR = 44100, TAU = 6.28318530718, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rn = (seed) => () => { seed = (seed * 48271) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  const make = (sec, f) => { const n = (SR * sec) | 0, b = new Float32Array(n); f(b, n); const k = Math.min(n, 500); for (let i = 0; i < k; i++) b[n - 1 - i] *= i / k; return b; };
  const norm = (b, p) => { let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); for (let i = 0; i < b.length; i++) b[i] *= p / (m || 1); return b; };
  const filt = (b, fc, hp) => { const x = Math.exp((-TAU * fc) / SR); let y = 0; for (let i = 0; i < b.length; i++) { y = b[i] * (1 - x) + y * x; b[i] = hp ? b[i] - y : y; } return b; };
  const loop = (b, k = 0.25) => { const c = (SR * k) | 0, n = b.length - c, o = b.slice(0, n); for (let i = 0; i < c; i++) { const u = i / c; o[i] = b[i] * Math.sqrt(u) + b[n + i] * Math.sqrt(1 - u); } return o; };
  const modes = (o, f0, list, k = 1, at = 0) => { for (const [r, a, d] of list) { const w = (TAU * f0 * r) / SR; for (let j = at; j < o.length; j++) { const t = (j - at) / SR; if (t > d * 7) break; o[j] += k * a * Math.sin(w * (j - at)) * Math.exp(-t / d); } } };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const S = {
    // 鞭炮：一聲又短又脆，後面帶一點巷子的回音
    pop: (i) => { const N = rn(11 + i * 13); return norm(make(0.3, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) c[j] = N() * Math.exp(-j / SR / (0.007 + i * 0.002)); filt(c, 5200 - i * 700); for (let j = 0; j < n; j++) { const t = j / SR; o[j] = c[j] * 2.4 + 0.9 * Math.sin(TAU * (190 + i * 40 + 300 * Math.exp(-t * 90)) * t) * Math.exp(-t / 0.014); } for (const [d, g] of [[0.031, 0.3], [0.057, 0.2], [0.094, 0.12]]) { const q = (d * SR) | 0; for (let j = n - 1; j >= q; j--) o[j] += c[j - q] * g * 2; } }), 0.85); },
    boom: () => { const N = rn(71); return norm(make(1.7, (o, n) => { const a = new Float32Array(n), b = new Float32Array(n); for (let j = 0; j < n; j++) { const t = j / SR; a[j] = N() * Math.exp(-t / 0.24); b[j] = N() * Math.exp(-t / 0.03); } filt(filt(a, 420), 900); for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.tanh(a[j] * 7 + b[j] * 1.6 + 2.2 * Math.sin(TAU * (38 + 90 * Math.exp(-t * 14)) * t) * Math.exp(-t / 0.26)); } for (let q = 0; q < 22; q++) { const at = ((0.12 + Math.pow((N() + 1) / 2, 1.5) * 1.1) * SR) | 0, g = 0.35 * (1 - at / n); for (let j = 0; j < 900 && at + j < n; j++) o[at + j] += N() * g * Math.exp(-j / 170); } }), 0.98); },
    fuse: () => { const N = rn(29); return norm(loop(filt(make(1.6, (o, n) => { let c = 0; for (let j = 0; j < n; j++) { if (N() > 0.9988) c = 1; c *= 0.994; o[j] = N() * (0.35 + c * 1.6); } }), 2400, true)), 0.6); },
    whoosh: (i) => { const N = rn(81 + i); return norm(make(0.34, (o, n) => { let y = 0, y2 = 0; for (let j = 0; j < n; j++) { const u = j / n, fc = 500 + 2600 * Math.sin(Math.PI * u), x = Math.exp((-TAU * fc) / SR); y = N() * (1 - x) + y * x; y2 = y * 0.05 + y2 * 0.95; o[j] = (y - y2) * Math.sin(Math.PI * Math.pow(u, 0.7)); } }), 0.5); },
    // 碗盤：桌子彈出來的聲音
    dish: (i) => { const N = rn(191 + i * 5); return norm(make(0.42, (o) => { for (let q = 0; q < 3; q++) { const f = 1750 + i * 320 + (N() + 1) * 700, at = (q * (0.028 + i * 0.006) * SR) | 0; modes(o, f, [[1, 1, 0.05], [2.71, 0.5, 0.03], [4.3, 0.25, 0.015]], 1 - q * 0.28, at); } }), 0.42); },
    table: (i) => { const N = rn(301 + i * 11); return norm(make(0.26, (o, n) => { const f = 150 + i * 34; for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * (f + 90 * Math.exp(-t * 60)) * t) * Math.exp(-t / 0.05) + N() * 0.35 * Math.exp(-t / 0.008); } }), 0.7); },
    cheer: () => { const N = rn(133); return norm(make(1.7, (o, n) => { const V = []; for (let q = 0; q < 16; q++) V.push({ f: 170 + (N() + 1) * 190, p: 0, at: (N() + 1) * 0.12, F: 620 + (N() + 1) * 260, a: 0, b: 0 }); for (let j = 0; j < n; j++) { const t = j / SR; let y = 0; for (const v of V) { const u = t - v.at; if (u < 0) continue; const f = v.f * (1 + 0.3 * Math.sin(Math.min(1, u * 1.6) * 2.6)); v.p += f / SR; v.p -= Math.floor(v.p); const x = v.p < 0.35 ? 1 - v.p * 3 : -0.08, w = (TAU * v.F) / SR, r = 0.992, z = 2 * r * Math.cos(w) * v.a - r * r * v.b + 0.01 * x; v.b = v.a; v.a = z; y += z * Math.min(1, u * 12) * Math.exp(-u / 0.6); } o[j] = y + N() * 0.02 * Math.sin(Math.PI * j / n); } }), 0.5); },
    crowd: () => { const N = rn(137); return norm(loop(make(4.4, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) c[j] = N() * (0.7 + 0.3 * Math.sin((TAU * j) / SR / 1.9)); filt(filt(c, 900), 1400); filt(c, 260, true); for (let j = 0; j < n; j++) o[j] = c[j] * 2; for (let q = 0; q < 44; q++) { const at = ((N() + 1) * 2.0 * SR) | 0, f = 150 + (N() + 1) * 130, L = 2600 + (N() + 1) * 2600; for (let j = 0; j < L && at + j < n; j++) o[at + j] += 0.12 * Math.sin((TAU * f * j) / SR + 1.6 * Math.sin((TAU * f * 2 * j) / SR)) * Math.sin((Math.PI * j) / L); } })), 0.45); },
    quack: (i) => norm(make(0.3, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const u = j / n, f = (360 + i * 60) * (1 + 0.35 * Math.sin(Math.PI * Math.min(1, u * 1.8))); p += f / SR; const x = p % 1 < 0.28 ? 1 : -0.3; o[j] = x * Math.sin(Math.PI * Math.pow(u, 0.45)) * (0.75 + 0.25 * Math.sin(TAU * 70 * j / SR)); } filt(o, 700, true); filt(o, 2600); }), 0.5),
    splash: () => { const N = rn(77); return norm(make(0.9, (o, n) => { const c = new Float32Array(n); for (let j = 0; j < n; j++) { const t = j / SR; c[j] = N() * Math.min(1, t * 60) * Math.exp(-t / 0.18); } filt(c, 3200); filt(c, 500, true); for (let j = 0; j < n; j++) o[j] = c[j] * 2; for (let q = 0; q < 20; q++) { const at = ((0.05 + (N() + 1) * 0.33) * SR) | 0, f = 500 + (N() + 1) * 900; for (let j = 0; j < 2400 && at + j < n; j++) o[at + j] += 0.25 * Math.sin((TAU * f * (1 + j / 5000) * j) / SR) * Math.exp(-j / 500); } }), 0.7); },
    freeze: () => norm(make(1.1, (o) => { [2093, 2637, 3136, 3951, 4186].forEach((f, q) => modes(o, f, [[1, 1, 0.2], [2.4, 0.3, 0.09]], 1 - q * 0.12, (q * 0.055 * SR) | 0)); }), 0.42),
    horn: () => norm(make(0.75, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR, e = Math.min(1, t * 40) * Math.min(1, (0.75 - t) * 12) * (t > 0.2 && t < 0.28 ? 0.05 : 1); o[j] = e * Math.tanh(2 * (Math.sin(TAU * 311 * t) + Math.sin(TAU * 392 * t) + 0.5 * Math.sin(TAU * 622 * t))); } filt(o, 2400); }), 0.5),
    party: () => norm(make(0.95, (o) => { [74, 79, 83, 86, 91].forEach((m, q) => { const f = hz(m), at = (q * 0.09 * SR) | 0; for (let j = at; j < o.length; j++) { const t = (j - at) / SR; if (t > 0.5) break; o[j] += (((f * t) % 1) < 0.5 ? 0.5 : -0.5) * Math.exp(-t / 0.12); } }); filt(o, 4200); }), 0.4),
    bump: () => norm(make(0.45, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const t = j / SR, f = 210 + 240 * t + 90 * Math.sin(TAU * 13 * t) * Math.exp(-t * 3); p += f / SR; o[j] = (Math.sin(TAU * p) + 0.4 * Math.sin(TAU * p * 2)) * Math.exp(-t / 0.13); } }), 0.6),
    click: () => norm(make(0.09, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * 620 * t) * Math.exp(-t / 0.016) + 0.5 * Math.sin(TAU * 930 * t) * Math.exp(-t / 0.01); } }), 0.5),
    ding: () => norm(make(1.1, (o) => modes(o, 1318, [[1, 1, 0.22], [2.76, 0.35, 0.12], [5.4, 0.15, 0.05]])), 0.4),
    down: () => norm(make(0.8, (o) => { [67, 64, 60, 55].forEach((m, q) => modes(o, hz(m), [[1, 1, 0.12], [2, 0.5, 0.07], [3, 0.3, 0.05]], 1, (q * 0.12 * SR) | 0)); }), 0.5),
    // 樂器：大鑼、小鈸、通鼓、梆子、月琴、嗩吶、低音
    gong: () => { const N = rn(41); return norm(make(2.6, (o, n) => { modes(o, 148, [[1, 1, 0.9], [1.47, 0.7, 0.7], [2.09, 0.8, 0.5], [2.56, 0.6, 0.42], [3.3, 0.5, 0.3], [4.4, 0.4, 0.22], [5.9, 0.28, 0.14], [7.7, 0.2, 0.1]]); for (let j = 0; j < 3000; j++) o[j] += N() * 0.6 * Math.exp(-j / 500); for (let j = 0; j < n; j++) o[j] *= 1 + 0.2 * Math.sin((TAU * 4.7 * j) / SR); }), 0.8); },
    cym: (i) => { const N = rn(55 + i); return norm(filt(make(i ? 0.5 : 0.12, (o, n) => { modes(o, 730, [[1, 0.4, 0.1], [1.83, 0.4, 0.09], [2.77, 0.4, 0.08], [4.1, 0.4, 0.07]], i ? 1 : 0.4); for (let j = 0; j < n; j++) o[j] += N() * 0.8 * Math.exp(-j / SR / (i ? 0.13 : 0.025)); }), 2400, true), 0.4); },
    drum: (i) => { const N = rn(65 + i); return norm(make(0.42, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = Math.sin(TAU * ((i ? 112 : 72) + 80 * Math.exp(-t * 34)) * t) * Math.exp(-t / (i ? 0.08 : 0.13)) + N() * 0.3 * Math.exp(-t / 0.007); } }), 0.9); },
    wood: () => norm(make(0.12, (o) => modes(o, 1050, [[1, 1, 0.012], [1.5, 0.6, 0.009]])), 0.4),
    moon: (i) => { const f = hz([50, 62, 74][i]), N = rn(7 + i); return norm(make(0.7, (o, n) => { const L = Math.round(SR / f); for (let j = 0; j < n; j++) o[j] = j < L ? N() * 0.9 + Math.sin((TAU * 3 * j) / L) * 0.6 : (o[j - L] * 0.5 + o[j - L + 1] * 0.5) * 0.982; }), 0.7); },
    suona: (i) => { const f = hz([67, 74, 81][i]); return norm(make(1.5, (o, n) => { let p = 0; for (let j = 0; j < n; j++) { const t = j / SR; p += (f * (1 - 0.045 * Math.exp(-t * 24) + 0.008 * Math.min(1, t * 4) * Math.sin(TAU * 6.2 * t))) / SR; const a = TAU * p; o[j] = (0.6 * Math.sin(a) + 0.8 * Math.sin(2 * a) + 0.7 * Math.sin(3 * a) + 0.45 * Math.sin(4 * a) + 0.28 * Math.sin(5 * a) + 0.16 * Math.sin(6 * a)) * Math.min(1, t * 45); } }), 0.42); },
    bass: () => { const f = hz(43); return norm(make(0.6, (o, n) => { for (let j = 0; j < n; j++) { const t = j / SR; o[j] = (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * 2 * f * t) + 0.25 * Math.sin(TAU * 3 * f * t)) * Math.min(1, t * 200) * Math.exp(-t / 0.2); } }), 0.8); },
  };
  G.SYN = S;

  // 自己寫的旋律，五聲音階，像迎神隊伍走過來。[第幾個半拍, 音高, 幾個半拍]
  const BAR = ['D5..E5G5A5..G5E5', 'D5..B4A4B4....--', 'D5..E5G5A5B5A5G5', 'E5....G5D5....--', 'A5..B5A5G5..E5G5', 'A5..D6B5A5....--', 'B5A5G5E5D5..E5G5', 'E5D5B4A4G4....--'], NM = { D: 2, E: 4, G: 7, A: 9, B: 11 }, SEQ = (G.SEQ = []);
  BAR.forEach((b, i) => { const t = b.match(/../g); let last = null; t.forEach((k, p) => { if (/[A-G]/.test(k)) SEQ.push((last = [i * 8 + p, NM[k[0]] + (+k[1] + 1) * 12, 1])); else if (k === '..' && last) last[2]++; }); });
  const CH = [[43, 62, 67], [47, 62, 67], [43, 62, 67], [40, 64, 67], [45, 64, 69], [50, 62, 69], [43, 62, 67], [43, 62, 67]];

  G.Audio = class {
    constructor() { this.b = {}; this.pcm = {}; this.on = true; this.beat = 0; this.next = 0; this.last = {}; this.cd = {}; }
    *bake() { const J = [], a = (k, n = 1) => { this.pcm[k] = []; for (let i = 0; i < n; i++) J.push(() => (this.pcm[k][i] = S[k](i))); }; a('click'); a('pop', 4); a('boom'); a('fuse'); a('dish', 3); a('table', 3); a('whoosh', 2); a('drum', 2); a('wood'); a('moon', 3); a('bass'); a('cym', 2); a('suona', 3); a('gong'); a('crowd'); a('cheer'); a('bump'); a('quack', 2); a('splash'); a('freeze'); a('horn'); a('party'); a('ding'); a('down'); let i = 0; for (const j of J) { j(); yield ++i / J.length; } }
    // 要在手指按下去的那一刻呼叫
    unlock() {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      try {
        if (!this.c) { const c = (this.c = new (globalThis.AudioContext || globalThis.webkitAudioContext)()), g = (v, to) => { const x = c.createGain(); x.gain.value = v; x.connect(to); return x; }, cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = 0.004; cp.release.value = 0.16; cp.connect(c.destination); this.master = g(this.on ? 0.9 : 0, cp); this.fx = g(0.85, this.master); this.mlp = c.createBiquadFilter(); this.mlp.type = 'lowpass'; this.mlp.frequency.value = 12000; this.mlp.connect(this.master); this.mus = g(0.42, this.mlp); this.loops = {}; for (const k of ['fuse', 'crowd']) this.loops[k] = { n: g(0, this.fx) }; }
        if (this.c.state !== 'running') this.c.resume(); this.load();
      } catch (e) { this.c = null; }
    }
    load() { if (!this.c) return; for (const k in this.pcm) { this.b[k] = this.b[k] || []; this.pcm[k].forEach((d, i) => { if (!this.b[k][i] && d) { const q = this.c.createBuffer(1, d.length, SR); q.copyToChannel(d, 0); this.b[k][i] = q; } }); } for (const k in this.loops) { const L = this.loops[k]; if (!L.s && this.b[k] && this.b[k][0]) { L.s = this.c.createBufferSource(); L.s.buffer = this.b[k][0]; L.s.loop = true; L.s.connect(L.n); L.s.start(); } } }
    play(k, v = 1, { rate = 1, pan = 0, at = 0, to = null, i = -1, gap = 0 } = {}) {
      const B = this.b[k]; if (!this.c || !B || !B.length || this.c.state !== 'running' || v < 0.01) return; const now = this.c.currentTime; if (gap) { if (now < (this.cd[k] || 0)) return; this.cd[k] = now + gap; } if (i < 0) { i = (Math.random() * B.length) | 0; if (B.length > 1 && i === this.last[k]) i = (i + 1) % B.length; this.last[k] = i; } if (!B[i]) return;
      const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = B[i]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); let o = g; if (pan && this.c.createStereoPanner) { const p = this.c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); o = p; } o.connect(to || this.fx); s.start(at || 0);
    }
    later(sec) { return this.c ? this.c.currentTime + sec : 0; }
    mute(on) { this.on = on; if (this.master) this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.c.currentTime, 0.03); }
    pause(p) { if (!this.c) return; try { p ? this.c.suspend() : this.c.resume(); } catch (e) {} }
    set(k, v) { this.loops[k].n.gain.setTargetAtTime(v, this.c.currentTime, 0.07); }
    // m：{music, drive 0~1, fuse 0~1, muffle}
    update(m) { if (!this.c || this.c.state !== 'running') return; this.set('fuse', m.fuse * 0.55); this.set('crowd', m.music === 'none' ? 0 : 0.1 + m.drive * 0.1); this.mlp.frequency.setTargetAtTime(m.muffle ? 500 : 12000, this.c.currentTime, 0.1); this.score(m); }
    note(k, midi, at, v, len) { const base = { moon: [50, 62, 74], suona: [67, 74, 81], bass: [43] }[k], B = this.b[k]; if (!B) return; let i = 0; for (let j = 1; j < base.length; j++) if (Math.abs(base[j] - midi) < Math.abs(base[i] - midi)) i = j; if (!B[i]) return; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = B[i]; s.playbackRate.value = Math.pow(2, (midi - base[i]) / 12); g.gain.setValueAtTime(v, at); if (len) { g.gain.setValueAtTime(v, at + len * 0.75); g.gain.linearRampToValueAtTime(0, at + len); } s.connect(g); g.connect(this.mus); s.start(at); if (len) s.stop(at + len + 0.02); }
    score(m) {
      const now = this.c.currentTime, M = m.music; if (this.next < now - 0.3) this.next = now + 0.06; if (M !== this.mm) { this.mm = M; if (M === 'title' || M === 'win') this.beat = 0; else if (this.beat % 8) this.beat += 8 - (this.beat % 8); }
      const T = M === 'title' ? 0.24 : M === 'win' ? 0.19 : M === 'final' ? 0.165 : 0.206 - m.drive * 0.018;
      while (this.next < now + 0.14) {
        const q = this.beat % 64, h = q % 8, bar = q >> 3, t = this.next, C = CH[bar], cyc = Math.floor(this.beat / 64) % 3, d = m.drive, F = M === 'final', W = M === 'win', P = (k, v, i = -1, r = 1) => this.play(k, v, { at: t, to: this.mus, i, rate: r });
        if (M !== 'none') {
          if (h === 0 || h === 3 || h === 4) this.note('bass', C[0] + (h === 3 ? 12 : 0), t, h === 3 ? 0.4 : 0.8); if (h % 2) { this.note('moon', C[1], t, 0.3); if (d > 0.3 || F) this.note('moon', C[2], t, 0.24); }
          for (const [s, n, l] of SEQ) if (s === q) { this.note('moon', n, t, 0.62); if (cyc !== 1 || F || W) this.note('suona', n + (F ? 12 : 0), t, M === 'title' ? 0.2 : 0.26, Math.max(0.15, l * T * 0.95)); }
          if (M !== 'title') { if (h === 0 || h === 6 || (F && h === 3)) P('drum', 0.75, 0); if (h === 4 || (d > 0.4 && h === 7)) P('drum', 0.55, 1); if (h % 2 === 0) P('cym', h === 4 ? 0.3 : 0.18, 0); if (bar % 4 === 3 && h === 4) P('cym', 0.4, 1); if (h % 2 && (F || d > 0.5)) P('wood', 0.35); } else if (h === 2 || h === 6) P('wood', 0.35); if (q === 0 && (F || W || cyc === 0)) P('gong', 0.32);
        }
        this.beat++; this.next += T;
      }
    }
  };
})();
