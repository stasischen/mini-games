// 共用的小工具：亂數、組模型、材質、粒子。單位：桌面高度 y = 0，z 往玩家。
(function () {
  const G = (globalThis.G = globalThis.G || {});
  const clamp = (G.clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))), mix = (G.mix = (a, b, t) => a + (b - a) * t);
  G.ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  G.ease = (dt, k) => 1 - Math.exp(-dt * k);
  G.rr = (a, b) => a + (b - a) * Math.random(); G.pick = (a) => a[(Math.random() * a.length) | 0];
  G.back = (t) => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  G.seed = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  G.shuf = (a, R = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 彈簧：給東西一點 Q 彈
  G.Spring = class { constructor(x = 0, k = 180, d = 14) { this.x = x; this.v = 0; this.t = x; this.k = k; this.d = d; } step(dt) { let n = Math.ceil(dt / 0.012); dt /= n; while (n--) { this.v += ((this.t - this.x) * this.k - this.v * this.d) * dt; this.x += this.v * dt; } return this.x; } };

  const T = THREE, gB = {};
  G.geo = { box: new T.BoxGeometry(1, 1, 1), ball: new T.SphereGeometry(1, 24, 16), lo: new T.SphereGeometry(1, 12, 8), hi: new T.SphereGeometry(1, 40, 28), cyl: new T.CylinderGeometry(1, 1, 1, 20), cone: new T.ConeGeometry(1, 1, 18), tor: (r = 0.2, a = 6.2832) => gB[r + ',' + a] || (gB[r + ',' + a] = new T.TorusGeometry(1, r, 10, 28, a)) };
  // 圓角方塊：把方塊頂點往圓角擠
  G.rbox = (w, h, d, r = 0.12, n = 5) => { const g = new T.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, q = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3(), H = [w / 2 - r, h / 2 - r, d / 2 - r]; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(clamp(v.x, -H[0], H[0]), clamp(v.y, -H[1], H[1]), clamp(v.z, -H[2], H[2])); 
    // 讓邊邊的那排頂點落在圓角上
    v.sub(c); const l = v.length(); if (l > 1e-5) { v.multiplyScalar(1 / l); q.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r); } v.add(c); p.setXYZ(i, v.x, v.y, v.z); } return g; };
  G.lathe = (pts, seg = 32) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg);
  G.tube = (pts, r, seg = 24, rs = 8, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed), seg, r, rs, closed);
  // 頂點往外推一點點，做出凹凸
  G.bump = (g, f) => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); } const k0 = {}; g.computeVertexNormals(); // 接縫的法線要合起來
    for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2000)).join(); (k0[k] || (k0[k] = [])).push(i); } for (const k in k0) { const L = k0[k]; if (L.length < 2) continue; let x = 0, y = 0, z = 0; for (const i of L) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const l = Math.hypot(x, y, z) || 1; for (const i of L) n.setXYZ(i, x / l, y / l, z / l); } return g; };

  // 把很多零件合成一個有頂點顏色的模型
  G.Builder = class {
    constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.I = []; this.n = 0; this.o = new T.Object3D(); this.nm = new T.Matrix3(); this.v = new T.Vector3(); this.c = new T.Color(); }
    // c 是顏色，或 (x,y,z 原本座標) => 顏色；k 是亮度倍數
    add(g, { p = [0, 0, 0], r = [0, 0, 0], s = 1, c = 0xffffff, k = 1 } = {}) {
      const o = this.o, S = typeof s === 'number' ? [s, s, s] : s; o.position.set(...p); o.rotation.set(...r); o.scale.set(...S); o.updateMatrix(); this.nm.getNormalMatrix(o.matrix);
      const a = g.attributes.position, b = g.attributes.normal, u = g.attributes.uv, v = this.v, q = this.c, f = typeof c === 'function'; if (!f) q.set(c).multiplyScalar(k);
      for (let i = 0; i < a.count; i++) { if (f) q.set(c(a.getX(i), a.getY(i), a.getZ(i), i)).multiplyScalar(k); v.fromBufferAttribute(a, i).applyMatrix4(o.matrix); this.P.push(v.x, v.y, v.z); v.fromBufferAttribute(b, i).applyMatrix3(this.nm).normalize(); this.N.push(v.x, v.y, v.z); this.C.push(q.r, q.g, q.b); this.U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
      if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(this.n + g.index.getX(i)); else for (let i = 0; i < a.count; i++) this.I.push(this.n + i); this.n += a.count; return this;
    }
    box(w, h, d, x, y, z, c, r, k) { return this.add(G.geo.box, { p: [x, y, z], s: [w, h, d], c, r, k }); }
    ball(R, x, y, z, c, s = [1, 1, 1], r, k) { return this.add(G.geo.ball, { p: [x, y, z], s: [R * s[0], R * s[1], R * s[2]], c, r, k }); }
    lo(R, x, y, z, c, s = [1, 1, 1], r, k) { return this.add(G.geo.lo, { p: [x, y, z], s: [R * s[0], R * s[1], R * s[2]], c, r, k }); }
    cyl(R, h, x, y, z, c, r, k) { return this.add(G.geo.cyl, { p: [x, y, z], s: [R, h, R], c, r, k }); }
    build() { const g = new T.BufferGeometry(), F = (a, n) => new T.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', F(this.P, 3)); g.setAttribute('normal', F(this.N, 3)); g.setAttribute('color', F(this.C, 3)); g.setAttribute('uv', F(this.U, 2)); g.setIndex(this.n > 65535 ? new T.BufferAttribute(new Uint32Array(this.I), 1) : this.I); return g; }
  };

  // 材質。都帶頂點顏色，環境反射由 view.js 給
  G.M = {};
  G.makeMats = (env) => {
    const m = (r, e = 1, o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: r, metalness: 0, envMap: env, envMapIntensity: e, ...o }), M = G.M;
    M.matte = m(0.86, 0.75); M.soft = m(0.6, 0.85); M.plastic = m(0.3, 0.9); M.steel = m(0.24, 1.25, { metalness: 0.92 });
    M.wet = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, envMap: env, envMapIntensity: 0.9, clearcoat: 1, clearcoatRoughness: 0.07 });
    M.glow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    // 透明的殼：正面很淡，邊緣和反光才濃。糖衣、塑膠杯、水滴都用它
    G.shell = (col, o = {}) => { const s = new T.MeshPhysicalMaterial({ color: col, roughness: 0.06, envMap: env, envMapIntensity: 1.7, transparent: true, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.02, ...o.m }); s.userData = { base: { value: o.base == null ? 0.14 : o.base }, rim: { value: o.rim == null ? 0.6 : o.rim }, cov: { value: o.cov || null }, crack: { value: 0 }, crackT: { value: G.crackTex || null } };
      s.onBeforeCompile = (h) => { Object.assign(h.uniforms, { uBase: s.userData.base, uRim: s.userData.rim, uCrack: s.userData.crack, tCrack: s.userData.crackT }); if (o.cov) h.uniforms.tCov = s.userData.cov;
        h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vO=position;');
        h.fragmentShader = h.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uBase,uRim,uCrack; uniform sampler2D tCrack; ${o.cov ? 'uniform sampler2D tCov;' : ''}`)
          .replace('#include <opaque_fragment>', `float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2); float sp=dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.33)); float al=uBase+uRim*fr;
          ${o.cov ? `float cv=texture2D(tCov,vec2(atan(vO.x,vO.z)/6.28318+.5,.5)).r; float edge=smoothstep(.12,.55,cv); al=(uBase*(.45+.75*cv)+uRim*fr)*edge; sp*=edge; outgoingLight*=mix(1.,.72,clamp(cv-1.,0.,1.));` : ''}
          if(uCrack>0.){ vec3 a=abs(normalize(vO)); vec2 q=a.z>a.x&&a.z>a.y?vO.xy:a.x>a.y?vO.zy:vO.xz; vec4 c=texture2D(tCrack,q*.62+.5); float l=smoothstep(1.-uCrack,1.-uCrack+.12,c.g)*c.r; outgoingLight=mix(outgoingLight,vec3(1.,.97,.86),l); al=max(al,l*.95); }
          diffuseColor.a=clamp(al+min(sp*.8,.9),0.,1.);\n#include <opaque_fragment>`); };
      s.customProgramCacheKey = () => 'shell' + !!o.cov; return s; };
  };

  // ── 粒子。飛行在顯示卡上算
  G.U = { uTime: { value: 0 } };
  class Ring {
    constructor(max, st) { this.max = max; this.st = st; this.a = new Float32Array(max * st); this.i = 0; this.dirty = false; this.buf = new T.InstancedInterleavedBuffer(this.a, st, 1); this.buf.setUsage(T.DynamicDrawUsage); this.clear(); }
    attr(g, n, off) { g.setAttribute(n, new T.InterleavedBufferAttribute(this.buf, 4, off)); }
    put(v) { const i = this.i * this.st; this.i = (this.i + 1) % this.max; for (let k = 0; k < v.length; k++) this.a[i + k] = v[k]; this.dirty = true; }
    clear() { for (let i = 0; i < this.max; i++) this.a[i * this.st + 3] = -99; this.dirty = true; }
    flush() { if (this.dirty) { this.buf.needsUpdate = true; this.dirty = false; } }
  }
  const quad = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };
  // 貼圖粒子：kind 0 圓光 1 星星 2 愛心 3 水滴 4 煙 5 閃電 6 紙片 7 圈圈
  G.Puffs = class {
    constructor(max, add) {
      const g = quad(), r = (this.r = new Ring(max, 16)); r.attr(g, 'aP', 0); r.attr(g, 'aV', 4); r.attr(g, 'aC', 8); r.attr(g, 'aK', 12); g.instanceCount = max;
      this.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...G.U }, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending,
        vertexShader: `attribute vec4 aP,aV,aC,aK; uniform float uTime; varying vec2 vQ; varying vec4 vC; varying float vK,vS;
        void main(){ float a=uTime-aP.w; vQ=position.xy; vC=vec4(0.); vK=aK.w; if(a<0.||a>aV.w){ gl_Position=vec4(2.,2.,2.,1.); return; } float u=a/aV.w; vec3 p=aP.xyz+aV.xyz*(1.-exp(-2.*a))/2.; if(aK.w>2.5&&aK.w<3.5||aK.w>5.5&&aK.w<6.5) p=aP.xyz+aV.xyz*a; p.y-=.5*aK.y*a*a; vS=fract(aP.x*7.3+aP.y*3.1+aK.z);
          float s=aC.w*(aK.w>3.5&&aK.w<4.5?.5+1.3*u:aK.w>6.5?.2+1.6*u:min(1.,u*9.)*(aK.w<.5?1.:1.-u*u*u)); float an=aK.z+aK.x*a; vec2 q=position.xy; if(aK.w>5.5&&aK.w<6.5) q.x*=cos(a*9.+aK.z); q=mat2(cos(an),sin(an),-sin(an),cos(an))*q*s; vec4 v=viewMatrix*vec4(p,1.); v.xy+=q; gl_Position=projectionMatrix*v; vC=vec4(aC.rgb,aK.w>3.5&&aK.w<4.5?(1.-u)*(1.-u):aK.w<.5?(1.-u)*(1.-u):aK.w>6.5?1.-u:min(1.,(1.-u)*4.)); }`,
        fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vK,vS; void main(){ vec2 q=vQ; float r=length(q),a=0.; vec3 c=vC.rgb;
          if(vK<.5) a=pow(max(0.,1.-r),2.);
          else if(vK<1.5){ float k=sqrt(abs(q.x))+sqrt(abs(q.y)); a=smoothstep(1.,.8,k)+.35*pow(max(0.,1.-r),3.); c+=.5*smoothstep(.7,.2,k); }
          else if(vK<2.5){ vec2 h=vec2(abs(q.x),q.y+.15); float d=h.x*h.x+pow(h.y*1.15-.62*sqrt(max(h.x,0.)),2.); a=smoothstep(.62,.55,d); c+=.3*smoothstep(.3,.0,length(q-vec2(-.35,.35))); }
          else if(vK<3.5){ a=smoothstep(1.,.8,r)*(.35+.65*smoothstep(.2,.95,r)); c+=.8*smoothstep(.35,.1,length(q-vec2(-.3,.4))); }
          else if(vK<4.5){ float n=.5+.5*sin(q.x*4.+vS*20.)*sin(q.y*5.+vS*9.); a=(1.-smoothstep(.3,1.,r+n*.22))*.7; }
          else if(vK<5.5){ float z=abs(q.x+.22*sin(q.y*7.+vS*30.)+.1*sin(q.y*19.+vS*70.)); a=(smoothstep(.2,.0,z)+smoothstep(.5,.0,z)*.35)*smoothstep(1.,.6,abs(q.y)); c+=smoothstep(.1,.0,z); }
          else if(vK<6.5) a=step(abs(q.x),.8)*step(abs(q.y),.5);
          else a=smoothstep(.12,.0,abs(r-.85));
          if(a<.01) discard; gl_FragColor=vec4(c,a*vC.a);
          #include <colorspace_fragment>
        }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = add ? 30 : 28;
    }
    add(x, y, z, vx, vy, vz, life, c, size, kind, grav = 0, spin = 0, delay = 0) { this.r.put([x, y, z, G.U.uTime.value + delay, vx, vy, vz, life, c[0], c[1], c[2], size, spin, grav, Math.random() * (kind === 2 || kind === 3 ? 0.4 : 6.28), kind]); }
  };
  // 立體碎片：糖殼、果肉、冰塊
  G.Shards = class {
    constructor(max, geo, mat) { const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); const r = (this.r = new Ring(max, 12)); r.attr(g, 'aP', 0); r.attr(g, 'aV', 4); r.attr(g, 'aC', 8); g.instanceCount = max; const m = mat.clone(), old = mat.onBeforeCompile; m.userData = mat.userData; m.onBeforeCompile = (h, r2) => { old && old.call(mat, h, r2); h.uniforms.uTime = G.U.uTime; h.vertexShader = h.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aP,aV,aC; uniform float uTime; vec3 rt(vec3 q,float a){ vec3 ax=normalize(fract(aP.xyz*13.7+aV.xyz*3.1)-.5+1e-3); float C=cos(a),S=sin(a); return q*C+cross(ax,q)*S+ax*dot(ax,q)*(1.-C); }`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n float ag=uTime-aP.w; float sn=ag*(6.+fract(aV.x*7.)*9.); objectNormal=rt(objectNormal,sn);').replace('#include <begin_vertex>', `#include <begin_vertex>\n float on=step(0.,ag)*step(ag,aV.w); vec3 pp=aP.xyz+aV.xyz*ag; pp.y-=8.*ag*ag; transformed=rt(transformed*aC.w*on*smoothstep(aV.w,aV.w-.25,ag),sn)+pp*on+vec3(0.,-99.,0.)*(1.-on);`).replace('#include <color_vertex>', '#include <color_vertex>\n#if defined(USE_COLOR)\n vColor*=aC.rgb;\n#endif'); }; m.customProgramCacheKey = () => 'shard' + mat.customProgramCacheKey(); this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 12; }
    add(x, y, z, vx, vy, vz, life, c, s) { this.r.put([x, y, z, G.U.uTime.value, vx, vy, vz, life, c[0], c[1], c[2], s]); }
  };
  G.lin = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
})();
