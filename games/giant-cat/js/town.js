// 用程式捏的老街：房子、屋頂上的東西、機車、居民、港口、虱目魚氣球。
(function () {
  if (globalThis.mgLoadBlocked) return;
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
  if (!globalThis.MGI18N?.has('giant-cat') || !MGI18N.has('score')) {
    if (!window.gameReady) {
      window.gameReady = import('./legacy.js').catch(mgLoadFailed);
      // Old main consumes View.load() one step at a time. Hold its first
      // texture step until the dictionary and all queued initializers finish.
      document.querySelector('script[src^="js/main.js"]').addEventListener('load', () => {
        if (!window.G.api) return;
        const view = window.G.View.prototype, load = view.load;
        let done = false, error;
        window.gameReady.then(() => { done = true; }, e => { error = e; });
        view.load = function* (...args) {
          while (!done) { if (error) throw error; yield 0; }
          view.load = load;
          yield* load.apply(this, args);
        };
      }, { once: true });
    }
  }
  const G = (globalThis.G = globalThis.G || {}), C = G.CFG;
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E3 = new THREE.Euler(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), C3 = new THREE.Color(), N3 = new THREE.Matrix3();

  // 把很多小零件併成一個網格
  G.Builder = class {
    constructor(uv) { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.W = uv || G.tex.WHITE; }
    add(g, o = {}) {
      const { p = [0, 0, 0], r = [0, 0, 0], s = 1, c = 0xffffff, uv = null, k = 1 } = o;
      M4.compose(V3.set(...p), Q4.setFromEuler(E3.set(...r)), Array.isArray(s) ? S3.set(...s) : S3.set(s, s, s));
      N3.getNormalMatrix(M4); C3.set(c); const b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v = new THREE.Vector3(), W = this.W;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M4); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); this.n.push(v.x, v.y, v.z); if (uv) { const a = U.getX(i), d = U.getY(i); this.u.push(uv[0] + a * (uv[2] - uv[0]), uv[1] + d * (uv[3] - uv[1])); } else this.u.push((W[0] + W[2]) / 2, (W[1] + W[3]) / 2); this.c.push(C3.r * k, C3.g * k, C3.b * k); }
      const I = g.index ? g.index.array : [...Array(P.count).keys()]; for (let i = 0; i < I.length; i++) this.i.push(b + I[i]); return this;
    }
    // 一片四邊形：左下、右下、右上、左上
    quad(a, b, c, d, col, uv, k = 1) { const n0 = this.p.length / 3, e = V3.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).clone().cross(S3.set(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize(); C3.set(col); const q = uv || this.W, UV = uv ? [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]] : [[(q[0] + q[2]) / 2, (q[1] + q[3]) / 2]]; [a, b, c, d].forEach((v, i) => { this.p.push(...v); this.n.push(e.x, e.y, e.z); this.u.push(...(UV[i] || UV[0])); this.c.push(C3.r * k, C3.g * k, C3.b * k); }); this.i.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3); return this; }
    box(w, h, d, x, y, z, c, r = [0, 0, 0], k = 1) { return this.add(G.geo.box, { p: [x, y, z], s: [w, h, d], c, r, k }); }
    cyl(r0, h, x, y, z, c, r = [0, 0, 0], k = 1) { return this.add(r0 < 0.5 ? G.geo.hex : G.geo.cyl, { p: [x, y, z], s: [r0, h, r0], c, r, k }); }
    ball(r0, x, y, z, c, s = [1, 1, 1], k = 1) { return this.add(r0 < 0.2 ? G.geo.tball : r0 < 0.7 ? G.geo.lball : G.geo.ball, { p: [x, y, z], s: [r0 * s[0], r0 * s[1], r0 * s[2]], c, k }); }
    build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  };
  G.geo = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 14), hex: new THREE.CylinderGeometry(1, 1, 1, 8), lball: new THREE.SphereGeometry(1, 9, 6), tball: new THREE.SphereGeometry(1, 6, 4), ball: new THREE.SphereGeometry(1, 16, 11), dome: new THREE.SphereGeometry(1, 16, 6, 0, 6.2832, 0, 1.5708), plane: new THREE.PlaneGeometry(1, 1), cone: new THREE.ConeGeometry(1, 1, 12), tor: new THREE.TorusGeometry(1, 0.08, 4, 16), lathe: (pts, n = 18) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), n) };

  // 貓每踩一步，路邊的東西會跳一下；招牌每一塊從圖集拿不同的格子
  G.patch = (m, o = {}) => {
    m.onBeforeCompile = (s) => {
      if (o.hop) { s.uniforms.uStomp = G.U.uStomp; s.uniforms.uTime = G.U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uStomp; uniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        { vec3 ip=instanceMatrix[3].xyz; float ds=length(ip.xz-uStomp.xy), tt=uTime-uStomp.z-ds*.006; if(tt>0.&&tt<.7){ float a=uStomp.w*exp(-ds*.045)*exp(-tt*4.2); transformed.y+=abs(sin(tt*13.))*a*1.5; transformed.xz+=sin(tt*31.+ip.x)*a*.05*position.y; } ${o.wave ? 'float ph=ip.x*3.1+ip.z*1.7; transformed.y+=abs(sin(uTime*5.+ph))*.22*step(.3,fract(ph)); transformed.x+=sin(uTime*7.+ph)*.16*smoothstep(1.,2.4,position.y);' : ''} }
        #endif`); }
      if (o.cell) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aT;').replace('#include <uv_vertex>', '#include <uv_vertex>\n if(uv.x<.99) { vMapUv+=aT;' + (o.glow ? ' vEmissiveMapUv+=aT;' : '') + ' }');
    }; m.customProgramCacheKey = () => JSON.stringify(o); return m;
  };

  G.mats = (env, tx) => {
    const L = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o }), S = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, envMap: env, ...o });
    const H = (m, o = {}) => G.patch(m, { hop: 1, ...o });
    return (G.M = {
      town: L({ map: tx.town.map, emissiveMap: tx.town.glow, emissive: 0xffffff, emissiveIntensity: 1 }),
      hop: H(L({})), people: H(L({}), { wave: 1 }), plea: H(L({ map: tx.pleas, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tx.pleas, emissiveIntensity: 0.25 }), { wave: 1, cell: 1, glow: 1 }),
      steel: H(S({ metalness: 0.85, roughness: 0.3, envMapIntensity: 1.25 })), gloss: H(S({ metalness: 0.02, roughness: 0.32, envMapIntensity: 0.8 })), matte: H(L({})),
      sign: H(L({ map: tx.signs, emissiveMap: tx.signs, emissive: 0xffffff, emissiveIntensity: 0.5 }), { cell: 1, glow: 1 }),
      pin: H(L({ map: tx.pin, emissiveMap: tx.pinE, emissive: 0xffffff, emissiveIntensity: 0.34 }), { cell: 1, glow: 1 }),
      shed: H(L({ map: tx.shed }), { cell: 1 }),
      lamp: H(L({ emissive: 0xff3a12, emissiveIntensity: 1.1 })),
    });
  };

  // ── 屋頂上的東西。每種一個網格，中心在正中央
  const metal = 0xe9edf0;
  G.models = () => {
    const B = (uv) => new G.Builder(uv), m = {}, SW = [0.9976, 0.001, 0.9995, 0.005];
    { const b = B(); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(0.16, 1.7, 0.16, x * 1.15, -1.75, z * 1.15, 0x9aa0a4); b.box(2.7, 0.14, 0.14, 0, -1.5, 1.15, 0x9aa0a4).box(2.7, 0.14, 0.14, 0, -1.5, -1.15, 0x9aa0a4).box(2.9, 0.16, 2.9, 0, -0.95, 0, 0xa8adb0); b.add(G.geo.lathe([[0, -0.88], [1.5, -0.88], [1.68, -0.7], [1.68, -0.1], [1.74, -0.05], [1.74, 0.02], [1.68, 0.07], [1.68, 0.62], [1.74, 0.67], [1.74, 0.74], [1.68, 0.79], [1.68, 1.45], [1.5, 1.75], [0.9, 2.05], [0.42, 2.16], [0.42, 2.4], [0, 2.42]], 22), { c: metal }); b.box(0.09, 3.2, 0.09, 1.55, 0.1, 0.9, 0xb8bdc0).box(0.09, 3.2, 0.09, 1.2, 0.1, 1.32, 0xb8bdc0); for (let i = 0; i < 7; i++) b.box(0.06, 0.06, 0.55, 1.38, -1.3 + i * 0.45, 1.11, 0xb8bdc0, [0, 0.7, 0]); b.cyl(0.08, 2.2, -1.72, -1.3, 0.5, 0x7d8a92); m.tower = [b.build(), 'steel']; }
    { const b = B(), c = 0x2f86d6; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(0.28, 0.9, 0.28, x * 1.1, -1.85, z * 1.1, 0xb9a48c); b.box(3, 0.25, 3, 0, -1.35, 0, 0xc7b49c); const p = [[0, -1.22], [1.5, -1.22]]; for (let i = 0; i < 6; i++) { p.push([1.62, -1.1 + i * 0.42], [1.62, -0.92 + i * 0.42], [1.5, -0.85 + i * 0.42]); } p.push([1.35, 1.6], [0.8, 1.98], [0.5, 2.02], [0.5, 2.26], [0, 2.3]); b.add(G.geo.lathe(p, 20), { c }); m.blue = [b.build(), 'gloss']; }
    { const b = B(); b.box(4.6, 2.5, 4.4, 0, -0.45, 0, 0xffffff); for (let i = 0; i < 12; i++) { b.box(0.14, 2.5, 0.1, -2.1 + i * 0.382, -0.45, 2.23, 0xd2d2d2); b.box(0.1, 2.5, 0.14, (i % 2 ? 1 : -1) * 2.33, -0.45, -2 + i * 0.36, 0xd2d2d2); } for (let i = 0; i < 14; i++) b.box(0.36, 0.14, 5.1, -2.5 + i * 0.385, 1.0 + (i / 13) * 0.55, 0, i % 2 ? 0xdedede : 0xffffff, [0, 0, 0.11]); b.box(1.3, 0.9, 0.08, -0.9, -0.2, 2.3, 0xffd58a, [0, 0, 0], 1.8); b.box(0.9, 1.9, 0.08, 1.2, -0.75, 2.3, 0x6b4a34); m.shack = [b.build(), 'matte', [0x4fae86, 0xc65a42, 0x5b93c4, 0xb9b3a6, 0xd9a64a]]; }
    { const b = B(SW); b.box(0.2, 4.6, 0.2, -1.9, -0.2, -0.35, 0x6d6158).box(0.2, 4.6, 0.2, 1.9, -0.2, -0.35, 0x6d6158).box(0.14, 3.4, 0.14, -1.9, -1.2, -1.1, 0x6d6158, [0.42, 0, 0]).box(0.14, 3.4, 0.14, 1.9, -1.2, -1.1, 0x6d6158, [0.42, 0, 0]).box(5.6, 0.14, 0.7, 0, -0.75, 0.2, 0x857565); b.box(5.5, 2.95, 0.2, 0, 0.95, -0.15, 0x5b4a40); b.quad([-2.65, -0.42, 0], [2.65, -0.42, 0], [2.65, 2.32, 0], [-2.65, 2.32, 0], 0xffffff, [0.5, 0.75, 0.75, 1]); for (let i = 0; i < 4; i++) b.box(0.12, 0.12, 0.9, -2 + i * 1.33, 2.5, 0.4, 0x4a4038).ball(0.17, -2 + i * 1.33, 2.45, 0.85, 0xfff0c0, [1, 1, 1], 2.4); m.board = [b.build(), 'sign', null, (t) => [(Math.floor(t * 8) % 2) * 0.25, -Math.floor(Math.floor(t * 8) / 2) * 0.25]]; }
    { const b = B(SW); b.box(1.5, 5.3, 0.36, 0, 0, 0, 0xf1ead8); b.quad([-0.68, -2.55, 0.2], [0.68, -2.55, 0.2], [0.68, 2.55, 0.2], [-0.68, 2.55, 0.2], 0xffffff, [0, 0.5, 0.0625, 1]); b.quad([0.68, -2.55, -0.2], [-0.68, -2.55, -0.2], [-0.68, 2.55, -0.2], [0.68, 2.55, -0.2], 0xffffff, [0, 0.5, 0.0625, 1]); b.box(1.2, 0.12, 0.12, 0.9, 1.9, 0, 0x4a4038).box(1.2, 0.12, 0.12, 0.9, -1.9, 0, 0x4a4038); m.sign = [b.build(), 'sign', null, (t) => { const i = Math.floor(t * 16); return [(i % 8) * 0.0625, i > 7 ? -0.5 : 0]; }]; }
    { const b = B(); b.add(G.geo.lathe([[0, -0.72], [0.42, -0.7], [0.75, -0.4], [0.86, 0], [0.75, 0.4], [0.42, 0.7], [0, 0.72]], 12), { c: 0xff4a28 }); for (let i = 0; i < 6; i++) b.add(G.geo.tor, { p: [0, 0, 0], r: [0, (i / 6) * 3.14, 0], s: [0.87, 0.74, 0.4], c: 0xffb04a }); b.cyl(0.36, 0.16, 0, 0.74, 0, 0xffc94a).cyl(0.36, 0.16, 0, -0.74, 0, 0xffc94a).cyl(0.05, 0.5, 0, -1.02, 0, 0xffc94a); m.lantern = [b.build(), 'lamp']; }
    { const b = B(); b.cyl(0.08, 2.6, -1.8, 0, 0, 0x8fa0a8).cyl(0.08, 2.6, 1.8, 0, 0, 0x8fa0a8).box(3.7, 0.06, 0.06, 0, 1.15, 0.35, 0xb0b8bc).box(3.7, 0.06, 0.06, 0, 1.15, -0.35, 0xb0b8bc); const cl = [0xffffff, 0xf26d5f, 0x4e9ed8, 0xffd35c, 0xf7a7c0, 0x6cc08a]; for (let i = 0; i < 5; i++) { const x = -1.4 + i * 0.7, z = i % 2 ? 0.35 : -0.35; b.box(0.55, 0.95, 0.07, x, 0.62, z, cl[i]); if (i % 2) b.box(0.24, 0.3, 0.07, x - 0.36, 0.92, z, cl[i], [0, 0, 0.6]).box(0.24, 0.3, 0.07, x + 0.36, 0.92, z, cl[i], [0, 0, -0.6]); else b.box(0.2, 0.7, 0.07, x - 0.15, -0.1, z, cl[i]).box(0.2, 0.7, 0.07, x + 0.15, -0.1, z, cl[i]); } b.box(1.5, 1.3, 0.05, -0.9, 0.45, -0.38, 0xfff0d8); m.wash = [b.build(), 'matte']; }
    { const b = B(); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(0.18, 1.2, 0.18, x * 1.4, -1.1, z * 1.1, 0x8a6a48); b.box(3.4, 1.7, 2.7, 0, 0.3, -0.05, 0xc98a4e); b.box(3.0, 1.3, 0.1, 0, 0.3, 1.32, 0x3a2a20); for (let i = 0; i < 9; i++) b.box(0.07, 1.3, 0.07, -1.4 + i * 0.35, 0.3, 1.4, 0xf0e0c0); b.box(3.9, 0.16, 1.8, 0, 1.45, 0.75, 0xd8513c, [0.42, 0, 0]).box(3.9, 0.16, 1.8, 0, 1.45, -0.8, 0xb8402e, [-0.42, 0, 0]); for (const x of [-0.8, 0.1, 0.9]) b.ball(0.26, x, -0.1, 1.5, 0xd8dce4, [0.8, 1, 1.2]).ball(0.14, x, 0.2, 1.66, 0x7d8ca0); m.coop = [b.build(), 'matte']; }
    { const b = B(); b.add(G.geo.lathe([[0, -3.1], [1.35, -3.1], [1.42, -3.0], [1.95, 1.6]], 22), { c: 0xd9a066 }); b.add(G.geo.lathe([[1.98, 1.6], [2.1, 1.65], [2.1, 1.85], [1.9, 1.95], [1.7, 2.35], [1.1, 2.72], [0.34, 2.82]], 22), { c: 0xfff2e2 }); for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283 + j * 0.3, r = 1.42 + j * 0.06; b.ball(0.3, Math.cos(a) * r, -2.72 + j * 0.5, Math.sin(a) * r, 0x2a1712); } b.cyl(0.27, 3.6, 0.3, 2.2, 0, 0xff6f91, [0, 0, -0.16]); b.add(G.geo.lathe([[1.62, -1.35], [1.86, 0.65]], 22), { c: 0xffffff }); for (const s of [-1, 1]) b.ball(0.15, s * 0.55, -0.1, 1.78, 0x2a1712); b.box(0.5, 0.1, 0.1, 0, -0.42, 1.76, 0x2a1712); for (const s of [-1, 1]) b.ball(0.2, s * 0.95, -0.35, 1.58, 0xff9aa8, [1, 0.6, 0.4]); m.tea = [b.build(), 'gloss']; }
    { const b = B(); for (let j = 0; j < 17; j++) { const y = -4.1 + j * 0.48, r = 1.55 - j * 0.032; b.add(G.geo.hex, { p: [0, y, 0], s: [r, 0.44, r], c: j % 2 ? 0xb4573a : 0xc4694a, r: [0, j * 0.2, 0] }); } b.cyl(1.32, 0.35, 0, 3.95, 0, 0x8a3e2a).cyl(1.32, 0.2, 0, 2.9, 0, 0xf4ead8).cyl(0.7, 0.05, 0, 4.14, 0, 0x201512); m.stack = [b.build(), 'matte']; }
    { const b = B(); b.box(5.6, 2.55, 2.5, 0, 0, 0, 0xffffff); for (let i = 0; i < 13; i++) for (const z of [-1.28, 1.28]) b.box(0.18, 2.2, 0.08, -2.5 + i * 0.417, 0, z, 0xd8d8d8); for (const x of [-2.75, 2.75]) for (const z of [-1.2, 1.2]) b.box(0.2, 2.66, 0.2, x, 0, z, 0xc4c4c4); b.box(1.5, 0.7, 0.05, 0.6, 0.35, 1.34, 0xfff6e0); m.crate = [b.build(), 'matte', [0xd6503a, 0x2f7fb8, 0xe2a63a, 0x3f9a74, 0xc9c4b8]]; }
    { const b = B(), pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14, y = -3.2 + u * 6.4; pts.push([Math.max(0.001, 1.25 * Math.pow(Math.sin(Math.PI * (0.06 + u * 0.88)), 0.42)), y]); } const g = G.geo.lathe(pts, 18), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) + 0.05 * y * y - 0.2); } b.add(g, { c: 0x3f9a34 }); for (let i = 0; i < 60; i++) { const u = 0.08 + 0.84 * ((i * 0.618) % 1), a = i * 2.4, y = -3.2 + u * 6.4, r = 1.25 * Math.pow(Math.sin(Math.PI * (0.06 + u * 0.88)), 0.42); b.ball(0.13, Math.cos(a) * r + 0.05 * y * y - 0.2, y, Math.sin(a) * r, 0x8cc84a); } for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28; b.box(0.1, 5, 0.08, Math.cos(a) * 1.2 - 0.1, 0, Math.sin(a) * 1.2, 0x62b443); } b.cyl(0.16, 0.7, 0.35, 3.4, 0, 0x6f8a2c, [0, 0, -0.4]).box(2.7, 0.75, 2.4, 0.3, -3.1, 0, 0xc0905a).box(2.9, 0.16, 2.6, 0.3, -2.8, 0, 0x8a6038); for (let i = 0; i < 5; i++) b.ball(0.35, 0.55 + Math.cos(i * 1.257) * 0.35, 3.75, Math.sin(i * 1.257) * 0.35, 0xffd23a, [1, 0.35, 1]); m.cuke = [b.build(), 'gloss']; }
    { const b = B(); b.box(3.2, 0.5, 3, 0, -1.75, 0, 0x7a6a5a); for (const s of [-1, 1]) b.box(0.35, 2.8, 1.6, s * 1.4, -0.4, 0, 0xffc62e).box(0.37, 0.4, 1.62, s * 1.4, -0.2, 0, 0x2a2522).cyl(1.35, 0.2, s * 1.1, 0.1, 0, 0xd8482e, [0, 0, 1.571]); b.cyl(0.95, 2.1, 0, 0.1, 0, 0xe8d6a8, [0, 0, 1.571]); for (let i = 0; i < 6; i++) b.add(G.geo.tor, { p: [-0.85 + i * 0.34, 0.1, 0], r: [0, 1.571, 0], s: [1.02, 1.02, 1.4], c: 0xcdb27a }); b.cyl(0.12, 1.2, 1.9, 0.5, 0, 0x7a7f84).ball(0.28, 1.9, 1.1, 0, 0xd8482e); m.winch = [b.build(), 'gloss']; }
    { const b = B(); b.ball(1.35, 0, 0, 0, 0x2a1510).ball(0.3, -0.5, 0.95, 0.75, 0xffe8d0, [1, 1, 1], 1.6); m.pearl = [b.build(), 'gloss']; }
    // 路口的大東西。有些是上面那些放大，重新對準中心
    const fit = (k, from, w) => { const g = m[from][0].clone(), K = G.KINDS[k]; g.computeBoundingBox(); const q = g.boundingBox, sy = K.h / (q.max.y - q.min.y), sx = w ? w[0] / (q.max.x - q.min.x) : sy, sz = w ? w[1] / (q.max.z - q.min.z) : sy; g.translate(0, -(q.min.y + q.max.y) / 2, 0); g.scale(sx, sy, sz); g.computeVertexNormals(); m[k] = [g, ...m[from].slice(1)]; };
    fit('big', 'tower'); { // 被拍過的水塔：朝鏡頭那面整塊凹進去，旁邊擠出皺摺
      const g = m.big[0].clone(), P = g.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const d = Math.hypot(x * 0.9, y - 0.9) / 2.5, f = Math.max(0, 1 - d * d); if (z > -0.6) z -= f * (z + 1.2) * 0.95; const w = Math.max(0, 1 - Math.abs(d - 1) * 2.4); z += w * 0.35 * Math.sin(x * 4 + y * 3); x *= 1 + w * 0.07 + f * 0.1; y += Math.sin(x * 1.7) * 0.22 * (y > 0 ? 1 : 0); x += y * 0.07; P.setXYZ(i, x, y, z); } g.computeVertexNormals(); m.bigD = [g, ...m.big.slice(1)]; } fit('box', 'crate', [7.3, 5.4]); fit('cuke', 'cuke'); fit('winch', 'winch'); fit('tea', 'tea', [6.3, 6.3]);
    const PW = G.tex.PINW;
    // 里長立牌：照著人形裁出來的厚木板
    { const s = new THREE.Shape(); s.moveTo(-2.15, -4.3); s.lineTo(-2.3, -0.4); s.quadraticCurveTo(-2.25, 0.75, -1.1, 0.95); s.quadraticCurveTo(-1.75, 1.7, -1.72, 2.9); s.quadraticCurveTo(-1.6, 4.65, 0, 4.7); s.quadraticCurveTo(1.6, 4.65, 1.72, 2.9); s.quadraticCurveTo(1.75, 1.7, 1.1, 0.95); s.quadraticCurveTo(2.25, 0.75, 2.3, -0.4); s.lineTo(2.15, -4.3); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 8 }), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { if (Math.abs(N.getZ(i)) > 0.5) U.setXY(i, ((P.getX(i) + 2.4) / 4.8) * 0.3125, 1 - ((4.7 - P.getY(i)) / 9.4) * 0.9179); else U.setXY(i, 0.9975, 0.0025); } g.translate(0, 0, -0.3); const b = B(PW); b.add(g, { c: 0xffffff, uv: [0, 0, 1, 1] }); b.box(5, 0.5, 2.4, 0, -4.45, 0, 0x8a5a34).box(0.4, 5, 0.4, 0, -2.4, -0.9, 0x8a5a34, [0.3, 0, 0]); m.pin = [b.build(), 'pin', null, (t) => [Math.min(2, Math.floor(t * 3)) * 0.3125, 0]]; }
    // 瓦斯桶
    { const b = B(PW); b.add(G.geo.lathe([[0, -3.6], [1.9, -3.6], [2.25, -3.2], [2.3, -2.7], [2.3, 0.9], [2.1, 1.7], [1.5, 2.25], [0.7, 2.45], [0, 2.45]], 24), { c: 0xe2452e }); b.cyl(2.34, 0.5, 0, -2.7, 0, 0xf4f0e6).cyl(2.34, 0.3, 0, 0.95, 0, 0xf4f0e6).box(4.7, 0.4, 4.4, 0, -3.35, 0, 0x2f7fb8); for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) b.cyl(0.5, 0.35, s * 2.2, -3.2, z, 0x231f1e, [0, 0, 1.571]); b.add(new THREE.CylinderGeometry(1.55, 1.55, 1.1, 18, 1, true, 0.5, 5.3), { p: [0, 3.0, 0], c: 0xf4f0e6 }).add(new THREE.CylinderGeometry(1.48, 1.48, 1.1, 18, 1, true, 0.5, 5.3).scale(-1, 1, 1), { p: [0, 3.0, 0], c: 0xb8b0a8 }); b.cyl(0.4, 1, 0, 2.9, 0, 0xd8b040).cyl(0.65, 0.3, 0, 3.4, 0, 0x2f9a6e); for (const a of [0, 2.094, 4.189]) { const c = new THREE.CylinderGeometry(2.33, 2.33, 2.5, 8, 1, true, -0.62, 1.24); b.add(c, { p: [0, -0.85, 0], r: [0, a, 0], c: 0xffffff, uv: [0.64, 0.004, 0.86, 0.078] }); } m.gas = [b.build(), 'pin']; }
    // 宣傳車：車頂一塊超大看板
    { const b = B(PW); for (const x of [-2.3, 2.3]) for (const z of [-1.4, 1.4]) b.cyl(0.85, 0.5, x, -4.05, z, 0x231f1e, [1.571, 0, 0]); b.box(7, 1.5, 3, 0, -3.1, 0, 0xf4f0e6).box(1.9, 1.5, 2.9, 2.5, -1.8, 0, 0xf4f0e6).box(1.2, 0.95, 3.0, 2.75, -1.7, 0, 0x33424c).box(4.4, 0.4, 3.1, -1, -2.3, 0, 0x3b8f6a); b.box(6.6, 5.6, 0.5, -0.1, 1.55, 0, 0x5b4a40); b.quad([-3.3, -1.15, 0.27], [3.1, -1.15, 0.27], [3.1, 4.25, 0.27], [-3.3, 4.25, 0.27], 0xffffff, [0.3135, 0.595, 0.624, 1]); b.quad([3.1, -1.15, -0.27], [-3.3, -1.15, -0.27], [-3.3, 4.25, -0.27], [3.1, 4.25, -0.27], 0xffffff, [0.3135, 0.595, 0.624, 1]); for (const x of [-2.6, 2.4]) b.add(G.geo.cone, { p: [x, 4.6, 0.6], r: [-1.571, 0, 0], s: [0.75, 1.3, 0.75], c: 0xffd23a }); m.van = [b.build(), 'pin']; }
    // 小貨車：藍色車斗，載滿高麗菜
    { const b = B(), c = 0x2f74c0; for (const x of [-1.6, 1.6]) for (const z of [-2.5, 2.4]) b.cyl(0.85, 0.6, x, -2.05, z, 0x231f1e, [0, 0, 1.571]).cyl(0.42, 0.66, x, -2.05, z, 0xc8ccd0, [0, 0, 1.571]); b.box(3.7, 0.5, 8, 0, -1.55, 0, 0x2a3038);
      b.box(3.8, 2.4, 2.5, 0, -0.35, -2.65, c).box(3.5, 1.5, 2.1, 0, 1.5, -2.5, c).box(3.3, 1.0, 2.2, 0, 1.45, -2.5, 0x263540).box(3.7, 0.22, 2.4, 0, 2.3, -2.5, 0xf4f0e6).box(3.84, 0.3, 2.54, 0, -0.3, -2.65, 0xf4f0e6);
      b.box(3.9, 0.3, 5.1, 0, -1.1, 1.35, c); for (const s of [-1, 1]) b.box(0.22, 1.5, 5.1, s * 1.85, -0.3, 1.35, c).box(0.26, 0.22, 5.1, s * 1.85, 0.1, 1.35, 0xf4f0e6); b.box(3.9, 1.5, 0.22, 0, -0.3, 3.85, c).box(1.7, 0.55, 0.06, 0, -0.35, 3.99, 0xf4f0e6); for (const s of [-1, 1]) b.box(0.5, 0.4, 0.1, s * 1.45, -1.35, 3.98, 0xff4030, [0, 0, 0], 1.6);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 9 - j * 3; i++) { const w = 3 - (j > 1 ? 1 : 0), x = ((i % w) - (w - 1) / 2) * 1.12, z = 1.3 + (Math.floor(i / w) - (3 - j - 1) / 2) * 1.5; b.ball(0.82, x + (j % 2) * 0.12, 0.45 + j * 0.92, z, i % 2 ? 0xa8d86a : 0x86c24e, [1, 0.86, 1]).ball(0.5, x, 0.8 + j * 0.92, z + 0.35, 0xd6f0a0, [1, 0.7, 1]); }
      m.truck = [b.build(), 'gloss']; }
    // 街邊的水塔維修平台：水泥地台、鋼柱、管線和防撞柱。
    {
      const b = B(), concrete = 0xb8b7a9, steel = 0x53636a, deck = 0x88989a, pipe = 0x3b7a94;
      b.box(8.8, 0.42, 11.1, 0, -1.89, 0, concrete);
      b.box(8.2, 0.38, 10.6, 0, 1.91, 0, deck);
      for (const x of [-3.6, 3.6]) for (const z of [-4.5, 4.5]) {
        b.box(.56, 3.62, .56, x, -.06, z, steel);
        b.box(.82, .18, .82, x, -1.58, z, concrete);
      }
      for (const z of [-4.5, 4.5]) {
        b.box(7.7, .36, .36, 0, 1.52, z, steel);
        b.box(7.7, .22, .22, 0, -.7, z, steel);
        for (const dir of [-1, 1]) b.box(3.9, .16, .16, dir * 1.78, .65, z, steel, [0, 0, dir * .62]);
      }
      for (const x of [-3.6, 3.6]) b.box(.34, .36, 9.4, x, 1.52, 0, steel);
      for (let i = 0; i < 10; i++) b.box(.08, .05, 10.4, -3.85 + i * .85, 2.09, 0, 0x65787d);
      // 樓梯可從人行道側上去，管線沿外側下行。
      for (let i = 0; i < 9; i++) b.box(.88, .18, .48, -3.25, -1.52 + i * .39, -2.15 + i * .48, steel);
      b.box(.09, 4.9, .09, -3.78, -.15, -.15, steel, [-.88, 0, 0]);
      b.box(.09, 4.9, .09, -2.72, -.15, -.15, steel, [-.88, 0, 0]);
      b.cyl(.22, 3.2, -1.65, -.04, 3.55, pipe).cyl(.22, 3.1, -.1, -1.1, 3.55, pipe, [0, 0, Math.PI / 2]);
      b.box(2.1, 1.35, 1.75, -1, -.9, 2.6, 0x526b72).cyl(.55, .18, -.9, -.2, 3.5, 0xc48146, [Math.PI / 2, 0, 0]);
      for (const z of [-4.95, 4.95]) for (const x of [-3.9, 3.9]) {
        b.cyl(.21, 1.1, x, -1.1, z, 0xf4b83e);
        b.cyl(.22, .22, x, -1.1, z, 0x2c3030);
      }
      m.shed = [b.build(), 'matte'];
    }
    // 更透空的地方水塔支架：中央只有支撐柱與水管，從側面仍看得到街道。
    {
      const b = B(), concrete = 0xc5c0b0, steel = 0x58727b, rail = 0x95a8ab, pipe = 0x24728e;
      b.box(6.9,.32,8.6,0,-1.94,0,concrete);
      b.box(6.4,.28,7.4,0,1.94,0,rail);
      for (const x of [-2.6,2.6]) for (const z of [-3.0,3.0]) {
        b.box(.34,3.72,.34,x,-.04,z,steel);
        b.box(.65,.18,.65,x,-1.73,z,concrete);
      }
      for (const z of [-3,3]) {
        b.box(5.6,.17,.22,0,1.68,z,steel);
        b.box(3.65,.13,.13,-1.3,-.08,z,steel,[0,0,-.77]);
        b.box(3.65,.13,.13,1.3,-.08,z,steel,[0,0,.77]);
      }
      for(const x of [-2.6,2.6]) b.box(.18,.23,6.4,x,1.68,0,steel);
      b.cyl(.21,3.66,-1.65,-.08,2.4,pipe).cyl(.21,2.3,-.5,-1.54,2.4,pipe,[0,0,Math.PI/2]);
      b.box(1.4,.72,1.15,-.1,-1.49,2.4,steel).cyl(.45,.14,.65,-.75,2.4,0xe5a351,[0,0,Math.PI/2]);
      // 細薄維修梯留在背後，減少正面遮擋。
      for(const z of [-2.6,-1.98]) b.box(.09,3.9,.09,-2.88,0,z,rail);
      for(let y=-1.7;y<1.8;y+=.36) b.box(.1,.08,.64,-2.91,y,-2.29,rail);
      for(const x of [-3.05,3.05]) for(const z of [-3.9,3.9]) b.cyl(.17,.82,x,-1.38,z,0xefba42);
      m.shedOpen = [b.build(),'matte'];
    }
    // 柵欄：一節一節紅白條，中間掛牌子
    { const b = B(PW); b.box(1.4, 6.6, 1.4, 0, -1.9, 0, 0xffc62e).box(1.5, 0.6, 1.5, 0, -0.6, 0, 0x2a2522); for (let i = 0; i < 8; i++) b.box(1.36, 1.15, 0.7, 1.2 + i * 1.36, 0, 0, i % 2 ? 0xfffaf0 : 0xe2352a); m.arm = [b.build(), 'pin']; }
    return m;
  };

  // ── 街道：每 35 公尺一塊
  G.buildTown = function* (town, tx) {
    const R = G.rng(town.seed * 31 + 5), rr = (a, b) => a + (b - a) * R(), pick = (a) => a[Math.floor(R() * a.length)], CH = 35, N = 23, S0 = -70, CELL = G.tex.CELL;
    const chunks = [...Array(N)].map(() => new G.Builder()), at = (s) => chunks[Math.max(0, Math.min(N - 1, Math.floor((s - S0) / CH)))];
    const wallC = [0xffe9cf, 0xf6cfae, 0xe9d6c8, 0xf3b9a2, 0xfff0d6, 0xf0c8a0, 0xd8e2da, 0xe8dccf], roofC = [0xffffff, 0xffe2d0, 0xf2ead8, 0xe8f2ff], awn = [0xe24a36, 0x2f9a6e, 0xf2b632, 0x3b7fc4, 0xf08a3a];
    // 一棟方塊房子。sx 面向街的方向
    const house = (b, x0, x1, s0, s1, h, o) => {
      const z0 = -s1, z1 = -s0, col = wallC[o.style % 8], cell = CELL(o.face), low = o.low || 0, f = [cell[0], cell[1], cell[2], cell[1] + (cell[3] - cell[1]) * Math.min(1, (h - low) / 7.4)];
      const L = x0, Rr = x1; // 面街那面貼窗戶，其他面用同色牆
      b.quad([L, low, z0], [L, low, z1], [L, h, z1], [L, h, z0], col, f, o.k); b.quad([Rr, low, z1], [Rr, low, z0], [Rr, h, z0], [Rr, h, z1], col, f, o.k);
      b.quad([L, 0, z1], [Rr, 0, z1], [Rr, h, z1], [L, h, z1], col, o.side ? f : null, o.side ? 1 : 0.62); b.quad([Rr, 0, z0], [L, 0, z0], [L, h, z0], [Rr, h, z0], col, o.side ? f : null, 0.6);
      if (low) { const sh = CELL(8 + Math.floor(o.seed * 4)); const X = x0 > 0 ? L : Rr, a = x0 > 0 ? z0 : z1, e = x0 > 0 ? z1 : z0; b.quad([X, 0, a], [X, 0, e], [X, low, e], [X, low, a], 0xffffff, sh); }
      const rc = CELL(12 + o.roof); b.quad([L, h, z1], [Rr, h, z1], [Rr, h, z0], [L, h, z0], pick(roofC), rc);
      const p = 0.24, ph = o.para == null ? 0.85 : o.para; if (ph) { const w = x1 - x0, d = s1 - s0, c = col; b.box(w, ph, p, (x0 + x1) / 2, h + ph / 2, z0 + p / 2, c).box(w, ph, p, (x0 + x1) / 2, h + ph / 2, z1 - p / 2, c).box(p, ph, d, x0 + p / 2, h + ph / 2, (z0 + z1) / 2, c).box(p, ph, d, x1 - p / 2, h + ph / 2, (z0 + z1) / 2, c); }
    };
    let n = 0; const people = [], cars = [], sc = [];
    for (let sd = 0; sd < 2; sd++) { const sg = sd ? 1 : -1;
      for (const L of town.lots[sd]) {
        const b = at((L.s0 + L.s1) / 2), w = L.s1 - L.s0, mid = (L.s0 + L.s1) / 2, z = -mid, h = L.h, HB = L.z === 2, x0 = sg > 0 ? C.street : -C.row, x1 = sg > 0 ? C.row : -C.street;
        const face = HB ? 7 : L.z === 1 && L.style === 5 ? 6 : L.style % 7, roof = HB ? 3 : [0, 1, 2, 0, 2, 1][L.style];
        house(b, x0, x1, L.s0 + 0.05, L.s1 - 0.05, h, { style: L.style + (L.seed > 0.5 ? 2 : 0), face, roof, seed: L.seed, low: 3.7, para: HB ? 0.35 : 0.85 });
        // 雨遮、冷氣、陽台、花盆、樓梯間
        const ax = sg * (C.street - 0.55), ac = pick(awn); b.box(1.5, 0.1, w - 0.5, ax, 3.75, z, ac, [0, 0, sg * 0.28]); if (R() < 0.75) b.box(0.18, 0.95, w * 0.8, sg * (C.street - 0.12), 4.65, z, pick([0xfff2d0, 0xf5c02e, 0xe0402e, 0x2e8c66, 0xf7f2ea]), [0, 0, 0], 1.15);
        for (let k = 0; k < 2; k++) if (R() < 0.6) b.box(0.7, 0.62, 0.95, sg * (C.street - 0.35), rr(5.4, h - 1.6), z + rr(-w / 2 + 1, w / 2 - 1), 0xe8e6de);
        if (!HB && R() < 0.5) { const y = rr(5.8, Math.max(6, h - 3)); b.box(0.9, 0.16, w * 0.62, sg * (C.street - 0.4), y, z, 0xd8c8b4).box(0.08, 0.7, w * 0.62, sg * (C.street - 0.82), y + 0.4, z, pick([0x6fb08c, 0xe8e2d4, 0x8fb8d0])); for (let k = 0; k < 4; k++) b.ball(0.24, sg * (C.street - 0.7), y + 0.9, z + (k - 1.5) * w * 0.14, pick([0x4a9a44, 0x6db04a, 0xf06a8a]), [1, 1, 1]); }
        { const px = sg * (C.street + 5.5); if (R() < 0.8) b.box(1.2, 0.8, 1.5, px, h + 0.42, z + rr(-1.5, 1.5), 0xdedad0); if (R() < 0.6) { b.cyl(0.05, 3.6, px + sg * 0.6, h + 1.8, z + rr(-2, 2), 0x8a8f94); } if (R() < 0.7) for (let k = 0; k < 4; k++) { const gz = z + (k - 1.5) * 0.8; b.box(0.55, 0.45, 0.6, sg * (C.street + 0.75), h + 0.35, gz, 0xc0613e).ball(0.42, sg * (C.street + 0.75), h + 0.85, gz, pick([0x4a9a44, 0x6db04a, 0x8fbf4a, 0xf08aa0]), [1, 1.1, 1]); } b.box(0.1, 0.1, w * 0.8, px + sg * 1.1, h + 0.14, z, 0x9aa4aa); }
        // 後面那排矮一點
        const h2 = h * 0.72, a0 = sg > 0 ? C.row + 0.7 : -C.row - 13, a1 = sg > 0 ? C.row + 13 : -C.row - 0.7; house(b, a0, a1, L.s0 + 0.2, L.s1 - 0.2, h2, { style: (L.style + 3) % 8, face: HB ? 7 : (L.style + 3) % 6, roof: HB ? 3 : (L.style * 7 + 1) % 4, seed: L.seed, para: 0.6 });
        for (let k = 0; k < 3; k++) { const px = sg * rr(C.row + 6.5, C.row + 12), pz = z + rr(-w / 2 + 1, w / 2 - 1), q = R(); if (q < 0.4) { b.add(G.geo.hex, { p: [px, h2 + 1.6, pz], s: [1, 1.8, 1], c: q < 0.24 ? 0xdfe4e8 : 0x3f8fd0 }).box(1.6, 0.7, 1.6, px, h2 + 0.35, pz, 0x9a938a); } else if (q < 0.7) b.box(rr(2, 3.4), 2.1, rr(2, 3.4), px, h2 + 1.05, pz, pick([0x5fae8c, 0xc0634a, 0x6e9cc4, 0xd8c8b0])); else b.box(1.1, 0.8, 1.2, px, h2 + 0.4, pz, 0xe4e0d6); }
        if (mid > 20) { if (R() < 0.8) for (let k = 0, m = 1 + Math.floor(R() * 3); k < m; k++) people.push([sg * rr(C.row + 1.6, C.row + 4), h2 + 0.62, z + rr(-w / 2 + 1, w / 2 - 1), R() < 0.4]); if (R() < 0.35) people.push([sg * rr(C.street - 1.2, C.street - 0.7), 0, z + rr(-2, 2), 0]); }
        for (let k = 0; k * 1.25 < w - 2; k++) { const q = R(); if (q < 0.42) sc.push([sg * rr(C.street - 2.2, C.street - 1.8), z - w / 2 + 1.2 + k * 1.25, sg * 1.57 + rr(-0.25, 0.25) + 3.14]); else if (q > 0.93) { cars.push([sg * (C.street - 2.4), z - w / 2 + 3 + k * 1.25, R() < 0.5 ? 0 : 3.14]); k += 3; } }
        if (++n % 24 === 0) yield;
      } }
    // 更遠的房子，越外面越高一點
    for (const sg of [-1, 1]) for (const [x0, x1] of [[36, 50], [53, 67], [70, 86]]) for (let s = -70; s < 690;) { const w = rr(11, 19); if (R() < 0.9 && !G.STAGES.some((q) => q.id !== 'dock' && s + w > q.s + 52 && s < q.s + 67)) house(at(s + w / 2), sg > 0 ? x0 : -x1, sg > 0 ? x1 : -x0, s + 0.6, s + w - 0.6, rr(6, 13) + (x0 > 60 ? rr(0, 9) : 0), { style: Math.floor(R() * 8), face: Math.floor(R() * 7), roof: Math.floor(R() * 4), seed: R(), para: 0.6, side: 1 }); s += w; }
    yield;
    // 電線桿和電線
    for (const sg of [-1, 1]) for (let s = -60; s < 690; s += 32) { const b = at(s), x = sg * (C.street - 0.35); b.cyl(0.2, 10.6, x, 5.3, -s, 0x9a9088).box(2.0, 0.16, 0.16, x, 9.9, -s, 0x7a7068).box(1.6, 0.16, 0.16, x, 9.0, -s, 0x7a7068).cyl(0.4, 1.1, x - sg * 0.55, 8.3, -s, 0xa8b0b4); for (const [dx, y] of [[-0.8, 10], [0.8, 10], [0.6, 9.1]]) for (let k = 0; k < 6; k++) { const a = k / 6, e = (k + 1) / 6, f = (u) => y - 4 * 0.7 * u * (1 - u), y0 = f(a), y1 = f(e), dz = 32 / 6; b.box(0.07, 0.07, Math.hypot(dz, y1 - y0) + 0.02, x + dx, (y0 + y1) / 2, -s - (a + e) * 16, 0x3a322e, [Math.atan2(y1 - y0, dz), 0, 0]); } }
    // 燈籠串的繩子
    for (const s of G.STAGES.filter((q) => q.s < 450).map((q) => q.s + 63)) for (let k = 0; k < 8; k++) { const f = (u) => 9.65 - (1 - u * u) * 1.6, u0 = -1 + k / 4, u1 = u0 + 0.25, x0 = u0 * (C.street - 0.2), x1 = u1 * (C.street - 0.2); at(s).box(Math.hypot(x1 - x0, f(u1) - f(u0)), 0.07, 0.07, (x0 + x1) / 2, (f(u0) + f(u1)) / 2, -s, 0x4a3020, [0, 0, Math.atan2(f(u1) - f(u0), x1 - x0)]); }
    // 路口：橫的那條路、斑馬線、等紅燈的車
    for (const q of G.STAGES) { if (q.id === 'dock') continue; const b = at(q.s + 59), a = -(q.s + 53.2), e = -(q.s + 65.8); b.quad([-92, 0.03, a], [92, 0.03, a], [92, 0.03, e], [-92, 0.03, e], 0x8d7f86, null, 0.72); for (let x = -90; x < 90; x += 6) if (Math.abs(x) > 13) b.box(3, 0.02, 0.3, x, 0.05, (a + e) / 2, 0xfff2d8); for (let i = 0; i < 11; i++) b.box(1.1, 0.02, 3, -10.5 + i * 2.1, 0.05, a + 2.4, 0xfff2d8); for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) cars.push([sg * (17 + i * 7 + rr(0, 2)), a - 3.4 - (sg > 0 ? 0 : 5.4), 1.571]); }
    // 港口：碼頭、燈塔、起重機
    { const b = at(712); b.quad([-90, 0, -698], [90, 0, -698], [90, 0, -742], [-90, 0, -742], 0xc9b9a6, CELL(14)); b.quad([-90, -3, -742.01], [-90, 0, -742.01], [90, 0, -742.01], [90, -3, -742.01], 0x8a7a6c); for (const sg of [-1, 1]) { b.box(9.5, 3.2, 36, sg * (C.street + 18.75), 1.6, -716.5, 0xd8c6ae); b.quad([sg * (C.street + 18.75) - 4.75, 3.22, -698.5], [sg * (C.street + 18.75) + 4.75, 3.22, -698.5], [sg * (C.street + 18.75) + 4.75, 3.22, -734.5], [sg * (C.street + 18.75) - 4.75, 3.22, -734.5], 0xffffff, CELL(14)); for (let i = 0; i < 9; i++) b.cyl(0.35, 0.9, sg * (C.street + 14.4), 3.6, -700 - i * 4, 0x4a4440); }
      b.add(G.geo.lathe([[0, 0], [3, 0], [2.2, 15], [2.6, 15.2], [2.6, 16], [1.6, 16], [1.6, 18.6], [2, 18.8], [0, 21]], 16), { p: [44, 0, -745], c: 0xf6efe2 }); for (let i = 0; i < 3; i++) b.cyl(2.9 - i * 0.26, 2, 44, 3 + i * 5, -745, 0xd8452e); b.cyl(1.5, 2, 44, 17.4, -745, 0xffe08a, [0, 0, 0], 2.4);
      for (const [x, z] of [[-46, -716], [-70, -722]]) { for (const [a, d] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) b.box(0.9, 26, 0.9, x + a, 13, z + d, 0xe2663a); b.box(11, 1.4, 1.4, x, 25, z + 4, 0xe2663a).box(11, 1.4, 1.4, x, 25, z - 4, 0xe2663a).box(1.6, 1.6, 44, x, 27, z - 12, 0xe2663a).box(3, 3, 4, x, 24, z - 18, 0xf4ead8); } }
    yield;
    const g = new THREE.Group(), list = []; for (let i = 0; i < N; i++) { if (!chunks[i].i.length) continue; const m = new THREE.Mesh(chunks[i].build(), G.M.town); m.castShadow = m.receiveShadow = true; m.userData.s = S0 + i * CH; list.push(m); g.add(m); chunks[i] = null; if (i % 6 === 5) yield; }
    const rd = new THREE.PlaneGeometry(C.street * 2, 772, 1, 1); rd.rotateX(-Math.PI / 2); rd.translate(0, 0.01, -314); const uv = rd.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (772 / 15.2)); const road = new THREE.Mesh(rd, new THREE.MeshLambertMaterial({ map: tx.road })); road.receiveShadow = true; g.add(road);
    const gd = new THREE.Mesh(new THREE.PlaneGeometry(400, 780).rotateX(-Math.PI / 2).translate(0, -0.05, -310), new THREE.MeshLambertMaterial({ color: 0x8a7466 })); gd.receiveShadow = true; g.add(gd);
    // 路口的大東西旁邊不停車、不站人，才不會疊在一起
    const big = town.props.filter((p) => p.side === 3 && !p.spare && p.k !== 'arm'), clr = (x, s, r) => !big.some((p) => p.k === 'shed' ? s > p.s - 7.5 && s < p.s + 7.5 : Math.abs(s - p.s) < p.r + r && (p.k === 'van' || Math.abs(x - p.x) < p.r + r));
    return { g, list, people: people.filter((p) => p[1] > 0 || clr(p[0], -p[2], 0.8)), cars: cars.filter((p) => clr(p[0], -p[1], 2.6)), sc: sc.filter((p) => clr(p[0], -p[1], 1)) };
  };

  G.scooterGeo = () => { const b = new G.Builder(); for (const z of [-0.62, 0.62]) b.cyl(0.28, 0.16, 0, 0.28, z, 0x231f1e, [0, 0, 1.571]); b.box(0.36, 0.2, 0.9, 0, 0.42, 0, 0xffffff).box(0.42, 0.34, 0.72, 0, 0.62, 0.38, 0xffffff).box(0.36, 0.12, 0.7, 0, 0.84, 0.36, 0x2a2422).box(0.4, 0.72, 0.16, 0, 0.72, -0.5, 0xffffff, [0.2, 0, 0]).box(0.7, 0.07, 0.07, 0, 1.12, -0.42, 0x2a2422).ball(0.1, 0, 0.98, -0.62, 0xfff2c8, [1, 1, 1], 1.6); return b.build(); };
  G.carGeo = () => { const b = new G.Builder(); b.box(1.75, 0.62, 4.1, 0, 0.62, 0, 0xffffff).box(1.55, 0.6, 2.2, 0, 1.2, 0.15, 0x3a4048).box(1.5, 0.1, 1.9, 0, 1.52, 0.15, 0xffffff); for (const x of [-0.8, 0.8]) for (const z of [-1.3, 1.3]) b.cyl(0.34, 0.24, x, 0.34, z, 0x1f1c1c, [0, 0, 1.571]); for (const x of [-0.6, 0.6]) b.box(0.36, 0.16, 0.06, x, 0.72, -2.06, 0xfff2c8, [0, 0, 0], 1.6).box(0.36, 0.16, 0.06, x, 0.72, 2.06, 0xff4030, [0, 0, 0], 1.3); return b.build(); };
  G.personGeo = () => { const b = new G.Builder(); b.box(0.5, 0.75, 0.32, 0, 0.42, 0, 0x4a4f66).box(0.62, 0.72, 0.38, 0, 1.12, 0, 0xffffff).ball(0.32, 0, 1.78, 0, 0xf0c39c).ball(0.33, 0, 1.86, 0.05, 0x3a2a22, [1, 0.8, 1]).box(0.15, 0.7, 0.15, -0.42, 1.75, 0, 0xf0c39c, [0, 0, 0.35]).box(0.15, 0.7, 0.15, 0.42, 1.75, 0, 0xf0c39c, [0, 0, -0.35]); return b.build(); };
  G.pleaGeo = () => { const g = new THREE.PlaneGeometry(2.3, 2.3); g.translate(0, 3.35, 0); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.25, 0.5 + u.getY(i) * 0.5); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(u.count * 3).fill(1), 3)); return g; };
  G.inst = (geo, mat, list, f) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), o = new THREE.Object3D(); list.forEach((q, i) => { o.scale.setScalar(1); o.rotation.set(0, 0, 0); f(o, q, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.count = list.length; m.frustumCulled = false; m.castShadow = true; return m; };

  // 無人機、紙箱、魚
  G.droneGeo = () => { const b = new G.Builder(); b.ball(1.25, 0, 0, 0, 0xf4f6fa, [1.25, 0.6, 1.25]).box(2.7, 0.26, 2.0, 0, 0, 0, 0x2b57a8).ball(0.5, 0, -0.5, -0.8, 0x1c2430); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(2.4, 0.2, 0.26, x * 1.45, 0.12, z * 1.45, 0x3a4048, [0, x * z > 0 ? -0.785 : 0.785, 0]).cyl(0.2, 0.5, x * 2.2, 0.3, z * 2.2, 0x3a4048); for (const [x, c] of [[-0.7, 0xff3020], [0.7, 0x3070ff]]) b.ball(0.34, x, 0.72, 0, c, [1.2, 1, 1], 2.6); return b.build(); };
  G.boxModel = () => { const [c, x] = [document.createElement('canvas')].map((c) => { c.width = 512; c.height = 256; return [c, c.getContext('2d')]; })[0]; x.fillStyle = '#c99559'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${i % 2 ? '255,225,170' : '90,50,20'},.07)`; x.fillRect(0, (i * 37) % 256, 512, 2); } x.fillStyle = 'rgba(240,215,160,.75)'; x.fillRect(0, 0, 512, 34); x.fillStyle = '#7a3a1c'; x.font = G.F(86); x.textAlign = 'center'; x.fillText(MGI18N.t('box.favorite'), 256, 128); x.font = G.F(44); x.fillText(MGI18N.t('box.up'), 256, 200); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshLambertMaterial({ map: t }), n = new THREE.MeshLambertMaterial({ color: 0xb98348, side: THREE.DoubleSide }), g = new THREE.Group(), W = 13, H = 7.5, D = 11; const add = (w, h, d, px, py, pz, M, r = [0, 0, 0]) => { const q = new THREE.Mesh(G.geo.box, M); q.scale.set(w, h, d); q.position.set(px, py, pz); q.rotation.set(...r); q.castShadow = q.receiveShadow = true; g.add(q); return q; }; add(W, H, 0.3, 0, H / 2, D / 2, m); add(W, H, 0.3, 0, H / 2, -D / 2, m); add(0.3, H, D, W / 2, H / 2, 0, n); add(0.3, H, D, -W / 2, H / 2, 0, n); add(W, 0.2, 4.4, 0, H + 0.9, D / 2 + 1.9, n, [0.45, 0, 0]); add(W, 0.2, 4.4, 0, H + 0.9, -D / 2 - 1.9, n, [-0.45, 0, 0]); add(4.4, 0.2, D, W / 2 + 1.9, H + 0.9, 0, n, [0, 0, -0.45]); add(4.4, 0.2, D, -W / 2 - 1.9, H + 0.9, 0, n, [0, 0, 0.45]); return g; };

  // 虱目魚氣球：長 38 公尺，頭朝左
  G.fishGeo = () => {
    const nu = 48, nv = 28, p = [], c = [], ix = [], A = new THREE.Color(), up = new THREE.Color(0x4f86a8), md = new THREE.Color(0xdfeaf0), bl = new THREE.Color(0xfff7ec), ln = new THREE.Color(0xf2b24a);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, a = (j / nv) * 6.2832, r = 6.6 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)) + 0.0001, 0.7) * (1 - 0.28 * u) + 0.9 * u * u * (1 - u) * 2, seam = 1 - 0.025 * Math.pow(Math.abs(Math.cos(a * 7)), 12); const y = Math.sin(a) * r * seam * 1.06, z = Math.cos(a) * r * 0.62 * seam; p.push(-17 + u * 30, y, z); const h = Math.sin(a); if (h > 0.15) A.copy(md).lerp(up, Math.min(1, (h - 0.15) * 1.5)); else A.copy(md).lerp(bl, Math.min(1, -h + 0.15)); if (u > 0.2 && u < 0.9 && Math.abs(h) < 0.09) A.copy(ln); if (u < 0.2 && h < 0.7) A.lerp(bl, 0.5); c.push(A.r, A.g, A.b); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; ix.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals();
    const b = new G.Builder(); b.add(g, { c: 0xffffff }); for (let i = 0; i < c.length; i++) b.c[i] = c[i];
    const fin = (pts, col, th = 0.5) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) s.quadraticCurveTo(...pts[i]); const e = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 2, curveSegments: 8 }); e.translate(0, 0, -th / 2); b.add(e, { c: col }); };
    fin([[11.5, 0], [16, 3, 22, 10.5], [18, 3, 16.5, 0], [18, -3, 22, -10.5], [16, -3, 11.5, 0]], 0x5a93b4); fin([[-3, 6], [0, 13.5, 5, 11.5], [3.5, 8.5, 5.5, 5.4]], 0x5a93b4); fin([[4, -4.6], [6, -8.5, 9.5, -8], [8, -5.5, 9, -3]], 0x86b0c6); fin([[-7, -4.8], [-6, -9.5, -1.5, -9], [-2.5, -7, -2.5, -5.4]], 0x86b0c6);
    for (const s of [-1, 1]) { b.ball(1.75, -12.6, 1.0, s * 2.55, 0xffffff, [1, 1, 0.5]).ball(1.05, -12.9, 1.0, s * 3.05, 0x16202a, [1, 1, 0.5]).ball(0.36, -13.3, 1.5, s * 3.5, 0xffffff, [1, 1, 0.5], 1.5).ball(1.1, -10.6, -1.7, s * 3.1, 0xffa8a0, [1.2, 0.7, 0.35]); } b.add(G.geo.tor, { p: [-16.6, -0.6, 0], r: [0, 1.571, 0], s: [0.8, 0.8, 3], c: 0xe88a80 });
    return b.build();
  };
})();
