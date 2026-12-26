// 水面。一張會起伏的網子：龍王頂起來的鼓包、一圈圈的漣漪、打過來的大浪，倒影是真的再畫一次。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {}), NB = 8, NR = 8;
  G.Water = class {
    constructor() {
      const nx = 110, nz = 150, p = [], ix = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const a = (i / nx) * 2 - 1, v = j / nz; p.push(24 * (0.55 * a + 0.45 * a * a * a), 0, 9 - 96 * (0.35 * v + 0.65 * v * v)); if (i < nx && j < nz) { const k = j * (nx + 1) + i; ix.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const v4 = (n) => ({ value: [...Array(n)].map(() => new THREE.Vector4(0, 0, 1, 0)) }), n = (v) => ({ value: v });
      this.u = { ...G.U, uB: v4(NB), uR: v4(NR), uAmp: n(0.05), uWave: { value: new THREE.Vector3(0, 0, 1) }, uFlow: n(0), uMir: n(null), uMk: n(0), uTM: { value: new THREE.Matrix4() }, uGl: { value: new THREE.Vector4(0, -10, 0, 0) }, uGc: { value: new THREE.Vector3(1, 0.6, 0.1) }, uMe: { value: new THREE.Vector3(0, 0, 0) }, uRain: n(0), uTint: { value: new THREE.Vector3(0.012, 0.16, 0.105) } };
      const H = `uniform vec4 uB[${NB}],uR[${NR}]; uniform float uTime,uAmp,uFlow; uniform vec3 uWave; float hgt(vec2 p){ vec2 w=vec2(p.x,p.y-uFlow); float h=uAmp*(sin(w.x*.9+uTime*1.3+sin(w.y*.5))+sin(w.y*1.15-uTime*1.7+w.x*.35)+.6*sin((w.x+w.y)*1.9+uTime*2.3)); for(int i=0;i<${NB};i++){ vec2 d=p-uB[i].xy; h+=uB[i].w*exp(-dot(d,d)/(uB[i].z*uB[i].z)); } for(int i=0;i<${NR};i++){ float a=uR[i].z; if(uR[i].w>.001){ float d=length(p-uR[i].xy)-a*6.5; h+=uR[i].w*exp(-d*d*1.1)*cos(d*2.4)*exp(-a*1.5); } } float z=(p.y-uWave.x)/uWave.z; h+=uWave.y*exp(-z*z)*(1.+.12*sin(p.x*1.7+uTime*5.)); return h; }`;
      this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true,
        vertexShader: `${H} uniform mat4 uTM; varying vec3 vW,vN,vV; varying vec4 vT; void main(){ vec3 p=position; float h=hgt(p.xz),e=.12; float hx=hgt(p.xz+vec2(e,0.)),hz=hgt(p.xz+vec2(0.,e)); p.y=h; vN=vec3(h-hx,e,h-hz)/e; vW=p; vT=uTM*vec4(p.x,p.y*.35,p.z,1.); vec4 q=viewMatrix*vec4(p,1.); vV=q.xyz; gl_Position=projectionMatrix*q; }`,
        fragmentShader: `uniform sampler2D uNoise,uMir; uniform float uMk,uTime,uFlow,uRain; uniform vec3 uPink,uCyan,uKey,uAmb,uGc,uMe,uTint; uniform vec4 uGl; uniform vec4 uB[${NB}],uR[${NR}]; uniform vec3 uWave; varying vec3 vW,vN,vV; varying vec4 vT; ${G.FOGX}
        void main(){ vec2 w=vec2(vW.x,vW.z-uFlow); float dist=length(vV); vec4 a=texture2D(uNoise,w*.075+vec2(uTime*.018,uTime*.03)),b=texture2D(uNoise,w*.19+vec2(-uTime*.04,uTime*.025)); vec3 n=normalize(vN); float dt=1./(1.+dist*.035); n=normalize(n+vec3((a.r-.5)*.34+(b.g-.5)*.30,0.,(a.g-.5)*.34+(b.r-.5)*.30)*dt); if(uRain>.01){ vec2 c=floor(w*1.5),f=fract(w*1.5)-.5; float h=fract(sin(dot(c,vec2(12.9,78.2)))*43758.5),t=fract(uTime*1.7+h); float r=length(f-.25*vec2(h-.5,fract(h*7.)-.5))-t*.45; n.xz+=normalize(f+1e-4)*sin(r*46.)*exp(-r*r*260.)*(1.-t)*uRain*.5*dt; }
          vec3 V=normalize(cameraPosition-vW); float fr=.045+.955*pow(1.-max(0.,dot(n,V)),4.2); vec3 R=reflect(-V,n);
          vec3 rf=mix(uFogC*1.4+uAmb*.25,uAmb*.9,smoothstep(.0,.8,R.y)); if(uMk>.5){ vec2 t=vT.xy/vT.w; t+=n.xz*vec2(.16,.30)*(.35+.65*dt); rf=min(texture2D(uMir,clamp(t,.002,.998)).rgb,vec3(5.)); } else { rf+=uPink*pow(max(0.,1.-abs(R.x+.30)*2.2),3.)*.8+uCyan*pow(max(0.,1.-abs(R.x-.30)*2.2),3.)*.8; }
          float hh=vW.y; vec3 deep=uTint*(uAmb*2.2+.35)*(1.+max(0.,hh)*.9); vec3 g=uGl.xyz-vW; float gd=dot(g,g); deep+=uGc*uGl.w*exp(-gd*.075)*(.5+.5*a.r); deep+=uTint*3.2*smoothstep(.15,1.6,hh)*(.45+.55*max(0.,n.x*.5+.5));
          vec3 c=mix(deep,rf,fr); vec3 L1=normalize(vec3(-.55,.52,-.65)),L2=normalize(vec3(.55,.52,-.65)),L3=normalize(vec3(0.,.8,-.6)); c+=uPink*pow(max(0.,dot(R,L1)),70.)*1.6+uCyan*pow(max(0.,dot(R,L2)),70.)*1.6+uKey*pow(max(0.,dot(R,L3)),160.)*1.2;
          float f=0.; float sl=length(vN.xz); f+=smoothstep(.55,1.5,sl)*.8; for(int i=0;i<${NB};i++){ if(uB[i].w>.05){ float d=length(vW.xz-uB[i].xy)/uB[i].z; f+=smoothstep(.55,.0,abs(d-1.25))*min(1.,uB[i].w)*.55; } } for(int i=0;i<${NR};i++){ if(uR[i].w>.02){ float d=abs(length(vW.xz-uR[i].xy)-uR[i].z*6.5); f+=exp(-d*d*1.2)*uR[i].w*1.6*exp(-uR[i].z*1.3); } } f+=smoothstep(.25,1.,uWave.y)*smoothstep(1.6,.1,abs(vW.z-uWave.x)/uWave.z)*.9;
          if(uMe.z>.01){ float bz=vW.z-uMe.y; float ax=abs(vW.x-uMe.x); float k=smoothstep(-.8,.3,bz)*uMe.z; f+=k*(smoothstep(.75,.0,abs(ax-.5-max(0.,bz)*.42))*.95+smoothstep(.7,.1,ax)*.35); }
          float nn=texture2D(uNoise,w*.33+vec2(0.,uTime*.05)).g*.55+texture2D(uNoise,w*.9).a*.45; float fo=smoothstep(1.02,.62,1.18-f*.72+(.5-nn)*1.15)*step(.02,f); c=mix(c,vec3(.55,.72,.70)*(uAmb*1.7+.30)+uPink*.10+uCyan*.10,fo*.9);
          gl_FragColor=vec4(fogx(c,vV),mix(.90,1.,max(fr,fo))); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
      this.ri = 0; this.rings = [...Array(NR)].map(() => ({ t: 9, s: 0 })); this.wv = { t: 9 }; this.vc = new THREE.PerspectiveCamera(); this.pl = new THREE.Plane(); this.cp = new THREE.Vector4(); this.q = new THREE.Vector4(); this.v1 = new THREE.Vector3(); this.v2 = new THREE.Vector3(); this.rt = null;
    }
    size(w, h, T) { if (this.rt) this.rt.dispose(); this.rt = T.mirror ? new THREE.WebGLRenderTarget(Math.max(64, (w * T.mirror) | 0), Math.max(64, (h * T.mirror) | 0), { type: G.HALF ? THREE.HalfFloatType : THREE.UnsignedByteType }) : null; this.u.uMk.value = this.rt ? 1 : 0; this.u.uMir.value = this.rt ? this.rt.texture : null; }
    ring(x, z, s) { const i = this.ri++ % NR; this.rings[i] = { t: 0, s }; this.u.uR.value[i].set(x, z, 0, s); }
    bump(i, x, z, r, h) { this.u.uB.value[i].set(x, z, r, h); }
    height(x, z) { let h = 0; for (const b of this.u.uB.value) h += b.w * Math.exp(-((x - b.x) ** 2 + (z - b.y) ** 2) / (b.z * b.z)); const w = this.u.uWave.value; return h + w.y * Math.exp(-(((z - w.x) / w.z) ** 2)); }
    tick(dt) { this.rings.forEach((r, i) => { r.t += dt; const q = this.u.uR.value[i]; q.z = r.t; q.w = r.t < 3 ? r.s : 0; }); }
    // 倒影：把鏡頭翻到水面下再畫一次
    mirror(r, scene, cam) {
      if (!this.rt) return; const c = this.vc, L = this.v1.set(0, 0, -1).applyQuaternion(cam.quaternion), U = this.v2.set(0, 1, 0).applyQuaternion(cam.quaternion); c.position.set(cam.position.x, -cam.position.y, cam.position.z); c.up.set(U.x, -U.y, U.z).negate(); c.up.set(-U.x, U.y, -U.z); c.lookAt(c.position.x + L.x, c.position.y - L.y, c.position.z + L.z); c.near = cam.near; c.far = cam.far; c.projectionMatrix.copy(cam.projectionMatrix); c.updateMatrixWorld();
      this.u.uTM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      // 近的那一面改成水面，水底下的東西就不會跑進倒影
      const P = c.projectionMatrix.elements, w = this.cp; this.pl.setComponents(0, 1, 0, 0.02).applyMatrix4(c.matrixWorldInverse); w.set(this.pl.normal.x, this.pl.normal.y, this.pl.normal.z, this.pl.constant); const q = this.q.set((Math.sign(w.x) + P[8]) / P[0], (Math.sign(w.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); w.multiplyScalar(2 / w.dot(q)); P[2] = w.x; P[6] = w.y; P[10] = w.z + 1; P[14] = w.w;
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); this.mesh.visible = false; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); this.mesh.visible = true;
    }
  };
})();
