// 所有數字都在這裡：零件、固定方式、阿公的車、六趟出門。調難度先看這個檔。
(function () {
  const G = (globalThis.G = globalThis.G || {}), D = Math.PI / 180, { get: words } = MGI18N;
  // 文字都在 lang/zh-Hant.js，這裡只有代號
  const TIE = words('TIES'), PART = words('PARTS'), PLACE = words('MOUNTS'), TRIP = words('LEVELS');
  G.D = D;
  G.clamp = (v, a, b) => Math.max(a, Math.min(b, v)); G.mix = (a, b, t) => a + (b - a) * t;
  G.rng = (s) => () => { s = (s * 48271) % 2147483647; return s / 2147483647; };

  // 車身座標：x 往車頭、y 往上，原點在兩個輪子中間的地上。單位是公尺、公斤、牛頓
  G.BIKE = {
    m: 62, com: [-0.1, 0.44], I: 15, r: 0.25, rear: [-0.62, 0.25], front: [0.62, 0.25],
    k: 21000, c: 950, mu: 1.05, P: 1750, Fmax: 430, drag: 1.5, roll: 26,
    rider: { m: 48, at: [-0.18, 0.98], head: [-0.1, 1.55], hr: 0.17 },
    // 車身會先碰到地的幾個點
    hull: [[0.85, 0.45], [0.47, 1.08], [-0.95, 0.8], [-0.82, 0.48], [0.1, 0.24]],
  };
  // 可以裝東西的邊：[x1,y1,x2,y2,朝外的方向x,y,代號]
  G.MOUNTS = [
    [0.68, 0.5, 0.46, 0.97, 0.91, 0.42, 'head'], [0.44, 1.06, 0.27, 1.12, 0.33, 0.94, 'bar'], [-0.5, 0.83, -0.96, 0.83, 0, 1, 'rack'],
    [-0.97, 0.81, -0.84, 0.5, -0.92, -0.39, 'tail'], [0.3, 0.25, -0.14, 0.25, 0, -1, 'floor'],
    [0.05, 1.68, -0.06, 1.74, 0.55, 0.84, 'helmet'], [-0.06, 1.74, -0.22, 1.71, -0.2, 0.98, 'helmet'],
  ];

  G.place = (id) => PLACE[id] || PART[id].name; // 裝的地方叫什麼，也可能是裝在另一個零件上

  // 固定方式：hold 撐得住多少力，off 是驗車前拆下來要按多久
  G.TIES = [
    { id: 'tape', hold: 300, off: 0, c: '#d9a86c', ...TIE.tape },
    { id: 'zip', hold: 620, off: 0.35, c: '#59d0ff', ...TIE.zip },
    { id: 'bolt', hold: 1900, off: 1.05, c: '#ffd34d', ...TIE.bolt },
  ];

  // 零件。kind：box 一塊、rod 一根（從裝的地方伸出去）、disc 輪子。a0 是剛裝上去的角度，swag 是氣勢
  G.PARTS = {
    fan:   { ...PART.fan, kind: 'box', hx: 0.13, hy: 0.27, m: 8, swag: 10, a0: 0, thrust: 185 },
    wing:  { ...PART.wing, kind: 'box', hx: 0.44, hy: 0.035, m: 4, swag: 30, a0: 12, lift: 17 },
    wheel: { ...PART.wheel, kind: 'disc', r: 0.17, m: 4, swag: 5, a0: 0, nokid: 1 },
    boom:  { ...PART.boom, kind: 'box', hx: 0.22, hy: 0.23, m: 25, swag: 25, a0: -90, beat: 58 },
    soda:  { ...PART.soda, kind: 'box', hx: 0.2, hy: 0.1, m: 3, swag: 5, a0: 0, burst: 760, dur: 1.5, use: 1 },
    ball:  { ...PART.ball, kind: 'rod', len: 0.85, m: 0.4, swag: 15, a0: 90, up: 215, nokid: 1, free: 1 },
    horn:  { ...PART.horn, kind: 'box', hx: 0.26, hy: 0.1, m: 3, swag: 20, a0: 0, burst: 520, dur: 0.28, use: 3 },
    neon:  { ...PART.neon, kind: 'rod', len: 0.85, m: 1.2, swag: 15, a0: 90 },
    sign:  { ...PART.sign, kind: 'box', hx: 0.36, hy: 0.13, m: 5, swag: 30, a0: 0 },
    broly: { ...PART.broly, kind: 'rod', len: 1.0, m: 3.5, swag: 10, a0: 90, chute: 26, use: 1, nokid: 1 },
    pipe:  { ...PART.pipe, kind: 'rod', len: 0.75, m: 6, swag: 25, a0: 165, power: 1.4 },
  };
  G.ORDER = ['fan', 'wing', 'wheel', 'boom', 'soda', 'ball', 'horn', 'neon', 'sign', 'broly', 'pipe'];

  // 六趟出門。road 是一段一段接起來的路，見 sim.js 的 G.road
  G.LEVELS = [
    { id: 'soy', ...TRIP.soy, who: null, look: 'alley', parts: { fan: 1, neon: 1 }, ties: { zip: 2, bolt: 0 }, swag: 25, check: 0,
      road: [['flat', 26], ['ramp', 3.4, 0.62], ['gap', 5.6, 0.1], ['flat', 24]] },
    { id: 'hill', ...TRIP.hill, who: 'ama', look: 'hill', parts: { fan: 1, wheel: 1, boom: 1, wing: 1 }, ties: { zip: 2, bolt: 1 }, swag: 35, check: 1,
      road: [['flat', 14], ['up', 14, 3.6], ['flat', 5], ['up', 17, 6.8], ['up', 9, 3.6], ['flat', 16]] },
    { id: 'river', ...TRIP.river, who: 'box', look: 'river', parts: { wing: 2, fan: 1, soda: 1, ball: 1, neon: 1 }, ties: { zip: 3, bolt: 2 }, swag: 60, check: 0,
      road: [['flat', 34], ['ramp', 5, 1.15], ['gap', 11, -0.2], ['flat', 24]] },
    { id: 'night', ...TRIP.night, who: null, look: 'night', parts: { horn: 1, sign: 1, neon: 2, broly: 1, pipe: 1, fan: 1 }, ties: { zip: 3, bolt: 1 }, swag: 100, check: 1,
      road: [['flat', 24], ['dogs'], ['flat', 14], ['low', 1.98], ['flat', 9], ['low', 1.86], ['flat', 8], ['ramp', 4, 0.9], ['gap', 8, 0], ['flat', 22]] },
    { id: 'rough', ...TRIP.rough, who: 'box', look: 'rough', parts: { wing: 1, wheel: 2, boom: 1, soda: 1, sign: 1, pipe: 1 }, ties: { zip: 2, bolt: 2 }, swag: 70, check: 1,
      road: [['flat', 10], ['bumps', 26, 0.13], ['up', 10, 2.6], ['bumps', 18, 0.17], ['flat', 12], ['ramp', 4, 1.0], ['gap', 6.2, -1.2], ['flat', 12], ['bumps', 14, 0.15], ['flat', 12]] },
    { id: 'sea', ...TRIP.sea, who: 'agong', look: 'sea', parts: { wing: 2, broly: 1, ball: 1, horn: 1, neon: 1, sign: 1, fan: 1, soda: 1 }, ties: { zip: 4, bolt: 2 }, swag: 110, check: 0,
      road: [['flat', 12], ['up', 40, -9], ['flat', 8], ['ramp', 5, 1.4], ['gap', 24, -9.5], ['flat', 30]] },
  ];
  // 真的過不去的時候，阿公幫忙裝一台：[零件, 大概的位置 x, y, 角度, 固定方式]
  G.HELP = {
    soy: [['fan', -0.77, 0.25, 0, 1], ['neon', 0.84, 0.7, 90, 1]],
    hill: [['fan', 0.06, 1.78, 0, 2], ['wing', -0.84, 1.64, 12, 1]],
    river: [['fan', -0.71, 1.43, 0, 2], ['wing', 0.23, 1.26, 12, 2], ['ball', -0.05, 1.9, 90, 1], ['neon', 0.66, 0.33, 90, 1]],
    night: [['broly', -0.4, 0.62, 90, 2], ['pipe', 0.27, 1.83, 165, 1], ['neon', -0.18, 0.1, 90, 1], ['sign', -0.64, 1.09, 0, 1], ['fan', 1.06, 0.27, 0, 0]],
    rough: [['sign', -1.36, 1.31, 0, 2], ['wing', -1.25, 0.84, 12, 2], ['pipe', 0.28, 0.32, 165, 1]],
    sea: [['wing', -0.9, 0.85, -15, 2], ['wing', 0.5, 0.9, -15, 2], ['ball', -0.7, 1.4, 90, 1]],
  };
  // 沒過的時候阿公教的裝法：[零件, 裝在哪, 固定方式]。裝在那裡的任何位置、歪一格都要過，tools/teach.js 會試
  G.TEACH = {
    soy: [['fan', 'rack', 1]],
    hill: [['fan', 'rack', 1]],
    river: [['fan', 'tail', 1], ['ball', 'helmet', 1]],
    night: [['fan', 'tail', 1], ['horn', 'head', 1]],
    rough: [['pipe', 'floor', 1]],
    sea: [['ball', 'helmet', 1]],
  };
  G.TEACH_USE = words('TEACH_USE');
  // 隨便改：零件都有，看能騎多遠
  G.FREE = { id: 'free', ...TRIP.free, who: null, look: 'free', parts: Object.fromEntries(G.ORDER.map((k) => [k, k === 'broly' || k === 'pipe' ? 1 : 2])), ties: { zip: 6, bolt: 4 }, swag: 150, check: 0, free: 1, road: null };
})();
