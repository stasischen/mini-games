// 巨貓。身體用「很多圓球融在一起」算出一整塊，再套骨架；毛是一層一層疊出來的。
// 前腳和尾巴是會伸縮的管子。貓臉朝 -z。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {});
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (dt, k) => 1 - Math.exp(-dt * k);
  // [骨頭, 起點, 終點, 起點半徑, 終點半徑, 前後壓扁]
  const J = { hip: [0, 7, 0.3], chest: [0, 11.6, 0], head: [0, 16.6, -0.5], thL: [-2.9, 6.6, 0.2], ftL: [-3.2, 2.2, 0], thR: [2.9, 6.6, 0.2], ftR: [3.2, 2.2, 0] };
  const NAMES = ['hip', 'chest', 'head', 'thL', 'ftL', 'thR', 'ftR'];
  const PARTS = [[0, [0, 6.6, 0.7], [0, 7.6, 0.4], 5.5, 5.4], [0, [0, 9.2, -0.5], [0, 10.4, -0.4], 5.0, 4.6], [1, [0, 12.4, -0.1], [0, 13.6, 0], 4.1, 3.6], [1, [-2.6, 14, -0.2], [2.6, 14, -0.2], 2.5, 2.5], [2, [0, 16.2, -0.3], [0, 17.4, -0.6], 2.9, 3.4],
    [2, [-1.5, 20.1, -0.7], [1.5, 20.1, -0.7], 4.6, 4.6], [2, [-2.9, 18.6, -2.0], [-2.4, 18.4, -3.0], 2.6, 2.1], [2, [2.9, 18.6, -2.0], [2.4, 18.4, -3.0], 2.6, 2.1], [2, [-0.75, 18.3, -4.6], [0.75, 18.3, -4.6], 1.35, 1.35],
    [2, [-3.5, 22.8, -0.4], [-5.0, 27.6, -0.5], 2.35, 0.4, 0.6], [2, [3.5, 22.8, -0.4], [5.0, 27.6, -0.5], 2.35, 0.4, 0.6]];
  for (const s of [-1, 1]) { const t = s < 0 ? 3 : 5; PARTS.push([t, [s * 2.7, 6.2, 0.2], [s * 3.15, 3.2, 0], 3.1, 2.2], [t + 1, [s * 3.2, 1.75, 0], [s * 3.25, 1.45, -2.5], 1.75, 1.6]); }
  const capd = (x, y, z, p) => { const [, a, b, r0, r1, fl] = p, k = fl || 1, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = (z - a[2]) / k, h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - mix(r0, r1, h); };
  const K = 1.15, sdf = (x, y, z) => { let s = 0; for (const p of PARTS) { const d = capd(x, y, z, p); if (d < 9) s += Math.exp(-d / (K * 0.62)); } return s > 0 ? -Math.log(s) * K * 0.62 : 9; };

  G.catGeo = () => {
    const h = 0.52, x0 = -8.6, y0 = -1, z0 = -8, nx = 34, ny = 59, nz = 30, D = new Float32Array((nx + 1) * (ny + 1) * (nz + 1)), id = (i, j, k) => (k * (ny + 1) + j) * (nx + 1) + i;
    for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) D[id(i, j, k)] = sdf(x0 + i * h, y0 + j * h, z0 + k * h);
    const V = new Int32Array(nx * ny * nz).fill(-1), P = [], vid = (i, j, k) => (k * ny + j) * nx + i, IX = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => D[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]); let n = 0, X = 0, Y = 0, Z = 0; for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); X += mix(a & 1, b & 1, t); Y += mix((a >> 1) & 1, (b >> 1) & 1, t); Z += mix(a >> 2, b >> 2, t); n++; } if (n) { V[vid(i, j, k)] = P.length / 3; P.push(x0 + (i + X / n) * h, y0 + (j + Y / n) * h, z0 + (k + Z / n) * h); } }
    for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const a = D[id(i, j, k)] < 0, q = (A, B, C, E, f) => { if (A < 0 || B < 0 || C < 0 || E < 0) return; f ? IX.push(A, B, C, A, C, E) : IX.push(A, C, B, A, E, C); };
      if (i < nx && a !== D[id(i + 1, j, k)] < 0) q(V[vid(i, j - 1, k - 1)], V[vid(i, j, k - 1)], V[vid(i, j, k)], V[vid(i, j - 1, k)], a);
      if (j < ny && a !== D[id(i, j + 1, k)] < 0) q(V[vid(i - 1, j, k - 1)], V[vid(i - 1, j, k)], V[vid(i, j, k)], V[vid(i, j, k - 1)], a);
      if (k < nz && a !== D[id(i, j, k + 1)] < 0) q(V[vid(i - 1, j - 1, k)], V[vid(i, j - 1, k)], V[vid(i, j, k)], V[vid(i - 1, j, k)], a); }
    const n = P.length / 3, N = new Float32Array(n * 3), W = new Float32Array(n * 4), W2 = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], e = 0.2, a = sdf(x + e, y, z) - sdf(x - e, y, z), b = sdf(x, y + e, z) - sdf(x, y - e, z), c = sdf(x, y, z + e) - sdf(x, y, z - e), l = Math.hypot(a, b, c) || 1; N[i * 3] = a / l; N[i * 3 + 1] = b / l; N[i * 3 + 2] = c / l;
      const w = new Float32Array(7); for (const p of PARTS) w[p[0]] = Math.max(w[p[0]], Math.exp(-Math.max(-1.2, capd(x, y, z, p)) * 1.35)); let s = 0; for (let q = 0; q < 7; q++) { w[q] = Math.pow(w[q], 1.5); s += w[q]; } for (let q = 0; q < 7; q++) q < 4 ? (W[i * 4 + q] = w[q] / s) : (W2[i * 3 + q - 4] = w[q] / s); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aW', new THREE.BufferAttribute(W, 4)); g.setAttribute('aW2', new THREE.BufferAttribute(W2, 3)); g.setIndex(IX); return g;
  };
  // 管子：position = (繞一圈的角度, 沿著長度 0~1, 0)
  G.tubeGeo = (nt, na) => { const p = [], ix = []; for (let i = 0; i <= nt; i++) for (let j = 0; j <= na; j++) p.push((j / na) * 6.28318, i / nt, 0); for (let i = 0; i < nt; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j; ix.push(a, a + 1, a + na + 1, a + 1, a + na + 2, a + na + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };

  const VS = `precision highp float; uniform float uTime,uLen,uFluff; uniform vec3 uWind; varying vec3 vR,vN,vV,vW; varying float vL,vD,vT; attribute float aL;
    #ifdef TUBE
      uniform vec3 uP[4]; uniform vec4 uRad; // 根部、中段、末端半徑、掌
      vec3 bz(float t){ float s=1.-t; return s*s*s*uP[0]+3.*s*s*t*uP[1]+3.*s*t*t*uP[2]+t*t*t*uP[3]; }
      vec3 bd(float t){ float s=1.-t; return 3.*(s*s*(uP[1]-uP[0])+2.*s*t*(uP[2]-uP[1])+t*t*(uP[3]-uP[2])); }
    #else
      attribute vec4 aW; attribute vec3 aW2; uniform mat4 uB[7];
    #endif
    void body(float L, out vec3 P, out vec3 N, out vec3 R, out float T){
    #ifdef TUBE
      float a=position.x, t=position.y; T=t; float e=smoothstep(.93,1.,t); float cap=sqrt(max(0.,1.-e*e)); float r=mix(uRad.x,uRad.y,smoothstep(0.,.5,t)); r=mix(r,uRad.z,smoothstep(.5,.93,t)); r+=uRad.w*smoothstep(.76,.9,t); r*=cap; float t2=min(t,.985);
      vec3 c=bz(t), d=normalize(bd(t2)+vec3(0.,0.,-1e-4)); vec3 sd=normalize(cross(d,vec3(0.,1.,.12))), u=cross(sd,d); c+=d*e*uRad.z*.55; vec3 o=sd*cos(a)+u*sin(a);
      N=normalize(o*max(cap,.05)+d*e*1.2); P=c+o*r; R=vec3(cos(a)*r,t*uRad.x*9.,sin(a)*r);
      if(uRad.w>.0){ float toe=smoothstep(.9,.97,t)*(1.-smoothstep(.985,1.,t)); P-=o*toe*.32*pow(abs(sin(a*1.5+.785)),18.)*step(-.2,sin(a)); }
    #else
      mat4 m=uB[0]*aW.x+uB[1]*aW.y+uB[2]*aW.z+uB[3]*aW.w+uB[4]*aW2.x+uB[5]*aW2.y+uB[6]*aW2.z; P=(m*vec4(position,1.)).xyz; N=normalize(mat3(m)*normal); R=position; T=0.;
    #endif
    }`;
  const VMAIN = `void main(){ vec3 P,N,R; float T; body(aL,P,N,R,T); float len=uLen*(1.+uFluff*.95);
    #ifndef TUBE
      len*=1.-.78*smoothstep(-2.6,-4.6,R.z)*step(16.6,R.y); len*=1.-.5*smoothstep(23.,24.,R.y); len*=mix(.12,1.,smoothstep(1.7,2.9,length((vec2(abs(R.x),R.y)-vec2(2.2,20.4))*vec2(1.,1.1))+smoothstep(-2.,-1.,R.z)*4.));
    #endif
    vec3 g=uWind+vec3(0.,-.55,0.); P+=(N+g*aL*(1.-uFluff*.8))*len*aL; vec4 w=modelMatrix*vec4(P,1.); vec4 v=viewMatrix*w; vR=R; vN=normalize(mat3(modelMatrix)*N); vV=normalize(cameraPosition-w.xyz); vW=w.xyz; vL=aL; vD=-v.z; vT=T; gl_Position=projectionMatrix*v; }`;
  const FS = `precision highp float; precision highp sampler3D; varying vec3 vR,vN,vV,vW; varying float vL,vD,vT; uniform sampler3D uFur; uniform sampler2D uNoise; uniform vec3 uSun,uSunC,uSky,uGnd,uFogC; uniform float uFogK,uKind,uWet,uFluff,uShade;
    vec3 coat(vec3 q){ float n=texture2D(uNoise,q.xy*.045+q.z*.03).r-.5; vec3 o=mix(vec3(.80,.27,.035),vec3(.95,.42,.085),smoothstep(-.4,.4,n)), dk=vec3(.27,.062,.012), cr=vec3(.97,.83,.62); vec3 c=o; float s=0.;
    #ifdef TUBE
      s=smoothstep(.12,.42,sin(q.y*uFreqT()+n*1.2)); c=mix(c,dk,s*.85); float tip=uKind<1.5?smoothstep(.74,.80,vT+n*.05):smoothstep(.84,.88,vT+n*.05); c=mix(c,cr,tip);
    #else
      float back=smoothstep(-2.6,-.2,q.z);
      if(q.y<16.2){ s=smoothstep(.05,.4,sin(q.y*1.75-abs(q.x)*.6+n*1.5))*back*smoothstep(.2,.7,abs(q.x)*.4+.3+n*.5); float sp=(1.-smoothstep(.35,.75,abs(q.x)+n*.6))*step(0.,q.z); s=max(s*(q.y>3.6?1.:.6),sp); c=mix(c,dk,s*.88); float be=smoothstep(-1.6,-3.,q.z+abs(q.x)*.42)*smoothstep(2.8,5.,q.y); c=mix(c,cr,be); c=mix(c,cr,smoothstep(2.7,2.1,q.y+n*.7)); }
      else { float f=smoothstep(-1.2,-2.4,q.z); float st=max(1.-smoothstep(.3,.55,abs(q.x)),1.-smoothstep(.3,.6,abs(abs(q.x)-1.55-(q.y-21.5)*.16))); st*=smoothstep(20.9,21.5,q.y)*smoothstep(-6.2,-5.4,q.z)*smoothstep(1.4,.2,q.z); float ck=smoothstep(.2,.5,sin((q.y+abs(q.x)*.4)*2.6+n*2.))*smoothstep(3.6,4.4,abs(q.x))*step(q.y,21.6); float bk=smoothstep(.2,.6,sin(q.y*2.0+abs(q.x)*.75+n*1.4))*smoothstep(.6,1.8,q.z)*smoothstep(19.,20.,q.y)*.75; c=mix(c,dk,max(st,max(ck*.8,bk))*.86); c=mix(c,cr,f*smoothstep(19.5,18.9,q.y+abs(q.x)*.42-.5)); c=mix(c,cr,f*(1.-smoothstep(.7,1.2,length((vec2(abs(q.x),q.y)-vec2(2.2,22.6))*vec2(1.,1.5))))*.55);
        if(q.y>22.9&&q.z<-1.05&&vL<.35) c=mix(c,vec3(.95,.46,.42),smoothstep(23.2,24.,q.y)*(1.-smoothstep(25.2,26.,q.y))); }
    #endif
      return c; }
    void main(){ float d=texture(uFur,vR*FURK).r; if(vL>.001){ float th=vL*vL*.55+vL*.42; if(d<th) discard; }
      vec3 N=normalize(vN),V=normalize(vV),L=uSun; float ao=mix(mix(.36,.85,uFluff),1.,vL)*(.72+.4*d); vec3 a=coat(vR); a*=mix(1.,.72,uWet); float nl=dot(N,L), wrap=clamp((nl+.35)/1.35,0.,1.); float sh=mix(1.,.55,uShade*smoothstep(9.,1.,vW.y));
      vec3 c=a*(mix(uGnd,uSky,N.y*.5+.5)+uSunC*wrap*wrap*.9*sh)*ao; float nv=max(dot(N,V),0.); float back=pow(1.-nv,2.6)*smoothstep(-.75,.35,dot(L,-V)*.6+nl*.5+.25); c+=uSunC*vec3(1.,.62,.27)*back*(.2+.9*vL)*sh*.72; c+=a*uSunC*pow(max(0.,dot(-V,L)),3.)*pow(1.-nv,1.5)*vL*.9;
      float f=1.-exp(-vD*vD*uFogK*uFogK); gl_FragColor=vec4(mix(c,uFogC,f),1.); }`;

  G.Cat = class {
    constructor(tx) {
      const g = (this.g = new THREE.Group()), U = (this.u = { uTime: G.U.uTime, uLen: { value: 0.95 }, uFluff: { value: 0 }, uWind: { value: new THREE.Vector3() }, uFur: { value: tx.fur }, uNoise: G.U.uNoise, uSun: G.U.uSun, uSunC: G.U.uSunC, uSky: { value: new THREE.Vector3(0.5, 0.42, 0.5) }, uGnd: { value: new THREE.Vector3(0.32, 0.2, 0.16) }, uFogC: G.U.uFogC, uFogK: G.U.uFogK, uKind: { value: 0 }, uWet: { value: 0 }, uShade: { value: 1 }, uB: { value: NAMES.map(() => new THREE.Matrix4()) } });
      this.shells = 16; this.meshes = [];
      const make = (geo, extra, def, fk) => {
        const u = { ...U, ...extra }, fs = FS.replace('FURK', fk).replace('uFreqT()', def.TUBE ? 'FREQ' : '1.'), defs = def, N = geo.attributes.position.count;
        const base = geo.clone(); base.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(N), 1)); const mb = new THREE.ShaderMaterial({ uniforms: u, defines: defs, vertexShader: VS + VMAIN, fragmentShader: fs }), A = new THREE.Mesh(base, mb); A.castShadow = true; A.frustumCulled = false;
        A.customDepthMaterial = new THREE.ShaderMaterial({ uniforms: u, defines: defs, vertexShader: VS + 'void main(){ vec3 P,N,R; float T; body(0.,P,N,R,T); gl_Position=projectionMatrix*modelViewMatrix*vec4(P+N*.5,1.); }', fragmentShader: '#include <packing>\nvoid main(){ gl_FragColor=packDepthToRGBA(gl_FragCoord.z); }' });
        const ig = new THREE.InstancedBufferGeometry(); ig.index = geo.index; for (const k in geo.attributes) ig.setAttribute(k, geo.attributes[k]); ig.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(32), 1)); ig.instanceCount = 0; const B = new THREE.Mesh(ig, mb); B.frustumCulled = false; g.add(A, B); this.meshes.push({ A, B, ig }); return u;
      };
      make(G.catGeo(), {}, {}, '.29');
      const tube = (kind, rad, fr) => make(G.tubeGeo(kind === 1 ? 34 : 30, 16), { uP: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uRad: { value: new THREE.Vector4(...rad) }, uKind: { value: kind } }, { TUBE: 1, FREQ: fr }, '.29');
      this.arms = [tube(1, [2.15, 1.7, 1.55, 0.5], '1.15'), tube(1, [2.15, 1.7, 1.55, 0.5], '1.15')]; this.tail = tube(2, [1.25, 1.3, 1.15, 0], '1.7');
      // 眼睛、鼻子、嘴、鬍鬚都掛在頭上
      const hd = (this.head = new THREE.Group()); hd.matrixAutoUpdate = false; g.add(hd); this.eu = { uP: { value: 0.25 }, uSunC: G.U.uSunC, uLid: { value: 0 }, uLook: { value: new THREE.Vector2() } };
      const em = new THREE.ShaderMaterial({ uniforms: this.eu, vertexShader: 'varying vec3 q; varying vec3 n; void main(){ q=position; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 q; varying vec3 n; uniform float uP,uLid; uniform vec2 uLook; uniform vec3 uSunC; void main(){ vec2 p=q.xy-uLook*.22; float r=length(p); float lid=smoothstep(.0,.05,abs(q.y+.1)-(1.02-uLid*1.15)); vec3 c=mix(vec3(.62,.72,.12),vec3(.98,.70,.10),smoothstep(.2,.85,r)); c*=.75+.35*sin(atan(p.y,p.x)*26.)*.3+.2; c=mix(c,vec3(.10,.05,.02),smoothstep(.80,.9,r)); float a=max(uP,.1); float pu=length(p/vec2(mix(.1,.66,uP),mix(.66,.72,uP))); c=mix(vec3(.012,.008,.01),c,smoothstep(.9,1.04,pu)); c*=.85; c+=vec3(3.)*smoothstep(.2,.13,length(q.xy-vec2(-.3,.36)))+vec3(1.2)*smoothstep(.1,.05,length(q.xy-vec2(.3,-.28))); c=mix(c,vec3(.55,.19,.04),lid); gl_FragColor=vec4(c,1.); }` });
      const eye = new THREE.SphereGeometry(1, 24, 16); this.eyes = [-1, 1].map((s) => { const m = new THREE.Mesh(eye, em); m.position.set(s * 2.35, 20.3, -4.75); m.scale.set(1.95, 1.9, 1.05); m.rotation.y = -s * 0.24; hd.add(m); return m; });
      const f = new G.Builder(); f.ball(0.62, 0, 19.05, -5.95, 0xf0808a, [1.15, 0.75, 0.6]); for (const s of [-1, 1]) { f.add(new THREE.TorusGeometry(0.62, 0.11, 6, 12, 3.14159), { p: [s * 0.6, 18.28, -6.02], r: [0, 0, 3.14159], c: 0x4a1c10 }); for (let i = 0; i < 3; i++) f.box(5.2, 0.075, 0.075, s * 4.9, 18.5 + (i - 1) * 0.42, -5.0 + 0.3 * i, 0xfffaf0, [0, s * 0.34, s * (i - 1) * 0.16]); } f.box(0.1, 0.5, 0.1, 0, 18.6, -6.05, 0x4a1c10); this.face = new THREE.Mesh(f.build(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x33261c })); hd.add(this.face);
      this.B = NAMES.map(() => new THREE.Matrix4()); this.m = new THREE.Matrix4(); this.e = new THREE.Euler(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.reset();
    }
    reset() { this.ph = 0; this.pw = [0, 1].map((i) => ({ p: new THREE.Vector3(i ? 7 : -7, 9, -4), k: 0, sq: 0 })); this.st = { lean: 0, crouch: 0, hx: 0, hy: 0, roll: 0, fluff: 0, tw: 0 }; this.blink = 2; this.step = 0; this.turn = 0; }
    quality(n) { this.shells = n; for (const { ig } of this.meshes) { const a = ig.attributes.aL; for (let i = 0; i < n; i++) a.array[i] = (i + 1) / n; a.needsUpdate = true; ig.instanceCount = n; } }
    bone(i, parent, rx, ry, rz, dx = 0, dy = 0, dz = 0, sc = 1) { const j = J[NAMES[i]], M = this.B[i]; M.makeRotationFromEuler(this.e.set(rx, ry, rz)); M.scale(this.v.set(sc, sc, sc)); M.setPosition(j[0] + dx, j[1] + dy, j[2] + dz); this.m.makeTranslation(-j[0], -j[1], -j[2]); M.multiply(this.m); if (parent) M.premultiply(parent); return M; }
    // o：{mode, v, mood, obs, dot(世界座標), paws, t, mt, scene}
    update(dt, o) {
      const S = this.st, t = G.U.uTime.value, run = clamp((o.v - 3) / 8, 0, 1), walk = o.mode === 'walk' ? clamp(o.v / 4, 0, 1) : 0; const p0 = this.ph; this.ph += (o.mode === 'walk' ? o.v : 0) * dt * (0.47 - run * 0.09); const s = Math.sin(this.ph), c = Math.cos(this.ph); this.step = Math.floor(p0 / Math.PI) !== Math.floor(this.ph / Math.PI) ? 1 : 0;
      const box = o.mode === 'box', wig = o.mode === 'wiggle', lp = o.mode === 'leap', jump = o.mode === 'jump', hang = o.mode === 'hang', ready = o.mode === 'ready';
      const E = (k, v, r) => (S[k] += (v - S[k]) * ease(dt, r)); E('lean', wig ? 0.75 : lp ? 1.0 : box ? 0.12 : jump ? -0.35 : hang ? -0.1 : ready ? 0.3 : 0.1 + run * 0.34, 9); E('crouch', wig ? 1 : box ? 1 : ready ? 0.55 : 0, 10); E('fluff', jump ? 1 : 0, jump ? 25 : 4);
      let hx = 0, hy = 0; if (o.look) { hy = clamp(Math.atan2(-(o.look.x - this.g.position.x), -(o.look.z - this.g.position.z)), -0.9, 0.9); hx = clamp((o.look.y - 20) * 0.02, -0.35, 0.3); } E('hx', hx, 9); E('hy', hy, 9);
      const bob = Math.abs(c) * 0.75 * walk * (0.7 + run * 0.6), wag = wig ? Math.sin(t * 30) * 0.16 : 0, low = -S.crouch * (box ? 3.4 : 2.4), br = Math.sin(t * 2.1) * 0.03;
      const hip = this.bone(0, null, -S.lean * 0.55, s * 0.1 * walk, -s * 0.085 * walk + wag, s * -0.55 * walk + wag * 5, bob - 0.35 * walk + low + (wig ? 0.8 : 0), 0);
      const ch = this.bone(1, hip, -S.lean * 0.55 + br, -s * 0.16 * walk + (o.twist || 0), s * 0.1 * walk - wag * 1.4, 0, 0, 0, 1 + br * 0.3);
      const hd = this.bone(2, ch, S.lean * 0.9 + S.hx + c * 0.03 * walk, S.hy + s * 0.05 * walk, Math.sin(t * 1.3) * 0.03 - S.hy * 0.12);
      const leg = (i, k) => { const sw = hang ? Math.sin(t * 2.4 + i) * 0.35 : s * k * (0.5 + run * 0.34) * walk, up = Math.max(0, c * k) * walk; const a = lp ? 0.8 : jump ? -0.5 * k : S.crouch * -1.0; const th = this.bone(i, hip, a + sw + up * 0.5 + S.lean * 0.55, 0, 0, 0, jump ? 0 : up * 1.5, 0); this.bone(i + 1, th, -a * 0.9 - sw * 0.75 - up * 0.35 + (hang ? 0.5 : 0), 0, 0, 0, S.crouch * 1.2, 0); }; leg(3, 1); leg(5, -1);
      // 踩地：腳不要陷進馬路
      if (!hang && !lp && !jump) for (const i of [4, 6]) { const e = this.B[i].elements, j = J[NAMES[i]], y = e[1] * j[0] + e[5] * j[1] + e[9] * j[2] + e[13]; if (y < 2.2) e[13] += 2.2 - y; }
      const UB = this.u.uB.value; for (let i = 0; i < 7; i++) UB[i].copy(this.B[i]); hd && this.head.matrix.copy(hd); this.head.matrixWorldNeedsUpdate = true;
      this.u.uFluff.value = S.fluff; this.u.uWind.value.set(Math.sin(t * 1.7) * 0.18, Math.sin(t * 2.3) * 0.06, 0.25 + run * 0.7 + Math.sin(t * 3.1) * 0.1);
      this.blink -= dt; if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 3; this.eu.uLid.value = box ? 0 : jump ? 0 : this.blink < 0 ? 1 : wig ? 0 : 0.12; const pu = this.eu.uP; pu.value += ((jump ? 0.12 : box ? 1 : clamp(0.28 + (o.obs || 0) * 0.8, 0, 1)) - pu.value) * ease(dt, 8);
      // 前腳
      const inv = this.inv || (this.inv = new THREE.Vector3());
      for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1, U = this.arms[i].uP.value, W = this.pw[i], a = o.paws && o.paws[i], sh = U[0].set(sg * 4.1, 14.1, -0.6).applyMatrix4(this.B[1]);
        const ex = o.armEx ? o.armEx[i] : null; if (ex) inv.set(...ex); else if (a && a.on) { inv.set(a.w[0] - this.g.position.x, a.w[1] - this.g.position.y, -a.w[2] - this.g.position.z); } else if (hang) inv.set(sg * 3.2, 28, -3); else if (jump) inv.set(sg * 9.5, 17, -4); else if (box) inv.set(sg * 5.2, 9.2 + Math.max(0, Math.sin(t * 9 + i * 3)) * (o.scr || 0) * 3, -6.6); else if (wig || ready) inv.set(sg * 4.2, 4.4, -8.5); else if (lp) inv.set(sg * 4, 12, -16); else inv.set(sg * (7.0 - run * 0.6), 9.4 + sg * s * 0.8 * walk, -4.4 - sg * s * 2.6 * walk - run * 1.5);
        W.p.lerp(inv, a && a.on ? ease(dt, 60) : ease(dt, 11)); W.sq *= Math.exp(-dt * 9); const d = this.v.copy(W.p).sub(sh), len = d.length(), out = clamp(1 - len / 34, 0.1, 1) * 3.6; U[3].copy(W.p); U[1].copy(sh).addScaledVector(d, 0.3); U[1].x += sg * out; U[1].y -= out * 0.5; U[2].copy(sh).addScaledVector(d, 0.72); U[2].x += sg * out * 0.45; U[2].y += len > 14 ? out * 1.2 : -out * 0.25; const th = Math.pow(clamp(11 / Math.max(len, 1), 0.3, 1.1), 0.42), R = this.arms[i].uRad.value; W.fat = (W.fat || 0) + ((a && a.on && a.fat ? 1 : 0) - (W.fat || 0)) * ease(dt, 16); R.set(2.2 + W.fat * 0.3, 1.75 * th * (1 + W.fat * 0.45), 1.55 * (0.7 + th * 0.3) * (1 + W.fat * 0.25), 0.5 + W.sq * 0.7 + (a && a.on ? 0.35 : 0) + W.fat * 1.5); }
      // 尾巴
      { const U = this.tail.uP.value, b = U[0].set(0, 6.6, 1.2).applyMatrix4(hip), q = wig ? 5 : 1.9 + run * 1.5, A = wig ? 3.2 : 3.6 + (o.mood || 0) * 1.6, up = S.fluff * 6; U[1].set(b.x + Math.sin(t * q) * A * 0.35, b.y - 0.2, b.z + 8.7); U[2].set(b.x + Math.sin(t * q - 0.7) * A, b.y + 6.6 + up + Math.sin(t * 1.1), b.z + 10.5 - up * 0.5); U[3].set(b.x + Math.sin(t * q - 1.5) * A * 1.5, b.y + 12.2 + up * 1.4 + Math.sin(t * 1.3) * 0.8, b.z + 4.2 - up * 0.3); const k = 1 + S.fluff * 0.6; this.tail.uRad.value.set(1.35, 1.35 * k, 1.2 * k, 0);
        // 甩尾巴：貓轉過身，尾巴伸得很長，貼著地掃過去（位置是貓自己的座標）
        const X = o.tailEx; if (X && X.k > 0.001) { for (let i = 1; i < 4; i++) U[i].lerp(this.v.set(...X.p[i - 1]), X.k); this.tail.uRad.value.set(1.5 + X.k * 0.6, 1.35 + X.k * 1.3, 1.2 + X.k * 1.5, X.k * 0.9); } }
    }
    hitPaw(i) { this.pw[i].sq = 1; }
  };
})();
