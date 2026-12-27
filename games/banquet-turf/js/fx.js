// 粒子：火花、煙、紅紙屑。軌跡在顯示卡裡算，每顆只上傳一次。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {}), T3 = THREE;
  // 只上傳有變的那一段
  G.range = (b, a, n) => { b.clearUpdateRanges(); if (n > 0) { b.addUpdateRange(a, n); b.needsUpdate = true; } };
  const VS = `attribute vec3 vel;attribute vec4 col;attribute vec4 dat;uniform float uT,uS;varying vec4 vC;varying float vR;
  void main(){float a=uT-dat.x,L=dat.y;vec3 p=position;float g=dat.w;float k=abs(g);bool stick=g<0.;float t=clamp(a,0.,L);
  if(stick){float tl=(vel.y+sqrt(vel.y*vel.y+2.*k*max(position.y-.03,0.)))/k;t=min(t,tl);p+=vel*t*(1.-.28*t/tl);p.y=max(.05,position.y+vel.y*t-.5*k*t*t);if(t<tl){p.x+=sin(a*9.+dat.x*40.)*.12;}}
  else{float d=(1.-exp(-2.2*t))/2.2;p+=vel*d;p.y+=-.5*g*t*t;p.y=max(p.y,.06);}
  float u=clamp(a/L,0.,1.);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float s=dat.z*(stick?1.:(col.a>1.5?.5+1.6*sqrt(u):1.-.55*u));gl_PointSize=(a<0.||a>L)?0.:max(1.,s*uS/-q.z);
  float f=stick?min(1.,(1.-u)*6.):(1.-u);vC=vec4(col.rgb,(col.a>1.5?col.a-1.5:col.a)*f);vR=stick?1.+dat.x*7.+min(a,1.2)*8.:0.;if(a<0.||a>L)gl_Position=vec4(2.,2.,2.,1.);}`;
  const FS = `precision mediump float;varying vec4 vC;varying float vR;void main(){vec2 c=gl_PointCoord-.5;float a;if(vR>0.){float s=sin(vR),k=cos(vR);c=mat2(k,-s,s,k)*c;a=step(abs(c.x),.34)*step(abs(c.y),.2);}else{float d=length(c)*2.;a=clamp(1.-d,0.,1.);a*=a*(3.-2.*a);}if(a*vC.a<.01)discard;gl_FragColor=vec4(vC.rgb,vC.a*a);}`;
  class Sys {
    constructor(n, add) { this.n = n; this.i = 0; this.lo = 1e9; this.hi = -1; const g = (this.g = new T3.BufferGeometry()); this.a = {}; for (const [k, s] of [['position', 3], ['vel', 3], ['col', 4], ['dat', 4]]) { const b = new T3.BufferAttribute(new Float32Array(n * s), s); b.setUsage(T3.DynamicDrawUsage); g.setAttribute(k, b); this.a[k] = b; } for (let i = 0; i < n; i++) this.a.dat.setXYZW(i, -99, 0.01, 0, 1);
      this.u = { uT: { value: 0 }, uS: { value: 600 } }; this.m = new T3.Points(g, new T3.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: add ? T3.AdditiveBlending : T3.NormalBlending })); this.m.frustumCulled = false; this.m.renderOrder = add ? 6 : 5; }
    put(t, x, y, z, vx, vy, vz, c, al, life, size, grav) { const i = this.i, a = this.a; a.position.setXYZ(i, x, y, z); a.vel.setXYZ(i, vx, vy, vz); a.col.setXYZW(i, c[0], c[1], c[2], al); a.dat.setXYZW(i, t, life, size, grav); this.i = (i + 1) % this.n; this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i); if (this.i === 0) this.wrap = true; }
    flush(t, s) { this.u.uT.value = t; this.u.uS.value = s; if (this.hi >= 0) { const lo = this.wrap ? 0 : this.lo, hi = this.wrap ? this.n - 1 : this.hi; for (const k in this.a) { const b = this.a[k]; G.range(b, lo * b.itemSize, (hi - lo + 1) * b.itemSize); } this.lo = 1e9; this.hi = -1; this.wrap = false; } }
  }
  const R = Math.random, r1 = (a, b) => a + (b - a) * R(), RED = [[0.85, 0.1, 0.12], [0.95, 0.22, 0.16], [0.7, 0.05, 0.1], [1, 0.8, 0.35]];
  G.Fx = class {
    constructor(scene) { this.add = new Sys(1400, true); this.nor = new Sys(2600, false); scene.add(this.add.m, this.nor.m); this.t = 0; this.k = 1; }
    n(v) { const q = v * this.k; return (q | 0) + (R() < q % 1 ? 1 : 0); }
    update(dt, px) { this.t += dt; this.add.flush(this.t, px); this.nor.flush(this.t, px); }
    fuse(x, y, z) { for (let i = this.n(2.2); i--; ) this.add.put(this.t, x, y, z, r1(-3, 3), r1(1.5, 5.5), r1(-3, 3), [1, r1(0.6, 0.9), 0.3], 1, r1(0.18, 0.42), r1(0.12, 0.3), 9); if (R() < 0.5 * this.k) this.nor.put(this.t, x, y, z, r1(-0.4, 0.4), r1(0.8, 1.8), r1(-0.4, 0.4), [0.9, 0.88, 0.85], 1.5 + 0.4, r1(0.5, 0.9), r1(0.7, 1.2), 0); }
    pop(x, z, c, big = 1) { const T = this.t; this.add.put(T, x, 0.35, z, 0, 0, 0, [1, 0.85, 0.5], 0.9, 0.13, 2.1 * big, 0); for (let i = this.n(5 * big); i--; ) this.add.put(T, x, 0.3, z, r1(-5, 5), r1(2, 7), r1(-5, 5), [1, r1(0.55, 0.9), 0.25], 1, r1(0.2, 0.4), r1(0.12, 0.24), 12); for (let i = this.n(4 * big); i--; ) this.scrap(x, 0.3, z, 3, c); if (R() < 0.6 * this.k) this.nor.put(T, x, 0.3, z, r1(-0.6, 0.6), r1(0.6, 1.8), r1(-0.6, 0.6), [0.93, 0.9, 0.88], 1.5 + 0.35, r1(0.6, 1.1), r1(0.9, 1.6), 0); }
    scrap(x, y, z, v, c) { const k = c && R() < 0.55 ? c : RED[(R() * 4) | 0]; this.nor.put(this.t, x, y, z, r1(-v, v), r1(v * 0.7, v * 2.1), r1(-v, v), k, 1, r1(5, 9), r1(0.2, 0.34), -14); }
    boom(x, z, c, k = 1) { const T = this.t; this.add.put(T, x, 1.2, z, 0, 0, 0, [1, 0.9, 0.6], 1, 0.2, 11 * k, 0); this.add.put(T, x, 1, z, 0, 0.5, 0, [1, 0.45, 0.12], 0.9, 0.42, 8 * k, 0); for (let i = this.n(70 * k); i--; ) { const a = R() * 6.28, v = r1(4, 17); this.add.put(T, x, 0.8, z, Math.cos(a) * v, r1(3, 15), Math.sin(a) * v, [1, r1(0.45, 0.95), r1(0.1, 0.4)], 1, r1(0.35, 0.9), r1(0.16, 0.42), 15); } for (let i = this.n(16 * k); i--; ) { const a = R() * 6.28, v = r1(1, 6), g = r1(0.35, 0.8); this.nor.put(T, x, 0.9, z, Math.cos(a) * v, r1(1, 5), Math.sin(a) * v, [g, g * 0.95, g * 0.92], 1.5 + 0.5, r1(0.8, 1.7), r1(2, 3.8), -0 + 0.001); } for (let i = this.n(80 * k); i--; ) this.scrap(x, 1, z, r1(3, 9), c); }
    dust(x, z, y = 0.1) { this.nor.put(this.t, x, y, z, r1(-0.8, 0.8), r1(0.4, 1.3), r1(-0.8, 0.8), [0.82, 0.77, 0.7], 1.5 + 0.28, r1(0.35, 0.6), r1(0.6, 1.1), 0); }
    drops(x, z, c = [0.75, 0.93, 1]) { for (let i = this.n(26); i--; ) this.nor.put(this.t, x, 1, z, r1(-5, 5), r1(3, 9), r1(-5, 5), c, 0.9, r1(0.5, 0.9), r1(0.14, 0.34), 15); }
    ring(x, z, c, r = 8) { for (let i = this.n(46); i--; ) { const a = R() * 6.28; this.add.put(this.t, x, 0.4, z, Math.cos(a) * r * 2.2, r1(0, 2), Math.sin(a) * r * 2.2, c, 0.9, r1(0.4, 0.7), r1(0.3, 0.6), 2); } }
    firework(x, y, z, c) { this.add.put(this.t, x, y, z, 0, 0, 0, [1, 1, 0.9], 1, 0.25, 9, 0); for (let i = this.n(80); i--; ) { const a = R() * 6.28, b = Math.acos(2 * R() - 1), v = r1(9, 13); this.add.put(this.t, x, y, z, Math.cos(a) * Math.sin(b) * v, Math.cos(b) * v, Math.sin(a) * Math.sin(b) * v, c, 1, r1(0.9, 1.5), r1(0.45, 0.8), 4); } }
  };
})();
