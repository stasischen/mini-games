// 水花、霧、碎片、雨、皇冠一樣的大浪和最後的調色。粒子的飛行都在顯示卡上算，這裡只負責「發射」。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {}), V3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
  G.U = { uTime: { value: 0 }, uNoise: { value: null }, uKey: V3(1.2, 1.5, 1.5), uAmb: V3(0.3, 0.42, 0.5), uFogC: V3(0.03, 0.07, 0.09), uFogK: { value: 0.02 }, uPink: V3(1.5, 0.3, 0.8), uCyan: V3(0.2, 1.0, 1.2) };
  const FOG = 'uniform vec3 uFogC; uniform float uFogK; vec3 fogx(vec3 c,vec3 v){ float d=length(v); return mix(c,uFogC,1.-exp(-uFogK*uFogK*d*d)); }'; G.FOGX = FOG;
  class Ring {
    constructor(max, st) { this.max = max; this.st = st; this.a = new Float32Array(max * st); this.i = 0; this.lo = max; this.hi = -1; this.buf = new THREE.InstancedInterleavedBuffer(this.a, st, 1); this.buf.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < max; i++) this.a[i * st + 3] = -99; this.last = -99; }
    put(v) { const k = this.i; this.i = (k + 1) % this.max; this.lo = Math.min(this.lo, k); this.hi = Math.max(this.hi, k); this.a.set(v, k * this.st); this.last = Math.max(this.last, v[3] + v[7]); }
    flush() { if (this.hi < 0) return; this.buf.clearUpdateRanges(); this.buf.addUpdateRange(this.lo * this.st, (this.hi - this.lo + 1) * this.st); this.buf.needsUpdate = true; this.lo = this.max; this.hi = -1; }
    attr(g, n, o) { g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, o)); }
  }
  const quad = (y0) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, y0, 0, 1, y0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };
  const base = (self, max, g, mat, order) => { const r = (self.r = new Ring(max, 16)); r.attr(g, 'aP', 0); r.attr(g, 'aV', 4); r.attr(g, 'aC', 8); r.attr(g, 'aK', 12); g.instanceCount = max; self.mesh = new THREE.Mesh(g, mat); self.mesh.frustumCulled = false; self.mesh.renderOrder = order; self.tick = () => { r.flush(); self.mesh.visible = r.last > G.U.uTime.value; }; };

  // 亮點：0 拖尾亮線，1 圓光，3 星芒
  G.Sparks = class {
    constructor(max) {
      base(this, max, quad(0), new THREE.ShaderMaterial({ uniforms: { ...G.U }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: `attribute vec4 aP,aV,aC,aK; uniform float uTime; varying vec2 vQ; varying vec4 vC; varying float vK; vec3 at(float t){ float k=max(aK.x,.01); vec3 p=aP.xyz+aV.xyz*(1.-exp(-k*t))/k; p.y-=.5*aK.y*t*t; return p; }
        void main(){ float a=uTime-aP.w; vC=vec4(0.); vQ=position.xy; vK=aK.w; if(a<0.||a>aV.w){ gl_Position=vec4(2.,2.,2.,1.); return; } float u=a/aV.w; vec3 h=(viewMatrix*vec4(at(a),1.)).xyz; float W=aC.w;
          if(aK.w>.5){ float s=W*(aK.w>2.5?(1.-u):.55+.6*u); vec2 q=vec2(position.x,position.y*2.-1.); vQ=q; h.xy+=q*s; gl_Position=projectionMatrix*vec4(h,1.); vC=vec4(aC.rgb,(1.-u)*(1.-u)); return; }
          vec3 tl=(viewMatrix*vec4(at(max(0.,a-aK.z)),1.)).xyz; vec3 d=h-tl; if(dot(d,d)<1e-6) d=vec3(0.,.01,0.); vec3 sd=normalize(cross(d,h)); float px=max(W,-h.z*.0011); vec3 p=mix(h,tl,position.y)+sd*position.x*px*(1.-.7*position.y); gl_Position=projectionMatrix*vec4(p,1.); vC=vec4(aC.rgb,(1.-u*u)*(W/px)); }`,
        fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vK; void main(){ float a; if(vK>.5){ float r=length(vQ); if(r>1.) discard; a=pow(1.-r,2.4); if(vK>2.5) a=a*.7+max(0.,1.-abs(vQ.x)*16.)*pow(1.-abs(vQ.y),2.)+max(0.,1.-abs(vQ.y)*16.)*pow(1.-abs(vQ.x),2.); } else a=(1.-vQ.x*vQ.x)*pow(1.-vQ.y,1.6); gl_FragColor=vec4(vC.rgb*vC.a*a,1.); }` }), 20);
    }
    add(x, y, z, vx, vy, vz, life, r, g, b, size, drag, grav, len, kind, delay = 0) { this.r.put([x, y, z, G.U.uTime.value + delay, vx, vy, vz, life, r, g, b, size, drag, grav, len, kind]); }
  };

  // 水珠：拉長的一滴，邊緣亮、中間透，會被霓虹染色
  G.Drops = class {
    constructor(max) {
      base(this, max, quad(-1), new THREE.ShaderMaterial({ uniforms: { ...G.U }, transparent: true, depthWrite: false,
        vertexShader: `attribute vec4 aP,aV,aC,aK; uniform float uTime; varying vec2 vQ; varying vec4 vC; varying vec3 vV,vW; void main(){ float a=uTime-aP.w; vQ=position.xy; vC=vec4(0.); if(a<0.||a>aV.w){ gl_Position=vec4(2.,2.,2.,1.); return; } float u=a/aV.w; vec3 p=aP.xyz+aV.xyz*a; p.y-=9.*a*a; vec3 v=aV.xyz; v.y-=18.*a; if(p.y<aK.y){ gl_Position=vec4(2.,2.,2.,1.); return; } vec4 c=viewMatrix*vec4(p,1.); vec2 d=(viewMatrix*vec4(v,0.)).xy; float l=length(d); d=l>.01?d/l:vec2(0.,1.); float s=aC.w*(1.-u*.45); float st=min(1.+l*.10,2.6); c.xy+=d*position.y*s*st+vec2(d.y,-d.x)*position.x*s; vW=p; vV=c.xyz; vC=vec4(aC.rgb,aK.x*smoothstep(1.,.8,u)); gl_Position=projectionMatrix*c; }`,
        fragmentShader: `varying vec2 vQ; varying vec4 vC; varying vec3 vV,vW; uniform vec3 uPink,uCyan,uKey; ${FOG} void main(){ float r=dot(vQ,vQ); if(r>1.) discard; float e=smoothstep(.25,.95,r); vec3 c=vC.rgb*(.35+.7*e)+uCyan*smoothstep(.1,.9,-vQ.x)*e*.5+uPink*smoothstep(.1,.9,vQ.x)*e*.5; c+=uKey*1.3*smoothstep(.16,.0,length(vQ-vec2(-.3,.38))); gl_FragColor=vec4(fogx(c,vV),vC.a*(.38+.6*e)*smoothstep(1.,.9,r)); }` }), 14);
    }
    add(x, y, z, vx, vy, vz, life, size, al = 0.9, floor = -0.2, c = [0.45, 0.75, 0.72], delay = 0) { this.r.put([x, y, z, G.U.uTime.value + delay, vx, vy, vz, life, c[0], c[1], c[2], size, al, floor, 0, 0]); }
  };

  // 水霧和煙
  G.Smoke = class {
    constructor(max) {
      base(this, max, quad(-1), new THREE.ShaderMaterial({ uniforms: { ...G.U }, transparent: true, depthWrite: false,
        vertexShader: `attribute vec4 aP,aV,aC,aK; uniform float uTime; varying vec2 vQ; varying vec4 vC; varying vec2 vS; varying vec3 vV; void main(){ float a=uTime-aP.w; vQ=position.xy; vC=vec4(0.); if(a<0.||a>aV.w){ gl_Position=vec4(2.,2.,2.,1.); return; } float u=a/aV.w; float dk=aK.w; vec3 p=aP.xyz+aV.xyz*(1.-exp(-dk*a))/dk; float s=mix(aK.x,aK.y,1.-pow(1.-u,2.4)); vec4 c=viewMatrix*vec4(p,1.); float sd=fract(aP.w*7.31+aP.x*3.7+aP.z*1.9); float an=sd*6.28+a*(sd-.5)*.8; c.xy+=mat2(cos(an),sin(an),-sin(an),cos(an))*position.xy*s; vC=vec4(aC.rgb,aK.z*smoothstep(0.,.08,u)*pow(1.-u,1.5)); vS=vec2(sd*7.3,a*.03); vV=c.xyz; gl_Position=projectionMatrix*c; }`,
        fragmentShader: `varying vec2 vQ; varying vec4 vC; varying vec2 vS; varying vec3 vV; uniform sampler2D uNoise; uniform vec3 uPink,uCyan,uAmb; ${FOG} void main(){ float r=dot(vQ,vQ); if(r>1.) discard; vec4 n=texture2D(uNoise,vQ*.21+vS.xx+vec2(0.,vS.y)); float d=n.r*.62+n.g*.38; float a=smoothstep(.2,.8,d*1.2-r*.66+.12)*(1.-r); vec3 l=uAmb*1.5+uPink*.22*smoothstep(-.6,1.,vQ.x)+uCyan*.22*smoothstep(-.6,1.,-vQ.x)+.25; gl_FragColor=vec4(fogx(vC.rgb*l*(.6+.7*d),vV),a*vC.a); }` }), 12);
    }
    add(x, y, z, vx, vy, vz, life, s0, s1, al, c = [0.8, 0.95, 0.95], drag = 1.6, delay = 0) { this.r.put([x, y, z, G.U.uTime.value + delay, vx, vy, vz, life, c[0], c[1], c[2], 0, s0, s1, al, drag]); }
  };

  // 碎片：鐵皮、木板、燈管。會掉到水裡
  G.Bits = class {
    constructor(max) {
      const b = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal);
      base(this, max, g, new THREE.ShaderMaterial({ uniforms: { ...G.U }, vertexShader: `attribute vec4 aP,aV,aC,aK; uniform float uTime; uniform vec3 uKey,uAmb,uPink,uCyan; varying vec3 vC,vV; void main(){ float a=uTime-aP.w; if(a<0.||a>aV.w){ gl_Position=vec4(2.,2.,2.,1.); return; } vec3 p=aP.xyz+aV.xyz*a; p.y-=7.*a*a; float s=aC.w*smoothstep(aV.w,aV.w-.3,a); vec3 ax=normalize(aK.xyz-.5+1e-3); float an=a*(3.+7.*aK.x)+aK.y*6.; vec3 q=position*s*mix(vec3(1.4,.06,2.2),vec3(.16,.16,2.6),step(.62,aK.z)); vec3 n=normal; float C=cos(an),S=sin(an); q=q*C+cross(ax,q)*S+ax*dot(ax,q)*(1.-C); n=n*C+cross(ax,n)*S+ax*dot(ax,n)*(1.-C); vC=aC.rgb*(uAmb*(1.2+.6*n.y)+uKey*max(0.,dot(n,normalize(vec3(-.3,.8,.5))))+uPink*.5*max(0.,n.x)+uCyan*.5*max(0.,-n.x)); vec4 v=viewMatrix*vec4(p+q,1.); vV=v.xyz; gl_Position=projectionMatrix*v; }`, fragmentShader: `varying vec3 vC,vV; ${FOG} void main(){ gl_FragColor=vec4(fogx(vC,vV),1.); }` }), 1);
    }
    add(x, y, z, vx, vy, vz, life, c, size) { const R = Math.random; this.r.put([x, y, z, G.U.uTime.value, vx, vy, vz, life, c[0], c[1], c[2], size, R(), R(), R(), 0]); }
  };

  // 一圈衝上天的水牆
  G.Crowns = class {
    constructor(n) { const g = new THREE.CylinderGeometry(1, 1, 1, 48, 10, true); g.translate(0, 0.5, 0); this.g = new THREE.Group(); this.i = 0; this.l = [...Array(n)].map(() => { const u = { ...G.U, uA: { value: -9 }, uS: { value: new THREE.Vector3(1, 1, 1) }, uX: { value: 0 } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `uniform float uA,uX; uniform vec3 uS; uniform sampler2D uNoise; varying vec2 v; varying vec3 vV,vN; void main(){ v=uv; float t=uA; float h=uS.y*max(0.,(t*3.2-t*t*2.5)); float n=texture2D(uNoise,vec2(uv.x*2.,uX)).r; float n2=texture2D(uNoise,vec2(uv.x*5.,uX+.4)).g; h*=.45+n*.75+n2*.35; float r=uS.x*(.7+t*.75+position.y*position.y*(.35+.3*n)); vec3 p=vec3(position.x*r,position.y*h,position.z*r); vN=normalize(vec3(position.x,.5,position.z)); vec4 q=modelViewMatrix*vec4(p,1.); vV=q.xyz; gl_Position=projectionMatrix*q; }`,
      fragmentShader: `uniform float uA,uX; uniform sampler2D uNoise; uniform vec3 uPink,uCyan,uKey,uAmb; varying vec2 v; varying vec3 vV,vN; ${FOG} void main(){ float n=texture2D(uNoise,vec2(v.x*4.,v.y*.55-uA*.7+uX)).g; float n2=texture2D(uNoise,vec2(v.x*9.,v.y*1.3-uA*1.1)).a; float k=n*.65+n2*.35; float a=smoothstep(.30+v.y*.34+uA*.24,.62+v.y*.3+uA*.24,k+.18)*smoothstep(1.25,.75,uA); if(a<.01) discard; vec3 c=vec3(.16,.42,.40)*(uAmb*2.+.35)+vec3(.8,.95,.95)*smoothstep(.5,.9,k)*.75+uPink*.45*max(0.,vN.x)+uCyan*.45*max(0.,-vN.x)+uKey*.35*smoothstep(.62,.8,k); gl_FragColor=vec4(fogx(c,vV),a*.86); }` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 11; this.g.add(m); return { m, u, t: 9, v: 1 }; }); }
    add(x, z, r, h, speed = 1) { const c = this.l[this.i++ % this.l.length]; c.m.position.set(x, -0.1, z); c.u.uS.value.set(r, h, 0); c.u.uX.value = Math.random(); c.t = 0; c.v = speed; }
    tick(dt) { for (const c of this.l) { c.t += dt * c.v; c.m.visible = c.t < 1.25; c.u.uA.value = c.t; } }
  };

  // 雨：鏡頭前一大盒雨絲，一直循環
  G.Rain = class {
    constructor(n) { const g = quad(0), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; this.u = { ...G.U, uC: V3(0, 0, 0), uK: { value: 1 }, uW: V3(0.1, -1, 0) }; this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 aS; uniform float uTime; uniform vec3 uC,uW; varying float vA; void main(){ vec3 b=vec3(26.,20.,30.); vec3 p=aS.xyz*b+uW*uTime*(24.+aS.w*8.); p=mod(p-uC+b*.5,b)-b*.5+uC; vec4 h=viewMatrix*vec4(p,1.),t=viewMatrix*vec4(p-uW*(.5+aS.w*.5),1.); vec3 s=normalize(cross(t.xyz-h.xyz,h.xyz)); vec3 q=mix(h.xyz,t.xyz,position.y)+s*position.x*max(.008,-h.z*.0009); vA=(1.-abs(position.y-.3))*smoothstep(1.,4.,-h.z); gl_Position=projectionMatrix*vec4(q,1.); }', fragmentShader: 'varying float vA; uniform float uK; uniform vec3 uCyan; void main(){ gl_FragColor=vec4((vec3(.5,.6,.7)+uCyan*.1)*vA*.32*uK,1.); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 15; }
  };

  // 後製：泛光、光束、調色
  G.Post = class {
    constructor(r) {
      this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
      const V = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', S = (f, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false }), t = () => ({ value: null }), n = (x) => ({ value: x });
      this.copy = S('uniform sampler2D a; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.); c+=min(texture2D(a,v+o*px).rgb,vec3(6.)); } c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.85,2.2,l),1.); }', { a: t(), px: n(new THREE.Vector2()) });
      this.blur = S('uniform sampler2D a; uniform vec2 d; void main(){ vec3 c=texture2D(a,v).rgb*.227; c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316; c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }', { a: t(), d: n(new THREE.Vector2()) });
      this.ray = S('uniform sampler2D a; uniform vec2 c; uniform float k; void main(){ vec2 d=(c-v)*.07; vec2 p=v; vec3 s=vec3(0.); float w=1.; for(int i=0;i<11;i++){ s+=texture2D(a,p).rgb*w; p+=d; w*=.88; } gl_FragColor=vec4(s*.16*k,1.); }', { a: t(), c: n(new THREE.Vector2(0.5, 0.9)), k: n(1) });
      this.fin = S(`uniform sampler2D a,b1,b2,ry; uniform float ex,vg,ab,tm,sat,fl,red; uniform vec3 tint; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
        void main(){ vec2 q=v-.5; vec3 c; if(ab>.0005){ vec2 o=q*ab; c=vec3(texture2D(a,v-o).r,texture2D(a,v).g,texture2D(a,v+o).b); } else c=texture2D(a,v).rgb; c=min(c,vec3(20.)); c+=texture2D(b1,v).rgb*.45+texture2D(b2,v).rgb*.75+texture2D(ry,v).rgb; c*=ex; c=aces(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat); c=mix(c,c*c*(3.-2.*c),.25); c=mix(c*vec3(.92,1.,1.10),c*vec3(1.05,1.,.95),smoothstep(.05,.6,l)); float e=length(q*vec2(1.05,1.))*1.4; c*=1.-vg*smoothstep(.35,1.05,e); c=mix(c,vec3(.85,.03,.02),red*smoothstep(.45,1.1,e)); c=mix(c,tint,fl); c=pow(max(c,0.),vec3(1./2.2)); c+=(h(v*917.+tm)-.5)*.016; gl_FragColor=vec4(c,1.); }`,
        { a: t(), b1: t(), b2: t(), ry: t(), ex: n(1), vg: n(0.5), ab: n(0), tm: n(0), sat: n(1.12), fl: n(0), red: n(0), tint: n(new THREE.Vector3()) });
      this.half = r.capabilities.isWebGL2 && (r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')); this.rt = {};
    }
    size(w, h, T) { for (const k in this.rt) this.rt[k].dispose(); const ty = this.half ? THREE.HalfFloatType : THREE.UnsignedByteType, mk = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: ty, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); this.w = w; this.h = h; this.T = T; this.rt = { main: mk(w, h, { depthBuffer: true, samples: T.msaa }), a1: mk(w / 4, h / 4), a2: mk(w / 4, h / 4), b1: mk(w / 12, h / 12), b2: mk(w / 12, h / 12), ry: mk(w / 6, h / 6) }; }
    pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
    run(o) {
      const R = this.rt, B = this.blur.uniforms; this.copy.uniforms.a.value = R.main.texture; this.copy.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.copy, R.a1); const bl = (s, d, x, y) => { B.a.value = s.texture; B.d.value.set(x / d.width, y / d.height); this.pass(this.blur, d); };
      bl(R.a1, R.a2, 1, 0); bl(R.a2, R.a1, 0, 1); bl(R.a1, R.b1, 1, 0); bl(R.b1, R.b2, 0, 1.3); bl(R.b2, R.b1, 1.8, 0); bl(R.b1, R.b2, 0, 1.8);
      const u = this.fin.uniforms; if (this.T.rays && o.ray > 0.01) { const q = this.ray.uniforms; q.a.value = R.a1.texture; q.c.value.copy(o.rayAt); q.k.value = o.ray; this.pass(this.ray, R.ry); } else { this.r.setRenderTarget(R.ry); this.r.clear(); }
      u.a.value = R.main.texture; u.b1.value = R.a1.texture; u.b2.value = R.b2.texture; u.ry.value = R.ry.texture; u.ex.value = o.ex; u.ab.value = o.ab; u.tm.value = (G.U.uTime.value * 7) % 13; u.sat.value = o.sat; u.fl.value = o.fl; u.red.value = o.red; u.tint.value.copy(o.tint); this.pass(this.fin, null);
    }
  };
})();
