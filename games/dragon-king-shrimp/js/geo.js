// 網格：把 meshes.js 解開，還有把很多小零件併成一塊的工具。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {});
  const bytes = (b) => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
  // 解開：位置、法線、顏色、遮蔽和光滑度。左右對稱的只存一半
  G.sculpt = (k) => {
    const M = G.MESH[k], n = M.n, q = new Uint16Array(bytes(M.p)), A = new Uint8Array(bytes(M.a)), S = new Int8Array(A.buffer), I = new (M.big ? Uint32Array : Uint16Array)(bytes(M.i)), N = M.mir ? n * 2 : n, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), C = new Float32Array(N * 3), K = new Float32Array(N * 2), lin = (v) => Math.pow(v / 255, 2.2);
    for (let i = 0; i < n; i++) for (let j = 0; j < (M.mir ? 2 : 1); j++) { const o = i + j * n; for (let a = 0; a < 3; a++) { const f = j && !a ? -1 : 1; P[o * 3 + a] = f * (M.lo[a] + (q[i * 3 + a] / 65535) * (M.hi[a] - M.lo[a])); Q[o * 3 + a] = (f * S[i * 8 + a]) / 127; C[o * 3 + a] = lin(A[i * 8 + 3 + a]); } K[o * 2] = A[i * 8 + 6] / 255; K[o * 2 + 1] = A[i * 8 + 7] / 255; }
    const T = new (N > 65535 ? Uint32Array : Uint16Array)(I.length * (M.mir ? 2 : 1)); T.set(I); if (M.mir) for (let i = 0; i < I.length; i += 3) { T[I.length + i] = I[i] + n; T[I.length + i + 1] = I[i + 2] + n; T[I.length + i + 2] = I[i + 1] + n; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 2)); g.setIndex(new THREE.BufferAttribute(T, 1)); g.computeBoundingSphere(); return g;
  };
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E3 = new THREE.Euler(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), C3 = new THREE.Color(), N3 = new THREE.Matrix3();
  // 小零件：每一片有顏色、貼圖座標、發光多少
  G.Builder = class {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.g = []; this.i = []; }
    add(g, o = {}) {
      const { p = [0, 0, 0], r = [0, 0, 0], s = 1, c = 0xffffff, uv = null, k = 1, e = 0 } = o; M4.compose(V.set(...p), Q4.setFromEuler(E3.set(...r)), Array.isArray(s) ? S3.set(...s) : S3.set(s, s, s)); N3.getNormalMatrix(M4); C3.set(c); const b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v = new THREE.Vector3();
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M4); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); this.n.push(v.x, v.y, v.z); if (uv) this.u.push(uv[0] + U.getX(i) * (uv[2] - uv[0]), uv[1] + U.getY(i) * (uv[3] - uv[1])); else this.u.push(0.002, 0.002); this.c.push(C3.r * k, C3.g * k, C3.b * k); this.g.push(e); }
      const I = g.index ? g.index.array : [...Array(P.count).keys()]; for (let i = 0; i < I.length; i++) this.i.push(b + I[i]); return this;
    }
    quad(a, b, c, d, col, uv, k = 1, e = 0) { const n0 = this.p.length / 3, nn = V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).clone().cross(S3.set(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize(); C3.set(col); const UV = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : null; [a, b, c, d].forEach((v, i) => { this.p.push(...v); this.n.push(nn.x, nn.y, nn.z); this.u.push(...(UV ? UV[i] : [0.002, 0.002])); this.c.push(C3.r * k, C3.g * k, C3.b * k); this.g.push(e); }); this.i.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3); return this; }
    box(w, h, d, x, y, z, c, r = [0, 0, 0], e = 0) { return this.add(G.geo.box, { p: [x, y, z], s: [w, h, d], c, r, e }); }
    cyl(r0, h, x, y, z, c, r = [0, 0, 0], e = 0) { return this.add(G.geo.cyl, { p: [x, y, z], s: [r0, h, r0], c, r, e }); }
    ball(r0, x, y, z, c, s = [1, 1, 1], e = 0) { return this.add(G.geo.ball, { p: [x, y, z], s: [r0 * s[0], r0 * s[1], r0 * s[2]], c, e }); }
    // 從一點拉到另一點的圓管
    rod(a, b, r0, c, e = 0) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), E = new THREE.Euler().setFromQuaternion(q), m = A.add(B).multiplyScalar(0.5); return this.add(G.geo.cyl, { p: [m.x, m.y, m.z], s: [r0, l, r0], r: [E.x, E.y, E.z], c, e }); }
    // 把另一堆零件整組搬過來
    put(b, x = 0, y = 0, z = 0, ry = 0, s = 1) { const o = this.p.length / 3, c = Math.cos(ry), q = Math.sin(ry); for (let i = 0; i < b.p.length; i += 3) { this.p.push(x + s * (b.p[i] * c + b.p[i + 2] * q), y + s * b.p[i + 1], z + s * (b.p[i + 2] * c - b.p[i] * q)); this.n.push(b.n[i] * c + b.n[i + 2] * q, b.n[i + 1], b.n[i + 2] * c - b.n[i] * q); } for (const k of ['u', 'c', 'g']) for (const v of b[k]) this[k].push(v); for (const i of b.i) this.i.push(o + i); return this; }
    build() { const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', this.p, 3); F('normal', this.n, 3); F('uv', this.u, 2); F('color', this.c, 3); F('aGlow', this.g, 1); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  };
  G.geo = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 10), ball: new THREE.SphereGeometry(1, 14, 9), cone: new THREE.ConeGeometry(1, 1, 10), plane: new THREE.PlaneGeometry(1, 1), tor: new THREE.TorusGeometry(1, 0.1, 5, 18), lathe: (pts, n = 16) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), n) };
})();
