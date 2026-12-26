// 灰塵、碎片、水花、天空、海、雷射和最後的調色。粒子的飛行都在顯示卡上算，CPU 只負責「發射」。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {}), V3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
  const SUN = new THREE.Vector3(0.5, 0.72, -1).normalize();
  // 所有特效共用的數值
  G.U = { uTime: { value: 0 }, uNoise: { value: null }, uSun: { value: SUN.clone() }, uSunC: V3(2.6, 1.55, 0.78), uAmb: V3(0.5, 0.4, 0.42), uFogC: V3(0.9, 0.5, 0.3), uFogS: V3(1.5, 0.8, 0.35), uFogK: { value: 0.0026 }, uStomp: { value: new THREE.Vector4(0, 0, -9, 0) }, uDusk: { value: 0 } };

  // 遠處的霧往太陽那邊會更亮更暖
  { const C = THREE.ShaderChunk; C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogP;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\n vFogDepth=-mvPosition.z; vFogP=mvPosition.xyz;\n#endif'; C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogP; uniform float fogDensity;\n#endif'; C.fog_fragment = '#ifdef USE_FOG\n { float ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth); float sk=pow(max(0.,dot(normalize(vFogP),normalize(vec3(.31,.42,-1.)))),6.); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*mix(vec3(1.),vec3(1.7,1.35,.95),sk),ff); }\n#endif'; }
  const FOG = 'uniform vec3 uFogC; uniform float uFogK; vec3 fogx(vec3 c,vec3 v){ float d=-v.z; float ff=1.-exp(-uFogK*uFogK*d*d); float sk=pow(max(0.,dot(normalize(v),normalize(vec3(.31,.42,-1.)))),6.); return mix(c,uFogC*mix(vec3(1.),vec3(1.7,1.35,.95),sk),ff); }';

  // 環狀緩衝的粒子
  class Ring {
    constructor(max, stride) { this.max = max; this.st = stride; this.a = new Float32Array(max * stride); this.i = 0; this.lo = max; this.hi = -1; this.buf = new THREE.InstancedInterleavedBuffer(this.a, stride, 1); this.buf.setUsage(THREE.DynamicDrawUsage); }
    next() { const k = this.i; this.i = (k + 1) % this.max; this.lo = Math.min(this.lo, k); this.hi = Math.max(this.hi, k); return k * this.st; }
    flush() { if (this.hi < 0) return; this.buf.clearUpdateRanges(); this.buf.addUpdateRange(this.lo * this.st, (this.hi - this.lo + 1) * this.st); this.buf.needsUpdate = true; this.lo = this.max; this.hi = -1; }
    attr(g, name, off, n = 4) { g.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buf, n, off)); }
    put(v) { const i = this.next(), a = this.a; for (let k = 0; k < v.length; k++) a[i + k] = v[k]; }
    clear(k = 3) { for (let i = 0; i < this.max; i++) this.a[i * this.st + k] = -99; this.lo = 0; this.hi = this.max - 1; }
  }

  // 亮點：0 拖尾亮線，1 圓光，3 星芒
  G.Sparks = class {
    constructor(max) {
      const r = (this.r = new Ring(max, 16)), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
      r.attr(g, 'aP', 0); r.attr(g, 'aV', 4); r.attr(g, 'aC', 8); r.attr(g, 'aK', 12); g.instanceCount = max;
      const m = new THREE.ShaderMaterial({ uniforms: { ...G.U }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: `attribute vec4 aP,aV,aC,aK; uniform float uTime; varying vec2 vQ; varying vec4 vC; varying float vK; vec3 at(float t){ float k=max(aK.x,.01); vec3 p=aP.xyz+aV.xyz*(1.-exp(-k*t))/k; p.y-=.5*aK.y*t*t; return p; }
        void main(){ float a=uTime-aP.w; vC=vec4(0.); vQ=position.xy; vK=aK.w; if(a<0.||a>aV.w){ gl_Position=vec4(2.,2.,2.,1.); return; } float u=a/aV.w; vec3 h=(viewMatrix*vec4(at(a),1.)).xyz; float W=aC.w;
          if(aK.w>.5){ float s=W*(aK.w>2.5?(1.-u):.55+.6*u); vec2 q=vec2(position.x,position.y*2.-1.); vQ=q; h.xy+=q*s; gl_Position=projectionMatrix*vec4(h,1.); vC=vec4(aC.rgb,(1.-u)*(1.-u)); return; }
          vec3 tl=(viewMatrix*vec4(at(max(0.,a-aK.z)),1.)).xyz; vec3 d=h-tl; if(dot(d,d)<1e-6) d=vec3(0.,.01,0.); vec3 sd=normalize(cross(d,h)); float px=max(W,-h.z*.0011); vec3 p=mix(h,tl,position.y)+sd*position.x*px*(1.-.7*position.y); gl_Position=projectionMatrix*vec4(p,1.); vC=vec4(aC.rgb,(1.-u*u)*(W/px)); }`,
        fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vK; void main(){ float a; if(vK>.5){ float r=length(vQ); if(r>1.) discard; a=pow(1.-r,2.4); if(vK>2.5) a=a*.7+max(0.,1.-abs(vQ.x)*16.)*pow(1.-abs(vQ.y),2.)+max(0.,1.-abs(vQ.y)*16.)*pow(1.-abs(vQ.x),2.); } else a=(1.-vQ.x*vQ.x)*pow(1.-vQ.y,1.6); gl_FragColor=vec4(vC.rgb*vC.a*a,1.); }` });
      this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; r.clear();
    }
    add(x, y, z, vx, vy, vz, life, r, g, b, size, drag, grav, len, kind, delay = 0) { this.r.put([x, y, z, G.U.uTime.value + delay, vx, vy, vz, life, r, g, b, size, drag, grav, len, kind]); }
  };

  // 灰塵和水霧：從太陽那側打亮
  G.Smoke = class {
    constructor(max) {
      const r = (this.r = new Ring(max, 16)), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
      r.attr(g, 'aP', 0); r.attr(g, 'aV', 4); r.attr(g, 'aS', 8); r.attr(g, 'aC', 12); g.instanceCount = max;
      const m = new THREE.ShaderMaterial({ uniforms: { ...G.U }, transparent: true, depthWrite: false,
        vertexShader: `attribute vec4 aP,aV,aS,aC; uniform float uTime; varying vec2 vQ; varying vec4 vC; varying vec2 vS; varying vec3 vV;
        void main(){ float a=uTime-aP.w; vQ=position.xy; vC=vec4(0.); if(a<0.||a>aV.w){ gl_Position=vec4(2.,2.,2.,1.); return; } float u=a/aV.w; float dk=aC.w; vec3 p=aP.xyz+aV.xyz*(1.-exp(-dk*a))/dk; float s=mix(aS.x,aS.y,1.-pow(1.-u,2.4)); vec4 c=viewMatrix*vec4(p,1.); float an=aS.w*6.28+a*(aS.w-.5)*.8; vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*position.xy*s;
          vC=vec4(aC.rgb,aS.z*smoothstep(0.,.06,u)*pow(1.-u,1.5)); vS=vec2(aS.w*7.3,a*.03); c.xy+=q; vV=c.xyz; vQ=position.xy; gl_Position=projectionMatrix*c; }`,
        fragmentShader: `varying vec2 vQ; varying vec4 vC; varying vec2 vS; varying vec3 vV; uniform sampler2D uNoise; uniform vec3 uSunC,uAmb; ${FOG}
        void main(){ float r=dot(vQ,vQ); if(r>1.) discard; vec4 n=texture2D(uNoise,vQ*.21+vS.xx+vec2(0.,vS.y)); float d=n.r*.62+n.g*.38; float a=smoothstep(.2,.8,d*1.2-r*.66+.12)*(1.-r); vec3 l=uAmb+uSunC*(.22+.5*pow(1.-a,2.)); gl_FragColor=vec4(fogx(vC.rgb*l*(.6+.7*d),vV),a*vC.a); }` });
      this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; r.clear();
    }
    add(x, y, z, vx, vy, vz, life, s0, s1, al, c = [0.86, 0.72, 0.58], drag = 1.6, delay = 0) { this.r.put([x, y, z, G.U.uTime.value + delay, vx, vy, vz, life, s0, s1, al, Math.random(), c[0], c[1], c[2], drag]); }
  };

  // 碎片：小方塊，會落地彈一下、停住、慢慢不見
  G.Bits = class {
    constructor(max) {
      const b = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(), r = (this.r = new Ring(max, 16)); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal); r.attr(g, 'aP', 0); r.attr(g, 'aV', 4); r.attr(g, 'aC', 8); r.attr(g, 'aK', 12); g.instanceCount = max;
      const m = new THREE.ShaderMaterial({ uniforms: { ...G.U },
        vertexShader: `attribute vec4 aP,aV,aC,aK; uniform float uTime; uniform vec3 uSun,uSunC,uAmb; varying vec3 vC,vV;
        void main(){ float a=uTime-aP.w; if(a<0.||a>aV.w){ gl_Position=vec4(2.,2.,2.,1.); return; } const float g=26.; float fl=aK.w; float h=max(0.,aP.y-fl); float th=(aV.y+sqrt(max(0.,aV.y*aV.y+2.*g*h)))/g; vec3 p=aP.xyz; float sp;
          if(a<th){ p+=aV.xyz*a; p.y-=.5*g*a*a; sp=a; } else { float v2=(g*th-aV.y)*.36, t2=a-th, tb=2.*v2/g; p.xz+=aV.xz*th+aV.xz*.45*min(t2,tb); p.y=fl+max(0.,v2*t2-.5*g*t2*t2)+aC.w*.2; sp=th+min(t2,tb)*.6; }
          float s=aC.w*smoothstep(aV.w,aV.w-.5,a); vec3 ax=normalize(aK.xyz-.5+1e-3); float an=sp*(7.+9.*aK.x)+aK.y*6.; vec3 q=position*s*mix(vec3(1.),vec3(1.7,.3,.8),step(.35,aK.z)); vec3 n=normal; float C=cos(an),S=sin(an); q=q*C+cross(ax,q)*S+ax*dot(ax,q)*(1.-C); n=n*C+cross(ax,n)*S+ax*dot(ax,n)*(1.-C);
          vC=aC.rgb*(uAmb*(.6+.5*n.y)+uSunC*max(0.,dot(n,uSun))*.8); vec4 v=viewMatrix*vec4(p+q,1.); vV=v.xyz; gl_Position=projectionMatrix*v; }`,
        fragmentShader: `varying vec3 vC,vV; ${FOG} void main(){ gl_FragColor=vec4(fogx(vC,vV),1.); }` });
      this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; r.clear();
    }
    add(x, y, z, vx, vy, vz, life, c, size, floor) { const R = Math.random; this.r.put([x, y, z, G.U.uTime.value, vx, vy, vz, life, c[0], c[1], c[2], size, R(), R(), R(), floor]); }
  };

  G.Sky = class {
    constructor() {
      this.u = { ...G.U, uGlow: { value: 1 } };
      const m = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
        fragmentShader: `varying vec3 vD; uniform sampler2D uNoise; uniform float uTime,uDusk; uniform vec3 uFogC,uSunC; void main(){ vec3 d=normalize(vD); float h=max(0.,d.y); vec3 S=normalize(vec3(.34,.075-.09*uDusk,-1.)); float a=max(0.,dot(d,S)); vec3 hz=uFogC*mix(vec3(1.),vec3(1.7,1.35,.95),pow(a,6.)); vec3 up=mix(vec3(.23,.22,.42),vec3(.018,.028,.085),uDusk); vec3 mid=mix(vec3(.85,.40,.36),vec3(.16,.10,.24),uDusk);
          vec3 c=mix(hz,mid,smoothstep(0.,.22,h)); c=mix(c,up,smoothstep(.12,.62,h)); vec2 q=d.xz/(h+.16); float n=texture2D(uNoise,q*vec2(.05,.11)+uTime*.0012).r*.6+texture2D(uNoise,q*vec2(.13,.3)-uTime*.0016).g*.4; float cl=smoothstep(.46,.78,n)*smoothstep(.01,.1,h); vec3 cc=mix(vec3(1.25,.52,.30),vec3(.30,.14,.26),uDusk)*(.55+1.2*pow(a,3.)); c=mix(c,cc,cl*.8);
          c+=uSunC*(smoothstep(.9988,.9993,a)*2.6*(1.-uDusk*.6)+pow(a,220.)*.55+pow(a,22.)*.16); float st=step(.9975,texture2D(uNoise,d.xy*9.+d.z*3.).b)*uDusk*h*3.; c+=st; gl_FragColor=vec4(c,1.); }` });
      this.mesh = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -5;
    }
  };

  G.Sea = class {
    constructor() {
      const g = new THREE.PlaneGeometry(1800, 900); g.rotateX(-Math.PI / 2); g.translate(0, -1.4, -737 - 450);
      this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...G.U }, vertexShader: 'varying vec3 vW,vV; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 v=viewMatrix*w; vV=v.xyz; gl_Position=projectionMatrix*v; }',
        fragmentShader: `varying vec3 vW,vV; uniform sampler2D uNoise; uniform float uTime,uDusk; uniform vec3 uSunC,uSun; ${FOG} void main(){ vec2 p=vW.xz; vec3 n=texture2D(uNoise,p*.013+uTime*.012).rgb+texture2D(uNoise,p*.041-uTime*.02).gbr-1.; vec3 N=normalize(vec3(n.x*.55,1.,n.y*.55)); vec3 V=normalize(cameraPosition-vW); vec3 S=normalize(vec3(.34,.12,-1.)); vec3 R=reflect(-V,N); float f=.06+.94*pow(1.-max(0.,dot(N,V)),4.); vec3 c=mix(vec3(.03,.10,.13),vec3(.012,.02,.05),uDusk)+uFogC*f*.75; c+=uSunC*pow(max(0.,dot(R,S)),60.)*2.4; gl_FragColor=vec4(fogx(c,vV*.75),1.); }` })); this.mesh.frustumCulled = false;
    }
  };

  // 雷射：一條光加一顆大紅點
  G.Laser = class {
    constructor() {
      this.g = new THREE.Group(); const A = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }; this.u = { uTime: G.U.uTime, k: { value: 0 }, A: V3(0, 0, 0), B: V3(0, 0, 0) };
      this.beam = new THREE.Mesh(new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({ ...A, uniforms: this.u, vertexShader: 'uniform vec3 A,B; varying vec2 q; void main(){ q=position.xy; vec3 a=(viewMatrix*vec4(A,1.)).xyz,b=(viewMatrix*vec4(B,1.)).xyz; vec3 s=normalize(cross(b-a,a)); vec3 p=mix(a,b,position.y)+s*position.x*.55; gl_Position=projectionMatrix*vec4(p,1.); }', fragmentShader: 'varying vec2 q; uniform float k,uTime; void main(){ float x=abs(q.x); float a=pow(1.-x,3.)*.5+smoothstep(.22,.05,x)*1.6; gl_FragColor=vec4(vec3(2.6,.10,.06)*a*k*(.75+.25*sin(q.y*60.-uTime*30.)),1.); }' }));
      this.dot = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...A, depthTest: false, uniforms: this.u, vertexShader: 'uniform vec3 B; varying vec2 q; void main(){ q=position.xy; vec4 v=viewMatrix*vec4(B+vec3(0.,.5,0.),1.); v.xy+=position.xy*vec2(3.6,2.3); gl_Position=projectionMatrix*v; }', fragmentShader: 'varying vec2 q; uniform float k,uTime; void main(){ float r=length(q); if(r>1.) discard; float c=smoothstep(.40,.30,r); vec3 o=vec3(3.2,.08,.05)*(pow(1.-r,2.)*.9+c)+vec3(1.6,1.1,.9)*smoothstep(.22,.05,r); float w=fract(uTime*1.6); o+=vec3(2.4,.12,.08)*smoothstep(.09,0.,abs(r-.4-w*.55))*(1.-w); gl_FragColor=vec4(o*k,1.); }' }));
      this.beam.frustumCulled = this.dot.frustumCulled = false; this.beam.renderOrder = 18; this.dot.renderOrder = 19; this.g.add(this.beam, this.dot);
    }
  };

  // 後製：泛光、光束、模型街景的移軸模糊、調色、從畫面底下漫上來的夜色
  G.Post = class {
    constructor(r) {
      this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
      const V = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', S = (f, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false }), t = () => ({ value: null }), n = (x) => ({ value: x });
      this.copy = S('uniform sampler2D a; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.); c+=min(texture2D(a,v+o*px).rgb,vec3(6.)); } gl_FragColor=vec4(c*.25,1.); }', { a: t(), px: n(new THREE.Vector2()) });
      this.bright = S('uniform sampler2D a; void main(){ vec3 c=texture2D(a,v).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(1.15,2.6,l),1.); }', { a: t() });
      this.blur = S('uniform sampler2D a; uniform vec2 d; void main(){ vec3 c=texture2D(a,v).rgb*.227; c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316; c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }', { a: t(), d: n(new THREE.Vector2()) });
      this.ray = S('uniform sampler2D a; uniform vec2 c; uniform float k; void main(){ vec2 d=(c-v)*.07; vec2 p=v; vec3 s=vec3(0.); float w=1.; for(int i=0;i<11;i++){ s+=texture2D(a,p).rgb*w; p+=d; w*=.88; } gl_FragColor=vec4(s*.16*k,1.); }', { a: t(), c: n(new THREE.Vector2(0.5, 0.9)), k: n(1) });
      this.fin = S(`uniform sampler2D a,b1,b2,ry,tl,nz; uniform float ex,vg,ab,tm,sat,fl,tk,ti,night; uniform vec2 fo; uniform vec3 tint; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
        void main(){ vec2 q=v-.5; vec3 c; if(ab>.0005){ vec2 o=q*ab; c=vec3(texture2D(a,v-o).r,texture2D(a,v).g,texture2D(a,v+o).b); } else c=texture2D(a,v).rgb; c=min(c,vec3(20.));
          float bk=max(smoothstep(fo.y,fo.y+.24,v.y),smoothstep(fo.x,fo.x-.2,v.y))*tk; c=mix(c,texture2D(tl,v).rgb,bk);
          c+=texture2D(b1,v).rgb*.35+texture2D(b2,v).rgb*.6+texture2D(ry,v).rgb; c*=ex;
          float nn=texture2D(nz,vec2(v.x*.6+ti*.02,v.y*.5-ti*.05)).r; float ng=smoothstep(night+.10,night-.20,v.y+(nn-.5)*.22); c=mix(c,c*vec3(.10,.13,.30)+vec3(.004,.008,.028),ng*.94);
          c=aces(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat); c=mix(c,c*c*(3.-2.*c),.22); c=mix(c*vec3(.94,.97,1.12),c*vec3(1.05,1.,.92),smoothstep(.05,.6,l)); c=mix(c,tint,fl); c*=1.-vg*smoothstep(.3,1.05,length(q*vec2(1.05,1.))*1.4); c=pow(max(c,0.),vec3(1./2.2)); c+=(h(v*917.+tm)-.5)*.018; gl_FragColor=vec4(c,1.); }`,
        { a: t(), b1: t(), b2: t(), ry: t(), tl: t(), nz: G.U.uNoise, ex: n(1), vg: n(0.42), ab: n(0), tm: n(0), ti: G.U.uTime, sat: n(1.16), fl: n(0), tk: n(1), night: n(-1), fo: n(new THREE.Vector2(0.14, 0.62)), tint: n(new THREE.Vector3()) });
      this.half = r.capabilities.isWebGL2 && (r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')); this.rt = {};
    }
    size(w, h, T) {
      for (const k in this.rt) this.rt[k].dispose(); const ty = this.half ? THREE.HalfFloatType : THREE.UnsignedByteType, mk = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: ty, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
      this.w = w; this.h = h; this.T = T; this.rt = { main: mk(w, h, { depthBuffer: true, samples: T.msaa }), t1: mk(w / 3, h / 3), t2: mk(w / 3, h / 3), a1: mk(w / 5, h / 5), a2: mk(w / 5, h / 5), b1: mk(w / 12, h / 12), b2: mk(w / 12, h / 12), ry: mk(w / 6, h / 6) };
    }
    pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
    run(o) {
      const R = this.rt, B = this.blur.uniforms; this.copy.uniforms.a.value = R.main.texture; this.copy.uniforms.px.value.set(0.8 / this.w, 0.8 / this.h); this.pass(this.copy, R.t1); this.bright.uniforms.a.value = R.t1.texture; this.pass(this.bright, R.a1);
      const bl = (s, d, x, y) => { B.a.value = s.texture; B.d.value.set(x / d.width, y / d.height); this.pass(this.blur, d); };
      if (this.T.tilt) { bl(R.t1, R.t2, 0.8, 0); bl(R.t2, R.t1, 0, 0.8); }
      bl(R.a1, R.a2, 1, 0); bl(R.a2, R.a1, 0, 1); bl(R.a1, R.b1, 1, 0); bl(R.b1, R.b2, 0, 1.3); bl(R.b2, R.b1, 1.8, 0); bl(R.b1, R.b2, 0, 1.8);
      const u = this.fin.uniforms; if (this.T.rays && o.ray > 0.01) { const q = this.ray.uniforms; q.a.value = R.a1.texture; q.c.value.copy(o.rayAt); q.k.value = o.ray; this.pass(this.ray, R.ry); } else { this.r.setRenderTarget(R.ry); this.r.clear(); }
      u.a.value = R.main.texture; u.tl.value = R.t1.texture; u.b1.value = R.a1.texture; u.b2.value = R.b2.texture; u.ry.value = R.ry.texture; u.ex.value = o.ex; u.ab.value = o.ab; u.tm.value = (G.U.uTime.value * 7) % 13; u.sat.value = o.sat; u.night.value = o.night; u.tk.value = this.T.tilt ? o.tilt : 0; u.fo.value.set(o.f0, o.f1); this.pass(this.fin, null);
    }
  };
})();
