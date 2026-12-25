// 毛：在模型外面多畫幾層殼，每層只留下一根根毛的截面
import * as THREE from './lib/three.module.min.js';
export function addFur(mesh, opt = {}) {
  const N = opt.shells || 12, len = opt.len || 0.035, freq = opt.freq || 260, bendFn = opt.patch;
  const shells = [];
  for (let i = 1; i <= N; i++) {
    const k = i / N;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
    m.onBeforeCompile = sh => {
      sh.uniforms.uK = { value: k }; sh.uniforms.uLen = { value: len }; sh.uniforms.uFreq = { value: freq };
      sh.vertexShader = 'uniform float uK; uniform float uLen; varying vec3 vOP; varying float vFL;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position; float fl = uv.x * 1.4; vFL = fl; transformed += normalize(objectNormal) * uK * uLen * fl; transformed.y -= uK * uK * uLen * fl * 0.35;');
      sh.fragmentShader = 'uniform float uK; uniform float uFreq; varying vec3 vOP; varying float vFL;\nfloat h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n vec3 fp = vOP * uFreq; vec3 cell = floor(fp); vec3 fr = fract(fp) - 0.5; float rnd = h3(cell); float r = length(fr) * 2.0; if (vFL < 0.12 || rnd < 0.12 + uK * 0.6 || r > (1.35 - uK)) discard; diffuseColor.rgb *= mix(0.62, 1.08, uK) * (0.9 + 0.2 * h3(cell + 7.0));');
      if (bendFn) bendFn(sh);
    };
    const s = new THREE.SkinnedMesh(mesh.geometry, m); s.bind(mesh.skeleton, mesh.bindMatrix); s.frustumCulled = false; s.castShadow = false; s.receiveShadow = false;
    mesh.parent.add(s); shells.push(s);
  }
  return shells;
}
