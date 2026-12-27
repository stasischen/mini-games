// 把很多小零件併成一塊的工具。每一片有顏色、貼圖座標、發光多少。
(function () {
  const G = (globalThis.G = globalThis.G || {});
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E3 = new THREE.Euler(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), C3 = new THREE.Color(), N3 = new THREE.Matrix3();
  const WU = 2035 / 2048, WV = 11 / 2048; // 貼圖右下角那塊全白
  // 小零件：每一片有顏色、貼圖座標、發光多少
  G.Builder = class {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.g = []; this.i = []; }
    add(g, o = {}) {
      const { p = [0, 0, 0], r = [0, 0, 0], s = 1, c = 0xffffff, uv = null, k = 1, e = 0 } = o; M4.compose(V.set(...p), Q4.setFromEuler(E3.set(...r)), Array.isArray(s) ? S3.set(...s) : S3.set(s, s, s)); N3.getNormalMatrix(M4); C3.set(c); const b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v = new THREE.Vector3();
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M4); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); this.n.push(v.x, v.y, v.z); if (uv) this.u.push(uv[0] + U.getX(i) * (uv[2] - uv[0]), uv[1] + U.getY(i) * (uv[3] - uv[1])); else this.u.push(WU, WV); this.c.push(C3.r * k, C3.g * k, C3.b * k); this.g.push(e); }
      const I = g.index ? g.index.array : [...Array(P.count).keys()]; for (let i = 0; i < I.length; i++) this.i.push(b + I[i]); return this;
    }
    quad(a, b, c, d, col, uv, k = 1, e = 0) { const n0 = this.p.length / 3, nn = V.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).clone().cross(S3.set(d[0] - b[0], d[1] - b[1], d[2] - b[2])).normalize(); C3.set(col); const UV = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : null; [a, b, c, d].forEach((v, i) => { this.p.push(...v); this.n.push(nn.x, nn.y, nn.z); this.u.push(...(UV ? UV[i] : [WU, WV])); this.c.push(C3.r * k, C3.g * k, C3.b * k); this.g.push(e); }); this.i.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3); return this; }
    box(w, h, d, x, y, z, c, r = [0, 0, 0], e = 0) { return this.add(G.geo.box, { p: [x, y, z], s: [w, h, d], c, r, e }); }
    cyl(r0, h, x, y, z, c, r = [0, 0, 0], e = 0) { return this.add(G.geo.cyl, { p: [x, y, z], s: [r0, h, r0], c, r, e }); }
    ball(r0, x, y, z, c, s = [1, 1, 1], e = 0) { return this.add(G.geo.ball, { p: [x, y, z], s: [r0 * s[0], r0 * s[1], r0 * s[2]], c, e }); }
    // 從一點拉到另一點的圓管
    rod(a, b, r0, c, e = 0) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), E = new THREE.Euler().setFromQuaternion(q), m = A.add(B).multiplyScalar(0.5); return this.add(G.geo.cyl, { p: [m.x, m.y, m.z], s: [r0, l, r0], r: [E.x, E.y, E.z], c, e }); }
    // 把另一堆零件整組搬過來
    put(b, x = 0, y = 0, z = 0, ry = 0, s = 1) { const o = this.p.length / 3, c = Math.cos(ry), q = Math.sin(ry); for (let i = 0; i < b.p.length; i += 3) { this.p.push(x + s * (b.p[i] * c + b.p[i + 2] * q), y + s * b.p[i + 1], z + s * (b.p[i + 2] * c - b.p[i] * q)); this.n.push(b.n[i] * c + b.n[i + 2] * q, b.n[i + 1], b.n[i + 2] * c - b.n[i] * q); } for (const k of ['u', 'c', 'g']) for (const v of b[k]) this[k].push(v); for (const i of b.i) this.i.push(o + i); return this; }
    build() { const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', this.p, 3); F('normal', this.n, 3); F('uv', this.u, 2); F('color', this.c, 3); F('aGlow', this.g, 1); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  };
  G.geo = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), ball: new THREE.SphereGeometry(1, 12, 8), cone: new THREE.ConeGeometry(1, 1, 10), plane: new THREE.PlaneGeometry(1, 1), tor: new THREE.TorusGeometry(1, 0.1, 5, 18), lathe: (pts, n = 16) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), n) };
})();
